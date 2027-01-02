/* Conecta la pantalla con Salvia. No dibuja nada del tablero: solo usa PantallaTV (ver pantalla.js).
   Pide lo suyo con la llave de esta televisión, que va en una cookie que aquí no se puede leer. No habla con 21Online. */
(function () {
  var T = window.PantallaTV, pedir = window.pedirTV, APP = '4.0', CADA = 15000, REPINTA = 60000, SIN_RED = 15 * 60000, PISO_VIEJO = 5 * 60000;
  var version = '', datos = null, vistos = null, pintado = 0, fallas = 0, buena = Date.now(), de = null, recibida = '', pendiente = null, reloj, pidiendo = false, piso = 0;

  /* Lo que se ve cuando no debe haber datos: al abrir, en pausa o tras mucho tiempo sin conexión. */
  var tapa = document.body.appendChild(document.createElement('div'));
  tapa.id = 'tapa'; tapa.setAttribute('role', 'status');
  tapa.innerHTML = '<div><img src="/tv/img/logo-sello.png" alt=""><img src="/tv/img/logo-nombre.png" alt="Century 21 JL Prime"></div><h1></h1><p></p>';
  function tapar(titulo, texto) { tapa.children[1].textContent = titulo; tapa.children[2].textContent = texto; tapa.className = ''; }
  function destapar() { tapa.className = 'fuera'; }
  tapar('Conectando…', '');
  function vaciar() { datos = null; version = ''; vistos = null; T.actualizar({}); T.vivos(null); }
  function fuera() { vaciar(); tapar('Conectando…', ''); location.replace('/tv/vincular'); }

  function pintar(nuevo) { if (nuevo) datos = nuevo; if (!datos) return; T.actualizar(datos); pintado = Date.now(); }
  function avisar(avisos) {
    var primera = vistos === null, antes = vistos || {}; vistos = antes;
    if (Object.keys(vistos).length > 500) { vistos = {}; }
    avisos.forEach(function (a) {
      var ya = antes[a.id]; vistos[a.id] = 1;
      if (primera || ya) return;                 // al abrir no se anuncia lo que ya estaba
      if (a.tipo === 'LEAD') T.nuevoLead(a.prospecto); else T.nuevoCierre(a.cierre);
    });
  }

  function estado() {
    var p = window.devicePixelRatio || 1;
    return '?version=' + encodeURIComponent(version) + '&mide=' + Math.round(innerWidth * p) + 'x' + Math.round(innerHeight * p) + '&sonido=' + window.SonidoTV.listo()
      + '&completa=' + !!(document.fullscreenElement || document.webkitFullscreenElement) + '&app=' + APP + (recibida ? '&recibida=' + recibida : '');
  }
  function leer() {
    var avisada = recibida;
    return pedir('/tv/pantalla' + estado()).then(function (r) {
      var x; try { x = JSON.parse(r.texto); } catch (_) { x = {}; }
      if (r.estado === 401 && x.estado === 'SIN_VINCULO') return fuera();   // solo esto es «ya no está vinculada»; lo demás es falla de conexión
      if (r.estado !== 200 || !x.estado) throw new Error('respondió ' + r.estado);
      fallas = 0; buena = Date.now();
      if (x.estado === 'SUSPENDIDA') { vaciar(); return tapar('Pantalla en pausa', 'Se reactiva desde Gestión de televisiones, en Salvia.'); }
      var v = x.vista; if (x.ahora) T.ahora(x.ahora); if (x.ambiente) T.ambiente(x.ambiente);
      if (x.piso) { T.vivos(x.piso); piso = Date.now(); } else if (Date.now() - piso > PISO_VIEJO) T.vivos(null);       // si una lectura no lo trae se conserva un rato: no se queda la pantalla vacía
      if (v.datos) { pintar(v.datos); version = v.version; } else if (Date.now() - pintado > REPINTA) pintar();
      avisar(v.avisos); de = v.al || de; T.conexion(v.enVivo, de); destapar();
      // Primero se confirma y luego se cumple: así una recarga nunca se repite.
      if (avisada && pendiente) { var que = pendiente; pendiente = null; recibida = ''; if (que === 'RECARGAR') return location.reload(); }
      else if (x.orden) { recibida = x.orden.id; pendiente = x.orden.que; if (pendiente === 'ACTUALIZAR') version = ''; return leer(); }
    });
  }
  function vuelta() {
    clearTimeout(reloj); if (pidiendo) return; pidiendo = true;
    function sigue() { pidiendo = false; reloj = setTimeout(vuelta, Math.min(60000, CADA * Math.pow(2, Math.max(0, fallas - 1)))); }
    leer().then(sigue, function () {
      fallas++; T.conexion(false, datos && de);
      if (Date.now() - buena > SIN_RED) { vaciar(); tapar('Sin conexión', 'En cuanto regrese, la pantalla se actualiza sola.'); }
      sigue();
    });
  }

  /* OK, Enter o clic: el sonido lo activa pantalla.js; aquí, pantalla completa. */
  function completa() {
    var d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
    if (!f || document.fullscreenElement || document.webkitFullscreenElement) return;
    var p = f.call(d); if (p && p.catch) p.catch(function () {});
  }
  document.addEventListener('click', completa);
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.keyCode === 13) completa(); });

  /* Que la TV no se duerma mientras se ve la pantalla, si el navegador sabe hacerlo. */
  function despierta() { if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(function () {}); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { despierta(); vuelta(); } });
  window.addEventListener('online', vuelta);

  /* Vista previa desde Gestión de televisiones: datos inventados y a la vista, sin pedir nada. Lo que va tras «#» no llega a ningún servidor. */
  function previa() {
    var h = {}, t = Date.now(); location.hash.slice(1).split('&').forEach(function (x) { var i = x.indexOf('='); try { h[x.slice(0, i)] = decodeURIComponent(x.slice(i + 1)); } catch (_) { /* dirección mal escrita */ } });
    function hace(m) { return new Date(t - m * 60000).toISOString(); }
    var nombres = ['Cliente A.', 'Cliente B.', 'Cliente C.', 'Cliente D.', 'Cliente E.', 'Cliente F.', 'Cliente G.', 'Cliente H.', 'Cliente I.', 'Cliente J.'], canales = ['WhatsApp', 'Facebook', 'Instagram', 'Messenger', 'Portal', 'Formulario'], cuantos = {}, ps = {}, n = {};
    var vivos = Object.keys(window.CONFIG_TV.estados).map(function (e, i) { cuantos[e] = 1; var corre = e === 'POR_VENCER' || e === 'ASIGNADO', libre = /SIN_ASESOR|NUEVO|PERFILANDO|CENTURIONSITO/.test(e); return { id: 'v' + i, nombre: nombres[i], canal: canales[i % 6], asesor: libre ? null : 'Asesor Ejemplo', operacion: i % 2 ? 'Renta' : 'Compra', zona: 'Zona de ejemplo', entrada: hace(e === 'NUEVO' ? 2 : i * 13 + 8), estado: e, van: corre ? e === 'ASIGNADO' ? 3 : 12 : null, total: corre ? 15 : null }; });
    window.CONFIG_TV.etapas.forEach(function (e, i) { n[e.id] = 48 - i * 8; ps[e.id] = nombres.slice(0, 6 - i).map(function (x, j) { return { id: e.id + j, nombre: x, origen: canales[j % 6], asesor: 'Asesor Ejemplo', operacion: 'Compra', zona: 'Zona de ejemplo', entrada: hace(60 * (j + 1)) }; }); }); n.cerrado_ganado = 3; n.cerrado_perdido = 4; n.otro = 2;
    var turnos = [{ nombre: 'Asesor Ejemplo', desde: '09:00', hasta: '14:00', ahora: true }, { nombre: 'Asesora Ejemplo', desde: '14:00', hasta: '18:00' }];
    T.ambiente({ tema: h.previa, dia: /^\d{4}-\d\d-\d\d$/.test(h.dia) ? h.dia : undefined, titulo: h.titulo, mensaje: h.mensaje, intensidad: h.intensidad, animaciones: h.animaciones !== 'no', oculta: (h.oculta || '').split(',').filter(Boolean), mensajes: ['Vista previa con datos de ejemplo'].concat(h.mensajes ? h.mensajes.split('|') : []) });
    pintar({ conteos: n, prospectos: ps, cierres: { recientes: [{ titulo: 'Casa de ejemplo', asesor: 'Asesor Ejemplo' }] }, captaciones: { total: 2, recientes: [{ titulo: 'Terreno de ejemplo', asesor: 'Asesora Ejemplo' }] } });
    T.vivos({ abierta: true, hoy: 10, cuantos: cuantos, vivos: h.vacia ? [] : vivos, guardias: { hoy: turnos, proximas: [] } }); T.conexion(true); document.getElementById('conexion').textContent = 'Vista previa · datos de ejemplo'; destapar();
  }
  if (location.hash.indexOf('#previa=') === 0) return previa();
  despierta(); vuelta();
})();
