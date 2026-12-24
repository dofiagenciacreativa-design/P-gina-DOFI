import { MarVivo } from "@/components/mar/MarVivo";
import { Oleaje } from "@/components/mar/Oleaje";
import { BotonCta } from "@/components/BotonCta";
import { FotoIntegrada, normalizarIntegracion } from "@/components/FotoIntegrada";
import { Anim } from "@/components/marketing/Anim";
import type { SeccionPortadaAsesorias } from "@/lib/asesorias";

/**
 * Portada de Asesorías (tipo splitHeroBanner).
 *
 *   ┌──────────────────────────────┬──────────────────────────┐
 *   │ Asesorías 1 a 1              │                          │
 *   │ [logo Rescatando             │   la imagen, apoyada     │
 *   │  Emprendedores]              │   en el borde de abajo   │
 *   │ La frase                     │                          │
 *   │ [Quiero mejorar mis ventas]  │                          │
 *   └──────────────────────────────┴──────────────────────────┘
 *
 * Fondo morado profundo con brillos naranja y violeta y unas líneas de luz
 * en diagonal: el mismo mundo que el banner de «Rescatando Emprendedores» del
 * Home. La imagen (un recorte con fondo transparente) va a la derecha y su
 * borde de abajo queda A LA ALTURA DEL BORDE INFERIOR DEL BOTÓN (pedido del
 * 2026-10-08; antes se apoyaba en el borde de la sección): las dos columnas
 * se apoyan en la misma línea, separada de abajo por --apoyo. En teléfono la
 * imagen va debajo del texto.
 *
 * El logo y la imagen se muestran completos (sin recortes ni punto focal):
 * son piezas terminadas.
 *
 * EL LOGO ES EL PROTAGONISTA (pedido del 2026-10-07): el título «Asesorías 1
 * a 1» pasa de titular gigante a una línea fina y elegante arriba del logo
 * (sigue siendo el <h1> de la página), y el logo crece. Una pantalla: el alto
 * de todo sale del alto disponible.
 */
