import type { Fila, Yo } from "./tipos";

/** Los mismos permisos que revisa el servidor. Aquí solo sirven para no mostrar lo que no se puede usar. */
type Quien = Pick<Yo, "rol" | "demo">;
export const manda = (u: Quien) => ["ADMIN", "DIRECCION", "OFICINA"].includes(u.rol);
export const dirige = (u: Quien) => ["ADMIN", "DIRECCION"].includes(u.rol);
export const administra = (u: Quien) => u.rol === "ADMIN";
export const opera = (u: Quien) => u.rol !== "CONSULTA";
/** Configurar y capturar catálogos. En la demostración el servidor lo rechaza: todo eso queda en solo lectura. */
export const configura = (u: Quien) => dirige(u) && !u.demo;
export const captura = (u: Quien) => manda(u) && !u.demo;

type Turno = Pick<Fila, "asesorId" | "reparto">;
const esSuyo = (u: Yo, l: Turno) => opera(u) && u.asesorId !== null && u.asesorId === l.asesorId;
export const puedeAceptar = (u: Yo, l: Turno) => esSuyo(u, l) && l.reparto === "AVISADO";
export const puedeSoltar = (u: Yo, l: Turno) => esSuyo(u, l) && ["AVISADO", "ACEPTADO"].includes(l.reparto);

export const SECCIONES: { ruta: string; nombre: string; ve?: (u: Quien) => boolean }[] = [
  { ruta: "/", nombre: "Hoy" },
  { ruta: "/bandeja", nombre: "Bandeja" },
  { ruta: "/clientes", nombre: "Clientes" },
  { ruta: "/agenda", nombre: "Agenda" },
  { ruta: "/embudo", nombre: "Embudo" },
  { ruta: "/reparto", nombre: "Reparto" },
  { ruta: "/asesores", nombre: "Asesores" },
  { ruta: "/guardias", nombre: "Guardias" },
  { ruta: "/propiedades", nombre: "Propiedades" },
  { ruta: "/reportes", nombre: "Reportes", ve: dirige },
  { ruta: "/pruebas", nombre: "Probar al agente", ve: dirige },
  { ruta: "/ajustes", nombre: "Ajustes" },
];
export const puedeVer = (ruta: string, u: Quien) => SECCIONES.every((s) => !s.ve || s.ve(u) || !ruta.startsWith(s.ruta));
export const AJUSTES: { id: string; nombre: string; ve: (u: Quien) => boolean }[] = [
  { id: "cuenta", nombre: "Mi cuenta", ve: () => true },
  { id: "reglas", nombre: "Bot y reparto", ve: manda },
  { id: "integraciones", nombre: "Integraciones", ve: manda },
  { id: "prompts", nombre: "Instrucciones de la IA", ve: dirige },
  { id: "usuarios", nombre: "Usuarios", ve: administra },
  { id: "auditoria", nombre: "Auditoría", ve: dirige },
];
