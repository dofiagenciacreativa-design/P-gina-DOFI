"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  List,
  X,
  FacebookLogo,
  InstagramLogo,
  TiktokLogo,
} from "@phosphor-icons/react";
import { Wordmark } from "./Wordmark";
import { Velero } from "./mar/Dibujos";
import { headerSocialLinks, type HeaderSocialKey } from "@/config/company";
import { NAV_LINKS as LINKS } from "@/config/navegacion";
import { RUTA_FORMULARIO } from "@/lib/cta";

/**
 * El boton de contacto del header (2026-11-23). Lleva al formulario
 * (/contactanos), el mismo destino que el boton flotante de WhatsApp. Se
 * llama como la pagina a la que lleva, «Contáctanos», y no «Quiero mejorar
 * mis ventas»: ese texto es el de los botones de conversion del contenido
 * (src/lib/cta.ts) y no entra en la barra.
 */
function BotonContacto({ activo, compacto = false }: { activo: boolean; compacto?: boolean }) {
  return (
    <Link
      href={RUTA_FORMULARIO}
      aria-current={activo ? "page" : undefined}
      className={[
        "group inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] bg-accent font-display font-bold text-fg-on-accent transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-accent-lift active:scale-[0.98]",
        compacto ? "h-11 px-3.5 text-[13.5px]" : "h-11 px-5 text-[14.5px]",
      ].join(" ")}
    >
      Contáctanos
      <ArrowRight
        size={compacto ? 14 : 15}
        weight="bold"
        aria-hidden="true"
        className="transition-transform duration-300 group-hover:translate-x-0.5"
      />
    </Link>
  );
}

/**
 * Header DOFI.
 *
 * Logo a la izquierda, enlaces al centro y, a la derecha, las redes y el boton
 * naranja «Contáctanos» (distribucion aprobada el 2026-11-23). En el telefono,
 * logo, «Contáctanos» y menu.
 *
 * DESDE EL 2026-12-24 («El viaje»):
 *   - Sobre una portada oscura (la seccion que lleva `data-portada-oscura`) la
 *     barra es transparente, con el logo y los textos claros: el mar llega
 *     hasta el borde de la pantalla. Al bajar, o al abrir el menu, pasa a la
 *     barra clara. Lo decide el CSS (.nav-dofi, con :has) y no una lista de
 *     paginas, asi que tambien funciona en la vista previa del panel.
 *   - En el borde de abajo navega un velero que avanza con la lectura y llega
 *     a puerto al final de la pagina (.nav-travesia, animacion ligada al
 *     scroll, sin JavaScript; donde no existe, no se ve).
 *
 * REDES: `headerSocialLinks` (src/config/company.ts), solo Facebook, Instagram
 * y TikTok. Si a una le falta su URL se ve igual, pero sin enlace: nunca una
 * URL inventada.
 *
 * El subrayado del enlace activo usa layoutId de motion, sin rebote. El naranja
 * no va como color de TEXTO sobre la barra clara (2,42:1, reprueba AA).
 */

/**
 * SOLO Facebook / Instagram / TikTok en el header (Sprint "Corrección
 * Header redes sociales", §1) — a proposito un subconjunto mas chico que
 * `SocialKey` completo (que tambien incluye LinkedIn, usado por el pie).
 * Sin LinkedIn ni ninguna otra red aca, ni por accidente: el tipo exige
 * exactamente estas 3 claves, ni una mas.
 */
const ICONOS_SOCIAL = {
  facebook: FacebookLogo,
  instagram: InstagramLogo,
  tiktok: TiktokLogo,
} satisfies Record<HeaderSocialKey, typeof InstagramLogo>;

/* Los enlaces del Header viven en src/config/navegacion.ts desde que el pie
   necesito la misma lista: una sola definicion para los dos, en vez de dos
   copias que se desincronizan. Aqui no cambia nada mas: misma lista, mismas
   rutas y mismo resaltado de pagina activa. */

/** La barra gana opacidad despues de este scroll (rango del sistema 24-48). */
const UMBRAL_SOLIDO = 32;

/** Boton cuadrado, identico este de un href real o del placeholder inerte
 *  (ver mas abajo) — la corrección pide que se VEA terminado en cualquiera
 *  de los dos casos. Hover: fondo morado DOFI + icono blanco (spec §6 —
 *  antes usaba el naranja de acento, corregido: el naranja queda reservado
 *  como acento puntual en otras piezas, no como color de hover de estos 3
 *  botones). 300ms, cubic-bezier(0.16, 1, 0.3, 1) (spec §15). */
