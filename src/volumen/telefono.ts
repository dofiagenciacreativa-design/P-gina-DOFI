import { ESTUDIO, abrir, coser, crearEstudio, densidad, malla, preparados, programa, type Malla } from "./base";
import { MEDIDAS, type Trazos } from "./medidas";

/**
 * El celular de la portada de ChatBots/CRM, con volumen: cuerpo de metal,
 * vidrio, botones y, alrededor, los cuatro canales (WhatsApp, Instagram,
 * Facebook y TikTok) mandando sus mensajes al teléfono.
 *
 * AQUÍ SE DIBUJA TODO MENOS LA PANTALLA. La pantalla es HTML (la conversación
 * en vivo) y va encima con el mismo giro: por eso este archivo usa los ejes y la
 * perspectiva de CSS (x a la derecha, y hacia ABAJO, z hacia quien mira) y una
 * unidad común, `u`: la pantalla mide 390 u de ancho.
 */

/**
 * Los canales: dónde flota cada uno (en u, desde el centro del teléfono). En
 * pantallas angostas se arriman para no salirse.
 */
const CANALES = [
  { x: -274, y: -232, z: -34, g: 0.0, lado: 100 },
  { x: -272, y: 66, z: 26, g: 1.7, lado: 90 },
  { x: 268, y: -276, z: -90, g: 3.1, lado: 92 },
  { x: 276, y: 226, z: -30, g: 4.6, lado: 96 },
];

const VERT = /* glsl */ `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t;
uniform mat3 uGiro; uniform vec3 uSitio; uniform vec2 uMedia; uniform float uOjo;
out vec3 vP; out vec3 vN; out vec2 vT; out vec3 vL;
void main() {
  vec3 w = uGiro * (p + uSitio);
  vP = w; vN = uGiro * n; vT = t; vL = p;
  gl_Position = vec4(w.x / uMedia.x, -w.y / uMedia.y, -w.z / 2400.0, 1.0 - w.z / uOjo);
}`;

const FRAG = /* glsl */ `
in vec3 vP; in vec3 vN; in vec2 vT; in vec3 vL;
uniform float uOjo; uniform int uTipo; uniform sampler2D uCara; uniform vec3 uTinte; uniform vec2 uMitad;
out vec4 sale;
${ESTUDIO}
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(vec3(0.0, 0.0, uOjo) - vP);
  if (dot(N, V) < 0.0) N = -N;
  vec3 R = reflect(-V, N); R.y = -R.y;
  vec3 A = vec3(N.x, -N.y, N.z);
  float roce = pow(1.0 - max(dot(N, V), 0.0), 5.0);
  // Se lee aquí y no dentro de la condición: en Windows, preparar un sombreador
  // que elige la nitidez de una imagen dentro de un «if» trababa la tarjeta
  // gráfica casi un minuto y cerraba la pestaña.
  vec4 cara = texture(uCara, vT);
  vec3 c;
  if (uTipo == 0) {
    // Titanio cepillado. vT.x recorre el contorno; vT.y, el canto (0 a 1).
    vec3 F = mix(vec3(0.74, 0.62, 0.76), vec3(1.0), roce);
    float veta = 0.5 + 0.5 * sin(vL.z * 9.0) * sin(vL.z * 23.0);
    c = F * estudio(R, 0.16) * (0.9 + 0.1 * veta) + F * 0.16 * estudio(A, 0.9);
    // Las juntas de la antena.
    float junta = min(min(abs(vL.y - 262.0), abs(vL.y + 262.0)), 99.0);
    c *= mix(0.28, 1.0, smoothstep(2.2, 3.4, junta + (abs(vL.x) < uMitad.x - 30.0 ? 99.0 : 0.0)));
    // El filo pulido, donde el metal se junta con el vidrio.
    c *= 1.0 + 0.5 * smoothstep(0.86, 0.95, abs(vT.y * 2.0 - 1.0));
  } else if (uTipo == 1) {
    // Vidrio negro del frente.
    c = vec3(0.004, 0.003, 0.006) + mix(0.045, 1.0, roce) * estudio(R, 0.02);
  } else {
    // Los canales: plástico brillante con la marca en la cara.
    vec3 base = uTipo == 2 ? pow(cara.rgb, vec3(2.2)) : uTinte;
    vec3 luz = 0.40 + 0.75 * max(dot(A, normalize(vec3(-0.4, 0.7, 0.6))), 0.0) + 0.35 * estudio(A, 0.9);
    c = base * luz + mix(0.035, 0.9, roce) * estudio(R, 0.05);
  }
  sale = vec4(revelar(c), 1.0);
}`;

