"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { sinAsesor } from "@/lib/embudo";
import { diaCorto, dia, hace, hora, hoy, iniciales, interes, masDias, ROLES } from "@/lib/formato";
import { ADMINISTRACION, manda, dirige, esAsesor, publicita, puedeSoltar, puedeVer, SECCIONES } from "@/lib/permisos";
import type { CitaVista, Fila, FilaPiloto, Tablero } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";
import { Demo } from "./Demo";
import { Icono } from "./Icono";
import { useSesion } from "./Sesion";
import { Tema } from "./Tema";
import { Boton, Circulo, Datos, Dialogo, Notificacion, Orden, Pagina, Vacio } from "./ui";

export function Marco({ children }: { children: ReactNode }) {
  const ruta = usePathname(), { yo, salir } = useSesion();
  const [abre, setAbre] = useState<"menu" | "pendientes" | null>(null);
  const enMarco = ruta !== "/monitor", suyo = enMarco && !publicita(yo), ir = useRouter(), aPropiedades = publicita(yo) && ruta === "/";
  useEffect(() => { if (aPropiedades) ir.replace("/propiedades?ver=enlaces"); }, [aPropiedades, ir]);
  const leads = useDatos<Fila[]>(suyo ? "/leads" : null), t = useDatos<Tablero>(suyo ? "/tablero" : null), ia = useDatos<FilaPiloto[]>(suyo && esAsesor(yo) ? "/piloto/casos" : null), { recargar } = ia;
  useEffect(() => { if (!esAsesor(yo)) return; const x = setInterval(() => void recargar(), 60000); return () => clearInterval(x); }, [yo, recargar]);
  if (!enMarco) return <>{children}<Notificacion /></>;
  const activa = (r: string) => (r === "/" ? ruta === "/" : ruta.startsWith(r));
  const cerrar = () => setAbre(null);
  const suyas = SECCIONES.filter((s) => !s.ve || s.ve(yo)), ls = leads.datos ?? [];
  const nuevos = ia.datos?.filter((x) => x.nuevo).length ?? 0, porResponder = ls.filter((l) => l.sinResponder > 0).length;
  const sueltos = manda(yo) ? ls.filter(sinAsesor) : [], mios = ls.filter((l) => puedeSoltar(yo, l));
  const hay = (t.datos?.alertas.length ?? 0) + sueltos.length + mios.length > 0;
  return (
    <div style={{ "--demoh": yo.demo ? "49px" : "0px" } as CSSProperties}>
      <a href="#contenido" className="salta">Ir al contenido</a>
      <header className="jlhead">
        <Circulo className="jlmobile" icono="menu" t={22} titulo="Abrir menú" aria-haspopup="dialog" onClick={() => setAbre("menu")} />
        <Link href="/" className="jlbrand" aria-label="Ir a Inicio"><Image src="/logo.png" alt="CENTURY 21 JL Prime" width={1200} height={316} priority unoptimized /></Link>
        <nav className="jlmenu" aria-label="Secciones">
          {suyas.map((s) => (
            <Link key={s.ruta} href={s.ruta} className={`jltab ${activa(s.ruta) ? "active" : ""}`} aria-current={activa(s.ruta) ? "page" : undefined}>
              <Icono n={s.icono} t={17} />{s.nombre}{s.ruta === "/bandeja" && porResponder > 0 && <sup title="Sin responder">{porResponder}<span className="sr-only"> sin responder</span></sup>}{s.ruta === "/centurionsito" && nuevos > 0 && <sup title="Nuevos">{nuevos}<span className="sr-only"> nuevos</span></sup>}
            </Link>
          ))}
        </nav>
        <div className="jltools">
          <Tema />
          {!publicita(yo) && <Circulo className={hay ? "jlbell" : ""} icono="bell" titulo={hay ? "Pendientes: hay por revisar" : "Pendientes"} aria-haspopup="dialog" onClick={() => setAbre("pendientes")} />}
          <button type="button" className="jlidentity" aria-label={`Menú y opciones de ${yo.nombre}`} aria-haspopup="dialog" onClick={() => setAbre("menu")}>
            <span className="jlavatar" aria-hidden="true">{iniciales(yo.nombre)}</span><span><strong>{yo.nombre}</strong><small>{ROLES[yo.rol]}{yo.demo && " · Demo"}</small></span><Icono n="chevron-down" t={15} />
          </button>
        </div>
      </header>
      <Demo />
      <main id="contenido" tabIndex={-1}>{aPropiedades ? null : puedeVer(ruta, yo) ? children : <Pagina titulo="Sin permiso"><Vacio>No tiene permiso para ver esta página.</Vacio></Pagina>}</main>
      {abre === "menu" && (
        <Dialogo titulo={yo.nombre} alCerrar={cerrar}>
          <p className="muted -mt-3 mb-3 break-words text-sm">{ROLES[yo.rol]}{!yo.demo && ` · ${yo.correo}`}</p>
          <nav className="jlviews" aria-label="Todas las secciones">
            {suyas.map((s) => <Link key={s.ruta} href={s.ruta} onClick={cerrar} className={activa(s.ruta) ? "active" : ""} aria-current={activa(s.ruta) ? "page" : undefined}><Icono n={s.icono} />{s.nombre}<Icono n="chevron-right" t={16} /></Link>)}
            <h3>Administración y cuenta</h3>
            {ADMINISTRACION.filter((s) => !s.ve || s.ve(yo)).map((s) => s.aparte ? <a key={s.ruta} href={s.ruta} target="_blank" rel="noopener" onClick={cerrar}><Icono n={s.icono} />{s.nombre}<span className="sr-only"> (se abre en otra pestaña)</span><Icono n="arrow-up-right" t={16} /></a> : <Link key={s.ruta} href={s.ruta} onClick={cerrar}><Icono n={s.icono} />{s.nombre}<Icono n="chevron-right" t={16} /></Link>)}
          </nav>
          <div className="mt-3 flex flex-col gap-2"><Orden tono="peligro" icono="log-out" hace={salir}>Salir</Orden></div>
        </Dialogo>
      )}
      {abre === "pendientes" && <Pendientes sueltos={sueltos} mios={mios} leads={leads} t={t} alCerrar={cerrar} />}
      <Notificacion />
    </div>
  );
}

