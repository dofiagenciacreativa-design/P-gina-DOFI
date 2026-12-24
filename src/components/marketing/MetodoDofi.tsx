import { BotonCta } from "@/components/BotonCta";
import { Anim } from "./Anim";
import { OrnamentoIcono, OrnamentoNodo, OrnamentoOlas, OrnamentoRuta } from "./OrnamentoNautico";
import { PiezaCompleta } from "./PiezaCompleta";
import { RutaMetodo, type JuegoIconos } from "./RutaMetodo";
import type { SeccionMetodo } from "@/lib/marketing-digital";

/**
 * 4 · Método DOFI (methodBanner).
 *
 * Orden de aparicion pedido: titulo -> descripcion -> la linea del recorrido
 * se dibuja -> pasos 01 a 05 -> "Ventas Inteligentes Garantizadas" -> CTA.
 * El recorrido y su animacion viven en RutaMetodo; aca esta el encabezado,
 * la pieza grafica opcional y el boton, que se queda debajo del metodo.
 *
 * El destino del recorrido es el campo "Texto destacado" de la seccion.
 *
 * "Mostrar los pasos como texto" apagado oculta el recorrido completo: es
 * para cuando la pieza grafica ya trae el metodo dibujado, y un recorrido
 * con solo el destino no tendria sentido.
 */
export function MetodoDofi({
  seccion,
  id,
  nivel,
  iconos,
}: {
  seccion: SeccionMetodo;
  id: string;
  nivel: "h1" | "h2";
  /** Juego de iconos del recorrido (por defecto el nautico de DOFI). */
  iconos?: JuegoIconos;
}) {
  const { imagen, imagenMovil, subtitulo, titulo, descripcion, destacado, pasos, mostrarPasos, cta, animar } = seccion;
  const Titulo = nivel;
  const altPieza = [titulo, ...pasos.map((p) => p.titulo), destacado].filter(Boolean).join(". ");

  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      className="carta-nautica group/nautico pantalla relative overflow-hidden bg-[linear-gradient(180deg,#FDFBF7_0%,#F6F1FC_55%,#FDFBF7_100%)]"
    >
      {/* El Metodo es el tramo del viaje: timon guiando desde arriba a la
          izquierda, un barco chico que se mece del otro lado, una brujula
          chica arriba a la derecha, oleaje y ruta cruzando el fondo
          completo, y varios nodos de acento -- toda la seccion, no solo una
          esquina. Lineas primero (quedan "atras"), piezas despues. Todo
          pegado al borde superior o inferior: el tramo intermedio es de
          RutaMetodo (mas abajo en el DOM) y no debe compartirse con nada. */}
      <OrnamentoRuta ambiente="derivar" duracion={12} className="left-[8%] top-[8%] hidden h-24 w-[70%] md:block lg:h-28" />
      <OrnamentoOlas ambiente="derivar" duracion={10} retraso={1} className="inset-x-0 bottom-0 h-14 opacity-80 md:h-20 lg:h-24" />
      <OrnamentoIcono
        motivo="timon"
        capa="principal"
        ambiente="flotar"
        duracion={7.5}
        className="-left-10 -top-6 h-36 w-36 -rotate-12 sm:-left-12 sm:h-52 sm:w-52 lg:-left-16 lg:-top-8 lg:h-72 lg:w-72"
      />
      <OrnamentoIcono
        motivo="barco"
        capa="secundario"
        ambiente="flotar"
        duracion={6}
        retraso={1.4}
        // En pantallas bajas el ultimo paso («Ventas Inteligentes
        // Garantizadas») llega a esa esquina: ahi el barco no va.
        className="-right-4 bottom-6 hidden h-24 w-24 rotate-6 sm:block sm:h-32 sm:w-32 lg:right-[4%] lg:h-40 lg:w-40 [@media(max-height:820px)]:hidden"
      />
      <OrnamentoIcono
        motivo="brujula"
        capa="secundario"
        ambiente="girar"
        duracion={85}
        className="-right-6 top-4 hidden h-16 w-16 sm:block lg:h-20 lg:w-20"
      />
      <OrnamentoNodo className="right-[16%] top-[14%] h-3 w-3 sm:h-4 sm:w-4" retraso={0.6} />
      <OrnamentoNodo className="left-[22%] top-4 hidden h-3 w-3 sm:block" ambiente="pulsar" retraso={1.8} />
      <OrnamentoNodo className="left-[10%] bottom-4 hidden h-3 w-3 md:block" ambiente="pulsar" retraso={0.2} />
      <div className="mx-auto w-full max-w-page px-5 sm:px-6 md:px-10 lg:px-12">
        <div className="mx-auto max-w-[820px] text-center">
          {subtitulo && (
            <Anim animar={animar} y={12}>
              <p className="mb-4 font-display text-[15px] font-semibold text-brand md:text-[17px]">{subtitulo}</p>
            </Anim>
          )}
          <Anim animar={animar} y={18} delay={0.04}>
            <Titulo
              id={`${id}-titulo`}
              className="text-balance font-display text-titulo font-extrabold text-ink"
            >
              {titulo}
            </Titulo>
          </Anim>
          {descripcion && (
            <Anim animar={animar} y={14} delay={0.12}>
              <p className="mt-[clamp(0.75rem,2.5svh,1.5rem)] font-sans text-lg leading-relaxed text-ink-muted md:text-xl">{descripcion}</p>
            </Anim>
          )}
        </div>
      </div>

      {imagen && (
        <div className="mt-[clamp(1.5rem,5svh,4rem)] w-full">
          <Anim animar={animar} y={20}>
            <PiezaCompleta imagen={imagen} imagenMovil={imagenMovil} alt={imagen.alt || altPieza} />
          </Anim>
        </div>
      )}

      {mostrarPasos && (pasos.length > 0 || destacado) && (
        <div className="mx-auto mt-[clamp(1.25rem,4svh,5rem)] w-full max-w-page px-5 sm:px-6 md:px-10 lg:px-12">
          <RutaMetodo pasos={pasos} destino={destacado} animar={animar} iconos={iconos} vivo />
        </div>
      )}

      {cta && (
        <div className="mx-auto mt-[clamp(1rem,3.6svh,5rem)] flex w-full max-w-page justify-center px-5 sm:px-6 md:px-10 lg:px-12">
          <Anim animar={animar} y={14} delay={0.1}>
            <BotonCta texto={cta.texto} enlace={cta.enlace} />
          </Anim>
        </div>
      )}
    </section>
  );
}
