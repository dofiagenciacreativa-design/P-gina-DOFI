/**
 * Dibujos del viaje, en el trazo plano de una carta de navegación. Son SVG
 * propios, decorativos y livianos: el velero del menú y del Método, y la llegada
 * a tierra firme (el faro y Cuenca, con las cúpulas de su catedral).
 */

/** Velero chico, de una sola tinta (el del menú). Toma `currentColor`. */
export function Velero({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 26 22" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12.4 1.2v12.6H4.1C6.6 9.6 9.3 5.4 12.4 1.2Z" fill="#F47B20" />
      <path d="M13.8 3.6c3 2.7 5.4 6.1 6.9 10.2h-6.9Z" />
      <path d="M1.5 15.4h23c-1 3.6-3.4 5.8-6.6 5.8H7.6c-3 0-5.2-2.2-6.1-5.8Z" />
    </svg>
  );
}

/** Un catalejo de tres tramos (el botón «Mirar a lo lejos»). */
export function Catalejo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 22" width="30" height="22" className={className} aria-hidden="true">
      <g transform="rotate(-24 15 11)">
        <path d="M1 8.500h7v5H1Z" fill="#FFC387" />
        <path d="M8 7.500h8v7H8Z" fill="#F47B20" />
        <path d="M16 6h12v10H16Z" fill="#FFC387" />
        <path d="M26 5h3v12h-3ZM15 6h2v10h-2ZM7 7h2v8H7Z" fill="#FFF0D2" />
      </g>
    </svg>
  );
}

/** La rosa de los vientos de las cartas náuticas, con sus rumbos. */
export function RosaVientos({ className }: { className?: string }) {
  const rumbos = Array.from({ length: 32 }, (_, i) => (i * Math.PI) / 16);
  const p = (a: number, r: number) => `${(500 + Math.sin(a) * r).toFixed(1)} ${(500 - Math.cos(a) * r).toFixed(1)}`;
  return (
    <svg viewBox="0 0 1000 1000" className={className} aria-hidden="true" fill="none" stroke="#4B2A93">
      <path d={rumbos.map((a) => `M${p(a, 150)}L${p(a, 700)}`).join("")} strokeWidth="1" opacity=".3" />
      <circle cx="500" cy="500" r="150" strokeWidth="1.5" opacity=".6" />
      <circle cx="500" cy="500" r="138" strokeWidth="6" strokeDasharray="1.5 7.530" opacity=".6" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i * Math.PI) / 4;
        const largo = i % 2 ? 92 : 128;
        return (
          <g key={i} stroke="none" opacity={i % 2 ? 0.45 : 0.85}>
            <path d={`M500 500L${p(a - Math.PI / 8, 34)}L${p(a, largo)}Z`} fill="#4B2A93" />
            <path d={`M500 500L${p(a + Math.PI / 8, 34)}L${p(a, largo)}Z`} fill={i === 0 ? "#F47B20" : "#CDBDF0"} />
          </g>
        );
      })}
    </svg>
  );
}

/** El barco de DOFI, de perfil: el mismo de la portada, en la carta. */
export function BarcoDofi({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 330 260" className={className} aria-hidden="true">
      <g className="velero-mece">
        <g stroke="#3A2170" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M96 208V44M166 208V22M232 208V58" />
          <path d="M268 196l58-26" strokeWidth="5" />
          <path d="M326 170 166 22M326 170l-94-112M96 44 34 188" strokeWidth="1.4" opacity=".55" />
        </g>
        {/* Velas, infladas hacia la proa */}
        <g fill="#FFF3DF" stroke="#D9C8F5" strokeWidth="1.5">
          <path d="M72 62c18-6 32-6 48 0 8 14 8 26 2 40-18-6-34-6-52 0 6-14 7-26 2-40Z" />
          <path d="M64 110c22-7 42-7 62 0 9 20 9 40 2 62-22-7-46-7-68 0 8-22 9-42 4-62Z" />
          <path d="M142 38c17-6 32-6 48 0 7 13 7 25 2 38-18-6-34-6-52 0 6-13 7-25 2-38Z" />
          <path d="M134 84c22-7 42-7 64 0 9 28 9 58 0 90-24-8-46-8-70 0 11-32 12-62 6-90Z" />
          <path d="M214 74c13-5 24-5 38 0 6 11 6 21 2 32-14-5-28-5-42 0 5-11 6-21 2-32Z" />
          <path d="M208 114c17-6 32-6 50 0 7 19 7 38 0 58-18-6-36-6-54 0 7-20 9-39 4-58Z" />
          <path d="m262 178 56-10-74-90c14 32 20 62 18 100Z" fill="#FFE3C2" />
        </g>
        {/* La marca de DOFI, la real, en la vela mayor */}
        <image href="/mar/marca-vela.webp" x="139" y="108" width="54" height="31" />
        <g fill="#F47B20">
          <path d="M96 40c14-7 22 3 34-3-8 8-20 12-34 9ZM166 18c14-7 22 3 34-3-8 8-20 12-34 9ZM232 54c12-6 19 3 30-3-7 7-18 11-30 8Z" />
        </g>
        {/* Casco */}
        <path d="M22 186h40l8 14h206c-6 30-24 52-52 58H74c-28-8-46-32-52-72Z" fill="#4B2A93" />
        <path d="M25 200h36l8 10h203l-4 10H29Z" fill="#F47B20" />
        <g fill="#FFC387">
          <rect x="34" y="190" width="9" height="7" rx="1" />
          <rect x="48" y="190" width="9" height="7" rx="1" />
        </g>
      </g>
    </svg>
  );
}

