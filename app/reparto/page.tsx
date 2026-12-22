"use client";
import Link from "next/link";
import { EnReparto, EnVivo } from "@/componentes/EnReparto";
import { claseBoton, Datos, Pagina } from "@/componentes/ui";
import type { Fila, Tablero } from "@/lib/tipos";
import { useDatos } from "@/lib/usar";

export default function Reparto() {
  const de = useDatos<Fila[]>("/leads"), t = useDatos<Tablero>("/tablero");
  return (
    <Pagina titulo="Reparto" nota="Quién espera, con quién está y cuánto tiempo queda." accion={<div className="flex flex-wrap items-center gap-3"><EnVivo /><Link href="/monitor" className={claseBoton()}>Pantalla completa</Link></div>}>
      {t.datos && !t.datos.abierto && <p className="rounded-xl bg-tarjeta px-4 py-3">La oficina está cerrada: los relojes están detenidos.</p>}
      <Datos de={de}>{(ls) => <EnReparto leads={ls} />}</Datos>
    </Pagina>
  );
}
