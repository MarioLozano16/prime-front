"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Marco } from "./Marco";
import { Sesion } from "./Sesion";

/** Todo el CRM pide sesión. La selección de propiedades es para el cliente: ni sesión ni menú. */
export function Acceso({ children }: { children: ReactNode }) {
  return usePathname().startsWith("/seleccion/") ? children : <Sesion><Marco>{children}</Marco></Sesion>;
}
