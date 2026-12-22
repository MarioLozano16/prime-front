"use client";
import { TEMPERATURAS } from "@/lib/formato";
import type { Fila } from "@/lib/tipos";
import { useYo } from "./Sesion";
import { Etiqueta } from "./ui";

/** Lo que distingue a un cliente en cualquier lista: si es ficticio, qué tan interesado está y si el caso se detuvo. */
export function Marcas({ l }: { l: Pick<Fila, "prueba" | "temperatura" | "detenido"> }) {
  const yo = useYo(); // en la demostración todo es ficticio y ya lo dice el aviso fijo
  return <>
    {l.prueba && !yo.demo && <Etiqueta tono="prueba">Prueba</Etiqueta>}
    {l.temperatura && <Etiqueta tono={l.temperatura === "CALIENTE" ? "alerta" : l.temperatura === "TIBIO" ? "aviso" : "normal"}>{TEMPERATURAS[l.temperatura]}</Etiqueta>}
    {l.detenido && <Etiqueta tono="alerta">Detenido</Etiqueta>}
  </>;
}
export const hayMarcas = (l: Fila, demo: boolean) => (l.prueba && !demo) || !!l.temperatura || l.detenido;
