/* Conecta la pantalla con Salvia. No dibuja nada del tablero: solo usa PantallaTV (ver pantalla.js).
   Pide lo suyo con la llave de esta televisión, que va en una cookie que aquí no se puede leer. No habla con 21Online. */
(function () {
  var T = window.PantallaTV, pedir = window.pedirTV, APP = '2.0', CADA = 15000, REPINTA = 60000, SIN_RED = 15 * 60000;
  var version = '', datos = null, vistos = null, pintado = 0, fallas = 0, buena = Date.now(), recibida = '', pendiente = null, reloj, pidiendo = false;

  /* Lo que se ve cuando no debe haber datos: al abrir, en pausa o tras mucho tiempo sin conexión. */
  var tapa = document.body.appendChild(document.createElement('div'));
  tapa.id = 'tapa'; tapa.setAttribute('role', 'status');
  tapa.innerHTML = '<div><img src="/tv/img/logo-sello.png" alt=""><img src="/tv/img/logo-nombre.png" alt="Century 21 JL Prime"></div><h1></h1><p></p>';
  function tapar(titulo, texto) { tapa.children[1].textContent = titulo; tapa.children[2].textContent = texto; tapa.className = ''; }
  function destapar() { tapa.className = 'fuera'; }
  tapar('Conectando…', '');
  function vaciar() { datos = null; version = ''; vistos = null; T.actualizar({}); }
  function fuera() { vaciar(); tapar('Conectando…', ''); location.replace('/tv/vincular'); }

  /* La API no da el último seguimiento: en ese lugar va cuándo entró el prospecto, y se dice así. */
  function tarjeta(p) { return { id: p.id, nombre: p.nombre, origen: p.origen, asesor: p.asesor, operacion: p.operacion, zona: p.zona, ultimoSeguimiento: p.entrada }; }
  function traducir(d) {
    var ps = {}; Object.keys(d.prospectos).forEach(function (k) { ps[k] = d.prospectos[k].map(tarjeta); });
    return { conteos: d.conteos, prospectos: ps, cierres: d.cierres, captaciones: d.captaciones };
  }
  function etiquetas() {
    [].forEach.call(document.querySelectorAll('#tablero .tarjeta > p:last-child'), function (p) {
      var t = p.textContent;
      if (t === 'Sin seguimiento') { p.textContent = 'Sin fecha de entrada'; p.className = 'una-linea'; }
      else if (t === 'ahora' || t.indexOf('hace ') === 0) p.textContent = 'Entró ' + t;
    });
  }
  /* Se marca lo que cambió para que entre con suavidad; lo que sigue igual no se mueve. */
  function numeros() { return [].map.call(document.querySelectorAll('.numero'), function (n) { return n.textContent; }); }
  function ids(d) { var x = {}; if (d) Object.keys(d.prospectos).forEach(function (k) { d.prospectos[k].forEach(function (p) { x[k + p.id] = 1; }); }); return x; }
  function pintar(nuevo) {
    var antes = numeros(), habia = datos ? ids(datos) : null;
    if (nuevo) datos = nuevo;
    if (!datos) return;
    T.actualizar(datos); pintado = Date.now();
    if (!nuevo || !habia) return;
    [].forEach.call(document.querySelectorAll('.numero'), function (n, i) {
      if (n.textContent === antes[i]) return;
      n.classList.remove('cambia'); void n.offsetWidth; n.classList.add('cambia');
    });
    var columnas = document.querySelectorAll('#tablero .lista');
    window.CONFIG_TV.etapas.forEach(function (e, i) {
      var cartas = columnas[i].querySelectorAll('.tarjeta');
      (datos.prospectos[e.id] || []).forEach(function (p, j) { if (cartas[j] && !habia[e.id + p.id]) cartas[j].classList.add('llega'); });
    });
  }
  function avisar(avisos) {
    var primera = vistos === null, antes = vistos || {}; vistos = antes;
    if (Object.keys(vistos).length > 500) { vistos = {}; }
    avisos.forEach(function (a) {
      var ya = antes[a.id]; vistos[a.id] = 1;
      if (primera || ya) return;                 // al abrir no se anuncia lo que ya estaba
      if (a.tipo === 'LEAD') T.nuevoLead(tarjeta(a.prospecto)); else T.nuevoCierre(a.cierre);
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
      var v = x.vista;
      if (v.datos) { pintar(traducir(v.datos)); version = v.version; } else if (Date.now() - pintado > REPINTA) pintar();
      avisar(v.avisos); T.conexion(v.enVivo); destapar();
      // Primero se confirma y luego se cumple: así una recarga nunca se repite.
      if (avisada && pendiente) { var que = pendiente; pendiente = null; recibida = ''; if (que === 'RECARGAR') return location.reload(); }
      else if (x.orden) { recibida = x.orden.id; pendiente = x.orden.que; if (pendiente === 'ACTUALIZAR') version = ''; return leer(); }
    });
  }
  function vuelta() {
    clearTimeout(reloj); if (pidiendo) return; pidiendo = true;
    function sigue() { pidiendo = false; reloj = setTimeout(vuelta, Math.min(60000, CADA * Math.pow(2, Math.max(0, fallas - 1)))); }
    leer().then(sigue, function () {
      fallas++; T.conexion(false);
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

  if (window.MutationObserver) new MutationObserver(etiquetas).observe(document.getElementById('tablero'), { childList: true, subtree: true });
  despierta(); vuelta();
})();
