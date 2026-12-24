"use client";

import { useEffect, useRef } from "react";
import type { ClaveEscena } from "@/mar/escenas";
import { MIRA } from "@/mar/mira";
import type { Mar } from "@/mar/motor";
import { Catalejo } from "./Dibujos";

/**
 * El mar de DOFI, vivo: el fondo 3D de las portadas (motor en src/mar/).
 *
 * PRIMERO LA FOTO, DESPUÉS EL MAR. La página llega con una imagen quieta de
 * la misma escena (public/mar/<escena>-ancho.webp y -alto.webp, dibujadas por
 * el propio motor: herramientas/mar/fotos.mjs). El motor se baja cuando la
 * página ya cargó y está libre, y aparece encima con un fundido. Así el mar
 * nunca retrasa el título ni los botones.
 *
 * CUÁNDO SE QUEDA EN LA FOTO: con «menos movimiento», con ahorro de datos, sin
 * WebGL 2 o si la tarjeta gráfica pierde el dibujo.
 *
 * CUÁNDO DESCANSA: fuera de la pantalla o con la pestaña oculta no dibuja nada.
 * Y si se ven dos mares a la vez (al pasar de una sección a otra), solo se mueve
 * el que ocupa más pantalla: nunca dos dibujos pesados al mismo tiempo.
 *
 * SU ZONA: el cursor y los toques se escuchan en la sección que lo contiene o en
 * el contenedor marcado con `data-zona-mar` (los banners del Inicio, que
 * comparten un solo mar).
 *
 * LO QUE SE PUEDE HACER: mover el cursor (la cámara acompaña; bajo el agua, la
 * manada lo sigue), tocar el agua (salta un delfín) y, con `catalejo`, mirar a
 * lo lejos: un botón lleva el ojo al catalejo, todo se oscurece menos el
 * círculo, y el cursor, el dedo o las flechas lo mueven por el mar. No queda una
 * lente suelta sobre la escena: se leía como una lupa y tapaba el título.
 *
 * LA LUZ DEL FARO: cada vez que el haz pasa por quien mira, lo que lleve
 * `data-luz-faro` en la misma sección recibe un destello (.luz-faro en
 * globals.css).
 */

const PASO = 24;

/** Lo que espera la página, ya cargada, para preparar los mares de más abajo. */
const CALMA = 1800;

/** Espera un momento libre. Siempre termina: si no, trabaría la fila de abajo. */
const libre = () =>
  new Promise<void>((ok) => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(() => ok(), { timeout: 1500 });
    else setTimeout(ok, 300);
  });

/** Los mares se preparan de uno en uno: dos a la vez trababan la bajada. */
let fila: Promise<unknown> = Promise.resolve();
function enFila(tarea: () => Promise<void>) {
  fila = fila.then(tarea).catch(() => {}); // si uno falla, se queda en su foto
}

/** Cuánta pantalla ocupa cada mar de la página: navega solo el que más ocupa. */
const ala = new Map<object, { ocupa: number; ajustar: () => void }>();
function ocupar(quien: object, ocupa: number, ajustar: () => void) {
  if (ocupa > 0) ala.set(quien, { ocupa, ajustar });
  else ala.delete(quien);
  ajustar();
  for (const [otro, d] of ala) if (otro !== quien) d.ajustar();
}
function esElPrincipal(quien: object) {
  const mio = ala.get(quien)?.ocupa ?? 0;
  if (mio <= 0) return false;
  for (const [otro, d] of ala) if (otro !== quien && d.ocupa > mio) return false;
  return true;
}

