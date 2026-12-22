/* Navegação, janelas, menu, telas do jogo e tutorial. Todo botão usa data-act. */
HG.UI = {
  telas: {},
  acoes: {},
  atual: '',
  aba: 'base',
  botao: function (texto, act, arg, cls) {
    return '<button type="button" class="' + (cls || '') + '" data-act="' + act + '"' +
      (arg !== undefined && arg !== null ? ' data-arg="' + HG.U.esc(arg) + '"' : '') + '>' + texto + '</button>';
  },
  ir: function (nome, p) {
    this.atual = nome;
    this.param = p;
    this.fechar();
    var app = document.getElementById('app');
    app.innerHTML = '';
    this.telas[nome](app, p);
    var t = app.querySelector('.tela');
    if (t) t.classList.add('entrando');
  },
  /* redesenha a tela atual mantendo a rolagem e a janela aberta */
  atualizar: function () {
    var t = document.querySelector('.tela'), y = t ? t.scrollTop : 0;
    var app = document.getElementById('app');
    app.innerHTML = '';
    this.telas[this.atual](app, this.param);
    t = document.querySelector('.tela');
    if (t) t.scrollTop = y;
  },
  pagina: function (app, html, voltar) {
    app.innerHTML = '<section class="tela">' + (voltar ? this.botao('‹ Voltar', 'voltar') : '') + html + '</section>';
  },
  modal: function (titulo, html, botoes) {
    var m = document.getElementById('modal');
    m.innerHTML = '<div class="caixa"><h2>' + titulo + '</h2>' + html + '<div>' +
      (botoes || '') + this.botao('Fechar', 'fechar', null, 'bloco') + '</div></div>';
    m.classList.remove('oculto');
  },
  fechar: function () {
    var m = document.getElementById('modal');
    m.classList.add('oculto');
    m.innerHTML = '';
  },
  perguntar: function (texto, fn) {
    this._sim = fn;
    this.modal('Confirmar', '<p>' + texto + '</p>', this.botao('Confirmar', 'sim', null, 'red bloco'));
  },
  toast: function (msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.remove('oculto');
    clearTimeout(this._tt);
    this._tt = setTimeout(function () { t.classList.add('oculto'); }, 3200);
  },
  /* botão voltar (tela ou Android). Retorna false quando não há para onde voltar. */
  voltar: function () {
    if (!document.getElementById('modal').classList.contains('oculto')) { this.fechar(); return true; }
    var temCarreira = HG.Storage.data.carreiras.length > 0;
    var pais = { carreiras: 'menu', tutorial: 'menu', ajustes: 'menu', loja: 'menu', entrar: 'escolha', criar: 'escolha' };
    if (temCarreira) pais.escolha = 'menu';
    pais.verificacao = HG.Storage.data.conta ? 'ajustes' : 'cadastro';
    if (this.atual === 'jogo') {
      if (this.aba !== 'base') { this.aba = 'base'; this.ir('jogo'); } else this.ir('menu');
      return true;
    }
    if (pais[this.atual]) { this.ir(pais[this.atual]); return true; }
    return false;
  },
  iniciar: function () {
    var self = this;
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b || b.disabled) return;
      var fn = self.acoes[b.getAttribute('data-act')];
      if (fn) fn(b.getAttribute('data-arg'), b);
    });
  }
};

HG.UI.acoes.voltar = function () { HG.UI.voltar(); };
HG.UI.acoes.fechar = function () { HG.UI.fechar(); };
HG.UI.acoes.sim = function () { HG.UI.fechar(); if (HG.UI._sim) HG.UI._sim(); };
HG.UI.acoes.ir = function (tela) { HG.UI.ir(tela); };
HG.UI.acoes.aba = function (a) { HG.UI.aba = a; HG.UI.ir('jogo'); };

/* Menu principal: exatamente três opções (coroa e engrenagem são atalhos no topo) */
HG.UI.telas.menu = function (app) {
  var u = HG.UI;
  u.pagina(app, '<div class="topo">' + u.botao('👑', 'ir', 'loja', 'icone') + u.botao('⚙', 'ir', 'ajustes', 'icone') + '</div>' +
    '<h1>Hyzer <span>Gangs</span></h1><div class="menu">' +
    u.botao('CONTINUAR', 'continuar', null, 'pri bloco') +
    u.botao('NOVA CARREIRA', 'nova', null, 'red bloco') +
    u.botao('TUTORIAL', 'ir', 'tutorial', 'bloco') + '</div>');
};

