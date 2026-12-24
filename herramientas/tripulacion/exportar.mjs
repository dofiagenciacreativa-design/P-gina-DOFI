/**
 * Convierte los renders de Blender (delfines.py) en las imágenes de la web:
 *   public/tripulacion/<clave>.webp        cuerpo entero, 720 de alto
 *   public/tripulacion/<clave>-busto.webp  de la cabeza a la cintura, 520 de ancho
 *
 * Las vistas en espejo (trafficker-der, crm-izq) son solo para los banners del
 * Inicio, más grandes: recortadas justo a la figura y de 1000 de alto, sin busto.
 *
 * Uso: node herramientas/tripulacion/exportar.mjs <carpeta de los .png> [claves,separadas]
 */
import { mkdirSync, statSync } from "node:fs";
import sharp from "sharp";

const [origen, lista] = process.argv.slice(2);
const claves = lista ? lista.split(",") : ["capitan", "planner", "community", "editor", "trafficker", "crm", "ia"];
const destino = "public/tripulacion";
mkdirSync(destino, { recursive: true });

for (const clave of claves) {
  if (clave.includes("-")) {
    const figura = await sharp(`${origen}/${clave}.png`).trim({ threshold: 2 }).toBuffer();
    const salida = await sharp(figura).resize({ height: 1000 }).webp({ quality: 84, alphaQuality: 90 }).toFile(`${destino}/${clave}.webp`);
    console.log(clave, salida.width, "x", salida.height, Math.round(salida.size / 1024), "KB");
    continue;
  }
  const png = sharp(`${origen}/${clave}.png`);
  const { width: w, height: h } = await png.metadata();
  // Todas con el mismo recorte (la cámara no se mueve entre personajes): así
  // quedan a la misma escala y con los pies en la misma línea.
  const caja = { left: Math.round(w * 0.12), top: 0, width: Math.round(w * 0.86), height: Math.round(h * 0.91) };
  await sharp(`${origen}/${clave}.png`).extract(caja).resize({ height: 720 }).webp({ quality: 84, alphaQuality: 90 }).toFile(`${destino}/${clave}.webp`);
  // El busto entra ENTERO de lado a lado (hocico, megáfono, catalejo): de 0,15 a
  // 0,96 del ancho. Solo se corta por abajo, a la altura de la cintura.
  await sharp(`${origen}/${clave}.png`)
    .extract({ left: Math.round(w * 0.15), top: 0, width: Math.round(w * 0.81), height: Math.round(h * 0.62) })
    .resize({ width: 520 })
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(`${destino}/${clave}-busto.webp`);
  const kb = (f) => Math.round(statSync(`${destino}/${f}`).size / 1024);
  console.log(clave, kb(`${clave}.webp`), "KB ·", kb(`${clave}-busto.webp`), "KB");
}
