/** Espejo de lo que entrega la API (Api.java, Acceso.java y modelo/). Las fechas llegan en ISO UTC. */
export type Rol = "ADMIN" | "DIRECCION" | "OFICINA" | "ASESOR" | "CONSULTA";
export type Yo = { id: number; nombre: string; correo: string; rol: Rol; asesorId: number | null; debeCambiar: boolean; demo: boolean };

export type Etapa = "NUEVO" | "CONTACTADO" | "CALIFICADO" | "VISITA" | "PROPUESTA" | "NEGOCIACION" | "GANADO" | "PERDIDO" | "OTRO";
export type Reparto = "PENDIENTE" | "AVISADO" | "ACEPTADO" | "ATENDIDO" | "MANUAL";
export type Temperatura = "CALIENTE" | "TIBIO" | "FRIO";
export type Fila = {
  id: number; clienteId: number; cliente: string; telefono: string | null; canal: string; tipo: string; colega: boolean;
  etapa: Etapa; etapaEn: string; detenido: boolean; reparto: Reparto; nivel: string | null; asesorId: number | null; asesor: string | null;
  propiedad: string | null; zona: string | null; presupuesto: number | null; formaPago: string | null; plazo: string | null;
  llegoEn: string; relojEn: string | null; quedan: number | null; atendidoEn: string | null; baja: boolean; botPausado: boolean; version: number;
  prueba: boolean; temperatura: Temperatura | null;
};
export type Mensaje = { id: number; autor: "CLIENTE" | "BOT" | "PERSONA"; quien: string | null; canal: string; texto: string; en: string; estado: string | null; error: string | null };
export type Evento = { id: number; leadId: number; asesorId: number | null; tipo: string; detalle: string; autor: string; en: string };
export type Cita = {
  id: number; leadId: number; propiedadId: number | null; asesorId: number; inicio: string; lugar: string;
  estado: "PROPUESTA" | "CONFIRMADA" | "REALIZADA" | "NO_LLEGO" | "CANCELADA"; reporte: string | null; okCliente: boolean; okAsesor: boolean; okAcceso: boolean;
};
export type CitaVista = { cita: Cita; cliente: string; asesor: string | null; propiedad: string | null };
export type Detalle = { lead: Fila; mensajes: Mensaje[]; historia: Evento[]; citas: Cita[]; puedeEscribir: boolean; porQueNo: string | null };

export type Alerta = { id: number; leadId: number | null; asesorId: number | null; tipo: string; texto: string; urgente: boolean; en: string };
export type Tablero = {
  llegaron: number; atendidos: number; esperan: number; minutos: number | null;
  etapas: { etapa: Etapa; total: number; detenidos: number }[]; alertas: Alerta[]; abierto: boolean; whatsapp: boolean; bot: boolean;
};
export type Falta = { id: number; asesorId: number; leadId: number; fecha: string; en: string; cuenta: boolean; motivo: string };
export type Asesor = { id: number; nombre: string; telefono: string | null; correo: string | null; estado: "ACTIVO" | "PAUSA" | "APAGADO"; recibe: boolean; recibidosHoy: number; abiertos: number; faltas: Falta[] };
export type Guardia = { id: number; asesorId: number; fecha: string; inicio: string; fin: string };
export type PropiedadDatos = {
  clave: string; titulo: string; operacion: string; tipo: string; zona: string; precio: number; estado: string;
  caracteristicas: string; fichaUrl: string; captadorId: number | null;
};
export type Propiedad = Omit<PropiedadDatos, "fichaUrl"> & { id: number; moneda: string; fichaUrl: string | null; actualizadaEn: string };

export type Integraciones = { whatsapp: { listo: boolean; faltan: string[]; soloNumeros: number }; openai: { listo: boolean; faltan: string[] } };
export type Ajuste = { clave: string; valor: string; nota: string };
export type Prompt = { id: number; clave: string; version: number; contenido: string; publicado: boolean; autor: string; en: string };
export type AgenteEstado = {
  listo: boolean; faltan: string[]; modelo: string | null; gastoHoy: number; topeDia: number;
  turnosHoy: number; respaldosHoy: number; fallosHoy: number; ultimoError: string | null;
};
export type Accion = { id: number; herramienta: string; argumentos: Record<string, unknown> | null; resultado: string | null; ok: boolean; en: string };
export type TurnoIa = {
  id: number; estado: "PENDIENTE" | "HECHO" | "RESPALDO" | "OMITIDO"; modelo: string | null; costoUsd: number | null; tokensEntrada: number | null; tokensSalida: number | null;
  error: string | null; creadoEn: string; terminadoEn: string | null; acciones: Accion[];
};
export type Seguimiento = { id: number; paraEl: string; nota: string; estado: "PENDIENTE" | "HECHO"; autor: string };
export type AgenteLead = { resumen: string | null; temperatura: Temperatura | null; turnos: TurnoIa[]; seguimientos: Seguimiento[] };
export type Pruebas = { preparado: boolean; conversaciones: { conversacion: number; leadId: number }[] };
export type Reporte = { id: number; tipo: "MANANA" | "NOCHE" | "MANUAL"; desde: string; hasta: string; cifras: Record<string, number | string>; texto: string; conIa: boolean; en: string };
export type Auditoria = { id: number; quien: string; accion: string; objeto: string; detalle: string; en: string };
export type Usuario = { id: number; correo: string; nombre: string; rol: Rol; asesorId: number | null; activo: boolean; debeCambiar: boolean; bloqueadoHasta: string | null };
