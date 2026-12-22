"use client";
import { usePathname, useRouter } from "next/navigation";
import { entrarDemo } from "@/lib/api";
import { ROLES } from "@/lib/formato";
import { puedeVer } from "@/lib/permisos";
import type { Rol } from "@/lib/tipos";
import { useAccion } from "@/lib/usar";
import { useSesion } from "./Sesion";
import { Lista } from "./ui";

/** Aviso de demostración y cambio de rol sin salir. Fuera de la demostración no aparece. */
export function Demo({ className = "" }: { className?: string }) {
  const { yo, entrar } = useSesion(), ruta = usePathname(), ir = useRouter();
  const { hacer, ocupado, error } = useAccion();
  if (!yo.demo) return null;
  return (
    <div className={`bg-alta text-texto ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="text-sm leading-tight">Demostración: datos ficticios</p>
        <div className="min-w-44 flex-1"><Lista aria-label="Cambiar de rol" className="!bg-tarjeta !py-1.5 !text-base font-bold" opciones={ROLES} value={yo.rol} disabled={ocupado}
          onChange={(e) => { const rol = e.target.value as Rol; void hacer(async () => { const nuevo = await entrarDemo(rol); if (!puedeVer(ruta, nuevo)) ir.replace("/"); entrar(nuevo); }); }} /></div>
      </div>
      {error && <p role="alert" className="mt-1 text-sm font-bold text-alerta-texto">{error}</p>}
    </div>
  );
}
