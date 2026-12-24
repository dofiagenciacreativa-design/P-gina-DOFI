import { BarcoDofi, RosaVientos, TierraFirme } from "@/components/mar/Dibujos";
import { Oleaje } from "@/components/mar/Oleaje";
import { AdelantarImagenes } from "./AdelantarImagenes";
import { METODO, TRIPULACION, figura } from "@/config/tripulacion";

/**
 * «Cómo trabajamos»: el Método DOFI como una travesía (2026-12-24, idea del
 * propietario). La página baja como siempre, y la carta de navegación corre de
 * izquierda a derecha: el barco avanza, cada tripulante sale del agua cuando le
 * toca, iza la banderola de lo que entrega y la ruta sigue hacia el siguiente,
 * hasta el faro y Cuenca.
 *
 * SIN JAVASCRIPT. Es una animación ligada al scroll en CSS (.travesia, en
 * globals.css): la mueve la tarjeta gráfica y no puede trabar la página. En un
 * navegador que no la conoce, o con «menos movimiento», es un carril que se
 * desliza con el dedo, la rueda o las flechas; por eso la ventana es una región
 * con foco.
 *
 * Los textos viven en src/config/tripulacion.ts (no están en el panel).
 */

/** El tramo de ruta que va de un tripulante al siguiente. */
function Ruta() {
  return (
    <svg className="travesia__ruta" viewBox="0 0 100 54" preserveAspectRatio="none" aria-hidden="true" fill="none">
      <path
        d="M0 27C15 -2 34 -2 50 27S85 56 100 27"
        stroke="#4B2A93"
        strokeOpacity=".5"
        strokeWidth="2.5"
        strokeDasharray="3 8"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function MetodoTravesia() {
  return (
    <section aria-labelledby="metodo-dofi" className="travesia">
      <Oleaje color="#fbf7f0" />
      <AdelantarImagenes />
      <div className="travesia__recorrido">
        <div className="travesia__ventana" role="region" aria-labelledby="metodo-dofi" tabIndex={0}>
          <div aria-hidden="true" className="travesia__carta">
            <RosaVientos className="travesia__rosa" />
          </div>
          <BarcoDofi className="travesia__velero" />
          <div className="travesia__carril">
            <header className="travesia__inicio">
              <h2 id="metodo-dofi" className="font-display text-[clamp(2.1rem,min(10cqw,9svh),4.25rem)] lg:text-[clamp(2.4rem,min(1.2rem+3.4vw,9svh),4.25rem)] font-extrabold leading-[0.96] tracking-[-0.03em]">
                {METODO.titulo}
              </h2>
              <p className="mt-3 max-w-[34rem] font-sans text-[16.5px] leading-normal text-ink-muted lg:mt-4 lg:max-w-[24rem] lg:text-lg lg:leading-relaxed">{METODO.texto}</p>
            </header>

            <ol className="contents">
              {TRIPULACION.map((t, i) => (
                <li key={t.clave} className="travesia__tramo" style={{ "--i": i } as React.CSSProperties}>
                  <Ruta />
                  <div className="travesia__figura">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={figura(t.clave)} alt={t.alt} width={680} height={720} loading="lazy" decoding="async" />
                  </div>
                  <p className="travesia__entrega font-display font-bold">
                    <span className="sr-only">Entrega: </span>
                    {t.entrega}
                  </p>
                  <div className="travesia__texto">
                    <h3 className="font-display text-[18px] font-bold leading-tight tracking-[-0.01em] lg:text-[20px]">
                      <span className="mr-2 text-accent-lift">{i + 1}</span>
                      {t.puesto}
                    </h3>
                    <p className="mt-2 font-sans text-[15.5px] leading-relaxed text-mist lg:text-base">{t.tarea}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="travesia__tierra">
              <TierraFirme />
              <div className="absolute inset-x-0 bottom-0 z-[3] h-[var(--agua)]">
                <div className="travesia__texto max-w-[27rem]">
                  <p className="font-display text-[22px] font-extrabold leading-tight tracking-[-0.015em] text-accent-lift lg:text-[28px]">{METODO.llegada}</p>
                  <p className="mt-2 font-sans text-[15.5px] leading-relaxed text-foam/90 lg:text-lg">{METODO.textoLlegada}</p>
                </div>
              </div>
            </div>

            <div aria-hidden="true" className="travesia__agua">
              <Oleaje color="#2f1a70" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
