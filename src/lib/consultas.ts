import {
  clients as clientesRespaldo,
  type Client,
  type VideoSource,
  type SocialLinks,
} from "@/data/clients";
import { armarPaginaInicio, type PaginaInicio, type RespuestaCrudaInicio } from "@/lib/inicio";

// Tipos, respaldos y normalizadores del Inicio: viven en inicio.ts (sin fetch,
// para que el panel los use en el navegador). Se re-exportan desde aquí.
export * from "@/lib/inicio";
import { consultarLocal } from "@/lib/contenido/consulta-local";

/** Lee del contenido guardado en el repositorio (carpeta contenido/) con una
 *  consulta GROQ. null si falla: cada funcion decide su respaldo. */
async function leerArchivos<T>(query: string, params: Record<string, string>, que: string): Promise<T | null> {
  try {
    return (await consultarLocal<T>(query, params)) ?? null;
  } catch (err) {
    console.error(`[contenido] No se pudo leer ${que} de los archivos del repositorio:`, err);
    return null;
  }
}

/**
 * Las consultas de la web sobre el contenido del repositorio (contenido/,
 * que se edita con el panel /admin): las Cuentas (carrusel, muro de logos,
 * pagina individual y sitemap) con sus Contenidos asociados, y la pagina de
 * Inicio. El contenido se lee al construir la web; cada publicacion del
 * panel es un commit y Cloudflare vuelve a construir (docs/panel-propio/).
 *
 * Los tipos de documento son "cuenta", "contenido" y "servicio" (ver
 * src/panel/esquema/colecciones.ts). Los campos estan en español; los alias
 * del GROQ los mapean a los nombres que usa el resto de la app
 * (name/summary/cover/sector/...), asi que ClientCard, ClientsCarousel,
 * VideoTile y la pagina de detalle no dependen de esa forma.
 */

/** Reemplazo manual de vocales acentuadas: evita marcas combinadas en el
 *  codigo fuente (fragiles entre editores/encodings) para el slug de
 *  respaldo cuando un documento no trae uno propio. */
const ACENTOS: Record<string, string> = {
  á: "a",
  é: "e",
  í: "i",
  ó: "o",
  ú: "u",
  ü: "u",
  ñ: "n",
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[áéíóúüñ]/g, (ch) => ACENTOS[ch] ?? ch)
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-+|-+$)/g, "");
}


// ============================================================
// Cuentas
// ============================================================

type CuentaResumenCruda = {
  slug: string | null;
  name: string | null;
  summary: string | null;
  sector: string | null;
  logo: string | null;
  cover: string | null;
  services: (string | null)[] | null;
};

type ContenidoCrudo = {
  _id: string;
  titulo: string | null;
  tipoMedia: "imagen" | "video" | null;
  imagenUrl: string | null;
  tipoVideo: "youtube" | "archivo" | null;
  youtubeId: string | null;
  videoUrl: string | null;
  posterUrl: string | null;
  formatoVideo: string | null;
  relacionAspecto: VideoSource["ratio"] | null;
};

export type CuentaCompletaCruda = CuentaResumenCruda & {
  city: string | null;
  challenge: string | null;
  approach: string | null;
  results: { valor: string | null; etiqueta: string | null }[] | null;
  testimonial: { cita: string | null; autor: string | null; cargo: string | null } | null;
  social: {
    instagram?: string | null;
    facebook?: string | null;
    tiktok?: string | null;
    sitioWeb?: string | null;
    otros?: { etiqueta: string; url: string }[] | null;
  } | null;
  contenidos: ContenidoCrudo[] | null;
};

// Campos livianos: para el carrusel y el muro de logos, sin el join de
// contenidos (que solo hace falta en la pagina individual).
const CAMPOS_CUENTA_RESUMEN = `
  "slug": slug.current,
  "name": nombre,
  "summary": resumen,
  "sector": categoria,
  "logo": logo.asset->url + "?w=160&auto=format",
  "cover": portada.asset->url + "?w=1200&auto=format",
  "services": servicios[]->nombre
`;

