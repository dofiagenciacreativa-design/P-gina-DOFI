import { PAGINAS, metadatosDePagina } from "@/config/seo";
import { DatosEstructurados } from "@/components/seo/DatosEstructurados";
import { migasDePan } from "@/lib/datos-estructurados";
import { ChatsCircle, NotePencil, PaperPlaneTilt } from "@phosphor-icons/react/dist/ssr";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { MarVivo } from "@/components/mar/MarVivo";
import { FormularioContacto } from "@/components/contacto/FormularioContacto";
import { ID_FORMULARIO } from "@/lib/cta";

export const metadata = metadatosDePagina(PAGINAS.contactanos);

/** Los tres pasos de siempre, dichos en corto: así la tarjeta del formulario
 *  solo tiene campos y el botón. */
const PASOS = [
  { Icono: NotePencil, texto: "Completa el formulario" },
  { Icono: ChatsCircle, texto: "Se abre WhatsApp con tu mensaje listo" },
  { Icono: PaperPlaneTilt, texto: "Lo envías y empezamos a mejorar tus ventas" },
];

/**
 * El formulario al que llevan los botones de los banners finales de todas las
 * paginas, "Contáctanos" del menu y el boton flotante de WhatsApp (que trae a
 * #formulario). Cinco campos y, al enviar, WhatsApp con el mensaje armado: ver
 * FormularioContacto y src/lib/cta.ts.
 *
 * MAS PREMIUM Y SENCILLO (pedido del 2026-10-07): detras, la llegada a tierra
 * firme al amanecer (2026-12-24, src/mar/); el texto a la izquierda con los tres pasos en corto y, a la
 * derecha, el formulario en una tarjeta clara con un halo de color. Todo en
 * una pantalla.
 *
 * La pagina es estatica: el servicio de la pagina de origen (?servicio=) lo
 * lee el formulario en el navegador.
 */
export default function ContactanosPage() {
  return (
    <>
      <DatosEstructurados datos={migasDePan([{ nombre: "Contáctanos", ruta: PAGINAS.contactanos.ruta }])} />
      <Nav />
      <main>
        <section aria-labelledby="contacto-titulo" data-portada-oscura="" className="pantalla relative isolate overflow-hidden bg-abyss text-foam">
          <div className="absolute inset-0 -z-10">
            {/* Amanece y el barco llega a puerto. */}
            <MarVivo escena="puerto" prioridad />
            <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,16,72,0.4)_0%,rgba(30,16,72,0.78)_16rem,rgba(30,16,72,0.72)_100%)] lg:bg-[linear-gradient(90deg,rgba(30,16,72,0.86)_0%,rgba(30,16,72,0.55)_42%,rgba(30,16,72,0.1)_70%)]" />
          </div>

          <div className="relative mx-auto grid w-full max-w-page grid-cols-1 items-center gap-12 px-5 sm:px-6 md:px-10 lg:grid-cols-12 lg:gap-16 lg:px-12">
            <div className="min-w-0 lg:col-span-5">
              <p className="mb-[clamp(0.75rem,2svh,1.1rem)] flex w-fit items-center gap-2 font-display text-[15px] font-semibold text-foam/90 md:text-[17px]">Contáctanos</p>
              <h1
                id="contacto-titulo"
                className="max-w-[14ch] text-balance font-display text-[clamp(2.25rem,min(1.4rem+3vw,8svh),3.75rem)] font-extrabold leading-[1.04] tracking-[-0.02em]"
              >
                Cuéntanos qué necesitas
              </h1>
              <p className="mt-[clamp(1rem,3svh,1.5rem)] max-w-[40ch] font-sans text-lg leading-relaxed text-foam/90">
                Llena el formulario y abrimos WhatsApp con tu mensaje listo. Así empezamos a mejorar tus ventas.
              </p>

              <ol className="mt-[clamp(1.5rem,5svh,2.5rem)] flex flex-col gap-3">
                {PASOS.map(({ Icono, texto }) => (
                  <li key={texto} className="flex items-center gap-4">
                    <Icono size={24} weight="duotone" aria-hidden="true" className="shrink-0 text-accent-lift" />
                    <span className="font-sans text-[15.5px] text-foam/90">{texto}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="relative min-w-0 lg:col-span-7">
              {/* Destino del boton flotante de WhatsApp (/contactanos#formulario):
                  el margen deja la tarjeta entera debajo del header fijo. */}
              <div
                id={ID_FORMULARIO}
                className="scroll-mt-[calc(var(--alto-nav)+1rem)] rounded-card bg-canvas p-5 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.75)] sm:p-8 md:p-[clamp(1.75rem,4.4svh,2.5rem)]"
              >
                <FormularioContacto />
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
