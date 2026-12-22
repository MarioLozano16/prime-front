import type { Metadata, Viewport } from "next";
import { Marco } from "@/componentes/Marco";
import { Sesion } from "@/componentes/Sesion";
import "./globals.css";

export const metadata: Metadata = {
  title: "CRM · CENTURY 21 JL Prime",
  description: "Clientes, conversaciones y reparto de CENTURY 21 JL Prime",
  icons: { icon: "/icono.png", apple: "/icono.png" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#000000", viewportFit: "cover" };

// Pone el tema guardado antes de pintar, para que no parpadee.
const TEMA = `try{if(localStorage.getItem("jl-tema")==="claro")document.documentElement.dataset.tema="claro"}catch(e){}`;

export default function Raiz({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: TEMA }} /></head>
      <body><Sesion><Marco>{children}</Marco></Sesion></body>
    </html>
  );
}
