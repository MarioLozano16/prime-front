export type Como = "CONECTADO" | "DESCONECTADO" | "APAGADO" | "INCOMPLETO" | "ATRASADO" | "FALLA" | "ATENCION" | "SIN_COMPROBAR";
export type Pieza = { nombre: string; estado: Como; detalle: string; bien: string | null; falla: string | null; registros: number | null; duracionMs: number | null; reintentos: number | null; accion: string | null; lectura?: Lectura | null };
/** Qué trajo la última lectura buena de 21Online. */
export type Lectura = { completa: string | null; recibidos: number | null; nuevos: number | null; cambiados: number | null; iguales: number | null; retirados: number | null; rechazados: number | null; pendientes: number | null };
export type Frescura = { tipo: "Member" | "Property" | "Client" | "Lead"; bien: string | null; vieja: boolean };
export type EstadoGeneral = {
  piezas: Pieza[]; sucesos: { tipo: string; que: "FALLA" | "RECUPERADA" | "SOSPECHA" | "DESCARTADA" | "BAJAS"; detalle: string; en: string }[];
  consumo21: { mes: string; hoy: number; van: number; tope: number; restante: number; porciento: number; alCierre: number | null; nivel: "BIEN" | "CERCA" | "ALTO"; promedio?: number | null; politica?: string; reinicio?: string; pausa?: string | null; recursos?: { recurso: string; lecturas: number; fallidas: number; reintentos: number }[]; dias: { dia: string; lecturas: number }[] };
  ia: { hoy: number; topeDia: number; mes: number; topeMes: number; alCierre: number; usos: { uso: string; llamadas: number; costo: number }[] };
};
export const COMO: Record<Como, [string, "normal" | "aviso" | "alerta" | "bien"]> = { CONECTADO: ["Conectado", "bien"], DESCONECTADO: ["Desconectado", "alerta"], APAGADO: ["Apagado a propósito", "normal"], INCOMPLETO: ["Faltan datos", "aviso"], ATRASADO: ["Atrasado", "aviso"], FALLA: ["Falla temporal", "aviso"], ATENCION: ["Necesita atención", "alerta"], SIN_COMPROBAR: ["Sin comprobar", "aviso"] };
export const SUCESOS = { FALLA: "Falló", RECUPERADA: "Se recuperó", SOSPECHA: "Lectura sospechosa", DESCARTADA: "Falsa alarma", BAJAS: "Bajas" };
/** Qué hace Salvia sola según cuánto cupo queda. */
export const POLITICA: Record<string, string> = { NORMAL: "Lee todo a su ritmo normal.", REVISAR: "Lee a su ritmo normal; conviene vigilarlo.", REDUCIR: "Ya lee menos seguido al equipo y a los clientes.", PRIORIZAR: "Cuida primero prospectos y propiedades.", RESERVA: "Lee poco para que alcance el mes.", ESENCIAL: "Solo lee lo indispensable.", SUSPENDIDO: "Se detuvo hasta el día 1." };
export const RECURSOS: Record<string, string> = { Office: "Oficina", Member: "Equipo", Property: "Propiedades", Client: "Clientes", Lead: "Prospectos", "Client/removed": "Clientes que salieron", "Property/removed": "Propiedades que salieron", PASE: "Credencial (no suma)" };
/** «20 recibidos, 1 nuevo, 1 cambió, 18 iguales». Los ceros no se dicen. */
export function trajo(l: Lectura) {
  const x = (n: number | null, uno: string, varios: string) => (n ? `${n.toLocaleString("es-MX")} ${n === 1 ? uno : varios}` : null);
  return [x(l.recibidos, "recibido", "recibidos"), x(l.nuevos, "nuevo", "nuevos"), x(l.cambiados, "cambió", "cambiaron"), x(l.iguales, "igual", "iguales"), x(l.retirados, "salió", "salieron"), x(l.rechazados, "no se aceptó", "no se aceptaron"), x(l.pendientes, "por comprobar", "por comprobar")].filter(Boolean).join(", ") || "Sin novedades";
}
