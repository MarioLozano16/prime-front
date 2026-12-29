/** Lo que entrega /api/v1/direccion. «anterior» es el mismo tramo del periodo pasado; vacío si entonces no había registros. */
export type Cuenta = { total: number; anterior: number | null };
export type Direccion = {
  por: Por; desde: string; hasta: string; registrosDesde: string | null; prospectos: Cuenta; clientesNuevos: Cuenta; clientes: number;
  yaTenianRegistro: number; sinTelefono: number; sinPropiedad: number; sinMedio: number; abiertos: number; sinResponsable: number;
  serie: { desde: string; prospectos: number; clientes: number }[]; canales: { canal: string; total: number; anterior: number | null }[];
  equipo: { nombre: string; activa: boolean; recibidos: number; abiertos: number; propiedades: number }[]; interes: { id: number | null; clave: string; titulo: string | null; prospectos: number }[];
  inventario: { disponibles: number; venta: number; renta: number; sin_captadora: number; sin_foto: number; sin_descripcion: number };
  asignaciones: { encendida: boolean; evaluadas: number; correctas: number; incorrectas: number; por_configuracion: number; sin_determinar: number };
  sincronizacion: { tipo: string; total: number; leido: string | null; falla: string | null }[]; consultasMes: number; consultasTope: number;
};
export type Por = "dia" | "semana" | "mes";
/** Cómo se lee cada periodo: el que va contra el mismo tramo del anterior. */
export const PERIODOS: Record<Por, { nombre: string; contra: string; serie: string }> = {
  dia: { nombre: "Hoy", contra: "ayer a esta hora", serie: "Por día" }, semana: { nombre: "Esta semana", contra: "la semana pasada a esta altura", serie: "Por semana" }, mes: { nombre: "Este mes", contra: "el mes pasado a esta altura", serie: "Por mes" },
};
/** En números, no en porcentaje: de 1 a 3 no es «200 %», son dos más. */
export function contra(c: Cuenta, por: Por) {
  if (c.anterior === null) return "Todavía no hay con qué comparar";
  const d = c.total - c.anterior; return `${d === 0 ? "Igual que" : `${Math.abs(d).toLocaleString("es-MX")} ${d > 0 ? "más" : "menos"} que`} ${PERIODOS[por].contra}`;
}
export const TIPOS_21: Record<string, string> = { Office: "Oficina", Member: "Equipo", Property: "Propiedades", Client: "Clientes", Lead: "Prospectos" };
/** La lectura completa de clientes y prospectos es cada seis horas: con más de siete ya se saltó una. */
export const atrasada = (leido: string | null, ahora = Date.now()) => !leido || ahora - new Date(leido).getTime() > 7 * 60 * 60_000;
