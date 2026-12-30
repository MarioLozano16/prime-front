/* Pide un código, lo enseña en QR y espera a que Dirección autorice esta televisión.
   La llave llega en una cookie que esta página no puede leer; el QR solo lleva el código, que dura cinco minutos. */
(function () {
  var pedir = window.pedirTV, CADA = 3000, SOLAS = 6;
  var vence = 0, solas = 0, turno = 0, espera;
  function $(id) { return document.getElementById(id); }
  function ajustar() {
    var w = window.innerWidth, h = window.innerHeight, vertical = w / h < 1.2;
    document.documentElement.className = vertical ? 'vertical' : 'horizontal';
    document.documentElement.style.fontSize = (vertical ? Math.min(w / 108, h / 192) : Math.min(w / 192, h / 108)) + 'px';
  }
  function decir(titulo, ayuda) { $('titulo').textContent = titulo; $('ayuda').textContent = ayuda; }
  function conexion(bien) { $('conexion').textContent = bien ? 'Esperando autorización' : 'Sin conexión, reintentando'; $('conexion').className = bien ? '' : 'caida'; }
  function tablero() { document.getElementById('vincular').className = 'sale'; setTimeout(function () { location.replace('/tv'); }, 700); }
  function parar(titulo, ayuda) { vence = 0; document.body.className = 'vencido'; $('resta').textContent = ''; $('conexion').textContent = ''; decir(titulo, ayuda); }

  function nuevo() {
    var mio = ++turno; clearTimeout(espera);
    pedir('/auth/inicio').then(function () {
      var c = document.cookie.split('; ').filter(function (x) { return x.indexOf('XSRF-TOKEN=') === 0; })[0];
      return pedir('/tv/solicitud', { method: 'POST', headers: { 'X-XSRF-TOKEN': c ? decodeURIComponent(c.slice(11)) : '' } });
    }).then(function (r) {
      if (mio !== turno) return;
      if (r.estado !== 200) throw new Error('respondió ' + r.estado);
      var x = JSON.parse(r.texto), q = window.qrcode(0, 'M');
      q.addData(location.origin + '/televisiones#' + x.codigo); q.make();
      $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); $('clave').textContent = x.codigo;
      vence = Date.now() + x.segundos * 1000; document.body.className = '';
      decir('Vincula esta televisión con Salvia', 'Escanea el código QR desde tu celular o escribe el código en Gestión de televisiones.');
      conexion(true); contar(); espera = setTimeout(function () { mirar(mio); }, CADA);
    }).catch(function () { if (mio !== turno) return; conexion(false); espera = setTimeout(nuevo, 10000); });
  }
  function mirar(mio) {
    pedir('/tv/solicitud').then(function (r) {
      if (mio !== turno) return;
      if (r.estado !== 200) throw new Error('respondió ' + r.estado);
      var e = JSON.parse(r.texto).estado; conexion(true);
      if (e === 'LISTA') { turno++; vence = 0; document.body.className = 'lista'; decir('Televisión vinculada', 'Abriendo la pantalla…'); $('conexion').textContent = ''; setTimeout(tablero, 1500); return; }
      if (e === 'RECHAZADA') return parar('No se autorizó esta televisión', 'Si fue un error, presiona OK para pedir otro código.');
      // Se renueva sola un rato; después espera a que alguien la use, para no pedir códigos toda la noche.
      if (e === 'VENCIDA') { if (++solas < SOLAS) return nuevo(); return parar('El código venció', 'Presiona OK para generar otro.'); }
      espera = setTimeout(function () { mirar(mio); }, CADA);
    }).catch(function () { if (mio !== turno) return; conexion(false); espera = setTimeout(function () { mirar(mio); }, CADA * 2); });
  }
  function contar() {
    if (!vence) return; var s = Math.max(0, Math.round((vence - Date.now()) / 1000));
    $('resta').textContent = 'Vence en ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
  }

  ajustar(); window.addEventListener('resize', ajustar); setInterval(contar, 1000);
  $('otro').addEventListener('click', function () { solas = 0; nuevo(); }); $('otro').focus();
  // Quien guardó esta dirección en favoritos y ya está vinculado va directo a la pantalla.
  pedir('/tv/pantalla').then(function (r) { if (r.estado === 200) location.replace('/tv'); else nuevo(); }, nuevo);
})();
