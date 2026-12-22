/* Criação, lista e exclusão de carreiras */
HG.Career = {
  form: { nome: '', sigla: '', img: null },
  filtro: 0,
  cheio: function () { return HG.Storage.data.carreiras.length >= HG.Storage.limite(); },
  novoIntegrante: function (cargoId, bonus) {
    return {
      id: HG.U.id(), nome: HG.U.pick(HG.NOMES) + ' "' + HG.U.pick(HG.APELIDOS) + '"', cargoId: cargoId,
      forca: HG.U.int(4, 8) + (bonus || 0), defesa: HG.U.int(4, 8) + (bonus || 0), exp: HG.U.int(0, 4), lealdade: 70
    };
  },
  criar: function (tipo, op) {
    var nomes = tipo === 'criar' ? HG.CARGOS_NOVA : HG.CARGOS_EXISTENTES[op.indice % HG.CARGOS_EXISTENTES.length];
    var cargos = nomes.map(function (n, i) {
      return { id: HG.U.id(), nome: n, fixo: true, perms: HG.PERMISSOES_INICIAIS[i].slice() };
    });
    /* a região de origem da gangue nova é sorteada */
    var regiao = tipo === 'criar' ? HG.U.int(0, HG.REGIOES.length - 1) : Math.floor(op.indice / 2);
    var c = {
      id: HG.U.id(), criada: Date.now(), atualizada: Date.now(), tipo: tipo,
      gangId: tipo === 'criar' ? 'player' : 'g' + op.indice,
      nome: op.nome, sigla: op.sigla, img: op.img, cargos: cargos,
      cargoId: tipo === 'criar' ? cargos[0].id : cargos[cargos.length - 1].id,
      reputacao: 0, dia: 1, hora: 8, alerta: 0, escondido: false, log: [],
      jogador: { forca: 12, defesa: 12, exp: 0, energia: 100, dinheiro: tipo === 'criar' ? 500 : 250, provisoes: 12 },
      integrantes: [], espioes: {}, infiltrados: [], procurado: false, prazo: null, fim: null
    };
    var base = cargos[cargos.length - 1].id;
    c.integrantes.push(this.novoIntegrante(base), this.novoIntegrante(base));
    c.ia = HG.IA.Motor.criarMundo();
    c.donos = HG.Map.donosIniciais();
    if (tipo === 'criar') {
      /* a gangue nova começa com um território livre na região escolhida */
      var daRegiao = HG.Map.mundo().territorios.filter(function (t) { return t.regiao === regiao && !c.donos[t.id]; });
      /* prefere uma cidade sem nenhuma gangue */
      var livre = daRegiao.filter(function (t) { return !c.donos[t.cidade + 't0']; })[0] || daRegiao[0];
      c.donos[livre.id] = 'player';
      c.local = livre.cidade;
    } else {
      c.local = HG.Map.sede(op.indice);
    }
    var d = HG.Storage.data;
    d.carreiras.push(c);
    HG.State.abrir(c.id);
    HG.State.log(tipo === 'criar' ? 'A gangue ' + c.nome + ' foi fundada.' : 'Você entrou para ' + c.nome + '.');
    if (!HG.State.salvar()) { d.carreiras.pop(); return; }
    HG.UI.aba = 'base';
    HG.UI.ir('menu');
    HG.UI.toast('Carreira criada. Toque em CONTINUAR para jogar.');
  }
};

HG.UI.acoes.continuar = function () {
  var d = HG.Storage.data;
  if (!d.carreiras.length) return HG.UI.toast('Nenhuma carreira salva. Toque em Nova Carreira.');
  /* com várias carreiras, o jogador escolhe qual abrir */
  if (d.carreiras.length > 1) return HG.UI.ir('carreiras');
  HG.State.abrir(d.carreiras[0].id);
  HG.UI.aba = 'base';
  HG.UI.ir('jogo');
};

HG.UI.acoes.nova = function () {
  if (HG.Career.cheio()) {
    HG.UI.ir('carreiras');
    return HG.UI.toast('Limite de carreiras atingido. Apague uma para continuar.');
  }
  HG.Career.form = { nome: '', sigla: '', img: null };
  HG.UI.ir('escolha');
};

HG.UI.telas.escolha = function (app) {
  HG.UI.pagina(app, '<h2>Como começar sua carreira?</h2>' +
    '<div class="card destaque"><h3>Entrar em uma gangue</h3><p class="sub">Comece na base e suba de cargo com reputação. Há apoio dos veteranos.</p>' +
    HG.UI.botao('Ver gangues', 'ir', 'entrar', 'pri bloco') + '</div>' +
    '<div class="card perigo"><h3>Criar sua própria gangue</h3><p class="sub">Você lidera, define cargos e conquista território do zero.</p>' +
    HG.UI.botao('Criar gangue', 'ir', 'criar', 'red bloco') + '</div>', HG.Storage.data.carreiras.length > 0);
};

