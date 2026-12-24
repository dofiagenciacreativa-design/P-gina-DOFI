---
name: DOFI Agencia Creativa
description: Agencia creativa de Cuenca, Ecuador. Toda la web es un viaje por mar - zarpar, nadar en equipo, ubicar, seguir el faro y llegar a tierra firme.
colors:
  brand: "#4B2A93"
  brand-lift: "#6D4BC9"
  accent: "#F47B20"
  accent-lift: "#FF9440"
  fg-on-accent: "#1A0F3D"
  canvas: "#FDFBF7"
  canvas-raised: "#F6F1EA"
  ink: "#1A0F3D"
  ink-muted: "#57516B"
  ink-subtle: "#6C6480"
  abyss: "#120A26"
  deep: "#1A0F3D"
  surface: "#241553"
  surface-2: "#2E1B68"
  foam: "#F4F0FE"
  mist: "#B3A5D4"
  mist-dim: "#948AB8"
  fog: "#cbd5e1"
typography:
  display:
    fontFamily: "Archivo ancha (wdth 112), ui-sans-serif, system-ui, sans-serif"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Geist Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  card: "6px"
  field: "4px"
spacing:
  container-page: "1320px"
  container-copy: "560px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.fg-on-accent}"
    rounded: "{rounded.field}"
---

# Sistema de diseño: DOFI Agencia Creativa

Vigente desde el rediseño «El viaje» (2026-12-24). Los valores exactos viven en
`src/app/globals.css`; este documento dice qué significan y cuándo se usan.

## La idea

**DOFI navega con sus clientes hasta tierra firme.** Es el concepto de la marca,
no un adorno: el barco, los delfines, el faro, la brújula y el catalejo aparecen
donde cuentan algo.

| Página | Momento del viaje | Escena (`src/mar/escenas.ts`) |
| --- | --- | --- |
| Inicio | Zarpar al atardecer, con tierra a lo lejos | `zarpar` |
| Inicio, banners | Un solo descenso con la manada; Asesorías sale a la superficie, junto al faro | `inmersion`, `rescate` |
| Marketing Digital | El equipo nada junto | `manada` |
| Pauta Digital | El delfín ubica con su sonar a quien compra | `sonar` |
| Asesorías | De noche, el faro marca el rumbo | `faro` |
| Contáctanos | Amanece y el barco llega a puerto | `puerto` |
| ChatBots y CRM | El embudo de ventas es un remolino | `src/volumen/embudo.ts` |
| Página no encontrada | El capitán busca con el catalejo | `faro` |

## Piezas propias

- **El mar vivo** (`src/mar/`, `components/mar/MarVivo.tsx`): motor WebGL2
  escrito a mano, sin librerías. Primero se ve una foto fija de la escena
  (`public/mar/`); el motor carga después de la página, se detiene fuera de
  pantalla y no arranca con «menos movimiento» ni con ahorro de datos. Si se
  cambia una escena, hay que rehacer su foto: `node herramientas/mar/fotos.mjs <escena>`.
- **El catalejo**: es un modo que se enciende con el botón «Mirar a lo lejos».
  Nunca un aro suelto sobre la portada: se leía como una lupa.
- **Los siete delfines** (`config/tripulacion.ts`, `public/tripulacion/`): el
  equipo de DOFI con traje, cada uno con su oficio. Se muestran enteros o de
  busto completo; no se recortan por los lados.
- **El Método DOFI** (`components/metodo/`): los siete oficios en orden de
  trabajo, unidos por la ruta del barco, que termina en el faro y en Cuenca.
- **El celular 3D** (`src/volumen/telefono.ts`, `feniax/Telefono3D.tsx`): el cuerpo
  de metal y los cuatro canales son WebGL; la pantalla es HTML con el mismo giro,
  así la conversación sigue viva y nítida. Al cerrar la conversación, lo que quedó
  en el CRM sale de la pantalla.
- **El embudo de cristal** (`src/volumen/embudo.ts`, `feniax/Embudo3D.tsx`): un tramo
  por etapa; las personas bajan girando, de violeta a naranja, y caen al agua. La
  ficha de cada etapa sigue a una misma persona de ejemplo.
- Los dos comparten la luz (`src/volumen/base.ts`) y se ven primero como foto. Si
  se cambian, hay que rehacerla: `node herramientas/volumen/fotos.mjs [celular,embudo]`.
- **La ola** (`components/mar/Oleaje.tsx`): separa una sección oscura de una
  clara. `sube`, `dentro` y `cuelga` dicen en qué filo se dibuja.
- **La carta náutica** (`.carta-nautica`): cuadrícula tenue y una rosa de los
  vientos en las secciones claras. Sustituye a los iconos sueltos.

## Color

Una sola pareja, morado y naranja, sobre dos superficies. No hay un tercer tono.

