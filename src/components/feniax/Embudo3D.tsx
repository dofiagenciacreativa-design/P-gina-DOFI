"use client";

import { useEffect, useRef } from "react";
import type { Embudo } from "@/volumen/embudo";

/**
 * El embudo de cristal (src/volumen/embudo.ts) dentro de la página. Se ve
 * primero su foto (public/feniax/embudo-3d.webp) y el 3D se prepara una pantalla
 * antes de llegar. `etapa` enciende su tramo. Solo se mueve mientras se ve; con
 * «menos movimiento» dibuja un cuadro por etapa, sin animar.
 */
export function Embudo3D({ etapa, className = "" }: { etapa: number; className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const activa = useRef(etapa);
  const redibujar = useRef<() => void>(() => {});

  useEffect(() => {
    activa.current = etapa;
    redibujar.current();
  }, [etapa]);

  useEffect(() => {
    const el = caja.current, c = lienzo.current;
    if (!el || !c) return;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let emb: Embudo | null = null;
    let ritmo: (ahora: number) => boolean = () => true;
    let vivo = true, visible = false, cuadro = 0, t = 20, antes = 0;
    const meta = { x: 0, y: 0 }, va = { x: 0, y: 0 };

    const pintar = (dt: number) => emb?.dibujar({ t, dt, etapa: activa.current, x: va.x, y: va.y });
    if (quieto) redibujar.current = () => pintar(9);
    const ciclo = (ahora: number) => {
      cuadro = requestAnimationFrame(ciclo);
      if (!ritmo(ahora)) return;
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      t += dt;
      const k = 1 - Math.exp(-dt * 3);
      va.x += (meta.x - va.x) * k;
      va.y += (meta.y - va.y) * k;
      pintar(dt);
    };
    const ajustar = () => {
      cancelAnimationFrame(cuadro);
      if (emb && visible && !document.hidden && !quieto) {
        antes = performance.now();
        cuadro = requestAnimationFrame(ciclo);
      }
    };
    const talla = new ResizeObserver(() => {
      emb?.medir();
      pintar(0);
    });
    const ojo = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      ajustar();
    });
    const arrancar = async () => {
      const [{ crearEmbudo }, { crearRitmo }] = await Promise.all([import("@/volumen/embudo"), import("@/volumen/base")]);
      if (!vivo) return;
      ritmo = crearRitmo();
      try {
        emb = await crearEmbudo(c, () => !vivo);
      } catch {
        emb = null; // queda la foto
      }
      if (!vivo) return emb?.destruir();
      if (!emb) return;
      emb.medir();
      pintar(9);
      talla.observe(c);
      el.dataset.vivo = "";
      ajustar();
    };
    const cerca = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        cerca.disconnect();
        void arrancar();
      },
      { rootMargin: "100% 0px" }
    );
    cerca.observe(el);
    ojo.observe(el);

    const cursor = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      meta.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      meta.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    };
    const suelta = () => {
      meta.x = meta.y = 0;
    };
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches && !quieto) {
      el.addEventListener("pointermove", cursor, { passive: true });
      el.addEventListener("pointerleave", suelta);
    }
    const perdido = (e: Event) => {
      e.preventDefault();
      emb = null;
      ajustar();
      delete el.dataset.vivo;
    };
    c.addEventListener("webglcontextlost", perdido);
    document.addEventListener("visibilitychange", ajustar);
    return () => {
      vivo = false;
      cancelAnimationFrame(cuadro);
      talla.disconnect();
      ojo.disconnect();
      cerca.disconnect();
      el.removeEventListener("pointermove", cursor);
      el.removeEventListener("pointerleave", suelta);
      c.removeEventListener("webglcontextlost", perdido);
      document.removeEventListener("visibilitychange", ajustar);
      emb?.destruir();
    };
  }, []);

  return (
    <div ref={caja} aria-hidden="true" className={`embudo3d ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/feniax/embudo-3d.webp" alt="" width={1216} height={1152} loading="lazy" decoding="async" />
      <canvas ref={lienzo} />
    </div>
  );
}
