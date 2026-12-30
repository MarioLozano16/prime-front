/* Sonido de caja registradora hecho con Web Audio: no necesita archivo de audio. */
window.SonidoTV = (function () {
  var Contexto = window.AudioContext || window.webkitAudioContext;
  var ctx = Contexto ? new Contexto() : null;

  function campana(t, tono, volumen) {
    [1, 2.01, 2.76, 5.4].forEach(function (parcial, i) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = tono * parcial;
      g.gain.setValueAtTime(volumen / (i + 1), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3 / (i * 0.6 + 1));
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 1.4);
    });
  }
  function golpe(t) {
    var n = Math.floor(ctx.sampleRate * 0.07), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.frequency.value = 2400; g.gain.value = 0.7;
    s.buffer = b; s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(t);
  }
  return {
    listo: function () { return !!ctx && ctx.state === 'running'; },
    activar: function () { return ctx ? ctx.resume() : Promise.resolve(); },
    dinero: function () {
      if (!this.listo()) return;
      var t = ctx.currentTime + 0.03;
      golpe(t); golpe(t + 0.11);
      campana(t + 0.2, 1568, 0.16); campana(t + 0.33, 2093, 0.2);
    }
  };
})();
