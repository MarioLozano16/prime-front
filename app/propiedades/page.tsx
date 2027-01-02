"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Icono } from "@/componentes/Icono";
import { ImportarInventario } from "@/componentes/Inventario";
import { Foto, Medidas, operacion, Precio, VerPropiedad } from "@/componentes/Propiedad";
import { useYo } from "@/componentes/Sesion";
import { Area, Aviso, Boton, Campo, claseBoton, Datos, Dialogo, Entrada, Etiqueta, Formulario, Interruptor, Lista, Pagina, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { COLUMNAS, decodificar, type Renglon, revisar } from "@/lib/csv";
import { dinero, PROPIEDADES } from "@/lib/formato";
import { clavesDe, sinEnlace } from "@/lib/enlaces";
import { captura, configura, publicita } from "@/lib/permisos";
import { extras, filtrarCasas, type FiltroCasas, municipio, SIN_FILTRO } from "@/lib/propiedades";
import type { Asesor, Propiedad, PropiedadDatos } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Pagina_() { return <Suspense><Propiedades /></Suspense>; }
function Propiedades() {
  const yo = useYo(), de = useDatos<Propiedad[]>("/propiedades"), as = useDatos<Asesor[]>(publicita(yo) ? null : "/asesores"), enlaces = useSearchParams().get("ver") === "enlaces" && !yo.demo;
  const [f, setF] = useState(SIN_FILTRO), [mas, setMas] = useState(false), pon = (x: Partial<FiltroCasas>) => setF({ ...f, ...x }), [limite, setLimite] = useState(60);
  const [ve, setVe] = useState<number | null>(null), [edita, setEdita] = useState<Propiedad | "nueva" | null>(null), [importa, setImporta] = useState<"csv" | "21online" | null>(null);
  const todas = de.datos ?? [], { xs, dudosas, otraMoneda } = filtrarCasas(todas, f), puestos = extras(f);
  const distintos = (v: (p: Propiedad) => string) => [...new Set(todas.map(v))].sort((a, b) => a.localeCompare(b, "es")).map((z) => [z, z]);
  const vista = todas.find((p) => p.id === ve), captador = (p: Propiedad) => (p.captadorId === null ? undefined : as.datos?.find((a) => a.id === p.captadorId)?.nombre ?? p.captador ?? "Otro asesor"), claves = vista && clavesDe(todas, vista.id);
  const captan = [...new Map(todas.flatMap((p) => (p.captadorId ? [[String(p.captadorId), captador(p)!] as [string, string]] : [])))].sort((a, b) => a[1].localeCompare(b[1], "es"));
  const limpiar = () => setF(SIN_FILTRO);
  const minimo = (etiqueta: string, k: "recamaras" | "banos" | "autos" | "terreno" | "construccion" | "min" | "max") => <Campo etiqueta={etiqueta}><Entrada type="number" inputMode="numeric" min={0} value={f[k]} onChange={(e) => pon({ [k]: e.target.value })} /></Campo>;
  return (
    <Pagina sobre="Cuernavaca · Morelos" titulo="Propiedades" accion={<>
      {!yo.demo && <Link href={enlaces ? "/propiedades" : "/propiedades?ver=enlaces"} className={claseBoton()}><Icono n={enlaces ? "house" : "message-circle"} t={16} />{enlaces ? "Ver propiedades" : "Enlaces de WhatsApp y QR"}</Link>}
      {!publicita(yo) && <Link href="/agenda" className={claseBoton()}><Icono n="calendar-days" />Ver agenda</Link>}
      {configura(yo) && <Boton onClick={() => setImporta("21online")}><Icono n="upload" t={16} />Importar de 21Online</Boton>}
      {captura(yo) && <><Boton onClick={() => setImporta("csv")}><Icono n="upload" t={16} />Importar CSV</Boton><Boton tono="principal" onClick={() => setEdita("nueva")}><Icono n="plus" />Agregar</Boton></>}
    </>}>
      <div className="ag-filters">
        <label className="ag-find md:min-w-72"><Icono n="search" /><input type="search" autoComplete="off" aria-label="Buscar propiedad" placeholder="Buscar por clave, colonia o municipio" value={f.q} onChange={(e) => pon({ q: e.target.value })} /></label>
        <Lista className="" aria-label="Operación" vacia="Todas las operaciones" opciones={{ VENTA: "Venta", RENTA: "Renta" }} value={f.op} onChange={(e) => pon({ op: e.target.value })} />
        <Lista className="" aria-label="Zona" vacia="Todas las zonas" opciones={distintos((p) => p.zona)} value={f.zona} onChange={(e) => pon({ zona: e.target.value })} />
        <Lista className="" aria-label="Estado" vacia="Todos los estados" opciones={PROPIEDADES} value={f.estado} onChange={(e) => pon({ estado: e.target.value })} />
        <Lista className="" aria-label="Captador o asesor en la ficha" vacia="Todos los asesores" opciones={[["ninguno", "Sin asesor del equipo en la ficha"], ...captan]} value={f.capta} onChange={(e) => pon({ capta: e.target.value })} />
        <Boton aria-expanded={mas} onClick={() => setMas(!mas)}><Icono n="sliders-horizontal" t={16} />Más filtros{puestos > 0 && ` (${puestos})`}</Boton>
        <span className="ag-count muted" role="status">{xs.length} {xs.length === 1 ? "inmueble" : "inmuebles"}</span>
      </div>
      {mas && <section className="panel mb-5 p-4" aria-label="Más filtros">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Campo etiqueta="Municipio"><Lista vacia="Todos" opciones={distintos((p) => municipio(p.zona))} value={f.municipio} onChange={(e) => pon({ municipio: e.target.value })} /></Campo>
          <Campo etiqueta="Tipo"><Lista vacia="Todos" opciones={distintos((p) => p.tipo)} value={f.tipo} onChange={(e) => pon({ tipo: e.target.value })} /></Campo>
          {minimo("Precio mínimo", "min")}{minimo("Precio máximo", "max")}
          <Campo etiqueta="Moneda del precio"><Lista opciones={{ MXN: "Pesos", USD: "Dólares" }} value={f.moneda} onChange={(e) => pon({ moneda: e.target.value })} /></Campo>
          {minimo("Recámaras, mínimo", "recamaras")}{minimo("Baños, mínimo", "banos")}{minimo("Autos, mínimo", "autos")}{minimo("m² de terreno, mínimo", "terreno")}{minimo("m² de construcción, mínimo", "construccion")}
          <Campo etiqueta="Alberca"><Lista vacia="Da igual" opciones={{ si: "Con alberca", no: "Sin alberca" }} value={f.alberca} onChange={(e) => pon({ alberca: e.target.value })} /></Campo>
          <Campo etiqueta="Jardín"><Lista vacia="Da igual" opciones={{ si: "Con jardín", no: "Sin jardín" }} value={f.jardin} onChange={(e) => pon({ jardin: e.target.value })} /></Campo>
          <Campo etiqueta="Actualizada"><Lista vacia="En cualquier fecha" opciones={[["7", "Última semana"], ["30", "Últimos 30 días"], ["90", "Últimos 90 días"]]} value={f.dias} onChange={(e) => pon({ dias: e.target.value })} /></Campo>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><Interruptor checked={f.dudosas} onChange={(e) => pon({ dudosas: e.target.checked })}>Incluir fichas que no indican lo que pido</Interruptor>{puestos > 0 && <Boton onClick={limpiar}>Quitar filtros</Boton>}</div>
      </section>}
      {(dudosas > 0 && !f.dudosas || otraMoneda > 0) && <p className="muted mb-4 text-sm" role="status">{dudosas > 0 && !f.dudosas && `${dudosas} más podrían servir, pero su ficha no indica algún dato que pidió. `}{otraMoneda > 0 && `${otraMoneda} con precio en otra moneda: no se compararon.`}</p>}
      <Datos de={de}>{() => <>
        {xs.length && enlaces ? <ul className="panel divide-y divide-line px-4" aria-label="Propiedades y su enlace">{xs.slice(0, limite).map((p) => { const no = sinEnlace(p); return <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
          <span className="min-w-0 flex-1 basis-60"><b className="block break-words">{p.titulo}</b><span className="block break-words text-sm text-muted">{[p.clave21 ?? p.clave, operacion(p), p.tipo, p.zona, captador(p)].filter(Boolean).join(" · ")}</span>{no && <span className="block text-sm text-muted">{no}</span>}</span>
          <Etiqueta tono={no || !p.claveGi ? "aviso" : "bien"}>{no ? "Sin enlace" : p.claveGi ? "Clave verificada" : "Clave sin verificar"}</Etiqueta>{p.fichaUrl?.startsWith("https://") && <a href={p.fichaUrl} target="_blank" rel="noopener noreferrer" className={claseBoton()}>Ficha <Icono n="arrow-up-right" t={16} /></a>}{!no && <Boton tono="principal" aria-label={`Enlace y QR de ${p.titulo}`} aria-haspopup="dialog" onClick={() => setVe(p.id)}>Enlace y QR</Boton>}</li>; })}</ul>
          : xs.length ? <div className="ag-grid">{xs.slice(0, limite).map((p) => (
          <button key={p.id} type="button" className="ag-card" aria-haspopup="dialog" onClick={() => setVe(p.id)}>
            <div className="ag-cover"><Foto p={p} t={44} /><div className="ag-caption"><span className="ag-label">{operacion(p)} &nbsp;·&nbsp; ID {p.clave}</span>{p.estado !== "ACTIVA" && <span className="ag-label estado">{PROPIEDADES[p.estado]}</span>}</div></div>
            <div className="ag-body"><div className="ag-title"><h2>{p.titulo}</h2><Icono n="arrow-up-right" t={19} /></div><p className="muted mb-1 text-sm">{p.tipo} · {p.zona}</p><Precio p={p} /><Medidas p={p} corto /></div>
          </button>
        ))}</div> : <div className="panel ag-noitems"><Icono n="search-x" t={30} /><div><h2>{todas.length ? "Sin coincidencias" : "Inventario vacío"}</h2><p className="muted">{todas.length ? "Pruebe otra zona o modifique los filtros." : "Aquí aparecerán las propiedades que se registren."}</p></div>{todas.length > 0 && !(mas && puestos > 0) && <Boton onClick={limpiar}>Quitar filtros</Boton>}</div>}
        {xs.length > limite && <Boton className="mt-5" onClick={() => setLimite(limite + 60)}>Mostrar más</Boton>}
      </>}</Datos>
      {vista && !edita && <VerPropiedad key={vista.id} p={vista} claves={claves} enlaza={enlaces} alVer={(id) => setVe(id)} captador={captador(vista)} alEditar={captura(yo) ? () => { setEdita(vista); setVe(null); } : undefined} alCerrar={() => setVe(null)} />}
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
        <Campo etiqueta={p?.moneda === "USD" ? "Precio en dólares" : "Precio en pesos"}><Entrada name="precio" type="number" inputMode="decimal" required min={0.01} step="0.01" defaultValue={p?.precio} /></Campo>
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
