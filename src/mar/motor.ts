import { ESCENAS, type ClaveEscena, type Escena, type Manada } from "./escenas";
import { FOCO, PASO, crearAgua, crearBarco, crearCosta, crearDelfin, crearFaro, crearRizos, type Forma } from "./formas";
import {
  azar,
  cruz,
  escala as porNumero,
  hexARgb,
  largo,
  limitar,
  mezclar,
  modelo,
  multiplicar,
  proyeccion,
  resta,
  suave,
  suma,
  unitario,
  vista,
  type M4,
  type V3,
} from "./matematica";
import {
  FRAG_AGUA,
  FRAG_CIELO,
  FRAG_DELFIN,
  FRAG_GOTAS,
  FRAG_HAZ,
  FRAG_HONDO,
  FRAG_SOLIDO,
  VERT_AGUA,
  VERT_DELFIN,
  VERT_GOTAS,
  VERT_HAZ,
  VERT_PANTALLA,
  VERT_SOLIDO,
} from "./sombreadores";

/**
 * El motor del mar: WebGL 2 a mano, sin librerías (three.js pesa unas diez
 * veces más y no hace falta).
 *
 * CUIDA LA COMPUTADORA DEL VISITANTE:
 *  - Solo dibuja mientras se ve (lo decide MarVivo.tsx con `pausar`).
 *  - Mide sus propios cuadros: si no llega a ~45 por segundo baja la
 *    resolución por pasos y, si ni así, deja la imagen quieta.
 *  - Con «menos movimiento» dibuja un solo cuadro.
 */

export interface OpcionesMar {
  escena: ClaveEscena;
  /** Un solo cuadro, sin animación («menos movimiento»). */
  quieto?: boolean;
  /** Imagen con transparencia para la vela mayor. */
  logo?: string;
  /** Avisa cuando el primer cuadro ya está dibujado. */
  alListo?: () => void;
  /** Avisa cada vez que el haz del faro pasa por quien mira. */
  alPasarLuz?: () => void;
}

export interface Catalejo {
  /** Centro y radio, en píxeles de la página dentro del dibujo. */
  x: number;
  y: number;
  r: number;
}

export interface Mar {
  destruir(): void;
  pausar(si: boolean): void;
  /** El cursor sobre el mar (de 0 a 1), o null cuando sale. */
  puntero(p: { x: number; y: number } | null): void;
  /** Un toque en el agua: salta un delfín ahí. */
  tocar(x: number, y: number): void;
  catalejo(c: Catalejo | null): void;
  /** Dónde está el faro en la pantalla (de 0 a 1). */
  faro(): { x: number; y: number } | null;
  /** Cuánto se ha bajado la página respecto del mar (0 a 1). */
  bajar(p: number): void;
  /** Dibuja una vez aunque esté en pausa: el primer dibujo es el más caro y así no cae al llegar. */
  calentar(): void;
  /** Para pruebas: dibuja el instante t. */
  cuadro(t: number): void;
  estado(): { cuadrosPorSegundo: number; resolucion: number; quieto: boolean };
}

type GL = WebGL2RenderingContext;
interface Programa {
  p: WebGLProgram;
  u: (n: string) => WebGLUniformLocation | null;
}
interface Pieza {
  vao: WebGLVertexArrayObject;
  n: number;
  tipo: number;
}

const ZOOM = 3;
const N_COLUMNA = 12;
const MAX_GOTAS = 420;

/** Las olas: longitud, altura, rumbo y velocidad. */
const OLAS = [
  { l: 19, a: 0.2, g: 25, v: 1.0 },
  { l: 11.5, a: 0.13, g: -38, v: 1.25 },
  { l: 6.8, a: 0.075, g: 68, v: 1.6 },
  { l: 4.1, a: 0.04, g: -75, v: 2.1 },
  { l: 2.6, a: 0.022, g: 10, v: 2.7 },
].map((o) => {
  const k = (Math.PI * 2) / o.l;
  const g = (o.g * Math.PI) / 180;
  return { kx: Math.cos(g) * k, kz: Math.sin(g) * k, w: o.v, a: o.a };
});

function alturaOla(x: number, z: number, t: number, fuerza: number) {
  let h = 0;
  for (const o of OLAS) h += o.a * fuerza * Math.sin(o.kx * x + o.kz * z + o.w * t);
  return h;
}

/** Un delfín que cruza la superficie: su lomo sigue exactamente su salto. */
interface Nado {
  ox: number;
  oz: number;
  hx: number;
  hz: number;
  v: number;
  onda: number;
  alto: number;
  hundido: number;
  l: number;
  desde: number;
  hasta: number;
  t0: number;
  /** 0 = una sola vez; si no, cada cuántos segundos se repite. */
  cada: number;
  fase: number;
  dentro: boolean;
}

/** Un delfín bajo el agua: la cabeza nada y el cuerpo la sigue, como una cadena. */
interface Buceo {
  columna: V3[];
  vel: V3;
  giro: number;
  f: number[];
  l: number;
}

interface Gota {
  p: V3;
  v: V3;
  vida: number;
  dura: number;
  t: number;
  clase: number;
  crece: number;
}

/** Las piezas que no cambian de una escena a otra se calculan una sola vez por
 *  visita: solo la textura de los rizos eran 120 ms cada vez que nacía un mar. */
const hechas = new Map<string, unknown>();
function unaVez<T>(clave: string, hacer: () => T): T {
  if (!hechas.has(clave)) hechas.set(clave, hacer());
  return hechas.get(clave) as T;
}

/** Deja respirar a la página entre un paso y otro del arranque. */
const respiro = (ms = 0) => new Promise<void>((ok) => setTimeout(ok, ms));

