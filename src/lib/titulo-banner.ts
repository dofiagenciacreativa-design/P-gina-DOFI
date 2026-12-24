/** El título de los banners del Inicio en el estilo «mar» (home/BannerMar.tsx). */

const SIGLAS = new Set(["CRM", "IA", "DOFI", "FENIAX"]);

/** Los títulos del panel vienen con renglones EN MAYÚSCULAS (así eran las piezas
 *  antiguas). Aquí se leen como el resto de la web: en frase. */
export function enFrase(lineas: string[]): string[] {
  return lineas.map((linea, i) => {
    const gritado = /\p{L}{2}/u.test(linea) && linea === linea.toLocaleUpperCase("es");
    const texto = gritado
      ? linea
          .split(" ")
          .map((p) => (SIGLAS.has(p) ? p : p.toLocaleLowerCase("es")))
          .join(" ")
      : linea;
    return i === 0 ? texto.charAt(0).toLocaleUpperCase("es") + texto.slice(1) : texto;
  });
}

/** El título en dos partes: la última línea va en naranja. Se escriben seguidas
 *  para que el navegador reparta los renglones («rápidas hay», no «rápidas»
 *  sola). Un signo suelto («=») se queda pegado a lo que viene. */
export function partirTitulo(lineas: string[]): { antes: string; fuerte: string } {
  const fuerte = lineas[lineas.length - 1];
  const antes = lineas.slice(0, -1).join(" ").trim();
  if (!antes) return { antes: "", fuerte };
  const signo = /(^|\s)[^\p{L}\p{N}\s]$/u.test(antes);
  return { antes: antes + (signo ? "\u00a0" : " "), fuerte };
}
