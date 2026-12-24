import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { busto, type ClaveTripulante } from "@/config/tripulacion";
import type { Capacidad } from "@/lib/consultas";

/**
 * LA BORDA DEL BARCO: las tarjetas de la portada (título, frase y enlace se
 * editan en el panel, Inicio → Tarjetas).
 *
 * REDISEÑO DEL 2026-12-24 («que no se vea como las típicas páginas hechas con
 * IA»). Eran cinco tarjetas de vidrio redondeadas con un icono: el recurso más
 * repetido que hay. Ahora son la borda del barco de DOFI: una franja maciza de
 * lado a lado, separada por líneas finas, y detrás de cada columna se asoma el
 * tripulante que hace ese trabajo. Al pasar el cursor (o llegar con el teclado)
 * se levanta para mirarte.
 *
 * El campo «icono» del panel sigue eligiendo quién aparece: cada icono tiene su
 * tripulante. Sin desenfoque de fondo ni JavaScript: la animación es CSS y solo
 * mueve `transform`.
 *
 * TELÉFONO: una lista de filas con el busto a la izquierda.
 */
const TRIPULANTE: Record<Capacidad["icono"], ClaveTripulante> = {
  social: "community",
  ads: "trafficker",
  growth: "crm",
  rescue: "capitan",
  academia: "planner",
};

/**
 * A DONDE LLEVA CADA TARJETA (2026-11-23). Si la tarjeta no trae enlace desde
 * el panel, usa el de su icono. Academia sigue sin destino: todavía no existe
 * su página (no se inventa una).
 */
const DESTINO_POR_ICONO: Record<Capacidad["icono"], string | null> = {
  social: "/marketing-digital",
  ads: "/trafico-ads",
  growth: "/marketing-digital#clientes",
  rescue: "/asesorias",
  academia: null,
};

/** Cuántas columnas hay en computadora. En tablet son dos. */
const COLUMNAS: Record<number, string> = {
  1: "lg:grid-cols-1",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
};

function Puesto({ titulo, descripcion, icono, enlace: enlacePanel }: Capacidad) {
  const enlace = enlacePanel || DESTINO_POR_ICONO[icono];
  const contenido = (
    <>
      <span aria-hidden="true" className="borda__asoma">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={busto(TRIPULANTE[icono])} alt="" width={520} height={398} decoding="async" className="borda__delfin" />
      </span>
      <span className="borda__texto">
        <span className="flex items-start justify-between gap-3">
          <h3 className="font-display text-[15.5px] font-bold leading-tight tracking-[-0.01em] text-foam xl:text-[16.5px]">{titulo}</h3>
          {enlace && (
            <ArrowUpRight
              size={16}
              weight="bold"
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-mist transition-[color,translate] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-lift"
            />
          )}
        </span>
        <span className="mt-1.5 block font-sans text-[14.5px] leading-snug text-mist">{descripcion}</span>
      </span>
    </>
  );
  return enlace ? (
    <Link href={enlace} className="borda__puesto group">
      {contenido}
    </Link>
  ) : (
    <div className="borda__puesto group">{contenido}</div>
  );
}

export function CapabilityBand({ capacidades }: { capacidades: Capacidad[] }) {
  return (
    <div className="borda">
      <ul className={`mx-auto grid w-full max-w-page grid-cols-1 sm:grid-cols-2 lg:px-12 xl:px-14 ${COLUMNAS[capacidades.length] ?? COLUMNAS[5]}`}>
        {capacidades.map((c, i) => (
          <li key={c.titulo} className="borda__columna" style={{ "--turno": i } as React.CSSProperties}>
            <Puesto {...c} />
          </li>
        ))}
      </ul>
    </div>
  );
}
