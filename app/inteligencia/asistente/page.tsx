"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Accesos, Roles } from "@/componentes/interno/Accesos";
import { BaseConocimiento, Configuracion, Herramientas, Instrucciones } from "@/componentes/interno/Contenido";
import { Auditoria, Conversaciones, Costos, Estadisticas } from "@/componentes/interno/Registro";
import { Solicitudes } from "@/componentes/interno/Solicitudes";
import { Resumen } from "@/componentes/interno/Resumen";
import { Simulador } from "@/componentes/interno/Simulador";
import { useYo } from "@/componentes/Sesion";
import { Pagina, Pestanas, Vacio } from "@/componentes/ui";
import { configura } from "@/lib/permisos";

const PARTES: [string, string, () => React.ReactNode][] = [["resumen", "Resumen", Resumen], ["solicitudes", "Solicitudes", Solicitudes], ["accesos", "Personas y accesos", Accesos], ["roles", "Roles y permisos", Roles], ["configuracion", "Configuración", Configuracion], ["instrucciones", "Instrucciones de IA", Instrucciones], ["herramientas", "Herramientas", Herramientas],
  ["conocimiento", "Base de conocimiento", BaseConocimiento], ["conversaciones", "Conversaciones autorizadas", Conversaciones], ["simulador", "Simulador", Simulador], ["estadisticas", "Estadísticas", Estadisticas], ["costos", "Costos", Costos], ["auditoria", "Auditoría", Auditoria]];
export default function Pagina_() { return <Suspense><Interno /></Suspense>; }
function Interno() {
  const yo = useYo(), pide = useSearchParams().get("ver"), [id, , Parte] = PARTES.find(([x]) => x === pide) ?? PARTES[0];
  if (!configura(yo)) return <Pagina titulo="Asistente interno"><Vacio>Solo Dirección puede ver esta pantalla.</Vacio></Pagina>;
  return <Pagina sobre="Inteligencia" titulo="Asistente interno" nota="Centurionsito interno: ayuda privada para el equipo por WhatsApp. No atiende clientes ni toca el reparto o 21Online.">
    <Pestanas etiqueta="Partes del asistente interno" activa={id} opciones={PARTES.map(([x, t]) => ({ id: x, texto: t, ruta: `/inteligencia/asistente?ver=${x}` }))} /><div className="mt-4"><Parte key={id} /></div>
  </Pagina>;
}
