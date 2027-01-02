/* Dibuja la pantalla. No sabe de dónde vienen los datos: se le entregan con
   PantallaTV.actualizar(), .vivos(), .ambiente(), .nuevoLead(), .nuevoCierre() y .conexion(). */
window.PantallaTV = (function () {
  var C = window.CONFIG_TV, S = window.SonidoTV, A = window.TemasTV;
  var estado = { conteos: {}, prospectos: {}, cierres: {}, captaciones: {} };
  var listas = [], cola = [], anunciando = false, idNuevo = null, relojNuevo;
  var piso = null, vistos = null, dibujado = '', amb = {}, desfase = 0, mensajes = [], turnoMensaje = 0, atrasada = false;

  function $(id) { return document.getElementById(id); }
  // textContent siempre: los nombres los escriben los clientes.
  function crear(etiqueta, clase, texto) {
    var e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function escribir(id, texto) { var e = $(id); if (e.textContent !== texto) e.textContent = texto; }
  function miles(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function monto(n) { return C.mostrarMontos && n ? '$' + miles(n) : ''; }
  function nombre(texto) {
    var p = String(texto || '').replace(/\uFFFD/g, '').trim().split(/\s+/);
    if (!p[0]) return 'Sin nombre';
    return p.length === 1 ? p[0] : p[0] + ' ' + Array.from(p[1])[0] + '.';
  }
  function asesorCorto(t) { return t ? String(t).trim().split(/\s+/).slice(0, 2).join(' ') : 'Sin asesor'; }

  /* ---------- La hora: la del servidor, siempre la del centro de México ---------- */
  function ahora() { return Date.now() + desfase; }
  // México no cambia de horario desde 2022 (UTC−6). Se resta a mano porque hay televisiones con la regla vieja.
  function mx(t) { return new Date((t === undefined ? ahora() : new Date(t).getTime()) - 6 * 3600000); }
  function dos(n) { return ('0' + n).slice(-2); }
  function hora(t) { var d = mx(t); return dos(d.getUTCHours()) + ':' + dos(d.getUTCMinutes()); }
  function fecha(d, largo) { return d.toLocaleDateString('es-MX', largo ? { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' } : { day: 'numeric', month: 'long', timeZone: 'UTC' }); }
  function dia(iso) { return new Date(iso + 'T00:00:00Z'); }
  function hoy() { return mx().toISOString().slice(0, 10); }
  function hace(f) {
    var min = Math.max(0, Math.floor((ahora() - new Date(f).getTime()) / 60000)), d = Math.floor(min / 1440);
    if (min < 1) return 'ahora';
    if (min < 60) return 'hace ' + min + ' min';
    if (min < 1440) return 'hace ' + Math.floor(min / 60) + ' h';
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
    var hijos = [].slice.call(l.el.children), alto = l.el.clientHeight, caben = l.caben && l.caben(), usado = 0;
    hijos.forEach(function (x) { x.style.display = ''; });
    l.paginas = [[]];
    hijos.forEach(function (x) {
      var a = x.offsetHeight, actual = l.paginas[l.paginas.length - 1];
      if (actual.length && (caben ? actual.length >= caben : usado + a > alto + 1)) { actual = []; l.paginas.push(actual); usado = 0; }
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

  /* ---------- Tiempo real: una ficha por prospecto reciente ---------- */
  function canal(c) {
    var t = String(c || '').toLowerCase();
    return /whats/.test(t) ? 'whatsapp' : /instagram/.test(t) ? 'instagram' : /messenger/.test(t) ? 'messenger' : /facebook/.test(t) ? 'facebook' : /tel[eé]fono|llamada|phone/.test(t) ? 'telefono' : /formulario|lead ad/.test(t) ? 'lista' : /portal|inmueble|propiedad|easybroker|mercado|lamudi|vivanuncios/.test(t) ? 'casa' : 'globo_red';
  }
  function con(figura, clase, texto) { var p = crear('p', clase); p.appendChild(A.figura(figura)); p.appendChild(crear('span', '', texto)); return p; }
  function ficha(v) {
    var e = C.estados[v.estado] || C.estados.ASIGNADO, t = crear('article', 'ficha estado-' + v.estado), falta;
    t.style.setProperty('--estado', e.color);
    t.appendChild(con(e.figura, 'ficha-estado', e.nombre));
    t.appendChild(crear('h2', '', nombre(v.nombre)));
    t.appendChild(con(canal(v.canal), 'ficha-canal', v.canal || 'Canal sin dato'));
    t.appendChild(crear('p', 'ficha-busca', unir([v.operacion, v.zona]) || '\u00a0'));
    t.appendChild(con(v.asesor ? 'persona' : e.figura === 'casco' || v.estado === 'PERFILANDO' ? 'casco' : 'quien', 'ficha-asesor', v.asesor ? asesorCorto(v.asesor) : v.estado === 'CENTURIONSITO' || v.estado === 'PERFILANDO' ? 'Centurionsito' : 'Sin asesor'));
    var pie = t.appendChild(crear('div', 'ficha-tiempo'));
    if (v.total) {                                  // solo si de verdad corre un plazo
      falta = v.total - v.van; pie.appendChild(crear('b', '', falta > 0 ? 'Quedan ' + falta + ' min' : 'Plazo vencido')); pie.appendChild(crear('span', '', 'de ' + v.total));
      var barra = pie.appendChild(crear('i', 'barra')), lleno = barra.appendChild(crear('i')); lleno.style.transform = 'scaleX(' + Math.min(1, v.van / v.total) + ')';
    } else { pie.appendChild(crear('b', '', v.entrada ? hace(v.entrada).replace(/^hace /, '') : 'Sin hora')); pie.appendChild(crear('span', '', v.entrada ? (hace(v.entrada) === 'ahora' ? 'acaba de entrar' : 'desde que entró') : '')); }
    return t;
  }
  function abre() {
    if (!piso || piso.abierta || !piso.abre) return '';
    var d = mx(piso.abre).toISOString().slice(0, 10), m = mx(ahora() + 86400000).toISOString().slice(0, 10);
    return (piso.hoyCierra ? 'Hoy la oficina está cerrada. ' : '') + 'Abrimos ' + (d === hoy() ? 'hoy' : d === m ? 'mañana' : 'el ' + fecha(dia(d), true)) + ' a las ' + hora(piso.abre);
  }
  function dibujarVivos() {
    var fuera = !piso || oculto('vivo'); if ($('vivo').hidden !== fuera) { $('vivo').hidden = fuera; listas.forEach(paginar); } if (fuera) return;
    var l = listas[0], vivos = piso.vivos || [], clave = JSON.stringify([vivos, piso.cuantos, piso.hoy, abre(), amb.titulo, vivos.map(function (v) { return v.entrada && hace(v.entrada); })]);
    if (clave === dibujado) return; dibujado = clave;
    escribir('hoy', miles(piso.hoy)); escribir('hoy-texto', piso.hoy === 1 ? 'llegó hoy' : 'llegaron hoy');
    $('cuantos').textContent = '';
    Object.keys(C.estados).forEach(function (k) {
      var n = (piso.cuantos || {})[k]; if (!n) return;
      var x = $('cuantos').appendChild(crear('li')); x.style.setProperty('--estado', C.estados[k].color); x.appendChild(A.figura(C.estados[k].figura)); x.appendChild(crear('b', '', miles(n))); x.appendChild(document.createTextNode(' ' + C.estados[k].varios));
    });
    var donde = {}; [].forEach.call(l.el.children, function (x) { if (x.id && x.offsetParent) donde[x.id] = x.getBoundingClientRect(); });
    l.el.textContent = ''; var antes = vistos, primero = -1; vistos = {};
    vivos.forEach(function (v, i) {
      var t = l.el.appendChild(ficha(v)), era = antes && antes[v.id]; t.id = 'ficha-' + v.id; var es = v.estado + '|' + (v.asesor || ''); vistos[v.id] = es;
      if (antes && era !== es) { t.classList.add(era ? 'cambio' : 'llega'); if (primero < 0) primero = i; }
    });
    $('fichas').classList.toggle('sin', !vivos.length);
    if (!vivos.length) { var v = l.el.appendChild(crear('div', 'calma')); v.appendChild(crear('p', 'calma-titulo', amb.titulo || 'Sin prospectos nuevos en las últimas 24 horas')); v.appendChild(crear('p', '', abre() || (amb.titulo ? 'Sin prospectos nuevos en las últimas 24 horas' : 'En cuanto entre uno, aparece aquí'))); }
    if (primero >= 0) l.pagina = Math.floor(primero / l.caben());       // lo que acaba de cambiar se enseña de una vez
    paginar(l); acomodar(l.el, donde);
  }

  /* Las fichas que siguen no brincan: se deslizan de donde estaban a donde quedan. */
  function acomodar(el, donde) {
    if (document.body.className === 'quieta' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    [].forEach.call(el.children, function (x) {
      var d = donde[x.id], r; if (!d || !x.animate || !x.offsetParent) return; r = x.getBoundingClientRect(); var a = d.left - r.left, b = d.top - r.top;
      if (Math.abs(a) + Math.abs(b) > 2) x.animate([{ transform: 'translate(' + a + 'px,' + b + 'px)' }, { transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    });
  }

  /* ---------- Tablero ---------- */
  function columna(padre, titulo, color, clase) {
    var s = crear('section', 'columna ' + (clase || ''));
    s.style.setProperty('--etapa', color);
    var c = s.appendChild(crear('div', 'columna-cabeza')); c.appendChild(crear('h2', '', titulo));
    var n = c.appendChild(crear('p', 'numero', '0'));
    var l = { el: s.appendChild(crear('div', 'lista')), numero: n, pagina: 0, paginas: [[]] };
    padre.appendChild(s); listas.push(l);
    return l;
  }
  function llenar(l, total, elementos, dibujar, vacio) {
    var n = miles(total); if (l.numero.textContent !== n) { if (l.lleno) { l.numero.classList.remove('cambia'); void l.numero.offsetWidth; l.numero.classList.add('cambia'); } l.numero.textContent = n; }
    l.el.textContent = '';
    (elementos || []).slice(0, C.maximoPorEtapa).forEach(function (x) {
      var t = l.el.appendChild(dibujar(x)); if (l.lleno && x.id && !l.lleno[x.id]) t.classList.add('llega');
    });
    l.lleno = {}; (elementos || []).forEach(function (x) { if (x.id) l.lleno[x.id] = 1; });
    if (!l.el.children.length) l.el.appendChild(crear('p', 'vacia', vacio));
    paginar(l);
  }
  function tarjetaProspecto(p) {
    var t = crear('article', 'tarjeta' + (p.id === idNuevo ? ' nueva' : ''));
    t.appendChild(crear('h3', '', nombre(p.nombre)));
    if (monto(p.monto)) t.appendChild(crear('p', 'monto', monto(p.monto)));
    var detalle = unir([p.operacion, p.zona]);
    if (detalle) t.appendChild(crear('p', 'una-linea', detalle));
    if (p.origen) t.appendChild(con(canal(p.origen), 'origen una-linea', p.origen));
    t.appendChild(crear('p', 'asesor una-linea' + (p.asesor ? '' : ' pendiente'), asesorCorto(p.asesor)));
    t.appendChild(crear('p', 'una-linea', p.entrada ? 'Entró ' + hace(p.entrada) : 'Sin fecha de entrada'));
    return t;
  }
  function tarjetaResultado(r) {
    var t = crear('article', 'tarjeta');
    t.appendChild(crear('h3', '', r.titulo || 'Propiedad'));
    if (monto(r.monto)) t.appendChild(crear('p', 'monto', monto(r.monto)));
    t.appendChild(crear('p', 'una-linea', asesorCorto(r.asesor)));
    return t;
  }
  function tarjetaTurno(g) {
    var t = crear('article', 'tarjeta turno' + (g.ahora && !g.descansa ? ' de-guardia' : ''));
    t.appendChild(crear('h3', '', asesorCorto(g.nombre)));
    t.appendChild(crear('p', 'una-linea', g.desde.slice(0, 5) + ' a ' + g.hasta.slice(0, 5) + (g.descansa ? ' · En descanso' : g.ahora ? ' · Ahora' : '')));
    return t;
  }
  function dibujarGuardias() {
    var l = listas[listas.length - 1], g = piso && piso.guardias, s = l.el.parentNode, fuera = !g || oculto('guardias'); s.hidden = fuera; if (fuera) return;
    var deHoy = g.hoy.length && (piso.abierta || !piso.hoyCierra && piso.abre && mx(piso.abre).toISOString().slice(0, 10) === hoy()), son = deHoy ? g.hoy : g.proximas, clave = JSON.stringify([son, deHoy, g.siguiente]); if (l.clave === clave) return; l.clave = clave;
    s.querySelector('h2').textContent = deHoy || !g.siguiente ? 'Guardia de hoy' : 'Guardia del ' + fecha(dia(g.siguiente)); llenar(l, son.length, son, tarjetaTurno, 'Sin guardias capturadas');
  }
  function dibujar() {
    var n = estado.conteos, total = 0;
    Object.keys(n).forEach(function (k) { total += n[k] || 0; });
    escribir('total', miles(total));
    C.etapas.forEach(function (e, i) { llenar(listas[i + 1], n[e.id], estado.prospectos[e.id], tarjetaProspecto, 'Sin prospectos'); });
    var b = C.etapas.length + 1;
    llenar(listas[b], n.cerrado_ganado, estado.cierres.recientes, tarjetaResultado, 'Aún no hay cierres');
    llenar(listas[b + 1], estado.captaciones.total, estado.captaciones.recientes, tarjetaResultado, 'Aún no hay captaciones');
    escribir('perdidos', miles(n.cerrado_perdido));
    escribir('otro', miles(n.otro));
  }

  /* ---------- Ambiente: el tema lo decide Salvia; aquí solo se viste la pantalla ---------- */
  function oculto(que) { return (amb.oculta || []).indexOf(que) >= 0; }
  function vestir() {
    // Sin conexión también termina a tiempo: pasado su último día vuelve la pantalla normal.
    var h = amb.hasta && hoy() > amb.hasta ? { tema: 'normal', intensidad: amb.intensidad, animaciones: amb.animaciones } : amb, cuenta = '';
    A.poner({ tema: h.tema || 'normal', intensidad: h.intensidad, animaciones: h.animaciones, dia: amb.dia || hoy() });
    if (h.tema === 'fin_de_anio' && hoy().slice(5) === '12-31') { var d = mx(), s = 86400 - d.getUTCHours() * 3600 - d.getUTCMinutes() * 60 - d.getUTCSeconds(); cuenta = 'Faltan ' + dos(Math.floor(s / 3600)) + ':' + dos(Math.floor(s / 60) % 60) + ':' + dos(s % 60) + ' para el ' + (d.getUTCFullYear() + 1); }
    escribir('saludo-titulo', h.titulo || ''); escribir('saludo-mensaje', cuenta || h.mensaje || ''); $('saludo').classList.toggle('sin', !h.titulo && !h.mensaje);
  }
  function mensaje(avanza) {
    if (avanza) turnoMensaje++; var t = mensajes.length ? mensajes[turnoMensaje % mensajes.length] : ''; if ($('mensaje').textContent === t) return;
    $('mensaje').classList.add('cambiando'); setTimeout(function () { escribir('mensaje', t); $('mensaje').classList.remove('cambiando'); pie(); }, 500);
  }
  function pie() { var v = !$('mensaje').textContent && S.listo(); if ($('pie').hidden !== v) { $('pie').hidden = v; listas.forEach(paginar); } }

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

  function revisarSonido() { $('aviso-sonido').classList.toggle('oculto', S.listo()); pie(); }
  function reloj() {
    escribir('hora', hora()); escribir('fecha', fecha(mx(), true));
    vestir(); revisarSonido();
  }

  var api = {
    ahora: function (iso) { var t = new Date(iso).getTime(); if (t) desfase = t - Date.now(); },
    actualizar: function (nuevo) {
      estado = {
        conteos: nuevo.conteos || {}, prospectos: nuevo.prospectos || {},
        cierres: nuevo.cierres || {}, captaciones: nuevo.captaciones || {}
      };
      dibujar();
    },
    vivos: function (p) { piso = p || null; if (!p) { vistos = null; dibujado = ''; } dibujarVivos(); dibujarGuardias(); },
    ambiente: function (h) {
      amb = h || {}; vestir();
      mensajes = oculto('mensajes') ? [] : (amb.mensajes || []).concat((amb.proximos || []).map(function (x) { return 'Próximo: ' + x.nombre + ', ' + fecha(dia(x.desde), true); })); mensaje(false);
      var b = C.etapas.length + 1, antes = $('resultados').className; [[listas[b].el.parentNode, 'cierres'], [listas[b + 1].el.parentNode, 'captaciones'], [$('perdidos').parentNode.parentNode, 'perdidos']].forEach(function (x) { x[0].hidden = oculto(x[1]); });
      $('resultados').className = 'resultados oculta-' + (amb.oculta || []).length; if (antes !== $('resultados').className) listas.forEach(paginar);
    },
    nuevoLead: function (p) {
      idNuevo = p.id;
      clearTimeout(relojNuevo);
      relojNuevo = setTimeout(function () { idNuevo = null; dibujar(); }, 60000);
      listas[1].pagina = 0;
      dibujar();
      anunciar({
        clase: 'lead', tipo: 'Nuevo prospecto', nombre: nombre(p.nombre),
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
    conexion: function (enVivo, desde) {
      atrasada = !enVivo; $('conexion').className = 'conexion' + (enVivo ? '' : ' caida');
      escribir('conexion', enVivo ? 'En vivo' : 'Sin conexión, reintentando');
      escribir('atraso', enVivo || !desde ? '' : 'Datos de las ' + hora(desde)); $('pantalla').className = atrasada ? 'vieja' : '';
    }
  };

  listas.push({ el: $('fichas'), pagina: 0, paginas: [[]], caben: function () { return document.documentElement.className === 'vertical' ? 6 : 4; } });
  C.etapas.forEach(function (e) { columna($('tablero'), e.nombre, e.color); });
  columna($('resultados'), 'Cerrado ganado', '#9fe0ab', 'cierres');
  columna($('resultados'), 'Captaciones', '#d3bf80');
  var otros = $('resultados').appendChild(crear('div', 'otros'));
  [['perdidos', 'Perdidos'], ['otro', 'Otro']].forEach(function (x) {
    var p = otros.appendChild(crear('p', x[0])), b = p.appendChild(crear('b', '', '0'));
    b.id = x[0]; p.appendChild(document.createTextNode(x[1]));
  });
  columna($('resultados'), 'Guardia de hoy', '#9cc7f2', 'guardia').el.parentNode.hidden = true;

  api.conexion(false);
  reloj(); setInterval(reloj, 1000);
  ajustar(); window.addEventListener('resize', ajustar);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustar);
  setInterval(function () { rotar(); mensaje(true); }, C.segundosPorPagina * 1000);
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
