import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { BotonCta } from "./BotonCta";
import { CapabilityBand } from "./CapabilityBand";
import { MarVivo } from "./mar/MarVivo";
import type { HeroContent, Capacidad } from "@/lib/consultas";

/**
 * La portada del Inicio: DOFI zarpa.
 *
 * REDISEÑO DEL 2026-12-24 («que la gente se impacte cuando entre»). El
 * concepto de DOFI hecho escena: un mar en 3D al atardecer con el barco de
 * DOFI, delfines que saltan, el faro y, detrás, tierra firme (los Andes y
 * Cuenca). Ver src/mar/ (el motor) y MarVivo.tsx.
 *
 *   ┌────────────────────────────────────────────────────────────┐
 *   │ DOFI Agencia Creativa                                      │
 *   │ Ventas                           (barco)          (faro)   │
 *   │ Inteligentes                                               │
 *   │ Agencia de Marketing Digital        (delfines que saltan)  │
 *   │ [Quiero Mejorar… →]  Mira Nuestro Trabajo ↗                │
 *   │     (la tripulación se asoma por la borda)                 │
 *   ├───────────┬───────────┬───────────┬───────────┬────────────┤
 *   │ Redes     │ Pauta     │ +3M$      │ Rescatando│ Academia   │
 *   └───────────┴───────────┴───────────┴───────────┴────────────┘
 *
 * UNA PANTALLA en computadora: escena y borda miden juntas el alto de la
 * ventana, como mínimo (si el texto no entra, crece). En el teléfono la escena
 * ocupa la primera pantalla y la tripulación va debajo.
 *
 * TODO EL TEXTO SALE DEL PANEL (Inicio → Portada). La última palabra del
 * título va en naranja y se enciende cada vez que la luz del faro pasa por
 * quien mira.
 *
 * FOTO EN LUGAR DEL MAR: en el panel, Portada → Fondo. Con «Foto» se usa la
 * foto principal, como antes del rediseño.
 */

function partirUltima(titulo: string): [string, string] {
  const limpio = titulo.trim();
  const i = limpio.lastIndexOf(" ");
  return i < 0 ? ["", limpio] : [limpio.slice(0, i), limpio.slice(i + 1)];
}

function FondoFoto({ content }: { content: HeroContent }) {
  if (!content.imagen) return null;
  const posicion = content.hotspot
    ? `${Math.round(content.hotspot.x * 100)}% ${Math.round(content.hotspot.y * 100)}%`
    : "50% 50%";
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden bg-deep">
      <Image src={content.imagen} alt={content.imagenAlt} fill sizes="100vw" fetchPriority="high" className="object-cover" style={{ objectPosition: posicion }} />
    </div>
  );
}

export function Hero({ content, capacidades }: { content: HeroContent; capacidades: Capacidad[] }) {
  const [inicio, ultima] = partirUltima(content.titulo);
  const conFoto = content.fondo === "foto" && Boolean(content.imagen);

  return (
    <section data-portada-oscura="" className="portada-mar relative isolate flex flex-col bg-deep text-foam">
      <div className="relative isolate flex flex-1 flex-col max-lg:min-h-[100svh]">
        {conFoto ? <FondoFoto content={content} /> : <MarVivo escena="zarpar" catalejo prioridad className="inset-0" />}
        {/* Penumbra del lado del texto (abajo, en el teléfono): el título se lee
            sobre cualquier momento de la escena. */}
        <div
          aria-hidden="true"
          className="portada-texto pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(21,11,51,0.88)_0%,rgba(21,11,51,0.62)_42%,transparent_66%)] lg:bg-[linear-gradient(90deg,rgba(21,11,51,0.78)_0%,rgba(21,11,51,0.5)_34%,transparent_60%)]"
        />

        <div className="portada-texto relative mx-auto flex w-full max-w-page flex-1 flex-col justify-end px-5 pb-20 pt-[calc(var(--alto-nav)+1.5rem)] sm:px-6 md:px-10 lg:justify-center lg:px-12 lg:pb-[clamp(8.5rem,20svh,12.5rem)] xl:px-14">
          <div className="pointer-events-none relative z-10 max-w-[46rem] [&_a]:pointer-events-auto">
            <p className="hero-anim-brand font-display text-[15px] font-semibold text-foam/90 md:text-[17px]">{content.marca}</p>

            {/* La última palabra va sola en su línea. */}
            <h1 className="hero-anim-h1 mt-[clamp(0.6rem,1.8svh,1.1rem)] font-display text-[clamp(2.75rem,min(1.1rem+5.6vw,12svh),6.75rem)] font-extrabold leading-[0.94] tracking-[-0.035em]">
              {inicio && (
                <>
                  {inicio}
                  <br />
                </>
              )}
              <span data-luz-faro="" className="palabra-faro">
                {ultima}
              </span>
            </h1>

            <p className="hero-anim-proposal mt-[clamp(0.8rem,2.4svh,1.5rem)] max-w-[30rem] text-balance font-sans text-lg leading-relaxed text-foam/90 md:text-[21px]">
              {content.mensaje}
            </p>

            <div className="hero-anim-cta mt-[clamp(1.25rem,3.6svh,2.25rem)] flex flex-col items-start gap-x-7 gap-y-4 sm:flex-row sm:items-center">
              <BotonCta texto={content.ctaPrincipalTexto} enlace={content.ctaPrincipalEnlace} />
              <Link
                href={content.ctaSecundarioEnlace}
                className="group inline-flex min-h-11 items-center gap-2 border-b-2 border-foam/40 font-display text-[15.5px] font-semibold text-foam transition-colors duration-300 hover:border-accent-lift md:text-[17px]"
              >
                {content.ctaSecundarioTexto}
                <ArrowUpRight
                  size={18}
                  weight="bold"
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <CapabilityBand capacidades={capacidades} />
    </section>
  );
}
