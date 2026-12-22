"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { iniciales } from "@/lib/formato";
import { useAccion } from "@/lib/usar";
import { Icono } from "./Icono";

const TONOS = { principal: "btn primary", normal: "btn", peligro: "btn peligro", texto: "enlace", palanca: "eq-switch" };
type Tono = keyof typeof TONOS;
export const claseBoton = (tono: Tono = "normal") => TONOS[tono];
export function Boton({ tono, className = "", ...p }: ComponentProps<"button"> & { tono?: Tono }) {
  return <button type="button" {...p} className={`${claseBoton(tono)} ${className}`} />;
}
export const Circulo = ({ icono, t = 19, titulo, className = "", ...p }: Omit<ComponentProps<"button">, "title"> & { icono: string; t?: number; titulo: string }) => (
  <button type="button" title={titulo} aria-label={titulo} {...p} className={`circleBtn ${className}`}><Icono n={icono} t={t} /></button>
);

export function Avatar({ de, id = 0, className = "iAvatar", tono = "t" }: { de: string; id?: number; className?: string; tono?: string }) {
  return <span aria-hidden="true" className={`${className} ${tono}${id % (tono === "t" ? 4 : 5)}`}>{iniciales(de)}</span>;
}

export function Tarjeta({ titulo, accion, className = "", children }: { titulo?: string; accion?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`panel min-w-0 p-4 sm:p-[22px] ${className}`}>
      {titulo && <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="min-w-0 break-words">{titulo}</h2>{accion}</div>}
      {children}
    </section>
  );
}
export function Pagina({ sobre, titulo, nota, accion, className = "", children }: { sobre?: string; titulo: string; nota?: ReactNode; accion?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={`page ${className}`}>
      <div className="pagehead">
        <div className="min-w-0">{sobre && <div className="eyebrow">{sobre}</div>}<h1>{titulo}</h1>{nota && <p className="muted mt-1.5">{nota}</p>}</div>
        {accion && <div className="row flex-wrap">{accion}</div>}
      </div>
      {children}
    </div>
  );
}

export function Etiqueta({ tono = "normal", children }: { tono?: "normal" | "aviso" | "alerta" | "bien" | "prueba"; children: ReactNode }) {
  return <span className={`etq ${tono}`}>{children}</span>;
}
export function Aviso({ children }: { children: ReactNode }) {
  return <div role="alert" className="nota alerta"><Icono n="triangle-alert" /><span className="min-w-0 flex-1">{children}</span></div>;
}
export const Vacio = ({ children }: { children: ReactNode }) => <p className="vacio">{children}</p>;

/** Dice «Cargando…» o el error mientras no haya datos; si los hay, los conserva y solo avisa. */
export function Datos<T>({ de, children }: { de: { datos: T | null; error: string | null; recargar: () => Promise<void> }; children: (d: T) => ReactNode }) {
  return (
    <>
      {de.error && (
        <div role="alert" className="nota alerta my-3">
          <Icono n="triangle-alert" /><span className="min-w-0 flex-1 basis-52">{de.error}{de.datos !== null && " Lo que ve puede estar atrasado."}</span>
          <Boton className="small" onClick={() => void de.recargar()}><Icono n="refresh-cw" t={15} />Reintentar</Boton>
        </div>
      )}
      {de.datos !== null ? children(de.datos) : !de.error && <p role="status" className="vacio">Cargando…</p>}
    </>
  );
}

