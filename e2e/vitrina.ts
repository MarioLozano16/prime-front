import type { Asesor, CitaVista, Etapa, Fila, Mensaje, Propiedad } from "../lib/tipos";
import { fila, turno, type Mundo } from "./servidor";

/** Los personajes ficticios de la maqueta Salvia, para comparar pantalla contra pantalla. Solo viven en las pruebas. */
const AGENTES = ["Sofía Vega", "Isabel Mora", "Miriam Ríos", "Claudia Ortega", "Diego León", "Natalia Gil"];
const CASAS = ([["628451", "Casa en Palmira", "Palmira", "VENTA", 6850000, 3, 3, 280], ["628612", "Casa en Vista Hermosa", "Vista Hermosa", "VENTA", 7500000, 4, 4, 342], ["629177", "Casa en Delicias", "Delicias", "VENTA", 5250000, 3, 2, 225],
  ["628503", "Casa en Acapantzingo", "Acapantzingo", "RENTA", 34500, 4, 3.5, 290], ["628882", "Loft en Lomas de Cortés", "Lomas de Cortés", "RENTA", 18500, 1, 1, 115], ["629054", "Casa en Río Mayo", "Río Mayo", "VENTA", 8390000, 4, 4, 390]] as const)
  .map(([clave, titulo, zona, operacion, precio, recamaras, banos, superficieM2], i): Propiedad => ({ id: i + 1, clave, titulo, operacion, tipo: "Casa", zona, precio, moneda: "MXN", estado: i === 5 ? "EN_CONTRATO" : "ACTIVA", caracteristicas: "", fichaUrl: null, captadorId: 1, actualizadaEn: "2026-12-20T12:00:00Z", recamaras, banos, superficieM2, fotoUrl: null }));
const hora = (h: string) => `2026-12-22T${String(Number(h.slice(0, 2)) + 6).padStart(2, "0")}${h.slice(2)}:00Z`;
const LEADS = ([["Valeria Torres", "VISITA", 0, 0, 7000000, "¿Podría ser a las 5:30 de la tarde?", "10:35", 0], ["Diego Ramírez", "NUEVO", -1, 5, 8500000, "Busco algo cerca de Río Mayo.", "10:32", 3], ["Inés Martínez", "CONTACTADO", 1, 1, 7600000, "¿Me comparte la ubicación?", "10:28", 1],
  ["Jorge Cruz", "PROPUESTA", 3, 2, 5400000, "Perfecto, nos vemos mañana.", "10:17", 0], ["Mariana Flores", "NUEVO", -1, 3, 34500, "Me interesa poner mi casa en renta.", "10:02", 2], ["Santiago Gil", "GANADO", 5, 2, 5300000, "Gracias por la información.", "09:55", 0],
  ["Camila Ríos", "CALIFICADO", 0, 3, 36000, "¿Aceptan mascotas?", "09:41", 1], ["Andrés Pérez", "NEGOCIACION", 2, 1, 8000000, "Ya tengo mi crédito aprobado.", "09:22", 1], ["Andrea Fuentes", "VISITA", 1, 1, 7900000, "Confirmo mi visita de las 3.", "09:15", 0],
  ["Rodrigo Vélez", "VISITA", 2, 2, 5800000, "A las 4:15 está bien, gracias.", "09:10", 0], ["Ana Vidal", "NUEVO", -1, 2, 5600000, "¿Me puede contactar un asesor?", "09:05", 0], ["Darío Leal", "CONTACTADO", 1, 3, 35000, "¿Tiene más opciones en la zona?", "08:58", 0],
  ["Nora León", "CALIFICADO", 2, 4, 20000, "¿Puedo visitar el loft esta semana?", "08:52", 0], ["Luis Cano", "GANADO", 5, 5, 8400000, "Gracias por la atención.", "08:42", 0], ["María Fernanda Hernández de la Garza y Villaseñor", "PERDIDO", 3, 1, null, "Ya compré con otra inmobiliaria, muchas gracias por todo.", "08:30", 0]] as const)
  .map(([cliente, etapa, a, p, presupuesto, ultimoTexto, h, sinResponder], i): Fila => fila({
    id: i + 1, clienteId: i + 1, cliente, etapa: etapa as Etapa, asesorId: a < 0 ? null : a + 1, asesor: a < 0 ? null : AGENTES[a], reparto: a < 0 ? "MANUAL" : i === 6 ? "AVISADO" : "ATENDIDO", nivel: a < 0 ? "MANUAL" : "GUARDIA", quedan: i === 6 ? 7 : null, relojEn: null,
    propiedad: `${CASAS[p].clave} · ${CASAS[p].titulo}`, propiedadId: p + 1, zona: CASAS[p].zona, presupuesto, tipo: i === 4 ? "ARRENDADOR" : CASAS[p].operacion === "VENTA" ? "COMPRADOR" : "ARRENDATARIO", ultimoTexto, ultimoEn: hora(h), ultimoAutor: "CLIENTE", sinResponder, telefono: `7770000${101 + i}`, llegoEn: hora("08:20"),
    temperatura: i === 0 ? "CALIENTE" : null, detenido: i === 3,
  }));
