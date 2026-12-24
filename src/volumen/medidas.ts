/** Medidas y giro del celular 3D: lo comparten el dibujo (telefono.ts) y la
 *  pantalla de HTML (Telefono3D.tsx). Va aparte para que el dibujo no pese en la
 *  carga inicial. La unidad, `u`: la pantalla mide 390 u de ancho. */
export const MEDIDAS = {
  /** El escenario: lo que ocupa el dibujo. */
  escena: { ancho: 700, alto: 880 },
  cuerpo: { ancho: 414, alto: 736, radio: 66, grueso: 46 },
  pantalla: { ancho: 390, alto: 712, radio: 54 },
  /** Distancia del ojo (la `perspective` de CSS). */
  ojo: 1750,
} as const;

/** Giro en reposo, en grados: mira hacia el texto y muestra su canto derecho. */
export const REPOSO = { x: 7, y: -25, z: 2.5 };

/** El giro como matriz de columnas: sirve igual para `matrix3d()` y WebGL. */
export function giro(xg: number, yg: number, zg: number): number[] {
  const [x, y, z] = [xg, yg, zg].map((g) => (g * Math.PI) / 180);
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  // rotateX · rotateY · rotateZ, en ese orden, como en CSS.
  return [
    cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz, 0,
    -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz, 0,
    sy, -sx * cy, cx * cy, 0,
    0, 0, 0, 1,
  ];
}

/** Los logos de los canales (trazos de simple-icons, elegidos en el servidor). */
export type Trazos = { whatsapp: string; instagram: string; facebook: string; tiktok: string };
