"use client";
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { useAccion } from "@/lib/usar";

const TONOS = {
  oro: "bg-marca text-black hover:brightness-110", normal: "bg-alta text-texto hover:brightness-125",
  peligro: "bg-alerta text-alerta-texto hover:brightness-110", texto: "text-oro hover:underline",
};
type Tono = keyof typeof TONOS;
export const claseBoton = (tono: Tono = "normal") =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-base font-bold disabled:opacity-50 ${TONOS[tono]}`;
export function Boton({ tono, className = "", ...p }: ComponentProps<"button"> & { tono?: Tono }) {
  return <button type="button" {...p} className={`${claseBoton(tono)} ${className}`} />;
}

export function Tarjeta({ titulo, accion, className = "", children }: { titulo?: string; accion?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`min-w-0 rounded-[20px] bg-tarjeta p-4 sm:p-5 ${className}`}>
      {titulo && <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2>{titulo}</h2>{accion}</div>}
      {children}
    </section>
  );
}
export function Pagina({ titulo, nota, accion, children }: { titulo: string; nota?: ReactNode; accion?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0"><h1 className="text-[34px] leading-tight lg:text-[42px]">{titulo}</h1>{nota && <p className="text-suave">{nota}</p>}</div>
        {accion}
      </header>
      {children}
    </div>
  );
}

const COLORES = { normal: "bg-alta text-texto", oro: "bg-marca text-black", alerta: "bg-alerta text-alerta-texto", bien: "bg-bien text-bien-texto", prueba: "border border-dashed border-oro text-oro" };
export function Etiqueta({ tono = "normal", children }: { tono?: keyof typeof COLORES; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-sm font-bold ${COLORES[tono]}`}>{children}</span>;
}
export function Aviso({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-xl bg-alerta px-4 py-3 text-base text-alerta-texto">{children}</p>;
}
export const Vacio = ({ children }: { children: ReactNode }) => <p className="py-4 text-suave">{children}</p>;

/** Muestra «Cargando…» o el error mientras no haya datos; si los hay, los conserva y solo avisa. */
export function Datos<T>({ de, children }: { de: { datos: T | null; error: string | null }; children: (d: T) => ReactNode }) {
  return (
    <>
      {de.error && <Aviso>{de.error}{de.datos !== null && " Lo que ves puede estar atrasado."}</Aviso>}
      {de.datos !== null ? children(de.datos) : !de.error && <p role="status" className="py-4 text-suave">Cargando…</p>}
    </>
  );
}

export function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: ReactNode }) {
  return <label className="block min-w-0"><span className="mb-1.5 block text-[15px] font-bold">{etiqueta}</span>{children}{ayuda && <span className="mt-1 block text-[15px] text-suave">{ayuda}</span>}</label>;
}
export const Entrada = ({ className = "", ...p }: ComponentProps<"input">) => <input autoComplete="off" {...p} className={`entrada ${className}`} />;
export const Area = (p: ComponentProps<"textarea">) => <textarea rows={3} {...p} className={`entrada ${p.className ?? ""}`} />;
export function Lista({ opciones, vacia, ...p }: ComponentProps<"select"> & { opciones: Record<string, string> | string[][]; vacia?: string }) {
  return (
    <select {...p} className={`entrada ${p.className ?? ""}`}>
      {vacia !== undefined && <option value="">{vacia}</option>}
      {(Array.isArray(opciones) ? opciones : Object.entries(opciones)).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );
}
export function Interruptor({ children, ...p }: ComponentProps<"input"> & { children: ReactNode }) {
  return <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" {...p} className="size-6 flex-none accent-marca" /><span>{children}</span></label>;
}
export const valor = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Formulario con campos libres (no controlados): un sondeo nunca borra lo que se está escribiendo. */
export function Formulario({ boton, tono = "oro", alEnviar, alListo, children, className = "" }: {
  boton: string; tono?: Tono; alEnviar: (f: FormData) => Promise<unknown>; alListo?: (f: HTMLFormElement) => void; children?: ReactNode; className?: string;
}) {
  const { hacer, ocupado, error } = useAccion();
  return (
    <form className={`flex flex-col gap-4 ${className}`} onSubmit={async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      if (await hacer(() => alEnviar(new FormData(f)))) alListo?.(f);
    }}>
      {children}
      {error && <Aviso>{error}</Aviso>}
      <button type="submit" disabled={ocupado} className={claseBoton(tono)}>{ocupado ? "Un momento…" : boton}</button>
    </form>
  );
}

export function Dialogo({ titulo, alCerrar, children }: { titulo: string; alCerrar: () => void; children: ReactNode }) {
  const caja = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = caja.current; d?.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={caja} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); alCerrar(); }}
      className="m-auto max-h-[92dvh] w-[min(520px,calc(100%-24px))] overflow-y-auto rounded-3xl bg-tarjeta p-5 text-texto backdrop:bg-black/70 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 id={id} className="pt-2">{titulo}</h2>
        <Boton tono="texto" onClick={alCerrar}>Cerrar</Boton>
      </div>
      {children}
    </dialog>
  );
}

/** Botón que ejecuta una orden; si falla, dice por qué ahí mismo. */
export function Orden({ hace, children, ...p }: ComponentProps<typeof Boton> & { hace: () => Promise<unknown> }) {
  const { hacer, ocupado, error } = useAccion();
  return <>
    <Boton {...p} disabled={ocupado || p.disabled} onClick={() => hacer(hace)}>{ocupado ? "Un momento…" : children}</Boton>
    {error && <div className="col-span-full basis-full"><Aviso>{error}</Aviso></div>}
  </>;
}
export function Pestanas({ opciones, activa, alElegir, etiqueta }: { opciones: [string, string][]; activa: string; alElegir: (id: string) => void; etiqueta: string }) {
  const elegida = useRef<HTMLButtonElement>(null);
  useEffect(() => { elegida.current?.scrollIntoView({ block: "nearest", inline: "center" }); }, [activa]);
  return (
    <div role="group" aria-label={etiqueta} className="flex gap-1 overflow-x-auto rounded-2xl bg-tarjeta p-1">
      {opciones.map(([id, t]) => (
        <button key={id} ref={activa === id ? elegida : undefined} type="button" aria-pressed={activa === id} onClick={() => alElegir(id)}
          className={`min-h-11 flex-1 whitespace-nowrap rounded-xl px-3 text-base font-bold ${activa === id ? "bg-alta text-texto" : "text-suave"}`}>{t}</button>
      ))}
    </div>
  );
}
