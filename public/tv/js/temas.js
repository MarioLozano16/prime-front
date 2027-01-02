/* Los temas: colores, figuras y adornos. Aquí no se decide cuál toca: eso lo manda Salvia.
   Todo es dibujo propio en SVG; lo que se mueve solo usa transform y opacity para no cansar a la televisión. */
window.TemasTV = (function () {
  // Figuras de 24×24. Las de línea llevan trazo; las que empiezan con «*» van rellenas.
  var F = {
    alerta: 'M12 3 22 20H2zM12 10v4M12 17v.5', reloj: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3.5 2', quien: 'M10 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M3 21c0-4 3-6 7-6M17 13.5a2.2 2.2 0 1 1 2.2 2.4c-.8.2-1 .6-1 1.4M18.2 20.5v.3',
    destello: '*M12 1.5l2.6 7.9 7.9 2.6-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6z', cambio: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4', persona: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21c0-4 3.5-6 8-6s8 2 8 6',
    palomita: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12.5l3 3 5.5-6.5', lista: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4', casco: 'M4 14a8 8 0 0 1 16 0v3h-5v-4h-2v6h-2v-6H9v4H4zM12 6V2M8 3c2.5-1.5 5.5-1.5 8 0', platica: 'M3 5h13v9H9l-4 4v-4H3zM19 9h2v9h-2v3l-3-3h-5',
    whatsapp: 'M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3M8.5 8.5c0 4 3 7 7 7l.5-2-2.3-1-1 1c-1.5-.6-2.2-1.3-2.8-2.8l1-1-1-2.3z', facebook: '*M14 22v-8h3l.6-4H14V7.7c0-1.2.5-1.9 2-1.9h1.7V2.2C17 2.1 16.2 2 15.3 2 12.2 2 10 3.9 10 7.2V10H7v4h3v8z',
    instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M17 6.8v.4', messenger: 'M12 3c-5.2 0-9 3.7-9 8.3 0 2.5 1.1 4.7 3 6.2V21l3.2-1.8c.9.2 1.8.3 2.8.3 5.2 0 9-3.7 9-8.2S17.2 3 12 3M7 13.5l3.5-3.7 3 2.4 3.5-2.4',
    casa: 'M3 11l9-8 9 8M6 9v12h12V9M10 21v-6h4v6', telefono: 'M6 3h4l1.5 5L9 10c1 2.5 2.5 4 5 5l2-2.5 5 1.5v4c0 1.5-1 2.5-2.5 2.5C10 20.5 3.5 14 3.5 5.5 3.5 4 4.5 3 6 3', globo_red: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    estallido: 'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19', corona: 'M3 18 2 7l5.5 4L12 4l4.5 7L22 7l-1 11zM3 21h18', corazon: '*M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.5-10 13',
    flor: '*M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 1c2.2 0 3.6 3.3 2.4 6.3L12 8l-2.4-.7C8.4 4.3 9.8 1 12 1M23 12c0 2.2-3.3 3.6-6.3 2.4L16 12l.7-2.4C19.7 8.4 23 9.8 23 12M12 23c-2.2 0-3.6-3.3-2.4-6.3L12 16l2.4.7C15.6 19.7 14.2 23 12 23M1 12c0-2.2 3.3-3.6 6.3-2.4L8 12l-.7 2.4C4.3 15.6 1 14.2 1 12',
    hoja: '*M21 3C9 3 3 8 3 15c0 1.5.3 2.8.8 4L14 9 5.5 21C15 22 21 15 21 3', palma: 'M12 22V4M12 8C9 7 7 5 6 2M12 8c3-1 5-3 6-6M12 13c-4-1-6-3-7-6M12 13c4-1 6-3 7-6M12 18c-4-1-6-3-7-6M12 18c4-1 6-3 7-6', globo: '*M12 1.5c-4.2 0-7 3.2-7 7.2 0 4.3 3.2 8 6 8.8l-1 2h4l-1-2c2.8-.8 6-4.5 6-8.8 0-4-2.8-7.2-7-7.2M11.6 19.5h.8V23h-.8z',
    libro: 'M12 6c-2-2-5-2.5-9-2.5v15c4 0 7 .5 9 2.5 2-2 5-2.5 9-2.5v-15c-4 0-7 .5-9 2.5M12 6v15', estrella: '*M12 2l3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7l-6.3 3.6 1.5-7.1L1.8 9.4 9 8.6z', sol: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M19.4 4.6l-1.8 1.8M6.4 17.6l-1.8 1.8',
    luna: '*M15 2a10 10 0 1 0 7 14A9 9 0 0 1 15 2', arbol: 'M12 2l5 7h-3l5 6h-4l5 5H4l5-5H5l5-6H7zM12 20v3', trofeo: 'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3c0 4 2 5 4 5M17 5h4c0 4-2 5-4 5M12 14v4M8 21h8M9.5 18h5', copo: 'M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M12 6l-2.5-2M12 6l2.5-2M12 18l-2.5 2M12 18l2.5 2',
    punto: '*M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16', papelito: '*M5 8h14v7H5z', petalo: '*M12 2c6 5 6 14 0 20C6 16 6 7 12 2'
  };
  var oro = ['#e8c872', '#fff1c4', '#c9a24b'], mx = ['#2f9e63', '#f4efe2', '#d2473f'], fiesta = ['#f0b43c', '#e0508c', '#8a5cc4', '#3fb0a0'];
  // Los días de siempre: doce ambientes de la casa que se turnan. Veinticuatro días sin repetir, porque luego vuelven con otra luz.
  var DIARIAS = 'arcos ciudad diagonales portales ondas ventanas terreno tejados plano haces panal escalera', LUCES = ['#1d1a12', '#1a1c22', '#21180f', '#17201c', '#221a1a'], OROS = ['#d9c58b', '#e3c27a', '#d6c9a4'];
  // e: escenas que se turnan por día (js/escenas.js) · a: acento · b: luz del fondo · figura: junto al saludo · cae: lo que flota · de: sus colores · guia: adorno de arriba
  var T = {
    normal:         { a: '#d9c58b', b: '#1d1a12', e: DIARIAS },
    anio_nuevo:     { a: '#efcf78', b: '#4a380f', e: 'fuegos destellos', figura: 'estallido', cae: 'punto', de: oro, sube: true, guia: 'luces' },
    fin_de_anio:    { a: '#efcf78', b: '#4a380f', e: 'destellos fuegos', figura: 'reloj', cae: 'punto', de: oro, sube: true, guia: 'luces' },
    reyes:          { a: '#ecc862', b: '#2c1c48', e: 'desierto', figura: 'corona', cae: 'estrella', de: oro },
    san_valentin:   { a: '#f3a9b6', b: '#45141f', e: 'corazones', figura: 'corazon', cae: 'corazon', de: ['#e0647a', '#f3a9b6'], sube: true },
    mujer:          { a: '#cbb2ea', b: '#2a1c42', e: 'circulos', figura: 'flor' },
    primavera:      { a: '#f3bccb', b: '#1f3018', e: 'jardin', figura: 'flor', cae: 'petalo', de: ['#f3bccb', '#fbe3ea', '#b9d9a6'] },
    semana_santa:   { a: '#d2c3e0', b: '#221b30', e: 'vitral', figura: 'palma' },
    nino:           { a: '#8fd3f0', b: '#12303f', e: 'juguetes', figura: 'globo', cae: 'globo', de: ['#f2b53c', '#ec7468', '#5fb7e0', '#7cc47f'], sube: true, guia: 'banderines' },
    madres:         { a: '#f6b4c6', b: '#42172a', e: 'jardin', figura: 'flor', cae: 'petalo', de: ['#f6b4c6', '#e07c98', '#fbe3ea'] },
    maestro:        { a: '#d6dc8c', b: '#232a12', e: 'cuaderno', figura: 'libro' },
    padre:          { a: '#a9cbe8', b: '#14263a', e: 'montes', figura: 'estrella' },
    verano:         { a: '#ffd166', b: '#0e3a42', e: 'mar terreno ondas', figura: 'sol', cae: 'punto', de: ['#7fd6de', '#ffe3a1'], sube: true },
    patrias:        { a: '#f1e7cd', b: '#0f3322', e: 'franjas portales', figura: 'estrella', de: mx, guia: 'banderines', guiaDe: mx },
    independencia:  { a: '#f1e7cd', b: '#0f3322', e: 'franjas fuegos', figura: 'estallido', cae: 'papelito', de: mx, guia: 'papel', guiaDe: mx },
    constitucion:   { a: '#f1e7cd', b: '#16302a', e: 'franjas', figura: 'libro', de: mx, guia: 'banderines', guiaDe: mx },
    bandera:        { a: '#f1e7cd', b: '#0f3322', e: 'franjas', figura: 'estrella', de: mx, guia: 'banderines', guiaDe: mx },
    expropiacion:   { a: '#e0b56a', b: '#2a2013', e: 'torres', figura: 'estrella' },
    inicio_anio:    { a: '#a9d3e6', b: '#122c3d', e: 'horizonte montes', figura: 'sol' },
    trabajo:        { a: '#f0b777', b: '#33210f', e: 'obra', figura: 'casco' },
    cierre_anio:    { a: '#e6c987', b: '#33160f', e: 'ciudad ventanas', figura: 'casa', guia: 'luces' },
    posadas:        { a: '#f5b96b', b: '#3b1233', e: 'farolitos', figura: 'estrella', cae: 'papelito', de: fiesta, guia: 'papel', guiaDe: fiesta },
    otono:          { a: '#eda85a', b: '#38200d', e: 'hojarasca montes', figura: 'hoja', cae: 'hoja', de: ['#e08a35', '#b85c2b', '#e9bd5a'] },
    halloween:      { a: '#f79a48', b: '#2f1838', e: 'noche', figura: 'luna', guia: 'banderines', guiaDe: ['#e9792a', '#6d4391'] },
    muertos:        { a: '#f7a838', b: '#3a1438', e: 'cempasuchil', figura: 'flor', cae: 'petalo', de: ['#f59a23', '#f7c04a'], guia: 'papel', guiaDe: fiesta },
    revolucion:     { a: '#dcb681', b: '#33200f', e: 'vias', figura: 'estrella', guia: 'banderines', guiaDe: mx },
    navidad:        { a: '#e9c66b', b: '#123524', e: 'esferas pinos', figura: 'arbol', cae: 'copo', de: ['#ffffff', '#dfeaf2'], guia: 'luces', guiaDe: ['#e2564c', '#f2c75a', '#4fae78', '#f4efe2'] },
    aniversario:    { a: '#efcf78', b: '#3c2e10', e: 'laurel fuegos', figura: 'trofeo', cae: 'papelito', de: oro, guia: 'banderines', guiaDe: oro },
    cumpleanos:     { a: '#f2c065', b: '#33193a', e: 'circulos destellos', figura: 'globo', cae: 'globo', de: fiesta, sube: true, guia: 'banderines' },
    reconocimiento: { a: '#efcf78', b: '#33290f', e: 'laurel', figura: 'trofeo', cae: 'estrella', de: oro },
    meta:           { a: '#a9e0b3', b: '#12331f', e: 'laurel horizonte', figura: 'trofeo', cae: 'papelito', de: ['#a9e0b3', '#efcf78', '#f4efe2'] },
    evento:         { a: '#d9c58b', b: '#2a2413', e: 'haces', figura: 'estrella' }
  };
  var CUANTAS = { SIN: 0, SUTIL: 10, MEDIA: 18, ALTA: 28 }, FUERZA = { SIN: 0, SUTIL: .17, MEDIA: .3, ALTA: .42 }, puesto = '';
  function svg(ancho, alto) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 ' + ancho + ' ' + alto); s.setAttribute('aria-hidden', 'true'); return s; }
  function trazo(s, d, pon) { var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); Object.keys(pon || {}).forEach(function (k) { p.setAttribute(k, pon[k]); }); return s.appendChild(p), p; }
  function figura(cual) { var d = F[cual] || F.globo_red, llena = d.charAt(0) === '*', s = svg(24, 24); s.setAttribute('class', 'figura'); trazo(s, llena ? d.slice(1) : d, llena ? { fill: 'currentColor' } : { fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); return s; }

  /* Tira que cuelga en el margen de arriba: nunca tapa información. */
  function guirnalda(t) {
    var s = svg(1920, 26), de = t.guiaDe || t.de || oro, paso = t.guia === 'papel' ? 64 : 48, i, x, c;
    s.setAttribute('preserveAspectRatio', 'xMidYMin slice'); trazo(s, 'M0 2H1920', { stroke: t.a, 'stroke-opacity': .5, 'stroke-width': 1.5, fill: 'none' });
    for (i = 0; i * paso < 1920; i++) {
      x = i * paso + 6; c = { fill: de[i % de.length], 'fill-rule': 'evenodd' };
      if (t.guia === 'papel') trazo(s, 'M' + x + ' 2h52v17l-6.5 5-6.5-5-6.5 5-6.5-5-6.5 5-6.5-5-6.5 5-6.5-5zM' + (x + 26) + ' 6l5 5-5 5-5-5zM' + (x + 9) + ' 8h6v5h-6zM' + (x + 37) + ' 8h6v5h-6z', c);
      else if (t.guia === 'luces') { var p = trazo(s, 'M' + (x + 18) + ' 5c5 0 6 5 5 9-1 4-3 6-5 8-2-2-4-4-5-8-1-4 0-9 5-9', c); p.setAttribute('class', 'foco'); p.style.animationDelay = -(i % 7) * .9 + 's'; }
      else trazo(s, 'M' + x + ' 2h36l-18 22z', c);
    }
    return s;
  }
  /* Cómo toca vestir ese día. Sale solo de la fecha: no cambia durante el día ni depende de la conexión, y se sabe desde antes. */
  function deDia(tema, iso) {
    var t = T[tema] || T.normal, n = Math.floor(Date.parse(iso + 'T00:00:00Z') / 86400000) || 0, es = t.e.split(' '), normal = t === T.normal;
    return { escena: es[n % es.length], acento: normal ? OROS[n % 3] : t.a, luz: normal ? LUCES[n % 5] : t.b, lado: [50, 18, 82][Math.floor(n / es.length) % 3], volteada: Math.floor(n / es.length) % 2 === 1, colores: t.de || [] };
  }
  /* El fondo de un día, como dibujo suelto: lo usan la pantalla y el calendario de Gestión de televisiones. */
  function escena(v) {
    var s = svg(1920, 1080), g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); s.setAttribute('preserveAspectRatio', 'xMidYMid slice'); if (v.volteada) g.setAttribute('transform', 'translate(1920 0) scale(-1 1)'); s.appendChild(g);
    window.EscenasTV[v.escena]().forEach(function (x) { var c = typeof x[1] === 'number' ? v.colores[x[1]] : v.acento, p = trazo(s, x[0], x[1] === '' ? { fill: 'none', stroke: c, 'stroke-width': 2.5, 'stroke-opacity': x[2] } : { fill: c, 'fill-opacity': Math.min(1, x[2] * 3) }); g.appendChild(p); });
    return s;
  }
  function poner(h) {
    var clave = [h.tema, h.intensidad, h.animaciones, h.dia].join('|'); if (clave === puesto) return; puesto = clave;
    var t = T[h.tema] || T.normal, v = deDia(h.tema, h.dia), fondo = document.getElementById('fondo'), fuerza = FUERZA[h.intensidad] === undefined ? FUERZA.MEDIA : FUERZA[h.intensidad], r = document.documentElement.style, lluvia = document.getElementById('lluvia'), guia = document.getElementById('guia'), i, n, x, s;
    r.setProperty('--acento', v.acento); r.setProperty('--luz', v.luz); r.setProperty('--lado', v.lado + '%'); fondo.textContent = ''; fondo.setAttribute('data-escena', v.escena); if (fuerza) { fondo.appendChild(escena(v)); fondo.style.opacity = fuerza; } document.body.setAttribute('data-tema', T[h.tema] ? h.tema : 'normal'); document.body.className = h.animaciones === false ? 'quieta' : '';
    lluvia.textContent = ''; guia.textContent = ''; document.getElementById('glifo').textContent = ''; if (t.figura) document.getElementById('glifo').appendChild(figura(t.figura));
    if (t.guia && fuerza) guia.appendChild(guirnalda(t));
    n = t.cae && h.animaciones !== false ? CUANTAS[h.intensidad] === undefined ? CUANTAS.MEDIA : CUANTAS[h.intensidad] : 0;
    for (i = 0; i < n; i++) {                      // repartidas sin azar: el mismo dibujo en todas las televisiones
      x = document.createElement('span'); s = .9 + (i * 7 % 5) * .32; x.className = t.sube ? 'sube' : 'baja'; x.style.left = (i * 61.8 % 100) + '%'; x.style.width = x.style.height = (t.cae === 'punto' ? s * .6 : t.cae === 'globo' ? s * 2 : s * 1.3) + 'rem';
      x.style.color = t.de[i % t.de.length]; x.style.animationDuration = 26 + i * 5 % 19 + 's'; x.style.animationDelay = -(i * 11 % 45) + 's'; x.appendChild(figura(t.cae)); lluvia.appendChild(x);
    }
  }
  return { poner: poner, figura: figura, deDia: deDia, escena: escena, claves: Object.keys(T) };
})();
