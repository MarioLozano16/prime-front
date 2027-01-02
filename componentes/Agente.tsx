"use client";
import { cuando, herramienta, legible, TURNOS, usd } from "@/lib/formato";
import { manda } from "@/lib/permisos";
import type { Accion, AgenteLead } from "@/lib/tipos";
import { useYo } from "./Sesion";
import { Etiqueta, Tarjeta, Vacio } from "./ui";

export const Resumen = ({ texto }: { texto: string }) => <Tarjeta titulo="Resumen para el asesor"><p className="whitespace-pre-wrap break-words text-sm">{texto}</p><p className="muted mt-2 text-[13px]">Lo escribió la IA. Confírmelo con el cliente.</p></Tarjeta>;

export function Seguimientos({ a }: { a: AgenteLead }) {
  return (
    <Tarjeta titulo="Seguimientos">
      {a.seguimientos.length ? <ul>{a.seguimientos.map((s) => (
        <li key={s.id} className="flex items-start justify-between gap-3 border-t border-line py-2.5 text-sm first:border-0 first:pt-0">
          <span className="min-w-0"><span className="whitespace-pre-wrap break-words">{s.nota}</span><span className="muted block text-[13px]">{cuando(s.paraEl)} · {s.autor}</span></span>
          <Etiqueta tono={s.estado === "HECHO" ? "bien" : "normal"}>{s.estado === "HECHO" ? "Hecho" : "Pendiente"}</Etiqueta>
        </li>
      ))}</ul> : <Vacio>No hay seguimientos programados.</Vacio>}
    </Tarjeta>
  );
}

const enTexto = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));
function Paso({ x }: { x: Accion }) {
  const datos = Object.entries(x.argumentos ?? {}).filter(([, v]) => v !== null && v !== "");
  return (
    <li>
      <details>
        <summary className="flex min-h-10 items-center justify-between gap-3 text-sm">
          <span className={x.ok ? "" : "font-semibold text-red"}>{herramienta(x.herramienta)}{!x.ok && ": no se pudo"}</span><span className="flex-none font-semibold text-acento">Ver</span>
        </summary>
        <div className="mb-2 rounded-[10px] bg-soft px-4 py-3 text-[13px]">
          {datos.map(([k, v]) => <p key={k} className="break-words"><span className="text-muted">{legible(k)}:</span> {enTexto(v)}</p>)}
          {x.resultado && <p className="mt-1 max-h-60 overflow-y-auto whitespace-pre-wrap break-words"><span className="text-muted">Respuesta del sistema:</span> {x.resultado}</p>}
          {!datos.length && !x.resultado && <p className="text-muted">Sin más datos.</p>}
        </div>
      </details>
    </li>
  );
}
/** «reglas»: la IA está bloqueada a propósito (demostración), así que contestar con reglas fijas no es una falla. */
export function QueHizo({ a, abierto = false, reglas = false }: { a: AgenteLead; abierto?: boolean; reglas?: boolean }) {
  const yo = useYo(), turnos = [...a.turnos].sort((x, y) => y.id - x.id);
  return (
    <Tarjeta>
      <details open={abierto}>
        <summary className="flex min-h-10 items-center justify-between gap-3"><h2>Qué hizo la IA</h2><span className="muted text-sm">{turnos.length} {turnos.length === 1 ? "turno" : "turnos"}</span></summary>
        {turnos.length ? <ul className="mt-2">{turnos.map((t) => (
          <li key={t.id} className="border-t border-line py-3">
            <p className="flex flex-wrap items-center gap-2"><Etiqueta tono={t.estado === "HECHO" ? "bien" : t.estado === "RESPALDO" && !reglas ? "alerta" : "normal"}>{TURNOS[t.estado] ?? t.estado}</Etiqueta><span className="muted text-[13px]">{cuando(t.creadoEn)}{manda(yo) && t.costoUsd !== null && ` · ${usd(t.costoUsd)}`}{manda(yo) && t.modelo && ` · ${t.modelo}`}</span></p>
            {manda(yo) && t.motivoModelo && <p className="muted mt-1 break-words text-[13px]">Por qué ese modelo: {t.motivoModelo}</p>}
            {t.error && <p className={`mt-1 break-words text-sm ${reglas ? "muted" : "text-red"}`}>{t.error}</p>}
            {t.acciones.length > 0 && <ul className="mt-1">{t.acciones.map((x) => <Paso key={x.id} x={x} />)}</ul>}
            {!t.acciones.length && t.estado !== "PENDIENTE" && <p className="muted mt-1 text-sm">No usó herramientas.</p>}
          </li>
        ))}</ul> : <Vacio>La IA todavía no ha participado.</Vacio>}
      </details>
    </Tarjeta>
  );
}
