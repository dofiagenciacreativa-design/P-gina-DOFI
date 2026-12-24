"use client";

import { useEffect, useRef } from "react";

/**
 * Pide las figuras del Método un poco antes de llegar a él. Con
 * `loading="lazy"` el navegador espera a que cada una sea visible, y como el
 * carril las esconde a la derecha aparecerían tarde, ya con la sección en
 * pantalla.
 */
export function AdelantarImagenes() {
  const marca = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const seccion = marca.current?.closest("section");
    if (!seccion) return;
    const ojo = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        ojo.disconnect();
        for (const img of seccion.querySelectorAll("img")) img.loading = "eager";
      },
      { rootMargin: "1500px 0px" }
    );
    ojo.observe(seccion);
    return () => ojo.disconnect();
  }, []);
  return <span ref={marca} hidden />;
}
