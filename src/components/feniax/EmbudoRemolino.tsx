"use client";

import { useEffect, useRef, useState } from "react";
import { figura } from "@/config/tripulacion";
import { Oleaje } from "@/components/mar/Oleaje";
import { Embudo3D } from "./Embudo3D";
import { IconoCanal, type Canal } from "./IconoCanal";

/**
 * El embudo de ventas contado como un remolino (2026-12-24, pedido del
 * propietario: «El CRM también, que es el embudo de ventas, eso también»).
 *
 * A la izquierda, las cinco etapas; a la derecha, el embudo de cristal por el que
 * la gente baja girando hasta la venta (Embudo3D). La etapa activa enciende su
 * tramo y muestra lo que se ve en el CRM en ese momento, siempre con la misma
 * persona de ejemplo. Avanza sola y se queda en la que se señale con el cursor o
 * el teclado.
 *
 * Va pegado a «¿Demasiados mensajes, pocas ventas?» (PaginaFeniax.tsx). Los
 * textos viven aquí: no están en el panel.
 */
const ETAPAS = [
  { titulo: "Te ven", texto: "Tus anuncios y tus redes traen gente nueva." },
  { titulo: "Te escriben", texto: "WhatsApp, Instagram, Facebook y TikTok llegan a un solo lugar." },
  { titulo: "Les responden", texto: "El asistente con IA contesta al instante y pregunta lo necesario." },
  { titulo: "Cotizan", texto: "El CRM te recuerda a quién escribir, para que nadie se enfríe." },
  { titulo: "Compran", texto: "La venta queda registrada y sabes de qué anuncio vino." },
];
/** Lo que muestra el CRM en cada etapa: Andrea, de ejemplo, de principio a fin.
 *  `x`, `y`: dónde termina su tramo del embudo, en % (bordeDerecho, embudo.ts). */
const FICHAS: { canales: Canal[]; titulo: string; texto: string; x: number; y: number }[] = [
  { canales: ["instagram"], titulo: "Anuncio en Instagram", texto: "Andrea lo ve y toca «Enviar mensaje»", x: 78.4, y: 18.8 },
  { canales: ["whatsapp", "instagram", "facebook", "tiktok"], titulo: "Mensaje nuevo de Andrea", texto: "«Hola, ¿qué precio tiene?»", x: 71.7, y: 31.2 },
  { canales: ["ia"], titulo: "Asistente con IA", texto: "«¡Hola, Andrea! Te cuento los precios»", x: 65.9, y: 43 },
  { canales: ["reloj"], titulo: "Recordatorio para hoy", texto: "Escribir a Andrea por su cotización", x: 60.8, y: 54.2 },
  { canales: ["listo"], titulo: "Venta registrada", texto: "Andrea · Vino del anuncio en Instagram", x: 56.8, y: 65 },
];
const PAUSA = 3200;

export function EmbudoRemolino() {
  const [etapa, setEtapa] = useState(0);
  const lista = useRef<HTMLOListElement>(null);
  const detenido = useRef(false);

  useEffect(() => {
    const el = lista.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let reloj: ReturnType<typeof setInterval> | undefined;
    const ojo = new IntersectionObserver(([e]) => {
      clearInterval(reloj);
      if (e.isIntersecting) reloj = setInterval(() => !detenido.current && setEtapa((i) => (i + 1) % ETAPAS.length), PAUSA);
    });
    ojo.observe(el);
    return () => {
      clearInterval(reloj);
      ojo.disconnect();
    };
  }, []);

  return (
    <section id="embudo" aria-labelledby="embudo-titulo" className="embudo relative isolate overflow-hidden text-foam">
      <Oleaje color="#FCFAFD" modo="dentro" />
      <div className="mx-auto grid w-full max-w-page grid-cols-1 items-center gap-6 px-5 py-[var(--seccion-y)] sm:px-6 md:px-10 lg:grid-cols-12 lg:gap-8 lg:px-12">
        <div className="min-w-0 lg:col-span-5">
          <h2 id="embudo-titulo" className="text-balance font-display text-[clamp(2rem,min(1.2rem+2.7vw,7svh),3.75rem)] font-extrabold leading-[1.02] tracking-[-0.025em]">
            Tu embudo de ventas es un <span className="texto-ia">remolino</span>
          </h2>
          <p className="mt-[clamp(0.75rem,2.4svh,1.25rem)] max-w-[46ch] font-sans text-lg leading-relaxed text-foam/80">
            Cada persona que te descubre entra girando. El CRM la lleva de etapa en etapa, sin perder a nadie en el camino, hasta que compra.
          </p>
          <ol ref={lista} className="mt-[clamp(1rem,3.2svh,2rem)] flex flex-col" onPointerLeave={() => (detenido.current = false)} onBlur={() => (detenido.current = false)}>
            {ETAPAS.map((e, i) => {
              const elegir = () => {
                detenido.current = true;
                setEtapa(i);
              };
              return (
                <li key={e.titulo} className="border-t border-white/12 last:border-b">
                  <button type="button" onPointerEnter={elegir} onFocus={elegir} onClick={elegir} aria-current={etapa === i ? "step" : undefined} className="embudo__etapa">
                    <span className="font-display text-[17px] font-bold lg:text-[19px]">{e.titulo}</span>
                    <span className="font-sans text-[15px] leading-snug lg:text-base">{e.texto}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="relative min-w-0 max-lg:order-first lg:col-span-7">
          <div className="relative mx-auto w-full max-w-[min(760px,calc(var(--alto-util)*1.06))]">
            <div className="relative">
              <Embudo3D etapa={etapa} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={figura("crm")}
                alt=""
                width={680}
                height={720}
                loading="lazy"
                decoding="async"
                className="embudo__delfin"
              />
            </div>
            <div aria-hidden="true" className="embudo__fichas">
              {FICHAS.map((f, i) => (
                <div key={f.titulo} data-activa={etapa === i ? "" : undefined} className="embudo__ficha" style={{ "--x": f.x, "--y": f.y } as React.CSSProperties}>
                  <span className="embudo__canales">
                    {f.canales.map((c) => (
                      <IconoCanal key={c} canal={c} />
                    ))}
                  </span>
                  <span className="embudo__ficha-titulo">{f.titulo}</span>
                  <span className="embudo__ficha-texto">{f.texto}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
