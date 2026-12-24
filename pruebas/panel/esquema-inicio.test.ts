import { expect, test } from "vitest";
import documentos from "../fixtures/inicio/documentos-inicio.json";
import type { Doc } from "@/lib/contenido/tipos";
import { seccionesInicio } from "@/panel/esquema/inicio";
import { leer } from "@/panel/motor/rutas";

const docs = Object.fromEntries((documentos as unknown as Doc[]).map((d) => [d._id, d])) as Record<string, Doc>;

test("el Inicio tiene portada, tarjetas y los 4 banners, en orden", () => {
  const s = seccionesInicio(docs);
  expect(s.map((x) => x.titulo)).toEqual([
    "Portada",
    "Tarjetas",
    "Banner 1 · Redes",
    "Banner 2 · Pauta",
    "Banner 3 · CRM y Chatbots",
    "Banner 4 · Asesorías",
  ]);
  expect(s[2].vista).toBe("banner:axzhfwjOxKlDVob5Dbk8nh");
});

test("los campos apuntan a datos reales", () => {
  const [portada, , banner1] = seccionesInicio(docs);
  const texto = portada.bloques[0];
  expect(leer(docs[texto.documento], [...texto.ruta, "titulo"])).toBe("Ventas Inteligentes");
  const boton = banner1.bloques.find((b) => b.titulo === "BOTÓN")!;
  expect(leer(docs[boton.documento], [...boton.ruta, "ctaTexto"])).toBe("Quiero Mejorar mis Ventas");
});

/** Los documentos de prueba con el primer banner en el estilo «clásico». */
const conClasico = {
  ...docs,
  banners: {
    ...docs.banners,
    seccionesContenido: (docs.banners.seccionesContenido as object[]).map((b, i) => (i === 0 ? { ...b, estilo: "clasico" } : b)),
  },
} as Record<string, Doc>;

test("un banner en el mar pide su frase y no la posición del botón ni la foto", () => {
  const banner = seccionesInicio(docs)[2];
  expect(banner.bloques.map((b) => b.titulo)).toEqual(["ESTILO", "TEXTOS", "BOTÓN"]);
  expect(banner.bloques[1].campos.map((c) => "nombre" in c && c.nombre)).toEqual(["lineas", "apoyo"]);
  expect(banner.aviso).toBeUndefined();
});

test("un banner clásico conserva todos sus campos de siempre", () => {
  const banner = seccionesInicio(conClasico)[2];
  expect(banner.bloques.map((b) => b.titulo)).toEqual([
    "ESTILO",
    "TEXTO DE LA ESCENA",
    "BOTÓN",
    "POSICIÓN DEL BOTÓN EN COMPUTADORA",
    "POSICIÓN DEL BOTÓN EN CELULAR",
    "IMAGEN",
  ]);
  const pos = banner.bloques.find((b) => b.titulo.includes("COMPUTADORA"))!;
  expect(leer(conClasico[pos.documento], [...pos.ruta, "ctaPosicionDesktop.horizontal"])).toBe("izquierda");
  expect(banner.aviso).toContain("video grabado");
});

test("sin tarjetas guardadas, ofrece copiar las 5 de fábrica", () => {
  const tarjetas = seccionesInicio(docs)[1];
  expect(tarjetas.bloques).toHaveLength(0);
  expect(tarjetas.cuenta).toBe(5);
  const copiados = tarjetas.vacia!.aplicar(docs);
  const despues = seccionesInicio(copiados)[1];
  expect(despues.vacia).toBeUndefined();
  expect(despues.bloques).toHaveLength(5);
  expect(leer(copiados.paginaInicio, ["capacidades", 0, "titulo"])).toBe("Redes Sociales");
  // El documento original no cambia.
  expect(docs.paginaInicio.capacidades).toBeUndefined();
});
