import { azar, cruz, hexARgb, limitar, mezclar, resta, suave, unitario, type V3 } from "./matematica";

/**
 * Las formas del mar, hechas con código (nada se descarga): el delfín, el
 * barco de DOFI, el faro, la costa de Cuenca y la malla del agua.
 *
 * Cada vértice son 12 números: posición (3), normal (3), color (3), material
 * (1) y coordenada de la vela (2).
 */
export const PASO = 12;

/** Materiales: qué hace el sombreador con cada cara. */
export const MAT = { solido: 0, vela: 1, velaLogo: 2, luz: 3, bandera: 4 } as const;

export interface Forma {
  vertices: Float32Array;
  indices: Uint16Array;
}

class Malla {
  v: number[] = [];
  i: number[] = [];

  /** Una superficie de nu x nv tramos; la normal sale de sus vecinos. */
  rejilla(
    nu: number,
    nv: number,
    f: (u: number, v: number) => V3,
    color: V3 | ((u: number, v: number) => V3),
    material: number = MAT.solido,
    normal?: (u: number, v: number) => V3,
  ) {
    const base = this.v.length / PASO;
    const e = 1e-3;
    for (let b = 0; b <= nv; b++) {
      for (let a = 0; a <= nu; a++) {
        const u = a / nu;
        const v = b / nv;
        const p = f(u, v);
        let n: V3;
        if (normal) n = normal(u, v);
        else {
          const du = resta(f(Math.min(1, u + e), v), f(Math.max(0, u - e), v));
          const dv = resta(f(u, Math.min(1, v + e)), f(u, Math.max(0, v - e)));
          n = unitario(cruz(du, dv));
        }
        const c = typeof color === "function" ? color(u, v) : color;
        this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], material, u, v);
      }
    }
    for (let b = 0; b < nv; b++) {
      for (let a = 0; a < nu; a++) {
        const k = base + b * (nu + 1) + a;
        this.i.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1);
      }
    }
  }

  /** Un palo: tubo entre dos puntos, con radio distinto en cada punta. */
  palo(a: V3, b: V3, r0: number, r1: number, color: V3, lados = 7, material: number = MAT.solido) {
    const eje = unitario(resta(b, a));
    const x = unitario(cruz(Math.abs(eje[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], eje));
    const y = cruz(eje, x);
    const dir = (u: number): V3 => {
      const g = u * Math.PI * 2;
      return [
        x[0] * Math.cos(g) + y[0] * Math.sin(g),
        x[1] * Math.cos(g) + y[1] * Math.sin(g),
        x[2] * Math.cos(g) + y[2] * Math.sin(g),
      ];
    };
    this.rejilla(
      lados,
      1,
      (u, v) => {
        const d = dir(u);
        const r = mezclar(r0, r1, v);
        return [mezclar(a[0], b[0], v) + d[0] * r, mezclar(a[1], b[1], v) + d[1] * r, mezclar(a[2], b[2], v) + d[2] * r];
      },
      color,
      material,
      (u) => dir(u),
    );
  }

  caja(c: V3, m: V3, color: V3, material: number = MAT.solido) {
    const ejes: [V3, V3, V3][] = [
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
      [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    ];
    for (const [n, a, b] of ejes)
      for (const s of [-1, 1])
        this.rejilla(
          1,
          1,
          (u, v) => {
            const p: V3 = [0, 0, 0];
            for (let k = 0; k < 3; k++) p[k] = c[k] + m[k] * (n[k] * s + a[k] * (u * 2 - 1) + b[k] * (v * 2 - 1));
            return p;
          },
          color,
          material,
          () => [n[0] * s, n[1] * s, n[2] * s],
        );
  }

  /** Media esfera (las cúpulas de la catedral). */
  cupula(c: V3, r: number, alto: number, color: V3) {
    this.rejilla(
      12,
      6,
      (u, v) => {
        const g = u * Math.PI * 2;
        const h = (v * Math.PI) / 2;
        return [c[0] + Math.cos(g) * Math.cos(h) * r, c[1] + Math.sin(h) * alto, c[2] + Math.sin(g) * Math.cos(h) * r];
      },
      color,
      MAT.solido,
      (u, v) => {
        const g = u * Math.PI * 2;
        const h = (v * Math.PI) / 2;
        return [Math.cos(g) * Math.cos(h), Math.sin(h), Math.sin(g) * Math.cos(h)];
      },
    );
  }

  lista(): Forma {
    return { vertices: new Float32Array(this.v), indices: new Uint16Array(this.i) };
  }
}

/** Curva suave que pasa por una tabla de puntos ordenados por su primera columna. */
function tabla(filas: number[][], x: number, col: number): number {
  let k = 0;
  while (k < filas.length - 2 && x > filas[k + 1][0]) k++;
  const p = (j: number) => filas[limitar(j, 0, filas.length - 1)];
  const a = p(k), b = p(k + 1), z = p(k - 1), c = p(k + 2);
  const h = b[0] - a[0] || 1;
  const t = limitar((x - a[0]) / h, 0, 1);
  const ma = ((b[col] - z[col]) / (b[0] - z[0] || 1)) * h;
  const mb = ((c[col] - a[col]) / (c[0] - a[0] || 1)) * h;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a[col] + (t3 - 2 * t2 + t) * ma + (-2 * t3 + 3 * t2) * b[col] + (t3 - t2) * mb;
}

/**
 * El delfín, nariz en x = 0 y cola en x = 1, recto: el sombreador lo dobla
 * sobre su columna (12 puntos que calcula el motor). Columnas de la tabla:
 * lugar, lomo, vientre y medio ancho, en proporciones de un delfín nariz de
 * botella.
 */
const CUERPO = [
  [0.0, 0.004, -0.01, 0.006],
  [0.012, 0.013, -0.018, 0.015],
  [0.05, 0.019, -0.023, 0.021],
  [0.088, 0.025, -0.028, 0.026],
  [0.104, 0.04, -0.033, 0.034],
  [0.125, 0.06, -0.039, 0.045],
  [0.16, 0.076, -0.051, 0.058],
  [0.21, 0.087, -0.065, 0.071],
  [0.28, 0.096, -0.081, 0.083],
  [0.36, 0.101, -0.092, 0.09],
  [0.44, 0.1, -0.094, 0.089],
  [0.53, 0.092, -0.084, 0.079],
  [0.62, 0.077, -0.066, 0.063],
  [0.72, 0.057, -0.045, 0.043],
  [0.82, 0.038, -0.028, 0.025],
  [0.9, 0.026, -0.019, 0.014],
  [0.96, 0.016, -0.012, 0.009],
  [1.0, 0.004, -0.004, 0.004],
];

export function crearDelfin(): Forma {
  const m = new Malla();
  const blanco: V3 = [1, 1, 1];

  m.rejilla(
    26,
    64,
    (u, v) => {
      const s = v < 0.3 ? (v / 0.3) * 0.18 : 0.18 + ((v - 0.3) / 0.7) * 0.82;
      const g = u * Math.PI * 2;
      const lomo = tabla(CUERPO, s, 1);
      const vientre = tabla(CUERPO, s, 2);
      const ancho = tabla(CUERPO, s, 3);
      const y = Math.cos(g);
      return [s, y > 0 ? y * lomo : -y * vientre, Math.sin(g) * ancho];
    },
    blanco,
  );

  /** Una aleta: del borde de ataque al de salida, con grosor de ala. */
  const aleta = (punto: (c: number, h: number) => V3, grosor: (h: number) => number, haciaFuera: V3) => {
    for (const lado of [-1, 1]) {
      m.rejilla(
        10,
        10,
        (c, h) => {
          const p = punto(c, h);
          const g = grosor(h) * Math.sqrt(Math.max(0, c * (1 - c))) * 2 * (1 - 0.45 * c) * lado;
          return [p[0] + haciaFuera[0] * g, p[1] + haciaFuera[1] * g, p[2] + haciaFuera[2] * g];
        },
        blanco,
      );
    }
  };

  // Dorsal: curva hacia atrás, con la punta más allá de su base.
  aleta(
    (c, h) => {
      const ataque = 0.455 + 0.2 * Math.pow(h, 1.55);
      const salida = 0.625 - 0.052 * Math.sin(Math.PI * Math.pow(h, 0.8)) + 0.034 * h;
      const s = mezclar(ataque, salida, c);
      return [s, tabla(CUERPO, limitar(s, 0, 1), 1) * (1 - h) - 0.008 + h * 0.185, 0];
    },
    (h) => 0.011 * (1 - h * 0.75),
    [0, 0, 1],
  );

  // Pectorales.
  for (const z of [-1, 1]) {
    aleta(
      (c, h) => {
        const ataque = 0.225 + 0.125 * Math.pow(h, 1.25);
        const salida = 0.305 + 0.062 * h - 0.016 * Math.sin(Math.PI * h);
        return [mezclar(ataque, salida, c), -0.045 - 0.062 * h, z * (0.058 + 0.112 * h)];
      },
      (h) => 0.01 * (1 - h * 0.7),
      unitario([0, 1, z * 0.55]),
    );
  }

  // La cola: horizontal, en media luna y con su muesca al centro.
  for (const z of [-1, 1]) {
    aleta(
      (c, h) => {
        const ataque = 0.925 + 0.115 * Math.pow(h, 1.35);
        const salida = 0.995 + 0.022 * Math.sin(Math.PI * Math.min(1, h * 1.15)) + 0.05 * h;
        return [mezclar(ataque, salida, c), 0.002, z * h * 0.142];
      },
      (h) => 0.012 * (1 - h * 0.8),
      [0, 1, 0],
    );
  }
  return m.lista();
}

/**
 * El barco de DOFI: un velero de tres palos. Proa en +x. Las velas miran a
 * proa y la mayor lleva el delfín de la marca.
 */
export function crearBarco(): Forma {
  const m = new Malla();
  const casco = hexARgb("#43298c");
  const fondo = hexARgb("#1f1146");
  const franja = hexARgb("#f47b20");
  const madera = hexARgb("#8a5a3c");
  const palo = hexARgb("#5b3a35");
  const tela = hexARgb("#fff6e4");
  const luz = hexARgb("#ffc978");

  const X0 = -6.6;
  const X1 = 6.6;
  const ancho = (t: number) => 1.78 * (1 - Math.pow(t, 3.4)) * (0.8 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.2)));
  const borda = (t: number) => 1.35 + 1.35 * Math.pow(Math.max(0, (0.42 - t) / 0.42), 1.7) + 1.25 * Math.pow(Math.max(0, (t - 0.5) / 0.5), 2);
  const quilla = (t: number) => -1.5 + 2.1 * Math.pow(t, 7);
  const x = (t: number, v: number) => mezclar(X0, X1, t) + Math.pow(t, 6) * v * 1.5;

  for (const z of [-1, 1]) {
    m.rejilla(
      30,
      14,
      (t, v) => [x(t, v), mezclar(quilla(t), borda(t), v), z * ancho(t) * Math.pow(Math.sin((v * Math.PI) / 2), 0.55)],
      (_t, v) => (v > 0.94 ? madera : v > 0.8 && v < 0.88 ? franja : v < 0.38 ? fondo : casco),
    );
  }
  // Popa y cubierta.
  m.rejilla(8, 10, (u, v) => [X0, mezclar(quilla(0), borda(0), v), (u * 2 - 1) * ancho(0) * Math.pow(Math.sin((v * Math.PI) / 2), 0.55)], casco);
  m.rejilla(20, 4, (t, v) => [x(t, 0.9), borda(t) - 0.32, (v * 2 - 1) * ancho(t) * 0.97], madera, MAT.solido, () => [0, 1, 0]);
  // Ventanas de popa encendidas y camarote.
  for (const z of [-1, 0, 1]) m.caja([X0 - 0.03, 1.55, z * 0.62], [0.04, 0.26, 0.2], luz, MAT.luz);
  m.caja([-5.1, 2.75, 0], [1.1, 0.42, 1.15], casco);
  for (const z of [-1, 1]) for (const dx of [-0.55, 0.15]) m.caja([-5.1 + dx, 2.8, z * 1.17], [0.19, 0.16, 0.02], luz, MAT.luz);

  // Bauprés.
  m.palo([6.6, 2.35, 0], [11.4, 4.2, 0], 0.13, 0.05, palo);

  // Las vergas van braceadas: giradas hacia quien mira, como al navegar con el
  // viento de costado. Así las velas (y la marca de DOFI) se ven de frente.
  const BRACEO = -0.36;
  const cb = Math.cos(BRACEO);
  const sb = Math.sin(BRACEO);
  const braceo = (px: number, dx: number, y: number, z: number): V3 => [px + dx * cb - z * sb, y, dx * sb + z * cb];

  const mastil = (px: number, alto: number, velas: [number, number, number, number, number][]) => {
    m.palo([px, 0.9, 0], [px - 0.15, alto, 0], 0.17, 0.06, palo);
    for (const [y0, y1, w0, w1, conLogo] of velas) {
      m.palo(braceo(px, 0.16, y1, -w1 * 1.08), braceo(px, 0.16, y1, w1 * 1.08), 0.075, 0.075, palo, 6);
      m.rejilla(
        12,
        10,
        (u, v) => {
          const w = mezclar(w0, w1, v);
          const barriga = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.pow(v, 0.82) * 0.96 + 0.06);
          const pie = Math.sin(Math.PI * u) * 0.22 * (1 - v);
          return braceo(px, 0.18 + barriga * (y1 - y0) * (conLogo ? 0.17 : 0.3), mezclar(y0, y1, v) + pie, (u * 2 - 1) * w);
        },
        tela,
        conLogo ? MAT.velaLogo : MAT.vela,
      );
    }
    // El gallardete, al viento.
    m.rejilla(8, 1, (u, v) => [px - 0.1 + u * 1.7, alto + 0.05 + (v - 0.5) * 0.42 * (1 - u * 0.85), 0], franja, MAT.bandera, () => [0, 0, 1]);
  };

  mastil(4.1, 10.6, [
    [2.9, 5.7, 2.15, 2.0, 0],
    [5.95, 8.2, 1.9, 1.6, 0],
    [8.4, 9.9, 1.45, 1.1, 0],
  ]);
  mastil(-1.3, 12.4, [
    [2.6, 6.6, 3.0, 2.8, 1],
    [6.9, 9.6, 2.55, 2.05, 0],
    [9.85, 11.6, 1.85, 1.35, 0],
  ]);
  mastil(-4.4, 9.4, [
    [6.2, 8.5, 1.55, 1.2, 0],
  ]);

  // Velas de cuchillo: dos foques a proa y la cangreja a popa.
  const triangulo = (a: V3, b: V3, c: V3, hinchada: number) =>
    m.rejilla(
      8,
      8,
      (u, v) => {
        const p: V3 = [0, 0, 0];
        for (let k = 0; k < 3; k++) p[k] = mezclar(mezclar(a[k], b[k], u), c[k], v);
        p[2] += Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * hinchada;
        return p;
      },
      tela,
      MAT.vela,
    );
  triangulo([11.0, 4.1, 0], [5.6, 3.5, 0.1], [4.3, 9.6, 0], 0.75);
  triangulo([9.0, 3.4, 0], [5.1, 3.0, 0.1], [4.3, 7.6, 0], 0.6);
  triangulo([-8.0, 3.7, 0.2], [-4.6, 3.3, 0], [-4.5, 6.2, 0], 0.5);

  // La jarcia: lo que sostiene los palos.
  const cabo = (a: V3, b: V3) => m.palo(a, b, 0.022, 0.022, palo, 3);
  cabo([11.3, 4.15, 0], [3.95, 10.4, 0]);
  cabo([3.95, 10.3, 0], [-1.4, 11.9, 0]);
  cabo([-1.45, 12.2, 0], [-4.5, 9.2, 0]);
  cabo([-4.5, 9.2, 0], [-6.6, 3.0, 0]);
  for (const [px, alto] of [[4.1, 8.2], [-1.3, 9.6], [-4.4, 7.6]] as const)
    for (const z of [-1, 1])
      for (const d of [-0.9, -0.35, 0.2]) cabo([px + d - 0.4, 1.5, z * 1.68], [px - 0.1, alto, 0]);

  return m.lista();
}