/** Los mensajes: hilos de luz del canal al teléfono, con pulsos que viajan. */
const VERT_HILO = /* glsl */ `
layout(location=0) in vec3 p; layout(location=1) in vec2 t;
uniform mat3 uGiro; uniform vec3 uSitio; uniform vec2 uMedia; uniform float uOjo;
out vec2 vT;
void main() {
  float k = 1.0 - t.x;
  vec3 w = uGiro * (p + uSitio * k * k);
  vT = t;
  gl_Position = vec4(w.x / uMedia.x, -w.y / uMedia.y, -w.z / 2400.0, 1.0 - w.z / uOjo);
}`;
const FRAG_HILO = /* glsl */ `
in vec2 vT; uniform float uT; uniform vec3 uTinte; out vec4 sale;
void main() {
  float borde = 1.0 - abs(vT.y);
  float nucleo = smoothstep(0.62, 1.0, borde);
  float a = 0.0;
  for (int i = 0; i < 2; i++) {
    float d = fract(uT + float(i) * 0.5) * 1.25 - vT.x;
    a += d > 0.0 ? exp(-d * 9.0) : exp(d * 60.0);
  }
  float punta = smoothstep(0.0, 0.08, vT.x) * smoothstep(1.0, 0.9, vT.x);
  vec3 c = mix(uTinte, vec3(1.0, 0.86, 0.7), nucleo * 0.55);
  float f = punta * (nucleo * 0.34 + a * (nucleo * 0.95 + borde * borde * 0.4));
  sale = vec4(c * f, 0.0);
}`;

/** Contorno de un rectángulo de esquinas redondas: punto y normal hacia fuera. */
function contorno(ancho: number, alto: number, r: number, por = 14) {
  const lista: { x: number; y: number; nx: number; ny: number }[] = [];
  const cx = ancho / 2 - r, cy = alto / 2 - r;
  for (let e = 0; e < 4; e++) {
    const [sx, sy] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][e];
    for (let i = 0; i <= por; i++) {
      const a = ((e + i / por) * Math.PI) / 2;
      lista.push({ x: sx * cx + Math.cos(a) * r, y: sy * cy + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) });
    }
  }
  return lista;
}

/** Un bloque redondeado: canto con perfil curvo (`curva`) y dos caras lisas. */
function bloque(ancho: number, alto: number, r: number, grueso: number, curva: number) {
  const borde = contorno(ancho, alto, r);
  const h = grueso / 2;
  const perfil: { d: number; z: number; c: number; s: number }[] = [];
  const P = 7;
  for (let i = 0; i <= P; i++) {
    const a = (-0.5 + (0.5 * i) / P) * Math.PI;
    perfil.push({ d: curva * (1 - Math.cos(a)), z: -h + curva * (1 + Math.sin(a)), c: Math.cos(a), s: Math.sin(a) });
  }
  for (let i = 0; i <= P; i++) {
    const a = ((0.5 * i) / P) * Math.PI;
    perfil.push({ d: curva * (1 - Math.cos(a)), z: h - curva * (1 - Math.sin(a)), c: Math.cos(a), s: Math.sin(a) });
  }
  const canto: number[] = [];
  perfil.forEach((q, j) =>
    borde.forEach((b, i) =>
      canto.push(b.x - b.nx * q.d, b.y - b.ny * q.d, q.z, b.nx * q.c, b.ny * q.c, q.s, i / borde.length, j / (perfil.length - 1))
    )
  );
  const cara: number[] = [];
  const ic: number[] = [];
  for (const s of [1, -1]) {
    const base = cara.length / 8;
    cara.push(0, 0, s * h, 0, 0, s, 0.5, 0.5);
    for (const b of borde) {
      const x = b.x - b.nx * curva, y = b.y - b.ny * curva;
      cara.push(x, y, s * h, 0, 0, s, 0.5 + x / ancho, 0.5 + y / alto);
    }
    for (let i = 0; i < borde.length; i++) ic.push(base, base + 1 + i, base + 1 + ((i + 1) % borde.length));
  }
  return { canto, icanto: coser(perfil.length, borde.length, true), cara, icara: ic };
}

