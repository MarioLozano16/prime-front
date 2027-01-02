"use client";
import Link from "next/link";
import { useYo } from "@/componentes/Sesion";
import { Aviso, Datos, Etiqueta, Orden, Pagina, Tarjeta, Vacio } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando, envio, legible, REPORTES } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import type { EnvioReporte, Reporte } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Reportes() {
  const yo = useYo(), de = useDatos<Reporte[]>("/reportes"), envios = useDatos<EnvioReporte[]>("/reportes/envios");
  return (
    <Pagina sobre="Dirección" titulo="Reportes" nota={configura(yo) ? "Generar uno puede tardar medio minuto." : undefined} accion={configura(yo) && <Orden tono="principal" icono="file-text" listo="Reporte generado" hace={() => api("/reportes", "POST")}>Generar ahora</Orden>}>
      {envios.error && <Aviso>No se pudo leer si los reportes se enviaron: {envios.error}</Aviso>}
      <Datos de={de}>{(xs) => xs.length ? <div className="grid gap-4">{xs.map((r) => (
        <Tarjeta key={r.id} titulo={REPORTES[r.tipo] ?? r.tipo} accion={<Etiqueta>{r.conIa ? "Redactado por la IA" : r.tipo === "MANUAL" ? "Sin IA" : "Automático"}</Etiqueta>}>
          <p className="mb-4 text-muted">Del {cuando(r.desde)} al {cuando(r.hasta)}</p>
          <dl className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">{Object.entries(r.cifras).map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse justify-end rounded-[10px] bg-soft px-3 py-2"><dt className="break-words text-sm leading-tight text-muted">{legible(k)}</dt><dd className="break-words text-xl font-semibold tabular-nums">{v}</dd></div>
          ))}</dl>
          <p className="max-w-[75ch] whitespace-pre-wrap break-words">{r.texto}</p>
          {(envios.datos ?? []).filter((e) => e.reporteId === r.id).map((e, i) => { const x = envio(e.estado), mal = !x || x.fallo; return (
            <p key={i} className={`mt-3 text-sm ${mal ? "text-red" : "text-muted"}`}>WhatsApp {e.telefono}: {x?.texto ?? e.estado}{e.error && `. ${e.error}`} {mal && configura(yo) && <Orden className="small" listo="Se intentará de nuevo" hace={() => api(`/reportes/${r.id}/reintentar`, "POST")}>Reintentar</Orden>}</p>); })}
          {r.nota && <p className="mt-3 text-sm text-muted">{r.nota}</p>}
          {r.cobertura && <p className="mt-1 text-sm text-muted">{r.cobertura}</p>}
          {!!r.casos?.length && <details className="mt-3 text-sm"><summary>Casos que sustentan las cifras ({r.casos.length})</summary><p className="mt-2 flex flex-wrap gap-2">{r.casos.map((id) => <Link key={id} className="underline" href={`/clientes/${id}`}>Caso {id}</Link>)}</p></details>}
        </Tarjeta>
      ))}</div> : <Vacio>Todavía no hay reportes.</Vacio>}</Datos>
    </Pagina>
  );
}
