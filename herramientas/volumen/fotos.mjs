/**
 * Las fotos quietas del celular y del embudo de ChatBots/CRM (public/feniax/):
 * lo que se ve antes de que arranque el 3D, o en su lugar sin WebGL. Las dibuja
 * el mismo código, así el paso de la foto a la pieza viva no se nota.
 *
 * Volver a correrlo cada vez que cambie src/volumen/:
 *   node herramientas/volumen/fotos.mjs [celular,embudo] [carpeta de prueba]
 */
import { createRequire } from "node:module";
import { mkdirSync, statSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";

const esbuild = createRequire(createRequire(import.meta.url).resolve("tsx/package.json"))("esbuild");
const cuales = (process.argv[2] ?? "celular,embudo").split(",");
const carpeta = process.argv[3] ?? "public/feniax";

const { outputFiles } = await esbuild.build({
  stdin: {
    contents: `
      import { siFacebook, siInstagram, siTiktok, siWhatsapp } from "simple-icons";
      import { MEDIDAS, REPOSO, giro } from "./src/volumen/medidas";
      import { crearTelefono } from "./src/volumen/telefono";
      import { ESCENA_EMBUDO, crearEmbudo } from "./src/volumen/embudo";
      const trazos = { whatsapp: siWhatsapp.path, instagram: siInstagram.path, facebook: siFacebook.path, tiktok: siTiktok.path };
      window.tamano = { celular: [MEDIDAS.escena.ancho, MEDIDAS.escena.alto], embudo: [ESCENA_EMBUDO.ancho, ESCENA_EMBUDO.alto] };
      window.pintar = async (cual, w, h) => {
        const c = document.querySelector("canvas");
        c.style.cssText = "width:" + w + "px;height:" + h + "px;display:block";
        if (cual === "celular") {
          const p = await crearTelefono(c, trazos);
          p.medir();
          p.dibujar(giro(REPOSO.x, REPOSO.y, REPOSO.z), 0);
        } else {
          const p = await crearEmbudo(c);
          p.medir();
          p.dibujar({ t: 20, dt: 9, etapa: 0, x: 0, y: 0 });
        }
        return c.toDataURL("image/png");
      };`,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "iife",
});
console.log("empaquetado", Math.round(performance.now()), "ms");
const servidor = http
  .createServer((q, r) => {
    if (q.url === "/v.js") return r.end(outputFiles[0].text);
    r.setHeader("content-type", "text/html");
    r.end(`<style>*{margin:0}</style><canvas></canvas><script src="/v.js"></script>`);
  })
  .listen(0);

mkdirSync(carpeta, { recursive: true });
const navegador = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--renderer-process-limit=1", "--disable-extensions"],
});
for (const cual of cuales) {
  const pagina = await navegador.newPage({ viewport: { width: 1200, height: 1100 }, deviceScaleFactor: Number(process.env.ESCALA ?? 1.6) });
  pagina.setDefaultTimeout(30000);
  pagina.on("console", (m) => console.log(m.text()));
  pagina.on("pageerror", (e) => console.log("ERROR", e.message));
  await pagina.goto(`http://localhost:${servidor.address().port}/`);
  console.log("navegador", Math.round(performance.now()), "ms");
  const datos = await pagina.evaluate((c) => window.pintar(c, ...window.tamano[c]), cual);
  const destino = path.join(carpeta, `${cual}-3d.webp`);
  await sharp(Buffer.from(datos.split(",")[1], "base64")).webp({ quality: 80, alphaQuality: 90 }).toFile(destino);
  console.log(destino, Math.round(statSync(destino).size / 1024), "KB");
  await pagina.close();
}
await navegador.close();
servidor.close();
