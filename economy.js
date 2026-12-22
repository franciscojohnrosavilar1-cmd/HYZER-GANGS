/* Sobrevivência: energia, horário, dias, provisões, renda e missões */
HG.Economy = {
  missoes: [
    { nome: 'Trabalho leve', de: 6, ate: 18, h: 3, e: 15, min: 40, max: 80, alerta: 4, rep: 5, dif: 0 },
    { nome: 'Missão da gangue', de: 10, ate: 23, h: 5, e: 25, min: 110, max: 200, alerta: 12, rep: 14, dif: 20 },
    { nome: 'Grande missão', de: 20, ate: 4, h: 8, e: 40, min: 300, max: 550, alerta: 25, rep: 35, dif: 60 }
  ],
  chance: function (c, m) {
    return HG.U.clamp(0.9 - m.dif / 120 + (c.jogador.exp + c.integrantes.length * 3) / 200, 0.15, 0.95);
  },
  /* janela de horário; aceita virar a meia-noite */
  aberto: function (de, ate, h) { return de < ate ? h >= de && h < ate : h >= de || h < ate; },
  /* permissões administrativas dos integrantes */
  delegar: function (c) {
    var S = HG.State, j = c.jogador, pessoas = c.integrantes.length + 1;
    if (S.tem('financas') && j.provisoes < pessoas) {
      var falta = pessoas - j.provisoes, preco = falta * HG.CONFIG.precoKit;
      if (j.dinheiro >= preco) { j.dinheiro -= preco; j.provisoes += falta; }
    }
    if (S.tem('gerir') && c.integrantes.length) { var m = HG.U.pick(c.integrantes); m.forca++; m.defesa++; }
    if (S.tem('diplomacia')) Object.keys(c.ia.gangues).forEach(function (id) {
      var v = HG.IA.Relacoes.valor(c, c.gangId, id);
      if (v > 0 && v < 49) HG.IA.Relacoes.mudar(c, c.gangId, id, 2);
    });
  },
  evento: function (c) {
    if (!HG.EVENTOS.length || Math.random() > 0.2) return;
    var e = HG.U.pick(HG.EVENTOS), j = c.jogador;
    j.dinheiro = Math.max(0, j.dinheiro + (e.dinheiro || 0));
    j.provisoes = Math.max(0, j.provisoes + (e.kits || 0));
    HG.State.log(e.texto);
    if (e.alerta) HG.Alert.somar(c, e.alerta);
  },
  renda: function (c) {
    var mapa = HG.Map.mundo(), terr = 0;
    mapa.territorios.forEach(function (t) {
      if (c.donos[t.id] === c.gangId) terr += t.valor * 35 * HG.REGIOES[t.regiao][1];
    });
    if (c.tipo === 'criar') return Math.round(terr + c.integrantes.length * 8);
    var d = HG.State.degrau();
    return Math.round(HG.SALARIO[d] + c.integrantes.length * 5 + terr * 0.02 * d);
  },
  abs: function (c) { return c.dia * 24 + c.hora; },
  passar: function (horas) {
    var c = HG.State.c;
    c.hora += horas;
    while (c.hora >= 24 && !c.fim) { c.hora -= 24; c.dia++; this.novoDia(c); }
    this.vigiar(c);
  },
  /* o prazo de 6h começa a contar quando a ação que causou o alerta termina */
  vigiar: function (c) {
    if (!c.procurado || c.fim) return;
    var a = this.abs(c);
    if (c.prazo === null || c.prazo === undefined) { c.prazo = a + 6; return; }
    if (a >= c.prazo && !c.escondido) {
      c.fim = 'preso';
      c.procurado = false;
      HG.State.log('Você foi preso em ' + HG.U.data(c.dia) + '. Fim da carreira.');
      HG.State.aviso = 'Você demorou demais para se esconder e foi PRESO. A carreira terminou.';
    }
  },
  restante: function (c) { return c.prazo === null || c.prazo === undefined ? 6 : Math.max(0, c.prazo - this.abs(c)); },
  novoDia: function (c) {
    var j = c.jogador, pessoas = c.integrantes.length + 1, renda = this.renda(c);
    j.dinheiro += renda;
    this.delegar(c);
    pessoas = c.integrantes.length + 1;
    if (j.provisoes >= pessoas) {
      j.provisoes -= pessoas;
    } else {
      j.provisoes = 0;
      j.energia = Math.max(0, j.energia - 25);
      c.integrantes.forEach(function (m) { m.lealdade -= 12; });
      var sairam = c.integrantes.filter(function (m) { return m.lealdade <= 0; });
      c.integrantes = c.integrantes.filter(function (m) { return m.lealdade > 0; });
      HG.State.log('Faltou comida e água! Energia e lealdade caíram.' + (sairam.length ? ' ' + sairam.length + ' integrante(s) saíram.' : ''));
    }
    if (!c.procurado) HG.Alert.somar(c, -5);
    HG.State.log('Novo dia. Renda recebida: ' + HG.U.money(renda) + '.');
    this.evento(c);
    HG.IA.Motor.turno(c);
  },
  /* verifica promoção, salva e redesenha */
  fim: function (msg) {
    var S = HG.State, c = S.c;
    if (c.tipo === 'entrar') {
      var cargo = c.cargos[c.cargos.length - 1 - S.degrau()].id;
      if (cargo !== c.cargoId) {
        c.cargoId = cargo;
        S.log('Promoção! Novo cargo: ' + S.cargoJogador().nome + '.');
        msg = 'Promovido a ' + S.cargoJogador().nome + '!';
      }
    }
    S.salvar();
    HG.UI.ir('jogo');
    if (msg) HG.UI.toast(msg);
    if (S.aviso) { HG.UI.modal('Aviso', '<p>' + HG.U.esc(S.aviso) + '</p>'); S.aviso = null; HG.Sound.tocar('derrota'); }
  },
  /* true se a ação pode ser feita agora */
  livre: function (energia) {
    var c = HG.State.c;
    if (c.escondido) { HG.UI.toast('Alerta máximo: aguarde ou negocie.'); return false; }
    if (c.jogador.energia < energia) { HG.UI.toast('Sem energia. Descanse primeiro.'); return false; }
    return true;
  },
  view: function () {
    var c = HG.State.c, u = HG.UI, E = HG.Economy;
    var proc = c.procurado ? '<div class="card perigo"><h3>🚨 PROCURADO!</h3><p>Esconda-se em até <b>' + E.restante(c) +
      ' h</b>. Se o prazo acabar, você será preso e perde a carreira.</p>' + u.botao('Esconder-se agora', 'esconderAgora', null, 'red bloco') + '</div>' : '';
    var alerta = proc + (c.escondido ? '<div class="card perigo"><h3>Período de espera</h3><p>Os holofotes estão sobre a sua organização. Missões, treinos, viagens e disputas voltam quando o alerta cair para 50%.</p></div>' : '');
    var missoes = E.missoes.map(function (m, i) {
      return u.botao(m.nome + '<br><span class="sub">' + m.h + 'h · energia ' + m.e + ' · alerta +' + m.alerta + ' · ' +
        Math.round(E.chance(c, m) * 100) + '% · ' + HG.U.money(m.min) + '–' + HG.U.money(m.max) + '<br>das ' + m.de + 'h às ' + m.ate + 'h</span>', 'missao', i,
        'bloco' + (c.escondido || c.jogador.energia < m.e || !E.aberto(m.de, m.ate, c.hora) ? ' bloqueado' : ''));
    }).join('');
    return alerta + '<h2>Missões</h2>' + missoes +
      '<h2>Treino (2h · energia 20)</h2><div class="grade">' + u.botao('Força +3', 'treinar', 'forca') + u.botao('Defesa +3', 'treinar', 'defesa') + '</div>' +
      '<h2>Sobrevivência</h2><p class="sub">Consumo diário: ' + (c.integrantes.length + 1) + ' kit(s) de comida e água. Renda diária prevista: ' + HG.U.money(E.renda(c)) + '.</p>' +
      '<div class="grade">' + u.botao('5 kits<small>' + HG.U.money(5 * HG.CONFIG.precoKit) + '</small>', 'comprar', 5) +
      u.botao('20 kits<small>' + HG.U.money(20 * HG.CONFIG.precoKit) + '</small>', 'comprar', 20) +
      u.botao('Descansar<small>8h · energia +60</small>', 'descansar', null, 'pri') +
      u.botao('Cochilar<small>2h · energia +20</small>', 'cochilar') +
      u.botao('Encerrar o dia<small>avança até 08:00</small>', 'dormir') + '</div>' +
      '<h2>Alerta</h2><div class="grade">' + u.botao('Aguardar<small>1 dia · alerta −20</small>', 'esconder') +
      u.botao('Negociar<small>' + HG.U.money(HG.Alert.custoAcordo(c)) + '</small>', 'negociar') + '</div>';
  }
};

