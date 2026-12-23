import type { Etapa, Fila } from "./tipos";

/** Las cinco columnas del tablero. Las nueve etapas del negocio no cambian: aquí solo se agrupan para verlas. */
export const COLUMNAS: { id: string; nombre: string; color: string; etapas: Etapa[] }[] = [
  { id: "nuevo", nombre: "Nuevo", color: "#9aaec1", etapas: ["NUEVO"] },
  { id: "contacto", nombre: "En contacto", color: "#beaf87", etapas: ["CONTACTADO", "CALIFICADO"] },
  { id: "visita", nombre: "Visita", color: "#7ba48c", etapas: ["VISITA"] },
  { id: "negociacion", nombre: "Negociación", color: "#a097bc", etapas: ["PROPUESTA", "NEGOCIACION"] },
  { id: "cierre", nombre: "Cierre", color: "#47785f", etapas: ["GANADO"] },
];
export const FUERA: { id: Etapa; nombre: string; color: string; etapas: Etapa[] }[] = [
  { id: "PERDIDO", nombre: "Perdidos", color: "#b4746c", etapas: ["PERDIDO"] },
  { id: "OTRO", nombre: "Otros", color: "#8c948f", etapas: ["OTRO"] },
];
/** El tablero de Prospectos: las mismas nueve columnas del Pipeline de 21Online. */
export const TABLERO: { id: Etapa; nombre: string; color: string }[] = [
  { id: "NUEVO", nombre: "Nuevo", color: "#9aaec1" }, { id: "CONTACTADO", nombre: "Contactado", color: "#7fb0c4" }, { id: "CALIFICADO", nombre: "Calificado", color: "#beaf87" },
  { id: "VISITA", nombre: "Visita", color: "#d1a05f" }, { id: "PROPUESTA", nombre: "Propuesta", color: "#8f9fcb" }, { id: "NEGOCIACION", nombre: "Negociación", color: "#a097bc" },
  { id: "GANADO", nombre: "Cerrado ganado", color: "#47785f" }, { id: "PERDIDO", nombre: "Cerrado perdido", color: "#b4746c" }, { id: "OTRO", nombre: "Otro", color: "#8c948f" },
];
export const GRUPOS = [...COLUMNAS, ...FUERA];
export const grupo = (e: Etapa) => GRUPOS.find((g) => g.etapas.includes(e))!;
/** Un filtro de etapa puede ser una columna («contacto») o una etapa exacta («CALIFICADO»). */
export const enEtapa = (l: Fila, filtro: string) => !filtro || l.etapa === filtro || (GRUPOS.find((g) => g.id === filtro)?.etapas.includes(l.etapa) ?? false);

export const cerrado = (l: Pick<Fila, "etapa">) => l.etapa === "GANADO" || l.etapa === "PERDIDO";
/** Lo que espera que alguien lo asigne. El historial de 21Online cuenta hasta que el cliente vuelve a escribir. */
export const sinAsesor = (l: Fila) => l.asesorId === null && !cerrado(l) && !(l.de21 && l.reparto === "ATENDIDO");
export const actividad = (l: Fila) => l.ultimoEn ?? l.llegoEn;
export const recientes = (ls: Fila[]) => ls.toSorted((a, b) => actividad(b).localeCompare(actividad(a)));

/** Los que siguen esperando que una persona les escriba; primero el que tiene menos tiempo. */
export const enReparto = (ls: Fila[]) => ls
  .filter((l) => l.reparto !== "ATENDIDO" && !cerrado(l))
  .sort((a, b) => (a.quedan ?? -1) - (b.quedan ?? -1) || a.llegoEn.localeCompare(b.llegoEn));

/** Lo que sigue con cada prospecto, según lo que ya sabe el sistema. */
export function siguiente(l: Fila): { texto: string; hecho: boolean } | null {
  if (cerrado(l)) return null;
  if (l.reparto === "MANUAL" || (l.asesorId === null && l.reparto !== "PENDIENTE")) return { texto: "Asignar asesor", hecho: false };
  if (l.reparto === "PENDIENTE") return { texto: "Buscando asesor", hecho: false };
  if (l.reparto === "AVISADO") return { texto: "Aceptar prospecto", hecho: false };
  if (l.reparto === "ACEPTADO") return { texto: "Escribirle", hecho: true };
  return l.sinResponder > 0 ? { texto: "Responder", hecho: true } : null;
}