HG.UI.telas.jogo = function (app) {
  var u = HG.UI, S = HG.State, c = S.c;
  if (!c) return u.ir('menu');
  if (c.fim) return u.ir('fim');
  var j = c.jogador, cidade = HG.Map.cidade(c.local);
  var hud = '<header class="hud"><div class="linha"><img class="emblema" alt="" src="' + c.img + '">' +
    '<div class="cresce"><div class="nome">' + HG.U.esc(c.nome) + ' [' + HG.U.esc(c.sigla) + ']</div><div class="sub">' +
    HG.U.esc(S.cargoJogador().nome) + ' · ' + HG.U.data(c.dia) + ' · ' + String(c.hora).padStart(2, '0') + ':00 · ' + cidade.nome + '</div></div>' +
    u.botao('Menu', 'ir', 'menu') + '</div><div class="status">' +
    '<div>Energia<b>' + Math.round(j.energia) + '%</b>' + HG.U.barra(j.energia) + '</div>' +
    '<div>Alerta<b>' + Math.round(c.alerta) + '%</b>' + HG.U.barra(c.alerta, 'red') + '</div>' +
    '<div>Dinheiro<b>' + HG.U.money(j.dinheiro) + '</b><span class="sub">🍱💧 ' + j.provisoes + ' kits</span></div></div></header>';
  var abas = [['base', '<span class="ic">🏠</span>Base'], ['gangue', '<span class="ic">👥</span>Gangue'], ['cargos', '<span class="ic">🎖</span>Cargos'], ['mapa', '<span class="ic">🗺</span>Mapa'], ['mundo', '<span class="ic">🤝</span>Relações'], ['diario', '<span class="ic">📖</span>Diário']];
  var nav = '<nav class="abas">' + abas.map(function (a) {
    return u.botao(a[1], 'aba', a[0], u.aba === a[0] ? 'ativa' : '');
  }).join('') + '</nav>';
  if (u.aba === 'mapa') {
    app.innerHTML = hud + '<section class="mapa-area"></section>' + nav;
    HG.Map.montar(app.querySelector('.mapa-area'));
  } else {
    var telas = { base: HG.Economy.view, gangue: HG.Members.view, cargos: HG.Ranks.view, mundo: u.viewMundo, diario: u.viewDiario };
    app.innerHTML = hud + '<section class="tela">' + telas[u.aba]() + '</section>' + nav;
  }
};

HG.UI.podeNegociar = function () { return HG.State.c.tipo === 'criar' || HG.State.degrau() >= 3; };

HG.UI.viewMundo = function () {
  var u = HG.UI, S = HG.State, c = S.c, R = HG.IA.Relacoes;
  var ids = Object.keys(c.ia.gangues).filter(function (id) { return id !== c.gangId; });
  ids.sort(function (a, b) { return R.valor(c, c.gangId, b) - R.valor(c, c.gangId, a); });
  return '<h2>Relações</h2>' + (u.podeNegociar() ? '' : '<p class="sub">Só o alto escalão negocia. Suba de cargo para agir.</p>') +
    ids.map(function (id) {
      var g = S.gangue(id);
      return '<div class="card linha"><img class="emblema" alt="" src="' + g.img + '"><div class="cresce"><b>' + g.nome +
        '</b><br>' + R.etiqueta(R.status(c, c.gangId, id)) + '</div>' + u.botao('Ver', 'verGangue', id) + '</div>';
    }).join('');
};

HG.UI.acoes.verGangue = function (id) {
  var u = HG.UI, S = HG.State, c = S.c, g = S.gangue(id), ia = c.ia.gangues[id], R = HG.IA.Relacoes;
  var status = R.status(c, c.gangId, id);
  var extra = c.espioes[id] ? '<div class="card"><span class="tag ok">Espião infiltrado</span><p>Dinheiro deles: ' + HG.U.money(ia.dinheiro) + '</p></div>' : '';
  var outras = Object.keys(c.ia.gangues).concat('player').filter(function (o) {
    return o !== id && (o !== 'player' || c.gangId === 'player') && R.status(c, id, o) !== 'NEUTRO';
  }).map(function (o) { return '<p>' + HG.U.esc(S.gangue(o).nome) + ' ' + R.etiqueta(R.status(c, id, o)) + '</p>'; }).join('') || '<p class="sub">Nenhuma.</p>';
  var mem = ia.memoria.slice(0, 5).map(function (m) {
    return '<p class="sub">' + HG.U.data(m.dia) + ': ' + HG.IA.Memoria.texto(m) + '</p>';
  }).join('') || '<p class="sub">Nada marcante ainda.</p>';
  u.modal(g.nome + ' [' + g.sigla + ']',
    '<p>' + R.etiqueta(status) + ' com a sua organização</p><p>Personalidade: <b>' + HG.IA.Personalidade.tipos[ia.p].nome +
    '</b></p><p>Força ' + Math.round(ia.f) + ' · Defesa ' + Math.round(ia.d) + ' · Experiência ' + Math.round(ia.x) +
    '</p><p>Integrantes ' + ia.membros + ' · Territórios ' + HG.Map.contar(c, id) + '</p>' + extra + '<h3>Relações delas</h3>' + outras + '<h3>Memória</h3>' + mem,
    !u.podeNegociar() ? '' : u.botao('Enviar presente (' + HG.U.money(200) + ')', 'presente', id, 'pri bloco') +
      (c.espioes[id] ? u.botao('Retirar espião', 'retirarEspiao', id, 'bloco') : u.botao('Infiltrar espião · ' + HG.U.money(300), 'espiar', id, 'bloco')) +
      (status === 'ALIADO' ? u.botao('Romper aliança', 'romper', id, 'bloco') + u.botao('Trair aliado', 'trair', id, 'red bloco') :
        u.botao('Propor aliança', 'alianca', id, 'bloco') + u.botao('Declarar rivalidade', 'rivalizar', id, 'red bloco')));
};

