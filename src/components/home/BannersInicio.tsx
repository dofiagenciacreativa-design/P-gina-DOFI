import { ContentBanner } from "@/components/ContentBanner";
import { MarVivo } from "@/components/mar/MarVivo";
import { Oleaje } from "@/components/mar/Oleaje";
import type { SeccionContenido } from "@/lib/consultas";
import { BannerMar } from "./BannerMar";

/**
 * Los banners del Inicio, como un solo descenso (2026-12-24).
 *
 * POR QUÉ. Eran cuatro franjas con cuatro mundos de color (violeta eléctrico,
 * blanco frío, azul casi negro y otro violeta) y las letras metidas dentro de
 * las fotos: cada una peleaba con la de al lado y con la portada. El propietario
 * pidió «que coordinen, que tenga armonía estética». Ahora debajo del barco está
 * el mar: Redes, Pauta y ChatBots se leen bajando con la manada, sobre UN mismo
 * mar vivo que se queda fijo detrás, y Asesorías sale a la superficie de noche,
 * junto al faro. No hay costura de color posible porque el fondo es el mismo.
 *
 * Los banners seguidos con estilo «mar» comparten el fondo; uno en estilo
 * «clásico» (panel → Inicio → Banner → Estilo) se dibuja como antes.
 *
 * Cada banner lleva `data-banner`: la vista previa del panel lo busca por ahí.
 */

type Tramo =
  | { clase: "inmersion"; banners: SeccionContenido[] }
  | { clase: "suelto"; banner: SeccionContenido }
  | { clase: "clasico"; banner: SeccionContenido };

function enTramos(banners: SeccionContenido[]): Tramo[] {
  const tramos: Tramo[] = [];
  for (const banner of banners) {
    const ultimo = tramos[tramos.length - 1];
    if (!banner.escena || banner.estilo === "clasico") tramos.push({ clase: "clasico", banner });
    else if (banner.escena === "asesorias") tramos.push({ clase: "suelto", banner });
    else if (ultimo?.clase === "inmersion") ultimo.banners.push(banner);
    else tramos.push({ clase: "inmersion", banners: [banner] });
  }
  return tramos;
}

export function BannersInicio({ banners }: { banners: SeccionContenido[] }) {
  return enTramos(banners).map((tramo) => {
    if (tramo.clase === "clasico") return <ContentBanner key={tramo.banner.id} {...tramo.banner} />;
    if (tramo.clase === "suelto") return <BannerMar key={tramo.banner.id} banner={tramo.banner} />;
    return (
      <div key={tramo.banners[0].id} data-zona-mar="" className="inmersion">
        <Oleaje color="#6b48bd" />
        <div className="inmersion__mar">
          <MarVivo escena="inmersion" />
        </div>
        <div aria-hidden="true" className="inmersion__hondura" />
        {tramo.banners.map((b) => (
          <BannerMar key={b.id} banner={b} />
        ))}
      </div>
    );
  });
}
