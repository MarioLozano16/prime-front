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
export function Demo() {
  const { yo, entrar } = useSesion(), ruta = usePathname(), ir = useRouter();
  const { hacer, ocupado, error } = useAccion();
  if (!yo.demo) return null;
  return (
    <div className="demo">
      {error ? <p role="alert">{error}</p> : <p>Demostración: datos ficticios</p>}
      <Lista aria-label="Cambiar de rol" className="" opciones={ROLES} value={yo.rol} disabled={ocupado}
        onChange={(e) => { const rol = e.target.value as Rol; void hacer(async () => { const nuevo = await entrarDemo(rol); if (!puedeVer(ruta, nuevo)) ir.replace("/"); entrar(nuevo); }); }} />
    </div>
  );
}
