import { multiplicar, unitario, cruz, resta, vista, proyeccion, type M4, type V3 } from "@/mar/matematica";
import { ESTUDIO, abrir, coser, crearEstudio, densidad, malla, preparados, programa } from "./base";

/**
 * El embudo de ventas, con volumen: cinco tramos de cristal, uno por etapa, con
 * su aro de metal. Las personas son cuentas de luz que entran por arriba, bajan
 * girando como en un remolino, cambian de violeta a naranja y caen al agua
 * convertidas en venta.
 *
 * Los ejes: `y` hacia arriba, el embudo de pie en el centro.
 */
export const ESCENA_EMBUDO = { ancho: 760, alto: 720 } as const;
export const ETAPAS_EMBUDO = 5;

const GENTE = 130;
const COLA = 18;
const AGUA = -1.42;
/** Cuánto ocupa cada tramo del alto total (el resto es el hueco entre tramos). */
const LLENO = 0.8;

const radio = (t: number) => 0.2 + 0.86 * Math.pow(1 - t, 1.3);
const altura = (t: number) => 1.12 - 2.08 * t;

/** El recorrido de una persona, de 0 (llega) a 1 (cae al agua). */
const CAMINO = /* glsl */ `
float radio(float t) { return 0.2 + 0.86 * pow(max(1.0 - t, 0.0), 1.3); }
vec3 camino(float s, float fase, float pega) {
  float t = (s - 0.09) / 0.80;
  float k = clamp(t, 0.0, 1.0);
  float r = radio(k) - 0.075 * pega;
  float y = 1.12 - 2.08 * k;
  if (t < 0.0) { r += t * t * 30.0; y += t * t * 15.0; }
  if (t > 1.0) { float c = (t - 1.0) / 0.1375; r = mix(r, 0.015, sqrt(min(c, 1.0))); y -= 0.46 * c * c; }
  float a = fase - 6.2832 * (1.25 * t + 1.9 * k * k * k);
  return vec3(cos(a) * r, y, sin(a) * r);
}
vec3 tono(float s) {
  float k = smoothstep(0.22, 0.86, s);
  return mix(vec3(0.50, 0.26, 1.0), vec3(1.0, 0.33, 0.045), k);
}
`;

const VERT_TRAMO = /* glsl */ `
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
uniform mat4 uVP; uniform float uBrillo;
out vec3 vP; out vec3 vN;
void main() {
  float k = 1.0 + 0.045 * uBrillo;
  vP = vec3(p.x * k, p.y, p.z * k);
  vN = n;
  gl_Position = uVP * vec4(vP, 1.0);
}`;

const FRAG_CRISTAL = /* glsl */ `
in vec3 vP; in vec3 vN;
uniform vec3 uOjo; uniform float uBrillo; uniform float uHondo; uniform float uMitad;
out vec4 sale;
${ESTUDIO}
void main() {
  // Dos pasadas: primero la mitad de atrás, al final la de adelante.
  float lado = dot(vP.xz, normalize(uOjo.xz)) * uMitad;
  if (lado < 0.0) discard;
  vec3 N = normalize(vN);
  vec3 V = normalize(uOjo - vP);
  float mira = abs(dot(N, V));
  if (dot(N, V) < 0.0) N = -N;
  float roce = pow(1.0 - mira, 3.0);
  vec3 tinte = mix(vec3(0.115, 0.024, 0.30), vec3(0.62, 0.085, 0.010), smoothstep(0.10, 1.0, uHondo));
  vec3 calor = mix(tinte, vec3(1.0, 0.17, 0.016), 0.8);
  vec3 cuerpo = mix(tinte * 0.50, calor * 0.62, uBrillo) * (0.5 + 1.1 * roce);
  vec3 espejo = estudio(reflect(-V, N), 0.03) * mix(0.035, 0.55, roce) * mix(vec3(1.0), tinte * 2.6 + 0.25, 0.55);
  espejo += calor * uBrillo * roce * 0.7;
  float a = clamp(mix(0.34, 0.86, roce) + 0.12 * uBrillo, 0.0, 0.94);
  if (uMitad > 0.0) a *= 0.62;
  sale = vec4(min(revelar(cuerpo) * a + revelar(espejo) * 0.55, vec3(1.0)), a);
}`;

