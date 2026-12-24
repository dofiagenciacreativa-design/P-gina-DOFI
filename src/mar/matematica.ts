/** Lo mínimo de matemática 3D que usa el mar (src/mar/motor.ts). Sin librerías. */

export type V3 = [number, number, number];

export const suma = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const escala = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const cruz = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const largo = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export function unitario(a: V3): V3 {
  const l = largo(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
export const limitar = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const mezclar = (a: number, b: number, t: number) => a + (b - a) * t;
export function suave(a: number, b: number, v: number) {
  const t = limitar((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Matrices 4x4 en orden de columnas, como las espera WebGL. */
export type M4 = Float32Array;

export function multiplicar(a: M4, b: M4): M4 {
  const r = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let f = 0; f < 4; f++)
      r[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] + a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3];
  return r;
}

/**
 * Proyección «con desplazamiento»: (cx, cy) es el rayo del centro de la imagen
 * y (tx, ty) la mitad de lo que abarca. Así el horizonte se coloca a la altura
 * que se quiera sin inclinar la cámara, y el catalejo es la misma fórmula con
 * un (tx, ty) más chico.
 */
export function proyeccion(cx: number, cy: number, tx: number, ty: number, cerca: number, lejos: number): M4 {
  const m = new Float32Array(16);
  m[0] = 1 / tx;
  m[5] = 1 / ty;
  m[8] = cx / tx;
  m[9] = cy / ty;
  m[10] = -(lejos + cerca) / (lejos - cerca);
  m[11] = -1;
  m[14] = (-2 * lejos * cerca) / (lejos - cerca);
  return m;
}

/** Vista de una cámara con ejes dados (derecha, arriba, adelante). */
export function vista(pos: V3, der: V3, arr: V3, ade: V3): M4 {
  const p = (e: V3) => -(e[0] * pos[0] + e[1] * pos[1] + e[2] * pos[2]);
  return new Float32Array([
    der[0], arr[0], -ade[0], 0,
    der[1], arr[1], -ade[1], 0,
    der[2], arr[2], -ade[2], 0,
    p(der), p(arr), -p(ade), 1,
  ]);
}

/** Posición + rumbo (giro en Y) + balanceo (Z) + cabeceo (X) + escala. */
export function modelo(pos: V3, rumbo: number, cabeceo: number, balanceo: number, k: number): M4 {
  const cy = Math.cos(rumbo), sy = Math.sin(rumbo);
  const cz = Math.cos(cabeceo), sz = Math.sin(cabeceo);
  const cx = Math.cos(balanceo), sx = Math.sin(balanceo);
  const Ry = new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]);
  const Rz = new Float32Array([cz, sz, 0, 0, -sz, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const Rx = new Float32Array([1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1]);
  const r = multiplicar(multiplicar(Ry, Rz), Rx);
  for (let i = 0; i < 12; i++) r[i] *= k;
  r[12] = pos[0];
  r[13] = pos[1];
  r[14] = pos[2];
  return r;
}

/** Azar repetible: el mar se ve igual en cada visita. */
export function azar(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexARgb(hex: string): V3 {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
