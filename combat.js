/* Disputa puramente matemática: Força, Defesa e Experiência abstratas */
HG.Combat = {
  poder: function (a) { return a.f * 0.4 + a.d * 0.35 + a.x * 0.25; },
  impossivel: function (eu, rival) { return rival.f > eu.f * 1.5 && rival.d > eu.d * 1.5; },
  vence: function (eu, rival) {
    if (this.impossivel(eu, rival)) return false;
    return this.poder(eu) * HG.U.rand(0.85, 1.15) > this.poder(rival) * HG.U.rand(0.85, 1.15);
  },
  chance: function (eu, rival) {
    var v = 0;
    for (var i = 0; i < 400; i++) if (this.vence(eu, rival)) v++;
    return Math.round(v / 4);
  },
  /* jogador + equipe + apoio da gangue existente conforme o cargo */
  equipe: function (c) {
    var j = c.jogador, f = j.forca, d = j.defesa, x = j.exp;
    c.integrantes.forEach(function (m) { f += m.forca * 0.6; d += m.defesa * 0.6; x += m.exp * 0.3; });
    if (c.tipo === 'entrar') {
      var g = c.ia.gangues[c.gangId], parte = [0.15, 0.25, 0.35, 0.5, 0.7][HG.State.degrau()];
      f += g.f * parte; d += g.d * parte; x += g.x * parte;
    }
    return { f: Math.round(f), d: Math.round(d), x: Math.round(x) };
  },
  defensor: function (c, t) {
    var dono = c.donos[t.id];
    if (!dono) return { f: 8 + t.valor * 6, d: 8 + t.valor * 6, x: t.valor * 3 };
    var g = c.ia.gangues[dono], k = t.sede ? 0.8 : 0.35;
    return { f: Math.round(g.f * k + t.valor * 3), d: Math.round(g.d * k + t.valor * 4), x: Math.round(g.x * k) };
  }
};

HG.UI.acoes.disputar = function (tid) {
  var c = HG.State.c, C = HG.Combat, t = HG.Map.territorio(tid), dono = c.donos[tid];
  var eu = C.equipe(c), rival = C.defensor(c, t);
  var aliada = dono && HG.IA.Relacoes.status(c, c.gangId, dono) === 'ALIADO';
  var aviso = C.impossivel(eu, rival) ? '<p class="tag red">Adversário muito superior: vitória impossível.</p>' :
    '<p>Chance estimada: <b>' + C.chance(eu, rival) + '%</b></p>';
  HG.UI.modal('Disputar ' + t.nome, '<p>Sua equipe: F ' + eu.f + ' · D ' + eu.d + ' · X ' + eu.x + '</p><p>Defensores: F ' + rival.f +
    ' · D ' + rival.d + ' · X ' + rival.x + '</p>' + aviso + (aliada ? '<p class="tag red">Atacar uma aliada rompe a aliança.</p>' : '') +
    '<p class="sub">3h · energia 30 · alerta +15</p>', HG.UI.botao('Disputar', 'lutar', tid, 'red bloco'));
};

HG.UI.acoes.lutar = function (tid) {
  var c = HG.State.c, C = HG.Combat, t = HG.Map.territorio(tid), dono = c.donos[tid], E = HG.Economy;
  if (dono === c.gangId || t.cidade !== c.local) return;
  if (!E.livre(30)) return;
  c.jogador.energia -= 30;
  var venceu = C.vence(C.equipe(c), C.defensor(c, t)), msg;
  if (dono) HG.IA.Motor.reagir(c, dono, 'ataque');
  if (venceu) {
    c.donos[tid] = c.gangId;
    /* vizinhos da região reagem à expansão */
    Object.keys(c.donos).forEach(function (o) {
      var g = c.donos[o];
      if (g !== c.gangId && g !== dono && HG.Map.territorio(o) && HG.Map.territorio(o).regiao === t.regiao && Math.random() < 0.3) HG.IA.Relacoes.mudar(c, c.gangId, g, -3);
    });
    c.jogador.exp += 4;
    c.reputacao += 25;
    msg = 'Vitória! ' + t.nome + ' agora é da sua gangue.';
  } else {
    c.jogador.exp += 1;
    c.jogador.energia = Math.max(0, c.jogador.energia - 15);
    c.integrantes.forEach(function (m) { m.lealdade = Math.max(1, m.lealdade - 5); });
    msg = 'Derrota em ' + t.nome + '.';
  }
  HG.Alert.somar(c, 15);
  HG.Sound.tocar(venceu ? 'vitoria' : 'derrota');
  HG.State.log(msg);
  E.passar(3);
  E.fim(msg);
};
