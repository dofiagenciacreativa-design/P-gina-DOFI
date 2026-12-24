"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { MEDIDAS, REPOSO, giro, type Trazos } from "@/volumen/medidas";
import type { Telefono } from "@/volumen/telefono";

/**
 * El celular con volumen de la portada de ChatBots/CRM (pedido del 2026-12-24:
 * «que ese celular se vea estilo 3D, más profesional»).
 *
 * DOS CAPAS CON EL MISMO GIRO: detrás, el cuerpo del teléfono y los canales,
 * dibujados en 3D (src/volumen/telefono.ts); encima, la pantalla, que es HTML:
 * la conversación sigue siendo la de verdad y el texto queda nítido.
 *
 * PRIMERO LA FOTO: la página llega con el teléfono ya dibujado
 * (public/feniax/celular-3d.webp, hecha con herramientas/volumen/fotos.mjs) y
 * el 3D aparece encima cuando la página está libre. Sin WebGL queda la foto.
 *
 * Se mece despacio y acompaña al cursor. Fuera de pantalla no dibuja nada; con
 * «menos movimiento» queda quieto.
 */
const { escena, pantalla, cuerpo, ojo } = MEDIDAS;
/** De unidades del dibujo a `cqw`: 100cqw es el ancho del escenario. */
const u = (n: number) => `${((n / escena.ancho) * 100).toFixed(3)}cqw`;
const matriz = (m: number[]) => `matrix3d(${m.map((v) => +v.toFixed(5)).join(",")})`;

export function Telefono3D({
  fondo,
  trazos,
  tarjeta,
  children,
  className = "",
}: {
  /** El color de la pantalla mientras carga lo de adentro. */
  fondo: string;
  trazos: Trazos;
  /** Lo que sale de la pantalla hacia quien mira (el aviso del CRM). */
  tarjeta?: ReactNode;
  children?: ReactNode;
  /** Fija el ancho del TELÉFONO; el escenario crece a su alrededor. */
  className?: string;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const grupo = useRef<HTMLDivElement>(null);
  const reflejo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = caja.current, c = lienzo.current, g = grupo.current;
    if (!el || !c || !g) return;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conCursor = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const zona: HTMLElement = el.closest("section") ?? el;
    let tel: Telefono | null = null;
    let vivo = true, visible = false, cuadro = 0, t = 0, antes = 0;
    const meta = { x: 0, y: 0 }, va = { x: 0, y: 0 };

    const pintar = () => {
      // El vaivén arranca de cero: el primer cuadro calca la foto.
      const m = giro(
        REPOSO.x + Math.sin(t * 0.55) * 1.6 - va.y * 7,
        REPOSO.y + Math.sin(t * 0.42) * 3.4 + va.x * 13,
        REPOSO.z + Math.sin(t * 0.36) * 0.7
      );
      g.style.transform = matriz(m);
      if (reflejo.current) reflejo.current.style.transform = `translate3d(${(va.x * -16 + Math.sin(t * 0.42) * 5).toFixed(2)}%,0,0)`;
      tel?.dibujar(m, t);
    };
    const ciclo = (ahora: number) => {
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      t += dt;
      const k = 1 - Math.exp(-dt * 4);
      va.x += (meta.x - va.x) * k;
      va.y += (meta.y - va.y) * k;
      pintar();
      cuadro = requestAnimationFrame(ciclo);
    };
    const ajustar = () => {
      cancelAnimationFrame(cuadro);
      if (tel && visible && !document.hidden && !quieto) {
        antes = performance.now();
        cuadro = requestAnimationFrame(ciclo);
      }
    };

    const ojoVe = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      ajustar();
    });
    ojoVe.observe(el);
    const talla = new ResizeObserver(() => {
      tel?.medir();
      if (tel) pintar();
    });

    const cursor = (e: PointerEvent) => {
      const r = zona.getBoundingClientRect();
      meta.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      meta.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    };
    const suelta = () => {
      meta.x = meta.y = 0;
    };
    if (conCursor && !quieto) {
      zona.addEventListener("pointermove", cursor, { passive: true });
      zona.addEventListener("pointerleave", suelta);
    }
    document.addEventListener("visibilitychange", ajustar);

    // La tarjeta gráfica puede soltar el dibujo: se vuelve a la foto.
    const perdido = (e: Event) => {
      e.preventDefault();
      tel = null;
      ajustar();
      delete el.dataset.vivo;
      g.style.transform = matriz(giro(REPOSO.x, REPOSO.y, REPOSO.z));
    };
    c.addEventListener("webglcontextlost", perdido);

    const arrancar = async () => {
      const { crearTelefono } = await import("@/volumen/telefono");
      if (!vivo) return;
      try {
        tel = await crearTelefono(c, trazos, () => !vivo);
      } catch {
        tel = null; // queda la foto
      }
      if (!vivo) return tel?.destruir();
      if (!tel) return;
      tel.medir();
      pintar();
      talla.observe(c);
      el.dataset.vivo = "";
      ajustar();
    };
    // Se suma a la fila un momento después de cargar: no compite con la página.
    let espera: ReturnType<typeof setTimeout> | undefined;
    const pedir = () => {
      espera = setTimeout(() => void arrancar(), 250);
    };
    if (document.readyState === "complete") pedir();
    else window.addEventListener("load", pedir, { once: true });

    return () => {
      vivo = false;
      window.removeEventListener("load", pedir);
      clearTimeout(espera);
      cancelAnimationFrame(cuadro);
      ojoVe.disconnect();
      talla.disconnect();
      zona.removeEventListener("pointermove", cursor);
      zona.removeEventListener("pointerleave", suelta);
      document.removeEventListener("visibilitychange", ajustar);
      c.removeEventListener("webglcontextlost", perdido);
      tel?.destruir();
    };
    // Los trazos no cambian: son los logos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`relative ${className}`} style={{ aspectRatio: `${cuerpo.ancho} / ${cuerpo.alto}` }}>
      <div
        ref={caja}
        className="telefono3d"
        style={{ width: `${((escena.ancho / cuerpo.ancho) * 100).toFixed(2)}%`, aspectRatio: `${escena.ancho} / ${escena.alto}` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/feniax/celular-3d.webp" alt="" width={1120} height={1408} fetchPriority="high" className="telefono3d__foto" />
        <canvas ref={lienzo} aria-hidden="true" className="telefono3d__lienzo" />
        <div className="absolute inset-0" style={{ perspective: u(ojo) }}>
          <div ref={grupo} className="telefono3d__grupo" style={{ transform: matriz(giro(REPOSO.x, REPOSO.y, REPOSO.z)) }}>
            <div
              className="telefono3d__pantalla"
              style={{
                width: u(pantalla.ancho),
                height: u(pantalla.alto),
                borderRadius: u(pantalla.radio),
                background: fondo,
                transform: `translate(-50%,-50%) translateZ(${u(cuerpo.grueso / 2 + 0.6)})`,
              }}
            >
              {children}
              <span aria-hidden="true" className="telefono3d__isla" />
              <div ref={reflejo} aria-hidden="true" className="telefono3d__reflejo" />
            </div>
            {tarjeta && (
              <div className="telefono3d__tarjeta" style={{ transform: `translateZ(${u(120)})` }}>
                {tarjeta}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