HG.UI.diplomacia = function (id, fn) {
  var c = HG.State.c;
  if (!HG.UI.podeNegociar()) return;
  var msg = fn(c, id);
  HG.State.salvar();
  HG.UI.ir('jogo');
  HG.UI.toast(msg);
};
HG.UI.acoes.presente = function (id) {
  HG.UI.diplomacia(id, function (c) {
    if (c.jogador.dinheiro < 200) return 'Dinheiro insuficiente.';
    c.jogador.dinheiro -= 200;
    HG.IA.Motor.reagir(c, id, 'presente');
    HG.State.log('Presente enviado para ' + HG.State.gangue(id).nome + '.');
    return 'Presente enviado. A relação melhorou.';
  });
};
HG.UI.acoes.alianca = function (id) {
  HG.UI.diplomacia(id, function (c) {
    var R = HG.IA.Relacoes;
    if (R.valor(c, c.gangId, id) < 40) return 'Eles recusaram: melhore a relação com presentes.';
    R.definir(c, c.gangId, id, 75);
    HG.IA.Memoria.registrar(c, id, 'alianca', c.gangId);
    HG.State.log('Aliança firmada com ' + HG.State.gangue(id).nome + '.');
    return 'Aliança firmada!';
  });
};
HG.UI.acoes.romper = function (id) {
  HG.UI.diplomacia(id, function (c) {
    HG.IA.Relacoes.definir(c, c.gangId, id, 0);
    HG.IA.Memoria.registrar(c, id, 'rompimento', c.gangId);
    HG.State.log('Aliança encerrada com ' + HG.State.gangue(id).nome + '.');
    return 'Aliança encerrada.';
  });
};
HG.UI.acoes.rivalizar = function (id) {
  HG.UI.diplomacia(id, function (c) {
    HG.IA.Relacoes.definir(c, c.gangId, id, -70);
    HG.IA.Memoria.registrar(c, id, 'provocacao', c.gangId);
    HG.State.log('Rivalidade declarada contra ' + HG.State.gangue(id).nome + '.');
    return 'Agora vocês são rivais.';
  });
};

HG.UI.viewDiario = function () {
  var l = HG.State.c.log;
  return '<h2>Diário</h2>' + (l.length ? l.map(function (e) {
    return '<div class="card"><span class="sub">' + HG.U.data(e.d) + ', ' + String(e.h).padStart(2, '0') + ':00</span><p>' + HG.U.esc(e.t) + '</p></div>';
  }).join('') : '<p class="sub">Sem registros.</p>');
};

