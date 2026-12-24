"use client";

import { useEffect, useId, useState } from "react";
import { Check, CheckCircle, LockSimple, WhatsappLogo } from "@phosphor-icons/react";
import { ContenidoBoton, clasesBoton, estiloBoton } from "@/components/BotonCta";
import { SERVICIOS, TEXTO_CTA, mensajeFormulario, serviciosDeUrl, type ClaveServicio } from "@/lib/cta";
import { createWhatsAppUrl } from "@/lib/whatsapp";

/**
 * El formulario de contacto (/contactanos): al que llevan los botones de los
 * banners finales de todas las paginas.
 *
 * CINCO CAMPOS, TODOS OBLIGATORIOS: nombres y apellidos, nombre del negocio,
 * ciudad o país (se sumo el 2026-10-15), servicio (varios a la vez) y
 * «Cuéntame, ¿Qué está pasando con tu negocio?» (antes «Detalle de lo que
 * necesita», opcional; obligatorio desde el 2026-10-20). El nombre va solo en
 * su fila y debajo el negocio junto a su ubicacion.
 *
 * MAS PREMIUM Y SENCILLO (pedido del 2026-10-07): una tarjeta clara sobre el
 * fondo de marca, campos suaves que se encienden en morado al escribir, los
 * servicios como pastillas con su check, nombre y negocio lado a lado en
 * escritorio y un solo boton a todo el ancho. Entra completo en una pantalla.
 *
 * AL ENVIAR, WHATSAPP: no hay servidor de por medio. Se arma el mensaje con lo
 * que la persona escribio (mensajeFormulario, src/lib/cta.ts) y se abre
 * WhatsApp con el chat de DOFI y el mensaje ya escrito; solo falta darle
 * enviar. Si el navegador bloquea la ventana, queda un enlace para abrirla.
 *
 * El servicio llega marcado segun la pagina de la que viene el botón
 * (?servicio=pauta). Se lee al montar, asi la pagina sigue siendo estatica.
 */

type Errores = { nombre?: string; servicios?: string; negocio?: string; ubicacion?: string; detalle?: string };

const CAMPO =
  "w-full rounded-field border border-ink/18 bg-[#F7F5FB] px-4 py-3 font-sans text-base text-ink placeholder:text-ink-subtle/80 transition-[border-color,background-color,box-shadow] duration-200 hover:border-ink/25 focus:border-brand focus:bg-white focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand)_14%,transparent)] focus:outline-none aria-[invalid=true]:border-accent";
const ETIQUETA = "font-display text-[13.5px] font-semibold text-ink";
const ERROR = "flex items-center gap-1.5 font-sans text-[13px] font-medium text-[#B4480A]";

function AvisoError({ id, texto }: { id: string; texto?: string }) {
  if (!texto) return null;
  return (
    <p id={id} className={ERROR}>
      <span aria-hidden="true" className="flex h-4 w-4 items-center justify-center rounded-full bg-accent/15 text-[11px] font-bold">
        !
      </span>
      {texto}
    </p>
  );
}

