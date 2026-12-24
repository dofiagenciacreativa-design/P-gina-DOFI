import { BotonCta } from "@/components/BotonCta";
import { MarVivo } from "@/components/mar/MarVivo";
import { APOYO_BANNER } from "@/config/banners";
import type { SeccionContenido } from "@/lib/consultas";
import { textoCta } from "@/lib/cta";
import { enFrase, partirTitulo } from "@/lib/titulo-banner";
import { GEOMETRIA, type ClaveEscena } from "@/remotion/home/tema";
import { FiguraBanner } from "./FiguraBanner";

/**
 * Un banner del Inicio en el estilo «mar»: el título, una frase de apoyo y el
 * botón de un lado; del otro, su figura (FiguraBanner). El fondo lo pone quien
 * lo contiene (BannersInicio), salvo en Asesorías, que trae su propia escena.
 *
 * Los lados se alternan como en los banners de siempre, y cada figura mira
 * hacia su texto.
 */

const FIGURA_A_LA: Record<ClaveEscena, "derecha" | "izquierda"> = {
  redes: "derecha",
  pauta: "izquierda",
  crm: "derecha",
  asesorias: "izquierda",
};

export function BannerMar({ banner }: { banner: SeccionContenido }) {
  const escena = banner.escena!;
  const lineas = enFrase(banner.lineas.length > 0 ? banner.lineas : GEOMETRIA[escena].lineasPorDefecto);
  const { antes, fuerte } = partirTitulo(lineas);
  const { cta } = banner;
  const propio = escena === "asesorias";

  return (
    <section
      data-banner={banner.id}
      data-escena={escena}
      data-figura={FIGURA_A_LA[escena]}
      className={`banner-mar ${propio ? "bg-abyss" : ""}`}
    >
      {propio && <MarVivo escena="rescate" className="inset-0 -z-10" />}
      <div aria-hidden="true" className="banner-mar__velo" />
      <div className="banner-mar__cuerpo">
        <div className="banner-mar__texto">
          <h2 className="font-display text-[clamp(2.35rem,min(1.1rem+3.7vw,11cqi,9.4svh),4.9rem)] font-extrabold leading-[0.98] tracking-[-0.03em] text-balance">
            {antes}
            <span data-luz-faro={propio ? "" : undefined} className="palabra-faro text-accent-lift">
              {fuerte}
            </span>
          </h2>
          <p className="mt-[clamp(0.9rem,2.6svh,1.6rem)] max-w-[28rem] text-balance font-sans text-lg leading-relaxed text-foam/95 md:text-[21px]">
            {banner.apoyo || APOYO_BANNER[escena]}
          </p>
          {cta && (
            <div className="mt-[clamp(1.4rem,4svh,2.4rem)]">
              <BotonCta texto={textoCta(cta.texto, `inicio:${escena}`)} enlace={cta.enlace} color={cta.color} esExterno={cta.esExterno} />
            </div>
          )}
        </div>
        <div className={`banner-mar__figura banner-mar__figura--${escena}`}>
          <FiguraBanner escena={escena} />
        </div>
      </div>
    </section>
  );
}