export function Campo({ etiqueta, ayuda, className = "", children }: { etiqueta: string; ayuda?: string; className?: string; children: ReactNode }) {
  return <label className={`campo ${className}`}><span>{etiqueta}</span>{children}{ayuda && <small>{ayuda}</small>}</label>;
}
export const Entrada = ({ className = "", ...p }: ComponentProps<"input">) => <input autoComplete="off" {...p} className={`entrada ${className}`} />;
export const Area = (p: ComponentProps<"textarea">) => <textarea rows={3} {...p} className={`entrada ${p.className ?? ""}`} />;
export function Lista({ opciones, vacia, ...p }: ComponentProps<"select"> & { opciones: Record<string, string> | string[][]; vacia?: string }) {
  return (
    <select {...p} className={p.className ?? "entrada"}>
      {vacia !== undefined && <option value="">{vacia}</option>}
      {(Array.isArray(opciones) ? opciones : Object.entries(opciones)).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );
}
export function Interruptor({ children, ...p }: ComponentProps<"input"> & { children: ReactNode }) {
  return <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" {...p} className="size-5 flex-none" /><span>{children}</span></label>;
}
export const valor = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Formulario con campos libres (no controlados): un sondeo nunca borra lo que se está escribiendo. */
export function Formulario({ boton, tono = "principal", icono, listo, alEnviar, alListo, children, className = "" }: {
  boton: string; tono?: Tono; icono?: string; listo?: string; alEnviar: (f: FormData) => Promise<unknown>; alListo?: (f: HTMLFormElement) => void; children?: ReactNode; className?: string;
}) {
  const { hacer, ocupado, error } = useAccion();
  return (
    <form className={`flex flex-col gap-4 ${className}`} onSubmit={async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      if (await hacer(() => alEnviar(new FormData(f)))) { if (listo) notificar(listo); alListo?.(f); }
    }}>
      {children}
      {error && <Aviso>{error}</Aviso>}
      <button type="submit" disabled={ocupado} className={claseBoton(tono)}>{icono && <Icono n={icono} t={16} />}{ocupado ? "Un momento…" : boton}</button>
    </form>
  );
}

export function Dialogo({ titulo, alCerrar, children }: { titulo: string; alCerrar: () => void; children: ReactNode }) {
  const caja = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = caja.current; d?.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={caja} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); alCerrar(); }}>
      <div className="jldhead"><h2 id={id}>{titulo}</h2><Circulo icono="x" t={20} titulo="Cerrar" onClick={alCerrar} /></div>
      {children}
    </dialog>
  );
}

/** Botón que ejecuta una orden; si falla, dice por qué ahí mismo. */
export function Orden({ hace, icono, listo, children, ...p }: ComponentProps<typeof Boton> & { hace: () => Promise<unknown>; icono?: string; listo?: string }) {
  const { hacer, ocupado, error } = useAccion();
  return <>
    <Boton {...p} disabled={ocupado || p.disabled} onClick={async () => { if (await hacer(hace) && listo) notificar(listo); }}>{icono && <Icono n={icono} t={16} />}{children && (ocupado ? "Un momento…" : children)}</Boton>
    {error && <div className="col-span-full basis-full"><Aviso>{error}</Aviso></div>}
  </>;
}

type Opcion = { id: string; texto: ReactNode; ruta?: string };
/** Fila de opciones: botones que filtran, o enlaces si cada una tiene su dirección. */
export function Pestanas({ opciones, activa, alElegir, etiqueta, className = "seg" }: { opciones: Opcion[]; activa: string; alElegir?: (id: string) => void; etiqueta: string; className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { // Solo mueve la fila: scrollIntoView arrastraba también la página.
    const c = caja.current, a = c?.querySelector<HTMLElement>("[aria-pressed=true],[aria-current]"); if (c && a) c.scrollLeft += a.getBoundingClientRect().left - c.getBoundingClientRect().left - (c.clientWidth - a.clientWidth) / 2; }, [activa]);
  return (
    <div ref={caja} role="group" aria-label={etiqueta} className={className}>
      {opciones.map((o) => o.ruta
        ? <Link key={o.id} href={o.ruta} scroll={false} aria-current={activa === o.id ? "page" : undefined}>{o.texto}</Link>
        : <button key={o.id} type="button" aria-pressed={activa === o.id} onClick={() => alElegir?.(o.id)}>{o.texto}</button>)}
    </div>
  );
}

let mensaje = "", reloj: ReturnType<typeof setTimeout> | undefined;
const oyentes = new Set<() => void>();
const decir = (t: string) => { mensaje = t; oyentes.forEach((f) => f()); };
/** Aviso breve de que algo quedó guardado. Los errores no van aquí: se muestran junto a lo que falló. */
export function notificar(t: string) { clearTimeout(reloj); decir(t); reloj = setTimeout(() => decir(""), 3500); }
export function Notificacion() {
  const t = useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => mensaje, () => "");
  return <div role="status">{t && <div className="jltoast"><Icono n="check" />{t}</div>}</div>;
}
