/**
 * Las escenas del viaje. Cada página tiene la suya: el mismo mar, en otro
 * momento de la travesía.
 *
 *   zarpar  (Inicio)            atardecer: el barco, la manada y tierra a lo lejos
 *   manada  (Marketing Digital) bajo el agua: el equipo nada junto y te sigue
 *   sonar   (Pauta digital)     bajo el agua: un delfín ubica con su sonar
 *   faro    (Asesorías)         noche: el faro marca el rumbo hacia la costa
 *   puerto  (Contáctanos)       amanecer: llegamos a tierra firme
 *
 * Y dos para los banners del Inicio (ver home/BannersInicio.tsx), que son un
 * mismo descenso con la manada hasta salir de noche junto al faro:
 *
 *   inmersion  detrás de Redes, Pauta y ChatBots, sin cortes entre uno y otro
 *   rescate    Asesorías: el faro sobre la gente que llega
 */

export type ClaveEscena = "zarpar" | "manada" | "sonar" | "faro" | "puerto" | "inmersion" | "rescate";

/** Encuadre: uno para pantallas anchas y otro para verticales. */
interface Encuadre {
  /** Mitad de lo que abarca la cámara en alto (tangente). */
  abre: number;
  /** Altura del horizonte, de 0 (arriba) a 1 (abajo). */
  horizonte: number;
  /** A qué lado queda el centro de la escena: -1 izquierda, 1 derecha. */
  foco: number;
}

interface Colores {
  cenit: string;
  alto: string;
  bajo: string;
  horizonte: string;
  sol: string;
  hondo: string;
  claro: string;
  lomo: string;
  panza: string;
}

/** Un delfín (o varios) que avanza asomándose: ver `Nado` en motor.ts. */
export interface Manada {
  cuantos: number;
  /** Centro del recorrido (x derecha, z hacia el fondo en negativo). */
  x: number;
  z: number;
  /** Hacia dónde nadan, en grados: 0 = a la derecha, 180 = a la izquierda. */
  rumbo: number;
  largo: number;
  alto: number;
  onda: number;
  velocidad: number;
  recorrido: number;
  /** Segundos entre una pasada y la siguiente, y cuándo empieza la primera. */
  pausa: number;
  empieza: number;
}

export interface Escena {
  tipo: "superficie" | "hondo";
  ancho: Encuadre;
  vertical: Encuadre;
  camara: number;
  colores: Colores;
  luz: number;
  /** azimutVertical: en el celular, dónde queda el astro (y su reflejo) para no caer sobre el texto. */
  sol: { azimut: number; azimutVertical?: number; altura: number; tamano: number; fuerza: number };
  nubes: number;
  estrellas: number;
  niebla: number;
  oleaje: number;
  barco?: { x: number; z: number; rumbo: number; escala: number; avance: number; xVertical?: number; zVertical?: number };
  costa?: { azimut: number; distancia: number; escala: number; azimutVertical?: number; niebla: number };
  /** El faro cercano: `escala` es el alto de la torre; `fuerza`, la de su luz. */
  faro?: { x: number; z: number; escala: number; fuerza: number; giro?: number; xVertical?: number; zVertical?: number };
  manadas: Manada[];
  /** Bajo el agua. */
  /** `alto` sube el centro del recorrido (solo en pantallas anchas). */
  banco?: { cuantos: number; largo: number; sonar: boolean; radio: [number, number]; z: number; separacion: number; alto?: number };
}