/** El faro. Se dibuja con la base en (0,0) y 230 de alto. */
function Faro({ x, y, escala = 1 }: { x: number; y: number; escala?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`}>
      <g className="faro-haz" style={{ transformOrigin: "0px -205px" }}>
        <path d="M-6-205-560-300v150Z" fill="url(#haz-faro)" />
      </g>
      <path d="M-30 0-20-182h40L30 0Z" fill="#FFF8EE" />
      <path d="M-28.500-28-26-74h52l2.500 46ZM-23.700-116l2.300-42h42.800l2.300 42Z" fill="#F47B20" />
      <path d="M20-182 30 0H8l-2-182Z" fill="#2A1660" opacity=".16" />
      <path d="M-29-182h58v-9h-58Z" fill="#3A2170" />
      <path d="M-15-191h30v-26h-30Z" fill="#FFD9A3" />
      <path d="M-19-217h38L0-240Z" fill="#F47B20" />
      <path d="M0-240v-13" stroke="#3A2170" strokeWidth="3" />
      <path d="M-7 0v-20a7 7 0 0 1 14 0V0Z" fill="#3A2170" />
      <path d="M-4-96h8v12h-8Z" fill="#3A2170" />
    </g>
  );
}

/**
 * Tierra firme: el faro sobre las rocas y, detrás, Cuenca entre montañas.
 * `noche` la pinta para fondos oscuros (el pie de página).
 */
export function TierraFirme({ className, noche = false }: { className?: string; noche?: boolean }) {
  const c = noche
    ? { lejos: "#2B1763", cerca: "#371E7C", casas: "#4A2B9C", techos: "#8A5FC4", cupula: "#6F8FE0", roca: "#22114F" }
    : { lejos: "#DDD0F4", cerca: "#C3B0EA", casas: "#A48BDC", techos: "#F4A56A", cupula: "#6F8FE0", roca: "#6B4BB8" };
  return (
    <svg viewBox="0 0 740 400" className={className} style={{ overflow: "visible" }} aria-hidden="true">
      <defs>
        <linearGradient id="haz-faro" x1="1" x2="0" y1="0" y2="0">
          <stop offset="0" stopColor="#FFB163" stopOpacity=".75" />
          <stop offset="1" stopColor="#FFB163" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Los Andes */}
      <path d="M150 380c50-30 78-96 128-122 34 14 52 40 84 38 34-46 66-104 106-124 46 24 62 78 100 92 34-20 60-60 92-70 34 16 56 50 80 62v144Z" fill={c.lejos} />
      <path d="M230 384c40-34 74-70 118-72 40 10 60 34 104 24 40-30 84-66 130-58 56 12 96 46 158 52v54Z" fill={c.cerca} />
      {/* Cuenca */}
      <g fill={c.casas}>
        <path d="M392 384v-44h30v-14h36v18h26v40ZM640 384v-38h26v-16h34v22h40v32Z" />
        <path d="M506 384v-92h112v92Z" />
        <path d="M500 384v-108h24v108ZM600 384v-108h24v108Z" />
      </g>
      <g fill={c.techos}>
        <path d="m388 340 19-12 19 12ZM418 326l22-13 22 13ZM636 346l17-11 17 11ZM662 330l21-13 21 13ZM498 276l14-22 14 22ZM598 276l14-22 14 22Z" />
      </g>
      {/* Las tres cúpulas celestes de la catedral */}
      <g fill={c.cupula}>
        <path d="M528 292c0-22 9-32 17-32s17 10 17 32ZM564 292c0-22 9-32 17-32s17 10 17 32ZM544 274c0-27 11-38 19-38s19 11 19 38Z" />
        <path d="M561.500 238h3v-12h-3Z" />
      </g>
      <g fill="#FFD9A3">
        <path d="M517 312h7v12h-7ZM536 306h8v18h-8ZM558 306h8v18h-8ZM580 306h8v18h-8ZM601 312h7v12h-7ZM432 350h6v8h-6ZM446 350h6v8h-6ZM676 354h6v8h-6ZM690 354h6v8h-6Z" />
      </g>
      {/* La roca y el faro */}
      <path d="M84 392c10-24 34-22 48-40 22-12 58-14 84-2 14 18 40 16 54 42Z" fill={c.roca} />
      <Faro x={176} y={352} escala={1.14} />
    </svg>
  );
}
