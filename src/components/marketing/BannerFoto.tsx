import { getImageProps } from "next/image";
import { FotoIntegrada, normalizarIntegracion } from "@/components/FotoIntegrada";
import { MapPin } from "@phosphor-icons/react/dist/ssr";
import { MarVivo } from "@/components/mar/MarVivo";
import { Oleaje } from "@/components/mar/Oleaje";
import { BotonCta, type TamanoBoton } from "@/components/BotonCta";
import { Anim } from "./Anim";
import { Parallax } from "./Parallax";
import { AtmosferaMar } from "./AtmosferaMar";
import { CierreDofi } from "./CierreDofi";
import type {
  Alineacion,
  ImagenContenido,
  Overlay,
  SeccionCierre,
  SeccionEquipo,
} from "@/lib/marketing-digital";

/**
 * Banner fotografico a todo el ancho con texto HTML encima. Lo usan dos tipos
 * de seccion: teamBanner (Equipo DOFI, abre la pagina) y ctaBanner (el
 * cierre, Daniel dando la mano).
 *
 * La foto SI se recorta (es un fondo; el mensaje va en HTML), por eso usa
 * object-cover con el hotspot de Sanity, overlay para leer el texto y
 * parallax ligero. Sin foto, pinta AtmosferaMar: el mismo banner con fondo de
 * marca, y la foto ocupa su lugar el dia que se sube.
 *
 * ESCALA DEL TITULO (Equipo)
 * -----------------------------------------------------------------
 * El brief pidio un titulo bastante mas chico que la version anterior (que
 * llegaba a 72px y ocupaba casi todo el alto). Ahora tope de ~56px y un
 * ancho maximo en `ch` con text-balance: el salto de linea cae natural en
 * dos lineas en escritorio, en vez de una palabra suelta al final. En un
 * telefono de 390px baja a 30px: con 34px la pregunta se partia en 4 lineas.
 *
 * IMAGEN DE LA DERECHA (solo la portada de Marketing Digital, pedido del
 * 2026-10-16): un PNG con transparencia que se sube en el Studio y se apoya
 * sobre el fondo morado de siempre -- el fondo no se toca. Se ve ENTERO
 * (object-contain), nunca recortado ni corrido:
 *  - Escritorio (lg, pantalla horizontal): a la derecha, desde debajo del
 *    header hasta el borde de abajo, apoyado en la esquina inferior derecha.
 *    El texto sigue a la izquierda, por encima. En pantallas bajas (laptops
 *    de 600-700 px de alto) se angosta con el alto, para no pegarse al texto.
 *  - Teléfono, tablet y tablet grande en vertical (1024x1366): arriba del
 *    texto, a todo el ancho y centrado, con su propia proporción (hasta el
 *    42% del alto de la pantalla). En vertical, a la derecha quedaba chica y
 *    con media pantalla vacía arriba.
 *
 * ENTRADA ESCALONADA
 * -----------------------------------------------------------------
 * Ubicacion -> titulo -> descripcion -> slogan -> boton, cada uno 80ms
 * despues del anterior y en 600ms: rapida, sin movimiento permanente.
 */

function aPosicion(h: ImagenContenido["hotspot"]) {
  return h ? `${Math.round(h.x * 100)}% ${Math.round(h.y * 100)}%` : "50% 50%";
}

/** Foto de fondo con direccion de arte: version movil opcional, cada una
 *  con su propio punto focal (ver .foto-dirigida en globals.css). */
