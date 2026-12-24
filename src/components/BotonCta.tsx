import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import type { ColorCta } from "@/lib/consultas";

/**
 * El boton de llamado a la accion de DOFI. Una sola definicion para todo el
 * sitio: si cambia, cambia en todos lados.
 *
 * REDISEÑO DEL 2026-12-24. Era una pastilla naranja con aro blanco, flecha y
 * un destello que la cruzaba cada siete segundos: el boton de cualquier
 * plantilla. Ahora es una placa recta en dos piezas, el texto y un bloque de
 * tinta con la flecha. Al pasar el cursor, la tinta se desborda como una ola y
 * cubre la placa entera.
 *
 * COLOR COMO DATO: el color puede venir del panel (banners del Inicio), asi que
 * llega por variables y no por clases (una clase armada en tiempo de ejecucion
 * no sobrevive al purgado de CSS). Los estilos estan en globals.css
 * (.boton-dofi). `bg` es la placa y `fg` la tinta: en reposo el texto va en
 * tinta sobre la placa y, al pasar el cursor, al reves. Todas las parejas pasan
 * WCAG AA en los dos estados: naranja 6,5:1 · morado 10,2:1 · blanco 17,8:1 ·
 * oscuro 19,1:1 · feniax 5,35:1 · feniax-morado 8,6:1.
 */
/** Las 4 del panel + las 2 de la pagina FENIAX (brandbook FENIAX). */
export type ColorBoton = ColorCta | "feniax" | "feniax-morado";

export const PALETAS_CTA: Record<ColorBoton, { bg: string; fg: string }> = {
  naranja: { bg: "#F47B20", fg: "#1A0F3D" },
  morado: { bg: "#4B2A93", fg: "#FFFFFF" },
  blanco: { bg: "#FFFFFF", fg: "#1A0F3D" },
  oscuro: { bg: "#120A26", fg: "#FFFFFF" },
  feniax: { bg: "#ED6D19", fg: "#2A1638" },
  "feniax-morado": { bg: "#792883", fg: "#FFFFFF" },
};

/** "medio" (pedido del 2026-10-20, cierre de Asesorías): un paso menos que
 *  "grande". */
export type TamanoBoton = "normal" | "medio" | "grande";

/** Clases y variables del boton, para quien necesite el MISMO boton como
 *  <button> (el envio del formulario) y no como enlace. */
export function clasesBoton(tamano: TamanoBoton = "normal"): string {
  return `boton-dofi boton-dofi--${tamano} font-display font-bold`;
}

export function estiloBoton(color: ColorBoton = "naranja"): React.CSSProperties {
  const paleta = PALETAS_CTA[color];
  return { "--placa": paleta.bg, "--tinta": paleta.fg } as React.CSSProperties;
}

/** Lo de adentro: el texto y el bloque con la flecha (u otro icono). */
export function ContenidoBoton({ children, icono }: { children: ReactNode; icono?: ReactNode }) {
  return (
    <>
      <span className="boton-dofi__texto">{children}</span>
      <span aria-hidden="true" className="boton-dofi__flecha">
        {icono ?? <ArrowRight size="1.2em" weight="bold" />}
      </span>
    </>
  );
}

export function BotonCta({
  texto,
  enlace,
  color = "naranja",
  esExterno,
  tamano = "normal",
}: {
  texto: string;
  enlace: string;
  color?: ColorBoton;
  /** Si no se indica, se deduce del enlace: una ruta del sitio empieza con
   *  "/"; todo lo demas (https://, mailto:, tel:) sale del sitio. */
  esExterno?: boolean;
  tamano?: TamanoBoton;
}) {
  const externo = esExterno ?? !enlace.startsWith("/");
  const clases = clasesBoton(tamano);
  const estilo = estiloBoton(color);
  const contenido = <ContenidoBoton>{texto}</ContenidoBoton>;

  // Enlace externo: pestaña nueva + rel de seguridad. Interno: <Link> de
  // Next, que hace la navegacion del lado del cliente y precarga la ruta.
  return externo ? (
    <a href={enlace} target="_blank" rel="noopener noreferrer" className={clases} style={estilo}>
      {contenido}
    </a>
  ) : (
    <Link href={enlace} className={clases} style={estilo}>
      {contenido}
    </Link>
  );
}
