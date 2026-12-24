import { expect, test } from "vitest";
import { ESCENAS } from "@/mar/escenas";
import { MIRA } from "@/mar/mira";

test("la foto quieta se recorta hacia donde mira la cámara de su escena", () => {
  for (const [clave, escena] of Object.entries(ESCENAS)) {
    expect(MIRA[clave as keyof typeof MIRA], clave).toBe(`${Math.round((1 + escena.ancho.foco) * 50)}%`);
  }
});
