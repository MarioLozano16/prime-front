/** Lo que entrega /api/v1/direccion. «anterior» es el mismo tramo del periodo pasado; vacío si entonces no había registros. */
export type Cuenta = { total: number; anterior: number | null };
export type Grupo = { nombre: string; total: number };
export type Va = "REQUIERE" | "FALLIDA" | "PENDIENTE" | "DESCONOCIDO" | "SUSPENDIDA" | "CONFIRMADA";
export type Asunto = { nombre: string; nota: string; ruta: string; cuantos: Partial<Record<Va, number>> };
/** Un pendiente de Dirección. «cierra»: hasta cuándo se le puede contestar libremente por WhatsApp. */
export type Pendiente = { nivel: "URGENTE" | "ALTA" | "REVISAR"; sobre: string; que: string; quien: string | null; asesor: string | null; dice: string | null; desde: string | null; cierra: string | null; hacer: string; ruta: string | null };
export const NIVELES: Record<Pendiente["nivel"], [string, "normal" | "aviso" | "alerta"]> = { URGENTE: ["Urgente", "alerta"], ALTA: ["Alta", "aviso"], REVISAR: ["Por revisar", "normal"] };
/** Primero lo que necesita a alguien. */
export const VA: Record<Va, [string, "normal" | "aviso" | "alerta" | "bien"]> = { REQUIERE: ["Requiere a alguien", "alerta"], FALLIDA: ["Con falla", "alerta"], PENDIENTE: ["Pendiente", "aviso"], DESCONOCIDO: ["No se sabe", "aviso"], SUSPENDIDA: ["Suspendida", "normal"], CONFIRMADA: ["Confirmada", "bien"] };
export type Direccion = {
  por: Por; desde: string; hasta: string; ahora: string; registrosDesde: string | null; filtrado: boolean; tramo: "DAYS" | "WEEKS" | "MONTHS"; prospectos: Cuenta; clientesNuevos: Cuenta; clientes: number;
  yaTenianRegistro: number; sinTelefono: number; sinPropiedad: number; sinMedio: number; abiertos: number; sinResponsable: number;
  serie: { desde: string; prospectos: number; clientes: number; enCurso: boolean }[]; canales: { canal: string; total: number; anterior: number | null }[]; medios: string[];
  equipo: { llave: string; nombre: string; activa: boolean; recibidos: number; abiertos: number; propiedades: number }[]; interes: { id: number | null; clave: string; titulo: string | null; prospectos: number }[];
  zonas: Grupo[]; presupuestos: Grupo[]; operaciones: Grupo[];
  inventario: { disponibles: number; venta: number; renta: number; sin_captadora: number; sin_foto: number; sin_descripcion: number; nuevas: number; retiradas: number };
  asignaciones: { encendida: boolean; evaluadas: number; correctas: number; incorrectas: number; por_configuracion: number; sin_determinar: number };
  sincronizacion: { tipo: string; total: number; leido: string | null; falla: string | null }[]; consultasMes: number; consultasTope: number;
};
export type Registro = { id: number | null; nombre: string; entro: string | null; medio: string | null; asesora: string | null; propiedad: string | null; etapa: string | null };
export type Que = "recibidos" | "recurrentes" | "sinTelefono" | "sinPropiedad" | "sinMedio" | "abiertos" | "sinResponsable" | "incorrectas";
export type Por = "dia" | "ayer" | "semana" | "mes" | "mes_anterior" | "rango";
/** Cómo se lee cada periodo: el que va contra el mismo tramo del anterior. */
export const PERIODOS: Record<Por, { nombre: string; contra: string }> = {
  dia: { nombre: "Hoy", contra: "ayer a esta hora" }, ayer: { nombre: "Ayer", contra: "el día anterior" }, semana: { nombre: "Esta semana", contra: "la semana pasada a esta altura" }, mes: { nombre: "Este mes", contra: "el mes pasado a esta altura" }, mes_anterior: { nombre: "Mes anterior", contra: "el mes previo" }, rango: { nombre: "Otras fechas", contra: "los mismos días de antes" },
};
export const TRAMOS = { DAYS: "Por día", WEEKS: "Por semana", MONTHS: "Por mes" };
/** En números, no en porcentaje: de 1 a 3 no es «200 %», son dos más. */
export function contra(c: Cuenta, por: Por) {
  if (c.anterior === null) return "Todavía no hay con qué comparar";
  const d = c.total - c.anterior; return `${d === 0 ? "Igual que" : `${Math.abs(d).toLocaleString("es-MX")} ${d > 0 ? "más" : "menos"} que`} ${PERIODOS[por].contra}`;
}
export const TIPOS_21: Record<string, string> = { Office: "Oficina", Member: "Equipo", Property: "Propiedades", Client: "Clientes", Lead: "Prospectos" };
/** La lectura completa de clientes y prospectos es cada seis horas: con más de siete ya se saltó una. */
export const atrasada = (leido: string | null, ahora = Date.now()) => !leido || ahora - new Date(leido).getTime() > 7 * 60 * 60_000;
/** El tablero completo en renglones para Excel: sección, dato, valor y el valor del periodo anterior si se conoce. */
export function resumen(d: Direccion, filtros: string): (string | number | null)[][] {
  const i = d.inventario, a = d.asignaciones, g = (t: string, xs: Grupo[]) => xs.map((x) => [t, x.nombre, x.total, null]);
  return [["Sección", "Dato", "Valor", "Periodo anterior"], ["Reporte", "Periodo", PERIODOS[d.por].nombre, null], ["Reporte", "Desde", d.desde, null], ["Reporte", "Hasta", d.hasta, null], ["Reporte", "Filtros", filtros || "Ninguno", null],
    ["Prospectos", "Recibidos", d.prospectos.total, d.prospectos.anterior], ["Prospectos", "Ya tenían registro", d.yaTenianRegistro, null], ["Prospectos", "Sin propiedad ligada", d.sinPropiedad, null], ["Prospectos", "Sin teléfono", d.sinTelefono, null], ["Prospectos", "Sin medio de contacto", d.sinMedio, null], ["Prospectos", "Abiertos de cualquier fecha", d.abiertos, null], ["Prospectos", "Abiertos sin responsable", d.sinResponsable, null], ["Clientes", "Nuevos, sin filtrar", d.clientesNuevos.total, d.clientesNuevos.anterior],
    ["Propiedades", "Disponibles", i.disponibles, null], ["Propiedades", "En venta", i.venta, null], ["Propiedades", "En renta", i.renta, null], ["Propiedades", "Nuevas en el periodo", i.nuevas, null], ["Propiedades", "Retiradas en el periodo", i.retiradas, null],
    ...(a.encendida || a.evaluadas ? [["Asignaciones", "Comparadas", a.evaluadas, null], ["Asignaciones", "Coinciden", a.correctas, null], ["Asignaciones", "No coinciden", a.incorrectas, null], ["Asignaciones", "Sin poder comprobar", a.sin_determinar, null]] : [["Asignaciones", "Comparación", "Apagada", null]]),
    ...d.canales.map((c) => ["Por dónde llegaron", c.canal, c.total, c.anterior]), ...d.equipo.flatMap((p) => [["Recibidos por asesora", p.nombre, p.recibidos, null], ["Abiertos por asesora", p.nombre, p.abiertos, null], ["Propiedades que captó", p.nombre, p.propiedades, null]]),
    ...g("Zona pedida", d.zonas), ...g("Precio de lo que piden", d.presupuestos), ...g("Operación", d.operaciones), ...d.interes.map((p) => ["Propiedad con prospectos", [p.titulo, p.clave].filter(Boolean).join(" · "), p.prospectos, null])];
}
