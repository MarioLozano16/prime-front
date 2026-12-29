"use client";
import Link from "next/link";
import { cuando, dia, nombre, PROPIEDADES, rango } from "@/lib/formato";
import type { Relaciones as R } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { Datos } from "./ui";

const fecha = (t: string) => rango(dia(t), dia(t));      // con año: puede ser de hace mucho
/** Quién es quién: pueden ser personas distintas y ninguna se deduce de otra. */
export function Relaciones({ id, enSalvia }: { id: number; enSalvia: string | null }) {
  const de = useDatos<R>(`/leads/${id}/relaciones`), dato = (t: string, x: React.ReactNode) => <div className="flex flex-wrap justify-between gap-x-3 py-1 text-sm"><dt className="muted">{t}</dt><dd className="min-w-0 break-words text-right font-semibold">{x}</dd></div>;
  return <section className="panel p-4 sm:p-[22px]"><h2 className="mb-2">Quién es quién</h2><Datos de={de}>{(r) => <>
    <dl>
      {dato("Asesora del cliente", !r.es_cliente ? "No está como cliente en 21Online" : r.asesoras_cliente.length ? r.asesoras_cliente.join(" y ") : "Sin asignar en 21Online")}
      {dato("Asesora de este prospecto", !r.en21 ? "No se ve en 21Online" : r.asesora_prospecto ?? "Sin asignar en 21Online")}
      {dato("Captadora de la propiedad", r.propiedad_estado === null ? "Sin propiedad ligada" : r.captadora ?? "No se sabe")}
      {dato("Lleva la conversación", r.contesto ? `${r.contesto.quien} contestó desde Salvia, ${cuando(r.contesto.en)}` : "No se puede comprobar")}
    </dl>
    <p className="muted mt-1 text-sm">21Online no le avisa a Salvia quién contesta en su Bandeja.</p>
    {r.asesoras_cliente.length > 1 && <p className="nota aviso mt-3">Ese teléfono está en clientes de asesoras distintas. Conviene revisarlo en 21Online.</p>}
    {r.en21 && r.asesora_prospecto && enSalvia && r.asesora_prospecto !== enSalvia && <p className="nota aviso mt-3">En Salvia lo tiene {enSalvia} y en 21Online {r.asesora_prospecto}.</p>}
    {r.propiedad_estado !== null && r.propiedad_estado !== "ACTIVA" && <p className="nota aviso mt-3">La propiedad que le interesa ya no está disponible: {nombre(PROPIEDADES, r.propiedad_estado).toLowerCase()}.</p>}
    <dl className="mt-3">{r.en21 && dato("Medio en 21Online", r.medio ?? "Sin dato")}{r.entro && dato("Entró a 21Online", fecha(r.entro))}{r.movimiento && dato("Último cambio allá", fecha(r.movimiento))}{r.cliente_desde && dato("Es cliente desde", fecha(r.cliente_desde))}</dl>
    {r.otras.length > 0 && <><h3 className="mt-4">Otras oportunidades con este teléfono</h3><ul className="divide-y divide-line text-sm">{r.otras.map((o, i) => { const t = o.propiedad ? `Propiedad ${o.propiedad}` : "Sin propiedad"; return <li key={i} className="py-2">{o.ficha ? <Link href={`/clientes/${o.ficha}`} className="enlace">{t}</Link> : <b>{t}</b>}<span className="muted block break-words">{[o.etapa ?? "Sin etapa", o.asesora ?? "Sin asesora", o.medio, o.entro && fecha(o.entro)].filter(Boolean).join(" · ")}</span></li>; })}</ul></>}
  </>}</Datos></section>;
}
