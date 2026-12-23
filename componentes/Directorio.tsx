"use client";
import { useState } from "react";
import { api, ErrorApi } from "@/lib/api";
import type { PlanDirectorio } from "@/lib/tipos";
import { useAccion } from "@/lib/usar";
import { Aviso, Boton, Campo, Etiqueta, notificar } from "./ui";

const ACCIONES: Record<string, [string, "bien" | "aviso" | "normal" | "alerta"]> = { NUEVA: ["Nueva", "bien"], CAMBIA: ["Cambia", "aviso"], IGUAL: ["Sin cambios", "normal"], OMITIDA: ["Omitida", "normal"], ERROR: ["Error", "alerta"] };

/** Directorio o guardias desde un archivo: primero la vista previa, después se confirma. */
export function ImportarDirectorio({ alCerrar }: { alCerrar: () => void }) {
  const [archivo, setArchivo] = useState<File | null>(null), [plan, setPlan] = useState<PlanDirectorio | null>(null);
  const { hacer, ocupado, error } = useAccion();
  const manda = (f: File, ruta = "", huella?: string) => { const c = new FormData(); c.append("archivo", f); if (huella) c.append("huella", huella); return api<PlanDirectorio>(`/directorio/importacion${ruta}`, "POST", c); };
  async function elegir(f?: File) {
    setPlan(null); setArchivo(null);
    if (f) await hacer(async () => { const copia = new File([await f.arrayBuffer()], f.name, { type: f.type }); setPlan(await manda(copia)); setArchivo(copia); });
  }
  const aplicar = () => hacer(async () => {
    if (!archivo || !plan) return;
    try { await manda(archivo, "/aplicar", plan.huella); } catch (e) { if (e instanceof ErrorApi && e.estado === 409) setPlan(await manda(archivo)); throw e; }
    notificar(plan.que === "GUARDIAS" ? "Guardias importadas" : "Directorio importado"); alCerrar();
  });
  const n = plan ? (plan.cuenta.NUEVA ?? 0) + (plan.cuenta.CAMBIA ?? 0) : 0;
  return (
    <div className="flex flex-col gap-4">
      <Campo etiqueta="Archivo del directorio o de las guardias" ayuda="Excel con nombre, teléfono, correo, puesto y recibe; o con fecha, asesor, inicio y fin. También los .json del sistema anterior. No se guarda nada hasta confirmar.">
        <input type="file" accept=".xlsx,.json" disabled={ocupado} onChange={(e) => elegir(e.target.files?.[0])} className="entrada file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-white" />
      </Campo>
      {error && <Aviso>{error}</Aviso>}
      {ocupado && !plan && <p role="status" className="text-muted">Revisando el archivo…</p>}
      {plan && <>
        <p role="status">{Object.entries(plan.cuenta).filter(([, v]) => v > 0).map(([k, v]) => `${ACCIONES[k]?.[0] ?? k}: ${v}`).join(" · ")}</p>
        {plan.que === "DIRECTORIO" && <p className="nota">Las personas nuevas entran apagadas: no reciben clientes hasta que usted las active una por una.</p>}
        <ul aria-label="Vista previa" className="invLista">{plan.filas.map((r, i) => (
          <li key={i}><div className="invFila"><b className="min-w-0 break-words">{r.nombre || "Sin nombre"}</b><Etiqueta tono={ACCIONES[r.accion]?.[1] ?? "normal"}>{ACCIONES[r.accion]?.[0] ?? r.accion}</Etiqueta></div>
            {r.motivo && <p className={r.accion === "ERROR" ? "text-red" : "text-muted"}>{r.motivo}</p>}</li>
        ))}</ul>
        <div className="invPie"><Boton tono="principal" disabled={!n || ocupado} onClick={aplicar}>{ocupado ? "Importando…" : `Importar ${n}`}</Boton></div>
      </>}
    </div>
  );
}