function crearHilo(desde: number[], hasta: number[]) {
  const datos: number[] = [];
  const N = 40;
  // Sale del canal hacia atrás y entra por la espalda del teléfono.
  const c1 = [desde[0] * 0.92, desde[1] * 0.75, desde[2] - 130];
  const c2 = [hasta[0] * 1.9, hasta[1] * 1.1, hasta[2] - 150];
  const en = (t: number) => {
    const k = 1 - t;
    return [0, 1, 2].map((i) => k * k * k * desde[i] + 3 * k * k * t * c1[i] + 3 * k * t * t * c2[i] + t * t * t * hasta[i]);
  };
  for (let i = 0; i <= N; i++) {
    const p = en(i / N), q = en(Math.min(1, i / N + 0.01)), o = en(Math.max(0, i / N - 0.01));
    const [tx, ty] = [q[0] - o[0], q[1] - o[1]];
    const l = Math.hypot(tx, ty) || 1;
    for (const s of [-1, 0, 1]) datos.push(p[0] - (ty / l) * 7 * s, p[1] + (tx / l) * 7 * s, p[2], i / N, s);
  }
  return { datos, indices: coser(N + 1, 3, false) };
}

/** La cara de cada canal: el color de la app y su marca, dibujados en un lienzo. */
function pintarCara(nombre: keyof Trazos, trazo: string) {
  const L = 256;
  const c = document.createElement("canvas");
  c.width = c.height = L;
  const g = c.getContext("2d")!;
  if (nombre === "instagram") {
    const d = g.createRadialGradient(L * 0.28, L * 1.05, 0, L * 0.28, L * 1.05, L * 1.25);
    for (const [k, v] of [[0, "#FFD36B"], [0.25, "#FA8F2B"], [0.5, "#E6306C"], [0.75, "#B32BA8"], [1, "#5A46D6"]] as const) d.addColorStop(k, v);
    g.fillStyle = d;
  } else g.fillStyle = { whatsapp: "#1FAF57", facebook: "#1769E0", tiktok: "#0B0A10" }[nombre];
  g.fillRect(0, 0, L, L);
  const marca = new Path2D(trazo);
  const k = (L * 0.58) / 24;
  const poner = (dx: number, dy: number, color: string) => {
    g.setTransform(k, 0, 0, k, L * 0.21 + dx, L * 0.21 + dy);
    g.fillStyle = color;
    g.fill(marca);
  };
  if (nombre === "tiktok") {
    poner(-5, -4, "#25F4EE");
    poner(5, 4, "#FE2C55");
  }
  poner(0, 0, "#FFFFFF");
  return c;
}

export interface Telefono {
  /** Dibuja con ese giro (matriz de `giro`) y ese momento, en segundos. */
  dibujar(m: number[], t: number): void;
  medir(): void;
  destruir(): void;
}

