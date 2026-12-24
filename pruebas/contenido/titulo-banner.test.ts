import { expect, test } from "vitest";
import { enFrase, partirTitulo } from "@/lib/titulo-banner";

test("los renglones en mayúsculas se leen como una frase", () => {
  expect(enFrase(["PAUTA INTELIGENTE =", "VENTAS INTELIGENTES"])).toEqual(["Pauta inteligente =", "ventas inteligentes"]);
  expect(enFrase(["con", "RESPUESTAS RÁPIDAS", "hay", "CLIENTES FELICES"])).toEqual(["Con", "respuestas rápidas", "hay", "clientes felices"]);
});

test("lo que ya viene en minúsculas y las siglas se respetan", () => {
  expect(enFrase(["Redes Sociales que", "SÍ VENDEN"])).toEqual(["Redes Sociales que", "sí venden"]);
  expect(enFrase(["TU CRM CON IA"])).toEqual(["Tu CRM con IA"]);
});

test("la última línea va aparte y un signo suelto no se separa de ella", () => {
  expect(partirTitulo(["con", "respuestas rápidas", "hay", "clientes felices"])).toEqual({ antes: "con respuestas rápidas hay ", fuerte: "clientes felices" });
  expect(partirTitulo(["Pauta inteligente =", "ventas inteligentes"])).toEqual({ antes: "Pauta inteligente =\u00a0", fuerte: "ventas inteligentes" });
  expect(partirTitulo(["Una sola línea"])).toEqual({ antes: "", fuerte: "Una sola línea" });
});