export function FormularioContacto() {
  const id = useId();
  const [servicios, setServicios] = useState<ClaveServicio[]>([]);
  const [errores, setErrores] = useState<Errores>({});
  const [enlace, setEnlace] = useState<string | null>(null);

  // El servicio de la pagina de origen llega ya marcado.
  useEffect(() => {
    const marcados = serviciosDeUrl(new URLSearchParams(window.location.search).get("servicio") ?? undefined);
    if (marcados.length > 0) setServicios(marcados);
  }, []);

  function alternar(clave: ClaveServicio) {
    setServicios((actual) => (actual.includes(clave) ? actual.filter((c) => c !== clave) : [...actual, clave]));
    setErrores((e) => ({ ...e, servicios: undefined }));
  }

  function alEnviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const nombre = String(datos.get("nombre") ?? "").trim();
    const negocio = String(datos.get("negocio") ?? "").trim();
    const ubicacion = String(datos.get("ubicacion") ?? "").trim();
    const detalle = String(datos.get("detalle") ?? "").trim();

    const siguiente: Errores = {};
    if (nombre.length < 2) siguiente.nombre = "Escribe tu nombre y apellido.";
    if (servicios.length === 0) siguiente.servicios = "Elige al menos un servicio.";
    if (negocio.length < 2) siguiente.negocio = "Escribe el nombre de tu negocio.";
    if (ubicacion.length < 2) siguiente.ubicacion = "Escribe la ciudad o el país de tu negocio.";
    if (detalle.length < 3) siguiente.detalle = "Cuéntanos qué está pasando con tu negocio.";
    setErrores(siguiente);
    if (Object.keys(siguiente).length > 0) return;

    const nombresServicios = SERVICIOS.filter((s) => servicios.includes(s.clave)).map((s) => s.nombre);
    const url = createWhatsAppUrl({ message: mensajeFormulario({ nombre, negocio, ubicacion, servicios: nombresServicios, detalle }) });
    setEnlace(url);
    // Dentro del gesto del clic: los navegadores no bloquean la ventana.
    window.open(url, "_blank", "noopener,noreferrer");
  }

  if (enlace) {
    return (
      <div role="status" className="flex flex-col items-center gap-5 py-8 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-whatsapp/12 text-whatsapp">
          <CheckCircle size={36} weight="fill" aria-hidden="true" />
        </span>
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink md:text-3xl">¡Listo! Te llevamos a WhatsApp</h2>
        <p className="max-w-[40ch] font-sans text-base leading-relaxed text-ink-muted">
          Abrimos el chat con tu mensaje ya escrito: solo falta que le des enviar. Si no se abrió, usa el botón.
        </p>
        <a
          href={enlace}
          target="_blank"
          rel="noopener noreferrer"
          className={clasesBoton("normal")}
          style={estiloBoton("naranja")}
        >
          <ContenidoBoton icono={<WhatsappLogo size={22} weight="fill" aria-hidden="true" />}>Abrir WhatsApp</ContenidoBoton>
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={alEnviar} noValidate className="flex flex-col gap-[clamp(1rem,2.8svh,1.5rem)]">
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-nombre`} className={ETIQUETA}>
          Nombres y Apellidos
        </label>
        <input
          id={`${id}-nombre`}
          name="nombre"
          type="text"
          autoComplete="name"
          placeholder="Tu nombre completo"
          aria-invalid={Boolean(errores.nombre)}
          aria-describedby={errores.nombre ? `${id}-err-nombre` : undefined}
          className={CAMPO}
        />
        <AvisoError id={`${id}-err-nombre`} texto={errores.nombre} />
      </div>

      <div className="grid grid-cols-1 gap-[clamp(1rem,2.8svh,1.5rem)] sm:grid-cols-2 sm:gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-negocio`} className={ETIQUETA}>
            Nombre del Negocio
          </label>
          <input
            id={`${id}-negocio`}
            name="negocio"
            type="text"
            autoComplete="organization"
            placeholder="Cómo se llama tu negocio"
            aria-invalid={Boolean(errores.negocio)}
            aria-describedby={errores.negocio ? `${id}-err-negocio` : undefined}
            className={CAMPO}
          />
          <AvisoError id={`${id}-err-negocio`} texto={errores.negocio} />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-ubicacion`} className={ETIQUETA}>
            Ciudad o país
          </label>
          <input
            id={`${id}-ubicacion`}
            name="ubicacion"
            type="text"
            autoComplete="address-level2"
            placeholder="Dónde está tu negocio"
            aria-invalid={Boolean(errores.ubicacion)}
            aria-describedby={errores.ubicacion ? `${id}-err-ubicacion` : undefined}
            className={CAMPO}
          />
          <AvisoError id={`${id}-err-ubicacion`} texto={errores.ubicacion} />
        </div>
      </div>

      <fieldset className="flex flex-col gap-2.5" aria-describedby={errores.servicios ? `${id}-err-servicios` : undefined}>
        <legend className={`${ETIQUETA} mb-2.5`}>
          Servicio que requiere <span className="font-sans font-normal text-ink-subtle">(puedes elegir varios)</span>
        </legend>
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
          {SERVICIOS.map((s) => {
            const marcado = servicios.includes(s.clave);
            return (
              <div key={s.clave}>
                <input
                  id={`${id}-${s.clave}`}
                  type="checkbox"
                  name="servicio"
                  value={s.clave}
                  checked={marcado}
                  onChange={() => alternar(s.clave)}
                  className="peer sr-only"
                />
                <label
                  htmlFor={`${id}-${s.clave}`}
                  className="flex min-h-[46px] cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-field border border-ink/18 bg-white px-3 py-2 font-display text-[13.5px] font-semibold text-ink sm:px-4 sm:text-[14.5px] transition-[background-color,border-color,color,box-shadow] duration-200 hover:border-brand/45 peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-checked:shadow-[0_10px_22px_-12px_rgba(75,42,147,0.8)] peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
                      marcado ? "border-white bg-white text-brand" : "border-ink/25 text-transparent"
                    }`}
                  >
                    <Check size={11} weight="bold" />
                  </span>
                  {s.nombre}
                </label>
              </div>
            );
          })}
        </div>
        <AvisoError id={`${id}-err-servicios`} texto={errores.servicios} />
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-detalle`} className={ETIQUETA}>
          Cuéntame, ¿Qué está pasando con tu negocio?
        </label>
        <textarea
          id={`${id}-detalle`}
          name="detalle"
          rows={3}
          required
          aria-required="true"
          placeholder="Por ejemplo: tengo mensajes pero pocas ventas"
          aria-invalid={Boolean(errores.detalle)}
          aria-describedby={errores.detalle ? `${id}-err-detalle` : undefined}
          onInput={() => errores.detalle && setErrores((e) => ({ ...e, detalle: undefined }))}
          className={`${CAMPO} min-h-[96px] resize-y`}
        />
        <AvisoError id={`${id}-err-detalle`} texto={errores.detalle} />
      </div>

      <div className="flex flex-col gap-3 pt-1">
        <button type="submit" className={`${clasesBoton("normal")} w-full`} style={estiloBoton("naranja")}>
          <ContenidoBoton>{TEXTO_CTA}</ContenidoBoton>
        </button>
        <p className="flex items-center justify-center gap-2 text-center font-sans text-[13px] text-ink-subtle">
          <LockSimple size={14} weight="bold" aria-hidden="true" />
          Se abre WhatsApp con tu mensaje listo para enviar.
        </p>
      </div>
    </form>
  );
}
