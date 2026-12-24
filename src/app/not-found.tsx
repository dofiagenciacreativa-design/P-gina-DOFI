import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { BotonCta } from "@/components/BotonCta";
import { MarVivo } from "@/components/mar/MarVivo";
import { figura } from "@/config/tripulacion";

export const metadata: Metadata = { title: "Página no encontrada · DOFI", robots: { index: false } };

/** Una dirección que no existe: el capitán busca con el catalejo y te devuelve al rumbo. */
export default function NoEncontrada() {
  return (
    <>
      <Nav />
      <main>
        <section data-portada-oscura="" className="pantalla relative isolate overflow-hidden bg-deep text-foam">
          <MarVivo escena="faro" className="inset-0 -z-10" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(11,6,32,0.6)_0%,rgba(11,6,32,0.56)_58%,rgba(11,6,32,0.3)_78%,transparent_96%)] md:hidden" />
          <div className="mx-auto grid w-full max-w-page grid-cols-1 items-center gap-8 px-5 sm:px-6 md:grid-cols-2 md:px-10 lg:px-12">
            <div>
              <h1 className="text-balance font-display text-[clamp(2.25rem,1.3rem+3.4vw,4.5rem)] font-extrabold leading-none tracking-[-0.03em]">Por aquí no se ve tierra</h1>
              <p className="mt-5 max-w-[40ch] font-sans text-lg leading-relaxed text-foam/85">
                La página que buscas cambió de lugar o ya no existe. Vuelve al inicio y retomamos el rumbo.
              </p>
              <div className="mt-8">
                <BotonCta texto="Volver al inicio" enlace="/" />
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={figura("capitan")} alt="" width={680} height={720} className="mx-auto h-auto w-[min(70vw,460px)]" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
