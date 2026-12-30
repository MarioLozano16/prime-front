/* Ajustes de la pantalla. */
window.CONFIG_TV = {
  segundosPorPagina: 12,     // cada cuánto rotan las tarjetas que no caben
  segundosAnuncio: 9,        // duración del aviso grande
  maximoPorEtapa: 20,        // tarjetas que rotan por etapa (las primeras que lleguen)
  mostrarMontos: false,      // oculto a propósito: decisión de la oficina
  nombreCompleto: false,     // false: "Laura M."   true: "Laura Mendoza Ruiz"
  // Etapas del tablero, en orden. "id" es la clave que llega en los datos.
  etapas: [
    { id: 'nuevo',       nombre: 'Nuevo',       color: '#a9bccb' },
    { id: 'contactado',  nombre: 'Contactado',  color: '#7fb4cf' },
    { id: 'calificado',  nombre: 'Calificado',  color: '#cdbd72' },
    { id: 'visita',      nombre: 'Visita',      color: '#e0a552' },
    { id: 'propuesta',   nombre: 'Propuesta',   color: '#9aa8e0' },
    { id: 'negociacion', nombre: 'Negociación', color: '#b9a0dc' }
  ]
};
