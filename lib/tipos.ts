/** Espejo de lo que entrega la API (Api.java, Acceso.java y modelo/). Las fechas llegan en ISO UTC. */
export type Rol = "ADMIN" | "DIRECCION" | "OFICINA" | "ASESOR" | "CONSULTA" | "MARKETING";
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
  ultimoTexto: string | null; ultimoEn: string | null; ultimoAutor: "CLIENTE" | "BOT" | "PERSONA" | null; sinResponder: number; propiedadId: number | null; origen: string | null; origenUrl: string | null; de21: boolean;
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
  llegaron: number; medibles?: number; atendidos: number; esperan: number; minutos: number | null;
  etapas: { etapa: Etapa; total: number; detenidos: number }[]; alertas: Alerta[]; abierto: boolean; whatsapp: boolean; bot: boolean;
};
export type Falta = { id: number; asesorId: number; leadId: number | null; casoId?: number | null; fecha: string; en: string; cuenta: boolean; motivo: string; evidencia?: string | null };
export type Asesor = { id: number; nombre: string; telefono: string | null; correo: string | null; estado: "ACTIVO" | "PAUSA" | "APAGADO"; recibe: boolean; recibidosHoy: number; abiertos: number; faltas: Falta[]; puesto?: string | null; foto?: string | null; gestion?: GestionAsesor | null };
/** Lo que solo administran Administración y Dirección. */
export type GestionAsesor = { whatsapp: string | null; validado: string | null; avisos: boolean; haceGuardia: boolean; observaciones: string; externoId: string | null; en21: string | null; leido: string | null; ultimaFicha: string | null };
export type AsignacionAsesor = { caso_id: number; cliente: string; motivo: string; estado: string; asignado_en: string | null; creado_en: string };
export type FichaAsesor = { id: number; caso_id: number; tipo: "ASIGNACION" | "REASIGNACION" | "ACTUALIZACION" | "PARCIAL" | "COORDINAR"; reenvio: number; quien: string; asesor: string | null; prospecto: string | null; telefono: string | null; wa_id: string | null; intentos: number; seguimiento: string; en: string; completa_en: string | null; respondio: string | null; estado: string; error: string | null; en21: string | null };
export type FichasAsesores = { desde: string | null; falta: string | null; numero: string | null; plantillas: Record<string, string>; filas: FichaAsesor[] };
export type Guardia = { id: number; asesorId: number; fecha: string; inicio: string; fin: string };
/** Un día de una persona, de /asignaciones/disponibilidad. */
export type Disponible = { id: number; nombre: string; inicio: string | null; fin: string | null; origen: "SALVIA" | "21ONLINE" | null; impide: string | null; calendario: boolean; leido_en: string | null; error: string | null; atrasado: boolean; pausas: { id: number; desde: string; hasta: string | null; motivo: string }[]; citas: { inicio: string; fin: string; titulo: string }[] };
export type DiaGuardias = { fecha: string; cerrado: boolean; inicio: string; fin: string; turnos: number; personas: number; huecos: { desde: string; hasta: string }[]; avisos: string[] };
export type Cobertura = { dias: DiaGuardias[]; proximos: { dias: number; abiertos: number; completos: number; incompletos: number; vacios: number }[]; ultima: string | null };
export type PropiedadDatos = {
  clave: string; titulo: string; operacion: string; tipo: string; zona: string; precio: number; estado: string;
  caracteristicas: string; fichaUrl: string; captadorId: number | null;
  recamaras: number | null; banos: number | null; superficieM2: number | null; fotoUrl: string | null; descripcion?: string;
};
export type Propiedad = Omit<PropiedadDatos, "fichaUrl"> & { precioOculto?: boolean; precioOcultoDe?: "PERSONA" | "API_ANTERIOR" | "SIN_DATO"; id: number; moneda: string; fichaUrl: string | null; actualizadaEn: string; origenId?: string | null; construccion?: number | null; terreno?: number | null; estacionamientos?: number | null; alberca?: boolean | null; jardin?: boolean | null; clave21?: string | null; claveGi?: string | null; giSinVerificar?: string | null; captador?: string | null };
export type DetallePropiedad = { precios: { antes: number; despues: number; en: string }[]; registroDesde: string | null; de21: boolean; leida: string | null; parecidas: { id: number; clave: string; titulo: string; zona: string; precio: number; moneda: string; operacion: string; fotoUrl: string | null; razones: string[] }[] };
export type Coincidencia = {
  leadId: number; cliente: string; asesora: string | null; busca: string; preguntar: string[]; preferencia: string; vigencia: "RECIENTE" | "POR_CONFIRMAR" | "ANTIGUA"; supuesto?: boolean; propiedadId: number; clave: string; titulo: string; zona: string; precio: number; moneda: string; operacion: string;
  razones: string[]; noCumple: string[]; faltan: string[]; estado: "POR_REVISAR" | "REVISADA" | "DESCARTADA"; quien: string | null; revisadaEn: string | null; cambio: boolean;
};
export type CoincidenciasCliente = { busca: string | null; preguntar: string[]; preferencia: string | null; vigencia: Coincidencia["vigencia"] | null; supuesto?: boolean; total: number; porRevisar: number; cumplen: Coincidencia[]; casi: Coincidencia[] };
export type CoincidenciasPropiedad = { total: number; porRevisar: number; antiguas: number; cumplen: Coincidencia[]; casi: Coincidencia[] };
export type AccionInventario = "NUEVA" | "CAMBIA" | "IGUAL" | "OMITIDA" | "ERROR";
export type RenglonInventario = { fila: number; id: string; clave: string; titulo: string; accion: AccionInventario; motivo: string | null; cambios: { campo: string; antes: string; despues: string }[] };
export type Inventario = { total: number; cuenta: Record<AccionInventario, number>; avisos: number; asesoresSinAlta?: string[]; huella: string; filas: RenglonInventario[] };

