import { diaCorto, hoy, lunes, masDias } from "@/lib/formato";
import { Boton } from "./ui";

export function Semana({ desde, alCambiar }: { desde: string; alCambiar: (d: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Boton className="w-11" aria-label="Semana anterior" onClick={() => alCambiar(masDias(desde, -7))}>‹</Boton>
      <b role="status" className="min-w-36 text-center">{diaCorto(desde)} al {diaCorto(masDias(desde, 6))}</b>
      <Boton className="w-11" aria-label="Semana siguiente" onClick={() => alCambiar(masDias(desde, 7))}>›</Boton>
      {desde !== lunes(hoy()) && <Boton tono="texto" onClick={() => alCambiar(lunes(hoy()))}>Esta semana</Boton>}
    </div>
  );
}
