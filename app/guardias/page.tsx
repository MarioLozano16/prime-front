"use client";
import { useState } from "react";
import { Semana } from "@/componentes/Semana";
import { useYo } from "@/componentes/Sesion";
import { Boton, Campo, Datos, Dialogo, Entrada, Formulario, Lista, Pagina, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { diaLargo, hoy, lunes, masDias } from "@/lib/formato";
import { captura } from "@/lib/permisos";
import type { Asesor, Guardia } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Guardias() {
  const yo = useYo();
  const [desde, setDesde] = useState(() => lunes(hoy()));
  const de = useDatos<Guardia[]>(`/guardias?desde=${desde}&hasta=${masDias(desde, 6)}`), as = useDatos<Asesor[]>("/asesores");
  const [nueva, setNueva] = useState<string | null>(null), [quita, setQuita] = useState<Guardia | null>(null);
  const quien = (id: number) => as.datos?.find((a) => a.id === id)?.nombre ?? (yo.rol === "ASESOR" ? "Otro asesor" : "Asesor");
  return (
    <Pagina titulo="Guardias" accion={<Semana desde={desde} alCambiar={setDesde} />}>
      <Datos de={de}>{(gs) => (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => masDias(desde, i)).map((d) => {
            const xs = gs.filter((g) => g.fecha === d);
            return (
              <section key={d} className={`flex flex-col gap-2 rounded-[20px] border-2 bg-tarjeta p-4 ${d === hoy() ? "border-marca" : "border-transparent"}`}>
                <h2 className="text-lg first-letter:uppercase">{diaLargo(d)}</h2>
                {xs.map((g) => (
                  <div key={g.id} className="rounded-xl bg-alta px-3 py-2">
                    <b className="block break-words">{quien(g.asesorId)}</b>
                    <span className="flex flex-wrap items-center justify-between gap-x-2 text-suave">{g.inicio.slice(0, 5)} a {g.fin.slice(0, 5)}
                      {captura(yo) && <Boton tono="texto" className="!px-1" aria-label={`Quitar guardia de ${quien(g.asesorId)}`} onClick={() => setQuita(g)}>Quitar</Boton>}</span>
                  </div>
                ))}
                {!xs.length && <p className="text-suave">Sin guardia</p>}
                {captura(yo) && d >= hoy() && <Boton className="mt-auto" aria-label={`Agregar guardia el ${diaLargo(d)}`} onClick={() => setNueva(d)}>Agregar</Boton>}
              </section>
            );
          })}
        </div>
      )}</Datos>
      {nueva && (
        <Dialogo titulo={`Guardia del ${diaLargo(nueva)}`} alCerrar={() => setNueva(null)}>
          <Datos de={as}>{(xs) => (
            <Formulario boton="Agregar guardia" alListo={() => setNueva(null)} alEnviar={(f) => api("/guardias", "POST", { asesorId: Number(f.get("asesorId")), fecha: nueva, inicio: valor(f, "inicio"), fin: valor(f, "fin") })}>
              <Campo etiqueta="Asesor"><Lista name="asesorId" required vacia="Elige…" opciones={xs.filter((a) => a.estado !== "APAGADO").map((a) => [String(a.id), a.nombre])} /></Campo>
              <div className="grid grid-cols-2 gap-3">
                <Campo etiqueta="Empieza"><Entrada name="inicio" type="time" required defaultValue="09:00" /></Campo>
                <Campo etiqueta="Termina"><Entrada name="fin" type="time" required defaultValue="17:45" /></Campo>
              </div>
            </Formulario>
          )}</Datos>
        </Dialogo>
      )}
      {quita && (
        <Dialogo titulo="¿Quitar esta guardia?" alCerrar={() => setQuita(null)}>
          <Formulario boton="Sí, quitar" tono="peligro" alListo={() => setQuita(null)} alEnviar={() => api(`/guardias/${quita.id}`, "DELETE")}><p>{quien(quita.asesorId)}, {diaLargo(quita.fecha)}.</p></Formulario>
        </Dialogo>
      )}
    </Pagina>
  );
}