/**
 * Tierra firme: la cordillera y la ciudad, con las tres cúpulas celestes de la
 * catedral de Cuenca. Mide 2 unidades de ancho.
 */
export function crearCosta(): Forma {
  const m = new Malla();
  const r = azar(7);
  const cimas = Array.from({ length: 15 }, (_, i) => ({
    x: -0.78 + (i / 14) * 1.42 + (r() - 0.5) * 0.08,
    z: -0.34 + r() * 0.3,
    h: 0.2 + r() * 0.24,
    w: 0.1 + r() * 0.09,
  }));
  cimas[6].h = 0.56;
  cimas[7].h = 0.42;
  cimas[10].h = 0.47;
  const alto = (x: number, z: number) => {
    let h = 0;
    for (const c of cimas) {
      const d = Math.hypot((x - c.x) / c.w, (z - c.z) / (c.w * 1.25));
      h = Math.max(h, c.h * Math.max(0, 1 - d * 0.52));
    }
    const orilla = suave(1.0, 0.72, Math.abs(x + 0.02)) * suave(0.36, 0.06, z);
    const roca = Math.sin(x * 61 + z * 37) * 0.007 + Math.sin(x * 23 - z * 71) * 0.009;
    return Math.max(h * orilla, 0.035 * orilla) + roca * orilla - 0.012;
  };
  const baja = hexARgb("#4c3a86");
  const media = hexARgb("#7a5aa8");
  const alta = hexARgb("#f0d3cf");
  m.rejilla(
    110,
    40,
    (u, v) => {
      const x = u * 2 - 1;
      const z = v * 0.86 - 0.5;
      return [x, alto(x, z), z];
    },
    (u, v) => {
      const h = alto(u * 2 - 1, v * 0.86 - 0.5);
      const a = suave(0.03, 0.24, h);
      const b = suave(0.27, 0.46, h);
      return [0, 1, 2].map((k) => mezclar(mezclar(baja[k], media[k], a), alta[k], b)) as V3;
    },
  );

  // La ciudad, a la orilla.
  const muro = hexARgb("#e9c4a4");
  const teja = hexARgb("#b5532f");
  const ventana = hexARgb("#ffc36b");
  const base = 0.028;
  for (let k = 0; k < 46; k++) {
    const x = -0.42 + r() * 0.86;
    if (Math.abs(x - 0.03) < 0.085) continue;
    const z = 0.1 + r() * 0.13;
    const w = 0.011 + r() * 0.011;
    const h = 0.012 + r() * 0.018;
    m.caja([x, base + h, z], [w, h, w * 0.8], muro);
    m.caja([x, base + h * 2 + 0.003, z], [w * 1.15, 0.004, w], teja);
    if (r() > 0.35) m.caja([x, base + h, z + w * 0.82], [w * 0.3, h * 0.35, 0.001], ventana, MAT.luz);
  }
  // La catedral.
  const ladrillo = hexARgb("#d98a6a");
  const celeste = hexARgb("#6fa8e8");
  m.caja([0.03, base + 0.045, 0.13], [0.062, 0.045, 0.05], ladrillo);
  for (const dx of [-0.052, 0.052]) {
    m.caja([0.03 + dx, base + 0.062, 0.182], [0.017, 0.062, 0.014], ladrillo);
    m.caja([0.03 + dx, base + 0.1, 0.197], [0.006, 0.012, 0.001], ventana, MAT.luz);
  }
  for (const [dz, k] of [[0.155, 0.85], [0.12, 1], [0.085, 1.15]] as const) {
    m.palo([0.03, base + 0.085, dz], [0.03, base + 0.112 * k, dz], 0.027 * k, 0.027 * k, muro, 10);
    m.cupula([0.03, base + 0.11 * k, dz], 0.03 * k, 0.038 * k, celeste);
    m.palo([0.03, base + 0.145 * k, dz], [0.03, base + 0.166 * k, dz], 0.003, 0.001, muro, 4);
  }
  return m.lista();
}

