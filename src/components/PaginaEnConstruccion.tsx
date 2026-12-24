import Link from "next/link";
import { BotonCta } from "@/components/BotonCta";
import { MarVivo } from "@/components/mar/MarVivo";
import { figura } from "@/config/tripulacion";

/**
 * Para las rutas que existen pero todavía no tienen contenido (/el-socio y
 * /clientes). No están en el menú ni en Google (config/seo.ts, indexar: false).
 *
 * No inventa servicios ni oferta: dice que la página está en camino y ofrece
 * dos salidas. Mismo mundo que la página 404 (app/not-found.tsx).
 */
export function PaginaEnConstruccion({ titulo }: { titulo: string }) {
  return (
    <section data-portada-oscura="" className="pantalla relative isolate overflow-hidden bg-deep text-foam">
      <MarVivo escena="faro" className="inset-0 -z-10" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(11,6,32,0.6)_0%,rgba(11,6,32,0.56)_58%,rgba(11,6,32,0.3)_78%,transparent_96%)] md:hidden" />
      <div className="mx-auto grid w-full max-w-page grid-cols-1 items-center gap-8 px-5 sm:px-6 md:grid-cols-2 md:px-10 lg:px-12">
        <div>
          <p className="font-display text-[15px] font-semibold text-foam/85 lg:text-lg">{titulo}</p>
          <h1 className="mt-3 text-balance font-display text-[clamp(2.25rem,1.3rem+3.4vw,4.5rem)] font-extrabold leading-none tracking-[-0.03em]">
            Esta página está por zarpar
          </h1>
          <p className="mt-5 max-w-[40ch] font-sans text-lg leading-relaxed text-foam/85">
            La estamos preparando. Mientras tanto, mira lo que hacemos todos los días en nuestras redes.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-5">
            <BotonCta texto="Mira nuestro trabajo" enlace="/redes" />
            <Link href="/" className="font-display font-semibold underline decoration-foam/40 decoration-2 underline-offset-8 transition-colors hover:decoration-accent">
              Volver al inicio
            </Link>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={figura("planner")} alt="" width={680} height={720} className="mx-auto h-auto w-[min(70vw,460px)]" />
      </div>
    </section>
  );
}