HG.UI.telas.entrar = function (app) {
  var f = HG.Career.filtro;
  var ops = HG.REGIOES.map(function (r, i) { return '<option value="' + i + '"' + (i === f ? ' selected' : '') + '>' + r[0] + '</option>'; }).join('');
  var lista = [f * 2, f * 2 + 1].filter(function (i) { return HG.GANGUES[i]; }).map(function (i) {
    var g = HG.GANGUES[i], p = HG.IA.Personalidade.tipos[g[2]];
    return '<div class="card"><div class="linha"><img class="emblema" alt="" src="' + HG.Images.gangue(i) + '"><div class="cresce"><b>' +
      g[0] + '</b> [' + g[1] + ']<br><span class="tag">' + p.nome + '</span></div></div><p class="sub">' + p.desc +
      '</p><p class="sub">Cargos: ' + HG.CARGOS_EXISTENTES[i % 3].join(' › ') + '</p>' + HG.UI.botao('Entrar', 'entrarGangue', i, 'pri bloco') + '</div>';
  }).join('') || '<p class="sub">Nenhuma gangue sediada nesta região ainda.</p>';
  HG.UI.pagina(app, '<h2>Gangues existentes</h2><label for="filtro">Região</label><select id="filtro">' + ops + '</select>' +
    '<p class="sub">' + HG.REGIOES[f][2] + '</p>' + lista, true);
  document.getElementById('filtro').onchange = function () { HG.Career.filtro = Number(this.value); HG.UI.ir('entrar'); };
};

HG.UI.acoes.entrarGangue = function (i) {
  var n = Number(i), g = HG.GANGUES[n];
  if (HG.Career.cheio()) return HG.UI.toast('Limite de carreiras atingido.');
  HG.UI.perguntar('Começar uma carreira em <b>' + g[0] + '</b>?', function () {
    HG.Career.criar('entrar', { indice: n, nome: g[0], sigla: g[1], img: HG.Images.gangue(n) });
  });
};

HG.UI.telas.criar = function (app) {
  var f = HG.Career.form, prontas = '';
  for (var n = 0; n < 12; n++) {
    var src = HG.Images.pronta(n);
    prontas += HG.UI.botao('<img alt="emblema ' + (n + 1) + '" src="' + src + '">', 'pronta', n, f.img === src ? 'sel' : '');
  }
  HG.UI.pagina(app, '<h2>Criar gangue</h2><label for="gnome">Nome</label><input id="gnome" maxlength="24" value="' + HG.U.esc(f.nome) + '">' +
    '<label for="gsigla">Sigla (2 a 4 letras ou números)</label><input id="gsigla" maxlength="4" value="' + HG.U.esc(f.sigla) + '">' +
    '<label for="foto">Foto da galeria</label><input id="foto" type="file" accept="image/*">' +
    (f.img ? '<p class="centro"><img class="emblema g" alt="imagem escolhida" src="' + f.img + '"></p>' : '') +
    '<label>Ou uma imagem pronta</label><div class="escolhas">' + prontas + '</div>' +
    HG.UI.botao('Fundar gangue', 'fundar', null, 'red bloco'), true);
  document.getElementById('gnome').oninput = function () { f.nome = this.value; };
  document.getElementById('gsigla').oninput = function () { f.sigla = this.value; };
  document.getElementById('foto').onchange = function () {
    HG.Images.importar(this.files[0], function (url) {
      f.img = url;
      if (HG.UI.atual === 'criar') HG.UI.atualizar();
    }, HG.UI.toast.bind(HG.UI));
  };
};

HG.UI.acoes.pronta = function (n) {
  HG.Career.form.img = HG.Images.pronta(Number(n));
  HG.UI.atualizar();
};

HG.UI.acoes.fundar = function () {
  var f = HG.Career.form, nome = f.nome.trim(), sigla = f.sigla.trim().toUpperCase();
  if (nome.length < 3) return HG.UI.toast('O nome precisa de 3 caracteres ou mais.');
  if (!/^[A-ZÀ-Ú0-9]{2,4}$/.test(sigla)) return HG.UI.toast('Sigla: de 2 a 4 letras ou números.');
  if (!f.img) return HG.UI.toast('Escolha uma imagem para a gangue.');
  if (HG.Career.cheio()) return HG.UI.toast('Limite de carreiras atingido.');
  HG.Career.criar('criar', { nome: nome, sigla: sigla, img: f.img });
};

HG.UI.telas.carreiras = function (app) {
  var d = HG.Storage.data, u = HG.UI;
  var lista = d.carreiras.map(function (c) {
    return '<div class="card"><div class="linha"><img class="emblema" alt="" src="' + c.img + '"><div class="cresce"><b>' + HG.U.esc(c.nome) +
      '</b><br><span class="sub">' + (c.tipo === 'criar' ? 'Fundador' : 'Membro') + ' · Dia ' + c.dia + ' · ' + HG.U.money(c.jogador.dinheiro) +
      '</span></div></div><div class="grade">' + u.botao('Jogar', 'carregar', c.id, 'pri') + u.botao('Apagar', 'apagar', c.id, 'red') + '</div></div>';
  }).join('') || '<p class="sub">Nenhuma carreira salva.</p>';
  u.pagina(app, '<h2>Carreiras ' + d.carreiras.length + '/' + HG.Storage.limite() + '</h2>' + lista +
    (HG.Store.tem('carreiras10') ? '' : u.botao('👑 Liberar 10 carreiras', 'ir', 'loja', 'bloco')), true);
};

HG.UI.acoes.carregar = function (id) {
  if (HG.State.abrir(id)) { HG.UI.aba = 'base'; HG.UI.ir('jogo'); }
};
HG.UI.acoes.apagar = function (id) {
  HG.UI.perguntar('Apagar esta carreira para sempre?', function () {
    var d = HG.Storage.data;
    d.carreiras = d.carreiras.filter(function (c) { return c.id !== id; });
    if (d.ultima === id) d.ultima = null;
    if (HG.State.c && HG.State.c.id === id) HG.State.c = null;
    HG.Storage.save();
    HG.UI.ir('carreiras');
  });
};
