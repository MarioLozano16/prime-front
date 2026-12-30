"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useSesion } from "@/componentes/Sesion";
import { claseBoton, Orden, Pagina } from "@/componentes/ui";
import { captura } from "@/lib/permisos";

/** La televisión llega aquí cuando no hay sesión. Al entrar, regresa sola a la pantalla. */
export default function EntrarTv() {
  const { yo, salir } = useSesion(), puede = captura(yo);
  useEffect(() => { if (puede) location.replace("/tv"); }, [puede]);
  return <main className="p-5 lg:p-8"><Pagina titulo="Pantalla TV">{puede ? <p role="status" className="muted">Abriendo la pantalla…</p>
    : <><p className="mb-4">Esta cuenta no puede ver la pantalla. Entren con una cuenta de Dirección, Administración u Oficina.</p><div className="flex flex-wrap gap-2"><Orden hace={salir}>Entrar con otra cuenta</Orden><Link href="/" className={claseBoton()}>Ir al CRM</Link></div></>}</Pagina></main>;
}
