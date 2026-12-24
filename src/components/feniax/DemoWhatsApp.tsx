"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { ChatDemo } from "@/lib/chat-demo";
import { whatsapp, type TemaChat } from "@/remotion/feniax/tema";
import type { Trazos } from "@/volumen/medidas";
import { Telefono3D } from "./Telefono3D";

/**
 * Demo de WhatsApp en el telefono 3D de la portada de ChatBots/CRM. Al cerrar
 * la conversacion, lo que quedo registrado en el CRM sale de la pantalla.
 *
 * CARGA DIFERIDA: Remotion (ReproductorChat) se descarga recien cuando el
 * telefono esta a ~400px de entrar en pantalla. Hasta entonces se ve el
 * mismo marco con el fondo del chat, del mismo tamaño exacto.
 *
 * ACCESIBILIDAD: la conversacion completa va tambien como texto (lista
 * oculta a la vista, leida por lectores de pantalla), porque un video no se
 * puede leer. Con movimiento reducido no se reproduce sola: queda en el
 * cuadro con la conversacion entera y el aviso del CRM. Sin controles: corre
 * sola y se detiene con el cursor encima (ver ReproductorChat).
 */

const ReproductorChat = dynamic(() => import("./ReproductorChat"), { ssr: false });

export function DemoWhatsApp({
  chat,
  tema,
  clave,
  trazos,
  onTermina,
  className = "",
}: {
  chat: ChatDemo;
  tema: TemaChat;
  /** Identifica la conversacion: al cambiar, la demo vuelve a empezar. */
  clave: string;
  /** Los logos de los canales que rodean al telefono. */
  trazos: Trazos;
  onTermina?: () => void;
  className?: string;
}) {
  const raiz = useRef<HTMLDivElement>(null);
  const [cerca, setCerca] = useState(false);
  const [enVista, setEnVista] = useState(false);
  const [reducido, setReducido] = useState(false);
  const [aviso, setAviso] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducido(mq.matches);
    const alCambiar = () => setReducido(mq.matches);
    mq.addEventListener("change", alCambiar);
    return () => mq.removeEventListener("change", alCambiar);
  }, []);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const lejos = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setCerca(true);
          lejos.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    const visible = new IntersectionObserver(([e]) => setEnVista(e.isIntersecting), { threshold: 0.3 });
    lejos.observe(el);
    visible.observe(el);
    return () => {
      lejos.disconnect();
      visible.disconnect();
    };
  }, []);

  return (
    <figure ref={raiz} className={`relative ${className}`}>
      <Telefono3D
        fondo={whatsapp[tema].fondo}
        trazos={trazos}
        tarjeta={
          chat.aviso && (
            <div aria-hidden="true" data-fuera={aviso ? "" : undefined} className="aviso-crm">
              <span className="aviso-crm__sello">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7" />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="aviso-crm__marca">FENIAX CRM</span>
                <span className="aviso-crm__titulo">{chat.aviso.titulo}</span>
                <span className="aviso-crm__texto">{chat.aviso.texto}</span>
              </span>
            </div>
          )
        }
      >
        {cerca && (
          <ReproductorChat
            chat={chat}
            tema={tema}
            activo={enVista}
            reducido={reducido}
            onTermina={onTermina}
            onAviso={setAviso}
            clave={clave}
          />
        )}
      </Telefono3D>

      <figcaption className="sr-only">
        <p>
          Demostración de una conversación de WhatsApp con {chat.negocio}, atendida por inteligencia artificial.
        </p>
        <ol>
          {chat.mensajes.map((m, i) => (
            <li key={i}>
              {m.de === "cliente" ? "Cliente" : chat.negocio}: {m.texto}
              {m.imagen ? " (envía una foto)" : ""}
            </li>
          ))}
        </ol>
        {chat.aviso && (
          <p>
            Registrado en el CRM: {chat.aviso.titulo}. {chat.aviso.texto}.
          </p>
        )}
      </figcaption>
    </figure>
  );
}