const men = (id: number, autor: Mensaje["autor"], texto: string, h: string, estado: string | null = null): Mensaje => ({ id, autor, quien: null, canal: "WHATSAPP", texto, en: hora(h), estado, error: null });
const cita = (id: number, lead: number, h: string, ok: boolean): CitaVista => { const l = LEADS[lead], p = CASAS[l.propiedadId! - 1]; return { cita: { id, leadId: l.id, propiedadId: p.id, asesorId: l.asesorId!, inicio: hora(h), lugar: p.zona, estado: ok ? "CONFIRMADA" : "PROPUESTA", reporte: null, okCliente: true, okAsesor: ok, okAcceso: ok }, cliente: l.cliente, asesor: l.asesor, propiedad: p.titulo }; };
const asesores = AGENTES.map((nombre, i): Asesor => ({ id: i + 1, nombre, telefono: "7770000007", correo: null, estado: i === 4 ? "PAUSA" : "ACTIVO", recibe: true, recibidosHoy: 1, abiertos: LEADS.filter((l) => l.asesorId === i + 1 && !["GANADO", "PERDIDO"].includes(l.etapa)).length, faltas: [] }));

export const vitrina = (): Partial<Mundo> => ({
  leads: LEADS, propiedades: CASAS, citas: [cita(1, 8, "15:00", true), cita(2, 9, "16:15", true), cita(3, 0, "17:30", false)],
  hilos: { 1: [men(1, "CLIENTE", "Hola, vi la casa en Palmira con alberca.\n¿Sigue disponible?", "10:32"), men(2, "BOT", "¡Hola, Valeria! ¿Se refiere a la casa de tres recámaras en Palmira que está en $6,850,000?", "10:33", "LEIDA"), men(3, "CLIENTE", "Sí, esa misma. Me gustaría conocerla hoy.", "10:34"), men(4, "BOT", "¿Qué horario le queda bien? Le pediré a su asesora que confirme la disponibilidad.", "10:35", "LEIDA"), men(5, "CLIENTE", "¿Podría ser a las 5:30 de la tarde?", "10:35")] },
  pruebas: { preparado: true, conversaciones: [{ conversacion: 1, leadId: 1 }] },
  agente: { resumen: "Busca una casa con alberca y tres recámaras en Palmira.", temperatura: "CALIENTE", turnos: [turno({ modelo: "gpt-6-luna", motivoModelo: "Tarea habitual de interpretación." })], seguimientos: [] },
  consulta: { texto: "Le recomiendo empezar por estos pendientes de hoy.", origen: "SISTEMA", modelo: null, propuesta: null, registros: [{ tipo: "LEAD", id: 2, leadId: 2, titulo: "Diego Ramírez", detalle: "Sin asesor · Río Mayo" }, { tipo: "LEAD", id: 5, leadId: 5, titulo: "Mariana Flores", detalle: "Sin asesor · Acapantzingo" }, { tipo: "CITA", id: 3, leadId: 1, titulo: "Valeria Torres · 17:30", detalle: "Palmira · Por confirmar" }] },
  extra: { "GET /asesores": () => ({ cuerpo: asesores }) },
});
