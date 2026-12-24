import { Check, ClockCountdown, FacebookLogo, InstagramLogo, Sparkle, TiktokLogo, WhatsappLogo } from "@phosphor-icons/react";

/** Los iconos de las fichas del embudo: los canales por donde escriben y lo que
 *  hace el CRM. Cada canal lleva el color de su aplicación. */
const ICONOS = {
  whatsapp: { Icono: WhatsappLogo, fondo: "#1FAF57" },
  instagram: { Icono: InstagramLogo, fondo: "radial-gradient(circle at 28% 105%, #FFD36B, #FA8F2B 25%, #E6306C 52%, #B32BA8 76%, #5A46D6)" },
  facebook: { Icono: FacebookLogo, fondo: "#1769E0" },
  tiktok: { Icono: TiktokLogo, fondo: "#0B0A10" },
  ia: { Icono: Sparkle, fondo: "linear-gradient(180deg, #ED6D19, #E5352A)" },
  reloj: { Icono: ClockCountdown, fondo: "#792883" },
  listo: { Icono: Check, fondo: "linear-gradient(180deg, #ED6D19, #E5352A)" },
} as const;
export type Canal = keyof typeof ICONOS;

export function IconoCanal({ canal }: { canal: Canal }) {
  const { Icono, fondo } = ICONOS[canal];
  return (
    <span className="icono-canal" style={{ background: fondo }}>
      <Icono weight={canal === "listo" ? "bold" : "fill"} aria-hidden="true" />
    </span>
  );
}
