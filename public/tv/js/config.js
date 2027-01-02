/* Ajustes de la pantalla. Los temas, mensajes y qué partes se ven se cambian desde Salvia, en Gestión de televisiones. */
window.CONFIG_TV = {
  segundosPorPagina: 12,     // cada cuánto rotan las tarjetas que no caben
  segundosAnuncio: 9,        // duración del aviso grande
  maximoPorEtapa: 20,        // tarjetas que rotan por etapa (las primeras que lleguen)
  mostrarMontos: false,      // oculto a propósito: decisión de la oficina
  // Etapas del tablero, en orden. "id" es la clave que llega en los datos.
  etapas: [
    { id: 'nuevo',       nombre: 'Nuevo',       color: '#a8a498' },
    { id: 'contactado',  nombre: 'Contactado',  color: '#b5ac92' },
    { id: 'calificado',  nombre: 'Calificado',  color: '#c2b38b' },
    { id: 'visita',      nombre: 'Visita',      color: '#d0bc84' },
    { id: 'propuesta',   nombre: 'Propuesta',   color: '#dfc87f' },
    { id: 'negociacion', nombre: 'Negociación', color: '#f0d67c' }
  ],
  // Cada estado se distingue por su palabra y su figura, no solo por el color.
  estados: {
    DIRECCION:     { nombre: 'Requiere Dirección', varios: 'para Dirección',  color: '#ff8a80', figura: 'alerta' },
    POR_VENCER:    { nombre: 'Por vencer',         varios: 'por vencer',      color: '#ffb25c', figura: 'reloj' },
    SIN_ASESOR:    { nombre: 'Falta asignar',      varios: 'sin asignar',     color: '#ffd666', figura: 'quien' },
    NUEVO:         { nombre: 'Recién llegado',     varios: 'recién llegados', color: '#f6ecd0', figura: 'destello' },
    REASIGNADO:    { nombre: 'Reasignado',         varios: 'reasignados',     color: '#d3b3f5', figura: 'cambio' },
    ASIGNADO:      { nombre: 'Asignado',           varios: 'asignados',       color: '#9cc7f2', figura: 'persona' },
    ACEPTADO:      { nombre: 'Aceptado',           varios: 'aceptados',       color: '#7fdcd0', figura: 'palomita' },
    PERFILANDO:    { nombre: 'En perfilamiento',   varios: 'en perfilamiento', color: '#c9d98a', figura: 'lista' },
    CENTURIONSITO: { nombre: 'Con Centurionsito',  varios: 'con Centurionsito', color: '#d3bf80', figura: 'casco' },
    ATENCION:      { nombre: 'En atención humana', varios: 'en atención',     color: '#9fe0ab', figura: 'platica' }
  }
};
