export type Como = "CONECTADO" | "DESCONECTADO" | "APAGADO" | "INCOMPLETO" | "ATRASADO" | "FALLA" | "ATENCION" | "SIN_COMPROBAR";
export type Pieza = { nombre: string; estado: Como; detalle: string; bien: string | null; falla: string | null; registros: number | null; duracionMs: number | null; reintentos: number | null; accion: string | null };
export type EstadoGeneral = {
  piezas: Pieza[]; sucesos: { tipo: string; que: "FALLA" | "RECUPERADA" | "SOSPECHA" | "DESCARTADA" | "BAJAS"; detalle: string; en: string }[];
  consumo21: { mes: string; hoy: number; van: number; tope: number; restante: number; porciento: number; alCierre: number | null; nivel: "BIEN" | "CERCA" | "ALTO"; dias: { dia: string; lecturas: number }[] };
  ia: { hoy: number; topeDia: number; mes: number; topeMes: number; alCierre: number; usos: { uso: string; llamadas: number; costo: number }[] };
};
export const COMO: Record<Como, [string, "normal" | "aviso" | "alerta" | "bien"]> = { CONECTADO: ["Conectado", "bien"], DESCONECTADO: ["Desconectado", "alerta"], APAGADO: ["Apagado a propósito", "normal"], INCOMPLETO: ["Faltan datos", "aviso"], ATRASADO: ["Atrasado", "aviso"], FALLA: ["Falla temporal", "aviso"], ATENCION: ["Necesita atención", "alerta"], SIN_COMPROBAR: ["Sin comprobar", "aviso"] };
export const SUCESOS = { FALLA: "Falló", RECUPERADA: "Se recuperó", SOSPECHA: "Lectura sospechosa", DESCARTADA: "Falsa alarma", BAJAS: "Bajas" };
