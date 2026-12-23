"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Dinero } from "@/componentes/Cliente";
import { Icono } from "@/componentes/Icono";
import { hayMarcas, Marcas } from "@/componentes/Marcas";
import { useYo } from "@/componentes/Sesion";
import { Area, Avatar, Boton, Campo, Datos, Dialogo, Entrada, Etiqueta, Formulario, Lista, valor } from "@/componentes/ui";
import { api } from "@/lib/api";
import { actividad, cerrado, enEtapa, grupo, GRUPOS, recientes, TABLERO } from "@/lib/embudo";
import { filtrar, SIN_FILTRO, type Filtro } from "@/lib/filtros";
import { CANALES, ETAPAS, hace, interes, momento, nombre, OPERACION, REPARTO, telefono, TIPOS } from "@/lib/formato";
import { manda } from "@/lib/permisos";
import type { Fila } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Pagina_() { return <Suspense><Prospectos /></Suspense>; }

function Prospectos() {
  const yo = useYo(), url = useSearchParams(), de = useDatos<Fila[]>("/leads?todos=true");
  const lista = url.get("vista") === "lista", etapa = url.get("etapa") ?? "", nuevo = url.get("nuevo") === "1" && manda(yo);
  const [f, setF] = useState<Omit<Filtro, "etapa">>(SIN_FILTRO), pon = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  // La dirección se cambia al instante: dos toques seguidos no se pisan. Vista y etapa viven en la dirección: se pueden compartir y sobreviven al botón de regresar.
  const mover = (c: Record<string, string>) => { const p = new URLSearchParams(window.location.search); for (const [k, v] of Object.entries(c)) if (v) p.set(k, v); else p.delete(k); window.history.replaceState(null, "", `/clientes${p.size ? `?${p}` : ""}`); };
  const todos = de.datos ?? [], base = filtrar(todos, { ...f, etapa: "" }), xs = recientes(base.filter((l) => enEtapa(l, etapa)));
  const asesores = [...new Map(todos.filter((l) => l.asesorId).map((l) => [String(l.asesorId), l.asesor ?? ""])).entries()].sort((a, b) => a[1].localeCompare(b[1], "es"));
  const hay = !!(f.q || f.asesor || f.tipo || f.reparto || etapa), limpiar = () => { setF(SIN_FILTRO); mover({ etapa: "" }); };
  const pestana = (id: string, t: string) => <button key={id} type="button" aria-pressed={etapa === id} onClick={() => mover({ etapa: id })}>{t} <span>{base.filter((l) => enEtapa(l, id)).length}</span></button>;
  const suelta = GRUPOS.find((g) => g.id === etapa && !(etapa in ETAPAS)); // llegó un enlace que junta varias etapas
  return (
    <div className="pr-shell">
      <div className="pr-between pr-mainhead">
        <div><div className="eyebrow">Operación comercial</div><h1>Prospectos</h1></div>
        <div className="row flex-wrap">
          <div className="pr-view" role="group" aria-label="Vista de prospectos">
            <button type="button" aria-pressed={!lista} onClick={() => mover({ vista: "" })}><Icono n="columns-3" />Tablero</button>
            <button type="button" aria-pressed={lista} onClick={() => mover({ vista: "lista" })}><Icono n="rows-3" />Lista</button>
          </div>
          {manda(yo) && <Boton tono="principal" onClick={() => mover({ nuevo: "1" })}><Icono n="user-round-plus" t={17} />Agregar prospecto</Boton>}
        </div>
      </div>
      <div className="pr-tools">
        <label className="pr-search"><Icono n="search" /><input type="search" aria-label="Buscar por nombre, teléfono, zona o propiedad" placeholder="Nombre, teléfono o zona" value={f.q} onChange={pon("q")} /></label>
        {yo.rol !== "ASESOR" && <label className="pr-filter"><Icono n="users-round" /><Lista className="" aria-label="Asesor" vacia="Todos los asesores" opciones={[["ninguno", "Sin asignar"], ...asesores]} value={f.asesor} onChange={pon("asesor")} /><Icono n="chevron-down" /></label>}
        <label className="pr-filter"><Icono n="house" /><Lista className="" aria-label="Operación" vacia="Operación" opciones={OPERACION} value={f.tipo} onChange={pon("tipo")} /><Icono n="chevron-down" /></label>
        <label className="pr-filter"><Icono n="history" /><Lista className="" aria-label="Reparto" vacia="Reparto" opciones={REPARTO} value={f.reparto} onChange={pon("reparto")} /><Icono n="chevron-down" /></label>
        {hay && <button type="button" className="pr-clear" onClick={limpiar}>Limpiar</button>}
        <span className="pr-count" role="status">{xs.length} de {todos.length} prospectos</span>
      </div>
      <Datos de={de}>{() => <>
        <div className="pr-tabs" role="group" aria-label="Etapa">
          {pestana("", "Todos")}{TABLERO.map((c) => pestana(c.id, c.nombre))}{suelta && pestana(etapa, suelta.nombre)}
        </div>
        {todos.length >= 5000 && <p className="muted mb-4 text-sm">Se muestran los 5,000 prospectos más recientes.</p>}
        {!xs.length ? <div className="pr-empty">{todos.length ? <>No encontramos prospectos con esos filtros. <button type="button" className="pr-clear" onClick={limpiar}>Ver todos</button></> : "Todavía no hay prospectos. Aparecerán aquí cuando escriban o cuando los agregue."}</div>
          : lista ? <Renglones xs={xs} /> : <Columnas xs={xs} etapa={etapa} />}
      </>}</Datos>
      {nuevo && <Nuevo alCerrar={() => mover({ nuevo: "" })} />}
    </div>
  );
}

