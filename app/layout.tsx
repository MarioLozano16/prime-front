import type { Metadata, Viewport } from "next";
import { Marco } from "@/componentes/Marco";
import { Sesion } from "@/componentes/Sesion";
import "./globals.css";

export const metadata: Metadata = {
  title: "JL Prime · CRM",
  description: "Clientes, conversaciones y reparto de CENTURY 21 JL Prime",
  icons: { icon: "/icono.png", apple: "/icono.png" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#151715", viewportFit: "cover", interactiveWidget: "resizes-content" };

// Claro por defecto; el tema guardado se pone antes de pintar, para que no parpadee.
const TEMA = `try{if(localStorage.getItem("jl-tema")==="oscuro")document.documentElement.dataset.theme="dark"}catch(e){}`;

export default function Raiz({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: TEMA }} /></head>
      <body><Sesion><Marco>{children}</Marco></Sesion></body>
    </html>
  );
}
