"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Chat } from "@/componentes/Chat";
import { Dinero, puedeVisitar, Ventanas, type Ventana } from "@/componentes/Cliente";
import { Icono } from "@/componentes/Icono";
import { hayMarcas, Marcas } from "@/componentes/Marcas";
import { Foto, Medidas, usePropiedades, VerPropiedad } from "@/componentes/Propiedad";
import { useYo } from "@/componentes/Sesion";
import { Avatar, Boton, Datos, Vacio } from "@/componentes/ui";
import { abierta, estadoCita } from "@/componentes/Visita";
import { cerrado, recientes, sinAsesor } from "@/lib/embudo";
import { filtrar, SIN_FILTRO } from "@/lib/filtros";
import { cuando, dinero, ETAPAS, momento, nombre, OPERACION, telefono } from "@/lib/formato";
import { manda, opera } from "@/lib/permisos";
import type { Detalle, Fila, Propiedad } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Pagina_() { return <Suspense><Bandeja /></Suspense>; }

const VER = { todas: () => true, responder: (l: Fila) => l.sinResponder > 0, libres: sinAsesor };
function Bandeja() {
  const yo = useYo(), pide = Number(useSearchParams().get("cliente")) || null, de = useDatos<Fila[]>("/leads");
  const [q, setQ] = useState(""), [ver, setVer] = useState<keyof typeof VER>("todas"), [limite, setLimite] = useState(60);
  // En pantalla ancha se abre la más reciente. Se queda fija: un mensaje nuevo de otro no cambia la conversación que se está leyendo.
  const [primera, setPrimera] = useState<number | null>(null), todos = de.datos ?? [];
  if (primera === null && todos.length) setPrimera(recientes(todos)[0].id);
  const id = pide ?? primera, d = useDatos<Detalle>(id ? `/leads/${id}` : null);
  const xs = recientes(filtrar(todos, { ...SIN_FILTRO, q })).filter(VER[ver]), porResponder = todos.filter(VER.responder).length;
  const pestana = (k: keyof typeof VER, t: string) => <button type="button" aria-pressed={ver === k} className={ver === k ? "chosen" : ""} onClick={() => setVer(k)}>{t}</button>;
  return (
    <div className={`inbox ${pide ? "" : "iShowList"}`}>
      <h1 className="sr-only">Conversaciones</h1>
      <aside className="il" aria-label="Lista de conversaciones">
        <div className="ilTitle"><h2>Conversaciones</h2>{manda(yo) && <Link className="circleBtn" href="/clientes?nuevo=1" title="Agregar prospecto" aria-label="Agregar prospecto"><Icono n="square-pen" t={19} /></Link>}</div>
        <div className="iFind"><Icono n="search" t={17} /><input type="search" aria-label="Buscar conversación" placeholder="Buscar por nombre o teléfono" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="iTabBar" role="group" aria-label="Qué conversaciones ver">{pestana("todas", "Todas")}{pestana("responder", `Sin responder ${porResponder}`)}{pestana("libres", "Sin asignar")}</div>
        <div id="ilContacts">
          <Datos de={de}>{() => <>
            {xs.slice(0, limite).map((l) => (
              <Link key={l.id} href={`/bandeja?cliente=${l.id}`} scroll={false} className={`iLead ${l.id === id ? "active" : ""}`} aria-current={l.id === id ? "true" : undefined}>
                <Avatar de={l.cliente} id={l.id} />
                <div>
                  <div className="iRow"><b>{l.cliente}</b><time dateTime={l.ultimoEn ?? l.llegoEn}>{momento(l.ultimoEn ?? l.llegoEn)}</time></div>
                  <div className="iRow"><span>{l.ultimoTexto ? `${l.ultimoAutor === "CLIENTE" ? "" : l.ultimoAutor === "BOT" ? "Agente: " : "Oficina: "}${l.ultimoTexto}` : "Sin mensajes"}</span>{l.sinResponder > 0 && <em aria-label={`${l.sinResponder} sin responder`}>{l.sinResponder}</em>}</div>
                  {hayMarcas(l, yo.demo) && <div className="mt-1.5 flex flex-wrap gap-1.5"><Marcas l={l} /></div>}
                </div>
              </Link>
            ))}
            {!xs.length && <p className="muted p-6">{todos.length ? "Sin conversaciones para este filtro." : "Todavía no hay conversaciones."}</p>}
            {xs.length > limite && <div className="p-4"><Boton className="w-full" onClick={() => setLimite(limite + 60)}>Mostrar más</Boton></div>}
          </>}</Datos>
        </div>
      </aside>
      {d.datos ? <><Chat key={id} d={d.datos} aviso={d.error} alReintentar={() => void d.recargar()} /><Perfil key={`p${id}`} d={d.datos} /></>
        : <section className="iChat p-6">{id ? <><Link href="/bandeja" className="iMobile enlace"><Icono n="chevron-left" />Conversaciones</Link><Datos de={d}>{() => null}</Datos></> : de.datos && <Vacio>Las conversaciones aparecerán aquí cuando alguien escriba.</Vacio>}</section>}
    </div>
  );
}

