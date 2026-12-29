"use client";
import Link from "next/link";
import { useState } from "react";
import { Icono } from "@/componentes/Icono";
import { ImportarInventario } from "@/componentes/Inventario";
import { Foto, Medidas, operacion, Precio, VerPropiedad } from "@/componentes/Propiedad";
import { useYo } from "@/componentes/Sesion";
import { Area, Aviso, Boton, Campo, claseBoton, Datos, Dialogo, Entrada, Formulario, Lista, Pagina, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { COLUMNAS, decodificar, type Renglon, revisar } from "@/lib/csv";
import { dinero, plano, PROPIEDADES } from "@/lib/formato";
import { captura, configura } from "@/lib/permisos";
import type { Asesor, Propiedad, PropiedadDatos } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Propiedades() {
  const yo = useYo(), de = useDatos<Propiedad[]>("/propiedades"), as = useDatos<Asesor[]>("/asesores");
  const [q, setQ] = useState(""), [op, setOp] = useState(""), [zona, setZona] = useState(""), [estado, setEstado] = useState(""), [capta, setCapta] = useState(""), [limite, setLimite] = useState(60);
  const [ve, setVe] = useState<number | null>(null), [edita, setEdita] = useState<Propiedad | "nueva" | null>(null), [importa, setImporta] = useState<"csv" | "21online" | null>(null);
  const todas = de.datos ?? [], t = plano(q), xs = todas.filter((p) => (!estado || p.estado === estado) && (!op || p.operacion === op) && (!zona || p.zona === zona) && (!capta || String(p.captadorId ?? "ninguno") === capta) && (!t || plano([p.clave, p.titulo, p.zona, p.tipo].join(" ")).includes(t)));
  const vista = todas.find((p) => p.id === ve), captador = (p: Propiedad) => (p.captadorId === null ? undefined : as.datos?.find((a) => a.id === p.captadorId)?.nombre ?? "Otro asesor");
  const limpiar = () => { setQ(""); setOp(""); setZona(""); setEstado(""); setCapta(""); };
  return (
    <Pagina sobre="Cuernavaca · Morelos" titulo="Propiedades" accion={<>
      <Link href="/agenda" className={claseBoton()}><Icono n="calendar-days" />Ver agenda</Link>
      {configura(yo) && <Boton onClick={() => setImporta("21online")}><Icono n="upload" t={16} />Importar de 21Online</Boton>}
      {captura(yo) && <><Boton onClick={() => setImporta("csv")}><Icono n="upload" t={16} />Importar CSV</Boton><Boton tono="principal" onClick={() => setEdita("nueva")}><Icono n="plus" />Agregar</Boton></>}
    </>}>
      <div className="ag-filters">
        <label className="ag-find"><Icono n="search" /><input type="search" autoComplete="off" aria-label="Buscar propiedad" placeholder="Buscar por nombre, zona o ID" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <Lista className="" aria-label="Operación" vacia="Todas las operaciones" opciones={{ VENTA: "Venta", RENTA: "Renta" }} value={op} onChange={(e) => setOp(e.target.value)} />
        <Lista className="" aria-label="Zona" vacia="Todas las zonas" opciones={[...new Set(todas.map((p) => p.zona))].sort((a, b) => a.localeCompare(b, "es")).map((z) => [z, z])} value={zona} onChange={(e) => setZona(e.target.value)} />
        <Lista className="" aria-label="Estado" vacia="Todos los estados" opciones={PROPIEDADES} value={estado} onChange={(e) => setEstado(e.target.value)} />
        <Lista className="" aria-label="Captador" vacia="Todos los captadores" opciones={[["ninguno", "Sin captador en el equipo"], ...(as.datos ?? []).filter((a) => todas.some((p) => p.captadorId === a.id)).map((a) => [String(a.id), a.nombre])]} value={capta} onChange={(e) => setCapta(e.target.value)} />
        <span className="ag-count muted" role="status">{xs.length} {xs.length === 1 ? "inmueble" : "inmuebles"}</span>
      </div>
      <Datos de={de}>{() => <>
        {xs.length ? <div className="ag-grid">{xs.slice(0, limite).map((p) => (
          <button key={p.id} type="button" className="ag-card" aria-haspopup="dialog" onClick={() => setVe(p.id)}>
            <div className="ag-cover"><Foto p={p} t={44} /><div className="ag-caption"><span className="ag-label">{operacion(p)} &nbsp;·&nbsp; ID {p.clave}</span>{p.estado !== "ACTIVA" && <span className="ag-label estado">{PROPIEDADES[p.estado]}</span>}</div></div>
            <div className="ag-body"><div className="ag-title"><h2>{p.titulo}</h2><Icono n="arrow-up-right" t={19} /></div><p className="muted mb-1 text-sm">{p.tipo} · {p.zona}</p><Precio p={p} /><Medidas p={p} corto /></div>
          </button>
        ))}</div> : <div className="panel ag-noitems"><Icono n="search-x" t={30} /><div><h2>{todas.length ? "Sin coincidencias" : "Inventario vacío"}</h2><p className="muted">{todas.length ? "Pruebe otra zona o modifique los filtros." : "Aquí aparecerán las propiedades que se registren."}</p></div>{todas.length > 0 && <Boton onClick={limpiar}>Quitar filtros</Boton>}</div>}
        {xs.length > limite && <Boton className="mt-5" onClick={() => setLimite(limite + 60)}>Mostrar más</Boton>}
      </>}</Datos>
      {vista && !edita && <VerPropiedad p={vista} captador={captador(vista)} alEditar={captura(yo) ? () => { setEdita(vista); setVe(null); } : undefined} alCerrar={() => setVe(null)} />}
      {edita && <Dialogo titulo={edita === "nueva" ? "Agregar propiedad" : `Editar ${edita.clave}`} alCerrar={() => setEdita(null)}>
        <Datos de={as}>{(xs) => <Editar p={edita === "nueva" ? null : edita} asesores={xs} existentes={todas} alCerrar={() => setEdita(null)} />}</Datos>
      </Dialogo>}
      {importa === "21online" && <Dialogo titulo="Importar de 21Online" alCerrar={() => setImporta(null)}><ImportarInventario asesores={as.datos ?? []} alCerrar={() => setImporta(null)} /></Dialogo>}
      {importa === "csv" && <Dialogo titulo="Importar propiedades" alCerrar={() => setImporta(null)}>
        <Datos de={as}>{(xs) => <Importar asesores={xs} existentes={todas} alCerrar={() => setImporta(null)} />}</Datos>
      </Dialogo>}
    </Pagina>
  );
}

const numero = (f: FormData, k: string) => (valor(f, k) ? Number(valor(f, k)) : null);
function Editar({ p, asesores, existentes, alCerrar }: { p: Propiedad | null; asesores: Asesor[]; existentes: Propiedad[]; alCerrar: () => void }) {
  return (
    <Formulario boton="Guardar" listo="Propiedad guardada" alListo={alCerrar} alEnviar={(f) => {
      const x: PropiedadDatos = {
        clave: p?.clave ?? valor(f, "clave"), titulo: valor(f, "titulo"), operacion: valor(f, "operacion"), tipo: valor(f, "tipo"), zona: valor(f, "zona"), precio: Number(valor(f, "precio")),
        estado: valor(f, "estado"), caracteristicas: valor(f, "caracteristicas"), fichaUrl: valor(f, "fichaUrl"), captadorId: Number(f.get("captadorId")) || null,
        recamaras: numero(f, "recamaras"), banos: numero(f, "banos"), superficieM2: numero(f, "superficieM2"), fotoUrl: valor(f, "fotoUrl") || null,
      };
      if (!p && existentes.some((e) => e.clave.toLowerCase() === x.clave.toLowerCase())) throw new Error("Esa clave ya existe. Búsquela y edítela.");
      return api("/propiedades", "PUT", x);
    }}>
      {!p && <Campo etiqueta="Clave"><Entrada name="clave" required maxLength={40} pattern="[A-Za-z0-9\-]+" title="Solo letras, números y guiones" /></Campo>}
      <Campo etiqueta="Título"><Entrada name="titulo" required maxLength={200} defaultValue={p?.titulo} /></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Operación"><Lista name="operacion" required vacia="Elija…" opciones={{ VENTA: "Venta", RENTA: "Renta" }} defaultValue={p?.operacion ?? ""} /></Campo>
        <Campo etiqueta="Estado"><Lista name="estado" required opciones={PROPIEDADES} defaultValue={p?.estado ?? "BORRADOR"} /></Campo>
        <Campo etiqueta="Tipo"><Entrada name="tipo" required maxLength={60} placeholder="Casa, terreno…" defaultValue={p?.tipo} /></Campo>
        <Campo etiqueta="Precio en pesos"><Entrada name="precio" type="number" inputMode="decimal" required min={0.01} step="0.01" defaultValue={p?.precio} /></Campo>
      </div>
      <Campo etiqueta="Zona"><Entrada name="zona" required maxLength={120} defaultValue={p?.zona} /></Campo>
      <div className="grid grid-cols-3 gap-3">
        <Campo etiqueta="Recámaras"><Entrada name="recamaras" type="number" inputMode="numeric" min={0} max={99} defaultValue={p?.recamaras ?? ""} /></Campo>
        <Campo etiqueta="Baños"><Entrada name="banos" type="number" inputMode="decimal" min={0} max={99} step="0.5" defaultValue={p?.banos ?? ""} /></Campo>
        <Campo etiqueta="Superficie m²"><Entrada name="superficieM2" type="number" inputMode="decimal" min={0.01} step="any" defaultValue={p?.superficieM2 ?? ""} /></Campo>
      </div>
      <Campo etiqueta="Características"><Area name="caracteristicas" maxLength={600} defaultValue={p?.caracteristicas} /></Campo>
      <Campo etiqueta="Enlace de la ficha"><Entrada name="fichaUrl" type="url" pattern="https://.+" title="Debe empezar con https://" maxLength={500} defaultValue={p?.fichaUrl ?? ""} /></Campo>
      <Campo etiqueta="Enlace de la foto" ayuda="Solo fotografías con autorización. Sin enlace se muestra un marcador neutro."><Entrada name="fotoUrl" type="url" pattern="https://.+" title="Debe empezar con https://" maxLength={500} defaultValue={p?.fotoUrl ?? ""} /></Campo>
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
      <p className="text-muted">Primera fila con estas columnas: {COLUMNAS.join(", ")}. De «caracteristicas» en adelante pueden ir vacías; al actualizar una propiedad, lo vacío se guarda como vacío.</p>
      <a download="propiedades.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(COLUMNAS.join(",") + "\r\n")}`} className={claseBoton()}>Descargar plantilla vacía</a>
      <Campo etiqueta="Archivo CSV"><input type="file" accept=".csv,text/csv" onChange={(e) => leer(e.target.files?.[0])} className="entrada file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-1 file:font-semibold file:text-on-primary" /></Campo>
      {error && <Aviso>{error}</Aviso>}
      {filas && <>
        <p role="status"><b>{buenas.length - cambian}</b> nuevas, <b>{cambian}</b> se actualizan, <b className={malas.length ? "text-red" : ""}>{malas.length}</b> con errores.</p>
        <ul aria-label="Vista previa" className="max-h-72 overflow-y-auto rounded-[10px] bg-soft px-3">
          {[...malas, ...filas.filter((r) => r.datos)].map((r) => (
            <li key={r.linea} className="border-b border-line py-2 last:border-0">
              <p className="break-words"><span className="text-muted">Renglón {r.linea}</span> · <b>{r.clave || "sin clave"}</b> {r.titulo}</p>
              {r.datos ? <p className="break-words text-sm text-muted">{ya.has(r.clave.toLowerCase()) ? "Se actualiza" : "Nueva"} · {dinero(r.datos.precio)} · {r.datos.zona} · {PROPIEDADES[r.datos.estado]}</p>
                : <p className="text-sm font-semibold text-red">{r.errores.join("; ")}</p>}
            </li>
          ))}
        </ul>
        {buenas.length > 0 && <Formulario boton={malas.length ? `Importar solo las ${buenas.length} correctas` : `Importar ${buenas.length}`} listo="Propiedades importadas" alEnviar={() => api("/propiedades/importar", "POST", buenas)} alListo={alCerrar} />}
      </>}
    </div>
  );
}
