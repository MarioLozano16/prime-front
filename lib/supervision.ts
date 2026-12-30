import type { Caso } from "./asignaciones";

/** Lo que entrega /api/v1/asignaciones/supervision: la observación de 14 días. Los porcentajes se calculan aquí y siempre van con sus cantidades. */
export type Cuentas = Record<"total" | "evaluados" | "correctas" | "incorrectas" | "posibles" | "pendientes" | "sin_responsable" | "no_determinados" | "con_propiedad" | "conservados" | "captadora" | "guardia" | "coinciden" | "duplicados" | "automatizables" | "prevenibles" | "cambios" | "sincronizacion", number>;
export type Indicador = { clave: string; parte?: number; de?: number; minutos?: number | null };
type Periodo = { desde: string; hasta: string; total: number; con_propiedad: number; con_captadora: number; con_su_captadora: number; sin_asesora: number };
export type Consumo = { mes: number; presupuesto: number; hoy: number; diario: number; proyeccion: number };
export type Informe = {
  corte: string | null; inicio: string; hasta: string; version: string; horas: number; horasSinDatos: number; cobertura: number; resumen: Cuentas & { manuales: number; corregidas: number }; indicadores: Indicador[]; categorias: { categoria: string; total: number }[]; motivos: { motivo: string; total: number }[];
  canales: (Cuentas & { canal: string })[]; antes: Periodo; despues: Periodo; consumo: Consumo; recomendacion: { opcion: string; porque: string; definitiva: boolean; incorrectasPorDia: number; incorrectasPorSemana: number; incorrectasPorMes: number; automatizablesPorMes: number };
};
export type Asesora = { nombre: string; recibidos: number; captacion: number; guardia: number; conservados: number; verificados: number; incidencias: number; cambios: number; por_revisar: number; propiedades: number };
export type Supervision = {
  leido: string | null; lectura: boolean; ejecucion: boolean; consumo: Consumo; comparacion: { que: string; total: number; son: string[] }[];
  campana: { estado: "ACTIVA" | "TERMINADA"; inicio: string; fin: string; configurada_en: string; configuracion: string; version: string; quien: string; vuelta_en: string } | null;
  huecos?: { desde: string; hasta: string | null; motivo: string }[]; informe?: Informe; asesoras?: Asesora[]; ultimo?: string | null; cortes?: { corte: string; toca: string; en: string | null }[];
  precision?: Record<"revisados" | "confirmadas" | "falsos" | "no_vistas" | "excepciones", number>;
};