export const QUERY_CUENTAS_ACTIVAS = `*[_type == "cuenta" && activa == true] | order(orden asc){
  ${CAMPOS_CUENTA_RESUMEN}
}`;

export const QUERY_SLUGS_ACTIVOS = `*[_type == "cuenta" && activa == true].slug.current`;

export const QUERY_CUENTA_POR_SLUG = `*[_type == "cuenta" && activa == true && slug.current == $slug][0]{
  ${CAMPOS_CUENTA_RESUMEN},
  "city": ciudad,
  "challenge": reto,
  "approach": enfoque,
  "results": resultados[]{ "valor": valor, "etiqueta": etiqueta },
  "testimonial": testimonio{ "cita": cita, "autor": autor, "cargo": cargo },
  "social": redes,
  "cover": portada.asset->url + "?w=1600&auto=format",
  "contenidos": *[_type == "contenido" && references(^._id) && publicado == true] | order(orden asc){
    _id,
    "titulo": titulo,
    "tipoMedia": tipoMedia,
    "imagenUrl": imagen.asset->url + "?w=1200&auto=format",
    "tipoVideo": tipoVideo,
    "youtubeId": youtubeId,
    "videoUrl": archivoVideo.asset->url,
    "posterUrl": poster.asset->url + "?w=1200&auto=format",
    "formatoVideo": formatoVideo,
    "relacionAspecto": relacionAspecto
  }
}`;

function toAccountSummary(doc: CuentaResumenCruda): Client | null {
  if (!doc.name) return null;
  return {
    slug: doc.slug || slugify(doc.name),
    name: doc.name,
    sector: doc.sector ?? "",
    city: "",
    summary: doc.summary ?? "",
    services: (doc.services ?? []).filter((s): s is string => Boolean(s)),
    logo: doc.logo ?? undefined,
    cover: doc.cover ?? "/media/cover-16-9.jpg",
    videos: [],
  };
}

function toContenidoVideo(c: ContenidoCrudo): VideoSource | null {
  const src = c.tipoVideo === "youtube" ? c.youtubeId : c.videoUrl;
  if (!src) return null;
  return {
    id: c._id,
    title: c.titulo ?? "",
    format: c.formatoVideo ?? "",
    kind: c.tipoVideo === "youtube" ? "youtube" : "file",
    src,
    poster: c.posterUrl ?? "/media/cover-16-9.jpg",
    ratio: c.relacionAspecto ?? "16/9",
  };
}

/** Arma la página de un cliente con la respuesta de QUERY_CUENTA_POR_SLUG. Pura: la usa también la vista previa del panel. */
export function toAccountFull(doc: CuentaCompletaCruda): Client | null {
  if (!doc.name) return null;

  const contenidos = doc.contenidos ?? [];
  const videos = contenidos
    .filter((c) => c.tipoMedia === "video")
    .map(toContenidoVideo)
    .filter((v): v is VideoSource => v !== null);
  const gallery = contenidos
    .filter((c): c is ContenidoCrudo & { imagenUrl: string } => c.tipoMedia === "imagen" && Boolean(c.imagenUrl))
    .map((c) => c.imagenUrl);

  const results = (doc.results ?? [])
    .filter((r): r is { valor: string; etiqueta: string } => Boolean(r.valor && r.etiqueta))
    .map((r) => ({ value: r.valor, label: r.etiqueta }));

  const testimonial =
    doc.testimonial?.cita && doc.testimonial.autor && doc.testimonial.cargo
      ? {
          quote: doc.testimonial.cita,
          author: doc.testimonial.autor,
          role: doc.testimonial.cargo,
        }
      : undefined;

  const social: SocialLinks | undefined = doc.social
    ? {
        instagram: doc.social.instagram ?? undefined,
        facebook: doc.social.facebook ?? undefined,
        tiktok: doc.social.tiktok ?? undefined,
        sitioWeb: doc.social.sitioWeb ?? undefined,
        otros: doc.social.otros ?? undefined,
      }
    : undefined;

  return {
    slug: doc.slug || slugify(doc.name),
    name: doc.name,
    sector: doc.sector ?? "",
    city: doc.city ?? "",
    summary: doc.summary ?? "",
    services: (doc.services ?? []).filter((s): s is string => Boolean(s)),
    logo: doc.logo ?? undefined,
    cover: doc.cover ?? "/media/cover-16-9.jpg",
    videos,
    challenge: doc.challenge ?? undefined,
    approach: doc.approach ?? undefined,
    results: results.length > 0 ? results : undefined,
    gallery: gallery.length > 0 ? gallery : undefined,
    testimonial,
    social,
  };
}

