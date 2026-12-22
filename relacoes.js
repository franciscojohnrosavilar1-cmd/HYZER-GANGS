/* Relações entre gangues, de -100 (guerra) a 100 (aliança) */
HG.IA.Relacoes = {
  chave: function (a, b) { return a < b ? a + '|' + b : b + '|' + a; },
  valor: function (c, a, b) { return c.ia.relacoes[this.chave(a, b)] || 0; },
  definir: function (c, a, b, v) {
    if (a !== b) c.ia.relacoes[this.chave(a, b)] = HG.U.clamp(v, -100, 100);
  },
  mudar: function (c, a, b, delta) { this.definir(c, a, b, this.valor(c, a, b) + delta); },
  etiqueta: function (s) {
    return '<span class="tag ' + (s === 'ALIADO' ? 'ok' : s === 'RIVAL' ? 'red' : '') + '">' + s + '</span>';
  },
  status: function (c, a, b) {
    var v = this.valor(c, a, b);
    return v >= 50 ? 'ALIADO' : v <= -50 ? 'RIVAL' : 'NEUTRO';
  }
};
