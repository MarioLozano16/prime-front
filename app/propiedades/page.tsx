"use client";
import { useState } from "react";
import { useYo } from "@/componentes/Sesion";
import { Area, Aviso, Boton, Campo, claseBoton, Datos, Dialogo, Entrada, Etiqueta, Formulario, Lista, Pagina, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { COLUMNAS, decodificar, type Renglon, revisar } from "@/lib/csv";
import { dinero, plano, PROPIEDADES } from "@/lib/formato";
import { captura } from "@/lib/permisos";
import type { Asesor, Propiedad, PropiedadDatos } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Propiedades() {
  const yo = useYo(), de = useDatos<Propiedad[]>("/propiedades"), as = useDatos<Asesor[]>("/asesores");
  const [q, setQ] = useState(""), [estado, setEstado] = useState(""), [limite, setLimite] = useState(60);
  const [edita, setEdita] = useState<Propiedad | "nueva" | null>(null), [importa, setImporta] = useState(false);
  return (
    <Pagina titulo="Propiedades" accion={captura(yo) && <div className="flex flex-wrap gap-2"><Boton onClick={() => setImporta(true)}>Importar CSV</Boton><Boton tono="oro" onClick={() => setEdita("nueva")}>Agregar</Boton></div>}>
      <Datos de={de}>{(todas) => {
        const t = plano(q), xs = todas.filter((p) => (!estado || p.estado === estado) && (!t || plano([p.clave, p.titulo, p.zona, p.tipo].join(" ")).includes(t)));
        return <>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Entrada type="search" aria-label="Buscar propiedad" placeholder="Clave, título, zona o tipo" value={q} onChange={(e) => setQ(e.target.value)} />
            <Lista aria-label="Estado" vacia="Todos los estados" opciones={PROPIEDADES} value={estado} onChange={(e) => setEstado(e.target.value)} />
          </div>
          <p role="status" className="text-suave">{xs.length} {xs.length === 1 ? "propiedad" : "propiedades"}</p>
          {xs.length ? <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{xs.slice(0, limite).map((p) => (
            <li key={p.id} className="flex min-w-0 flex-col gap-1 rounded-[20px] bg-tarjeta p-5">
              <div className="flex items-start justify-between gap-3"><span className="min-w-0 break-words text-suave">{p.clave} · {p.operacion === "VENTA" ? "Venta" : "Renta"}</span><Etiqueta tono={p.estado === "ACTIVA" ? "bien" : "normal"}>{PROPIEDADES[p.estado]}</Etiqueta></div>
              <h2 className="break-words">{p.titulo}</h2>
              <p className="text-xl font-bold text-oro">{dinero(p.precio)} {p.moneda}</p>
              <p className="break-words text-suave">{p.tipo} · {p.zona}</p>
              {p.caracteristicas && <p className="line-clamp-3 break-words text-[15px]">{p.caracteristicas}</p>}
              <p className="text-[15px] text-suave">Captador: {p.captadorId === null ? "ninguno" : as.datos?.find((a) => a.id === p.captadorId)?.nombre ?? "otro asesor"}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-2">
                {p.fichaUrl?.startsWith("https://") && <a href={p.fichaUrl} target="_blank" rel="noopener noreferrer" className={claseBoton("texto")}>Abrir ficha</a>}
                {captura(yo) && <Boton onClick={() => setEdita(p)}>Editar</Boton>}
              </div>
            </li>
          ))}</ul> : <Vacio>{todas.length ? "Ninguna coincide." : "El inventario está vacío."}</Vacio>}
          {xs.length > limite && <Boton onClick={() => setLimite(limite + 60)}>Mostrar más</Boton>}
        </>;
      }}</Datos>
      {edita && <Dialogo titulo={edita === "nueva" ? "Agregar propiedad" : `Editar ${edita.clave}`} alCerrar={() => setEdita(null)}>
        <Datos de={as}>{(xs) => <Editar p={edita === "nueva" ? null : edita} asesores={xs} existentes={de.datos ?? []} alCerrar={() => setEdita(null)} />}</Datos>
      </Dialogo>}
      {importa && <Dialogo titulo="Importar propiedades" alCerrar={() => setImporta(false)}>
        <Datos de={as}>{(xs) => <Importar asesores={xs} existentes={de.datos ?? []} alCerrar={() => setImporta(false)} />}</Datos>
      </Dialogo>}
    </Pagina>
  );
}

function Editar({ p, asesores, existentes, alCerrar }: { p: Propiedad | null; asesores: Asesor[]; existentes: Propiedad[]; alCerrar: () => void }) {
  return (
    <Formulario boton="Guardar" alListo={alCerrar} alEnviar={(f) => {
      const x: PropiedadDatos = {
        clave: p?.clave ?? valor(f, "clave"), titulo: valor(f, "titulo"), operacion: valor(f, "operacion"), tipo: valor(f, "tipo"), zona: valor(f, "zona"), precio: Number(valor(f, "precio")),
        estado: valor(f, "estado"), caracteristicas: valor(f, "caracteristicas"), fichaUrl: valor(f, "fichaUrl"), captadorId: Number(f.get("captadorId")) || null,
      };
      if (!p && existentes.some((e) => e.clave.toLowerCase() === x.clave.toLowerCase())) throw new Error("Esa clave ya existe. Búscala y edítala.");
      return api("/propiedades", "PUT", x);
    }}>
      {!p && <Campo etiqueta="Clave"><Entrada name="clave" required maxLength={40} pattern="[A-Za-z0-9\-]+" title="Solo letras, números y guiones" /></Campo>}
      <Campo etiqueta="Título"><Entrada name="titulo" required maxLength={200} defaultValue={p?.titulo} /></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Operación"><Lista name="operacion" required vacia="Elige…" opciones={{ VENTA: "Venta", RENTA: "Renta" }} defaultValue={p?.operacion ?? ""} /></Campo>
        <Campo etiqueta="Estado"><Lista name="estado" required opciones={PROPIEDADES} defaultValue={p?.estado ?? "BORRADOR"} /></Campo>
        <Campo etiqueta="Tipo"><Entrada name="tipo" required maxLength={60} placeholder="Casa, terreno…" defaultValue={p?.tipo} /></Campo>
        <Campo etiqueta="Precio en pesos"><Entrada name="precio" type="number" inputMode="decimal" required min={0.01} step="0.01" defaultValue={p?.precio} /></Campo>
      </div>
      <Campo etiqueta="Zona"><Entrada name="zona" required maxLength={120} defaultValue={p?.zona} /></Campo>
      <Campo etiqueta="Características"><Area name="caracteristicas" maxLength={600} defaultValue={p?.caracteristicas} /></Campo>
      <Campo etiqueta="Enlace de la ficha"><Entrada name="fichaUrl" type="url" pattern="https://.+" title="Debe empezar con https://" maxLength={500} defaultValue={p?.fichaUrl ?? ""} /></Campo>
      <Campo etiqueta="Captador"><Lista name="captadorId" vacia="Ninguno" opciones={asesores.map((a) => [String(a.id), a.nombre])} defaultValue={p?.captadorId ?? ""} /></Campo>
    </Formulario>
  );
}

function Importar({ asesores, existentes, alCerrar }: { asesores: Asesor[]; existentes: Propiedad[]; alCerrar: () => void }) {
  const [filas, setFilas] = useState<Renglon[] | null>(null), [error, setError] = useState<string | null>(null);
  const ya = new Set(existentes.map((p) => p.clave.toLowerCase()));
  const buenas = filas?.flatMap((r) => r.datos ?? []) ?? [], malas = filas?.filter((r) => !r.datos) ?? [];
  const cambian = buenas.filter((d) => ya.has(d.clave.toLowerCase())).length;
  async function leer(f: File | undefined) {
    setFilas(null); setError(null);
    if (!f) return;
    try { setFilas(revisar(decodificar(await f.arrayBuffer()), asesores)); } catch (e) { setError((e as Error).message); }
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-suave">Primera fila con estas columnas: {COLUMNAS.join(", ")}. Las tres últimas pueden ir vacías.</p>
      <a download="propiedades.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(COLUMNAS.join(",") + "\r\n")}`} className={claseBoton()}>Descargar plantilla vacía</a>
      <Campo etiqueta="Archivo CSV"><input type="file" accept=".csv,text/csv" onChange={(e) => leer(e.target.files?.[0])} className="entrada file:mr-3 file:rounded-lg file:border-0 file:bg-marca file:px-3 file:py-1 file:font-bold file:text-black" /></Campo>
      {error && <Aviso>{error}</Aviso>}
      {filas && <>
        <p role="status"><b>{buenas.length - cambian}</b> nuevas, <b>{cambian}</b> se actualizan, <b className={malas.length ? "text-alerta-texto" : ""}>{malas.length}</b> con errores.</p>
        <ul aria-label="Vista previa" className="max-h-72 overflow-y-auto rounded-xl bg-alta px-3">
          {[...malas, ...filas.filter((r) => r.datos)].map((r) => (
            <li key={r.linea} className="border-b border-linea py-2 last:border-0">
              <p className="break-words"><span className="text-suave">Renglón {r.linea}</span> · <b>{r.clave || "sin clave"}</b> {r.titulo}</p>
              {r.datos ? <p className="break-words text-[15px] text-suave">{ya.has(r.clave.toLowerCase()) ? "Se actualiza" : "Nueva"} · {dinero(r.datos.precio)} · {r.datos.zona} · {PROPIEDADES[r.datos.estado]}</p>
                : <p className="text-[15px] font-bold text-alerta-texto">{r.errores.join("; ")}</p>}
            </li>
          ))}
        </ul>
        {buenas.length > 0 && <Formulario boton={malas.length ? `Importar solo las ${buenas.length} correctas` : `Importar ${buenas.length}`} alEnviar={() => api("/propiedades/importar", "POST", buenas)} alListo={alCerrar} />}
      </>}
    </div>
  );
}