export async function crearTelefono(lienzo: HTMLCanvasElement, trazos: Trazos, cancelado: () => boolean = () => false): Promise<Telefono | null> {
  const gl = abrir(lienzo);
  if (!gl) return null;
  const { cuerpo, escena, ojo } = MEDIDAS;
  const solido = programa(gl, VERT, FRAG);
  const luz = programa(gl, VERT_HILO, FRAG_HILO);
  if (!(await preparados(gl, [solido, luz], cancelado))) return null;
  const estudio = crearEstudio(gl);
  const mallas: Malla[] = [];
  const pieza = (datos: number[], tam: number[], ind: number[]) => {
    const m = malla(gl, datos, tam, ind);
    mallas.push(m);
    return m;
  };
  const tam = [3, 3, 2];
  const hacer = (b: ReturnType<typeof bloque>) => ({ canto: pieza(b.canto, tam, b.icanto), cara: pieza(b.cara, tam, b.icara) });

  const armazon = hacer(bloque(cuerpo.ancho, cuerpo.alto, cuerpo.radio, cuerpo.grueso, 8));
  const boton = (largo: number) => hacer(bloque(10, largo, 5, 15, 5));
  const corto = boton(58), medio = boton(34), grande = boton(92);
  const BOTONES = [
    { m: medio, x: -1, y: -212 },
    { m: corto, x: -1, y: -140 },
    { m: corto, x: -1, y: -66 },
    { m: grande, x: 1, y: -120 },
  ];

  const nombres = ["whatsapp", "instagram", "facebook", "tiktok"] as const;
  const TINTES = [[0.012, 0.33, 0.085], [0.55, 0.05, 0.2], [0.012, 0.12, 0.6], [0.02, 0.018, 0.03]];
  const HILOS = [[0.25, 1, 0.5], [1, 0.35, 0.6], [0.35, 0.6, 1], [0.6, 0.9, 0.95]];
  const canales = CANALES.map((c, i) => {
    const cara = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, cara);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pintarCara(nombres[i], trazos[nombres[i]]));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const h = crearHilo([c.x, c.y, c.z - 10], [Math.sign(c.x) * 120, c.y * 0.72, -20]);
    return { ...c, cara, m: hacer(bloque(c.lado, c.lado, c.lado * 0.25, 22, 7)), hilo: pieza(h.datos, [3, 2], h.indices) };
  });

  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  return {
    medir() {
      const d = densidad();
      const w = Math.round(lienzo.clientWidth * d), h = Math.round(lienzo.clientHeight * d);
      if (lienzo.width !== w || lienzo.height !== h) {
        lienzo.width = w;
        lienzo.height = h;
      }
      gl.viewport(0, 0, w, h);
    },
    dibujar(m, t) {
      const g3 = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]];
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      for (const p of [solido, luz]) {
        p.usar();
        gl.uniformMatrix3fv(p.u("uGiro"), false, g3);
        gl.uniform2f(p.u("uMedia"), escena.ancho / 2, escena.alto / 2);
        gl.uniform1f(p.u("uOjo"), ojo);
        gl.uniform1i(p.u("uEstudio"), 1);
      }
      solido.usar();
      const poner = (x: number, y: number, z: number, tipo: number) => {
        gl.uniform3f(solido.u("uSitio"), x, y, z);
        gl.uniform1i(solido.u("uTipo"), tipo);
      };
      gl.uniform2f(solido.u("uMitad"), cuerpo.ancho / 2, cuerpo.alto / 2);
      poner(0, 0, 0, 0);
      armazon.canto.dibujar();
      poner(0, 0, 0, 1);
      armazon.cara.dibujar();
      for (const b of BOTONES) {
        poner(b.x * (cuerpo.ancho / 2 + 0.5), b.y, 0, 0);
        b.m.canto.dibujar();
        b.m.cara.dibujar();
      }
      const sube = canales.map((c) => Math.sin(t * 0.9 + c.g) * 9);
      canales.forEach((c, i) => {
        poner(c.x, c.y + sube[i], c.z, 3);
        gl.uniform3fv(solido.u("uTinte"), TINTES[i]);
        c.m.canto.dibujar();
        gl.uniform1i(solido.u("uTipo"), 2);
        gl.bindTexture(gl.TEXTURE_2D, c.cara);
        c.m.cara.dibujar();
      });
      // Los hilos suman luz: no tapan nada.
      luz.usar();
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);
      canales.forEach((c, i) => {
        gl.uniform3f(luz.u("uSitio"), 0, sube[i], 0);
        gl.uniform1f(luz.u("uT"), t * 0.16 + c.g * 0.31);
        gl.uniform3fv(luz.u("uTinte"), HILOS[i]);
        c.hilo.dibujar();
      });
      gl.depthMask(true);
    },
    destruir() {
      mallas.forEach((m) => m.borrar());
      canales.forEach((c) => gl.deleteTexture(c.cara));
      gl.deleteTexture(estudio);
      solido.borrar();
      luz.borrar();
    },
  };
}
