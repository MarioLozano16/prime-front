"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ROLES } from "@/lib/formato";
import { puedeVer, SECCIONES } from "@/lib/permisos";
import { Demo } from "./Demo";
import { useYo } from "./Sesion";
import { Dialogo, Vacio } from "./ui";

const TRAZOS: Record<string, string> = {
  "/": "M4 11 12 4l8 7v9h-5v-6H9v6H4z",
  "/bandeja": "M4 5h16v11H9l-5 4z",
  "/clientes": "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1-4 4-5 8-5s7 1 8 5",
  "/agenda": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  "/embudo": "M4 5h16l-6 8v6l-4-2v-4z",
  "/reparto": "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6",
  "/asesores": "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c.5-3 2.500-4 6-4s5.500 1 6 4M16 5.500a3 3 0 0 1 0 5.500M17.500 15c2 .3 3 1.500 3.500 4",
  "/guardias": "M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6zM9 12l2 2 4-4",
  "/propiedades": "M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3",
  "/reportes": "M5 20V10M12 20V4M19 20v-7",
  "/pruebas": "M9 3h6M10 3v6l-5 9c-.6 1.500.3 3 2 3h10c1.700 0 2.600-1.500 2-3l-5-9V3M8 15h8",
  "/ajustes": "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
  mas: "M5 12h.01M12 12h.01M19 12h.01",
};
const Icono = ({ de }: { de: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 flex-none" fill="none" stroke="currentColor" strokeWidth={de === "mas" ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round"><path d={TRAZOS[de]} /></svg>
);

export function Marco({ children }: { children: ReactNode }) {
  const ruta = usePathname(), yo = useYo();
  const [mas, setMas] = useState(false);
  if (ruta === "/monitor") return <>{children}</>;
  const activa = (r: string) => (r === "/" ? ruta === "/" : ruta.startsWith(r));
  const abajo = "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-sm";
  const suyas = SECCIONES.filter((s) => !s.ve || s.ve(yo)), resto = suyas.slice(4);
  const vedada = !puedeVer(ruta, yo);
  return (
    <>
      <a href="#contenido" className="sr-only z-10 rounded-xl bg-marca p-3 font-bold text-black focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Ir al contenido</a>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col gap-7 overflow-y-auto bg-black px-4 py-7 text-white lg:flex">
        <Image src="/logo.png" alt="CENTURY 21 JL Prime" width={1200} height={316} priority unoptimized className="h-auto w-full" />
        <nav aria-label="Secciones" className="flex flex-1 flex-col gap-1">
          {suyas.map((s) => (
            <Link key={s.ruta} href={s.ruta} aria-current={activa(s.ruta) ? "page" : undefined}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[#a1a1a6] hover:text-white aria-[current]:bg-[#2c2c2e] aria-[current]:font-bold aria-[current]:text-white">
              <Icono de={s.ruta} />{s.nombre}
            </Link>
          ))}
        </nav>
        <Demo className="rounded-xl p-3" />
        <p className="px-3 text-[15px] text-[#a1a1a6]"><b className="block text-white">{yo.nombre}</b>{ROLES[yo.rol]}</p>
      </aside>
      <header className="bg-black px-4 pb-2 pt-[calc(12px+env(safe-area-inset-top))] lg:hidden">
        <Image src="/logo.png" alt="CENTURY 21 JL Prime" width={1200} height={316} priority unoptimized className="h-10 w-auto" />
      </header>
      <Demo className="sticky top-0 z-[2] px-4 py-1.5 lg:hidden" />
      <main id="contenido" tabIndex={-1} className="max-w-[1500px] px-4 pb-[calc(100px+env(safe-area-inset-bottom))] pt-4 outline-none lg:ml-60 lg:px-8 lg:pb-12 lg:pt-9">{vedada ? <Vacio>No tienes permiso para ver esta página.</Vacio> : children}</main>
      <nav aria-label="Menú" className="fixed inset-x-0 bottom-0 z-[2] flex border-t border-[#38383a] bg-black px-1 pb-[env(safe-area-inset-bottom)] text-[#a1a1a6] lg:hidden">
        {suyas.slice(0, 4).map((s) => <Link key={s.ruta} href={s.ruta} aria-current={activa(s.ruta) ? "page" : undefined} className={`${abajo} aria-[current]:font-bold aria-[current]:text-marca`}><Icono de={s.ruta} />{s.nombre}</Link>)}
        <button type="button" onClick={() => setMas(true)} aria-haspopup="dialog" className={`${abajo} ${resto.some((s) => activa(s.ruta)) ? "font-bold text-marca" : ""}`}><Icono de="mas" />Más</button>
      </nav>
      {mas && (
        <Dialogo titulo="Más secciones" alCerrar={() => setMas(false)}>
          <nav aria-label="Más secciones" className="grid grid-cols-2 gap-2">
            {resto.map((s) => <Link key={s.ruta} href={s.ruta} onClick={() => setMas(false)} aria-current={activa(s.ruta) ? "page" : undefined} className="flex min-h-14 items-center gap-3 rounded-xl bg-alta px-4 font-bold aria-[current]:text-oro"><Icono de={s.ruta} />{s.nombre}</Link>)}
          </nav>
        </Dialogo>
      )}
    </>
  );
}