export async function crearMar(lienzo: HTMLCanvasElement, op: OpcionesMar, cancelado: () => boolean = () => false): Promise<Mar | null> {
  const contexto = lienzo.getContext("webgl2", {
    alpha: false,
    antialias: true,
    depth: true,
    stencil: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  });
  if (!contexto) return null;
  const gl: GL = contexto;
  const E: Escena = ESCENAS[op.escena];
  const hondo = E.tipo === "hondo";

  // ---------- Programas ----------
  function programa(vs: string, fs: string): Programa {
    const p = gl.createProgram()!;
    for (const [tipo, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    const sitios = new Map<string, WebGLUniformLocation | null>();
    return {
      p,
      u: (n) => {
        if (!sitios.has(n)) sitios.set(n, gl.getUniformLocation(p, n));
        return sitios.get(n) ?? null;
      },
    };
  }
  const P = {
    fondo: programa(VERT_PANTALLA, hondo ? FRAG_HONDO : FRAG_CIELO),
    agua: hondo ? null : programa(VERT_AGUA, FRAG_AGUA),
    solido: hondo ? null : programa(VERT_SOLIDO, FRAG_SOLIDO),
    delfin: programa(VERT_DELFIN, FRAG_DELFIN),
    gotas: programa(VERT_GOTAS, FRAG_GOTAS),
    haz: hondo ? null : programa(VERT_HAZ, FRAG_HAZ),
  };
  // La tarjeta gráfica prepara los programas por su cuenta: aquí solo se le
  // pregunta si terminó, sin detener la página (en Windows tarda ~1 s).
  const paralelo = gl.getExtension("KHR_parallel_shader_compile");
  if (paralelo) {
    const listos = () => Object.values(P).every((x) => !x || gl.getProgramParameter(x.p, paralelo.COMPLETION_STATUS_KHR));
    for (let k = 0; k < 400 && !listos(); k++) await respiro(25);
  } else await respiro();
  if (cancelado() || gl.isContextLost()) return null;
  for (const x of Object.values(P)) {
    if (x && !gl.getProgramParameter(x.p, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) {
        const detalle = gl.getAttachedShaders(x.p)?.map((s) => gl.getShaderInfoLog(s)).join("\n");
        console.warn("El mar no pudo compilarse:", gl.getProgramInfoLog(x.p), detalle);
      }
      return null;
    }
  }

  await respiro();

  // ---------- Formas ----------
  const vacio = gl.createVertexArray()!;
  function pieza(f: Forma, campos: [number, number, number][]): Pieza {
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, f.vertices, gl.STATIC_DRAW);
    for (const [sitio, n, desde] of campos) {
      gl.enableVertexAttribArray(sitio);
      gl.vertexAttribPointer(sitio, n, gl.FLOAT, false, PASO * 4, desde * 4);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, f.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: f.indices.length, tipo: gl.UNSIGNED_SHORT };
  }
  const CAMPOS: [number, number, number][] = [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 1, 9], [4, 2, 10]];
  const delfin = pieza(unaVez("delfin", crearDelfin), [[0, 3, 0], [1, 3, 3]]);
  const barco = E.barco ? pieza(unaVez("barco", crearBarco), CAMPOS) : null;
  await respiro();
  const costa = E.costa ? pieza(unaVez("costa", crearCosta), CAMPOS) : null;
  const faro = E.faro ? pieza(unaVez("faro", crearFaro), CAMPOS) : null;
  let agua: Pieza | null = null;
  if (!hondo) {
    const a = unaVez("agua", () => crearAgua(150, 130));
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, a.vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    agua = { vao, n: a.indices.length, tipo: gl.UNSIGNED_INT };
  }

  await respiro();
  if (cancelado()) return null;

  // Gotas: se rehacen en cada cuadro.
  const datosGotas = new Float32Array(MAX_GOTAS * 6);
  const vaoGotas = gl.createVertexArray()!;
  const bufGotas = gl.createBuffer();
  gl.bindVertexArray(vaoGotas);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufGotas);
  gl.bufferData(gl.ARRAY_BUFFER, datosGotas.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
  gl.bindVertexArray(null);

  // ---------- Texturas ----------
  const rizos = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, rizos);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, unaVez("rizos", () => crearRizos(256)));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);

  const texLogo = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texLogo);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
  let hayLogo = false;
  let vivo = true;
  if (op.logo && barco) {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (!vivo || gl.isContextLost()) return;
      gl.bindTexture(gl.TEXTURE_2D, texLogo);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      hayLogo = true;
      if (quieto) dibujar(tiempo);
    };
    img.src = op.logo;
  }

  // El espejo: barco, costa y delfines, reflejados en el agua.
  const espejo = { fbo: gl.createFramebuffer(), tex: gl.createTexture(), prof: gl.createRenderbuffer(), w: 0, h: 0 };
  function medirEspejo(w: number, h: number) {
    if (espejo.w === w && espejo.h === h) return;
    espejo.w = w;
    espejo.h = h;
    gl.bindTexture(gl.TEXTURE_2D, espejo.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, espejo.prof);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, espejo.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, espejo.tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, espejo.prof);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // ---------- Estado ----------
  const r = azar(5);
  const color = Object.fromEntries(Object.entries(E.colores).map(([k, v]) => [k, hexARgb(v)])) as Record<keyof Escena["colores"], V3>;
  const rumboSol = (azimut: number): V3 => [
    Math.sin(azimut) * Math.cos(E.sol.altura),
    Math.sin(E.sol.altura),
    -Math.cos(azimut) * Math.cos(E.sol.altura),
  ];
  const dirSol = rumboSol(E.sol.azimut);
  const dirSolVertical = rumboSol(E.sol.azimutVertical ?? E.sol.azimut);
  const colorSol = porNumero(color.sol, E.sol.fuerza);

  let quieto = Boolean(op.quieto);
  let pausado = true;
  let resolucion = 1;
  let W = 0, H = 0, dpr = 1;
  let tiempo = hondo ? 14 : 3.1;
  let ultimo = 0;
  let pedido = 0;
  let media = 16;
  let contados = 0;
  let bajada = 0;
  let bajadaMeta = 0;
  let raton: { x: number; y: number } | null = null;
  let ratonCuando = -99;
  const mira = { x: 0, y: 0 };
  let lente: Catalejo | null = null;
  let avisado = false;

  const nados: Nado[] = [];
  const salpica: { x: number; z: number; t0: number; f: number }[] = [];
  const gotas: Gota[] = [];
  const bancos: Buceo[] = [];

  const vertical = () => W / Math.max(1, H) < 0.85;

  function sumarManada(m: Manada) {
    const g = (m.rumbo * Math.PI) / 180;
    const hx = Math.cos(g), hz = -Math.sin(g);
    const cada = m.recorrido / m.velocidad + m.pausa;
    for (let k = 0; k < m.cuantos; k++) {
      const lado = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.35;
      const atras = k * m.largo * 0.78 + (r() - 0.5) * 0.7;
      nados.push({
        ox: m.x - hz * lado,
        oz: m.z + hx * lado + (r() - 0.5) * 0.5,
        hx,
        hz,
        v: m.velocidad,
        onda: m.onda * (0.94 + r() * 0.12),
        alto: m.alto * (0.82 + r() * 0.34),
        hundido: m.alto * 0.36,
        l: m.largo * (0.9 + r() * 0.2),
        desde: -m.recorrido / 2,
        hasta: m.recorrido / 2,
        t0: m.empieza + atras / m.velocidad,
        cada,
        fase: r() * 1.4,
        dentro: true,
      });
    }
  }
  for (const m of E.manadas) sumarManada(m);

  if (E.banco) {
    const b = E.banco;
    for (let k = 0; k < b.cuantos; k++) {
      const x = -6 + k * 2.6;
      const y = Math.sin(k * 2.1) * 1.5;
      const z = b.z + (k % 3) * -1.7;
      const l = b.largo * (0.88 + r() * 0.24);
      bancos.push({
        columna: Array.from({ length: N_COLUMNA }, (_, i): V3 => [x - (i / (N_COLUMNA - 1)) * l, y, z]),
        vel: [2, 0, 0],
        giro: 0,
        f: [r() * 6.28, r() * 6.28, r() * 6.28],
        l,
      });
    }
    // El polvo que flota: da profundidad.
    for (let k = 0; k < 90; k++)
      gotas.push({
        p: [(r() - 0.5) * 26, (r() - 0.5) * 12, -4 - r() * 14],
        v: [(r() - 0.5) * 0.12, 0.05 + r() * 0.09, 0],
        vida: 0,
        dura: Infinity,
        t: 0.018 + r() * 0.05,
        clase: 0,
        crece: 0,
      });
  }

  /** Lo que avanza el barco (y con él, la cámara). */
  function avance(t: number): V3 {
    if (!E.barco) return [0, 0, 0];
    const g = (E.barco.rumbo * Math.PI) / 180;
    const d = E.barco.avance * t;
    return [Math.cos(g) * d, 0, -Math.sin(g) * d];
  }

  function camara(t: number) {
    const a = avance(t);
    const giro = mira.x * 0.045;
    const enc = vertical() ? E.vertical : E.ancho;
    const asp = W / Math.max(1, H);
    const ty = enc.abre;
    const tx = ty * asp;
    const y = hondo ? mira.y * -0.4 : E.camara - bajada * 1.35 + Math.sin(t * 0.55) * 0.07 + mira.y * -0.3;
    const pos: V3 = [a[0] + mira.x * 0.7, y, a[2]];
    const ade: V3 = [Math.sin(giro), 0, -Math.cos(giro)];
    const der: V3 = [Math.cos(giro), 0, Math.sin(giro)];
    return {
      pos,
      ade,
      der,
      giro,
      cx: -enc.foco * tx,
      cy: hondo ? (2 * enc.horizonte - 1) * ty : (2 * enc.horizonte - 1) * ty,
      tx,
      ty,
    };
  }
  type Camara = ReturnType<typeof camara>;
  const matriz = (c: Camara, rayo: number[]): M4 =>
    multiplicar(proyeccion(rayo[0], rayo[1], rayo[2], rayo[3], 0.3, hondo ? 80 : 1400), vista(c.pos, c.der, [0, 1, 0], c.ade));

  function lugarCosta(c: V3) {
    const k = E.costa!;
    const az = vertical() ? (k.azimutVertical ?? k.azimut) : k.azimut;
    return {
      pos: [c[0] + Math.sin(az) * k.distancia, -0.25, c[2] - Math.cos(az) * k.distancia] as V3,
      rumbo: -az,
    };
  }
  function lugarFaro(t: number): V3 {
    const f = E.faro!;
    const a = avance(t);
    const v = vertical();
    return [(v ? (f.xVertical ?? f.x) : f.x) + a[0], -0.3, (v ? (f.zVertical ?? f.z) : f.z) + a[2]];
  }
  const giroLuz = (t: number) => t * 0.62;
  function lugarBarco(t: number) {
    const b = E.barco!;
    const a = avance(t);
    const v = vertical();
    const x = (v ? (b.xVertical ?? b.x) : b.x) + a[0];
    const z = (v ? (b.zVertical ?? b.z) : b.z) + a[2];
    const g = (b.rumbo * Math.PI) / 180;
    const L = 4 * b.escala;
    const cs = Math.cos(g), sn = -Math.sin(g);
    const h = alturaOla(x, z, t, E.oleaje);
    const hp = alturaOla(x + cs * L, z + sn * L, t, E.oleaje);
    const ha = alturaOla(x - cs * L, z - sn * L, t, E.oleaje);
    return {
      pos: [x, h * 0.6 + 0.12, z] as V3,
      rumbo: g,
      cabeceo: Math.atan2(hp - ha, L * 2) * 0.8 + Math.sin(t * 0.8) * 0.016,
      balanceo: Math.sin(t * 0.63 + 1) * 0.045,
      cs,
      sn,
    };
  }

  // ---------- Vida ----------
  function chapuzon(x: number, z: number, t: number, f: number, hx: number, hz: number) {
    salpica.push({ x, z, t0: t, f });
    if (salpica.length > 6) salpica.shift();
    const n = Math.round(46 * f);
    for (let k = 0; k < n && gotas.length < MAX_GOTAS; k++) {
      const g = r() * Math.PI * 2;
      const s = 0.4 + r() * 1.5;
      gotas.push({
        p: [x + (r() - 0.5) * 0.5, 0.05, z + (r() - 0.5) * 0.4],
        v: [Math.cos(g) * s * 0.7 + hx * 1.1, 1.4 + r() * 3.1 * f, Math.sin(g) * s * 0.7 + hz * 1.1],
        vida: 0,
        dura: 0.65 + r() * 0.6,
        t: 0.022 + Math.pow(r(), 3) * 0.085,
        clase: 0,
        crece: 0.02,
      });
    }
  }

  /** En qué punto de su recorrido va, o null si está descansando. */
  function enCamino(n: Nado, t: number): number | null {
    let e = t - n.t0;
    if (e < 0) return null;
    if (n.cada > 0) e %= n.cada;
    const X = n.desde + e * n.v;
    return X > n.hasta + n.l * 1.3 ? null : X;
  }
  const alturaNado = (n: Nado, X: number) => n.alto * Math.cos((Math.PI * 2 * (X + n.fase)) / n.onda) - n.hundido;

  const columna = new Float32Array(N_COLUMNA * 3);
  function columnaNado(n: Nado, X: number, a: V3) {
    const ds = n.l / (N_COLUMNA - 1);
    let q = X;
    for (let i = 0; i < N_COLUMNA; i++) {
      columna[i * 3] = a[0] + n.ox + n.hx * q;
      columna[i * 3 + 1] = alturaNado(n, q);
      columna[i * 3 + 2] = a[2] + n.oz + n.hz * q;
      const k = (Math.PI * 2) / n.onda;
      const pend = -n.alto * k * Math.sin(k * (q + n.fase));
      q -= ds / Math.sqrt(1 + pend * pend);
    }
  }

  let sonarCuando = 0;
  function vivir(dt: number, t: number) {
    // El cursor, suavizado.
    const dx = raton ? raton.x * 2 - 1 : 0;
    const dy = raton ? raton.y * 2 - 1 : 0;
    const k = 1 - Math.exp(-dt * 2.2);
    mira.x += (dx - mira.x) * k;
    mira.y += (dy - mira.y) * k;

    const a = avance(t);
    for (let i = nados.length - 1; i >= 0; i--) {
      const n = nados[i];
      const X = enCamino(n, t);
      if (X === null) {
        if (n.cada === 0 && t > n.t0 + 1) nados.splice(i, 1);
        n.dentro = true;
        continue;
      }
      const y = alturaNado(n, X);
      const x = a[0] + n.ox + n.hx * X;
      const z = a[2] + n.oz + n.hz * X;
      const dentro = y < alturaOla(x, z, t, E.oleaje);
      if (dentro !== n.dentro) {
        chapuzon(x, z, t, dentro ? n.l / 2.5 : n.l / 3.6, n.hx * n.v * 0.32, n.hz * n.v * 0.32);
        n.dentro = dentro;
      }
    }

    if (E.banco) nadarBanco(dt, t);

    for (let i = gotas.length - 1; i >= 0; i--) {
      const g = gotas[i];
      g.vida += dt;
      if (g.vida > g.dura) {
        gotas.splice(i, 1);
        continue;
      }
      if (!hondo) g.v[1] -= 7.6 * dt;
      g.p = suma(g.p, porNumero(g.v, dt));
      g.t += g.crece * dt;
      if (hondo && g.dura === Infinity) {
        if (g.p[1] > 6.5) g.p[1] = -6.5;
        g.p[0] += Math.sin(t * 0.4 + g.p[2]) * dt * 0.05;
      }
      if (!hondo && g.p[1] < -0.35) gotas.splice(i, 1);
    }
    while (salpica.length && t - salpica[0].t0 > 5) salpica.shift();
  }

  let nadando = false;
  function nadarBanco(dt: number, t: number) {
    const b = E.banco!;
    const c = camara(t);
    const seguir = raton ? suave(4.5, 2.2, t - ratonCuando) : 0;
    const mundo = (sx: number, sy: number, z: number): V3 => {
      const px = c.cx + (sx * 2 - 1) * c.tx;
      const py = c.cy + (1 - sy * 2) * c.ty;
      return [px * -z, py * -z, z];
    };
    const abre = Math.min(1, W / Math.max(1, H) / 1.35);
    // Vueltas más cerradas, más seguidas: así avanzan siempre a ~2 m/s, que es lo
    // que nada un delfín. Más lento que eso no pueden y se salían del recorrido.
    const ritmo = 1.95 / (b.radio[0] * abre);
    // La corriente: un ocho abierto que todos recorren, cada uno en su carril.
    const corrienteDe = (i: number, q: number): V3 => {
      const f = q * ritmo - i * b.separacion;
      return [
        Math.sin(f) * b.radio[0] * abre * (0.94 + (i % 3) * 0.06), // x = 0 ya cae en el `foco` del encuadre
        Math.sin(f * 2 + 0.6) * b.radio[1] * 0.62 + Math.sin(i * 2.4 + 0.4) * b.radio[1] * 0.52 + (vertical() ? 0 : (b.alto ?? 0)),
        b.z + Math.cos(f) * 2.4 - (i % 3) * 1.25,
      ];
    };
    if (!nadando) {
      // Al empezar ya van sobre su recorrido, con el cuerpo siguiendo la curva.
      nadando = true;
      bancos.forEach((d, i) => {
        d.columna = d.columna.map((_, q) => corrienteDe(i, t - (q * d.l) / (N_COLUMNA - 1) / 1.95));
        d.vel = porNumero(unitario(resta(d.columna[0], d.columna[1])), 1.95);
      });
    }
    bancos.forEach((d, i) => {
      const corriente = (q: number) => corrienteDe(i, q);
      let meta = corriente(t);
      const sigue = corriente(t + 0.1);
      if (seguir > 0 && raton) {
        // La manada va hacia el cursor, cada delfín con su lugar alrededor.
        const g = i * 2.4 + t * 0.55;
        const m = mundo(raton.x, raton.y, b.z + 1.5 - (i % 3) * 1.2);
        const vuelta: V3 = [m[0] + Math.cos(g) * (1.5 + i * 0.42), m[1] + Math.sin(g) * (0.8 + i * 0.22), m[2] + Math.sin(g * 0.7) * 1.6];
        meta = [mezclar(meta[0], vuelta[0], seguir), mezclar(meta[1], vuelta[1], seguir), mezclar(meta[2], vuelta[2], seguir)];
      }
      const cabeza = d.columna[0];
      const hacia = resta(meta, cabeza);
      const lejos = largo(hacia);
      const libre = suma(porNumero(resta(sigue, corriente(t)), 10), porNumero(hacia, 0.9));
      const tras = porNumero(unitario(hacia), limitar(1.5 + lejos * 0.42, 1.6, 4.6));
      let quiere = suma(porNumero(libre, 1 - seguir), porNumero(tras, seguir));
      // Que no se encimen.
      bancos.forEach((e, j) => {
        if (j === i) return;
        const s = resta(cabeza, e.columna[3]);
        const q = largo(s);
        if (q < 1.7) quiere = suma(quiere, porNumero(unitario(s), (1.7 - q) * 1.8));
      });
      quiere[1] = limitar(quiere[1], -1.9, 1.9);
      // Gira como gira un delfín: en curva, nunca sobre sí mismo.
      const antes = unitario(d.vel);
      const destino = unitario(quiere);
      const abierto = Math.acos(limitar(antes[0] * destino[0] + antes[1] * destino[1] + antes[2] * destino[2], -1, 1));
      const puede = Math.min(1, (dt * (1.45 - seguir * 0.1)) / Math.max(abierto, 1e-4));
      const ahora = unitario(suma(porNumero(antes, 1 - puede), porNumero(destino, puede + 1e-5)));
      const v = Math.max(1.3, mezclar(largo(d.vel), largo(quiere), 1 - Math.exp(-dt * 1.3)));
      d.vel = porNumero(ahora, v);
      const vuelta = cruz(antes, ahora)[1] / Math.max(dt, 0.004);
      d.giro += (limitar(-vuelta * 0.9, -0.8, 0.8) - d.giro) * (1 - Math.exp(-dt * 3));
      d.columna[0] = suma(cabeza, porNumero(d.vel, dt));
      const paso = d.l / (N_COLUMNA - 1);
      for (let q = 1; q < N_COLUMNA; q++) {
        const dir = resta(d.columna[q], d.columna[q - 1]);
        d.columna[q] = suma(d.columna[q - 1], porNumero(unitario(dir), paso));
      }
      d.f[1] += dt * (3.2 + v * 1.15);
      if (r() < dt * 0.28 && gotas.length < MAX_GOTAS - 20)
        for (let q = 0; q < 5; q++)
          gotas.push({
            p: suma(d.columna[2], [(r() - 0.5) * 0.2, 0.3, (r() - 0.5) * 0.2]),
            v: [(r() - 0.5) * 0.25, 0.8 + r() * 0.8, 0],
            vida: 0,
            dura: 1.8 + r() * 1.4,
            t: 0.05 + r() * 0.09,
            clase: 1,
            crece: 0.02,
          });
    });
    if (b.sonar && t > sonarCuando) {
      sonarCuando = t + 2.6;
      const d = bancos[0];
      const punta = suma(d.columna[0], porNumero(unitario(d.vel), 0.35));
      for (let q = 0; q < 3; q++)
        gotas.push({ p: punta, v: porNumero(unitario(d.vel), 0.5), vida: -q * 0.32, dura: 2.6, t: 0.2, clase: 2, crece: 2.3 });
    }
  }

  // ---------- Dibujo ----------
  function comunes(p: Programa, c: Camara, rayo: number[], marco: number[], conLente: number[] | null, t: number, vp: M4 | null) {
    gl.useProgram(p.p);
    gl.uniform3fv(p.u("uCam"), c.pos);
    gl.uniform4fv(p.u("uRayo"), rayo);
    gl.uniform3fv(p.u("uDer"), c.der);
    gl.uniform3fv(p.u("uAde"), c.ade);
    gl.uniform4fv(p.u("uMarco"), marco);
    gl.uniform4fv(p.u("uLente"), conLente ?? [0, 0, 0, 0]);
    gl.uniform1f(p.u("uT"), t);
    gl.uniform3fv(p.u("uC0"), color.cenit);
    gl.uniform3fv(p.u("uC1"), color.alto);
    gl.uniform3fv(p.u("uC2"), color.bajo);
    gl.uniform3fv(p.u("uC3"), color.horizonte);
    gl.uniform3fv(p.u("uSol"), vertical() ? dirSolVertical : dirSol);
    gl.uniform4f(p.u("uSolC"), colorSol[0], colorSol[1], colorSol[2], E.sol.tamano);
    gl.uniform1f(p.u("uNiebla"), E.niebla);
    gl.uniform1i(p.u("uRizos"), 0);
    if (vp) gl.uniformMatrix4fv(p.u("uVP"), false, vp);
  }

  function dibujarSolidos(c: Camara, rayo: number[], marco: number[], conLente: number[] | null, t: number, vp: M4, espejado: number) {
    if (!P.solido) return;
    comunes(P.solido, c, rayo, marco, conLente, t, vp);
    const u = P.solido.u;
    gl.uniform1i(u("uLogo"), 1);
    gl.uniform1f(u("uHayLogo"), hayLogo ? 1 : 0);
    gl.uniform1f(u("uEspejado"), espejado);
    gl.uniform1f(u("uLuz"), E.luz);
    if (costa && E.costa) {
      const l = lugarCosta(c.pos);
      gl.uniform1f(u("uNieblaS"), conLente ? E.costa.niebla * 0.36 : E.costa.niebla);
      gl.uniformMatrix4fv(u("uM"), false, modelo(l.pos, l.rumbo, 0, 0, E.costa.escala));
      gl.bindVertexArray(costa.vao);
      gl.drawElements(gl.TRIANGLES, costa.n, costa.tipo, 0);
    }
    if (faro && E.faro) {
      gl.uniform1f(u("uNieblaS"), E.niebla * 0.5);
      gl.uniform1f(u("uLuz"), E.luz * 1.35);
      gl.uniformMatrix4fv(u("uM"), false, modelo(lugarFaro(t), E.faro.giro ?? 0, 0, 0, E.faro.escala));
      gl.bindVertexArray(faro.vao);
      gl.drawElements(gl.TRIANGLES, faro.n, faro.tipo, 0);
      gl.uniform1f(u("uLuz"), E.luz);
    }
    if (barco && E.barco) {
      const l = lugarBarco(t);
      gl.uniform1f(u("uNieblaS"), E.niebla * 0.8);
      gl.uniformMatrix4fv(u("uM"), false, modelo(l.pos, l.rumbo, l.cabeceo, l.balanceo, E.barco.escala));
      gl.bindVertexArray(barco.vao);
      gl.drawElements(gl.TRIANGLES, barco.n, barco.tipo, 0);
    }
  }

  function dibujarDelfines(c: Camara, rayo: number[], marco: number[], conLente: number[] | null, t: number, vp: M4, espejado: number) {
    const p = P.delfin;
    comunes(p, c, rayo, marco, conLente, t, vp);
    gl.uniform1f(p.u("uEspejado"), espejado);
    gl.uniform1f(p.u("uHondura"), hondo ? 1 : 0);
    gl.uniform1f(p.u("uLuz"), E.luz);
    gl.uniform3fv(p.u("uLomo"), color.lomo);
    gl.uniform3fv(p.u("uPanza"), color.panza);
    gl.bindVertexArray(delfin.vao);
    const a = avance(t);
    for (const n of nados) {
      const X = enCamino(n, t);
      if (X === null) continue;
      columnaNado(n, X, a);
      gl.uniform3fv(p.u("uEsp"), columna);
      gl.uniform3f(p.u("uLado"), -n.hz, 0, n.hx);
      gl.uniform1f(p.u("uL"), n.l);
      gl.drawElements(gl.TRIANGLES, delfin.n, delfin.tipo, 0);
    }
    for (const d of bancos) {
      const ade = unitario(resta(d.columna[0], d.columna[3]));
      let lado = unitario(cruz(ade, [0, 1, 0]));
      const arr = cruz(lado, ade);
      lado = unitario(suma(porNumero(lado, Math.cos(d.giro)), porNumero(arr, Math.sin(d.giro))));
      const lomo = cruz(lado, ade);
      for (let i = 0; i < N_COLUMNA; i++) {
        const s = i / (N_COLUMNA - 1);
        const o = d.l * (0.008 + 0.082 * s * s) * Math.sin(d.f[1] - s * 4.6);
        for (let q = 0; q < 3; q++) columna[i * 3 + q] = d.columna[i][q] + lomo[q] * o;
      }
      gl.uniform3fv(p.u("uEsp"), columna);
      gl.uniform3fv(p.u("uLado"), lado);
      gl.uniform1f(p.u("uL"), d.l);
      gl.drawElements(gl.TRIANGLES, delfin.n, delfin.tipo, 0);
    }
  }

  function escena(c: Camara, rayo: number[], marco: number[], conLente: number[] | null, t: number, conEspejo: boolean) {
    const vp = matriz(c, rayo);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, rizos);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texLogo);

    // Haz del faro: dónde está y hacia dónde apunta.
    const foco = E.faro ? suma(lugarFaro(t), porNumero(FOCO, E.faro.escala)) : null;
    const angulo = giroLuz(t);
    const fuerza = E.faro?.fuerza ?? 0;

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    comunes(P.fondo, c, rayo, marco, conLente, t, null);
    if (hondo) {
      gl.uniform3f(P.fondo.u("uFoco"), 0.5 + (vertical() ? 0 : 0.16) + Math.sin(t * 0.1) * 0.03, 1.16, 1);
    } else {
      gl.uniform1f(P.fondo.u("uEstrellas"), E.estrellas);
      gl.uniform1f(P.fondo.u("uNubes"), E.nubes);
    }
    gl.bindVertexArray(vacio);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST);
    dibujarSolidos(c, rayo, marco, conLente, t, vp, 0);
    dibujarDelfines(c, rayo, marco, conLente, t, vp, 0);

    if (P.agua && agua) {
      const p = P.agua;
      comunes(p, c, rayo, marco, conLente, t, vp);
      const medio = Math.atan(rayo[0]);
      const mitad = Math.max(Math.atan(rayo[0] + rayo[2]) - medio, medio - Math.atan(rayo[0] - rayo[2])) + 0.09;
      gl.uniform4f(p.u("uAbanico"), c.giro + medio, mitad, conLente ? 6 : 1.4, 1250);
      const olas = new Float32Array(20);
      OLAS.forEach((o, i) => olas.set([o.kx, o.kz, o.w, o.a * E.oleaje], i * 4));
      gl.uniform4fv(p.u("uOla"), olas);
      gl.uniform3fv(p.u("uHondo"), color.hondo);
      gl.uniform3fv(p.u("uClaro"), color.claro);
      gl.uniform1f(p.u("uRizado"), 0.62 + E.oleaje * 0.12);
      const s = new Float32Array(24);
      salpica.forEach((q, i) => s.set([q.x, q.z, Math.max(0, t - q.t0), q.f], i * 4));
      gl.uniform4fv(p.u("uSplash"), s);
      if (E.barco) {
        const l = lugarBarco(t);
        gl.uniform4f(p.u("uBarco"), l.pos[0], l.pos[2], l.cs, l.sn);
        gl.uniform1f(p.u("uEstela"), E.barco.avance ? 26 : 0);
      } else gl.uniform1f(p.u("uEstela"), 0);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, espejo.tex);
      gl.uniform1i(p.u("uEspejo"), 2);
      gl.uniform1f(p.u("uHayEspejo"), conEspejo ? 1 : 0);
      gl.uniform4f(p.u("uHaz"), foco ? foco[0] : 0, foco ? foco[2] : 0, angulo, fuerza);
      gl.bindVertexArray(agua.vao);
      gl.drawElements(gl.TRIANGLES, agua.n, agua.tipo, 0);
    }

    gl.enable(gl.BLEND);
    gl.depthMask(false);
    if (foco && P.haz && E.faro) {
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(P.haz.p);
      const u = P.haz.u;
      gl.uniformMatrix4fv(u("uVP"), false, vp);
      gl.uniform4fv(u("uLente"), conLente ?? [0, 0, 0, 0]);
      gl.uniform3fv(u("uOrigen"), foco);
      gl.uniform1f(u("uLargo"), E.faro.escala * 9);
      gl.uniform1f(u("uAbre"), 0.15);
      gl.bindVertexArray(vacio);
      for (const m of [0, Math.PI]) {
        const g = angulo + m;
        // Más fuerte cuando apunta hacia quien mira.
        const frente = Math.max(0, Math.sin(g));
        gl.uniform3f(u("uDir"), Math.cos(g), 0, Math.sin(g));
        gl.uniform1f(u("uFuerza"), fuerza * (0.3 + 0.42 * frente * frente));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      // El destello del foco.
      const g = Math.abs(Math.sin(angulo));
      const k = E.faro.escala;
      datosGotas.set([foco[0], foco[1], foco[2], k * (0.3 + 0.75 * Math.pow(g, 14)), fuerza * (0.75 + 0.25 * g), 0]);
      pintarGotas(vp, marco, conLente, 1, [1, 0.86, 0.6]);
    }

    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let n = 0;
    for (const g of gotas) {
      if (g.vida < 0 || n >= MAX_GOTAS) continue;
      const q = g.dura === Infinity ? 0 : g.vida / g.dura;
      const a = g.dura === Infinity ? 0.34 : g.clase === 2 ? 0.5 * (1 - q) * suave(0, 0.08, q) : (1 - q * q) * (hondo ? 0.6 : 0.85);
      datosGotas.set([g.p[0], g.p[1], g.p[2], g.t, a, g.clase], n * 6);
      n++;
    }
    if (n) pintarGotas(vp, marco, conLente, n, hondo ? color.horizonte : [1, 0.93, 0.96]);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  function pintarGotas(vp: M4, marco: number[], conLente: number[] | null, n: number, tono: V3) {
    gl.useProgram(P.gotas.p);
    const u = P.gotas.u;
    gl.uniformMatrix4fv(u("uVP"), false, vp);
    gl.uniform4fv(u("uLente"), conLente ?? [0, 0, 0, 0]);
    gl.uniform3fv(u("uTono"), tono);
    gl.uniform3f(u("uTono2"), 1, 0.62, 0.3);
    gl.uniform1f(u("uEscala"), marco[3] * vp[5]);
    gl.bindVertexArray(vaoGotas);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufGotas);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, datosGotas.subarray(0, n * 6));
    gl.drawArrays(gl.POINTS, 0, n);
  }

  // El tamaño lo avisa el navegador cuando cambia. Preguntarlo en cada cuadro
  // lo obligaba a recalcular la página entera mientras se baja.
  let cw = lienzo.clientWidth, ch = lienzo.clientHeight;
  const talla = new ResizeObserver(([e]) => {
    cw = Math.round(e.contentRect.width);
    ch = Math.round(e.contentRect.height);
    if (quieto && vivo && avisado) dibujar(tiempo);
  });
  talla.observe(lienzo);

  function medir() {
    if (!cw || !ch) return false;
    const tope = Math.sqrt(1_900_000 / (cw * ch));
    dpr = Math.min(window.devicePixelRatio || 1, 1.6, tope) * resolucion;
    const w = Math.max(2, Math.round(cw * dpr)), h = Math.max(2, Math.round(ch * dpr));
    if (lienzo.width !== w || lienzo.height !== h) {
      lienzo.width = w;
      lienzo.height = h;
    }
    W = w;
    H = h;
    return true;
  }

  function dibujar(t: number) {
    if (gl.isContextLost() || !medir()) return;
    const c = camara(t);
    const rayo = [c.cx, c.cy, c.tx, c.ty];
    if (!hondo) {
      medirEspejo(Math.max(2, W >> 1), Math.max(2, H >> 1));
      gl.bindFramebuffer(gl.FRAMEBUFFER, espejo.fbo);
      gl.viewport(0, 0, espejo.w, espejo.h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, rizos);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texLogo);
      const vp = matriz(c, rayo);
      const m = [0, 0, espejo.w, espejo.h];
      dibujarSolidos(c, rayo, m, null, t, vp, 1);
      dibujarDelfines(c, rayo, m, null, t, vp, 1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, W, H);
    gl.clearColor(color.cenit[0], color.cenit[1], color.cenit[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    escena(c, rayo, [0, 0, W, H], null, t, true);

    if (lente && !hondo) {
      const k = W / Math.max(1, cw);
      const R = lente.r * k;
      const lx = lente.x * k;
      const ly = H - lente.y * k;
      const nx = (lx / W) * 2 - 1;
      const ny = (ly / H) * 2 - 1;
      const x0 = Math.floor(lx - R), y0 = Math.floor(ly - R), d = Math.ceil(R * 2);
      gl.viewport(x0, y0, d, d);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.max(0, x0), Math.max(0, y0), Math.max(0, Math.min(W, x0 + d) - Math.max(0, x0)), Math.max(0, Math.min(H, y0 + d) - Math.max(0, y0)));
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const rl = [c.cx + nx * c.tx, c.cy + ny * c.ty, (c.tx * (R / (W / 2))) / ZOOM, (c.ty * (R / (H / 2))) / ZOOM];
      escena(c, rl, [x0, y0, d, d], [lx, ly, R, 1], t, false);
      gl.disable(gl.SCISSOR_TEST);
    }
    gl.bindVertexArray(null);
    if (!avisado) {
      avisado = true;
      op.alListo?.();
    }
  }

  /** Si la computadora no da para esto, primero menos resolución; al final, quieto. */
  function cuidar(ms: number) {
    if (ms > 250) return; // la pestaña estuvo dormida
    media += (ms - media) * 0.06;
    contados++;
    if (contados < 50) return;
    if (media > 23) {
      if (resolucion > 0.5) {
        resolucion = Math.max(0.5, resolucion * 0.8);
        contados = 0;
        media = 18;
      } else if (media > 42) {
        quieto = true;
      }
    }
  }

  function vuelta(ahora: number) {
    pedido = 0;
    if (!vivo || pausado || quieto) return;
    const ms = ultimo ? ahora - ultimo : 16;
    ultimo = ahora;
    const dt = Math.min(ms / 1000, 0.05);
    const pases = Math.floor(giroLuz(tiempo) / Math.PI - 0.5);
    tiempo += dt;
    bajada += (bajadaMeta - bajada) * Math.min(1, dt * 9);
    if (E.faro && Math.floor(giroLuz(tiempo) / Math.PI - 0.5) !== pases) op.alPasarLuz?.();
    vivir(dt, tiempo);
    dibujar(tiempo);
    cuidar(ms);
    pedido = requestAnimationFrame(vuelta);
  }

  // Adelanta la simulación: el primer cuadro ya muestra la escena viva.
  medir();
  const previo = hondo ? 150 : 90;
  for (let k = 0; k < previo; k++) {
    vivir(1 / 30, tiempo + (k - previo) / 30);
    if (k % 30 === 29) await respiro();
  }
  if (cancelado()) {
    talla.disconnect();
    return null;
  }

  const alPerder = (e: Event) => {
    e.preventDefault();
    vivo = false;
    lienzo.style.opacity = "0";
  };
  lienzo.addEventListener("webglcontextlost", alPerder);

  return {
    destruir() {
      vivo = false;
      if (pedido) cancelAnimationFrame(pedido);
      talla.disconnect();
      lienzo.removeEventListener("webglcontextlost", alPerder);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    pausar(si) {
      pausado = si;
      if (si) {
        if (pedido) cancelAnimationFrame(pedido);
        pedido = 0;
        ultimo = 0;
      } else if (quieto) dibujar(tiempo);
      else if (!pedido) {
        ultimo = 0;
        pedido = requestAnimationFrame(vuelta);
      }
    },
    puntero(p) {
      raton = p;
      ratonCuando = tiempo;
    },
    tocar(x, y) {
      if (quieto || hondo) return;
      const c = camara(tiempo);
      const py = c.cy + (1 - y * 2) * c.ty;
      if (py > -0.028) return; // cielo
      const px = c.cx + (x * 2 - 1) * c.tx;
      const z = limitar(c.pos[1] / -py, 6, 40);
      const a = avance(tiempo);
      const lx = c.pos[0] - a[0] + px * z;
      const lz = -z;
      const l = 2.6;
      const onda = 10.5;
      const sentido = px > c.cx ? -1 : 1;
      const v = 5.2;
      salpica.push({ x: lx + a[0], z: lz + a[2], t0: tiempo, f: 0.5 });
      if (salpica.length > 6) salpica.shift();
      nados.push({
        ox: lx + sentido * 0.8,
        oz: lz,
        hx: sentido,
        hz: 0,
        v,
        onda,
        alto: 2.1,
        hundido: 0.75,
        l,
        desde: -onda * 0.42,
        hasta: onda * 0.5,
        t0: tiempo + 0.12,
        cada: 0,
        fase: 0,
        dentro: true,
      });
    },
    catalejo(c) {
      lente = c;
      if (quieto && !pausado) dibujar(tiempo);
    },
    faro() {
      if (!E.faro || !W) return null;
      const c = camara(tiempo);
      const d = resta(suma(lugarFaro(tiempo), porNumero(FOCO, E.faro.escala * 0.62)), c.pos);
      const lejos = d[0] * c.ade[0] + d[2] * c.ade[2];
      const x = (d[0] * c.der[0] + d[2] * c.der[2]) / lejos;
      return { x: ((x - c.cx) / c.tx + 1) / 2, y: (1 - (d[1] / lejos - c.cy) / c.ty) / 2 };
    },
    bajar(p) {
      bajadaMeta = limitar(p, 0, 1);
      if (pausado) bajada = bajadaMeta;
    },
    calentar() {
      dibujar(tiempo);
    },
    cuadro(t) {
      const pasos = Math.max(1, Math.round((t - tiempo) * 30));
      const dt = (t - tiempo) / pasos;
      if (t > tiempo) for (let k = 0; k < pasos; k++) vivir(dt, (tiempo += dt));
      tiempo = t;
      dibujar(t);
    },
    estado: () => ({ cuadrosPorSegundo: Math.round(1000 / media), resolucion, quieto }),
  };
}