HG.UI.acoes.missao = function (i) {
  var c = HG.State.c, E = HG.Economy, m = E.missoes[Number(i)];
  if (!E.aberto(m.de, m.ate, c.hora)) return HG.UI.toast('Disponível das ' + m.de + 'h às ' + m.ate + 'h.');
  if (!E.livre(m.e)) return;
  c.jogador.energia -= m.e;
  var msg;
  if (Math.random() < E.chance(c, m)) {
    var ganho = HG.U.int(m.min, m.max);
    c.jogador.dinheiro += ganho;
    c.jogador.exp += 1 + Number(i) * 2;
    c.reputacao += m.rep;
    msg = m.nome + ' concluída: ' + HG.U.money(ganho) + '.';
    HG.Alert.somar(c, m.alerta);
  } else {
    msg = m.nome + ' fracassou.';
    c.jogador.exp += 1;
    HG.Alert.somar(c, m.alerta + 6);
  }
  HG.Sound.tocar(msg.indexOf('fracassou') < 0 ? 'vitoria' : 'derrota');
  HG.State.log(msg);
  E.passar(m.h);
  E.fim(msg);
};
HG.UI.acoes.treinar = function (attr) {
  var c = HG.State.c, E = HG.Economy;
  if (!E.livre(20)) return;
  c.jogador.energia -= 20;
  c.jogador[attr] += 3;
  c.jogador.exp += 1;
  E.passar(2);
  E.fim('Treino concluído.');
};
HG.UI.acoes.comprar = function (q) {
  var c = HG.State.c, n = Number(q), preco = n * HG.CONFIG.precoKit;
  if (c.jogador.dinheiro < preco) return HG.UI.toast('Dinheiro insuficiente.');
  c.jogador.dinheiro -= preco;
  c.jogador.provisoes += n;
  HG.Economy.fim(n + ' kits de comida e água comprados.');
};
HG.UI.acoes.descansar = function () {
  var j = HG.State.c.jogador;
  j.energia = Math.min(100, j.energia + 60);
  HG.Economy.passar(8);
  HG.Economy.fim('Você descansou.');
};
HG.UI.acoes.cochilar = function () {
  var j = HG.State.c.jogador;
  j.energia = Math.min(100, j.energia + 20);
  HG.Economy.passar(2);
  HG.Economy.fim('Você cochilou.');
};
HG.UI.acoes.dormir = function () {
  var c = HG.State.c, horas = c.hora < 8 ? 8 - c.hora : 32 - c.hora;
  c.jogador.energia = Math.min(100, c.jogador.energia + horas * 7);
  /* madrugada: completa o ciclo para sempre mudar de dia */
  if (c.hora < 8) horas += 24;
  HG.Economy.passar(horas);
  HG.Economy.fim('Um novo dia começou.');
};