export function MarVivo({
  escena,
  catalejo = false,
  prioridad = false,
  className = "inset-0",
}: {
  escena: ClaveEscena;
  /** El botón para mirar a lo lejos. */
  catalejo?: boolean;
  /** La foto quieta es lo primero que se ve de la página. */
  prioridad?: boolean;
  /** Dónde va dentro de su sección (posición absoluta). */
  className?: string;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const hueco = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const tubo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const marco = caja.current;
    const lugar = hueco.current;
    if (!marco || !lugar) return;
    const seccion = marco.closest<HTMLElement>("[data-zona-mar], section") ?? marco;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ahorra = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (quieto.matches || ahorra) return;

    let mar: Mar | null = null;
    let fin = false;
    let empezo = false;
    let visible = false;
    let calma: ReturnType<typeof setTimeout> | undefined;
    const lienzo = document.createElement("canvas");
    lienzo.className = "mar-lienzo";
    lugar.appendChild(lienzo);

    const yo = {};
    const ajustar = () => mar?.pausar(!visible || document.hidden || !esElPrincipal(yo));

    // ---------- Arranque: con la página cargada y libre ----------
    async function empezar() {
      const { crearMar } = await import("@/mar/motor");
      if (fin) return;
      const listo = await crearMar(
        lienzo,
        {
          escena,
          logo: "/cierre/marca-dofi.png",
          alListo: () => {
            lienzo.dataset.listo = "";
          },
          alPasarLuz: () => {
            for (const el of seccion.querySelectorAll<HTMLElement>("[data-luz-faro]")) {
              el.classList.remove("luz-faro");
              void el.offsetWidth; // reinicia la animación
              el.classList.add("luz-faro");
            }
          },
        },
        () => fin
      );
      if (fin) return listo?.destruir();
      mar = listo;
      ajustar();
      if (mar) boton.current?.setAttribute("data-listo", "");
      // Nació antes de verse: su primer dibujo, el más caro, se hace ya.
      if (mar && !visible) {
        await libre();
        if (!fin && !visible) mar.calentar();
      }
    }
    function pedir() {
      if (empezo || fin) return;
      empezo = true;
      enFila(async () => {
        await libre();
        if (!fin) await empezar();
      });
    }

    const ojo = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        ocupar(yo, visible ? e.intersectionRect.height + 1 : 0, ajustar);
        // La cámara baja con la página. La posición la da este aviso: medirla en
        // cada movimiento obligaba a recalcular la página entera.
        mar?.bajar(-e.boundingClientRect.top / Math.max(1, e.boundingClientRect.height));
      },
      { rootMargin: "120px 0px", threshold: Array.from({ length: 21 }, (_, i) => i / 20) }
    );
    ojo.observe(marco);
    // El motor se prepara en calma, mientras se mira la portada; y si la persona
    // baja enseguida, una pantalla antes de llegar.
    const alCargar = () => (calma = setTimeout(pedir, CALMA));
    if (document.readyState === "complete") alCargar();
    else window.addEventListener("load", alCargar, { once: true });
    const vigia = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        vigia.disconnect();
        if (document.readyState === "complete") pedir();
        else window.addEventListener("load", pedir, { once: true });
      },
      { rootMargin: "100% 0px" }
    );
    vigia.observe(marco);
    document.addEventListener("visibilitychange", ajustar);

    // ---------- Cursor y toques ----------
    const donde = (e: { clientX: number; clientY: number }) => {
      const r = marco.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    };
    const alMover = (e: PointerEvent) => {
      if (mirando) apuntar(donde(e));
      else if (e.pointerType === "mouse") mar?.puntero(donde(e));
    };
    const alSalir = () => mar?.puntero(null);
    const alTocar = (e: MouseEvent) => {
      if (mirando) return;
      if ((e.target as Element | null)?.closest("a, button, input, textarea, label, li")) return;
      const p = donde(e);
      if (p.y <= 1) mar?.tocar(p.x, p.y);
    };
    seccion.addEventListener("pointermove", alMover as EventListener);
    seccion.addEventListener("pointerleave", alSalir);
    seccion.addEventListener("click", alTocar as EventListener);

    // ---------- El catalejo ----------
    const aro = tubo.current;
    const llave = boton.current;
    let mirando = false;
    let punto = { x: 0.5, y: 0.45 }; // de 0 a 1
    function apuntar(p: { x: number; y: number }) {
      if (!aro || !mar) return;
      const w = marco!.clientWidth, h = marco!.clientHeight, r = Math.min(w * 0.42, h * 0.33);
      punto = { x: Math.min(1, Math.max(0, p.x)), y: Math.min(1, Math.max(0, p.y)) };
      const x = Math.min(w - r * 0.7, Math.max(r * 0.7, punto.x * w)), y = Math.min(h - r * 0.7, Math.max(r * 0.9, punto.y * h));
      aro.style.width = aro.style.height = `${2 * r}px`;
      aro.style.transform = `translate3d(${x - r}px, ${y - r}px, 0)`;
      mar.catalejo({ x, y, r });
    }
    function mirar(si: boolean) {
      if (!aro || !llave || !mar || mirando === si) return;
      mirando = si;
      seccion.toggleAttribute("data-mirando", si);
      llave.setAttribute("aria-pressed", String(si));
      if (si) apuntar(mar.faro() ?? punto);
      else mar.catalejo(null);
    }
    const alPulsar = () => mirar(!mirando);
    const alTeclear = (e: KeyboardEvent) => {
      if (!mirando) return;
      if (e.key === "Escape") return mirar(false);
      const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!m) return;
      e.preventDefault();
      apuntar({ x: punto.x + (m[0] * PASO) / marco.clientWidth, y: punto.y + (m[1] * PASO) / marco.clientHeight });
    };
    llave?.addEventListener("click", alPulsar);
    window.addEventListener("keydown", alTeclear);
    const talla = new ResizeObserver(() => mirando && apuntar(punto));
    talla.observe(marco);

    // Si la persona activa «menos movimiento» con la página abierta.
    const alCambiar = () => quieto.matches && terminar();
    quieto.addEventListener("change", alCambiar);

    function terminar() {
      if (fin) return;
      fin = true;
      ocupar(yo, 0, ajustar);
      clearTimeout(calma);
      ojo.disconnect();
      vigia.disconnect();
      talla.disconnect();
      window.removeEventListener("load", pedir);
      window.removeEventListener("load", alCargar);
      document.removeEventListener("visibilitychange", ajustar);
      quieto.removeEventListener("change", alCambiar);
      seccion.removeEventListener("pointermove", alMover as EventListener);
      seccion.removeEventListener("pointerleave", alSalir);
      seccion.removeEventListener("click", alTocar as EventListener);
      llave?.removeEventListener("click", alPulsar);
      window.removeEventListener("keydown", alTeclear);
      llave?.removeAttribute("data-listo");
      seccion.removeAttribute("data-mirando");
      mar?.destruir();
      lienzo.remove();
    }
    return terminar;
  }, [escena, catalejo]);

  return (
    <>
      <div ref={caja} aria-hidden="true" data-mar={escena} className={`absolute overflow-hidden bg-deep ${className}`}>
        <picture>
          <source media="(max-aspect-ratio: 17/20)" srcSet={`/mar/${escena}-alto.webp`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/mar/${escena}-ancho.webp`}
            alt=""
            decoding="async"
            loading={prioridad ? "eager" : "lazy"}
            fetchPriority={prioridad ? "high" : "auto"}
            className="mar-foto absolute inset-0 h-full w-full object-cover"
            style={{ "--mira": MIRA[escena] } as React.CSSProperties}
          />
        </picture>
        <div ref={hueco} className="absolute inset-0" />
      </div>
      {catalejo && (
        <>
          <div aria-hidden="true" className={`catalejo absolute overflow-hidden ${className}`}>
            <div ref={tubo} className="catalejo__tubo" />
          </div>
          <button ref={boton} type="button" aria-pressed="false" className="catalejo-boton font-display font-semibold">
            <Catalejo />
            <span className="catalejo-boton__abrir">Mirar a lo lejos</span>
            <span className="catalejo-boton__cerrar">Guardar el catalejo</span>
          </button>
        </>
      )}
    </>
  );
}