type Tono = "normal" | "aviso" | "alerta" | "bien";
/** Nombre, tono, qué conviene hacer y si algún día se podría resolver de otra forma. */
export const CATEGORIAS: Record<string, [string, Tono, string, string]> = {
  CLIENTE_CONSERVADO: ["Conservó a su asesora", "bien", "Nada: está bien.", "No hace falta."],
  CAPTADORA: ["Llegó a la captadora", "bien", "Nada: está bien.", "No hace falta."],
  GUARDIA: ["Llegó a la guardia", "bien", "Nada: está bien.", "No hace falta."],
  CORRECTA: ["Asignación correcta", "bien", "Nada: está bien.", "No hace falta."],
  INCORRECTA: ["Incorrecta comprobada", "alerta", "Revisarlo con Dirección y, si procede, cambiar a la asesora en 21Online.", "Hoy 21Online no permite reasignar desde otro sistema: se hace a mano."],
  POSIBLE_INCORRECTA: ["Posible error", "aviso", "Comparar la guardia de ese día en 21Online con la de Salvia.", "Tener el mismo calendario en los dos lados evita la duda."],
  PENDIENTE: ["Esperando asesora", "normal", "Esperar: acaba de llegar.", "No hace falta."],
  SIN_RESPONSABLE: ["Sin asesora", "alerta", "Ver en 21Online si el chatbot sigue atendiendo o si falta asignarlo.", "Puede requerir ajustar las guardias en 21Online."],
  PROPIEDAD_NO_IDENTIFICADA: ["Sin propiedad identificada", "normal", "Si pidió una propiedad, anotarla aquí para volver a revisar.", "Usar enlaces con la clave en anuncios y publicaciones."],
  CAPTADORA_NO_IDENTIFICADA: ["No se sabe quién captó", "aviso", "Completar a la captadora de esa propiedad en 21Online.", "Se resuelve completando los datos en 21Online."],
  ASESORA_NO_IDENTIFICADA: ["Asesora no reconocida", "aviso", "Revisar en 21Online quién es esa persona.", "Se resuelve con el directorio al día."],
  GUARDIA_NO_VERIFICABLE: ["Guardia sin comprobar", "aviso", "Capturar las guardias de ese día en Salvia.", "Se resuelve capturando el calendario a tiempo."],
  INTERVENCION_MANUAL: ["Cambió de asesora", "normal", "Confirmar que el cambio fue decisión de la oficina. 21Online no dice quién lo hizo.", "Requiere el criterio de una persona."],
  EXCEPCION_COMERCIAL: ["La decide Dirección", "aviso", "Decidir qué regla vale en este caso y anotarlo.", "Requiere una regla de Dirección, no un sistema."],
  SINCRONIZACION: ["Falta leer 21Online", "aviso", "Esperar la siguiente lectura.", "Problema técnico, no del reparto."],
  INSUFICIENTE: ["Falta información", "normal", "Completar lo que falta, si se puede.", "Depende de datos que 21Online no entrega."],
};
export const categoria = (k: string | null | undefined): [string, Tono, string, string] => (k && Object.hasOwn(CATEGORIAS, k) ? CATEGORIAS[k] : [k ?? "Sin evaluar", "normal", "", ""]);
export const MOTIVOS: Record<string, string> = {
  CAMBIO_DE_RESPONSABLE: "Después cambió de asesora", POSIBLE_DUPLICADO: "Hay otro prospecto abierto con el mismo teléfono en la misma semana: puede ser legítimo", COINCIDE_CON_LO_QUE_SE_SABE: "Coincide con la guardia, aunque no se ve si pidió una propiedad", PROPIEDAD_DESPUES: "La propiedad se identificó después de llegar", FUERA_DE_HORARIO: "Llegó fuera del horario de guardia",
  PREVENIBLE_MARKETING: "Llegó por WhatsApp sin propiedad: un enlace con la clave podría evitarlo", CANAL_SIN_RECONOCIMIENTO: "Messenger e Instagram no reconocen la clave", AUTOMATIZABLE: "Está comprobado y tiene un destino claro",
};
export const INDICADORES: Record<string, [string, string]> = {
  EFECTIVIDAD: ["Asignaciones correctas", "de las que se pudieron comprobar"], COBERTURA: ["Se pudieron comprobar", "de todos los prospectos"], INCIDENCIAS: ["Asignaciones incorrectas", "de las que se pudieron comprobar"], PROPIEDADES: ["Traen propiedad ligada", "de todos los prospectos"], CAPTADORA: ["Llegaron a la captadora", "de los que le tocaban"],
  CONTINUIDAD: ["Conservaron a su asesora", "de los que ya tenían"], GUARDIA: ["Llegaron a la guardia", "de los que le tocaban"], NO_DETERMINADOS: ["Sin poder determinar", "de todos los prospectos"], AUTOMATIZABLES: ["Se podrían automatizar algún día", "de las incorrectas"], PREVENIBLES: ["Se podrían prevenir desde Marketing", "de todos los prospectos"],
  MINUTOS_DETECCION: ["Salvia los detecta en", "la mitad tarda menos"], MINUTOS_RESOLUCION: ["Se corrigen en", "la mitad tarda menos"],
};
export const OPCIONES: Record<string, string> = { A: "Continuar solo con el reparto de 21Online", B: "Mejorar Marketing y la configuración de 21Online", C: "Supervisión con corrección manual", D: "Robot bajo demanda", E: "Robot permanente", F: "Ampliar la observación" };
export const CORTES: Record<string, string> = { H24: "24 horas", D3: "3 días", D7: "7 días", D14: "14 días · informe final" };
export const REVISIONES: Record<string, string> = { REVISADA: "Revisada", CORRECTA: "La asignación es correcta", INCIDENCIA: "Sí hay una incidencia", EXCEPCION: "Excepción comercial", FALTAN_DATOS: "Faltan datos", OBSERVACION: "Solo una observación", FALSO_POSITIVO: "Falso positivo", RESUELTA: "Se resolvió a mano" };
export const DIFERENCIAS: Record<string, [string, string]> = {
  SIN_FICHA: ["Activas en 21Online sin ficha en Salvia", ""], INACTIVAS: ["Con ficha en Salvia, pero no activas en 21Online", ""], REPETIDAS: ["Dos fichas para la misma asesora", ""], SIN_CAPTADORA: ["Propiedades activas sin captadora en 21Online", "Sus clientes nuevos van con la guardia."], CAPTADORA_INACTIVA: ["Propiedades cuya captadora no está activa", "Sus clientes nuevos van con la guardia."],
  GUARDIA_INACTIVA: ["De guardia, pero no activas en 21Online", ""], GUARDIA_ENCIMADA: ["Guardias encimadas de la misma persona", ""], DIAS_SIN_GUARDIA: ["Días sin guardia capturada en Salvia", "Revisen también el calendario de 21Online: es el que reparte."], SIN_EQUIPO: ["Falta marcar quiénes participan en el reparto", "Se marca en «Equipo»."],
};

