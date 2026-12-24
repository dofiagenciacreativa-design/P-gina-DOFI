import type { ClaveEscena } from "@/remotion/home/tema";

/**
 * Lo que acompaña al título de cada banner del Inicio (estilo «mar»).
 *
 * Las frases son las mismas que venían escritas dentro de las fotos antiguas
 * («+ de 500 empresas lo comprueban», «+3M $ vendidos para nuestros clientes»…).
 * Aquí son texto de verdad: se leen en el teléfono y las entienden los
 * buscadores. En el panel se cambian con «Frase de apoyo»; vacía, se usa esta.
 */
export const APOYO_BANNER: Record<ClaveEscena, string> = {
  redes: "Más de 500 empresas lo comprueban.",
  pauta: "Más de 3 millones de dólares vendidos para nuestros clientes.",
  crm: "Chatbots, CRM y automatizaciones que atienden mientras tú trabajas.",
  asesorias: "Asesorías uno a uno, con un plan hecho para tu negocio.",
};
