/* Una petición a Salvia con límite de tiempo. Lo usan la pantalla y la vinculación. */
window.pedirTV = function (ruta, opciones) {
  var corta = window.AbortController ? new AbortController() : null, o = opciones || {}, t;
  o.credentials = 'same-origin'; o.cache = 'no-store'; if (corta) o.signal = corta.signal;
  return Promise.race([
    fetch('/api/v1' + ruta, o).then(function (r) { return r.text().then(function (x) { return { estado: r.status, texto: x }; }); }),
    new Promise(function (_, no) { t = setTimeout(function () { if (corta) corta.abort(); no(new Error('tardó')); }, 20000); })
  ]).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
};
