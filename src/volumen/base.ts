/**
 * Lo común de las dos piezas con volumen de ChatBots/CRM: el celular
 * (telefono.ts) y el embudo (embudo.ts). WebGL 2 a mano, sin librerías, igual
 * que el mar (src/mar/).
 */

export type GL = WebGL2RenderingContext;

export function abrir(lienzo: HTMLCanvasElement): GL | null {
  return lienzo.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
}

export type Programa = { p: WebGLProgram; usar(): void; u(nombre: string): WebGLUniformLocation | null; borrar(): void };

/** Encarga el programa a la tarjeta gráfica, sin esperarlo: ver `preparados`. */
export function programa(gl: GL, vert: string, frag: string): Programa {
  const cabeza = "#version 300 es\nprecision highp float;\n";
  const p = gl.createProgram()!;
  for (const [tipo, fuente] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, cabeza + fuente);
    gl.compileShader(s);
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  const sitios = new Map<string, WebGLUniformLocation | null>();
  return {
    p,
    usar: () => gl.useProgram(p),
    u(n) {
      if (!sitios.has(n)) sitios.set(n, gl.getUniformLocation(p, n));
      return sitios.get(n)!;
    },
    borrar: () => gl.deleteProgram(p),
  };
}

const respiro = (ms = 0) => new Promise<void>((ok) => setTimeout(ok, ms));

/** Espera a que la tarjeta gráfica termine los programas sin detener la página
 *  (en Windows tarda cerca de un segundo). Falso: no se puede dibujar. */
export async function preparados(gl: GL, programas: Programa[], cancelado: () => boolean): Promise<boolean> {
  const paralelo = gl.getExtension("KHR_parallel_shader_compile");
  if (paralelo) {
    const listos = () => programas.every((x) => gl.getProgramParameter(x.p, paralelo.COMPLETION_STATUS_KHR));
    for (let k = 0; k < 400 && !cancelado() && !listos(); k++) await respiro(25);
  } else await respiro();
  if (cancelado() || gl.isContextLost()) return false;
  for (const x of programas)
    if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) {
      console.warn("El dibujo 3D no pudo prepararse:", gl.getProgramInfoLog(x.p), gl.getAttachedShaders(x.p)?.map((s) => gl.getShaderInfoLog(s)).join("\n"));
      return false;
    }
  return true;
}

/**
 * El ritmo del dibujo: todos los cuadros si el equipo puede; si se queda corto,
 * uno de cada dos, para que lo demás de la página siga fluido.
 */
export function crearRitmo() {
  let antes = 0, media = 16, vistos = 0, lento = false, toca = true;
  return (ahora: number): boolean => {
    const paso = ahora - antes;
    antes = ahora;
    // Las pausas largas (otra pestaña, una carga) no cuentan.
    if (paso < 100) {
      media += (paso - media) * 0.04;
      if (++vistos > 60 && media > 20) lento = true;
    }
    toca = !lento || !toca;
    return toca;
  };
}

export type Malla = { dibujar(copias?: number): void; borrar(): void };

/** Una malla con sus atributos seguidos (0, 1, 2…), de los tamaños dados. */
export function malla(gl: GL, datos: number[], tamanos: number[], indices: number[]): Malla {
  const vao = gl.createVertexArray();
  const vbo = gl.createBuffer();
  const ibo = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(datos), gl.STATIC_DRAW);
  const paso = tamanos.reduce((a, b) => a + b, 0) * 4;
  let desde = 0;
  tamanos.forEach((n, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, paso, desde);
    desde += n * 4;
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return {
    dibujar(copias) {
      gl.bindVertexArray(vao);
      if (copias) gl.drawElementsInstanced(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0, copias);
      else gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    },
    borrar() {
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
    },
  };
}

/** Une filas de vértices vecinas (cada una de `ancho` puntos) con triángulos. */
export function coser(filas: number, ancho: number, cerrado: boolean): number[] {
  const r: number[] = [];
  for (let f = 0; f < filas - 1; f++)
    for (let i = 0; i < (cerrado ? ancho : ancho - 1); i++) {
      const a = f * ancho + i, b = f * ancho + ((i + 1) % ancho);
      r.push(a, b, a + ancho, b, b + ancho, a + ancho);
    }
  return r;
}

