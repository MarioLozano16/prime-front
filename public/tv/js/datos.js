/* Conecta la pantalla con Salvia. No dibuja nada: solo usa PantallaTV (ver pantalla.js).
   Pide lo suyo a /api/v1/tv con la sesión de la persona; aquí no hay claves ni se habla con 21Online. */
(function () {
  var T = window.PantallaTV, CADA = 15000, ESPERA = 20000, REPINTA = 60000;
  var version = '', datos = null, vistos = null, pintado = 0, fallas = 0, reloj, pidiendo = false;

  function pedir(ruta, opciones) {
    var corta = window.AbortController ? new AbortController() : null, o = opciones || {}, t;
    o.credentials = 'same-origin'; o.cache = 'no-store'; if (corta) o.signal = corta.signal;
    return Promise.race([
      fetch('/api/v1' + ruta, o).then(function (r) { return r.text().then(function (x) { return { estado: r.status, texto: x }; }); }),
      new Promise(function (_, no) { t = setTimeout(function () { if (corta) corta.abort(); no(new Error('tardó')); }, ESPERA); })
    ]).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }

  /* La misma renovación que el CRM, en el mismo turno entre pestañas: un refresco repetido cerraría la sesión. */
  function renovar() {
    function hacer() {
      return pedir('/auth/yo').then(function (r) {
        if (r.estado === 200) return true;
        if (r.estado !== 401) throw new Error('sin servidor');
        return pedir('/auth/inicio').then(function () {
          var c = document.cookie.split('; ').filter(function (x) { return x.indexOf('XSRF-TOKEN=') === 0; })[0];
          return pedir('/auth/refrescar', { method: 'POST', headers: { 'X-XSRF-TOKEN': c ? decodeURIComponent(c.slice(11)) : '' } });
        }).then(function (x) {
          if (x.estado >= 200 && x.estado < 300) return true;
          if (x.estado === 401) return false;
          throw new Error('no se pudo renovar');
        });
      });
    }
    return navigator.locks ? navigator.locks.request('jl-refresco', hacer) : hacer();
  }
  /* Sin permiso no se queda nada a la vista. */
  function fuera() { datos = null; T.actualizar({}); T.conexion(false); location.replace('/tv/entrar'); }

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

  function leer(renovado) {
    return pedir('/tv?version=' + encodeURIComponent(version)).then(function (r) {
      if (r.estado === 401 && !renovado) return renovar().then(function (si) { if (si) return leer(true); fuera(); });
      if (r.estado === 401 || r.estado === 403) return fuera();
      if (r.estado !== 200) throw new Error('respondió ' + r.estado);
      var x = JSON.parse(r.texto);
      if (x.datos) { pintar(traducir(x.datos)); version = x.version; } else if (Date.now() - pintado > REPINTA) pintar();
      avisar(x.avisos); T.conexion(x.enVivo); fallas = 0;
    });
  }
  function vuelta() {
    clearTimeout(reloj); if (pidiendo) return; pidiendo = true;
    function sigue() { pidiendo = false; reloj = setTimeout(vuelta, Math.min(60000, CADA * Math.pow(2, Math.max(0, fallas - 1)))); }
    leer(false).then(sigue, function () { fallas++; T.conexion(false); sigue(); });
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