const FRAG_ARO = /* glsl */ `
in vec3 vP; in vec3 vN;
uniform vec3 uOjo; uniform float uBrillo; uniform float uHondo; uniform float uSoloLuz;
out vec4 sale;
${ESTUDIO}
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(uOjo - vP);
  float roce = pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 F = mix(mix(vec3(0.80, 0.66, 0.92), vec3(1.0, 0.66, 0.46), uHondo), vec3(1.0), roce);
  vec3 luz = vec3(1.0, 0.20, 0.022) * uBrillo;
  vec3 c = F * (estudio(reflect(-V, N), 0.12) + 0.03) + luz * 1.15;
  sale = uSoloLuz > 0.5 ? vec4(vec3(1.0, 0.24, 0.02) * uBrillo * 0.6, 0.0) : vec4(revelar(c), 1.0);
}`;

const VERT_CUENTA = /* glsl */ `
layout(location=0) in vec2 q; layout(location=1) in vec4 a;
uniform mat4 uVP; uniform mat4 uV; uniform float uT; uniform vec2 uLente;
out vec2 vQ; out vec3 vTono; out float vVe;
${CAMINO}
void main() {
  float s = fract(a.x + uT * a.z);
  vec3 c = camino(s, a.y, 1.0);
  float talla = a.w * smoothstep(0.0, 0.05, s) * smoothstep(1.0, 0.985, s);
  vec4 p = uVP * vec4(c, 1.0);
  p.xy += q * talla * uLente;
  gl_Position = p;
  vQ = q; vTono = tono(s); vVe = smoothstep(0.0, 0.05, s);
}`;
const FRAG_CUENTA = /* glsl */ `
in vec2 vQ; in vec3 vTono; in float vVe; uniform float uSoloLuz; out vec4 sale;
${ESTUDIO}
void main() {
  float d = dot(vQ, vQ);
  if (d > 1.0) discard;
  vec3 N = vec3(vQ, sqrt(1.0 - d));
  float roce = pow(1.0 - N.z, 3.0);
  vec3 base = pow(vTono, vec3(2.0));
  vec3 c = base * (0.75 + 0.8 * max(dot(N, normalize(vec3(-0.4, 0.75, 0.55))), 0.0));
  c += estudio(reflect(vec3(0.0, 0.0, -1.0), N), 0.08) * mix(0.10, 0.6, roce);
  float a = smoothstep(1.0, 0.82, d) * vVe;
  sale = uSoloLuz > 0.5 ? vec4(vTono * a * 0.55, 0.0) : vec4(revelar(c) * a, a);
}`;

const VERT_COLA = /* glsl */ `
layout(location=0) in vec2 q; layout(location=1) in vec4 a;
uniform mat4 uVP; uniform float uT; uniform float uAspecto;
out float vF; out float vL; out vec3 vTono;
${CAMINO}
void main() {
  float s = fract(a.x + uT * a.z);
  float atras = s - q.x * 0.052;
  vec4 p = uVP * vec4(camino(atras, a.y, 1.0), 1.0);
  vec4 o = uVP * vec4(camino(atras - 0.002, a.y, 1.0), 1.0);
  vec2 d = (p.xy / p.w - o.xy / o.w) * vec2(uAspecto, 1.0);
  vec2 n = normalize(vec2(-d.y, d.x) + 1e-6);
  p.xy += n / vec2(uAspecto, 1.0) * q.y * a.w * (1.0 - q.x * 0.85) * 0.62;
  gl_Position = p;
  vF = (1.0 - q.x) * smoothstep(0.0, 0.07, atras) * smoothstep(1.0, 0.94, s);
  vL = q.y; vTono = tono(s);
}`;
const FRAG_COLA = /* glsl */ `
in float vF; in float vL; in vec3 vTono; uniform float uFuerza; out vec4 sale;
void main() {
  float b = 1.0 - abs(vL);
  sale = vec4(vTono * vF * vF * b * uFuerza, 0.0);
}`;

