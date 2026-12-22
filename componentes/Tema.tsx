"use client";
import { useSyncExternalStore } from "react";
import { Circulo } from "./ui";

const oyentes = new Set<() => void>();
const escuchar = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
const oscuro = () => document.documentElement.dataset.theme === "dark";

/** Cambia solo los colores: no toca la ruta ni lo que se esté escribiendo. */
export function Tema({ className }: { className?: string }) {
  const si = useSyncExternalStore(escuchar, oscuro, () => false);
  return <Circulo className={className} icono={si ? "sun" : "moon"} titulo={si ? "Cambiar a modo claro" : "Cambiar a modo oscuro"} onClick={() => {
    if (si) delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = "dark";
    try { localStorage.setItem("jl-tema", si ? "claro" : "oscuro"); } catch { /* sin almacenamiento el tema dura lo que la pestaña */ }
    oyentes.forEach((f) => f());
  }} />;
}