/**
 * El estudio de fotos: qué luz llega desde cada dirección. Lo reflejan el metal,
 * el cristal y las cuentas. Una pantalla de luz blanca arriba a la izquierda,
 * una tira naranja a la derecha y otra violeta a la izquierda, sobre penumbra
 * berenjena. `y` crece hacia ARRIBA; `z`, hacia quien mira.
 *
 * Se calcula una sola vez, aquí, y queda en una imagen que los sombreadores
 * consultan: cuesta menos por cuadro que hacer la cuenta en cada punto.
 */
type V = [number, number, number];
const punto = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unidad = (a: V): V => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};
const suave = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Cada luz: desde dónde, hacia dónde es «arriba», medio ancho y medio alto, color. */
const LUCES = (
  [
    [[-0.55, 0.62, 0.55], [0, 1, 0], 0.42, 0.3, [2.9, 2.75, 2.84]],
    [[0.8, 0.14, -0.5], [0, 1, 0], 0.26, 0.8, [3.2, 1.0, 0.22]],
    [[-0.98, -0.1, -0.1], [0, 1, 0], 0.24, 0.8, [1.05, 0.58, 1.7]],
    [[0.35, 0.9, -0.25], [0, 0, 1], 0.9, 0.1, [1.4, 1.3, 1.26]],
  ] as [V, V, number, number, V][]
).map(([de, arriba, ancho, alto, color]) => {
  const d = unidad(de), v = unidad(cruz(d, arriba));
  return { d, v, w: cruz(v, d), ancho, alto, color };
});
const TOPE = 5;

const W = 256, H = 128;
/** Se calcula una vez por visita: la comparten el celular y el embudo. */
let hecho: Uint8Array | null = null;
function pixeles(): Uint8Array {
  if (hecho) return hecho;
  const E = 0.07;
  const px = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const a = ((i + 0.5) / W - 0.5) * Math.PI * 2, b = ((j + 0.5) / H) * Math.PI;
      const r: V = [Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)];
      const k = suave(-0.9, 0.9, r[1]), piso = suave(0.1, -0.9, r[1]) * 0.35;
      const c = [0.03 + 0.12 * k + 0.95 * piso, 0.012 + 0.058 * k + 0.38 * piso, 0.045 + 0.155 * k + 0.16 * piso];
      for (const l of LUCES) {
        const f = punto(r, l.d);
        if (f <= 0) continue;
        const m = suave(l.ancho + E, l.ancho - E, Math.abs(punto(r, l.v) / f)) * suave(l.alto + E, l.alto - E, Math.abs(punto(r, l.w) / f));
        for (let n = 0; n < 3; n++) c[n] += l.color[n] * m;
      }
      for (let n = 0; n < 3; n++) px[(j * W + i) * 4 + n] = Math.round(Math.sqrt(Math.min(1, c[n] / TOPE)) * 255);
      px[(j * W + i) * 4 + 3] = 255;
    }
  return (hecho = px);
}

/** Deja la imagen del estudio puesta en la unidad 1 (uEstudio). */
export function crearEstudio(gl: GL): WebGLTexture {
  const t = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixeles());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  return t;
}

/** Lo que consultan los sombreadores. `aspero`: 0 espejo, 1 mate. */
export const ESTUDIO = /* glsl */ `
uniform sampler2D uEstudio;
vec3 estudio(vec3 r, float aspero) {
  vec2 p = vec2(atan(r.x, r.z) * 0.1591549 + 0.5, acos(clamp(r.y, -1.0, 1.0)) * 0.3183099);
  vec3 c = textureLod(uEstudio, p, aspero * 6.0).rgb;
  return c * c * ${TOPE.toFixed(1)};
}
/** De la luz a la pantalla: comprime los brillos sin quemarlos. */
vec3 revelar(vec3 c) {
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}
`;

/** La densidad del dibujo: nítido sin cargar de más la tarjeta gráfica. */
export const densidad = () => Math.min(2, Math.max(1, window.devicePixelRatio || 1));
