"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Anuncios, Control, Demandas, Equipo, Medios, Solicitudes } from "@/componentes/asignaciones/Ajustes";
import { Canales } from "@/componentes/asignaciones/Canales";
import { Casos } from "@/componentes/asignaciones/Casos";
import { Robot } from "@/componentes/asignaciones/Robot";
import { Supervision } from "@/componentes/asignaciones/Supervision";
import { useYo } from "@/componentes/Sesion";
import { Pagina, Pestanas, Vacio } from "@/componentes/ui";
import { captura, configura } from "@/lib/permisos";

const Entradas = () => <div className="flex flex-col gap-4"><Medios /><Anuncios /><Demandas /><Solicitudes /></div>;
const PARTES: [string, string, () => React.ReactNode][] = [["prospectos", "Prospectos", Casos], ["supervision", "Supervisión · 14 días", Supervision], ["canales", "Canales", Canales], ["robot", "Robot", Robot], ["medios", "Por dónde entran", Entradas], ["equipo", "Equipo", Equipo], ["control", "Control", Control]];
export default function Pagina_() { return <Suspense><Asignaciones /></Suspense>; }
function Asignaciones() {
  const yo = useYo(), ve = PARTES.filter(([x]) => x !== "control" || configura(yo)), pide = useSearchParams().get("ver"), [id, , Parte] = ve.find(([x]) => x === pide) ?? ve[0];
  if (!captura(yo)) return <Pagina titulo="Control de asignaciones"><Vacio>Solo Dirección y Gerencia pueden ver esta pantalla.</Vacio></Pagina>;
  return <Pagina titulo="Control de asignaciones" nota="Compara a quién le dio 21Online cada prospecto con a quién le tocaba. No cambia nada en 21Online.">
    <Pestanas etiqueta="Partes del control de asignaciones" activa={id} opciones={ve.map(([x, t]) => ({ id: x, texto: t, ruta: `/asignaciones?ver=${x}` }))} /><div className="mt-4"><Parte key={id} /></div>
  </Pagina>;
}
