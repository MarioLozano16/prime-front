"use client";
import { useState } from "react";
import { Campo, Datos, Lista, Tarjeta, Vacio } from "@/componentes/ui";
import { cuando, diaCorto, usd } from "@/lib/formato";
import { type Costos as C, type Estadisticas as E, type MensajeInterno, MOTIVOS } from "@/lib/interno";
import type { Auditoria as A } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { Cifra } from "./Resumen";
import { Mensajes, Tecnico } from "./Simulador";

export function Conversaciones() {
  const de = useDatos<{ id: number; nombre: string; mensajes: number; ultimo: string }[]>("/asistente/conversaciones"), [id, setId] = useState<number | null>(null);
  return <Tarjeta titulo="Conversaciones autorizadas"><p className="mb-3 text-muted">Son conversaciones del equipo con el asistente, no de clientes. Abrir una queda anotado en la auditoría.</p>
    <Datos de={de}>{(xs) => !xs.length ? <Vacio>Todavía nadie ha escrito.</Vacio> : <><Campo etiqueta="Persona"><Lista vacia="Elija…" value={id ?? ""} onChange={(e) => setId(Number(e.target.value) || null)} opciones={xs.map((x) => [String(x.id), `${x.nombre} · ${x.mensajes} mensajes · ${cuando(x.ultimo)}`])} /></Campo>{id && <Una key={id} id={id} />}</>}</Datos></Tarjeta>;
}
function Una({ id }: { id: number }) {
  const de = useDatos<MensajeInterno[]>(`/asistente/conversaciones/${id}`);
  return <Datos de={de}>{(xs) => <><Mensajes xs={xs} vacio="Sin mensajes guardados." /><details className="mt-3"><summary className="cursor-pointer">Ver por dentro</summary><div className="mt-3 flex flex-col gap-4">{xs.filter((m) => m.autor === "ASISTENTE").slice(-20).map((m) => <div key={m.id}><p className="text-sm text-muted">{cuando(m.en)}</p><Tecnico m={m} /></div>)}</div></details></>}</Datos>;
}
function Tabla({ cabeza, filas, vacio }: { cabeza: string[]; filas: (string | number)[][]; vacio: string }) {
  if (!filas.length) return <Vacio>{vacio}</Vacio>;
  return <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={cabeza[0]}><table className="w-full text-left text-sm"><thead><tr>{cabeza.map((c, i) => <th key={c} className={`py-2 pr-3 ${i ? "text-right" : ""}`}>{c}</th>)}</tr></thead><tbody>{filas.map((f, i) => <tr key={i} className="border-t border-line">{f.map((x, j) => <td key={j} className={`py-2 pr-3 ${j ? "text-right tabular-nums" : "break-words"}`}>{x}</td>)}</tr>)}</tbody></table></div>;
}
export function Estadisticas() {
  const [dias, setDias] = useState("30"), de = useDatos<E>(`/asistente/estadisticas?dias=${dias}`);
  return <div className="flex flex-col gap-4"><div className="max-w-xs"><Campo etiqueta="Periodo"><Lista value={dias} onChange={(e) => setDias(e.target.value)} opciones={[["7", "Últimos 7 días"], ["30", "Últimos 30 días"], ["90", "Últimos 90 días"]]} /></Campo></div>
    <Datos de={de}>{(e) => <><div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Cifra t="Mensajes" n={e.mensajes} nota={`${e.personas} personas`} /><Cifra t="Con reglas, sin costo" n={e.porReglas} /><Cifra t="Con IA" n={e.porIa} nota={`${e.sinIa} sin IA disponible`} /><Cifra t="Tiempo promedio" n={e.msPromedio === null ? "Sin dato" : `${(e.msPromedio / 1000).toFixed(1)} s`} /></div>
      <div className="grid items-start gap-4 lg:grid-cols-3"><Tarjeta titulo="Por día"><Tabla cabeza={["Día", "Mensajes"]} filas={e.porDia.map((d) => [diaCorto(d.dia), d.total])} vacio="Sin mensajes." /></Tarjeta><Tarjeta titulo="Herramientas"><Tabla cabeza={["Herramienta", "Usos", "Sin dar"]} filas={e.herramientas.map((h) => [h.nombre.replaceAll("_", " "), h.total, h.fallas])} vacio="Sin usos." /></Tarjeta><Tarjeta titulo="No atendidos"><Tabla cabeza={["Motivo", "Mensajes"]} filas={e.bloqueos.map((b) => [MOTIVOS[b.motivo] ?? b.motivo, b.total])} vacio="Ninguno." /></Tarjeta></div></>}</Datos></div>;
}
export function Costos() {
  const de = useDatos<C>("/asistente/costos"), n = (x: number) => x.toLocaleString("es-MX");
  return <Datos de={de}>{(c) => <div className="flex flex-col gap-4"><div className="grid grid-cols-2 gap-3"><Cifra t="Hoy" n={usd(c.gastoHoy)} nota={`de ${usd(c.topeDia)}`} /><Cifra t="Este mes" n={usd(c.gastoMes)} nota={`de ${usd(c.topeMes)}; cuenta dentro del tope general de IA`} /></div>
    <div className="grid items-start gap-4 lg:grid-cols-2"><Tarjeta titulo="Por persona"><Tabla cabeza={["Persona", "Mensajes", "Tokens", "Costo"]} filas={c.porPersona.map((p) => [p.nombre, p.mensajes, n(p.entrada + p.salida), usd(p.costo)])} vacio="Sin consumo este mes." /></Tarjeta><Tarjeta titulo="Por modelo"><Tabla cabeza={["Modelo", "Llamadas", "Tokens", "Costo"]} filas={c.porModelo.map((p) => [p.modelo, p.llamadas, n(p.entrada + p.salida), usd(p.costo)])} vacio="Sin consumo este mes." /></Tarjeta></div></div>}</Datos>;
}
export function Auditoria() {
  const de = useDatos<A[]>("/asistente/auditoria");
  return <Tarjeta titulo="Auditoría"><Datos de={de}>{(xs) => xs.length ? <ul>{xs.map((x) => <li key={x.id} className="grid gap-x-4 border-t border-line py-2.5 sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,2fr)]"><span className="text-muted">{cuando(x.en)}</span><b className="break-words">{x.quien}</b><span className="break-words">{x.accion.replace("ASISTENTE_", "").replaceAll("_", " ").toLowerCase()} · {x.objeto}{x.detalle && ` · ${x.detalle}`}</span></li>)}</ul> : <Vacio>Sin movimientos.</Vacio>}</Datos></Tarjeta>;
}
