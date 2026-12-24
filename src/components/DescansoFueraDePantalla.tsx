"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Lo que no se ve, descansa: pone `data-lejos` en cada sección que está fuera
 * de la pantalla y globals.css detiene ahí las animaciones de CSS.
 *
 * POR QUÉ: al bajar, el navegador recalcula en cada cuadro todas las animaciones
 * de la página, se vean o no. Con olas, burbujas, carruseles y delfines en todas
 * las secciones, eso era la mitad del trabajo (medido el 2026-12-24).
 *
 * Las animaciones ligadas al scroll quedan fuera (ver globals.css): no gastan
 * con la página quieta y necesitan saber dónde van.
 */
export function DescansoFueraDePantalla() {
  const ruta = usePathname();
  useEffect(() => {
    const secciones = [...document.querySelectorAll<HTMLElement>("main > *, main section, footer")];
    const ojo = new IntersectionObserver((avisos) => avisos.forEach((a) => a.target.toggleAttribute("data-lejos", !a.isIntersecting)), {
      rootMargin: "20% 0px",
    });
    secciones.forEach((s) => ojo.observe(s));
    return () => {
      ojo.disconnect();
      secciones.forEach((s) => s.removeAttribute("data-lejos"));
    };
  }, [ruta]);
  return null;
}