/** Sin denominador no hay porcentaje. */
export const deCuantos = (x: Indicador) => (x.minutos !== undefined ? (x.minutos === null ? "Sin dato" : `${x.minutos} min`) : x.de ? `${x.parte} de ${x.de} (${Math.round((x.parte! * 100) / x.de)} %)` : "Sin casos todavía");
export function avance(c: { inicio: string; fin: string }, ahora = Date.now()) {
  const a = Date.parse(c.inicio), b = Date.parse(c.fin), va = Math.min(Math.max(ahora - a, 0), b - a), DIA = 86_400_000;
  return { van: Math.floor(va / DIA), faltan: Math.ceil((b - a - va) / DIA), por: Math.floor((va * 100) / (b - a)) };
}
/** Una frase por caso, sin presentar como hecho lo que no se sabe. */
export function explica(c: Pick<Caso, "categoria" | "propiedad" | "captador" | "actual" | "toca">) {
  const con = c.actual ? `Lo tiene ${c.actual}` : "Todavía no tiene asesora", casa = c.propiedad ? `Preguntó por la ${c.propiedad}${c.captador ? `, que captó ${c.captador}` : ""}. ` : "";
  switch (c.categoria) {
    case "CLIENTE_CONSERVADO": return `Ya tenía asesora y la conservó. ${con}. La asignación es correcta.`;
    case "CAPTADORA": return `${casa}Le llegó a ella. La asignación es correcta.`;
    case "GUARDIA": case "CORRECTA": return `${casa}${con}, a quien le tocaba. La asignación es correcta.`;
    case "INCORRECTA": return `${casa}${con}, pero le tocaba a ${c.toca ?? "otra persona"}. Hay evidencia suficiente para revisarlo.`;
    case "POSIBLE_INCORRECTA": return `${casa}${con}, que no es la guardia capturada en Salvia. No se ha comprobado un error: el calendario de 21Online puede ser distinto.`;
    case "PROPIEDAD_NO_IDENTIFICADA": return `No tiene una propiedad identificada y no se sabe si el cliente mandó una clave. ${con}. No hay evidencia para decir que se repartió mal.`;
    case "PENDIENTE": return "Acaba de llegar. 21Online todavía puede asignarlo.";
    case "SIN_RESPONSABLE": return "Pasó el tiempo de espera y no se ve asesora. Puede seguir con el chatbot: 21Online no lo informa, así que no significa que lo hayan abandonado.";
    case "INTERVENCION_MANUAL": return `${con}, después de un cambio. 21Online no dice quién lo hizo ni por qué.`;
    default: return `${casa}${con}. Falta información para saber si el reparto fue correcto.`;
  }
}
const s = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
/** Las respuestas para Dirección, con reglas fijas y solo con lo medido. */
export function conclusiones(i: Informe): string[] {
  const r = i.resumen, v = r.correctas + r.incorrectas, peor = i.canales.filter((c) => c.incorrectas + c.posibles + c.sin_responsable > 0).sort((a, b) => b.incorrectas + b.posibles + b.sin_responsable - (a.incorrectas + a.posibles + a.sin_responsable))[0];
  if (!r.total) return ["Todavía no llega ningún prospecto en este periodo."];
  return [
    `Llegaron ${s(r.total, "prospecto", "prospectos")}; Salvia evaluó ${r.evaluados} y pudo comprobar ${v}.`,
    v ? `De los comprobados, ${r.correctas} llegaron bien y ${r.incorrectas} mal. Esto no dice nada de los ${r.total - v} que no se pudieron comprobar.` : "Todavía no se puede hablar de efectividad: ninguno se ha podido comprobar.",
    `${r.conservados} conservaron a su asesora, ${r.captadora} llegaron a la captadora y ${r.guardia} a la guardia. Otros ${r.coinciden} coinciden con la guardia, sin poder comprobarlo.`,
    `${r.total - r.con_propiedad} llegaron sin una propiedad ligada. Una consulta general no pide ninguna: no todos son un problema.`,
    peor ? `El canal con más incidencias es ${peor.canal}: ${peor.incorrectas} comprobadas, ${peor.posibles} posibles y ${peor.sin_responsable} sin asesora.` : "Ningún canal tiene incidencias hasta ahora.",
    `Marketing podría prevenir hasta ${r.prevenibles} casos usando mensajes con la clave. ${r.posibles + r.sin_responsable} se revisan en 21Online y ${r.no_determinados} necesitan más información o que una persona decida.`,
    `${s(r.automatizables, "caso justificaría", "casos justificarían")} pensar en un robot; al ritmo actual serían ${i.recomendacion.automatizablesPorMes} al mes. No se ha medido cuánto tarda una corrección, así que no se calcula un ahorro.`,
  ];
}
const celda = (x: unknown) => { const t = String(x ?? ""); return /[",\n\r]/.test(t) || /^[=+\-@\t]/.test(t) ? `"${/^[=+\-@\t]/.test(t) ? "'" : ""}${t.replaceAll('"', '""')}"` : t; };
/** Con marca de orden para que Excel lea los acentos; lo que parece fórmula se guarda como texto. */
export const csv = (filas: unknown[][]) => "\uFEFF" + filas.map((f) => f.map(celda).join(",")).join("\r\n") + "\r\n";
export const enCsv = (i: Informe) => csv([
  ["Supervisión de reparto", i.corte ? CORTES[i.corte] : "Hasta hoy"], ["Desde", i.inicio], ["Hasta", i.hasta], ["Horas observadas con datos (%)", i.cobertura], [], ["Indicador", "Cantidad", "De", "Minutos"], ...i.indicadores.map((x) => [INDICADORES[x.clave]?.[0] ?? x.clave, x.parte, x.de, x.minutos]), [],
  ["Resultado", "Prospectos"], ...i.categorias.map((x) => [categoria(x.categoria)[0], x.total]), [], ["Motivo adicional", "Prospectos"], ...i.motivos.map((x) => [MOTIVOS[x.motivo] ?? x.motivo, x.total]), [],
  ["Canal", "Prospectos", "Con propiedad", "Sin propiedad", "Conservaron asesora", "Correctas", "Incorrectas", "Posibles", "Sin determinar", "Captadora", "Guardia", "Sin asesora", "Prevenibles"], ...i.canales.map((c) => [c.canal, c.total, c.con_propiedad, c.total - c.con_propiedad, c.conservados, c.correctas, c.incorrectas, c.posibles, c.no_determinados, c.captadora, c.guardia, c.sin_responsable, c.prevenibles]), [],
  ["Recomendación", i.recomendacion.opcion, OPCIONES[i.recomendacion.opcion], i.recomendacion.porque],
]);