const Asesor = ({ l }: { l: Fila }) => (l.asesor ? <span className="pr-agent"><Avatar de={l.asesor} id={3} className="pr-avatar" tono="pr-tone" />{l.asesor}{!l.asesorId && " (21Online)"}</span> : <span className="pr-agent pr-open"><Icono n="user-round-plus" />Sin asignar</span>);
function Senas({ l }: { l: Fila }) {
  const yo = useYo(), espera = l.reparto !== "ATENDIDO" && !cerrado(l);
  if (!espera && !hayMarcas(l, yo.demo)) return null;
  return <span className="pr-tags flex">{espera && <Etiqueta tono="aviso">{REPARTO[l.reparto]}</Etiqueta>}<Marcas l={l} /></span>;
}

const TOPE = 40;
function Columnas({ xs, etapa }: { xs: Fila[]; etapa: string }) {
  const cols = etapa ? TABLERO.filter((c) => c.id === etapa || GRUPOS.some((g) => g.id === etapa && g.etapas.includes(c.id))) : TABLERO;
  return (
    <div className={`pr-board ${etapa ? "pr-focus" : ""}`} tabIndex={0} role="region" aria-label="Tablero por etapa">
      {cols.map((c) => {
        const suyos = xs.filter((l) => l.etapa === c.id);
        return (
          <section key={c.id} className="pr-track" aria-label={c.nombre} style={{ "--pr-key": c.color } as React.CSSProperties}>
            <div className="pr-trackhead"><h2>{c.nombre}</h2><span>{suyos.length}</span></div>
            {suyos.slice(0, TOPE).map((l) => (
              <Link key={l.id} href={`/clientes/${l.id}`} className="pr-card">
                <span className="pr-name"><Avatar de={l.cliente} id={l.id} className="pr-avatar" tono="pr-tone" /><span>{l.cliente}</span><Icono n="chevron-right" /></span>
                {l.telefono && <span className="pr-caption"><Icono n="message-circle" /> {telefono(l.telefono)}</span>}
                {l.propiedad ? <span className="pr-caption"><Icono n="house" /> {l.propiedad}</span> : (l.tipo !== "SIN_TIPO" || l.zona) && <span className="pr-caption"><Icono n="map-pin" /> {interes(l)}</span>}
                {l.presupuesto !== null && <span className="pr-amount"><Dinero n={l.presupuesto} /></span>}
                <span className="pr-tags flex"><Etiqueta>{l.origen && l.canal === "PORTAL" ? l.origen : nombre(CANALES, l.canal)}</Etiqueta></span>
                <Senas l={l} />
                <span className="pr-cardfoot"><Asesor l={l} /><time dateTime={actividad(l)}>{l.ultimoEn ? hace(l.ultimoEn) : "Sin seguimiento"}</time></span>
              </Link>
            ))}
            {!suyos.length && <div className="pr-empty">Sin prospectos</div>}
            {suyos.length > TOPE && <Link className="enlace px-2" href={`/clientes?vista=lista&etapa=${c.id}`}>Ver los {suyos.length}</Link>}
          </section>
        );
      })}
    </div>
  );
}

