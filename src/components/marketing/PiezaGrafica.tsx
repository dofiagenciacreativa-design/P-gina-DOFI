import { BotonCta } from "@/components/BotonCta";
import { Anim } from "./Anim";
import { OrnamentoIcono } from "./OrnamentoNautico";
import { PiezaCompleta } from "./PiezaCompleta";
import type { CtaSimple, ImagenContenido, SeccionQueEs } from "@/lib/marketing-digital";

/**
 * 2 · ¿Qué es DOFI? (aboutBanner).
 *
 * Composicion aprobada: fondo blanco, titulo grande a la izquierda,
 * descripcion a la derecha repartidos 50/50, linea de degradado morado ->
 * naranja y ondas DOFI abajo. Editorial, sin tarjetas.
 *
 * Si en el Studio se sube una pieza grafica terminada, la seccion pasa a
 * "modo pieza" (ModoPieza, abajo): la pieza completa y sin recortar, y el
 * texto pasa al alt para no leerse dos veces.
 */

export function parrafosDe(texto: string): string[] {
  return texto
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Seccion cuyo contenido es una pieza grafica terminada. La comparten
 *  aboutBanner y navigationBanner cuando tienen imagen cargada. */
export function ModoPieza({
  id,
  nivel,
  titulo,
  imagen,
  imagenMovil,
  altPorDefecto,
  cta,
  animar,
}: {
  id: string;
  nivel: "h1" | "h2";
  titulo: string;
  imagen: ImagenContenido;
  imagenMovil: ImagenContenido | null;
  altPorDefecto: string;
  cta: CtaSimple;
  animar: boolean;
}) {
  const Titulo = nivel;
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="pantalla relative overflow-hidden bg-canvas max-md:py-0">
      <Titulo id={`${id}-titulo`} className="sr-only">
        {titulo}
      </Titulo>
      {/* En pantallas anchas la pieza ocupa el ancho; si su proporcion la haria
          mas alta que la pantalla, se limita por alto (siempre entera, nunca
          recortada) y queda centrada. */}
      <Anim animar={animar} y={20} className="w-full">
        <div
          className="mx-auto w-full"
          style={{ maxWidth: `calc((${cta ? "var(--alto-util) - 6.5rem" : "var(--alto-util)"}) * ${imagen.ancho} / ${imagen.alto})` }}
        >
          <PiezaCompleta imagen={imagen} imagenMovil={imagenMovil} alt={imagen.alt || altPorDefecto} />
        </div>
      </Anim>
      {cta && (
        <div className="mx-auto flex w-full max-w-page justify-center px-5 py-10 sm:px-6 md:px-10 md:pb-0 md:pt-[clamp(1.5rem,4svh,2.5rem)] lg:px-12">
          <Anim animar={animar}>
            <BotonCta texto={cta.texto} enlace={cta.enlace} />
          </Anim>
        </div>
      )}
    </section>
  );
}

export function PiezaGrafica({ seccion, id, nivel }: { seccion: SeccionQueEs; id: string; nivel: "h1" | "h2" }) {
  const { imagen, imagenMovil, subtitulo, titulo, descripcion, destacado, cta, animar } = seccion;

  if (imagen) {
    return (
      <ModoPieza
        id={id}
        nivel={nivel}
        titulo={titulo}
        imagen={imagen}
        imagenMovil={imagenMovil}
        altPorDefecto={[descripcion, destacado].filter(Boolean).join(" ")}
        cta={cta}
        animar={animar}
      />
    );
  }

  const Titulo = nivel;
  const parrafos = parrafosDe(descripcion);

  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="carta-nautica group/nautico pantalla relative overflow-hidden bg-canvas">
      {/* Un trozo de carta de navegacion (.carta-nautica) con su rosa de los
          vientos en la esquina. Las lineas de oleaje que cruzaban el fondo se
          quitaron el 2026-12-24: tachaban los parrafos. */}
      <OrnamentoIcono motivo="brujula" capa="principal" className="-bottom-8 -left-6 hidden h-28 w-28 md:block lg:h-36 lg:w-36" />

      {/* 50% titulo / 50% contenido (6 + 6 columnas). items-center: si una
          columna es mas corta, se centra contra la otra en vez de dejar un
          hueco debajo. */}
      <div className="relative mx-auto grid w-full max-w-page grid-cols-1 gap-10 px-5 sm:px-6 md:grid-cols-12 md:items-center md:gap-12 md:px-10 lg:px-12">
        <Anim animar={animar} className="min-w-0 md:col-span-6">
          {subtitulo && (
            <p className="mb-4 font-display text-[15px] font-semibold text-brand md:text-[17px]">{subtitulo}</p>
          )}
          <Titulo
            id={`${id}-titulo`}
            className="text-balance font-display text-[clamp(1.9rem,10vw,2.9rem)] md:text-[clamp(2.1rem,min(0.5rem+3.7vw,8.4svh),3.9rem)] font-extrabold leading-[1.02] tracking-[-0.02em] text-ink"
          >
            {titulo}
          </Titulo>
          <svg aria-hidden="true" viewBox="0 0 86 12" fill="none" className="mt-6 block h-3 w-[86px] text-accent">
            <path d="M2 7c7-6.5 13.5-6.5 20.5 0s13.5 6.5 20.5 0 13.5-6.5 20.5 0 13.5 6.5 20.5 0" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </Anim>

        <Anim animar={animar} delay={0.1} className="flex min-w-0 flex-col gap-6 md:col-span-6 md:col-start-7">
          {parrafos.map((p, i) => (
            <p key={i} className="font-sans text-lg leading-relaxed text-ink-muted md:text-xl">
              {p}
            </p>
          ))}
          {destacado && (
            <p className="mt-2 font-display text-2xl font-bold leading-snug tracking-tight text-brand md:text-[1.75rem]">
              {destacado}
            </p>
          )}
          {cta && (
            <div className="mt-3">
              <BotonCta texto={cta.texto} enlace={cta.enlace} />
            </div>
          )}
        </Anim>
      </div>
    </section>
  );
}