export function AsesoriasPortada({
  seccion,
  id,
  nivel,
  prioridad = false,
}: {
  seccion: SeccionPortadaAsesorias;
  id: string;
  nivel: "h1" | "h2";
  /** Pide la imagen con prioridad: solo para la sección que se ve sin scroll. */
  prioridad?: boolean;
}) {
  const { imagen, imagenMovil, subtitulo, titulo, descripcion, destacado, cta, animar, logo } = seccion;
  const Titulo = nivel;
  const integracion = normalizarIntegracion(seccion.integracionFoto);

  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      data-portada-oscura={nivel === "h1" ? "" : undefined}
      // pb-0: el aire de abajo lo pone --apoyo en las dos columnas, no la sección.
      className="pantalla relative isolate overflow-hidden bg-abyss text-foam lg:pb-0"
    >
      {/* De noche y con el mar picado, el faro: eso es rescatar un negocio. */}
      <MarVivo escena="faro" prioridad={prioridad} className="inset-0 -z-10" />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(11,6,32,0.6)_0%,rgba(11,6,32,0.56)_58%,rgba(11,6,32,0.3)_78%,transparent_96%)] lg:bg-[radial-gradient(60%_62%_at_16%_78%,rgba(11,6,32,0.82)_0%,rgba(11,6,32,0.5)_55%,transparent_100%)]"
      />
      {nivel === "h1" && <Oleaje color="#FDFBF7" modo="dentro" />}

      <div
        className="relative mx-auto grid w-full max-w-page flex-1 grid-cols-1 items-end gap-8 px-5 sm:px-6 md:px-10 lg:grid-cols-12 lg:gap-6 lg:px-12"
        // --apoyo: a que distancia del borde de abajo queda la linea donde se
        // apoyan el boton (columna izquierda) y la imagen (derecha).
        style={{ "--apoyo": "clamp(2.5rem, 13svh, 7rem)" } as React.CSSProperties}
      >
        <div className="min-w-0 pb-4 lg:col-span-6 lg:self-end lg:pb-[var(--apoyo)]">
          {subtitulo && (
            <Anim animar={animar} y={12} duration={0.6}>
              <p className="mb-[clamp(0.75rem,2svh,1.1rem)] flex w-fit items-center gap-2 font-display text-[15px] font-semibold text-foam/90 md:text-[17px]">
                {subtitulo}
              </p>
            </Anim>
          )}

          <Anim animar={animar} y={16} delay={0.06} duration={0.6}>
            {/* Título discreto: una línea con un trazo a cada lado, en versalitas
                espaciadas y con un brillo que la recorre despacio. */}
            <Titulo
              id={`${id}-titulo`}
              className="flex items-center gap-4 font-display text-[clamp(1.05rem,0.85rem+0.7vw,1.4rem)] font-semibold uppercase tracking-[0.28em]"
            >
              <span aria-hidden="true" className="h-px w-10 shrink-0 bg-gradient-to-r from-transparent to-accent-lift sm:w-14" />
              <span className="texto-brillo">{titulo}</span>
              <span aria-hidden="true" className="h-px w-10 shrink-0 bg-gradient-to-l from-transparent to-accent-lift sm:w-14" />
            </Titulo>
          </Anim>

          {logo && (
            <Anim animar={animar} y={14} delay={0.14} duration={0.7}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logo.url}
                alt={logo.alt}
                width={logo.ancho}
                height={logo.alto}
                decoding="async"
                className="mt-[clamp(1.25rem,4svh,2rem)] block h-auto w-full drop-shadow-[0_18px_40px_rgba(18,10,38,0.55)]"
                // Protagonista, pero sin pasarse: hasta 600 px de ancho y, en
                // pantallas bajas, no mas de un 30% del alto.
                style={{ maxWidth: `min(600px, calc(30svh * ${logo.ancho} / ${logo.alto}))` }}
              />
            </Anim>
          )}

          {descripcion && (
            <Anim animar={animar} y={14} delay={0.22} duration={0.6}>
              <p className="mt-[clamp(1.25rem,4svh,2rem)] max-w-[520px] font-sans text-lg leading-relaxed text-foam/95 md:text-xl">
                {descripcion}
              </p>
            </Anim>
          )}

          {destacado && (
            <Anim animar={animar} y={14} delay={0.28} duration={0.6}>
              <p className="mt-6 flex items-center gap-3 font-display text-lg font-semibold tracking-tight text-accent-lift md:text-xl">
                <span aria-hidden="true" className="h-px w-10 bg-accent-lift/70" />
                {destacado}
              </p>
            </Anim>
          )}

          {cta && (
            <Anim animar={animar} y={14} delay={0.32} duration={0.6}>
              <div className="mt-[clamp(1.5rem,4.6svh,2.25rem)]">
                <BotonCta texto={cta.texto} enlace={cta.enlace} />
              </div>
            </Anim>
          )}
        </div>

        {imagen && (
          <div className="relative min-w-0 lg:col-span-6 lg:self-end lg:pb-[var(--apoyo)]">
            {/* Halo detrás de la gente: la despega del fondo sin recuadro. */}
            <div
              aria-hidden="true"
              className="absolute inset-x-[8%] bottom-0 top-[18%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(109,75,201,0.55),rgba(244,123,32,0.12)_62%,transparent)] blur-2xl"
            />
            <Anim animar={animar} y={24} delay={0.1} duration={0.8}>
              {/* La foto, del ancho que permite el alto útil (como antes), con
                  su borde fundido en el fondo y la luz de la escena
                  (FotoIntegrada). Con versión de teléfono, una para cada uno. */}
              {[
                { foto: imagenMovil ?? imagen, clase: imagenMovil ? "md:hidden" : "", sufijo: "m" },
                ...(imagenMovil ? [{ foto: imagen, clase: "max-md:hidden", sufijo: "d" }] : []),
              ].map(({ foto, clase, sufijo }) => (
                <div
                  key={sufijo}
                  className={`mx-auto w-full ${clase}`}
                  style={{ maxWidth: `min(760px, calc((var(--alto-util) + var(--pantalla-abajo) - var(--apoyo)) * ${foto.ancho} / ${foto.alto}))` }}
                >
                  <FotoIntegrada
                    src={foto.url}
                    alt={foto.alt}
                    ancho={foto.ancho}
                    alto={foto.alto}
                    integracion={integracion}
                    ambiente="noche"
                    encaje="flujo"
                    prioridad={prioridad}
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    idUnico={`${id}-foto-${sufijo}`}
                  />
                </div>
              ))}
            </Anim>
          </div>
        )}
      </div>
    </section>
  );
}
