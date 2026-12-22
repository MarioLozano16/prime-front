"use client";
import { useState } from "react";
import { api, ErrorApi } from "@/lib/api";
import { PROPIEDADES } from "@/lib/formato";
import type { AccionInventario, Asesor, Inventario, RenglonInventario } from "@/lib/tipos";
import { useAccion } from "@/lib/usar";
import { Icono } from "./Icono";
import { Aviso, Boton, Campo, Etiqueta, notificar, Pestanas, Vacio } from "./ui";

const ACCIONES: Record<AccionInventario, { uno: string; varios: string; tono: "bien" | "aviso" | "normal" | "alerta" }> = {
  NUEVA: { uno: "Nueva", varios: "Nuevas", tono: "bien" }, CAMBIA: { uno: "Cambia", varios: "Cambian", tono: "aviso" }, IGUAL: { uno: "Sin cambios", varios: "Sin cambios", tono: "normal" },
  OMITIDA: { uno: "Omitida", varios: "Omitidas", tono: "normal" }, ERROR: { uno: "Error", varios: "Con error", tono: "alerta" },
};
const MAXIMO = 5 * 1024 * 1024;
// En errores y omitidas el motivo es la causa; en las demás es algo por revisar.
const conAviso = (r: RenglonInventario) => !!r.motivo && r.accion !== "ERROR" && r.accion !== "OMITIDA";

