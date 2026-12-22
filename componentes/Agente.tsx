"use client";
import { cuando, herramienta, legible, TURNOS, usd } from "@/lib/formato";
import { manda } from "@/lib/permisos";
import type { Accion, AgenteLead } from "@/lib/tipos";
import { useYo } from "./Sesion";
import { Etiqueta, Tarjeta, Vacio } from "./ui";

export const Resumen = ({ texto }: { texto: string }) => <Tarjeta titulo="Resumen para el asesor"><p className="whitespace-pre-wrap break-words">{texto}</p><p className="mt-2 text-[15px] text-suave">Lo escribió la IA. Confírmalo con el cliente.</p></Tarjeta>;

export function Seguimientos({ a }: { a: AgenteLead }) {
  return (
    <Tarjeta titulo="Seguimientos">
      {a.seguimientos.length ? <ul>{a.seguimientos.map((s) => (
        <li key={s.id} className="flex items-start justify-between gap-3 border-t border-linea py-2.5 first:border-0 first:pt-0">
          <span className="min-w-0"><span className="whitespace-pre-wrap break-words">{s.nota}</span><span className="block text-sm text-suave">{cuando(s.paraEl)} · {s.autor}</span></span>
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
        <summary className="flex min-h-11 items-center justify-between gap-3">
          <span className={x.ok ? "" : "font-bold text-alerta-texto"}>{herramienta(x.herramienta)}{!x.ok && ": no se pudo"}</span><span className="flex-none text-sm text-oro">Ver</span>
        </summary>
        <div className="mb-2 rounded-xl bg-alta px-4 py-3 text-[15px]">
          {datos.map(([k, v]) => <p key={k} className="break-words"><span className="text-suave">{legible(k)}:</span> {enTexto(v)}</p>)}
          {x.resultado && <p className="mt-1 max-h-60 overflow-y-auto whitespace-pre-wrap break-words"><span className="text-suave">Respuesta del sistema:</span> {x.resultado}</p>}
          {!datos.length && !x.resultado && <p className="text-suave">Sin más datos.</p>}
        </div>
      </details>
    </li>
  );
}
export function QueHizo({ a, abierto = false }: { a: AgenteLead; abierto?: boolean }) {
  const yo = useYo(), turnos = [...a.turnos].sort((x, y) => y.id - x.id);
  return (
    <Tarjeta>
      <details open={abierto}>
        <summary className="flex min-h-11 items-center justify-between gap-3"><h2>Qué hizo la IA</h2><span className="text-suave">{turnos.length} {turnos.length === 1 ? "turno" : "turnos"}</span></summary>
        {turnos.length ? <ul className="mt-2">{turnos.map((t) => (
          <li key={t.id} className="border-t border-linea py-3">
            <p className="flex flex-wrap items-center gap-2"><Etiqueta tono={t.estado === "HECHO" ? "bien" : t.estado === "RESPALDO" ? "alerta" : "normal"}>{TURNOS[t.estado] ?? t.estado}</Etiqueta><span className="text-sm text-suave">{cuando(t.creadoEn)}{manda(yo) && t.costoUsd !== null && ` · ${usd(t.costoUsd)}`}{manda(yo) && t.modelo && ` · ${t.modelo}`}</span></p>
            {t.error && <p className="mt-1 break-words text-[15px] text-alerta-texto">{t.error}</p>}
            {t.acciones.length > 0 && <ul className="mt-1">{t.acciones.map((x) => <Paso key={x.id} x={x} />)}</ul>}
            {!t.acciones.length && t.estado !== "PENDIENTE" && <p className="mt-1 text-[15px] text-suave">No usó herramientas.</p>}
          </li>
        ))}</ul> : <Vacio>La IA todavía no ha participado.</Vacio>}
      </details>
    </Tarjeta>
  );
}
