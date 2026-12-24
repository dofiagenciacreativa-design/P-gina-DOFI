/**
 * Las fotos quietas del mar (public/mar/<escena>-ancho.webp y -alto.webp): lo
 * que se ve antes de que arranque el 3D, o en su lugar con «menos movimiento».
 * Las dibuja el propio motor en su primer instante, así el paso de la foto al
 * mar vivo no se nota.
 *
 * Volver a correrlo cada vez que cambie src/mar/:
 *   node herramientas/mar/fotos.mjs [zarpar,faro,…]
 * Necesita Google Chrome (o CHROME_PATH con otro navegador basado en Chromium).
 */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const esbuild = createRequire(require.resolve("tsx/package.json"))("esbuild");
const escenas = (process.argv[2] ?? "zarpar,manada,sonar,faro,puerto,inmersion,rescate").split(",");
// Más anchas que casi cualquier hueco: la página recorta los lados, nunca el
// alto, y la escena queda del mismo tamaño que en el mar vivo (src/mar/mira.ts).
const TAMANOS = { ancho: [2160, 900], alto: [1030, 1560] };

const { outputFiles } = await esbuild.build({
  stdin: { contents: `import { crearMar } from "./src/mar/motor"; window.crearMar = crearMar;`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true,
  write: false,
  format: "iife",
});
const servidor = http
  .createServer((q, r) => {
    if (q.url === "/mar.js") return r.end(outputFiles[0].text);
    if (q.url === "/logo.png") return r.end(readFileSync(path.join("public", "cierre", "marca-dofi.png")));
    r.setHeader("content-type", "text/html");
    r.end(`<style>*{margin:0}canvas{width:100vw;height:100vh;display:block}</style><canvas></canvas><script src="/mar.js"></script>`);
  })
  .listen(0);
const puerto = servidor.address().port;

mkdirSync("public/mar", { recursive: true });
const navegador = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"],
});
for (const escena of escenas) {
  for (const [nombre, [width, height]] of Object.entries(TAMANOS)) {
    const pagina = await navegador.newPage({ viewport: { width, height } });
    await pagina.goto(`http://localhost:${puerto}/`);
    const datos = await pagina.evaluate(async (e) => {
      const lienzo = document.querySelector("canvas");
      const mar = await window.crearMar(lienzo, { escena: e, logo: "/logo.png" });
      if (!mar) throw new Error("El motor no arrancó");
      await new Promise((ok) => setTimeout(ok, 700)); // el logo de la vela
      mar.cuadro(["manada", "sonar", "inmersion"].includes(e) ? 14 : 3.1);
      return lienzo.toDataURL("image/png");
    }, escena);
    const destino = `public/mar/${escena}-${nombre}.webp`;
    await sharp(Buffer.from(datos.split(",")[1], "base64")).webp({ quality: 74 }).toFile(destino);
    console.log(destino, Math.round(statSync(destino).size / 1024), "KB");
    await pagina.close();
  }
}
await navegador.close();
servidor.close();
