"use client";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { Demo } from "@/componentes/Demo";
import { EnReparto, EnVivo } from "@/componentes/EnReparto";
import { claseBoton, Datos } from "@/componentes/ui";
import { enReparto } from "@/lib/embudo";
import { hora } from "@/lib/formato";
import type { Fila, Tablero } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

/** Para la televisión de la oficina: sin teléfonos ni datos privados. */
export default function Monitor() {
  const de = useDatos<Fila[]>("/leads"), t = useDatos<Tablero>("/tablero");
  const [ahora, setAhora] = useState(() => new Date().toISOString());
  useEffect(() => { const x = setInterval(() => setAhora(new Date().toISOString()), 1000); return () => clearInterval(x); }, []);
  return (
    <div style={{ "--navh": "0px" } as CSSProperties}>
      <Demo />
      <main className="flex min-h-dvh flex-col gap-6 p-5 lg:p-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="!text-4xl lg:!text-5xl">Reparto en vivo</h1>
          <div className="flex flex-wrap items-center gap-4"><EnVivo /><span className="text-4xl font-semibold tabular-nums">{hora(ahora)}</span><Link href="/asesores?ver=reparto" className={claseBoton()}>Salir</Link></div>
        </header>
        {t.datos && (
          <p className="flex flex-wrap gap-x-10 gap-y-2 text-2xl text-muted">
            <span><b className="text-ink">{t.datos.llegaron}</b> llegaron hoy</span><span><b className="text-ink">{t.datos.atendidos}</b> {t.datos.medibles !== undefined && t.datos.medibles < t.datos.llegaron ? `de ${t.datos.medibles} con contacto registrado` : "atendidos"}</span>
            {de.datos && <span><b className="text-ink">{enReparto(de.datos).length}</b> esperan</span>}{!t.datos.abierto && <span>Oficina cerrada: relojes detenidos</span>}
          </p>
        )}
        <Datos de={de}>{(ls) => <EnReparto leads={ls} grande />}</Datos>
      </main>
    </div>
  );
}
