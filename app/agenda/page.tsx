"use client";
import { useState } from "react";
import { Semana } from "@/componentes/Semana";
import { Datos, Pagina, Tarjeta, Vacio } from "@/componentes/ui";
import { Visita } from "@/componentes/Visita";
import { dia, diaLargo, hoy, lunes, masDias } from "@/lib/formato";
import type { CitaVista } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Agenda() {
  const [desde, setDesde] = useState(() => lunes(hoy()));
  const de = useDatos<CitaVista[]>(`/citas?desde=${desde}&hasta=${masDias(desde, 6)}`);
  return (
    <Pagina titulo="Agenda" nota="Las visitas se proponen desde la ficha del cliente." accion={<Semana desde={desde} alCambiar={setDesde} />}>
      <Datos de={de}>{(xs) => {
        const dias = [...new Set(xs.map((x) => dia(x.cita.inicio)))];
        return dias.length ? <div className="grid items-start gap-4 xl:grid-cols-2">{dias.map((d) => (
          <Tarjeta key={d} titulo={(d === hoy() ? "Hoy, " : "") + diaLargo(d)}>
            {xs.filter((x) => dia(x.cita.inicio) === d).map((x) => <Visita key={x.cita.id} {...x} />)}
          </Tarjeta>
        ))}</div> : <Vacio>No hay visitas esta semana.</Vacio>;
      }}</Datos>
    </Pagina>
  );
}
