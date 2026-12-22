/* Efeitos próprios sintetizados: "DAN DAN" (vitória) e "DON DON" (derrota) */
HG.Sound = {
  ctx: null,
  ultimo: '',
  efeitos: {
    vitoria: { notas: [880, 1175], onda: 'triangle', dur: 0.22, harmonico: 2 },
    derrota: { notas: [146, 98], onda: 'sine', dur: 0.45, harmonico: 0.5 }
  },
  tocar: function (nome) {
    var a = HG.Storage.data.ajustes, e = this.efeitos[nome];
    this.ultimo = nome;
    if (!a.som || !a.volume) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      var ctx = this.ctx || (this.ctx = new AC());
      if (ctx.state === 'suspended') ctx.resume();
      e.notas.forEach(function (freq, i) {
        var t = ctx.currentTime + i * (e.dur + 0.04);
        [[freq, 1], [freq * e.harmonico, 0.35]].forEach(function (par) {
          var o = ctx.createOscillator(), g = ctx.createGain();
          o.type = e.onda;
          o.frequency.setValueAtTime(par[0], t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.exponentialRampToValueAtTime(a.volume * par[1] * 0.6, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t + e.dur);
          o.connect(g);
          g.connect(ctx.destination);
          o.start(t);
          o.stop(t + e.dur);
        });
      });
    } catch (x) { /* aparelho sem áudio: o jogo segue normalmente */ }
  }
};
HG.UI.acoes.testarSom = function (nome) {
  if (!HG.Storage.data.ajustes.som) return HG.UI.toast('Os efeitos estão desligados.');
  HG.Sound.tocar(nome);
};
HG.UI.acoes.ligarSom = function () {
  var a = HG.Storage.data.ajustes;
  a.som = !a.som;
  HG.Storage.save();
  HG.UI.atualizar();
};