const VERT_AGUA = /* glsl */ `
layout(location=0) in vec2 q; uniform mat4 uVP; out vec3 vP;
void main() { vP = vec3(q.x * 1.7, ${AGUA.toFixed(2)}, q.y * 1.7); gl_Position = uVP * vec4(vP, 1.0); }`;
const FRAG_AGUA = /* glsl */ `
in vec3 vP; uniform vec3 uOjo; uniform float uT; uniform float uBrillo; out vec4 sale;
${ESTUDIO}
void main() {
  float d = length(vP.xz);
  // Las ondas de cada venta que cae.
  float o = sin(d * 30.0 - uT * 5.0) * exp(-d * 2.2) + 0.35 * sin(d * 17.0 - uT * 3.1) * exp(-d * 1.4);
  vec2 dir = vP.xz / max(d, 1e-3);
  vec3 N = normalize(vec3(-dir.x * o * 0.30, 1.0, -dir.y * o * 0.30));
  vec3 V = normalize(uOjo - vP);
  float roce = 0.05 + 0.95 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  float borde = smoothstep(1.18, 0.2, d);
  vec3 c = estudio(reflect(-V, N), 0.10) * (0.10 + roce);
  float luz = exp(-d * 3.0) * (0.45 + 0.35 * uBrillo);
  c += vec3(1.0, 0.15, 0.014) * luz * (0.65 + 0.6 * o);
  c += vec3(1.0, 0.20, 0.03) * max(o, 0.0) * exp(-d * 1.9) * 0.4;
  float a = borde * 0.55;
  sale = vec4(revelar(c) * borde, a);
}`;

const VERT_TODO = `layout(location=0) in vec2 q; out vec2 vT; void main() { vT = q * 0.5 + 0.5; gl_Position = vec4(q, 0.0, 1.0); }`;
const FRAG_DESENFOQUE = /* glsl */ `
in vec2 vT; uniform sampler2D uFoto; uniform vec2 uPaso; uniform float uGana; out vec4 sale;
void main() {
  vec3 c = texture(uFoto, vT).rgb * 0.204;
  float w[4] = float[4](0.180, 0.123, 0.066, 0.028);
  for (int i = 0; i < 4; i++) {
    vec2 o = uPaso * (float(i) + 1.0);
    c += (texture(uFoto, vT + o).rgb + texture(uFoto, vT - o).rgb) * w[i];
  }
  sale = vec4(c * uGana, 0.0);
}`;

/** Gira un perfil cerrado alrededor del eje: [radio, y, normal radial, normal y]. */
function torno(perfil: number[][], vueltas = 96) {
  const datos: number[] = [];
  for (const [r, y, nr, ny] of perfil)
    for (let i = 0; i < vueltas; i++) {
      const a = (i / vueltas) * Math.PI * 2;
      datos.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * nr, ny, Math.sin(a) * nr);
    }
  return { datos, indices: coser(perfil.length, vueltas, true) };
}

function perfilTramo(t0: number, t1: number) {
  const G = 0.045, N = 8;
  const fuera: number[][] = [], dentro: number[][] = [];
  for (let i = 0; i <= N; i++) {
    const t = t0 + ((t1 - t0) * i) / N;
    const dr = (radio(t + 0.002) - radio(t - 0.002)) / 0.004, dy = -2.08;
    const l = Math.hypot(dr, dy);
    const [nr, ny] = [-dy / l, dr / l];
    fuera.push([radio(t), altura(t), nr, ny]);
    dentro.unshift([radio(t) - G * nr, altura(t) - G * ny, -nr, -ny]);
  }
  return [...fuera, ...dentro, fuera[0]];
}
function perfilAro(t: number, g: number) {
  return Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return [radio(t) - 0.02 + Math.cos(a) * g, altura(t) + Math.sin(a) * g, Math.cos(a), Math.sin(a)];
  });
}

/** La cámara: mira el embudo un poco desde arriba, para que se vea la boca. */
function camara(x: number, y: number) {
  const giro = x * 0.22, sube = 0.36 + y * 0.08, lejos = 6.4;
  const ojo: V3 = [Math.sin(giro) * Math.cos(sube) * lejos, Math.sin(sube) * lejos - 0.12, Math.cos(giro) * Math.cos(sube) * lejos];
  const ade = unitario(resta([0, -0.12, 0], ojo));
  const der = unitario(cruz(ade, [0, 1, 0]));
  const V = vista(ojo, der, cruz(der, ade), ade);
  const ty = 0.272, tx = (ty * ESCENA_EMBUDO.ancho) / ESCENA_EMBUDO.alto;
  return { ojo, V, P: proyeccion(0, 0, tx, ty, 1, 20) as M4, lente: [1 / tx, 1 / ty] };
}

/** Dónde queda el borde derecho de un tramo, en % del dibujo: ahí nace la línea
 *  que lo une con su tarjeta (EmbudoRemolino.tsx). */
