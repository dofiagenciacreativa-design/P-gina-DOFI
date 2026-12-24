/**
 * LA TRIPULACIÓN Y EL MÉTODO DOFI (2026-12-24, dos ideas del propietario).
 *
 *   «puedes poner el equipo DOFI… el capitán… el trafficker digital… el
 *   community manager… el editor de video… el planner estratégico… el ejecutivo
 *   de cuenta de CRMs… el experto en inteligencia artificial también»
 *
 *   «una sección tipo cómo trabajamos… crea el concepto de la marca, lo trabaja
 *   con el planner… crean la planificación… hacen la producción, se sacan los
 *   videos, se edita, y luego la community publica… informa, luego el trafficker
 *   pauta el contenido para que luego tengan mensajes y tenga ventas»
 *
 * Son la misma historia: cada tramo del método lo navega alguien del equipo, y
 * el orden de esta lista es el orden del trabajo.
 *
 * Las figuras son un modelo 3D propio (herramientas/tripulacion/delfines.py,
 * Blender) y viven en public/tripulacion/: `<clave>.webp` de cuerpo entero y
 * `<clave>-busto.webp` para asomarse por la borda de la portada.
 */
export type ClaveTripulante = "capitan" | "planner" | "editor" | "community" | "trafficker" | "ia" | "crm";

export interface Tripulante {
  clave: ClaveTripulante;
  puesto: string;
  /** Qué hace en su tramo del método, en una frase. */
  tarea: string;
  /** Lo que le entrega a quien sigue. */
  entrega: string;
  /** Qué se ve en la figura (para lectores de pantalla). */
  alt: string;
}

export const METODO = {
  titulo: "El Método DOFI",
  texto: "Así trabaja nuestra tripulación: cada quien navega su tramo y le entrega el timón al siguiente, hasta que tu negocio llega a tierra firme.",
  llegada: "Tierra firme",
  textoLlegada: "Más gente que te escribe y más ventas, con todo ordenado para volver a zarpar el mes siguiente.",
};

export const TRIPULACION: Tripulante[] = [
  {
    clave: "capitan",
    puesto: "Capitán y CEO",
    tarea: "Crea contigo el concepto de tu marca: qué la hace distinta y hacia dónde va.",
    entrega: "El concepto",
    alt: "Delfín con gorra y uniforme blanco de capitán, con un catalejo en la aleta",
  },
  {
    clave: "planner",
    puesto: "Planner estratégico",
    tarea: "Lo convierte en planificación: qué decir, a quién y en qué fecha.",
    entrega: "La planificación",
    alt: "Delfín de traje y gafas con una carta de navegación abierta",
  },
  {
    clave: "editor",
    puesto: "Editor de video",
    tarea: "Va a la producción, graba y edita videos que se ven hasta el final.",
    entrega: "Los videos",
    alt: "Delfín con audífonos y una claqueta de cine",
  },
  {
    clave: "community",
    puesto: "Community manager",
    tarea: "Publica, conversa con tu gente y te informa cómo va todo.",
    entrega: "Tu comunidad",
    alt: "Delfín de saco naranja con un megáfono y un teléfono",
  },
  {
    clave: "trafficker",
    puesto: "Trafficker digital",
    tarea: "Pauta el contenido para que lo vea quien sí compra, y te escriba.",
    entrega: "Los mensajes",
    alt: "Delfín de traje morado con una tableta que muestra ventas en alza",
  },
  {
    clave: "ia",
    puesto: "Experto en inteligencia artificial",
    tarea: "Entrena al asistente que contesta esos mensajes a toda hora.",
    entrega: "Las respuestas",
    alt: "Delfín de traje con una esfera de datos que flota sobre su aleta",
  },
  {
    clave: "crm",
    puesto: "Ejecutivo de cuentas CRM",
    tarea: "Ordena cada contacto y le da seguimiento hasta cerrar.",
    entrega: "Las ventas",
    alt: "Delfín con diadema y una computadora con un embudo de ventas",
  },
];

export const figura = (clave: ClaveTripulante) => `/tripulacion/${clave}.webp`;
export const busto = (clave: ClaveTripulante) => `/tripulacion/${clave}-busto.webp`;
