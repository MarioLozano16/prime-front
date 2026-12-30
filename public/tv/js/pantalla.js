/* Dibuja la pantalla. No sabe de dónde vienen los datos: se le entregan con
   PantallaTV.actualizar(), .nuevoLead(), .nuevoCierre() y .conexion(). Ver LEEME.md. */
window.PantallaTV = (function () {
  var C = window.CONFIG_TV, S = window.SonidoTV;
  var estado = { conteos: {}, prospectos: {}, cierres: {}, captaciones: {} };
  var listas = [], cola = [], anunciando = false, idNuevo = null, relojNuevo;

  function $(id) { return document.getElementById(id); }
  // textContent siempre: los nombres los escriben los clientes.
  function crear(etiqueta, clase, texto) {
    var e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function miles(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function monto(n) { return C.mostrarMontos && n ? '$' + miles(n) : ''; }
  function nombre(texto, completo) {
    var p = String(texto || '').replace(/\uFFFD/g, '').trim().split(/\s+/);
    if (!p[0]) return 'Sin nombre';
    if (completo || p.length === 1) return p.join(' ');
    return p[0] + ' ' + Array.from(p[1])[0] + '.';
  }
  function asesorCorto(t) { return t ? String(t).trim().split(/\s+/).slice(0, 2).join(' ') : 'Sin asesor'; }
  function hace(fecha) {
    var min = Math.max(0, Math.floor((Date.now() - new Date(fecha).getTime()) / 60000));
    if (min < 1) return 'ahora';
    if (min < 60) return 'hace ' + min + ' min';
    if (min < 1440) return 'hace ' + Math.floor(min / 60) + ' h';
    var d = Math.floor(min / 1440);
    return 'hace ' + d + (d === 1 ? ' día' : ' días');
  }
  function unir(partes) { return partes.filter(Boolean).join(' · '); }

  /* ---------- Tamaño: todo crece o se encoge con la pantalla ---------- */
  function ajustar() {
    var w = window.innerWidth, h = window.innerHeight, vertical = w / h < 1.2;
    document.documentElement.className = vertical ? 'vertical' : 'horizontal';
    var u = vertical ? Math.min(w / 108, h / 192) : Math.min(w / 192, h / 108);
    document.documentElement.style.fontSize = u + 'px';
    listas.forEach(paginar);
  }

  /* ---------- Listas que rotan solas, sin barras de desplazamiento ---------- */
  function paginar(l) {
    var hijos = [].slice.call(l.el.children), alto = l.el.clientHeight, usado = 0;
    hijos.forEach(function (x) { x.style.display = ''; });
    l.paginas = [[]];
    hijos.forEach(function (x) {
      var a = x.offsetHeight, actual = l.paginas[l.paginas.length - 1];
      if (actual.length && usado + a > alto) { actual = []; l.paginas.push(actual); usado = 0; }
      actual.push(x);
      usado += a + parseFloat(getComputedStyle(x).marginBottom);
    });
    if (l.pagina >= l.paginas.length) l.pagina = 0;
    mostrarPagina(l);
  }
  function mostrarPagina(l) {
    l.paginas.forEach(function (pag, i) {
      pag.forEach(function (x) { x.style.display = i === l.pagina ? '' : 'none'; });
    });
  }
  function rotar() {
    if (anunciando) return;
    listas.forEach(function (l) {
      if (l.paginas.length < 2) return;
      l.el.classList.add('cambiando');
      setTimeout(function () {
        l.pagina = (l.pagina + 1) % l.paginas.length;
        mostrarPagina(l);
        l.el.classList.remove('cambiando');
      }, 500);
    });
  }

  /* ---------- Dibujo ---------- */
  function columna(padre, titulo, color, clase) {
    var s = crear('section', 'columna ' + (clase || ''));
    s.style.setProperty('--etapa', color);
    s.appendChild(crear('h2', '', titulo));
    var n = s.appendChild(crear('p', 'numero', '0'));
    var l = { el: s.appendChild(crear('div', 'lista')), numero: n, pagina: 0, paginas: [[]] };
    padre.appendChild(s); listas.push(l);
    return l;
  }
  function llenar(l, total, elementos, dibujar, vacio) {
    l.numero.textContent = miles(total);
    l.el.textContent = '';
    (elementos || []).slice(0, C.maximoPorEtapa).forEach(function (x) { l.el.appendChild(dibujar(x)); });
    if (!l.el.children.length) l.el.appendChild(crear('p', 'vacia', vacio));
    paginar(l);
  }
  function tarjetaProspecto(p) {
    var t = crear('article', 'tarjeta' + (p.id === idNuevo ? ' nueva' : ''));
    t.appendChild(crear('h3', '', nombre(p.nombre, C.nombreCompleto)));
    if (monto(p.monto)) t.appendChild(crear('p', 'monto', monto(p.monto)));
    var detalle = unir([p.operacion, p.zona]);
    if (detalle) t.appendChild(crear('p', '', detalle));
    if (p.origen) t.appendChild(crear('p', 'una-linea', p.origen));
    t.appendChild(crear('p', 'asesor una-linea', asesorCorto(p.asesor)));
    t.appendChild(p.ultimoSeguimiento
      ? crear('p', 'una-linea', hace(p.ultimoSeguimiento))
      : crear('p', 'pendiente una-linea', 'Sin seguimiento'));
    return t;
  }
  function tarjetaResultado(r) {
    var t = crear('article', 'tarjeta');
    t.appendChild(crear('h3', '', r.titulo || 'Propiedad'));
    if (monto(r.monto)) t.appendChild(crear('p', 'monto', monto(r.monto)));
    t.appendChild(crear('p', 'una-linea', asesorCorto(r.asesor)));
    return t;
  }
  function dibujar() {
    var n = estado.conteos, total = 0;
    Object.keys(n).forEach(function (k) { total += n[k] || 0; });
    $('total').textContent = miles(total);
    C.etapas.forEach(function (e, i) {
      llenar(listas[i], n[e.id], estado.prospectos[e.id], tarjetaProspecto, 'Sin prospectos');
    });
    var b = C.etapas.length;
    llenar(listas[b], n.cerrado_ganado, estado.cierres.recientes, tarjetaResultado, 'Aún no hay cierres');
    llenar(listas[b + 1], estado.captaciones.total, estado.captaciones.recientes, tarjetaResultado, 'Aún no hay captaciones');
    $('perdidos').textContent = miles(n.cerrado_perdido);
    $('otro').textContent = miles(n.otro);
  }

  /* ---------- Avisos: uno a la vez, los demás esperan ---------- */
  function siguiente() {
    var a = cola.shift();
    if (!a) return;
    anunciando = true;
    $('anuncio-tipo').textContent = a.tipo;
    $('anuncio-nombre').textContent = a.nombre;
    $('anuncio-detalle').textContent = a.detalle;
    $('anuncio-asesor').textContent = a.asesor;
    $('anuncio').className = 'anuncio visible ' + a.clase;
    S.dinero();
    setTimeout(function () {
      $('anuncio').classList.remove('visible');
      setTimeout(function () { anunciando = false; siguiente(); }, 600);
    }, C.segundosAnuncio * 1000);
  }
  function anunciar(a) { cola.push(a); if (!anunciando) siguiente(); }

  function revisarSonido() { $('aviso-sonido').classList.toggle('oculto', S.listo()); }
  function reloj() {
    var d = new Date();
    $('hora').textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    $('fecha').textContent = d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    revisarSonido();
  }

  var api = {
    actualizar: function (nuevo) {
      estado = {
        conteos: nuevo.conteos || {}, prospectos: nuevo.prospectos || {},
        cierres: nuevo.cierres || {}, captaciones: nuevo.captaciones || {}
      };
      dibujar();
    },
    nuevoLead: function (p) {
      idNuevo = p.id;
      clearTimeout(relojNuevo);
      relojNuevo = setTimeout(function () { idNuevo = null; dibujar(); }, 60000);
      listas[0].pagina = 0;
      dibujar();
      anunciar({
        clase: 'lead', tipo: 'Nuevo prospecto', nombre: nombre(p.nombre, C.nombreCompleto),
        detalle: unir([p.origen, p.operacion, p.zona, monto(p.monto)]),
        asesor: p.asesor ? 'Atiende ' + asesorCorto(p.asesor) : 'Falta asignar asesor'
      });
    },
    nuevoCierre: function (r) {
      anunciar({
        clase: 'cierre', tipo: '¡Cierre!', nombre: asesorCorto(r.asesor),
        detalle: r.titulo || '', asesor: monto(r.monto)
      });
    },
    conexion: function (enVivo) {
      $('conexion').className = 'conexion' + (enVivo ? '' : ' caida');
      $('conexion').textContent = enVivo ? 'En vivo' : 'Sin conexión, reintentando';
    }
  };

  C.etapas.forEach(function (e) { columna($('tablero'), e.nombre, e.color); });
  columna($('resultados'), 'Cerrado ganado', '#a9d8b0', 'cierres');
  columna($('resultados'), 'Captaciones', '#d3bf80');
  var otros = $('resultados').appendChild(crear('div', 'otros'));
  [['perdidos', 'Perdidos'], ['otro', 'Otro']].forEach(function (x) {
    var p = otros.appendChild(crear('p', x[0])), b = p.appendChild(crear('b', '', '0'));
    b.id = x[0]; p.appendChild(document.createTextNode(x[1]));
  });

  api.conexion(false);
  reloj(); setInterval(reloj, 1000);
  ajustar(); window.addEventListener('resize', ajustar);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustar);
  setInterval(rotar, C.segundosPorPagina * 1000);
  ['keydown', 'click'].forEach(function (ev) {
    document.addEventListener(ev, function () { S.activar().then(revisarSonido); });
  });
  // Mueve la imagen unos píxeles cada 3 minutos para cuidar el panel de la TV.
  var paso = 0;
  setInterval(function () {
    paso = (paso + 1) % 4;
    $('pantalla').style.transform = 'translate(' + [0, .4, .4, 0][paso] + 'rem,' + [0, 0, .4, .4][paso] + 'rem)';
  }, 180000);
  return api;
})();