/**
 * El faro de DOFI, sobre su roca, con la casa del farero. La torre mide 1 de
 * alto (la escala la pone cada escena).
 */
export function crearFaro(): Forma {
  const m = new Malla();
  const roca = hexARgb("#3a2a66");
  const rocaClara = hexARgb("#8a6fb0");
  const blanco = hexARgb("#fff6ea");
  const naranja = hexARgb("#f47b20");
  const oscuro = hexARgb("#2a1a5a");
  const luz = hexARgb("#ffdf9e");
  // La roca: baja en gradas irregulares hasta hundirse en el agua.
  const roquedal = (u: number, v: number): V3 => {
    const g = u * Math.PI * 2;
    const quiebre = 1 + 0.16 * Math.sin(g * 3 + 1) + 0.1 * Math.sin(g * 7 + 2.2) + 0.05 * Math.sin(g * 13);
    const r0 = v * (0.62 + 0.2 * Math.cos(g)) * mezclar(1, quiebre, suave(0.25, 0.7, v));
    const grada = Math.round(v * 6 + 0.9 * Math.sin(g * 5)) / 6;
    const y = 0.2 * (1 - Math.pow(mezclar(v, grada, 0.45), 1.7)) + 0.022 * Math.sin(g * 9 + v * 17) * suave(0.3, 0.6, v) - 0.03;
    return [Math.cos(g) * r0 + 0.05, v < 0.34 ? 0.165 : y, Math.sin(g) * r0 * 0.78];
  };
  m.rejilla(56, 12, roquedal, (u, v) => [0, 1, 2].map((k) => mezclar(rocaClara[k], roca[k], suave(0.25, 0.9, v))) as V3);
  // La torre, con sus franjas.
  const y0 = 0.16;
  const radio = (k: number) => mezclar(0.092, 0.056, Math.pow(k, 0.8));
  const alto = 0.68;
  for (let k = 0; k < 6; k++)
    m.palo([0, y0 + (alto * k) / 6, 0], [0, y0 + (alto * (k + 1)) / 6, 0], radio(k / 6), radio((k + 1) / 6), k % 2 ? naranja : blanco, 22);
  m.palo([0, y0 - 0.01, 0], [0, y0 + 0.03, 0], 0.112, 0.104, oscuro, 22);
  // Ventanas y puerta, hacia quien mira.
  for (const [k, g] of [[0.3, 0.5], [0.56, 0.1], [0.8, 0.5]] as const)
    m.caja([Math.sin(g) * (radio(k) + 0.001), y0 + alto * k, Math.cos(g) * (radio(k) + 0.001)], [0.009, 0.02, 0.006], luz, MAT.luz);
  m.caja([0.02, y0 + 0.05, 0.09], [0.02, 0.045, 0.008], oscuro);
  // El balcón.
  const b0 = y0 + alto;
  m.palo([0, b0 - 0.012, 0], [0, b0 + 0.004, 0], 0.062, 0.098, oscuro, 22);
  m.palo([0, b0 + 0.004, 0], [0, b0 + 0.016, 0], 0.098, 0.098, blanco, 22);
  m.palo([0, b0 + 0.0161, 0], [0, b0 + 0.0162, 0], 0.098, 0.0, blanco, 22);
  for (let k = 0; k < 14; k++) {
    const g = (k / 14) * Math.PI * 2;
    m.palo([Math.cos(g) * 0.093, b0 + 0.014, Math.sin(g) * 0.093], [Math.cos(g) * 0.093, b0 + 0.052, Math.sin(g) * 0.093], 0.0022, 0.0022, oscuro, 4);
    const q = ((k + 1) / 14) * Math.PI * 2;
    m.palo([Math.cos(g) * 0.093, b0 + 0.052, Math.sin(g) * 0.093], [Math.cos(q) * 0.093, b0 + 0.052, Math.sin(q) * 0.093], 0.0028, 0.0028, oscuro, 4);
  }
  // La linterna, su techo y la veleta.
  m.palo([0, b0 + 0.014, 0], [0, b0 + 0.105, 0], 0.04, 0.04, luz, 16, MAT.luz);
  for (let k = 0; k < 8; k++) {
    const g = (k / 8) * Math.PI * 2 + 0.2;
    m.palo([Math.cos(g) * 0.043, b0 + 0.014, Math.sin(g) * 0.043], [Math.cos(g) * 0.043, b0 + 0.108, Math.sin(g) * 0.043], 0.003, 0.003, oscuro, 4);
  }
  m.palo([0, b0 + 0.104, 0], [0, b0 + 0.114, 0], 0.056, 0.058, oscuro, 18);
  m.cupula([0, b0 + 0.112, 0], 0.055, 0.056, naranja);
  m.palo([0, b0 + 0.16, 0], [0, b0 + 0.215, 0], 0.004, 0.001, oscuro, 5);
  // La casa del farero.
  m.caja([0.235, 0.2, 0.02], [0.085, 0.046, 0.055], blanco);
  m.rejilla(1, 2, (u, v) => [0.235 + (u * 2 - 1) * 0.098, 0.246 + 0.058 * (1 - Math.abs(v * 2 - 1)), 0.02 + (v * 2 - 1) * 0.07], naranja);
  for (const l of [-1, 1])
    m.rejilla(1, 1, (u, v) => [0.235 + l * 0.085, 0.246 + 0.05 * v, 0.02 + (u * 2 - 1) * 0.055 * (1 - v)], blanco, MAT.solido, () => [l, 0, 0]);
  m.caja([0.2, 0.2, 0.076], [0.014, 0.017, 0.002], luz, MAT.luz);
  m.caja([0.265, 0.2, 0.076], [0.014, 0.017, 0.002], luz, MAT.luz);
  m.palo([0.285, 0.26, 0.02], [0.285, 0.325, 0.02], 0.012, 0.011, roca, 6);
  return m.lista();
}

