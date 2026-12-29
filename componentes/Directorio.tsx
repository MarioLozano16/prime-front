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
    notificar({ GUARDIAS: "Guardias importadas", DIRECTORIO: "Directorio importado", CARTERA: "Clientes de 21Online importados", PROSPECTOS: "Prospectos importados" }[plan.que]); alCerrar();
  });
  const n = plan ? (plan.cuenta.NUEVA ?? 0) + (plan.cuenta.CAMBIA ?? 0) : 0;
  return (
    <div className="flex flex-col gap-4">
      <Campo etiqueta="Directorio, guardias o prospectos" ayuda="Excel con nombre, teléfono, correo, puesto y recibe. Para guardias, Excel o CSV con fecha, asesor, inicio y fin; el nombre debe ser igual al que está en Equipo. También los .json del sistema anterior y el CSV del Pipeline de 21Online. No se guarda nada hasta confirmar.">
        <input type="file" accept=".xlsx,.json,.csv" disabled={ocupado} onChange={(e) => elegir(e.target.files?.[0])} className="entrada file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-white" />
      </Campo>
      {error && <Aviso>{error}</Aviso>}
      {ocupado && !plan && <p role="status" className="text-muted">Revisando el archivo…</p>}
      {plan && <>
        <p role="status">{Object.entries(plan.cuenta).filter(([, v]) => v > 0).map(([k, v]) => `${ACCIONES[k]?.[0] ?? k}: ${v}`).join(" · ")}</p>
        {plan.que === "DIRECTORIO" && <p className="nota">Las personas nuevas entran apagadas: no reciben clientes hasta que usted las active una por una.</p>}
        {plan.que === "PROSPECTOS" && <p className="nota">Se une por teléfono o correo y cada cliente conserva su etapa y su asesor. No se avisa a nadie ni se manda ningún mensaje.</p>}
        {plan.filas.length > 200 && <p className="muted">Se muestran 200 de {plan.filas.length}; los errores van primero.</p>}
        <ul aria-label="Vista previa" className="invLista">{plan.filas.toSorted((a, b) => Number(b.accion === "ERROR") - Number(a.accion === "ERROR")).slice(0, 200).map((r, i) => (
          <li key={i}><div className="invFila"><b className="min-w-0 break-words">{r.nombre || "Sin nombre"}</b><Etiqueta tono={ACCIONES[r.accion]?.[1] ?? "normal"}>{ACCIONES[r.accion]?.[0] ?? r.accion}</Etiqueta></div>
            {r.motivo && <p className={r.accion === "ERROR" ? "text-red" : "text-muted"}>{r.motivo}</p>}</li>
        ))}</ul>
        <div className="invPie"><Boton tono="principal" disabled={!n || ocupado} onClick={aplicar}>{ocupado ? "Importando…" : `Importar ${n}`}</Boton></div>
      </>}
    </div>
  );
}