function Perfil({ d }: { d: Detalle }) {
  const yo = useYo(), l = d.lead, ps = usePropiedades(), p = ps.datos?.find((x) => x.id === l.propiedadId);
  const [ventana, abrir] = useState<Ventana>(null), [ve, setVe] = useState<Propiedad | null>(null);
  const v = d.citas.find(abierta), dato = (t: string, x: React.ReactNode) => <div className="iInfo"><span>{t}</span>{x}</div>;
  return (
    <aside className="ir" aria-label="Ficha del prospecto">
      <div className="irTitle"><h2>Ficha del prospecto</h2><Link className="circleBtn" href={`/clientes/${l.id}`} title="Abrir ficha completa" aria-label="Abrir ficha completa"><Icono n="square-arrow-out-up-right" /></Link></div>
      <section>
        {dato("Etapa", opera(yo) ? <button type="button" className="iStage" onClick={() => abrir("etapa:")}>{ETAPAS[l.etapa]} <Icono n="chevron-right" t={14} /></button> : <span className="iStage">{ETAPAS[l.etapa]}</span>)}
        {dato("Asesor", manda(yo) && !cerrado(l) ? <button type="button" onClick={() => abrir("asignar")}>{l.asesor ? <><Avatar de={l.asesor} id={3} />{l.asesor}</> : "Asignar asesor"}</button> : <span>{l.asesor ?? "Sin asignar"}</span>)}
        {dato("Operación", <span>{nombre(OPERACION, l.tipo)}</span>)}
        {dato("Presupuesto", <span><Dinero n={l.presupuesto} /></span>)}
        {dato("Zona de interés", <span>{l.zona ?? "Por definir"}</span>)}
        {dato("Teléfono", <span>{telefono(l.telefono)}</span>)}
        {v && dato(estadoCita(v), <span>{cuando(v.inicio)}</span>)}
      </section>
      {(p || l.propiedad) && <section>
        <h3>Propiedad de interés</h3>
        {p ? <>
          <button type="button" className="iHouse" aria-label={`Ver ${p.titulo}`} onClick={() => setVe(p)}><Foto p={p} alt="" /><span className="rotulo">ID {p.clave}</span></button>
          <h3>{p.titulo}</h3><p>{p.tipo} · {p.zona}</p><div className="iPrice">{dinero(p.precio)} <small>{p.moneda}{p.operacion === "RENTA" && " / mes"}</small></div><Medidas p={p} corto className="iSpecs" />
        </> : <p>{l.propiedad}</p>}
      </section>}
      {opera(yo) && <section>
        {v ? <Boton onClick={() => abrir("visitas")}><Icono n="calendar-days" t={17} />{v.estado === "PROPUESTA" ? "Confirmar visita" : "Ver visita"}</Boton>
          : puedeVisitar(l) && <Boton onClick={() => abrir("visita")}><Icono n="calendar-days" t={17} />Proponer visita</Boton>}
        <Boton onClick={() => abrir("nota")}><Icono n="notebook-pen" t={17} />Agregar nota</Boton>
      </section>}
      <Ventanas l={l} citas={d.citas} abre={ventana} abrir={abrir} />
      {ve && <VerPropiedad p={ve} alCerrar={() => setVe(null)} />}
    </aside>
  );
}
