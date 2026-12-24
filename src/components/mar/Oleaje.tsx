/**
 * El borde de agua entre dos secciones: en vez de cortarse en línea recta, la
 * sección de abajo sube como una ola sobre la de arriba.
 *
 * Va dentro de la sección de ABAJO (que tiene que ser `relative` y no recortar
 * lo que sobresale) y se pinta con su mismo color. Son dos tiras de olas del
 * doble de ancho que se desplazan a distinta velocidad: solo `transform`, lo
 * mueve la tarjeta gráfica sin costo. Con «menos movimiento» quedan quietas.
 *
 * En las secciones que recortan lo que sobresale, el borde va por dentro:
 * `dentro` la dibuja en su filo de abajo con el color de la que SIGUE, y
 * `cuelga` en el de arriba con el color de la ANTERIOR.
 *
 * Decorativo: aria-hidden y sin capturar el puntero.
 */

/** Una ola que se repite sin costura: `n` crestas en 2880 de ancho. */
function ola(n: number, alto: number, base: number): string {
  const paso = 2880 / n;
  let d = `M0 ${base}`;
  for (let i = 0; i < n; i++) {
    const x = i * paso;
    d += ` C ${(x + paso * 0.3).toFixed(0)} ${base}, ${(x + paso * 0.36).toFixed(0)} ${base - alto}, ${(x + paso * 0.52).toFixed(0)} ${base - alto}`;
    d += ` S ${(x + paso * 0.8).toFixed(0)} ${base}, ${(x + paso).toFixed(0)} ${base}`;
  }
  return `${d} V 80 H 0 Z`;
}
const ATRAS = ola(6, 34, 52);
const FRENTE = ola(8, 26, 60);

export function Oleaje({ color, modo = "sube", className = "" }: { color: string; modo?: "sube" | "dentro" | "cuelga"; className?: string }) {
  return (
    <div aria-hidden="true" className={`oleaje oleaje--${modo} ${className}`} style={{ color }}>
      <svg viewBox="0 0 2880 80" preserveAspectRatio="none" className="oleaje__atras" fill="currentColor">
        <path d={ATRAS} />
      </svg>
      <svg viewBox="0 0 2880 80" preserveAspectRatio="none" className="oleaje__frente" fill="currentColor">
        <path d={FRENTE} />
      </svg>
    </div>
  );
}
