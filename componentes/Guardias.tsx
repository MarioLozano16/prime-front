"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { diaCorto, diaLargo, hoy, lunes, masDias, titular } from "@/lib/formato";
import { captura, configura, manda } from "@/lib/permisos";
import type { Asesor, Guardia } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { Disponibilidad } from "./Disponibilidad";
import { MesGuardias } from "./MesGuardias";
import { ImportarDirectorio } from "./Directorio";
import { Icono } from "./Icono";
import { useYo } from "./Sesion";
import { Boton, Campo, Datos, Dialogo, Entrada, Formulario, Lista, Pestanas, valor } from "./ui";

export function Guardias({ asesores }: { asesores: Asesor[] }) {
  const yo = useYo(), [desde, setDesde] = useState(() => lunes(hoy()));
  const de = useDatos<Guardia[]>(`/guardias?desde=${desde}&hasta=${masDias(desde, 6)}`);
  const [vista, setVista] = useState("semana"), [importa, setImporta] = useState(false), [nueva, setNueva] = useState<string | null>(null), [quita, setQuita] = useState<Guardia | null>(null);
  const quien = (id: number) => asesores.find((a) => a.id === id)?.nombre ?? (yo.rol === "ASESOR" ? "Otro asesor" : "Asesor");
  return <>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2>Guardias</h2>
      {configura(yo) && <Boton className="small" onClick={() => setImporta(true)}><Icono n="file-text" t={16} />Importar guardias</Boton>}
    </div>
    {manda(yo) && <Pestanas etiqueta="Vista de guardias" activa={vista} alElegir={setVista} opciones={[{ id: "semana", texto: "Semana" }, { id: "mes", texto: "Mes y cobertura" }, ...(captura(yo) ? [{ id: "dia", texto: "Descansos y disponibilidad" }] : [])]} />}
    {vista === "dia" ? <Disponibilidad /> : vista === "mes" ? <MesGuardias alVer={(d) => { setDesde(lunes(d)); setVista("semana"); }} /> : <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Boton className="small" aria-label="Semana anterior" onClick={() => setDesde(masDias(desde, -7))}><Icono n="chevron-left" t={17} /></Boton>
        <b role="status" className="min-w-32 text-center text-sm">{diaCorto(desde)} al {diaCorto(masDias(desde, 6))}</b>
        <Boton className="small" aria-label="Semana siguiente" onClick={() => setDesde(masDias(desde, 7))}><Icono n="chevron-right" t={17} /></Boton>
        {desde !== lunes(hoy()) && <Boton className="small" onClick={() => setDesde(lunes(hoy()))}>Esta semana</Boton>}
      </div>
    <Datos de={de}>{(gs) => (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        {Array.from({ length: 7 }, (_, i) => masDias(desde, i)).map((d) => {
          const xs = gs.filter((g) => g.fecha === d);
          return (
            <section key={d} className={`panel flex flex-col gap-2 p-4 ${d === hoy() ? "!border-acento" : ""}`}>
              <h3>{titular(d)}</h3>
              {xs.map((g) => (
                <div key={g.id} className="rounded-[10px] bg-soft px-3 py-2 text-sm">
                  <b className="block break-words">{quien(g.asesorId)}</b>
                  <span className="muted flex flex-wrap items-center justify-between gap-x-2">{g.inicio.slice(0, 5)} a {g.fin.slice(0, 5)}
                    {captura(yo) && <Boton tono="texto" aria-label={`Quitar guardia de ${quien(g.asesorId)}`} onClick={() => setQuita(g)}>Quitar</Boton>}</span>
                </div>
              ))}
              {!xs.length && <p className="muted text-sm">Sin guardia</p>}
              {captura(yo) && d >= hoy() && <Boton className="small mt-auto" aria-label={`Agregar guardia el ${diaLargo(d)}`} onClick={() => setNueva(d)}>Agregar</Boton>}
            </section>
          );
        })}
      </div>
    )}</Datos></>}
    {importa && <Dialogo titulo="Importar guardias" alCerrar={() => setImporta(false)}><ImportarDirectorio alCerrar={() => setImporta(false)} /></Dialogo>}
    {nueva && (
      <Dialogo titulo={`Guardia del ${diaLargo(nueva)}`} alCerrar={() => setNueva(null)}>
        <Formulario boton="Agregar guardia" listo="Guardia agregada" alListo={() => setNueva(null)} alEnviar={(f) => api("/guardias", "POST", { asesorId: Number(f.get("asesorId")), fecha: nueva, inicio: valor(f, "inicio"), fin: valor(f, "fin") })}>
          <Campo etiqueta="Asesor"><Lista name="asesorId" required vacia="Elija…" opciones={asesores.filter((a) => a.estado !== "APAGADO").map((a) => [String(a.id), a.nombre])} /></Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Empieza"><Entrada name="inicio" type="time" required defaultValue="09:00" /></Campo>
            <Campo etiqueta="Termina"><Entrada name="fin" type="time" required defaultValue={lunes(nueva) === masDias(nueva, -6) ? "20:00" : "17:45"} /></Campo>
          </div>
        </Formulario>
      </Dialogo>
    )}
    {quita && (
      <Dialogo titulo="¿Quitar esta guardia?" alCerrar={() => setQuita(null)}>
        <Formulario boton="Sí, quitar" tono="peligro" listo="Guardia quitada" alListo={() => setQuita(null)} alEnviar={() => api(`/guardias/${quita.id}`, "DELETE")}><p>{quien(quita.asesorId)}, {diaLargo(quita.fecha)}.</p></Formulario>
      </Dialogo>
    )}
  </>;
}