function Pendientes({ sueltos, mios, leads, t, alCerrar }: { sueltos: Fila[]; mios: Fila[]; leads: ReturnType<typeof useDatos<Fila[]>>; t: ReturnType<typeof useDatos<Tablero>>; alCerrar: () => void }) {
  const { yo } = useSesion(), citas = useDatos<CitaVista[]>(`/citas?desde=${hoy()}&hasta=${masDias(hoy(), 6)}`);
  const [todos, setTodos] = useState(false);
  const fila = (k: string, a: string, icono: string, titulo: string, detalle: string) => <Link key={k} href={a} onClick={alCerrar}><Icono n={icono} /><div className="min-w-0 break-words">{titulo}<span>{detalle}</span></div><Icono n="chevron-right" /></Link>;
  return (
    <Dialogo titulo="Pendientes" alCerrar={alCerrar}>
      <Datos de={leads}>{() => <Datos de={t}>{(x) => <Datos de={citas}>{(cs) => {
        const xs = [
          ...mios.map((l) => fila(`m${l.id}`, `/bandeja?cliente=${l.id}`, "message-circle-more", l.cliente, l.reparto === "AVISADO" ? "Falta que lo acepte" : "Falta que le escriba")),
          ...cs.filter((c) => c.cita.estado === "PROPUESTA").map((c) => fila(`c${c.cita.id}`, `/agenda?cita=${c.cita.id}&cliente=${c.cita.leadId}`, "calendar-clock", `${c.cliente} · ${dia(c.cita.inicio) === hoy() ? "hoy" : diaCorto(dia(c.cita.inicio))}, ${hora(c.cita.inicio)}`, "Visita por confirmar")),
          ...sueltos.map((l) => fila(`s${l.id}`, `/clientes/${l.id}`, "user-round-plus", l.cliente, `Sin asesor · ${interes(l)}`)),
          ...x.alertas.map((a) => fila(`a${a.id}`, a.leadId ? `/clientes/${a.leadId}` : "/#alertas", a.urgente ? "triangle-alert" : "info", a.texto, hace(a.en))),
        ];
        return <div className="jlalert">
          {todos ? xs : xs.slice(0, 8)}
          {xs.length > 8 && !todos && <Boton onClick={() => setTodos(true)}>Ver los {xs.length}</Boton>}
          {!xs.length && <Vacio>No hay nada pendiente.</Vacio>}
          {dirige(yo) && <Link href="/inteligencia" onClick={alCerrar}><Icono n="sparkles" />Consultar a la IA de Dirección<Icono n="arrow-right" /></Link>}
        </div>;
      }}</Datos>}</Datos>}</Datos>
    </Dialogo>
  );
}
