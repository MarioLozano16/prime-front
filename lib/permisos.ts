import type { Fila, Yo } from "./tipos";

/** Los mismos permisos que revisa el servidor. Aquí solo sirven para no mostrar lo que no se puede usar. */
type Quien = Pick<Yo, "rol" | "demo">;
export const manda = (u: Quien) => ["ADMIN", "DIRECCION", "OFICINA"].includes(u.rol);
export const dirige = (u: Quien) => ["ADMIN", "DIRECCION"].includes(u.rol);
export const administra = (u: Quien) => u.rol === "ADMIN";
/** Las cuentas de administrador solo las crea o cambia otro administrador. */
export const puedeDarRol = (u: Quien, rol: string) => administra(u) || dirige(u) && rol !== "ADMIN";
export const opera = (u: Quien) => !["CONSULTA", "MARKETING"].includes(u.rol);
/** Marketing entra a las propiedades y a sus enlaces; el servidor le niega todo lo demás. */
export const publicita = (u: Quien) => u.rol === "MARKETING";
const dentro = (u: Quien) => !publicita(u);
/** Solo un asesor tiene prospectos propios del asistente; Dirección los ve todos en Inteligencia. */
export const esAsesor = (u: Quien) => u.rol === "ASESOR" && !u.demo;
/** Configurar y capturar catálogos. En la demostración el servidor lo rechaza: todo eso queda en solo lectura. */
export const configura = (u: Quien) => dirige(u) && !u.demo;
export const captura = (u: Quien) => manda(u) && !u.demo;

type Turno = Pick<Fila, "asesorId" | "reparto">;
const esSuyo = (u: Yo, l: Turno) => opera(u) && u.asesorId !== null && u.asesorId === l.asesorId;
export const puedeAceptar = (u: Yo, l: Turno) => esSuyo(u, l) && l.reparto === "AVISADO";
export const puedeSoltar = (u: Yo, l: Turno) => esSuyo(u, l) && ["AVISADO", "ACEPTADO"].includes(l.reparto);

type Seccion = { ruta: string; nombre: string; icono: string; ve?: (u: Quien) => boolean; aparte?: boolean };
export const SECCIONES: Seccion[] = [
  { ruta: "/", nombre: "Inicio", icono: "layout-dashboard", ve: dentro },
  { ruta: "/bandeja", nombre: "Conversaciones", icono: "message-circle-more", ve: dentro },
  { ruta: "/centurionsito", nombre: "Centurionsito", icono: "message-circle", ve: (u) => esAsesor(u) },
  { ruta: "/clientes", nombre: "Prospectos", icono: "contact-round", ve: dentro },
  { ruta: "/agenda", nombre: "Agenda", icono: "calendar-days", ve: dentro },
  { ruta: "/propiedades", nombre: "Propiedades", icono: "house" },
  { ruta: "/asesores", nombre: "Equipo", icono: "users-round", ve: dentro },
  { ruta: "/inteligencia", nombre: "Inteligencia", icono: "sparkles", ve: dirige },
];
/** Lo de administración: se llega desde el menú de las iniciales. */
export const ADMINISTRACION: Seccion[] = [
  { ruta: "/direccion", nombre: "Lo que pasa en 21Online", icono: "chart-pie", ve: configura },
  { ruta: "/tv", nombre: "Pantalla TV", icono: "layout-dashboard", ve: captura, aparte: true },
  { ruta: "/televisiones", nombre: "Gestión de televisiones", icono: "monitor", ve: configura },
  { ruta: "/asignaciones", nombre: "Control de asignaciones", icono: "users-round", ve: captura },
  { ruta: "/calidad", nombre: "Calidad de datos", icono: "clipboard-list", ve: captura },
  { ruta: "/inteligencia/agente", nombre: "Configurar y probar al agente", icono: "sliders-horizontal", ve: dirige },
  { ruta: "/inteligencia/asistente", nombre: "Asistente interno del equipo", icono: "users-round", ve: configura },
  { ruta: "/inteligencia/piloto", nombre: "Asistente comercial", icono: "message-circle", ve: configura },
  { ruta: "/reportes", nombre: "Reportes", icono: "file-text", ve: dirige },
  { ruta: "/finanzas", nombre: "Finanzas", icono: "chart-pie", ve: administra },
  { ruta: "/ajustes?ver=reglas", nombre: "Agente, consumo y reparto", icono: "settings-2", ve: manda },
  { ruta: "/ajustes?ver=prompts", nombre: "Instrucciones de la IA", icono: "notebook-pen", ve: dirige },
  { ruta: "/ajustes?ver=integraciones", nombre: "Integraciones", icono: "key-round", ve: manda },
  { ruta: "/ajustes?ver=usuarios", nombre: "Usuarios", icono: "user-round-cog", ve: dirige },
  { ruta: "/ajustes?ver=auditoria", nombre: "Auditoría", icono: "history", ve: dirige },
  { ruta: "/ajustes", nombre: "Mi cuenta", icono: "user-round" },
];
export const puedeVer = (ruta: string, u: Quien) => publicita(u) ? ["/propiedades", "/ajustes"].some((r) => ruta.startsWith(r)) : ruta.startsWith("/finanzas") ? administra(u) : ruta.startsWith("/centurionsito") ? esAsesor(u) : ["/asignaciones", "/calidad"].some((r) => ruta.startsWith(r)) ? captura(u) : ["/direccion", "/televisiones"].some((r) => ruta.startsWith(r)) ? configura(u) : dirige(u) || !["/inteligencia", "/reportes"].some((r) => ruta.startsWith(r));
export const AJUSTES: { id: string; nombre: string; ve: (u: Quien) => boolean }[] = [
  { id: "cuenta", nombre: "Mi cuenta", ve: () => true },
  { id: "reglas", nombre: "Agente, consumo y reparto", ve: manda },
  { id: "integraciones", nombre: "Integraciones", ve: manda },
  { id: "prompts", nombre: "Instrucciones de la IA", ve: dirige },
  { id: "usuarios", nombre: "Usuarios", ve: dirige },
  { id: "auditoria", nombre: "Auditoría", ve: dirige },
];
