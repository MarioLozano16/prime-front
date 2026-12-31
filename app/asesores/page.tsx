"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Ordenar } from "@/componentes/Cliente";
import { EnReparto, EnVivo } from "@/componentes/EnReparto";
import { ImportarDirectorio } from "@/componentes/Directorio";
import { Guardias } from "@/componentes/Guardias";
import { Icono } from "@/componentes/Icono";
import { Foto } from "@/componentes/Propiedad";
import { useYo } from "@/componentes/Sesion";
import { Area, Avatar, Boton, Campo, claseBoton, Datos, Dialogo, Entrada, Etiqueta, Formulario, Interruptor, Lista, Orden, Pagina, Pestanas, Vacio, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { cerrado, enReparto, recientes, sinAsesor } from "@/lib/embudo";
import { cuando, ESTADOS_ASESOR, ETAPAS, hora, hoy, interes, telefono, titular } from "@/lib/formato";
import { configura, manda } from "@/lib/permisos";
import type { Asesor, AsignacionAsesor, CitaVista, Fila, Tablero } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Pagina_() { return <Suspense><Equipo /></Suspense>; }

function Equipo() {
  const yo = useYo(), pide = useSearchParams().get("ver"), ver = pide === "guardias" || pide === "reparto" ? pide : "carga", solo = yo.rol === "ASESOR";
  const de = useDatos<Asesor[]>("/asesores"), leads = useDatos<Fila[]>("/leads?todos=true"), citas = useDatos<CitaVista[]>(`/citas?desde=${hoy()}&hasta=${hoy()}`), t = useDatos<Tablero>("/tablero");
  const [asigna, setAsigna] = useState<Fila[] | null>(null), [edita, setEdita] = useState<Asesor | "nuevo" | null>(null), [ve, setVe] = useState<number | null>(null), [importa, setImporta] = useState(false);
  const ls = leads.datos ?? [], libres = recientes(ls.filter(sinAsesor)), espera = enReparto(ls).length;
  const suyo = de.datos?.find((a) => a.id === ve);
  return (
    <Pagina className="eq-page" sobre="Operación comercial" titulo={solo ? "Mi desempeño" : "Equipo y reparto"} accion={<>
      {configura(yo) && <Boton onClick={() => setImporta(true)}><Icono n="file-text" />Importar de 21Online</Boton>}
      {configura(yo) && <Boton onClick={() => setEdita("nuevo")}><Icono n="user-round-cog" />Agregar asesor</Boton>}
      {manda(yo) ? <Boton tono="principal" disabled={!leads.datos} onClick={() => setAsigna(libres)}><Icono n="user-round-plus" />Asignar prospecto</Boton> : <Link href="/clientes" className={claseBoton()}><Icono n="contact-round" />Prospectos</Link>}
    </>}>
      <Pestanas etiqueta="Partes de Equipo" activa={ver} opciones={[{ id: "carga", texto: solo ? "Mis cifras" : "Carga", ruta: "/asesores" }, { id: "guardias", texto: "Guardias", ruta: "/asesores?ver=guardias" }, { id: "reparto", texto: `Reparto en vivo ${leads.datos ? espera : ""}`, ruta: "/asesores?ver=reparto" }]} />
      {ver === "guardias" && <Guardias asesores={de.datos ?? []} />}
      {ver === "reparto" && <>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2>Reparto en vivo</h2><p className="muted text-sm">Quién espera, con quién está y cuánto tiempo queda.</p></div><div className="row flex-wrap"><EnVivo /><Link href="/monitor" className={claseBoton()}><Icono n="monitor" t={17} />Pantalla completa</Link></div></div>
        {t.datos && !t.datos.abierto && <p className="nota mb-4">La oficina está cerrada: los relojes están detenidos.</p>}
        <Datos de={leads}>{(xs) => <EnReparto leads={xs} />}</Datos>
      </>}
      {ver === "carga" && <Datos de={de}>{(as) => !as.length ? <Vacio>{solo ? "Su usuario no está ligado a un asesor. Pídalo a su administrador." : "Todavía no hay asesores."}</Vacio>
        : <Datos de={leads}>{() => <>
          {solo ? as.map((a) => <section key={a.id} className="panel max-w-2xl p-6"><h2 className="mb-3">{a.nombre}</h2><Cifras a={a} ls={ls} citas={citas.datos} /></section>)
            : <Carga as={as} ls={ls} citas={citas.datos} libres={libres} alAsignar={(l) => setAsigna([l])} alVer={setVe} />}
          {ls.length >= 5000 && <p className="muted mt-4 text-sm">Los casos se cuentan sobre los 5,000 prospectos más recientes.</p>}
        </>}</Datos>}</Datos>}
      {importa && <Dialogo titulo="Importar de 21Online" alCerrar={() => setImporta(false)}><ImportarDirectorio alCerrar={() => setImporta(false)} /></Dialogo>}
      {asigna && <Ordenar leads={asigna} accion="asignar" alCerrar={() => setAsigna(null)} />}
      {suyo && !edita && (
        <Dialogo titulo={suyo.nombre} alCerrar={() => setVe(null)}>
          {(suyo.foto || suyo.puesto) && <div className="mb-3 flex items-center gap-3">{suyo.foto && <span className="block size-16 flex-none overflow-hidden rounded-full"><Foto p={{ fotoUrl: suyo.foto }} alt="" t={24} /></span>}{suyo.puesto && <span className="muted">{suyo.puesto}</span>}</div>}
          <Cifras a={suyo} ls={ls} citas={citas.datos} />
          <h3 className="mb-1 mt-5">Prospectos a cargo</h3>
          <div className="eq-boxlink">{ls.filter((l) => l.asesorId === suyo.id && !cerrado(l)).slice(0, 20).map((l) => <Link key={l.id} className="eq-line" href={`/clientes/${l.id}`}>{l.cliente} <span className="eq-tiny">{ETAPAS[l.etapa]} <Icono n="chevron-right" t={14} /></span></Link>)}{!ls.some((l) => l.asesorId === suyo.id && !cerrado(l)) && <p className="eq-small">Sin casos abiertos.</p>}</div>
          {suyo.gestion && <Gestion a={suyo} />}
          {configura(yo) && <Boton className="mt-5" onClick={() => setEdita(suyo)}><Icono n="square-pen" t={16} />Editar asesor</Boton>}
        </Dialogo>
      )}
      {edita && <Editar a={edita === "nuevo" ? null : edita} alCerrar={() => { setEdita(null); setVe(null); }} />}
    </Pagina>
  );
}

const PASTILLA: Record<Asesor["estado"], [string, string]> = { ACTIVO: ["eq-green", "Disponible"], PAUSA: ["eq-amber", "En pausa"], APAGADO: ["eq-red", "Apagado"] };
function Estado({ a }: { a: Asesor }) {
  const [clase, texto] = a.estado === "ACTIVO" && !a.recibe ? ["eq-amber", "Sin reparto"] : PASTILLA[a.estado];
  return <span className={`eq-pill ${clase}`}>{texto}</span>;
}
const guardar = (a: Asesor, cambio: Partial<Asesor>) => { const { nombre, telefono, correo, estado, recibe } = { ...a, ...cambio }; return api(`/asesores/${a.id}`, "PUT", { nombre, telefono: telefono ?? "", correo: correo ?? "", estado, recibe }); };
const deHoy = (citas: CitaVista[] | null, id?: number) => citas?.filter((c) => c.cita.estado !== "CANCELADA" && (id === undefined || c.cita.asesorId === id)).length ?? "—";

function Carga({ as, ls, citas, libres, alAsignar, alVer }: { as: Asesor[]; ls: Fila[]; citas: CitaVista[] | null; libres: Fila[]; alAsignar: (l: Fila) => void; alVer: (id: number) => void }) {
  const yo = useYo(), cambia = configura(yo);
  const [filtro, setFiltro] = useState(""), listo = (a: Asesor) => a.estado === "ACTIVO" && a.recibe, max = Math.max(1, ...as.map((a) => a.abiertos));
  const xs = as.filter((a) => !filtro || (filtro === "si") === listo(a)), ya = recientes(ls.filter((l) => l.asesorId !== null && !cerrado(l))).slice(0, 3);
  const cifra = (icono: string, t: string, n: React.ReactNode) => <div><div className="eq-line"><Icono n={icono} /> {t}</div><div className="eq-num">{n}</div></div>;
  return <>
    <div className="panel eq-kpi">
      {cifra("users-round", "Disponibles", <>{as.filter(listo).length}<span>/ {as.length}</span></>)}{cifra("clock-3", "Sin asesor", libres.length)}
      {cifra("messages-square", "Casos abiertos", ls.filter((l) => !cerrado(l)).length)}{cifra("calendar-days", "Visitas de hoy", deHoy(citas))}
    </div>
    <div className={`eq-main ${cambia ? "" : "eq-sinactivo"}`}>
      <section className="panel">
        <div className="eq-line eq-top"><div><h2 className="eq-head">Carga por asesor</h2><p className="eq-small">Cuernavaca · {titular(hoy())}</p></div>
          <Lista className="" aria-label="Disponibilidad" vacia="Todos" opciones={{ si: "Disponibles", no: "No disponibles" }} value={filtro} onChange={(e) => setFiltro(e.target.value)} /></div>
        <div className="eq-grid eq-cols" aria-hidden="true"><span>Asesor</span><span>Abiertos</span><span>Visitas</span><span>Estado</span>{cambia && <span className="eq-end">Activo</span>}</div>
        {xs.map((a) => (
          <div key={a.id} className="eq-grid eq-ag">
            <button type="button" className="eq-name" aria-haspopup="dialog" onClick={() => alVer(a.id)}><Avatar de={a.nombre} className="eq-ava" tono="" />{a.nombre}</button>
            <div className="eq-flow">{a.abiertos}<span className="eq-onlymobile">abiertos</span><div className="eq-meter"><i style={{ width: `${(100 * a.abiertos) / max}%` }} /></div></div>
            <div className="eq-flow">{deHoy(citas, a.id)}<span className="eq-onlymobile">visitas</span></div>
            <div className="eq-status"><Estado a={a} /></div>
            {cambia && <div className="eq-flow eq-end eq-tog"><Palanca a={a} /></div>}
          </div>
        ))}
        {!xs.length && <div className="eq-empty">No hay asesores con este estado.</div>}
        <div className="eq-hint eq-ticket !m-0 border-t border-line"><Icono n="circle-pause" />Pausar a un asesor conserva sus prospectos y detiene las nuevas asignaciones.</div>
      </section>
      <aside className="eq-block eq-side">
        <section className="panel">
          <div className="eq-line eq-top"><h2 className="eq-head">Por asignar</h2><span className="eq-count">{libres.length}</span></div>
          {libres.slice(0, 8).map((l) => <div key={l.id} className="eq-line eq-ticket"><div className="min-w-0"><Link className="eq-current" href={`/clientes/${l.id}`}>{l.cliente}</Link><div className="eq-small">{interes(l)}</div></div>{manda(yo) && <button type="button" className="eq-flow eq-a" aria-label={`Asignar a ${l.cliente}`} onClick={() => alAsignar(l)}>Asignar <Icono n="arrow-right" t={16} /></button>}</div>)}
          {!libres.length && <div className="eq-empty">Todos los prospectos tienen asesor.</div>}
          {libres.length > 8 && <div className="eq-ticket"><Link className="eq-flow eq-a" href="/clientes?vista=lista">Ver los {libres.length} <Icono n="arrow-right" t={16} /></Link></div>}
        </section>
        <section className="panel eq-pad">
          <h2 className="eq-head mb-2">Prospectos asignados</h2>
          {ya.map((l) => <Link key={l.id} className="eq-route" href={`/clientes/${l.id}`}><span className="eq-icon"><Icono n="user-round-check" /></span><span><span className="eq-badge">{l.cliente}</span><span className="eq-tiny">Con {l.asesor}</span></span><Icono n="chevron-right" t={15} /></Link>)}
          {!ya.length && <p className="eq-small">Todavía no hay asignaciones.</p>}
          <Link className="eq-flow eq-a mt-3" href="/clientes">Ver todos <Icono n="arrow-right" t={16} /></Link>
        </section>
      </aside>
    </div>
  </>;
}
function Palanca({ a }: { a: Asesor }) {
  const si = a.estado === "ACTIVO";
  return <Orden role="switch" aria-checked={si} aria-label={`Disponibilidad de ${a.nombre}`} disabled={a.estado === "APAGADO"} title={a.estado === "APAGADO" ? "Está apagado: se cambia al editarlo" : undefined} tono="palanca"
    listo={si ? `${a.nombre} queda en pausa` : `${a.nombre} vuelve a recibir prospectos`} hace={() => guardar(a, { estado: si ? "PAUSA" : "ACTIVO" })} />;
}

function Cifras({ a, ls, citas }: { a: Asesor; ls: Fila[]; citas: CitaVista[] | null }) {
  const yo = useYo(), suyos = ls.filter((l) => l.asesorId === a.id), n = (f: (l: Fila) => boolean) => suyos.filter(f).length;
  const numero = (x: number | string, t: string) => <div className="flex flex-col-reverse rounded-[10px] bg-soft px-3 py-2"><dt className="text-[13px] leading-tight text-muted">{t}</dt><dd className="text-xl font-semibold tabular-nums">{x}</dd></div>;
  return <>
    <p className="flex flex-wrap items-center gap-2 text-sm"><Estado a={a} /><span className="muted break-words">{telefono(a.telefono)}{a.correo && ` · ${a.correo}`}</span></p>
    {!a.recibe && <p className="muted mt-2 text-sm">No recibe prospectos del reparto.</p>}
    {!a.telefono && a.recibe && <p className="mt-2 text-sm font-semibold text-red">Sin teléfono no le llegan avisos.</p>}
    <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {numero(a.recibidosHoy, "recibidos hoy")}{numero(a.abiertos, "abiertos")}{numero(n((l) => l.reparto !== "ATENDIDO" && !cerrado(l)), "por atender")}{numero(deHoy(citas, a.id), "visitas hoy")}
      {numero(n((l) => l.sinResponder > 0), "sin responder")}{numero(n((l) => ["VISITA", "PROPUESTA", "NEGOCIACION"].includes(l.etapa)), "de visita a trato")}{numero(n((l) => l.etapa === "GANADO"), "ganados")}{numero(n((l) => l.etapa === "PERDIDO"), "perdidos")}
    </dl>
    {a.faltas.length > 0 && <ul className="mt-4">{a.faltas.map((f) => (
      <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2 text-sm">
        <span className="min-w-0 flex-1 basis-40"><Etiqueta tono={f.cuenta ? "alerta" : "normal"}>{f.cuenta ? "Falta" : "Aviso, no cuenta"}</Etiqueta> {hora(f.en)}<span className="muted block text-[13px]">{f.motivo}{f.evidencia && `. ${f.evidencia}`}</span></span>
        {configura(yo) && <Orden className="small" listo="Falta quitada" hace={() => api(`/faltas/${f.id}`, "DELETE")}>Quitar</Orden>}
      </li>
    ))}</ul>}
    {a.faltas.length > 0 && configura(yo) && <Formulario className="mt-3" tono="normal" boton="Reiniciar faltas de hoy" listo="Faltas reiniciadas" alEnviar={(f) => api(`/asesores/${a.id}/reiniciar-faltas`, "POST", { texto: valor(f, "motivo") })}>
      <Campo etiqueta="Motivo para reiniciar"><Entrada name="motivo" required minLength={3} maxLength={300} placeholder="Por ejemplo: falló el sistema" /></Campo>
    </Formulario>}
  </>;
}

function Gestion({ a }: { a: Asesor }) {
  const g = a.gestion!, de = useDatos<AsignacionAsesor[]>(`/asesores/${a.id}/asignaciones`);
  const fila = (t: string, x: React.ReactNode) => <><dt className="muted">{t}</dt><dd className="min-w-0 break-words">{x}</dd></>;
  return <>
    <h3 className="mb-1 mt-5">Fichas y 21Online</h3>
    <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-sm">
      {fila("WhatsApp de fichas", g.whatsapp ? `${telefono(g.whatsapp)}, ${g.validado ? "validado" : "sin validar"}` : "Falta")}
      {fila("Fichas de prospectos", g.avisos ? "Encendidas" : "Apagadas")}{fila("Última ficha", g.ultimaFicha ? cuando(g.ultimaFicha) : "Ninguna")}{fila("Guardias", g.haceGuardia ? "Participa" : "No participa")}
      {fila("En 21Online", g.en21 ?? "Sin ligar")}{fila("Última sincronización", g.leido ? cuando(g.leido) : "Nunca")}{g.observaciones && fila("Observaciones", g.observaciones)}
    </dl>
    <h3 className="mb-1 mt-5">Prospectos de Centurionsito</h3>
    <Datos de={de}>{(xs) => xs.length ? <ul className="flex flex-col gap-1 text-sm">{xs.map((x) => <li key={x.caso_id}>{x.cliente}. {x.motivo}. <span className="muted">{x.asignado_en ? `Confirmado en 21Online ${cuando(x.asignado_en)}` : `Sin confirmar en 21Online, ${cuando(x.creado_en)}`}</span></li>)}</ul> : <p className="eq-small">Todavía ninguno.</p>}</Datos>
  </>;
}

function Editar({ a, alCerrar }: { a: Asesor | null; alCerrar: () => void }) {
  const g = a?.gestion, gente = useDatos<{ clave: string; nombre: string }[]>("/asesores/miembros21");
  return (
    <Dialogo titulo={a ? `Editar a ${a.nombre}` : "Agregar asesor"} alCerrar={alCerrar}>
      <Formulario boton="Guardar" listo="Asesor guardado" alListo={alCerrar} alEnviar={(f) => api(a ? `/asesores/${a.id}` : "/asesores", a ? "PUT" : "POST", {
        nombre: valor(f, "nombre"), telefono: valor(f, "telefono"), correo: valor(f, "correo"), estado: valor(f, "estado"), recibe: f.has("recibe"),
        whatsapp: valor(f, "whatsapp"), validado: f.has("validado"), avisos: f.has("avisos"), haceGuardia: f.has("haceGuardia"), observaciones: valor(f, "observaciones"), ...(gente.datos ? { externoId: valor(f, "externoId") } : {}),
      })}>
        <Campo etiqueta="Nombre"><Entrada name="nombre" required maxLength={120} defaultValue={a?.nombre} /></Campo>
        <Campo etiqueta="Teléfono profesional" ayuda="21Online lo actualiza solo."><Entrada name="telefono" type="tel" maxLength={30} defaultValue={a?.telefono ?? ""} /></Campo>
        <Campo etiqueta="Correo"><Entrada name="correo" type="email" maxLength={200} defaultValue={a?.correo ?? ""} /></Campo>
        <Campo etiqueta="Estado"><Lista name="estado" opciones={ESTADOS_ASESOR} defaultValue={a?.estado ?? "ACTIVO"} /></Campo>
        <Interruptor name="recibe" defaultChecked={a?.recibe ?? true}>Activo: trabaja en la oficina y recibe prospectos</Interruptor>
        <Interruptor name="haceGuardia" defaultChecked={g?.haceGuardia ?? true}>Participa en guardias</Interruptor>
        <Campo etiqueta="WhatsApp de notificaciones" ayuda="Aquí le llegan las fichas de sus prospectos. Al cambiarlo hay que volver a validarlo."><Entrada name="whatsapp" type="tel" maxLength={30} defaultValue={g?.whatsapp ?? ""} /></Campo>
        <Interruptor name="validado" defaultChecked={!!g?.validado}>Confirmé que este WhatsApp es suyo</Interruptor>
        <Interruptor name="avisos" defaultChecked={g?.avisos ?? false}>Recibe las fichas de sus prospectos</Interruptor>
        {gente.datos && <Campo etiqueta="Persona en 21Online"><Lista name="externoId" vacia="Sin ligar" opciones={[...(g?.externoId && !gente.datos.some((x) => x.clave === g.externoId) ? [[g.externoId, "Ya no está activa en 21Online"]] : []), ...gente.datos.map((x) => [x.clave, x.nombre])]} defaultValue={g?.externoId ?? ""} /></Campo>}
        <Campo etiqueta="Observaciones"><Area name="observaciones" maxLength={1000} defaultValue={g?.observaciones ?? ""} /></Campo>
      </Formulario>
    </Dialogo>
  );
}