export const ESCENAS: Record<ClaveEscena, Escena> = {
  zarpar: {
    tipo: "superficie",
    ancho: { abre: 0.36, horizonte: 0.5, foco: 0.36 },
    vertical: { abre: 0.62, horizonte: 0.325, foco: 0.0 },
    camara: 2.5,
    colores: {
      cenit: "#150b33",
      alto: "#43257f",
      bajo: "#c25a78",
      horizonte: "#ff9a4d",
      sol: "#ff9548",
      hondo: "#150a35",
      claro: "#4a2b8c",
      lomo: "#33285a",
      panza: "#e6cfe2",
    },
    luz: 1.0,
    sol: { azimut: 0.13, altura: 0.055, tamano: 0.062, fuerza: 1 },
    nubes: 1,
    estrellas: 0.7,
    niebla: 0.0042,
    oleaje: 1,
    barco: { x: 2.9, z: -34.5, rumbo: 214, escala: 0.98, avance: 0.5, xVertical: 1.2, zVertical: -39 },
    costa: { azimut: -0.12, distancia: 330, escala: 33, azimutVertical: -0.2, niebla: 0.0021 },
    faro: { x: 26.5, z: -74, escala: 9.4, fuerza: 0.62, xVertical: 17.5, zVertical: -78 },
    manadas: [
      { cuantos: 4, x: 4.2, z: -13.5, rumbo: 177, largo: 2.7, alto: 2.25, onda: 10.4, velocidad: 4.9, recorrido: 27, pausa: 3.4, empieza: -0.6 },
      { cuantos: 3, x: 8.5, z: -21, rumbo: 8, largo: 2.6, alto: 2.5, onda: 11.6, velocidad: 5.1, recorrido: 32, pausa: 5.5, empieza: 4.4 },
    ],
  },
  faro: {
    tipo: "superficie",
    ancho: { abre: 0.36, horizonte: 0.56, foco: 0.34 },
    vertical: { abre: 0.6, horizonte: 0.34, foco: 0 },
    camara: 2.1,
    colores: {
      cenit: "#0b0620",
      alto: "#1f1150",
      bajo: "#4c2f96",
      horizonte: "#8a5fc4",
      sol: "#d9c8ff",
      hondo: "#0c0624",
      claro: "#33207a",
      lomo: "#2c2352",
      panza: "#c9bce6",
    },
    luz: 0.92,
    sol: { azimut: -0.1, azimutVertical: -0.62, altura: 0.262, tamano: 0.027, fuerza: 0.4 },
    nubes: 0.8,
    estrellas: 1.25,
    niebla: 0.006,
    oleaje: 1.35,
    barco: { x: -6.2, z: -56, rumbo: 24, escala: 0.8, avance: 0, xVertical: -6, zVertical: -58 },
    costa: { azimut: -0.02, distancia: 260, escala: 40, azimutVertical: -0.2, niebla: 0.0034 },
    faro: { x: 12.6, z: -42, escala: 14.5, fuerza: 1, xVertical: 7.4, zVertical: -46 },
    manadas: [
      { cuantos: 3, x: 0, z: -17, rumbo: 4, largo: 2.4, alto: 2.1, onda: 10.2, velocidad: 4.7, recorrido: 30, pausa: 4, empieza: -1.2 },
    ],
  },
  puerto: {
    tipo: "superficie",
    ancho: { abre: 0.36, horizonte: 0.5, foco: -0.3 },
    vertical: { abre: 0.6, horizonte: 0.34, foco: 0 },
    camara: 2.6,
    colores: {
      cenit: "#2b1866",
      alto: "#6b46b4",
      bajo: "#f0a08a",
      horizonte: "#ffc791",
      sol: "#ff9f5c",
      hondo: "#22124f",
      claro: "#6a49b0",
      lomo: "#3d3268",
      panza: "#f2e3ec",
    },
    luz: 1.12,
    sol: { azimut: 0.34, altura: 0.085, tamano: 0.045, fuerza: 0.78 },
    nubes: 0.9,
    estrellas: 0,
    niebla: 0.0035,
    oleaje: 0.6,
    barco: { x: 8, z: -44, rumbo: 200, escala: 0.8, avance: 0.4, xVertical: 4, zVertical: -46 },
    costa: { azimut: -0.13, distancia: 120, escala: 46, azimutVertical: -0.05, niebla: 0.003 },
    faro: { x: 17, z: -62, escala: 11, fuerza: 0.3, xVertical: 9, zVertical: -66 },
    manadas: [
      { cuantos: 3, x: -2, z: -17, rumbo: 178, largo: 2.3, alto: 1.9, onda: 10, velocidad: 4.5, recorrido: 28, pausa: 6, empieza: 0 },
    ],
  },
  manada: {
    tipo: "hondo",
    ancho: { abre: 0.42, horizonte: 0.5, foco: 0.46 },
    vertical: { abre: 0.62, horizonte: 0.42, foco: 0 },
    camara: 0,
    colores: {
      cenit: "#0f0726",
      alto: "#2a1669",
      bajo: "#5b3cb8",
      horizonte: "#b79cf5",
      sol: "#ffc79a",
      hondo: "#0f0726",
      claro: "#5b3cb8",
      lomo: "#7f7a96",
      panza: "#fff6f2",
    },
    luz: 0.95,
    sol: { azimut: 0.3, altura: 0.9, tamano: 0.05, fuerza: 0.62 },
    nubes: 0,
    estrellas: 0,
    niebla: 0.034,
    oleaje: 1,
    manadas: [],
    // Lejos y con bruma: siluetas del fondo. Los delfines de la foto son los de adelante.
    banco: { cuantos: 6, largo: 2.8, sonar: false, radio: [7.2, 2.2], z: -19, separacion: 0.86, alto: 2.6 },
  },
  sonar: {
    tipo: "hondo",
    ancho: { abre: 0.42, horizonte: 0.5, foco: 0.5 },
    vertical: { abre: 0.62, horizonte: 0.42, foco: 0 },
    camara: 0,
    colores: {
      cenit: "#0c0520",
      alto: "#21115a",
      bajo: "#4a2da6",
      horizonte: "#9b7cf0",
      sol: "#ff9d55",
      hondo: "#0c0520",
      claro: "#4a2da6",
      lomo: "#7a7592",
      panza: "#fff6f2",
    },
    luz: 0.92,
    sol: { azimut: 0.2, altura: 0.9, tamano: 0.05, fuerza: 0.55 },
    nubes: 0,
    estrellas: 0,
    niebla: 0.036,
    oleaje: 1,
    manadas: [],
    banco: { cuantos: 3, largo: 3.0, sonar: true, radio: [3.2, 2.5], z: -11, separacion: 2.1 },
  },
  inmersion: {
    tipo: "hondo",
    ancho: { abre: 0.42, horizonte: 0.5, foco: 0 },
    vertical: { abre: 0.62, horizonte: 0.42, foco: 0 },
    camara: 0,
    colores: {
      cenit: "#0f0726",
      alto: "#2a1669",
      bajo: "#5b3cb8",
      horizonte: "#b79cf5",
      sol: "#ffc79a",
      hondo: "#0f0726",
      claro: "#5b3cb8",
      lomo: "#7f7a96",
      panza: "#fff6f2",
    },
    luz: 0.95,
    sol: { azimut: 0.24, altura: 0.9, tamano: 0.05, fuerza: 0.62 },
    nubes: 0,
    estrellas: 0,
    niebla: 0.036,
    oleaje: 1,
    manadas: [],
    banco: { cuantos: 6, largo: 2.9, sonar: false, radio: [7.6, 2.3], z: -15, separacion: 0.95, alto: 0.7 },
  },
  rescate: {
    tipo: "superficie",
    ancho: { abre: 0.36, horizonte: 0.6, foco: -0.46 },
    vertical: { abre: 0.6, horizonte: 0.62, foco: 0 },
    camara: 2.1,
    colores: {
      cenit: "#0b0620",
      alto: "#1f1150",
      bajo: "#4c2f96",
      horizonte: "#8a5fc4",
      sol: "#d9c8ff",
      hondo: "#0c0624",
      claro: "#33207a",
      lomo: "#2c2352",
      panza: "#c9bce6",
    },
    luz: 0.92,
    sol: { azimut: 0.95, altura: 0.27, tamano: 0.024, fuerza: 0.4 },
    nubes: 0.7,
    estrellas: 1.25,
    niebla: 0.006,
    oleaje: 1.35,
    costa: { azimut: 0.42, distancia: 260, escala: 40, azimutVertical: -0.2, niebla: 0.0034 },
    faro: { x: 1.5, z: -40, escala: 14.4, fuerza: 1, xVertical: 9.5, zVertical: -62 },
    manadas: [
      { cuantos: 3, x: 12, z: -19, rumbo: 176, largo: 2.4, alto: 2.1, onda: 10.2, velocidad: 4.7, recorrido: 26, pausa: 4, empieza: -1.2 },
    ],
  },
};