HG.Tutorial = {
  passo: 0,
  paginas: [
    ['O começo', 'Entre em uma organização e suba de cargo, ou crie a sua com nome, sigla e foto. Tudo é salvo no aparelho.'],
    ['Base e horários', 'Missões dão dinheiro, experiência e reputação, cada uma no seu horário. Cochile ou descanse para recuperar energia e passar o tempo.'],
    ['Comida e água', 'São um único recurso, em kits. Todo dia, você e cada integrante consomem 1 kit.'],
    ['Alerta e prisão', 'Vai de 0% a 100%. Em 100% você é procurado: tem 6 horas para se esconder. Se não conseguir, é preso e a carreira termina. Escondido, aguarde o alerta cair para 50%.'],
    ['Cargos', 'Crie cargos e escolha permissões. As permissões valem quando há integrantes naquele cargo.'],
    ['Mapa e relações', 'Arraste e use dois dedos para zoom. O botão ⇄ mostra alianças (verde) e rivalidades (vermelho). Aliados podem trair.'],
    ['Espiões e traição', 'Infiltre espiões em outras organizações para ver seus segredos e ser avisado de traições. Rivais também podem plantar espiões na sua equipe: use Investigar. Você pode trair um aliado, mas paga o preço.'],
    ['Confrontos', 'São contas com Força, Defesa e Experiência. Um adversário muito superior não pode ser vencido.']
  ]
};
HG.UI.telas.tutorial = function (app) {
  var T = HG.Tutorial, p = T.paginas[T.passo], u = HG.UI;
  u.pagina(app, '<h2>Tutorial ' + (T.passo + 1) + '/' + T.paginas.length + '</h2><div class="card destaque"><h3>' + p[0] + '</h3><p>' + p[1] +
    '</p></div><div class="grade">' + u.botao('Anterior', 'tut', -1, T.passo ? '' : 'bloqueado') +
    u.botao(T.passo === T.paginas.length - 1 ? 'Concluir' : 'Próximo', 'tut', 1, 'pri') + '</div>', true);
};
HG.UI.acoes.tut = function (d) {
  var T = HG.Tutorial, n = T.passo + Number(d);
  if (n >= T.paginas.length) { T.passo = 0; return HG.UI.ir('menu'); }
  T.passo = Math.max(0, n);
  HG.UI.ir('tutorial');
};

HG.UI.telas.fim = function (app) {
  var c = HG.State.c, u = HG.UI;
  u.pagina(app, '<h1>Fim <span>de jogo</span></h1><div class="card perigo centro"><h3>🚔 Preso</h3><p>' + HG.U.esc(c.nome) + ' caiu em ' + HG.U.data(c.dia) +
    '.</p><p class="sub">Dinheiro final: ' + HG.U.money(c.jogador.dinheiro) + ' · ' + c.integrantes.length + ' integrantes</p></div>' +
    u.botao('Apagar esta carreira', 'apagarFim', null, 'red bloco') + u.botao('Voltar ao menu', 'ir', 'menu', 'bloco'));
};
HG.UI.acoes.apagarFim = function () {
  HG.UI.perguntar('Apagar esta carreira encerrada?', function () {
    var d = HG.Storage.data, id = HG.State.c.id;
    d.carreiras = d.carreiras.filter(function (x) { return x.id !== id; });
    if (d.ultima === id) d.ultima = null;
    HG.State.c = null;
    HG.Storage.save();
    HG.UI.ir('menu');
  });
};

HG.UI.acoes.espiar = function (id) {
  HG.UI.diplomacia(id, function (c) {
    if (c.espioes[id]) return 'Você já tem um espião lá.';
    if (c.jogador.dinheiro < 300) return 'Dinheiro insuficiente.';
    c.jogador.dinheiro -= 300;
    c.espioes[id] = c.dia;
    HG.State.log('Espião infiltrado em ' + HG.State.gangue(id).nome + '.');
    return 'Espião infiltrado. Veja o círculo verde no mapa.';
  });
};
HG.UI.acoes.retirarEspiao = function (id) {
  HG.UI.diplomacia(id, function (c) {
    delete c.espioes[id];
    HG.State.log('Espião retirado de ' + HG.State.gangue(id).nome + '.');
    return 'Espião retirado.';
  });
};
HG.UI.acoes.trair = function (id) {
  HG.UI.perguntar('Trair <b>' + HG.U.esc(HG.State.gangue(id).nome) + '</b>? Você leva parte do dinheiro deles, mas ganha um inimigo, os aliados deles se afastam e o alerta sobe.', function () {
    HG.UI.diplomacia(id, function (c) {
      var R = HG.IA.Relacoes, ia = c.ia.gangues[id], roubo = Math.min(400, Math.round(ia.dinheiro * 0.25));
      ia.dinheiro -= roubo;
      c.jogador.dinheiro += roubo;
      R.definir(c, c.gangId, id, -90);
      Object.keys(c.ia.gangues).forEach(function (o) {
        if (o !== id && o !== c.gangId && R.valor(c, id, o) >= 50) R.mudar(c, c.gangId, o, -25);
      });
      c.reputacao = Math.max(0, c.reputacao - 20);
      c.integrantes.forEach(function (m) { m.lealdade = Math.max(1, m.lealdade - 5); });
      HG.IA.Memoria.registrar(c, id, 'traida', c.gangId);
      HG.Alert.somar(c, 10);
      HG.State.log('Você traiu ' + HG.State.gangue(id).nome + ' e levou ' + HG.U.money(roubo) + '.');
      return 'Traição consumada: +' + HG.U.money(roubo) + '.';
    });
  });
};
