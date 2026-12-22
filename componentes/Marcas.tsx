import { TEMPERATURAS } from "@/lib/formato";
import type { Fila } from "@/lib/tipos";
import { Etiqueta } from "./ui";

/** Lo que distingue a un cliente en cualquier lista: si es ficticio y qué tan interesado está. */
export function Marcas({ l }: { l: Pick<Fila, "prueba" | "temperatura"> }) {
  return <>
    {l.prueba && <Etiqueta tono="prueba">Prueba</Etiqueta>}
    {l.temperatura && <Etiqueta tono={l.temperatura === "CALIENTE" ? "alerta" : "normal"}>{TEMPERATURAS[l.temperatura]}</Etiqueta>}
  </>;
}