/** Inventario de 21Online: primero la vista previa, que no escribe nada; después, con confirmación, se aplica. */
export function ImportarInventario({ asesores, alCerrar }: { asesores: Asesor[]; alCerrar: () => void }) {
  const [archivo, setArchivo] = useState<File | null>(null), [plan, setPlan] = useState<Inventario | null>(null), [malo, setMalo] = useState<string | null>(null);
  const [ver, setVer] = useState(""), [limite, setLimite] = useState(50), [confirma, setConfirma] = useState(false), [cambio, setCambio] = useState(false);
  const { hacer, ocupado, error } = useAccion();
  const filtra = (id: string) => { setVer(id); setLimite(50); };

  async function pedir(f: File) {
    const c = new FormData(); c.append("archivo", f);
    const p = await api<Inventario>("/propiedades/importacion", "POST", c);
    setPlan(p); filtra(p.cuenta.ERROR ? "ERROR" : p.avisos ? "AVISO" : "");
  }
  async function elegir(f?: File) {
    setPlan(null); setArchivo(null); setMalo(null); setConfirma(false); setCambio(false);
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".xlsx")) return setMalo("Elija el archivo de Excel (.xlsx) que descargó de 21Online.");
    if (f.size > MAXIMO) return setMalo("El archivo pasa de 5 MB.");
    // Se copia a memoria: lo que se confirma es lo mismo que se revisó, aunque el archivo cambie en el disco.
    await hacer(async () => { const copia = new File([await f.arrayBuffer()], f.name, { type: f.type }); setArchivo(copia); await pedir(copia); });
  }
  async function aplicar() {
    if (!archivo || !plan) return;
    const bien = await hacer(async () => {
      const c = new FormData(); c.append("archivo", archivo); c.append("huella", plan.huella);
      try { await api("/propiedades/importacion/aplicar", "POST", c); } catch (e) {
        if (!(e instanceof ErrorApi) || e.estado !== 409) throw e;
        setPlan(null); setConfirma(false); setCambio(true); await pedir(archivo);
        return;
      }
      notificar("Inventario importado"); alCerrar();
    });
    if (!bien) setConfirma(false);
  }

  const n = plan ? plan.cuenta.NUEVA + plan.cuenta.CAMBIA : 0, xs = plan?.filas.filter((r) => !ver || (ver === "AVISO" ? conAviso(r) : r.accion === ver)) ?? [], sinAlta = plan?.asesoresSinAlta ?? [];
  const legible = (campo: string, v: string) => {
    if (!v) return "vacío";
    if (campo === "Precio" && Number.isFinite(Number(v))) return `$${Number(v).toLocaleString("es-MX")}`;
    if (campo === "Estado" && v in PROPIEDADES) return PROPIEDADES[v as keyof typeof PROPIEDADES];
    if (campo === "Asesor") return asesores.find((a) => String(a.id) === v)?.nombre ?? `Asesor ${v}`;
    return campo === "Operación" ? (v === "RENTA" ? "Renta" : v === "VENTA" ? "Venta" : v) : v;
  };
  return (
    <div className="flex flex-col gap-4">
      <Campo etiqueta="Inventario de 21Online en Excel" ayuda="Archivo .xlsx de hasta 5 MB. Primero verá qué cambiaría; no se guarda nada hasta que lo confirme.">
        <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={ocupado} onChange={(e) => elegir(e.target.files?.[0])} className="entrada file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-1 file:font-semibold file:text-on-primary" />
      </Campo>
      {(malo ?? error) && <Aviso>{malo ?? error}</Aviso>}
      {error && archivo && !plan && <Boton disabled={ocupado} onClick={() => hacer(() => pedir(archivo))}>Reintentar</Boton>}
      {ocupado && !plan && <p role="status" className="text-muted">Revisando el archivo…</p>}
      {cambio && plan && <div role="alert" className="nota aviso"><Icono n="triangle-alert" /><span className="min-w-0 flex-1">El inventario cambió desde la vista previa y no se importó nada. Esta es la vista previa nueva: revísela y confirme otra vez.</span></div>}
      {plan && <>
        <p role="status"><b>{plan.total}</b> {plan.total === 1 ? "propiedad" : "propiedades"} en el archivo.{plan.avisos > 0 && <> <b>{plan.avisos}</b> con aviso.</>}</p>
        {sinAlta.length > 0 && <details className="nota aviso invAlta">
          <summary>{sinAlta.length === 1 ? "1 asesor del archivo no está dado de alta" : `${sinAlta.length} asesores del archivo no están dados de alta`}; sus propiedades entran sin captador</summary>
          <p>{sinAlta.join(", ")}</p>
        </details>}
        <Pestanas etiqueta="Qué propiedades ver" className="seg inv" activa={ver} alElegir={filtra} opciones={[{ id: "", texto: `Todas ${plan.total}` },
          ...(Object.keys(ACCIONES) as AccionInventario[]).map((a) => ({ id: a, texto: `${ACCIONES[a].varios} ${plan.cuenta[a]}` })), { id: "AVISO", texto: `Con aviso ${plan.avisos}` }]} />
        {xs.length ? <ul aria-label="Vista previa" className="invLista">{xs.slice(0, limite).map((r) => (
          <li key={r.fila}>
            <div className="invFila"><div className="min-w-0"><b>{r.titulo || r.clave || "Sin título"}</b><small>Fila {r.fila} · ID {r.id || "vacío"}{r.clave && ` · ${r.clave}`}</small></div><Etiqueta tono={ACCIONES[r.accion].tono}>{ACCIONES[r.accion].uno}</Etiqueta></div>
            {r.motivo && <p className={r.accion === "ERROR" ? "text-red" : conAviso(r) ? "text-bronze" : "text-muted"}>{r.motivo}</p>}
            {r.cambios.length > 0 && <dl>{r.cambios.map((c) => <div key={c.campo}><dt>{c.campo}</dt><dd><span className="text-muted">{legible(c.campo, c.antes)}</span> <span aria-hidden="true">→</span><span className="sr-only"> pasa a </span> <b>{legible(c.campo, c.despues)}</b></dd></div>)}</dl>}
          </li>
        ))}</ul> : <Vacio>Ninguna propiedad en este grupo.</Vacio>}
        {xs.length > limite && <Boton onClick={() => setLimite(limite + 100)}>Mostrar más ({xs.length - limite})</Boton>}
        <div className="invPie">
          {confirma ? <>
            <p className="font-semibold">El agente podrá ofrecer las activas y decir su precio.</p>
            <div className="flex flex-wrap gap-2"><Boton tono="principal" disabled={ocupado} onClick={aplicar}>{ocupado ? "Importando…" : `Sí, importar ${n}`}</Boton><Boton disabled={ocupado} onClick={() => setConfirma(false)}>Cancelar</Boton></div>
          </> : <Boton tono="principal" disabled={!n || ocupado} onClick={() => setConfirma(true)}>Importar {n} {n === 1 ? "propiedad" : "propiedades"}</Boton>}
        </div>
      </>}
    </div>
  );
}
