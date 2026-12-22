"use client";
import { useYo } from "@/componentes/Sesion";
import { Datos, Etiqueta, Orden, Pagina, Tarjeta, Vacio } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando, legible, REPORTES } from "@/lib/formato";
import { configura } from "@/lib/permisos";
import type { Reporte } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Reportes() {
  const yo = useYo(), de = useDatos<Reporte[]>("/reportes");
  return (
    <Pagina titulo="Reportes" nota={configura(yo) ? "Generar uno puede tardar medio minuto." : undefined} accion={configura(yo) && <Orden tono="oro" hace={() => api("/reportes", "POST")}>Generar ahora</Orden>}>
      <Datos de={de}>{(xs) => xs.length ? xs.map((r) => (
        <Tarjeta key={r.id} titulo={REPORTES[r.tipo] ?? r.tipo} accion={<Etiqueta>{r.conIa ? "Redactado por la IA" : "Sin IA"}</Etiqueta>}>
          <p className="mb-4 text-suave">Del {cuando(r.desde)} al {cuando(r.hasta)}</p>
          <dl className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">{Object.entries(r.cifras).map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse justify-end rounded-xl bg-alta px-3 py-2"><dt className="break-words text-sm leading-tight text-suave">{legible(k)}</dt><dd className="break-words text-2xl font-bold tabular-nums">{v}</dd></div>
          ))}</dl>
          <p className="max-w-[75ch] whitespace-pre-wrap break-words">{r.texto}</p>
        </Tarjeta>
      )) : <Vacio>Todavía no hay reportes.</Vacio>}</Datos>
    </Pagina>
  );
}