type Cuenta = { total: number; anterior: number; serie: number[] };
export type Resumen = { desde: string; hasta: string; zona: string; nuevos: Cuenta; contactados: Cuenta; visitas: Cuenta; cierres: Cuenta; medibles?: number; dias: { fecha: string; actual: number; anterior: number }[] };
export type Actividad = {
  id: number; en: string; herramienta: string; titulo: string; ok: boolean; resultado: string; criterio: string | null; modelo: string | null; duracionMs: number | null;
  tokensEntrada: number | null; tokensSalida: number | null; costoUsd: number | null; leadId: number | null; cliente: string | null; motivoModelo?: string | null;
};
export type Limite = "OK" | "CERCA" | "ALCANZADO";
export type Inteligencia = {
  agente: { estado: "ACTIVO" | "PAUSA" | "DESCONECTADO" | "SIN_CREDENCIALES"; detalle: string | null; modelo: string | null; conversaciones: number; enVisita: number; sinAsesor: number };
  consumo: { desde: string; hasta: string; moneda: string; total: number; hoy: number; topeDia: number; limite: Limite; topeMes?: number | null; limiteMes?: Limite | null; porModelo: { modelo: string; costo: number; tokensEntrada: number; tokensSalida: number; llamadas: number }[] };
  actividad: Actividad[];
};
export type Tema = "ATENCION" | "VISITAS" | "SIN_ASESOR" | "CONSUMO";
export type Propuesta = { id: number; titulo: string; resumen: string; venceEn: string };
export type Consulta = { propuesta?: Propuesta | null; texto: string; origen: "SISTEMA" | "IA"; modelo: string | null; registros: { tipo: "LEAD" | "CITA"; id: number; leadId: number | null; titulo: string; detalle: string }[] };
export type Integraciones = { whatsapp: { listo: boolean; faltan: string[]; soloNumeros: number }; redes?: { listo: boolean; responde: boolean; faltan: string[] }; openai: { listo: boolean; faltan: string[] }; cloudinary?: { listo: boolean; faltan: string[]; fotos?: number; guardadas?: number }; c21?: { listo: boolean; faltan: string[]; ultima: { fuente: "EXCEL" | "API" | "SITIO"; cuando: string; resultado: string } | null; espejo?: { tipo: "Office" | "Member" | "Property" | "Client" | "Lead"; total: number; leido: string | null; falla: string | null }[]; aplicado?: Record<string, string> } };
export type Ajuste = { clave: string; valor: string; nota: string };
export type Prompt = { id: number; clave: string; version: number; contenido: string; publicado: boolean; autor: string; en: string };
export type AgenteEstado = {
  listo: boolean; faltan: string[]; modelo: string | null; gastoHoy: number; topeDia: number;
  turnosHoy: number; respaldosHoy: number; fallosHoy: number; ultimoError: string | null;
};
export type Accion = { id: number; herramienta: string; argumentos: Record<string, unknown> | null; resultado: string | null; ok: boolean; en: string };
export type TurnoIa = {
  id: number; estado: "PENDIENTE" | "HECHO" | "RESPALDO" | "OMITIDO"; modelo: string | null; costoUsd: number | null; tokensEntrada: number | null; tokensSalida: number | null;
  error: string | null; creadoEn: string; terminadoEn: string | null; motivoModelo?: string | null; acciones: Accion[];
};
export type Seguimiento = { id: number; paraEl: string; nota: string; estado: "PENDIENTE" | "HECHO"; autor: string };
export type AgenteLead = { resumen: string | null; temperatura: Temperatura | null; turnos: TurnoIa[]; seguimientos: Seguimiento[] };
export type Pruebas = { apagado?: boolean; preparado: boolean; conversaciones: { conversacion: number; leadId: number }[] };
export type Reporte = { id: number; tipo: "MANANA" | "NOCHE" | "MANUAL"; desde: string; hasta: string; cifras: Record<string, number | string>; texto: string; conIa: boolean; en: string; cobertura?: string | null; nota?: string | null; casos?: number[] };
export type EnvioReporte = { reporteId: number; telefono: string; tipo: string; estado: string; error: string | null; en: string };
export type PlanDirectorio = { que: "DIRECTORIO" | "GUARDIAS" | "CARTERA" | "PROSPECTOS"; total: number; cuenta: Record<string, number>; huella: string; filas: { nombre: string; accion: string; motivo: string | null }[] };
export type Auditoria = { id: number; quien: string; accion: string; objeto: string; detalle: string; en: string };
export type Usuario = { id: number; correo: string; nombre: string; rol: Rol; asesorId: number | null; activo: boolean; debeCambiar: boolean; bloqueadoHasta: string | null };
export type CasoPiloto = {
  id: number; estado: "PAUSA" | "IA" | "ENTREGADO" | "HUMANO" | "BAJA"; motivo: string | null; desde: string; pensando: boolean; porSalir: number; resumen: string | null;
  perfil: Record<string, unknown>; cita: { estado: string; lugar: string; claves?: string[]; cuando?: string } | null; tiempos: { ia: number | null; persona: number | null };
  opciones: { ronda: number; numero: number; clave: string; titulo: string; zona: string; estado: "MOSTRADA" | "FAVORITA" | "DESCARTADA"; motivo: string | null }[];
  mensajes: { id: number; autor: "CLIENTE" | "BOT" | "PERSONA" | "SISTEMA" | "COMANDO" | "DIAGNOSTICO"; texto: string; via: string | null; entrega: string | null; en: string; tipo?: string | null; url?: string | null }[]; escenario?: "REAL" | "NUEVO" | "EXISTENTE";
  eventos?: { tipo: string; detalle: string; en: string }[]; etapa?: string; fase?: string; quien?: string | null;
  telefono?: string; nota?: string; asignado?: string; en21?: string | null; coincide?: boolean | null;
  notas21?: { id: number; parte: number; estado: "ENVIANDO" | "ENVIADA" | "RECHAZADA"; detalle: string | null; en: string }[];
  entrega?: { id: number; quien: string; motivo: string; nota: string; estado: string; detalle: string | null; comprobo: string | null; asignado_en: string | null; notificado_en: string | null; avisos?: number; relevos?: number } | null;
};
/** Una conversación en la lista. «en21» es quien la tiene en 21Online según la última lectura; vacío es que no consta. */
export type FilaPiloto = { id: number; quien: string | null; telefono: string; estado: CasoPiloto["estado"]; etapa: string; fase?: string; motivo: string | null; cita: boolean; ultimo?: string; autor?: string; en?: string; en21: string | null; asignado?: string; visto?: string | null; coincide?: boolean | null; nuevo?: boolean; paso?: boolean; turno?: string | null; vencido?: boolean };
export type Piloto = {
  modo: "APAGADO" | "OBSERVA" | "RESPONDE"; alcance?: "PILOTO" | "TODOS"; notas?: { solas: boolean; permitidas: boolean }; paro: boolean; paroFijo: boolean; faltan: string[]; envia: boolean; error: string | null; telefono: string | null; conLlave: boolean;
  consumoHoy: number; inventario: { activas: number; actualizado: string | null }; caso: CasoPiloto | null; ensayo: CasoPiloto | null; eventos: { tipo: string; detalle: string; en: string }[];
};

/** Lo que ve el cliente en su enlace. Si ya no está disponible solo llegan número y título. */
export interface OpcionSeleccion { numero: number; titulo: string; disponible: boolean; precio?: string; medidas?: string[]; destaca?: string[]; considerar?: string; clave?: string; fotos?: string[]; marca?: "FAVORITA" | "DESCARTADA" | null }
export interface SeleccionCliente { ronda: number; abierta: boolean; respondida: boolean; comentario: string | null; propiedades: OpcionSeleccion[] }
/** Quién es quién alrededor de un prospecto. Vacío es «no consta», nunca «nadie». */
export type Relaciones = {
  en21: boolean; asesora_prospecto: string | null; medio: string | null; entro: string | null; movimiento: string | null; es_cliente: boolean; cliente_desde: string | null; asesoras_cliente: string[]; captadora: string | null; propiedad_estado: string | null;
  contesto: { quien: string; en: string } | null; otras: { ficha: number | null; propiedad: string | null; etapa: string | null; entro: string | null; medio: string | null; asesora: string | null }[];
};
