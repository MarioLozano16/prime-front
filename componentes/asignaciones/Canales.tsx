"use client";
import { Datos, Etiqueta, Tarjeta, Vacio } from "@/componentes/ui";
import { cuando, hace } from "@/lib/formato";
import { useDatos } from "@/lib/usar";

type Llego = Record<"total" | "con_propiedad" | "decididos" | "comprobados" | "con_quien_toca" | "sin_asesor" | "conversacion" | "atendidos" | "vencidos" | "fichas", number> & { canal: string };
type Canal = {
  falta: string | null; cuentas: { plataforma: string; nombre: string | null; leida_en: string | null; error: string | null; conversaciones: number; unidas: number; por_leer: number }[]; formularios: number; llegaron: Llego[];
  fichas: { id: number; en: string; cambio: boolean; asesor: string; estado: string; error: string | null; aceptado_en: string | null; no_puede_en: string | null }[];
};
const RED: Record<string, string> = { instagram: "Instagram", facebook: "Messenger", meta: "Formularios de Meta" }, ENVIO: Record<string, string> = { SIN_ENVIAR: "Sin enviar", PENDIENTE: "Por salir", ENVIANDO: "Saliendo", ENVIADA: "Enviada", ENTREGADA: "Entregada", LEIDA: "Leída", FALLIDA: "Falló", CANCELADA: "Cancelada" };
const COLUMNAS: [keyof Llego, string][] = [["total", "Llegaron"], ["con_propiedad", "Con propiedad"], ["decididos", "Se sabe a quién le toca"], ["con_quien_toca", "Con quien le toca"], ["sin_asesor", "Sin asesor"], ["conversacion", "Conversación a la vista"], ["atendidos", "Contestó una persona"], ["vencidos", "Plazo vencido"], ["fichas", "Ficha enviada"]];

/** Todos los canales con las mismas reglas. Instagram y Messenger solo se leen: los contestan los asesores. */
export function Canales() {
  const de = useDatos<Canal>("/asignaciones/canales");
  return <Datos de={de}>{(c) => <div className="flex flex-col gap-4">
    <Tarjeta titulo="Canales que se leen"><p className="mb-3 text-sm text-muted">Salvia no contesta en Instagram ni en Messenger. Solo mira de quién es cada conversación y si ya le contestó una persona.</p>{c.falta && <p role="alert" className="mb-2">{c.falta}</p>}
      {!c.cuentas.length ? <Vacio>Todavía no se ha leído ninguno.</Vacio> : <ul className="divide-y divide-line">{c.cuentas.map((x) => <li key={x.plataforma + x.nombre} className="flex flex-wrap items-center justify-between gap-3 py-2.5"><span className="min-w-0"><b>{RED[x.plataforma] ?? x.plataforma}</b>{x.nombre && x.plataforma !== "meta" && ` · ${x.nombre}`}<span className="block break-words text-sm text-muted">{x.error ?? (x.plataforma === "meta" ? `${c.formularios} respuestas en 30 días` : `${x.conversaciones} conversaciones, ${x.unidas} unidas a su prospecto${x.por_leer ? `, ${x.por_leer} por revisar` : ""}`)}{x.leida_en && ` · ${hace(x.leida_en)}`}</span></span><Etiqueta tono={x.error ? "alerta" : x.leida_en ? "bien" : "aviso"}>{x.error ? "Con falla" : x.leida_en ? "Al día" : "Sin leer"}</Etiqueta></li>)}</ul>}</Tarjeta>
    <Tarjeta titulo="Qué pasó con lo que llegó · 30 días">{!c.llegaron.length ? <Vacio>Todavía nada.</Vacio> : <div className="overflow-x-auto" role="region" aria-label="Por canal" tabIndex={0}><table className="w-full text-sm"><thead><tr><th scope="col" className="py-2 pr-3 text-left font-semibold">Canal</th>{COLUMNAS.map(([k, t]) => <th key={k} scope="col" className="py-2 pr-3 text-right font-semibold">{t}</th>)}</tr></thead><tbody>{c.llegaron.map((x) => <tr key={x.canal} className="border-t border-line"><th scope="row" className="py-2 pr-3 text-left font-normal">{x.canal}</th>{COLUMNAS.map(([k]) => <td key={k} className="py-2 pr-3 text-right tabular-nums">{x[k]}</td>)}</tr>)}</tbody></table></div>}</Tarjeta>
    <Tarjeta titulo="Últimas fichas a asesores">{!c.fichas.length ? <Vacio>Todavía ninguna. Las de WhatsApp institucional están en Asistente.</Vacio> : <ul className="flex flex-col gap-2 text-sm">{c.fichas.map((x) => <li key={x.id}><span className="text-muted">{cuando(x.en)} · {x.asesor}{x.cambio && " · cambió de asesor"}</span><span className="block break-words">{ENVIO[x.estado] ?? x.estado}{x.no_puede_en ? " · Avisó que no puede" : x.aceptado_en ? " · La aceptó" : ""}{x.error && `: ${x.error}`}</span></li>)}</ul>}</Tarjeta>
  </div>}</Datos>;
}
