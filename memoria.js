/* Memória de acontecimentos de cada gangue (os 15 mais recentes) */
HG.IA.Memoria = {
  frases: {
    ataque: 'foi atacada por', conquista: 'tomou território de', presente: 'recebeu um presente de',
    alianca: 'firmou aliança com', provocacao: 'foi desafiada por', defesa: 'resistiu a um ataque de',
    traicao: 'traiu', rompimento: 'encerrou a aliança com', traida: 'foi traída por', espiao: 'teve um espião descoberto por'
  },
  registrar: function (c, gid, tipo, quem) {
    var g = c.ia.gangues[gid];
    if (!g) return;
    g.memoria.unshift({ dia: c.dia, tipo: tipo, quem: quem });
    if (g.memoria.length > 15) g.memoria.length = 15;
  },
  /* quem atacou esta gangue nos últimos 5 dias */
  agressor: function (c, gid) {
    var m = c.ia.gangues[gid].memoria.filter(function (e) {
      return (e.tipo === 'ataque' || e.tipo === 'provocacao' || e.tipo === 'traida') && c.dia - e.dia <= 5;
    })[0];
    return m ? m.quem : null;
  },
  texto: function (m) {
    return this.frases[m.tipo] + ' ' + HG.U.esc(HG.State.gangue(m.quem).nome);
  }
};