/**
 * Cuentas activas para el carrusel y el muro de logos. Si la lectura falla
 * o no hay ninguna, cae de vuelta a src/data/clients.ts: esas secciones
 * NUNCA deben quedar rotas ni vacias.
 */
export async function getActiveAccounts(): Promise<Client[]> {
  const result = await leerArchivos<CuentaResumenCruda[]>(QUERY_CUENTAS_ACTIVAS, {}, "las cuentas");
  const cuentas = (result ?? []).map(toAccountSummary).filter((c): c is Client => c !== null);
  return cuentas.length > 0 ? cuentas : clientesRespaldo;
}

/** Solo los slugs de cuentas activas, para generateStaticParams() y el sitemap. */
export async function getAllActiveSlugs(): Promise<string[]> {
  const result = await leerArchivos<(string | null)[]>(QUERY_SLUGS_ACTIVOS, {}, "los slugs de cuentas");
  const slugs = (result ?? []).filter((s): s is string => Boolean(s));
  return slugs.length > 0 ? slugs : clientesRespaldo.map((c) => c.slug);
}

/**
 * Una cuenta activa completa, con su contenido asociado ya separado en
 * videos/gallery. Usada por la pagina individual /clientes/[slug]. Si la
 * cuenta no existe o esta inactiva, cae al respaldo local (y si tampoco
 * esta ahi, null -> notFound()).
 */
export async function getAccountBySlug(slug: string): Promise<Client | null> {
  const result = await leerArchivos<CuentaCompletaCruda | null>(QUERY_CUENTA_POR_SLUG, { slug }, `la cuenta "${slug}"`);
  return result ? toAccountFull(result) : (clientesRespaldo.find((c) => c.slug === slug) ?? null);
}

/**
 * ============================================================
 * paginaInicio: una sola consulta para todas las secciones de texto
 * ============================================================
 * Reemplaza las 4 consultas sueltas que existian antes (una por
 * componente). Ahora hay un unico documento "paginaInicio" con un arreglo
 * ordenable "secciones[]"; cada item se resuelve segun su _type via
 * proyeccion condicional de GROQ. page.tsx pinta ese arreglo con un solo
 * .map() sobre un diccionario _type -> componente (ver RENDERERS ahi), asi
 * que si el orden cambia en el Studio, la pagina cambia de orden sola.
 *
 * Alcance actual: "secciones[]" en Sanity solo trae seccionHacemos,
 * seccionSocio, seccionPilares y seccionCierre. Hero, LogoWall, Tools,
 * Clients, Manifesto y Process no tienen todavia un tipo de documento en
 * el Studio (no estan en este GROQ), asi que page.tsx los sigue pintando
 * fijos, alrededor del bloque dinamico.
 *
 * seccionPilares llega en el arreglo pero con forma de lista de
 * herramientas (listaHerramientas[]{nombre, icono}) que no trae el texto
 * de rol/descripcion que Tools.tsx necesita por herramienta, ni el color
 * de marca ni el ancho de celda del bento. Mientras esos campos no esten
 * definidos, normalizarSeccion() la descarta sin romper nada (con un aviso
 * en consola) y Tools.tsx se queda con su contenido de siempre.
 */