/* Alerta 0–100. Em 100 é obrigatório se esconder até baixar para 50. Tudo abstrato. */
HG.Alert = {
  somar: function (c, v) {
    c.alerta = HG.U.clamp(c.alerta + v, 0, 100);
    if (c.alerta >= 100 && !c.escondido && !c.procurado) {
      c.procurado = true;
      c.prazo = null;
      HG.State.log('ALERTA MÁXIMO! Você está sendo procurado: esconda-se em até 6 horas ou será preso.');
    } else if (c.alerta < 100 && c.procurado) {
      c.procurado = false;
      c.prazo = null;
    }
    if (c.escondido && c.alerta <= 50) {
      c.escondido = false;
      HG.State.log('A poeira baixou. As atividades voltaram ao normal.');
    }
  },
  esconder: function (c) {
    c.procurado = false;
    c.prazo = null;
    c.escondido = true;
    HG.State.log('Você se escondeu até o alerta baixar.');
  },
  custoAcordo: function (c) { return Math.round(100 + c.alerta * 6); }
};

HG.UI.acoes.esconder = function () {
  var c = HG.State.c;
  if (c.alerta <= 0) return HG.UI.toast('O alerta já está zerado.');
  if (c.procurado) HG.Alert.esconder(c);
  HG.Alert.somar(c, -20);
  c.jogador.energia = Math.min(100, c.jogador.energia + 40);
  HG.State.log('Você esperou um dia sem chamar atenção.');
  HG.Economy.passar(24);
  HG.Economy.fim('Um dia de espera se passou.');
};

HG.UI.acoes.esconderAgora = function () {
  var c = HG.State.c;
  if (!c.procurado) return;
  HG.Alert.esconder(c);
  HG.State.salvar();
  HG.UI.ir('jogo');
  HG.UI.toast('Você se escondeu. Aguarde o alerta baixar.');
};
HG.UI.acoes.negociar = function () {
  var c = HG.State.c, custo = HG.Alert.custoAcordo(c);
  if (c.alerta < 10) return HG.UI.toast('Não há o que negociar com alerta baixo.');
  HG.UI.perguntar('Tentar um acordo nos bastidores (ficção) por ' + HG.U.money(custo) + '? Há 25% de chance de dar errado.', function () {
    if (c.jogador.dinheiro < custo) return HG.UI.toast('Dinheiro insuficiente.');
    c.jogador.dinheiro -= custo;
    var ok = Math.random() > 0.25;
    HG.Alert.somar(c, ok ? -35 : 10);
    HG.State.log(ok ? 'O acordo nos bastidores reduziu o alerta.' : 'A negociação vazou e o alerta subiu.');
    HG.Economy.passar(2);
    HG.Economy.fim(ok ? 'Acordo fechado.' : 'O acordo fracassou.');
  });
};
