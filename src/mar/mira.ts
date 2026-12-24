import type { ClaveEscena } from "./escenas";

/**
 * Hacia dónde se recorta la foto quieta de cada escena en pantallas anchas:
 * el mismo punto al que apunta la cámara (`ancho.foco` en escenas.ts), pasado a
 * porcentaje. Así el paso de la foto al mar vivo no se nota. Va aparte para no
 * cargar las escenas enteras con la página (lo cuida pruebas/mar/mira.test.ts).
 */
export const MIRA: Record<ClaveEscena, string> = {
  zarpar: "68%",
  faro: "67%",
  puerto: "35%",
  manada: "73%",
  sonar: "75%",
  inmersion: "50%",
  rescate: "27%",
};