/** El foco, en las medidas del faro. */
export const FOCO: V3 = [0, 0.9, 0];

/**
 * El agua: una malla en abanico, con las filas cada vez más separadas hacia
 * el horizonte. Dos números por vértice: ángulo (-1 a 1) y distancia (0 a 1).
 */
export function crearAgua(columnas: number, filas: number) {
  const vertices = new Float32Array((columnas + 1) * (filas + 1) * 2);
  const indices = new Uint32Array(columnas * filas * 6);
  let k = 0;
  for (let f = 0; f <= filas; f++)
    for (let c = 0; c <= columnas; c++) {
      vertices[k++] = (c / columnas) * 2 - 1;
      vertices[k++] = f / filas;
    }
  k = 0;
  for (let f = 0; f < filas; f++)
    for (let c = 0; c < columnas; c++) {
      const a = f * (columnas + 1) + c;
      indices.set([a, a + 1, a + columnas + 1, a + 1, a + columnas + 2, a + columnas + 1], k);
      k += 6;
    }
  return { vertices, indices };
}

/**
 * Rizos del agua: una textura que se repite sin costura (n, potencia de 2).
 * RG = pendiente,
 * B = altura, A = ruido suave (nubes, espuma, rayos de luz).
 */
export function crearRizos(n: number): Uint8Array {
  const r = azar(21);
  const ondas = Array.from({ length: 34 }, () => {
    const kx = Math.round((r() * 2 - 1) * 11);
    const ky = Math.round((r() * 2 - 1) * 11);
    const k = Math.hypot(kx, ky) || 1;
    return { kx, ky, a: 1 / Math.pow(k, 1.15), p: Math.round(r() * n) };
  });
  const nubes = Array.from({ length: 40 }, () => {
    const kx = Math.round((r() * 2 - 1) * 9);
    const ky = Math.round((r() * 2 - 1) * 9);
    const k = Math.hypot(kx, ky) || 1;
    return { kx, ky, a: 1 / Math.pow(k, 1.35), p: Math.round(r() * n) };
  });
  const datos = new Uint8Array(n * n * 4);
  // El seno sale de una tabla: así no traba la página al arrancar.
  const seno = new Float32Array(n);
  for (let k = 0; k < n; k++) seno[k] = Math.sin((Math.PI * 2 * k) / n);
  const cuarto = n >> 2;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let gx = 0, gy = 0, h = 0, q = 0;
      for (const o of ondas) {
        const f = o.kx * x + o.ky * y + o.p;
        const c = seno[(f + cuarto) & (n - 1)] * o.a;
        h += seno[f & (n - 1)] * o.a;
        gx += c * o.kx;
        gy += c * o.ky;
      }
      for (const o of nubes) q += seno[(o.kx * x + o.ky * y + o.p) & (n - 1)] * o.a;
      const k = (y * n + x) * 4;
      datos[k] = limitar(127.5 + gx * 13, 0, 255);
      datos[k + 1] = limitar(127.5 + gy * 13, 0, 255);
      datos[k + 2] = limitar(127.5 + h * 26, 0, 255);
      datos[k + 3] = limitar(127.5 + q * 30, 0, 255);
    }
  return datos;
}
