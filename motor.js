/* Executa o turno diário das gangues e as reações ao jogador */
HG.IA.Motor = {
  criarMundo: function () {
    var ia = { gangues: {}, relacoes: {} };
    HG.GANGUES.forEach(function (g, i) {
      var nivel = 1 + (i * 7) % 4;   /* 1 a 4 */
      ia.gangues['g' + i] = {
        p: g[2], f: nivel * 30 + HG.U.int(0, 20), d: nivel * 30 + HG.U.int(0, 20), x: nivel * 12,
        dinheiro: nivel * 300, membros: nivel * 8 + HG.U.int(0, 6), memoria: []
      };
    });
    for (var i = 0; i < HG.GANGUES.length; i += 2) {
      ia.relacoes[HG.IA.Relacoes.chave('g' + i, 'g' + (i + 1))] = HG.U.int(-60, 40);
    }
    /* algumas alianças e rivalidades já existem no mundo */
    [[1, 3], [8, 19], [21, 23]].forEach(function (p) { ia.relacoes[HG.IA.Relacoes.chave('g' + p[0], 'g' + p[1])] = 70; });
    [[4, 11], [7, 15]].forEach(function (p) { ia.relacoes[HG.IA.Relacoes.chave('g' + p[0], 'g' + p[1])] = -70; });
    return ia;
  },
  /* aliados podem trair o jogador, mas é raro; alianças entre a IA também acabam */
  aliancas: function (c) {
    var R = HG.IA.Relacoes;
    Object.keys(c.ia.relacoes).forEach(function (k) {
      if (c.ia.relacoes[k] < 50) return;
      var par = k.split('|');
      if (par.indexOf(c.gangId) < 0) {
        if (Math.random() < 0.02) {
          c.ia.relacoes[k] = 0;
          HG.IA.Memoria.registrar(c, par[0], 'rompimento', par[1]);
        }
        return;
      }
      var id = par[0] === c.gangId ? par[1] : par[0];
      var p = HG.IA.Personalidade.tipos[c.ia.gangues[id].p];
      if (c.dia < 4 || Math.random() > 0.008 * p.traicao) return;
      if (c.espioes[id] && Math.random() < 0.6) {
        HG.State.log('Seu espião em ' + HG.State.gangue(id).nome + ' avisou sobre uma traição e você a evitou.');
        return;
      }
      HG.IA.Motor.trair(c, id);
    });
  },
  /* espiões do jogador (descobertos às vezes) e infiltrados rivais na equipe dele */
  espionagem: function (c) {
    var R = HG.IA.Relacoes;
    Object.keys(c.espioes).forEach(function (id) {
      if (Math.random() > 0.03) return;
      delete c.espioes[id];
      R.mudar(c, c.gangId, id, -40);
      HG.IA.Memoria.registrar(c, id, 'espiao', c.gangId);
      HG.State.log('Seu espião em ' + HG.State.gangue(id).nome + ' foi descoberto!');
    });
    c.infiltrados.forEach(function () { c.jogador.dinheiro = Math.max(0, c.jogador.dinheiro - 10); });
    if (!c.integrantes.length) return;
    Object.keys(c.ia.gangues).forEach(function (id) {
      if (id === c.gangId || c.infiltrados.some(function (x) { return x.gid === id; })) return;
      var s = R.status(c, id, c.gangId);
      if (Math.random() < (s === 'RIVAL' ? 0.02 : s === 'NEUTRO' ? 0.004 : 0)) c.infiltrados.push({ gid: id, dia: c.dia });
    });
  },
  trair: function (c, id) {
    var perda = Math.min(250, Math.round(c.jogador.dinheiro * 0.2)), nome = HG.State.gangue(id).nome;
    c.jogador.dinheiro -= perda;
    HG.IA.Relacoes.definir(c, c.gangId, id, -70);
    HG.IA.Memoria.registrar(c, id, 'traicao', c.gangId);
    var texto = 'TRAIÇÃO! ' + nome + ' rompeu a aliança e causou um prejuízo de ' + HG.U.money(perda) + '.';
    HG.State.log(texto);
    HG.State.aviso = texto;
  },
  reagir: function (c, gid, evento) {
    var R = HG.IA.Relacoes, p = HG.IA.Personalidade.tipos[c.ia.gangues[gid].p];
    if (evento === 'ataque') R.mudar(c, c.gangId, gid, -35 * p.rancor);
    if (evento === 'presente') R.mudar(c, c.gangId, gid, p.aliar >= 2 ? 18 : 12);
    HG.IA.Memoria.registrar(c, gid, evento, c.gangId);
  },
  turno: function (c) {
    var self = this, sofreu = false;
    this.aliancas(c);
    this.espionagem(c);
    Object.keys(c.ia.gangues).forEach(function (gid) {
      var g = c.ia.gangues[gid], d = HG.IA.Decisoes.escolher(c, gid), R = HG.IA.Relacoes;
      if (d.acao === 'treinar') { g.f += 1; g.d += 1; g.x += 1; }
      else if (d.acao === 'recrutar' && g.dinheiro >= 100) { g.dinheiro -= 100; g.membros++; g.f += 1; g.d += 1; }
      else if (d.acao === 'comerciar') g.dinheiro += 120;
      else if (d.acao === 'aliar') {
        var outro = 'g' + HG.U.int(0, HG.GANGUES.length - 1);
        if (outro !== gid && outro !== c.gangId) R.mudar(c, gid, outro, 10);
      } else if (d.acao === 'expandir') self.expandir(c, gid);
      else if (d.acao === 'atacar' && c.espioes[gid] && !HG.State.log('Espião avisa: ' + HG.State.gangue(gid).nome + ' planeja atacar.') && self.atacar(c, gid, d.agressor, sofreu)) sofreu = true;
    });
    /* rancores e amizades esfriam devagar */
    Object.keys(c.ia.relacoes).forEach(function (k) {
      var v = c.ia.relacoes[k];
      if (Math.abs(v) < 50) c.ia.relacoes[k] = v > 0 ? Math.max(0, v - 1) : Math.min(0, v + 1);
    });
  },
  expandir: function (c, gid) {
    var regioes = {};
    var todos = HG.Map.mundo().territorios;
    todos.forEach(function (t) { if (c.donos[t.id] === gid) regioes[t.regiao] = true; });
    var livres = todos.filter(function (t) { return regioes[t.regiao] && !c.donos[t.id]; });
    if (livres.length && Math.random() < 0.3) c.donos[HG.U.pick(livres).id] = gid;
  },
  atacar: function (c, gid, agressor, jaSofreu) {
    var R = HG.IA.Relacoes, todos = HG.Map.mundo().territorios, regioes = {};
    todos.forEach(function (t) { if (c.donos[t.id] === gid) regioes[t.regiao] = true; });
    var alvos = todos.filter(function (t) {
      var dono = c.donos[t.id];
      if (!dono || dono === gid || t.sede) return false;
      if (R.status(c, gid, dono) === 'ALIADO') return false;
      return dono === agressor || (regioes[t.regiao] && R.valor(c, gid, dono) <= -15);
    });
    if (!alvos.length) return false;
    var alvo = HG.U.pick(alvos), dono = c.donos[alvo.id], doJogador = dono === c.gangId;
    /* no máximo um ataque por dia contra o jogador */
    if (doJogador && (jaSofreu || Math.random() > 0.5)) return false;
    var g = c.ia.gangues[gid];
    var atk = { f: g.f * 0.4, d: g.d * 0.4, x: g.x * 0.4 };
    var def = doJogador && c.tipo === 'criar' ? HG.Combat.equipe(c) : HG.Combat.defensor(c, alvo);
    if (doJogador && c.infiltrados.some(function (x) { return x.gid === gid; })) def = { f: def.f * 0.85, d: def.d * 0.85, x: def.x };
    var venceu = HG.Combat.vence(atk, def);
    if (venceu) c.donos[alvo.id] = gid;
    R.mudar(c, gid, dono, -10);
    if (c.ia.gangues[dono]) HG.IA.Memoria.registrar(c, dono, 'ataque', gid);
    HG.IA.Memoria.registrar(c, gid, venceu ? 'conquista' : 'defesa', dono);
    if (doJogador) {
      HG.State.log(HG.State.gangue(gid).nome + (venceu ? ' tomou ' : ' tentou tomar ') + alvo.nome + (venceu ? '.' : ' e foi repelida.'));
    }
    return doJogador;
  }
};
