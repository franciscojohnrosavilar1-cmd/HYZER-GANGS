/* Escolha de ação por pesos (IA baseada em regras; pode ser trocada por outro modelo) */
HG.IA.Decisoes = {
  escolher: function (c, gid) {
    var g = c.ia.gangues[gid], p = HG.IA.Personalidade.tipos[g.p];
    var pesos = { treinar: p.treinar, recrutar: p.recrutar, comerciar: p.comerciar, expandir: p.expandir, atacar: p.atacar, aliar: p.aliar };
    var agressor = HG.IA.Memoria.agressor(c, gid);
    if (agressor) { pesos.atacar += 3 * p.rancor; pesos.treinar += 2; }
    if (g.dinheiro < 100) { pesos.comerciar += 4; pesos.recrutar = 0; }
    if (c.dia < 4) pesos.atacar = 0;   /* trégua inicial */
    var total = 0, k;
    for (k in pesos) total += pesos[k];
    var sorte = Math.random() * total;
    for (k in pesos) {
      sorte -= pesos[k];
      if (sorte <= 0) return { acao: k, agressor: agressor };
    }
    return { acao: 'treinar', agressor: agressor };
  }
};
