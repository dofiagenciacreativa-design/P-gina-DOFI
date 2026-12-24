"use client";

import { useEffect, useRef, useState } from "react";
import { figura } from "@/config/tripulacion";
import { Oleaje } from "@/components/mar/Oleaje";
import { Remolino } from "./Remolino";

/**
 * El embudo de ventas contado como un remolino (2026-12-24, pedido del
 * propietario: «El CRM también, que es el embudo de ventas, eso también»).
 *
 * A la izquierda, las cinco etapas; a la derecha, el remolino que arrastra a la
 * gente de una a otra hasta la venta. La etapa activa enciende su aro: avanza
 * sola y se queda en la que se señale con el cursor o el teclado.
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
          <div className="relative mx-auto aspect-[1/0.94] w-full max-w-[min(720px,calc(var(--alto-util)*1.02))]">
            <Remolino etapa={etapa} />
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
        </div>
      </div>
    </section>
  );
}
