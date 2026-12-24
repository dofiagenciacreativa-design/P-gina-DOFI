import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { BannersInicio } from "@/components/home/BannersInicio";
import { MetodoTravesia } from "@/components/metodo/MetodoTravesia";
import { Footer } from "@/components/Footer";
import { getPaginaInicio } from "@/lib/consultas";
import { PAGINAS, metadatosDePagina } from "@/config/seo";

export const metadata = metadatosDePagina(PAGINAS.inicio);

/**
 * Home, en este orden:
 *
 *   1. Hero              - el mar de DOFI y la borda con las tarjetas
 *   2. BannersInicio     - los 4 banners de servicios, bajando por un mismo mar
 *                          (se editan en el panel)
 *   3. MetodoTravesia    - como trabajamos: el Metodo DOFI y su tripulacion
 *                          (2026-12-24, idea del propietario)
 *   4. Footer
 *
 * El propietario prefiere esta estructura corta: no agregar aqui clientes,
 * resenas, cierre ni botones intermedios sin que los pida.
 */
export default async function Home() {
  const { hero, capacidades, seccionesContenido } = await getPaginaInicio();

  return (
    <>
      <Nav />
      <main>
        <Hero content={hero} capacidades={capacidades} />

        <BannersInicio banners={seccionesContenido} />

        <MetodoTravesia />
      </main>
      <Footer />
    </>
  );
}