const CLASE_BOTON_SOCIAL =
  "flex h-10 w-10 items-center justify-center rounded-[4px] text-[var(--nav-tenue)] transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[var(--nav-velo)] hover:text-[var(--nav-fuerte)]";

function RedesSociales({ className }: { className?: string }) {
  // Los 3 items SIEMPRE se pintan — headerSocialLinks ya no filtra por URL
  // configurada (ver src/config/company.ts). Nunca "return null" ni un
  // array vacio aqui: el bloque visual debe existir fisicamente en el DOM.
  return (
    <ul className={["flex items-center gap-2", className].filter(Boolean).join(" ")}>
      {headerSocialLinks.map(({ key, label, href }) => {
        const Icon = ICONOS_SOCIAL[key];
        return (
          <li key={key}>
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className={CLASE_BOTON_SOCIAL}
              >
                <Icon size={17} weight="bold" aria-hidden="true" />
              </a>
            ) : (
              // BLOCKER: todavia no existe una URL real para esta red (ver
              // el comentario de REDES mas arriba y el reporte de
              // auditoria). Mismo boton, pixel a pixel, pero SIN <a href>:
              // un enlace sin destino real es peor que no tener enlace —
              // nunca "#", nunca una URL inventada. aria-hidden porque no
              // hay ninguna accion que ofrecerle a un lector de pantalla
              // todavia; deja de estarlo en cuanto se configure la URL.
              <span
                aria-hidden="true"
                title={`${label} — URL pendiente de configurar`}
                className={CLASE_BOTON_SOCIAL}
              >
                <Icon size={17} weight="bold" aria-hidden="true" />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Nav() {
  const pathname = usePathname();
  const [solido, setSolido] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const reduce = useReducedMotion();
  const botonRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  const cerrar = useCallback((devolverFoco = false) => {
    setAbierto(false);
    if (devolverFoco) botonRef.current?.focus();
  }, []);

  // El menu no sobrevive a un cambio de ruta.
  useEffect(() => {
    setAbierto(false);
  }, [pathname]);

  // --- Fondo mas solido al bajar -----------------------------------------
  useEffect(() => {
    // Una marca invisible al principio de la página: cuando sale de la vista, la
    // barra se aclara. Leer window.scrollY en cada movimiento obligaba al
    // navegador a recalcular la página entera al bajar.
    const marca = document.createElement("div");
    marca.setAttribute("aria-hidden", "true");
    marca.style.cssText = `position:absolute;top:0;left:0;width:1px;height:${UMBRAL_SOLIDO}px;pointer-events:none`;
    document.body.append(marca);
    const ojo = new IntersectionObserver(([e]) => setSolido(!e.isIntersecting));
    ojo.observe(marca);
    return () => {
      ojo.disconnect();
      marca.remove();
    };
  }, []);

  // --- Escape cierra y devuelve el foco a la hamburguesa ----------------
  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar(true);
    };
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [abierto, cerrar]);

  // --- Pulsar fuera cierra ----------------------------------------------
  useEffect(() => {
    if (!abierto) return;
    const alPulsarFuera = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) cerrar();
    };
    document.addEventListener("pointerdown", alPulsarFuera);
    return () => document.removeEventListener("pointerdown", alPulsarFuera);
  }, [abierto, cerrar]);

  // --- Bloqueo del scroll mientras el panel esta abierto -----------------
  useEffect(() => {
    if (!abierto) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, [abierto]);

  // --- Contenido de fondo inerte mientras el panel esta abierto ----------
  useEffect(() => {
    if (!abierto) return;
    const fondo = [
      document.querySelector("main"),
      document.querySelector("footer"),
    ].filter((n): n is HTMLElement => n !== null);

    fondo.forEach((n) => n.setAttribute("inert", ""));
    return () => fondo.forEach((n) => n.removeAttribute("inert"));
  }, [abierto]);

  // --- Al pasar al breakpoint de 3 zonas (lg, 1024), cerrar ---------------
  // Mismo umbral que las clases lg:flex/lg:hidden de mas abajo (V2: sin CTA
  // en la barra sobra espacio real, la barra de 3 zonas vuelve a entrar
  // desde 1024px — ver nota junto a la barra desktop).
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const alCambiar = () => {
      if (mq.matches) setAbierto(false);
    };
    alCambiar();
    mq.addEventListener("change", alCambiar);
    return () => mq.removeEventListener("change", alCambiar);
  }, []);

  return (
    <header ref={headerRef} data-solido={solido || abierto ? "" : undefined} className="nav-dofi fixed inset-x-0 top-0 z-50 w-full">
      <span aria-hidden="true" className="nav-travesia">
        <Velero className="nav-travesia__velero" />
      </span>
      <div className="mx-auto max-w-page px-5 sm:px-6 md:px-10 lg:px-12 xl:px-14">
        {/* ---------- Barra de computadora ---------- */}
        <div className="relative hidden items-center gap-6 lg:flex lg:h-[68px]">
          <Link href="/" aria-label="DOFI Agencia Creativa, inicio" className="nav-logo relative shrink-0 rounded-[4px]">
            <Wordmark size="nav" tone="light" />
            <Wordmark size="nav" tone="dark" />
          </Link>

          <nav
            aria-label="Navegación principal"
            className="relative flex flex-1 items-center justify-center"
          >
            <ul className="flex items-center gap-1 xl:gap-2">
              {LINKS.map((l) => {
                const esActivo = l.match(pathname);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={esActivo ? "page" : undefined}
                      className={[
                        "relative inline-flex h-10 items-center whitespace-nowrap px-2 font-sans text-[14px] font-medium transition-colors duration-200 xl:px-2.5 xl:text-[15px]",
                        esActivo ? "text-[var(--nav-fuerte)]" : "text-[var(--nav-texto)] hover:text-[var(--nav-fuerte)]",
                      ].join(" ")}
                    >
                      {l.label}
                      {esActivo && (
                        <motion.span
                          layoutId="nav-active-underline"
                          className="absolute inset-x-2 -bottom-0.5 h-[2px] bg-accent xl:inset-x-2.5"
                          transition={
                            reduce
                              ? { duration: 0 }
                              : { type: "tween", duration: 0.35, ease: [0.16, 1, 0.3, 1] }
                          }
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="relative flex shrink-0 items-center gap-3">
            <RedesSociales className="gap-0.5" />
            <BotonContacto activo={pathname === RUTA_FORMULARIO} />
          </div>
        </div>

        {/* ---------- Barra de tablet y telefono ---------- */}
        <div className="flex h-16 items-center justify-between lg:hidden">
          <Link
            href="/"
            aria-label="DOFI Agencia Creativa, inicio"
            className="nav-logo relative shrink-0 rounded-[4px]"
          >
            <Wordmark size="sm" tone="light" />
            <Wordmark size="sm" tone="dark" />
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <BotonContacto activo={pathname === RUTA_FORMULARIO} compacto />
            <button
              ref={botonRef}
              type="button"
              onClick={() => setAbierto((v) => !v)}
              aria-expanded={abierto}
              aria-controls="menu-principal"
              aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-[var(--nav-linea)] text-[var(--nav-fuerte)] transition-colors duration-200"
            >
              {abierto ? (
                <X size={22} weight="bold" aria-hidden="true" />
              ) : (
                <List size={22} weight="bold" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* ---------- Panel movil ---------- */}
        <AnimatePresence>
          {abierto && (
            <motion.div
              id="menu-principal"
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 1 } : { opacity: 0, y: -12 }}
              transition={{ duration: reduce ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden"
            >
              <div className="border-t border-brand/12 pb-6 pt-2">
                <nav aria-label="Navegación principal">
                  <ul className="flex flex-col">
                    {LINKS.map((l) => {
                      const esActivo = l.match(pathname);
                      return (
                        <li key={l.href}>
                          <Link
                            href={l.href}
                            aria-current={esActivo ? "page" : undefined}
                            className={[
                              "flex min-h-14 items-center gap-3 font-display text-[21px] font-semibold tracking-tight transition-colors duration-200",
                              esActivo ? "text-brand" : "text-ink-muted",
                            ].join(" ")}
                          >
                            <span
                              aria-hidden="true"
                              className={[
                                "h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-200",
                                esActivo ? "bg-accent" : "bg-transparent",
                              ].join(" ")}
                            />
                            {l.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                <div className="mt-6 border-t border-brand/10 pt-6">
                  <p className="mb-4 font-display text-xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                    Síguenos
                  </p>
                  <RedesSociales />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