function Renglones({ xs }: { xs: Fila[] }) {
  const [limite, setLimite] = useState(60);
  return <>
    <div className="panel pr-sheet">
      <div className="pr-trow pr-thead" aria-hidden="true"><span>Prospecto</span><span>Interés</span><span>Presupuesto</span><span>Etapa</span><span>Asesor</span><span>Último mensaje</span></div>
      {xs.slice(0, limite).map((l) => (
        <Link key={l.id} href={`/clientes/${l.id}`} className="pr-trow">
          <span className="pr-name"><Avatar de={l.cliente} id={l.id} className="pr-avatar" tono="pr-tone" /><span className="min-w-0">{l.cliente}<Senas l={l} /></span></span>
          <span className="pr-location">{interes(l)}</span><span className="pr-estimate"><Dinero n={l.presupuesto} /></span>
          <span className="pr-status"><i style={{ background: grupo(l.etapa).color }} />{ETAPAS[l.etapa]}</span><Asesor l={l} /><time dateTime={actividad(l)}>{momento(actividad(l))}</time><Icono n="chevron-right" />
        </Link>
      ))}
    </div>
    {xs.length > limite && <Boton className="mt-4" onClick={() => setLimite(limite + 60)}>Mostrar más</Boton>}
  </>;
}

function Nuevo({ alCerrar }: { alCerrar: () => void }) {
  const ir = useRouter();
  const sin = (m: Record<string, string>, k: string) => Object.entries(m).filter(([x]) => x !== k);
  return (
    <Dialogo titulo="Agregar prospecto" alCerrar={alCerrar}>
      <Formulario boton="Agregar" listo="Prospecto registrado" alEnviar={async (f) => {
        if (!valor(f, "telefono") && !valor(f, "correo")) throw new Error("Escriba un teléfono o un correo");
        const x = Object.fromEntries(["nombre", "telefono", "correo", "canal", "tipo", "clave", "texto"].map((k) => [k, valor(f, k)]));
        const { id } = await api<{ id: number }>("/leads", "POST", x);
        ir.push(`/clientes/${id}`);
      }}>
        <Campo etiqueta="Nombre"><Entrada name="nombre" required maxLength={120} /></Campo>
        <Campo etiqueta="Teléfono" ayuda="10 dígitos. Si ya existe, se abre su mismo expediente."><Entrada name="telefono" type="tel" maxLength={30} /></Campo>
        <Campo etiqueta="Correo"><Entrada name="correo" type="email" maxLength={200} /></Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta="¿Por dónde llegó?"><Lista name="canal" required vacia="Elija…" opciones={sin(CANALES, "WHATSAPP")} /></Campo>
          <Campo etiqueta="Busca"><Lista name="tipo" vacia={nombre(TIPOS, "SIN_TIPO")} opciones={sin(TIPOS, "SIN_TIPO")} /></Campo>
        </div>
        <Campo etiqueta="Clave de la propiedad" ayuda="Si preguntó por una del inventario."><Entrada name="clave" maxLength={40} /></Campo>
        <Campo etiqueta="Qué dijo"><Area name="texto" maxLength={2000} /></Campo>
      </Formulario>
    </Dialogo>
  );
}
