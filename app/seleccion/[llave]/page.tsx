import type { Metadata } from "next";
import { Seleccion } from "@/componentes/Seleccion";

export const metadata: Metadata = { title: "Su selección · CENTURY 21 JL Prime", description: "Propiedades elegidas para usted" };

export default async function Pagina({ params }: PageProps<"/seleccion/[llave]">) {
  const { llave } = await params;
  return <Seleccion llave={llave} />;
}