export function bordeDerecho(etapa: number) {
  const c = camara(0, 0);
  const t = (etapa + LLENO * 0.45) / ETAPAS_EMBUDO;
  const m = multiplicar(c.P, c.V);
  const [x, y] = [radio(t), altura(t)];
  const w = m[3] * x + m[7] * y + m[15];
  return { x: 50 + (50 * (m[0] * x + m[4] * y + m[12])) / w, y: 50 - (50 * (m[1] * x + m[5] * y + m[13])) / w };
}

export interface Cuadro {
  t: number;
  dt: number;
  etapa: number;
  /** El cursor sobre el dibujo, de -1 a 1. */
  x: number;
  y: number;
}
export interface Embudo {
  dibujar(c: Cuadro): void;
  medir(): void;
  destruir(): void;
}

export async function crearEmbudo(lienzo: HTMLCanvasElement, cancelado: () => boolean = () => false): Promise<Embudo | null> {
  const gl = abrir(lienzo);
  if (!gl) return null;
  const P = {
    cristal: programa(gl, VERT_TRAMO, FRAG_CRISTAL),
    aro: programa(gl, VERT_TRAMO, FRAG_ARO),
    cuenta: programa(gl, VERT_CUENTA, FRAG_CUENTA),
    cola: programa(gl, VERT_COLA, FRAG_COLA),
    agua: programa(gl, VERT_AGUA, FRAG_AGUA),
    borroso: programa(gl, VERT_TODO, FRAG_DESENFOQUE),
  };

  if (!(await preparados(gl, Object.values(P), cancelado))) return null;
  const estudio = crearEstudio(gl);

  const tramos = Array.from({ length: ETAPAS_EMBUDO }, (_, i) => {
    const t0 = i / ETAPAS_EMBUDO, t1 = (i + LLENO) / ETAPAS_EMBUDO;
    const v = torno(perfilTramo(t0, t1)), a = torno(perfilAro(t0, 0.026 - i * 0.002)), b = torno(perfilAro(t1, 0.013));
    return { vidrio: malla(gl, v.datos, [3, 3], v.indices), aro: malla(gl, a.datos, [3, 3], a.indices), pie: malla(gl, b.datos, [3, 3], b.indices) };
  });

  // Las personas: siempre las mismas, repartidas a lo largo del recorrido.
  let semilla = 11;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646;
  const gente = Array.from({ length: GENTE }, (_, i) => [(i + azar() * 0.9) / GENTE, azar() * 6.2832, 0.052 + azar() * 0.012, 0.02 + azar() * 0.022]).flat();
  const datosGente = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, datosGente);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gente), gl.STATIC_DRAW);
  const conGente = (puntos: number[], indices: number[]) => {
    const m = malla(gl, puntos, [2], indices);
    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer(), ibo = gl.createBuffer();
    m.borrar();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(puntos), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, datosGente);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return () => {
      gl.bindVertexArray(vao);
      gl.drawElementsInstanced(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0, GENTE);
    };
  };
  const cuadro = [-1, -1, 1, -1, 1, 1, -1, 1];
  const cuentas = conGente(cuadro, [0, 1, 2, 0, 2, 3]);
  const colas = conGente(Array.from({ length: COLA + 1 }, (_, i) => [i / COLA, -1, i / COLA, 0, i / COLA, 1]).flat(), coser(COLA + 1, 3, false));
  const plano = malla(gl, cuadro, [2], [0, 1, 2, 0, 2, 3]);

  // El resplandor: la luz sola, a un cuarto de tamaño y desenfocada.
  const fotos = [0, 1].map(() => ({ f: gl.createFramebuffer(), t: gl.createTexture() }));
  let W = 1, H = 1, w4 = 1, h4 = 1;
  const brillo = new Array(ETAPAS_EMBUDO).fill(0);

  return {
    medir() {
      const d = Math.min(1.5, densidad());
      W = Math.max(1, Math.round(lienzo.clientWidth * d));
      H = Math.max(1, Math.round(lienzo.clientHeight * d));
      if (lienzo.width !== W || lienzo.height !== H) {
        lienzo.width = W;
        lienzo.height = H;
      }
      [w4, h4] = [Math.max(1, W >> 2), Math.max(1, H >> 2)];
      for (const { f, t } of fotos) {
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w4, h4, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
          gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    dibujar({ t, dt, etapa, x, y }) {
      const cam = camara(x, y);
      const VP = multiplicar(cam.P, cam.V);
      for (let i = 0; i < brillo.length; i++) brillo[i] += ((i === etapa ? 1 : 0) - brillo[i]) * Math.min(1, dt * 4.5);
      for (const p of Object.values(P)) {
        p.usar();
        gl.uniformMatrix4fv(p.u("uVP"), false, VP);
        gl.uniform3fv(p.u("uOjo"), cam.ojo);
        gl.uniform1f(p.u("uT"), t);
        gl.uniform1i(p.u("uEstudio"), 1);
      }
      const aros = (soloLuz: number) => {
        P.aro.usar();
        gl.uniform1f(P.aro.u("uSoloLuz"), soloLuz);
        tramos.forEach((r, i) => {
          gl.uniform1f(P.aro.u("uBrillo"), brillo[i]);
          gl.uniform1f(P.aro.u("uHondo"), i / (ETAPAS_EMBUDO - 1));
          r.aro.dibujar();
          gl.uniform1f(P.aro.u("uBrillo"), brillo[i] * 0.5);
          r.pie.dibujar();
        });
      };
      const personas = (soloLuz: number) => {
        P.cuenta.usar();
        gl.uniform2fv(P.cuenta.u("uLente"), cam.lente);
        gl.uniform1f(P.cuenta.u("uSoloLuz"), soloLuz);
        cuentas();
      };
      const estelas = (fuerza: number) => {
        P.cola.usar();
        gl.uniform1f(P.cola.u("uAspecto"), W / H);
        gl.uniform1f(P.cola.u("uFuerza"), fuerza);
        gl.blendFunc(gl.ONE, gl.ONE);
        colas();
      };
      const cristales = (mitad: number) => {
        P.cristal.usar();
        gl.uniform1f(P.cristal.u("uMitad"), mitad);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        for (let i = tramos.length - 1; i >= 0; i--) {
          gl.uniform1f(P.cristal.u("uBrillo"), brillo[i]);
          gl.uniform1f(P.cristal.u("uHondo"), i / (ETAPAS_EMBUDO - 1));
          tramos[i].vidrio.dibujar();
        }
      };

      // 1 · La luz sola, para el resplandor.
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0);
      gl.viewport(0, 0, w4, h4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fotos[0].f);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendFunc(gl.ONE, gl.ONE);
      aros(1);
      personas(1);
      estelas(0.8);
      gl.disable(gl.BLEND);
      P.borroso.usar();
      gl.uniform1f(P.borroso.u("uGana"), 1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fotos[1].f);
      gl.bindTexture(gl.TEXTURE_2D, fotos[0].t);
      gl.uniform2f(P.borroso.u("uPaso"), 1.6 / w4, 0);
      plano.dibujar();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fotos[0].f);
      gl.bindTexture(gl.TEXTURE_2D, fotos[1].t);
      gl.uniform2f(P.borroso.u("uPaso"), 0, 1.6 / h4);
      plano.dibujar();

      // 2 · La escena: agua, aros, cristal de atrás, personas, cristal de adelante.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      P.agua.usar();
      gl.uniform1f(P.agua.u("uBrillo"), brillo[ETAPAS_EMBUDO - 1]);
      plano.dibujar();
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      aros(0);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      cristales(-1);
      estelas(1.5);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      personas(0);
      cristales(1);
      gl.depthMask(true);

      // 3 · El resplandor, encima.
      gl.disable(gl.DEPTH_TEST);
      gl.blendFunc(gl.ONE, gl.ONE);
      P.borroso.usar();
      gl.uniform1f(P.borroso.u("uGana"), 1.15);
      gl.uniform2f(P.borroso.u("uPaso"), 1.1 / w4, 1.1 / h4);
      gl.bindTexture(gl.TEXTURE_2D, fotos[0].t);
      plano.dibujar();
    },
    destruir() {
      tramos.forEach((r) => [r.vidrio, r.aro, r.pie].forEach((m) => m.borrar()));
      plano.borrar();
      gl.deleteTexture(estudio);
      fotos.forEach((f) => {
        gl.deleteFramebuffer(f.f);
        gl.deleteTexture(f.t);
      });
      gl.deleteBuffer(datosGente);
      Object.values(P).forEach((p) => p.borrar());
    },
  };
}