- **Naranja** (`accent`, `accent-lift`): lo que se puede pulsar y la luz (el
  faro, el sol, la venta). Texto encima: `fg-on-accent`, 6,53:1.
- **Morado** (`brand`, `brand-lift`): estructura, tinta y profundidad.
- **Superficie clara**: `canvas` con `ink` (17,2:1), `ink-muted` (7,3:1) e
  `ink-subtle` (5,4:1).
- **Superficie oscura**: `abyss` y `deep` con `foam` (17,08:1), `mist` (8,43:1)
  y `mist-dim` (6:1).
- **FENIAX** conserva su paleta (`.tema-feniax`): berenjena, naranja y rojo.

## Armonía entre fotos y dibujos

Es la regla que más pesa (pedido del 2026-12-24: «que coordinen, que tenga armonía
estética»). Antes de dar por buena una pantalla, se mira entera y se pregunta si
la foto y el fondo comparten la misma luz.

- **Un mundo por pantalla.** O una foto de personas con la luz de la escena, o una
  ilustración de la tripulación. Nunca las dos una al lado de la otra.
- **La foto toma la luz de su escena.** `FotoIntegrada` con `ambiente="hondo"`
  (bajo el agua) o `ambiente="noche"` (junto al faro). La piel sigue siendo piel;
  los blancos y los colores fosforescentes bajan.
- **Si hay delfines en la foto, los del mar van lejos**, como siluetas en la bruma.
- **Las secciones oscuras seguidas comparten el fondo.** Los banners del Inicio van
  sobre un mismo mar fijo (`home/BannersInicio.tsx`): sin costuras de color.
- **Las letras van en la página, no dentro de la foto.**
- **La cara de Daniel no se toca**: su foto se recorta y se ilumina con código
  (`herramientas/fotos/daniel.py`), nunca con un generador de imágenes.

## Letra

- **Títulos**: Archivo ancha, peso 800, interlineado cercano a 1. Es la voz de la
  marca. Archivo recortado en `src/app/fonts/rotulo-dofi.woff2`.
- **Texto**: Geist Sans.
- **Rótulo sobre el título**: una línea de texto en Archivo, sin píldora, sin
  borde y sin mayúsculas forzadas.
- El tamaño de los títulos depende del ancho **y del alto** de la pantalla
  (`--text-titulo`), para que cada sección entre en una pantalla (pedido del
  2026-10-07).

El título de un banner se mide con su columna (`cqi`), no con la ventana: así
queda en dos o tres líneas parejas en cualquier pantalla.

## Forma

- **4 px** en lo que se toca: botones, campos, etiquetas (`rounded-field`).
- **6 px** en tarjetas (`rounded-card`).
- **El círculo** queda para lo que es redondo de verdad: la brújula, el catalejo,
  las caras, los botones de reproducir y los iconos de las aplicaciones.

## Componentes

- **Botón** (`BotonCta.tsx`): placa recta y un bloque de tinta con la flecha; al
  pasar el cursor, la tinta cubre la placa con la cresta de una ola. Si el botón
  lleva su propio contenido, se envuelve en `ContenidoBoton`.
- **Menú** (`Nav.tsx`): transparente sobre las portadas oscuras. La sección lo
  pide con `data-portada-oscura=""`.
- **Portadas**: el texto va sobre un velo que garantiza el contraste; la escena
  nunca se lee a través de las letras.

## Movimiento

- Todo lo que se mueve cuenta algo del viaje. Un movimiento protagonista por
  pantalla.
- Solo se animan `transform`, `opacity` y color. El título principal no entra con
  `opacity`: es lo primero que mide el buscador.
- Con «menos movimiento», cada pieza queda en un cuadro final legible.
- Lo que no se ve, descansa: los mares se pausan solos y las animaciones de CSS
  de las secciones fuera de pantalla las detiene `DescansoFueraDePantalla`.
- Nada mide la página en cada cuadro (`scrollY`, `clientWidth`,
  `getBoundingClientRect` al bajar): se usa `IntersectionObserver` o
  `ResizeObserver`. Medir así costaba la mitad de la fluidez.
- Los mares de más abajo se preparan solos mientras se mira la portada, de uno en
  uno; si la persona baja enseguida, una pantalla antes de llegar.
- Al medir la fluidez, apagar las descargas del navegador de prueba y cerrar
  cualquier otra ventana con la web: si no, los tirones que se ven no son suyos.

## Lo que no

- Píldoras, tarjetas de cristal, degradados de aurora y brillos que siguen al
  cursor sobre las tarjetas.
- Iconos náuticos sueltos como relleno.
- Rellenar con morado algo que se pulsa: el naranja es la acción.
- La foto de Daniel en el cierre de los servicios: el cierre lleva la marca hecha
  de luz.
- Reseñas, clientes, un cierre o botones intermedios en el Inicio: el propietario
  pidió dejar esa estructura como está.
