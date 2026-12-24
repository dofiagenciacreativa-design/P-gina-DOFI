import { ChatCircleDots, Check, Heart } from "@phosphor-icons/react/dist/ssr";
import { siFacebook, siInstagram, siTiktok, siYoutube } from "simple-icons";
import { FotoIntegrada } from "@/components/FotoIntegrada";
import { IconoPlataforma } from "@/components/trafico/IconoPlataforma";
import type { ClaveEscena } from "@/remotion/home/tema";

/**
 * La figura de cada banner del Inicio (estilo «mar»).
 *
 *   redes      Daniel, bajo el agua, y las redes que suben en burbujas
 *   pauta      el trafficker y su sonar: cada onda enciende una plataforma
 *   crm        el delfín de cuentas y una venta que se conversa sola
 *   asesorias  la gente que emprende, con la luz del faro
 *
 * REGLA DE ARMONÍA (DESIGN.md): en un mismo banner no conviven una foto de
 * personas y un delfín de traje. O foto con la luz de la escena, o ilustración.
 *
 * Daniel es su foto real recortada (herramientas/fotos/daniel.py): no pasó por
 * ninguna IA. Todo el movimiento es `transform` y `opacity` en CSS (globals.css,
 * «Banners del Inicio») y con «menos movimiento» queda en su sitio.
 */

type Variables = React.CSSProperties & Record<`--${string}`, string | number>;

const BURBUJAS: { x: number; y: number; s: number; d: number; r: number; dibujo?: string; icono?: "corazon" | "chat" }[] = [
  { x: 4, y: 52, s: 84, d: 15, r: 0, dibujo: siInstagram.path },
  { x: 82, y: 66, s: 70, d: 17, r: -9, dibujo: siTiktok.path },
  { x: 14, y: 22, s: 60, d: 13, r: -7, icono: "corazon" },
  { x: 88, y: 26, s: 56, d: 14, r: -3, dibujo: siFacebook.path },
  { x: 24, y: 76, s: 58, d: 16, r: -11.5, dibujo: siYoutube.path },
  { x: 70, y: 88, s: 46, d: 12.5, r: -5, icono: "chat" },
  { x: 0, y: 84, s: 26, d: 11, r: -2 },
  { x: 95, y: 48, s: 22, d: 10, r: -6 },
];

function Redes() {
  return (
    <>
      <div aria-hidden="true">
        {BURBUJAS.map((b, i) => (
          <span
            key={i}
            className="burbuja"
            style={{ "--x": `${b.x}%`, "--y": `${b.y}%`, "--s": b.s, "--d": `${b.d}s`, "--r": `${b.r}s` } as Variables}
          >
            {b.dibujo && (
              <svg viewBox="0 0 24 24" width="40%" height="40%" fill="currentColor">
                <path d={b.dibujo} />
              </svg>
            )}
            {b.icono === "corazon" && <Heart weight="fill" size="44%" className="text-accent-lift" />}
            {b.icono === "chat" && <ChatCircleDots weight="fill" size="46%" />}
          </span>
        ))}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/home/daniel.webp"
        alt="Daniel, de DOFI, sonríe y señala hacia quien mira"
        width={1034}
        height={1651}
        loading="lazy"
        decoding="async"
        className="figura-daniel"
      />
    </>
  );
}

const PLATAFORMAS = [
  { icono: "meta", x: 0.88, y: 17, r: 1.5 },
  { icono: "tiktok", x: 1, y: 46, r: 2.05 },
  { icono: "google", x: 0.03, y: 25, r: 1.8 },
  { icono: "youtube", x: 0, y: 62, r: 2.2 },
] as const;

function Pauta() {
  return (
    <>
      <div aria-hidden="true" className="sonar-aros">
        <span />
        <span />
        <span />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/tripulacion/trafficker-der.webp"
        alt="El trafficker de DOFI, un delfín de traje morado, muestra en su tableta cómo suben las ventas"
        width={705}
        height={1000}
        loading="lazy"
        decoding="async"
        className="figura-delfin"
      />
      <div aria-hidden="true" className="ecos">
        {PLATAFORMAS.map((p) => (
          <span key={p.icono} className="eco" style={{ "--x": p.x, top: `${p.y}%`, "--r": `${p.r}s` } as Variables}>
            <IconoPlataforma icono={p.icono} tamano={58} className="!rounded-card" />
          </span>
        ))}
      </div>
    </>
  );
}

function Crm() {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/tripulacion/crm-izq.webp"
        alt="El ejecutivo de cuentas de DOFI, un delfín con diadema, muestra un embudo de ventas en su computadora"
        width={679}
        height={1000}
        loading="lazy"
        decoding="async"
        className="figura-delfin"
      />
      <div aria-hidden="true" className="charla font-sans">
        <p className="charla__cliente">Hola, ¿tienen turno para hoy?</p>
        <p className="charla__dofi">¡Hola! Sí, a las 16:00. ¿Te lo reservo?</p>
        <p className="charla__cliente">Sí, por favor</p>
        <p className="charla__listo font-display font-semibold">
          <Check size={18} weight="bold" /> Cita agendada en tu CRM
        </p>
      </div>
    </>
  );
}

function Asesorias() {
  return (
    <FotoIntegrada
      src="/media/6d10227e11bf876945920b11d14354bae507e0a5-972x667.webp"
      alt="Daniel junto a un grupo de emprendedores: panadera, heladero, ingeniero, odontóloga, chef, abogado y más"
      ancho={972}
      alto={667}
      integracion={{ tratamiento: "luz", intensidad: 60 }}
      ambiente="noche"
      encaje="contenida"
      className="bottom-0 left-1/2 -translate-x-1/2"
      sizes="(min-width: 1024px) 56vw, 100vw"
      idUnico="banner-asesorias"
    />
  );
}

const FIGURAS: Record<ClaveEscena, () => React.ReactNode> = { redes: Redes, pauta: Pauta, crm: Crm, asesorias: Asesorias };

export function FiguraBanner({ escena }: { escena: ClaveEscena }) {
  const Figura = FIGURAS[escena];
  return <Figura />;
}