// --- Consulta generica al contenido del repositorio --------------------------

/** Devuelve null ante cualquier problema; quien llama decide el respaldo. */
export async function consultar<T>(query: string): Promise<T | null> {
  return leerArchivos<T>(query, {}, "el contenido");
}

/** Una sola consulta trae DOS documentos independientes: `paginaInicio`
 *  (texto/CTA del Hero + secciones + capacidades) y `hero` (solo la
 *  fotografía, documento propio — ver HeroDocRaw). GROQ permite construir
 *  un objeto raíz con ambas consultas en una sola llamada a la Query API,
 *  asi que sigue siendo un unico round-trip de red, no dos. */
export const QUERY_PAGINA_INICIO = `{
  "pagina": *[_type == "paginaInicio"][0]{
    titulo,
    secciones[]{
      _type,
      _type == "seccionHacemos" => { titulo, subtitulo, tarjetas[]{ titulo, descripcion } },
      _type == "seccionSocio" => { nombre, descripcion, "foto": foto.asset->url },
      _type == "seccionPilares" => { titulo, listaHerramientas[]{ nombre, icono } },
      _type == "seccionCierre" => { titulo, textoBoton, enlace }
    },
    hero{
      titulo,
      marca,
      mensaje,
      ctaPrincipalTexto,
      ctaPrincipalEnlace,
      ctaSecundarioTexto,
      ctaSecundarioEnlace
    },
    capacidades[]{
      titulo,
      descripcion,
      icono,
      activa,
      enlace
    },
  },
  "bannersDoc": *[_type == "banners"][0]{
    seccionesContenido[]{
      "id": _key,
      // 2400 (no 1400 como cuando era una tarjeta): el banner ocupa el
      // ancho completo del viewport, asi que necesita bastante mas
      // resolucion para no verse blando en pantallas grandes/retina.
      "backgroundImage": backgroundImage.asset->url + "?w=2400&auto=format",
      "backgroundImageAlt": coalesce(backgroundImageAlt, ""),
      "hotspot": backgroundImage.hotspot{ x, y },
      "ancho": backgroundImage.asset->metadata.dimensions.width,
      "alto": backgroundImage.asset->metadata.dimensions.height,
      escena,
      estilo,
      apoyo,
      lineas,
      ajusteFoto,
      "foto": fotoPrimerPlano{
        "url": asset->url + "?w=1600&auto=format",
        "ancho": asset->metadata.dimensions.width,
        "alto": asset->metadata.dimensions.height,
        "hotspot": hotspot{ x, y }
      },
      ctaTexto,
      ctaEnlace,
      ctaColor,
      ctaPosicionDesktop{ horizontal, vertical, desplazamientoX, desplazamientoY },
      ctaPosicionMobile{ horizontal, vertical, desplazamientoX, desplazamientoY }
    }
  },
  "heroDoc": *[_type == "hero"][0]{
    // 2400 (antes 1600): "Corrección Hero final" hace que la imagen pase de
    // ocupar ~45vw (columna derecha) a llenar todo el contenedor del Hero
    // (hasta 1320px de ancho real) -- 1600 se quedaba corto para pantallas
    // retina a ese tamaño mayor.
    "imagen": heroImage.asset->url + "?w=2400&auto=format",
    "imagenAlt": coalesce(heroImageAlt, ""),
    fondo,
    "hotspot": heroImage.hotspot{ x, y }
  }
}`;

/**
 * Trae el contenido de paginaInicio en una sola consulta y lo arma con
 * armarPaginaInicio() (src/lib/inicio.ts), que tambien decide los respaldos.
 */
export async function getPaginaInicio(): Promise<PaginaInicio> {
  return armarPaginaInicio(await consultar<RespuestaCrudaInicio>(QUERY_PAGINA_INICIO));
}