function FotoCubierta({
  imagen,
  imagenMovil,
  prioridad,
}: {
  imagen: ImagenContenido;
  imagenMovil: ImagenContenido | null;
  prioridad: boolean;
}) {
  const {
    props: { srcSet: srcEscritorio, style, ...resto },
  } = getImageProps({ src: imagen.url, alt: imagen.alt, fill: true, sizes: "100vw", priority: prioridad, unoptimized: imagen.url.startsWith("/") });

  const srcMovil = imagenMovil
    ? getImageProps({ src: imagenMovil.url, alt: imagen.alt, fill: true, sizes: "100vw", unoptimized: imagenMovil.url.startsWith("/") }).props.srcSet
    : undefined;

  const posEscritorio = aPosicion(imagen.hotspot);
  const posMovil = imagenMovil ? aPosicion(imagenMovil.hotspot) : posEscritorio;

  return (
    <picture>
      {srcMovil && <source media="(max-width: 767px)" srcSet={srcMovil} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        {...resto}
        alt={imagen.alt}
        srcSet={srcEscritorio}
        className="foto-dirigida object-cover"
        style={{ ...style, "--pos-m": posMovil, "--pos-d": posEscritorio } as React.CSSProperties}
      />
    </picture>
  );
}

/** Overlay orientado hacia el lado del texto. Strings literales (no armados)
 *  para que Tailwind los vea al compilar. */
const OVERLAY: Record<Exclude<Overlay, "ninguno">, Record<Alineacion, string>> = {
  suave: {
    izquierda: "bg-gradient-to-r from-abyss/60 via-abyss/25 to-transparent",
    centro: "bg-abyss/35",
    derecha: "bg-gradient-to-l from-abyss/60 via-abyss/25 to-transparent",
  },
  medio: {
    izquierda: "bg-gradient-to-r from-abyss/80 via-abyss/45 to-abyss/10",
    centro: "bg-abyss/55",
    derecha: "bg-gradient-to-l from-abyss/80 via-abyss/45 to-abyss/10",
  },
  fuerte: {
    izquierda: "bg-gradient-to-r from-abyss/90 via-abyss/65 to-abyss/30",
    centro: "bg-abyss/72",
    derecha: "bg-gradient-to-l from-abyss/90 via-abyss/65 to-abyss/30",
  },
};

/** En mobile el texto va siempre abajo; en escritorio, centrado en alto y
 *  alineado segun "Posición del contenido". */
const ALINEA: Record<Alineacion, { caja: string; texto: string }> = {
  izquierda: { caja: "justify-start", texto: "items-start text-left" },
  centro: { caja: "justify-center", texto: "items-center text-center" },
  derecha: { caja: "justify-start md:justify-end", texto: "items-start text-left md:items-end md:text-right" },
};

export function BannerFoto({
  seccion,
  id,
  nivel,
  prioridad = false,
  tamanoBoton,
}: {
  seccion: SeccionEquipo | SeccionCierre;
  id: string;
  nivel: "h1" | "h2";
  /** Precarga la foto: solo para la seccion que se ve sin hacer scroll. */
  prioridad?: boolean;
  /** El tamaño del boton, si la pagina pide otro (Asesorías: "medio"). Sin
   *  esto, "normal" en la portada y "grande" en el cierre. */
  tamanoBoton?: TamanoBoton;
}) {
  // El cierre (ctaBanner) tiene su propio diseño desde el 2026-11-23: la
  // marca de DOFI hecha de luz, sin la imagen de Sanity (CierreDofi.tsx).
  if (seccion.tipo === "ctaBanner") {
    return <CierreDofi seccion={seccion} id={id} nivel={nivel} tamanoBoton={tamanoBoton} />;
  }
  const { imagen, imagenMovil, subtitulo, titulo, descripcion, destacado, cta, alineacion, overlay, animar } =
    seccion;
  const esEquipo = seccion.tipo === "teamBanner";
  const derecha = seccion.tipo === "teamBanner" ? (seccion.imagenDerecha ?? null) : null;
  // Cómo se integra la imagen de la derecha con el fondo (FotoIntegrada).
  const integracion = normalizarIntegracion(seccion.tipo === "teamBanner" ? seccion.integracionFoto : null);
  // Con imagen de la derecha, el fondo es el morado de la sección: ni foto de
  // fondo ni velo.
  const fondo = derecha ? null : imagen;
  const Titulo = nivel;
  const a = ALINEA[alineacion];
  // Una pantalla desde tablet (.pantalla, globals.css). En telefono el banner
  // conserva su alto propio: la foto necesita aire y el texto va abajo.
  const alto = esEquipo ? "max-md:min-h-[640px]" : "max-md:min-h-[560px]";
  const escalaTitulo = esEquipo
    ? "max-w-[18ch] text-[clamp(1.875rem,min(1.3rem+2.3vw,7svh),3.5rem)] leading-[1.06]"
    : "max-w-[20ch] text-[clamp(2.25rem,min(1.3rem+2.8vw,7.6svh),3.875rem)] leading-[1.05]";

  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      data-portada-oscura={nivel === "h1" ? "" : undefined}
      className={`pantalla relative isolate overflow-hidden bg-abyss text-foam ${alto}`}
    >
      <div className="absolute inset-0 -z-10">
        {derecha ? (
          // Detrás del equipo nada la manada de DOFI, en 3D, y sigue al cursor.
          <MarVivo escena="manada" prioridad={prioridad} />
        ) : fondo ? (
          animar ? (
            <Parallax className="absolute inset-0 overflow-hidden">
              <FotoCubierta imagen={fondo} imagenMovil={imagenMovil} prioridad={prioridad} />
            </Parallax>
          ) : (
            <FotoCubierta imagen={fondo} imagenMovil={imagenMovil} prioridad={prioridad} />
          )
        ) : (
          <AtmosferaMar variante={esEquipo ? "equipo" : "cierre"} />
        )}

        {fondo && overlay !== "ninguno" && (
          <>
            <div aria-hidden="true" className={`absolute inset-0 ${OVERLAY[overlay][alineacion]}`} />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-abyss/85 via-abyss/20 to-transparent md:hidden"
            />
          </>
        )}
      </div>

      {derecha && (
        <div
          className="relative mx-auto mb-6 aspect-[var(--aspecto)] max-h-[42svh] w-full max-w-page px-5 sm:px-6 md:px-10 lg:landscape:absolute lg:landscape:bottom-0 lg:landscape:right-0 lg:landscape:top-[var(--alto-nav)] lg:landscape:mb-0 lg:landscape:aspect-auto lg:landscape:max-h-none lg:landscape:w-[min(56%,calc((100svh-var(--alto-nav))*1.25))] lg:landscape:max-w-none lg:landscape:px-0"
          style={{ "--aspecto": `${derecha.ancho} / ${derecha.alto}` } as React.CSSProperties}
        >
          {/* Contenedor de tamaño fijo: FotoIntegrada se mide contra él para
              quedar del tamaño exacto de la foto (centrada abajo en vertical,
              en la esquina inferior derecha en escritorio). */}
          <div className="relative h-full w-full [container-type:size]">
            <FotoIntegrada
              src={derecha.url}
              alt={derecha.alt}
              ancho={derecha.ancho}
              alto={derecha.alto}
              integracion={integracion}
              ambiente="hondo"
              encaje="contenida"
              className="bottom-0 left-1/2 -translate-x-1/2 lg:landscape:left-auto lg:landscape:right-0 lg:landscape:translate-x-0"
              prioridad={prioridad}
              sizes="(min-width: 1024px) and (orientation: landscape) 56vw, 100vw"
              idUnico={`${id}-foto`}
            />
          </div>
        </div>
      )}

      {nivel === "h1" && <Oleaje color="#FDFBF7" modo="dentro" />}

      <div
        className={`relative mx-auto flex w-full max-w-page flex-1 items-end px-5 sm:px-6 md:flex-none md:items-center md:px-10 lg:px-12 ${a.caja}`}
      >
        <div className={`flex max-w-[720px] flex-col ${a.texto}`}>
          {subtitulo && (
            <Anim animar={animar} y={12} duration={0.6}>
              <p className="mb-[clamp(0.75rem,2svh,1.1rem)] flex w-fit items-center gap-2 font-display text-[15px] font-semibold text-foam/90 md:text-[17px]">
                {esEquipo && <MapPin size={15} weight="fill" aria-hidden="true" className="text-accent-lift" />}
                {subtitulo}
              </p>
            </Anim>
          )}

          <Anim animar={animar} y={16} delay={0.08} duration={0.6}>
            <Titulo
              id={`${id}-titulo`}
              className={`text-balance font-display font-extrabold tracking-[-0.02em] [text-shadow:0_2px_24px_rgba(18,10,38,0.35)] ${escalaTitulo}`}
            >
              {titulo}
            </Titulo>
          </Anim>

          {descripcion && (
            <Anim animar={animar} y={14} delay={0.16} duration={0.6}>
              <p className="mt-5 max-w-[520px] font-sans text-lg leading-relaxed text-foam/85 md:text-xl">
                {descripcion}
              </p>
            </Anim>
          )}

          {destacado && (
            <Anim animar={animar} y={14} delay={0.24} duration={0.6}>
              <p className="mt-6 flex items-center gap-3 font-display text-lg font-semibold tracking-tight text-accent-lift md:text-xl">
                <span aria-hidden="true" className="h-px w-10 bg-accent-lift/70" />
                {destacado}
              </p>
            </Anim>
          )}

          {cta && (
            <Anim animar={animar} y={14} delay={0.32} duration={0.6}>
              <div className="mt-[clamp(1.75rem,4.5svh,2.25rem)]">
                <BotonCta texto={cta.texto} enlace={cta.enlace} tamano={tamanoBoton ?? (esEquipo ? "normal" : "grande")} />
              </div>
            </Anim>
          )}
        </div>
      </div>
    </section>
  );
}
