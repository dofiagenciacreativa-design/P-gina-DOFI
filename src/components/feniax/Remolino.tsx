"use client";

import { useEffect, useRef } from "react";

/**
 * El remolino del embudo de ventas: cada punto de luz es una persona. Entra por
 * el borde ancho, gira, baja de etapa en etapa y sale por el fondo convertida
 * en venta (naranja). Los cinco aros son las cinco etapas; el que coincide con
 * `etapa` se enciende.
 *
 * Canvas 2D, sin librerías. Dibuja como mucho 60 veces por segundo, a densidad
 * limitada, y solo mientras se ve: fuera de pantalla o con la pestaña oculta se
 * detiene. Con «menos movimiento» queda un cuadro quieto.
 */

const PERSONAS = 260;
const COLA = 7;
/** Profundidad (0 arriba, 1 el fondo) de cada etapa. */
export const NIVELES = [0.02, 0.24, 0.47, 0.7, 0.95];

const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
/** Del morado de FENIAX al naranja, según la profundidad. */
function color(s: number, alfa: number) {
  const t = Math.min(1, Math.max(0, (s - 0.12) / 0.75));
  return `rgba(${mezcla(176, 255, t) | 0},${mezcla(120, 150, t) | 0},${mezcla(226, 66, t) | 0},${alfa.toFixed(3)})`;
}

export function Remolino({ etapa, className = "" }: { etapa: number; className?: string }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const activa = useRef(etapa);
  activa.current = etapa;

  useEffect(() => {
    const c = lienzo.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, cuadro = 0, antes = 0, t = 0, visible = false;
    const brillo = NIVELES.map(() => 0);

    // Azar fijo: el remolino arranca siempre igual.
    let semilla = 11;
    const azar = () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646;
    const gente = Array.from({ length: PERSONAS }, () => ({ s: azar(), a: azar() * Math.PI * 2, v: 0.75 + azar() * 0.5, r: 0.9 + azar() * 0.18, g: 0.8 + azar() * 1.3 }));

    const radio = (s: number) => (0.055 + 0.445 * Math.pow(1 - s, 1.75)) * Math.min(W, H * 1.15);
    const alto = (s: number) => H * (0.16 + 0.66 * Math.pow(s, 0.82));
    const APLASTA = 0.3;
    const donde = (s: number, a: number, k = 1) => {
      const r = radio(s) * k;
      return [W / 2 + Math.cos(a) * r, alto(s) + Math.sin(a) * r * APLASTA] as const;
    };

    function medir() {
      const caja = c!.getBoundingClientRect();
      const d = Math.min(1.5, window.devicePixelRatio || 1);
      W = caja.width;
      H = caja.height;
      c!.width = Math.round(W * d);
      c!.height = Math.round(H * d);
      g!.setTransform(d, 0, 0, d, 0, 0);
    }

    function pintar(dt: number) {
      if (!g || !W) return;
      t += dt;
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "source-over";

      // El cuerpo del remolino: aros muy juntos, más luminosos hacia el fondo.
      for (let i = 0; i < 34; i++) {
        const s = i / 33;
        const onda = 1 + Math.sin(t * 1.4 - s * 9) * 0.018;
        g.beginPath();
        g.ellipse(W / 2, alto(s), radio(s) * onda, radio(s) * APLASTA * onda, 0, 0, Math.PI * 2);
        g.strokeStyle = color(s, 0.07 + s * 0.13);
        g.lineWidth = 1;
        g.stroke();
      }
      // La luz del fondo: la venta.
      const [fx, fy] = [W / 2, alto(1)];
      const R = Math.min(Math.min(W, H) * 0.27, H - fy); // que el borde no la corte
      const luz = g.createRadialGradient(fx, fy, 0, fx, fy, R);
      const late = 0.62 + Math.sin(t * 2.2) * 0.1;
      luz.addColorStop(0, `rgba(255,190,110,${late})`);
      luz.addColorStop(0.3, `rgba(237,109,25,${late * 0.42})`);
      luz.addColorStop(1, "rgba(237,109,25,0)");
      g.fillStyle = luz;
      g.fillRect(fx - R, fy - R, R * 2, R * 2);

      // Los aros de las etapas.
      NIVELES.forEach((s, i) => {
        brillo[i] += ((activa.current === i ? 1 : 0) - brillo[i]) * Math.min(1, dt * 5 + (quieto ? 1 : 0));
        const b = brillo[i];
        g.beginPath();
        g.ellipse(W / 2, alto(s), radio(s), radio(s) * APLASTA, 0, 0, Math.PI * 2);
        if (b > 0.02) {
          g.fillStyle = `rgba(255,160,80,${0.1 * b})`;
          g.fill();
        }
        g.strokeStyle = b > 0.02 ? `rgba(255,${mezcla(210, 176, b) | 0},${mezcla(255, 106, b) | 0},${mezcla(0.32, 1, b)})` : "rgba(226,196,240,0.32)";
        g.lineWidth = 1.2 + b * 2;
        g.stroke();
      });

      // La gente.
      g.globalCompositeOperation = "lighter";
      g.lineCap = "round";
      for (const p of gente) {
        const giro = (0.55 + 2.7 * p.s * p.s) * p.v;
        p.a += giro * dt;
        p.s += dt * (0.045 + 0.075 * p.s) * p.v;
        if (p.s > 1) {
          p.s = 0;
          p.a = azar() * Math.PI * 2;
        }
        const cerca = 0.5 + 0.5 * Math.sin(p.a); // de frente, más nítida
        const entra = Math.min(1, p.s * 14);
        let [x0, y0] = donde(p.s, p.a, p.r);
        const paso = 0.055 + 0.05 * p.s;
        for (let k = 1; k <= COLA; k++) {
          const [x1, y1] = donde(Math.max(0, p.s - k * 0.0035), p.a - k * paso, p.r);
          g.beginPath();
          g.moveTo(x0, y0);
          g.lineTo(x1, y1);
          g.strokeStyle = color(p.s, entra * (0.16 + 0.5 * cerca) * (1 - k / (COLA + 1)));
          g.lineWidth = p.g * (0.8 + cerca * 0.9) * (1 - (k / COLA) * 0.6);
          g.stroke();
          x0 = x1;
          y0 = y1;
        }
      }
    }

    function ciclo(ahora: number) {
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      pintar(dt);
      cuadro = requestAnimationFrame(ciclo);
    }
    function ajustar() {
      cancelAnimationFrame(cuadro);
      if (visible && !document.hidden && !quieto) {
        antes = performance.now();
        cuadro = requestAnimationFrame(ciclo);
      }
    }

    const talla = new ResizeObserver(() => {
      medir();
      pintar(0);
    });
    talla.observe(c);
    const ojo = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      ajustar();
    });
    ojo.observe(c);
    document.addEventListener("visibilitychange", ajustar);
    return () => {
      cancelAnimationFrame(cuadro);
      talla.disconnect();
      ojo.disconnect();
      document.removeEventListener("visibilitychange", ajustar);
    };
  }, []);

  return <canvas ref={lienzo} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}
