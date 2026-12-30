"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { dia, dinero, rango } from "@/lib/formato";
import type { Coincidencia, CoincidenciasCliente, CoincidenciasPropiedad } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { Frescura } from "./Frescura";
import { Boton, Datos, Etiqueta, Orden, Vacio } from "./ui";

const fecha = (t: string) => rango(dia(t), dia(t));
/** No lo dijo la persona: se dedujo de la propiedad por la que preguntó. */
const SUPUESTO = "Se dedujo de la propiedad por la que preguntó; falta confirmarlo";
const VIGENCIA: Record<string, string> = { RECIENTE: "Lo dijo hace poco", POR_CONFIRMAR: "Conviene confirmar si sigue buscando", ANTIGUA: "Hace más de 90 días: confirme si sigue buscando" };
const ESTADOS: Record<string, string> = { POR_REVISAR: "Por revisar", REVISADA: "Revisada", DESCARTADA: "Descartada" };

function Una({ c, cliente }: { c: Coincidencia; cliente: boolean }) {
  const guarda = (estado: string) => () => api(`/leads/${c.leadId}/coincidencias/${c.propiedadId}`, "POST", { estado }), quien = cliente ? c.cliente : c.titulo;
  return (
    <li className="border-b border-line py-3 last:border-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        {cliente ? <Link href={`/clientes/${c.leadId}`} className="enlace min-w-0 break-words font-semibold">{c.cliente}</Link> : <b className="min-w-0 break-words">{c.titulo}</b>}
        <Etiqueta tono={c.estado === "POR_REVISAR" ? "aviso" : "normal"}>{ESTADOS[c.estado]}</Etiqueta>
      </div>
      {cliente ? <p className="muted break-words text-sm">{c.busca && `Busca ${c.busca}. `}{c.asesora ? `Responsable: ${c.asesora}` : "Sin responsable"}</p>
        : <p className="muted break-words text-sm">{c.zona} · {dinero(c.precio)} {c.moneda}{c.operacion === "RENTA" && " al mes"} · ID {c.clave}</p>}
      <ul className="mt-1 text-sm">
        {c.razones.length > 0 && <li className="break-words"><b>Coincide:</b> {c.razones.join("; ")}</li>}
        {c.noCumple.length > 0 && <li className="break-words"><b>No cumple:</b> {c.noCumple.join("; ")}</li>}
        {c.faltan.length > 0 && <li className="break-words"><b>La ficha no lo indica:</b> {c.faltan.join(", ")}</li>}
        {cliente && c.preguntar.length > 0 && <li className="break-words"><b>Falta preguntarle:</b> {c.preguntar.join(", ")}</li>}
        {cliente && <li className="muted">{c.supuesto ? SUPUESTO : VIGENCIA[c.vigencia]} · {fecha(c.preferencia)}</li>}
        {c.cambio && <li>Ya se había revisado; cambió el precio o lo que busca.</li>}
        {c.quien && c.revisadaEn && <li className="muted">{ESTADOS[c.estado]} por {c.quien} · {fecha(c.revisadaEn)}</li>}
      </ul>
      <div className="mt-2 flex flex-wrap gap-2">
        {c.estado === "POR_REVISAR" ? <><Orden className="small" aria-label={`Ya revisé: ${quien}`} hace={guarda("REVISADA")} listo="Marcada como revisada">Ya la revisé</Orden><Orden className="small" aria-label={`Descartar: ${quien}`} hace={guarda("DESCARTADA")} listo="Descartada">Descartar</Orden></>
          : <Orden className="small" aria-label={`Volver a revisar: ${quien}`} hace={guarda("POR_REVISAR")} listo="Quedó por revisar">Volver a revisar</Orden>}
      </div>
    </li>
  );
}
function Listas({ cumplen, casi, cliente }: { cumplen: Coincidencia[]; casi: Coincidencia[]; cliente: boolean }) {
  const [n, setN] = useState(3), lista = (xs: Coincidencia[], nombre: string) => <ul aria-label={nombre}>{xs.map((c) => <Una key={`${c.leadId}-${c.propiedadId}`} c={c} cliente={cliente} />)}</ul>;
  return <>
    {lista(cumplen.slice(0, n), "Coincidencias")}
    {cumplen.length > n && <Boton className="small mt-2" onClick={() => setN(n + 10)}>Ver más</Boton>}
    {casi.length > 0 && <details className="mt-2"><summary className="min-h-11 py-2 font-semibold">Casi coinciden ({casi.length})</summary>{lista(casi, "Casi coinciden")}</details>}
  </>;
}
const NOTA = <p className="muted text-sm">Es una sugerencia: coincidir no quiere decir que esté interesado. Aquí no se envía ningún mensaje.</p>;

export function ClientesPara({ id }: { id: number }) {
  const de = useDatos<CoincidenciasPropiedad>(`/propiedades/${id}/coincidencias`);
  return <section className="mb-4 mt-4"><h3>Clientes a los que podría servirles</h3><Datos de={de}>{(d) => <>
    {d.total + d.antiguas > 0 ? <><p className="my-1"><b>Coincide con lo que {d.total === 1 ? "busca 1 cliente" : `buscan ${d.total} clientes`}</b>{d.porRevisar > 0 && ` · ${d.porRevisar} por revisar`}{d.antiguas > 0 && ` · ${d.antiguas} más con búsqueda antigua`}</p>{NOTA}</> : <Vacio>Ningún cliente con búsqueda conocida coincide por ahora.</Vacio>}
    <Listas cumplen={d.cumplen} casi={d.casi} cliente />
  </>}</Datos></section>;
}
export function PropiedadesPara({ id }: { id: number }) {
  const de = useDatos<CoincidenciasCliente>(`/leads/${id}/coincidencias`);
  return <section className="panel pr-house"><h2>Propiedades que coinciden</h2><Frescura de="Property" texto="Confirmen que sigan disponibles antes de ofrecerlas." /><Datos de={de}>{(d) => <>
    {d.busca && <p className="break-words text-sm">Busca {d.busca}.{d.vigencia && d.preferencia && <span className="muted"> {d.supuesto ? SUPUESTO : VIGENCIA[d.vigencia]} · {fecha(d.preferencia)}</span>}</p>}
    {d.preguntar.length > 0 && <p className="break-words text-sm"><b>Falta preguntarle:</b> {d.preguntar.join(", ")}</p>}
    {d.total > 0 ? <><p className="my-1"><b>{d.total === 1 ? "1 propiedad coincide" : `${d.total} propiedades coinciden`}</b>{d.porRevisar > 0 && ` · ${d.porRevisar} por revisar`}</p>{NOTA}</> : <Vacio>{d.busca ? "Ninguna propiedad disponible cumple todo lo que busca." : "Todavía no se sabe lo suficiente de lo que busca."}</Vacio>}
    <Listas cumplen={d.cumplen} casi={d.casi} cliente={false} />
  </>}</Datos></section>;
}
