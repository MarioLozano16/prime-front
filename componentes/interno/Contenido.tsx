"use client";
import { useRef, useState } from "react";
import { useYo } from "@/componentes/Sesion";
import { Area, Boton, Campo, Datos, Dialogo, Entrada, Etiqueta, Formulario, Lista, Orden, Tarjeta, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cuando } from "@/lib/formato";
import { CATEGORIAS, type Catalogo, type Documento, type HerramientaInterna } from "@/lib/interno";
import { configura } from "@/lib/permisos";
import type { Prompt } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

const OPCIONES: Record<string, string[][]> = { modelo: [["AUTO", "Automático"], ["ECONOMICO", "Económico"], ["AVANZADO", "Avanzado"]], memoria: [["si", "Sí"], ["no", "No"]], audios: [["si", "Sí"], ["no", "No"]], resultados: [["3", "3"], ["4", "4"], ["5", "5"]] };
export function Configuracion() {
  const yo = useYo(), de = useDatos<{ clave: string; valor: string; nota: string }[]>("/asistente/config"), [edita, setEdita] = useState<{ clave: string; valor: string; nota: string } | null>(null);
  return <Tarjeta titulo="Configuración"><p className="mb-3 text-muted">El número y las llaves se ponen en Render y aquí no se muestran.</p>
    <Datos de={de}>{(xs) => <ul>{xs.map((c) => <li key={c.clave} className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-t border-line py-2"><span className="min-w-0 flex-1 basis-52">{c.nota}</span><span className="flex items-center gap-2"><b className="break-words">{OPCIONES[c.clave]?.find(([v]) => v === c.valor)?.[1] ?? c.valor}</b>{configura(yo) && <Boton className="small" aria-label={`Cambiar: ${c.nota}`} onClick={() => setEdita(c)}>Cambiar</Boton>}</span></li>)}</ul>}</Datos>
    {edita && <Dialogo titulo="Cambiar" alCerrar={() => setEdita(null)}><Formulario boton="Guardar" listo="Guardado" alListo={() => setEdita(null)} alEnviar={(f) => api("/asistente/config", "PUT", { clave: edita.clave, valor: valor(f, "valor") })}>
      <Campo etiqueta={edita.nota}>{OPCIONES[edita.clave] ? <Lista name="valor" opciones={OPCIONES[edita.clave]} defaultValue={edita.valor} /> : edita.clave.startsWith("mensaje") ? <Area name="valor" required maxLength={500} defaultValue={edita.valor} /> : <Entrada name="valor" required inputMode="decimal" defaultValue={edita.valor} />}</Campo></Formulario></Dialogo>}
  </Tarjeta>;
}
export function Instrucciones() {
  const yo = useYo(), de = useDatos<Prompt[]>("/asistente/instrucciones"), [id, setId] = useState<number | null>(null), [borrador, setBorrador] = useState<string | null>(null), [publica, setPublica] = useState<Prompt | null>(null);
  return <Tarjeta titulo="Instrucciones de la IA"><p className="mb-3 text-muted">Dan el tono y las prioridades. Las reglas de seguridad y los permisos van aparte y no se pueden cambiar desde aquí.</p>
    <Datos de={de}>{(xs) => {
      const p = xs.find((x) => x.id === id) ?? xs.find((x) => x.publicado) ?? xs[0]; if (!p) return <Vacio>No hay instrucciones.</Vacio>;
      return <div className="flex flex-col gap-4"><Campo etiqueta="Versión"><Lista value={p.id} disabled={borrador !== null} onChange={(e) => setId(Number(e.target.value))} opciones={xs.map((v) => [String(v.id), `${v.version}${v.publicado ? " (publicada)" : ""} · ${v.autor} · ${cuando(v.en)}`])} /></Campo>
        {borrador === null ? <><p className="max-h-96 overflow-y-auto whitespace-pre-wrap break-words rounded-[10px] bg-soft px-4 py-3">{p.contenido}</p>{configura(yo) && <div className="flex flex-wrap gap-2"><Boton onClick={() => setBorrador(p.contenido)}>Crear borrador desde esta</Boton>{!p.publicado && <Boton tono="principal" onClick={() => setPublica(p)}>{p.version < (xs.find((x) => x.publicado)?.version ?? 0) ? "Restaurar esta versión" : "Publicar"}</Boton>}</div>}</>
          : <Formulario boton="Guardar borrador" listo="Borrador guardado" alEnviar={async () => { const r = await api<{ id: number }>("/prompts/INTERNO", "POST", { contenido: borrador }); setId(r.id); setBorrador(null); }}><Campo etiqueta="Texto del borrador"><Area rows={12} required maxLength={12000} value={borrador} onChange={(e) => setBorrador(e.target.value)} /></Campo><Boton onClick={() => setBorrador(null)}>Descartar</Boton></Formulario>}
      </div>;
    }}</Datos>
    {publica && <Dialogo titulo={`¿Publicar la versión ${publica.version}?`} alCerrar={() => setPublica(null)}><Formulario boton="Sí, publicar" alListo={() => setPublica(null)} alEnviar={() => api(`/prompts/${publica.id}/publicar`, "POST")}><p>Reemplaza a la publicada desde el siguiente mensaje. Puede regresar a la anterior cuando quiera.</p></Formulario></Dialogo>}
  </Tarjeta>;
}
export function Herramientas() {
  const yo = useYo(), de = useDatos<HerramientaInterna[]>("/asistente/herramientas");
  return <Tarjeta titulo="Herramientas"><p className="mb-3 text-muted">Son de consulta, salvo registrar o cancelar una solicitud propia. Ninguna cambia 21Online. Apagar una la quita para todos, sin importar sus permisos.</p><Datos de={de}>{(xs) => <ul>{xs.map((h) => <li key={h.nombre} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3"><span className="min-w-0 flex-1 basis-60"><b className="break-all">{h.nombre.replaceAll("_", " ")}</b><span className="block text-sm">{h.que}</span><small className="text-muted">{h.permisos.length ? `Con cualquiera de: ${h.permisos.join(", ")}` : "Para todos"}</small></span>
    <span className="flex flex-wrap items-center gap-2"><Etiqueta tono={h.activa ? "bien" : "alerta"}>{h.activa ? "Encendida" : "Apagada"}</Etiqueta>{configura(yo) && <Orden className="small" aria-label={`${h.activa ? "Apagar" : "Encender"} ${h.nombre.replaceAll("_", " ")}`} hace={() => api(`/asistente/herramientas/${h.nombre}?activa=${!h.activa}`, "PUT")}>{h.activa ? "Apagar" : "Encender"}</Orden>}</span></li>)}</ul>}</Datos></Tarjeta>;
}
const PASO: Record<Documento["estado"], [string, Documento["estado"]][]> = { BORRADOR: [["Aprobar", "APROBADO"], ["Archivar", "ARCHIVADO"]], APROBADO: [["Publicar", "PUBLICADO"], ["Archivar", "ARCHIVADO"]], PUBLICADO: [["Dejar de publicar", "APROBADO"], ["Archivar", "ARCHIVADO"]], ARCHIVADO: [["Recuperar", "BORRADOR"]] };
export function BaseConocimiento() {
  const yo = useYo(), de = useDatos<Documento[]>("/asistente/conocimiento"), cat = useDatos<Catalogo>("/asistente/permisos", false), [edita, setEdita] = useState<Documento | "nuevo" | null>(null), [historia, setHistoria] = useState<Documento | null>(null);
  const permisos = (cat.datos?.permisos ?? []).filter((p) => p.clave.startsWith("documentos.")), d = edita === "nuevo" ? null : edita;
  return <Tarjeta titulo="Base de conocimiento" accion={configura(yo) && <Boton tono="principal" onClick={() => setEdita("nuevo")}>Agregar documento</Boton>}><p className="mb-3 text-muted">El asistente solo cita lo publicado y vigente, a quien tenga permiso. Nada se importa solo de Drive.</p>
    <Datos de={de}>{(xs) => !xs.length ? <Vacio>Todavía no hay documentos.</Vacio> : <ul>{xs.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3"><span className="min-w-0 flex-1 basis-60"><b className="break-words">{x.titulo}</b><span className="block text-sm text-muted">{CATEGORIAS[x.categoria]} · versión {x.version} · {permisos.find((p) => p.clave === x.permiso)?.nombre} · {x.autor}, {cuando(x.en)}{x.aprobo && ` · aprobó ${x.aprobo}`}{x.hasta && ` · vigente hasta ${x.hasta}`}</span></span>
      <span className="flex flex-wrap items-center gap-2"><Etiqueta tono={x.estado === "PUBLICADO" ? "bien" : "normal"}>{x.estado.toLowerCase()}</Etiqueta><Boton className="small" onClick={() => setHistoria(x)}>Versiones</Boton>{configura(yo) && <><Boton className="small" aria-label={`Editar ${x.titulo}`} onClick={() => setEdita(x)}>Editar</Boton>{PASO[x.estado].map(([t, e]) => <Orden key={e} className="small" hace={() => api(`/asistente/conocimiento/${x.id}/estado`, "POST", { estado: e })}>{t}</Orden>)}</>}</span></li>)}</ul>}</Datos>
    {edita && <Dialogo titulo={d ? "Editar documento" : "Agregar documento"} alCerrar={() => setEdita(null)}><Formulario boton="Guardar borrador" listo="Borrador guardado" alListo={() => setEdita(null)} alEnviar={(f) => { const x = { titulo: valor(f, "titulo"), categoria: valor(f, "categoria"), permiso: valor(f, "permiso"), contenido: valor(f, "contenido"), desde: valor(f, "desde") || null, hasta: valor(f, "hasta") || null, fuente: valor(f, "fuente"), prioridad: Number(valor(f, "prioridad") || 0) }; return d ? api(`/asistente/conocimiento/${d.id}`, "PUT", x) : api("/asistente/conocimiento", "POST", x); }}>
      <Subir />
      <Campo etiqueta="Título"><Entrada name="titulo" required maxLength={200} defaultValue={d?.titulo} /></Campo><div className="grid gap-4 sm:grid-cols-2"><Campo etiqueta="Categoría"><Lista name="categoria" opciones={CATEGORIAS} defaultValue={d?.categoria ?? "PROCEDIMIENTO"} /></Campo><Campo etiqueta="Quién puede consultarlo"><Lista name="permiso" opciones={permisos.map((p) => [p.clave, p.nombre])} defaultValue={d?.permiso ?? "documentos.generales"} /></Campo><Campo etiqueta="Vigente desde"><Entrada name="desde" type="date" defaultValue={d?.desde ?? ""} /></Campo><Campo etiqueta="Vigente hasta"><Entrada name="hasta" type="date" defaultValue={d?.hasta ?? ""} /></Campo><Campo etiqueta="Prioridad" ayuda="De 0 a 9. Si dos hablan de lo mismo, sale primero el mayor."><Entrada name="prioridad" type="number" min={0} max={9} defaultValue={d?.prioridad ?? 0} /></Campo></div>
      <Campo etiqueta="Contenido" ayuda="Empiece cada sección con # y su título: así el asistente cita de dónde lo tomó."><Area name="contenido" rows={12} required maxLength={60000} defaultValue={d?.contenido} /></Campo><Campo etiqueta="De dónde salió"><Entrada name="fuente" maxLength={300} defaultValue={d?.fuente} /></Campo>{d && <p className="text-muted">Al guardar regresa a borrador y hay que aprobarlo otra vez.</p>}</Formulario></Dialogo>}
    {historia && <Dialogo titulo={`Versiones de ${historia.titulo}`} alCerrar={() => setHistoria(null)}><Versiones d={historia} puede={configura(yo)} alListo={() => setHistoria(null)} /></Dialogo>}
  </Tarjeta>;
}
/** Saca el texto de un archivo y lo pone en el formulario para revisarlo; el archivo no se guarda. */
function Subir() {
  const caja = useRef<HTMLInputElement>(null);
  return <div className="flex flex-wrap items-end gap-2"><Campo etiqueta="Llenar desde un archivo" ayuda="PDF, DOCX, TXT o MD, hasta 5 MB. Revise el texto y quite datos de clientes antes de guardar."><input ref={caja} type="file" accept=".pdf,.docx,.txt,.md" className="entrada" /></Campo><Orden type="button" listo="Texto leído: revíselo" hace={async () => {
    const a = caja.current?.files?.[0], f = caja.current?.form; if (!a || !f) throw new Error("Elija un archivo."); const c = new FormData(); c.append("archivo", a);
    const r = await api<{ titulo: string; fuente: string; contenido: string }>("/asistente/conocimiento/archivo", "POST", c), pon = (k: string, v: string, siempre: boolean) => { const x = f.elements.namedItem(k) as HTMLInputElement | null; if (x && (siempre || !x.value)) x.value = v; };
    pon("titulo", r.titulo, false); pon("fuente", r.fuente, true); pon("contenido", r.contenido, true);
  }}>Leer archivo</Orden></div>;
}
function Versiones({ d, puede, alListo }: { d: Documento; puede: boolean; alListo: () => void }) {
  const de = useDatos<{ version: number; titulo: string; contenido: string; autor: string; en: string }[]>(`/asistente/conocimiento/${d.id}/versiones`, false);
  return <Datos de={de}>{(xs) => <>{xs.map((v) => <details key={v.version} className="border-t border-line py-3"><summary className="cursor-pointer">Versión {v.version} · {v.autor}, {cuando(v.en)}</summary><p className="my-3 max-h-60 overflow-y-auto whitespace-pre-wrap break-words">{v.contenido}</p>{puede && v.version !== d.version && <Orden className="small" hace={async () => { await api(`/asistente/conocimiento/${d.id}`, "PUT", { titulo: v.titulo, contenido: v.contenido, categoria: d.categoria, permiso: d.permiso, desde: d.desde, hasta: d.hasta, fuente: d.fuente, prioridad: d.prioridad }); alListo(); }} listo="Recuperada como borrador">Recuperar como borrador</Orden>}</details>)}</>}</Datos>;
}
