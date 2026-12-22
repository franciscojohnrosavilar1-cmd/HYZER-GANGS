/* Integrantes: recrutar, treinar, mudar cargo e dispensar */
HG.Members = {
  custo: function () {
    var base = 120 + HG.State.c.integrantes.length * 30;
    return Math.round(HG.State.tem('recrutar') ? base * 0.8 : base);
  },
  view: function () {
    var S = HG.State, c = S.c, u = HG.UI, j = c.jogador;
    var podeCargo = c.tipo === 'criar' || S.lidera();
    var lista = c.integrantes.map(function (m) {
      return '<div class="card"><div class="linha"><div class="cresce"><b>' + HG.U.esc(m.nome) + '</b><br><span class="sub">' +
        HG.U.esc(HG.Ranks.nome(c, m.cargoId)) + ' · F ' + m.forca + ' D ' + m.defesa + ' X ' + m.exp + ' · lealdade ' + m.lealdade + '%</span></div>' +
        u.botao('Gerir', 'gerir', m.id) + '</div></div>';
    }).join('') || '<p class="sub">Sua equipe está vazia.</p>';
    var rep = '';
    if (c.tipo === 'entrar') {
      var prox = HG.REPUTACAO[S.degrau() + 1];
      rep = '<p>Reputação <b>' + c.reputacao + '</b>' + (prox ? ' / ' + prox + ' para subir' : ' (topo)') + '</p>' +
        HG.U.barra(prox ? c.reputacao / prox * 100 : 100);
    }
    return '<div class="card destaque centro"><img class="emblema g" alt="" src="' + c.img + '"><h3>' + HG.U.esc(c.nome) +
      '</h3><p>Você: Força ' + j.forca + ' · Defesa ' + j.defesa + ' · Experiência ' + j.exp + '</p>' + rep + '</div>' +
      '<h2>Equipe ' + c.integrantes.length + '/' + S.limiteEquipe() + '</h2>' +
      u.botao('Recrutar integrante · ' + HG.U.money(HG.Members.custo()), 'recrutar', null, 'pri bloco') + u.botao('Investigar infiltrados · ' + HG.U.money(150), 'investigar', null, 'bloco') + '<p class="sub">Contratações: das 09:00 às 18:00.</p>' + lista +
      (podeCargo ? '' : '<p class="sub">Só o topo altera cargos nesta gangue.</p>');
  },
  achar: function (id) { return HG.State.c.integrantes.filter(function (m) { return m.id === id; })[0]; }
};

HG.UI.acoes.recrutar = function () {
  var S = HG.State, c = S.c, custo = HG.Members.custo();
  if (c.escondido) return HG.UI.toast('Alerta máximo: contratações suspensas.');
  if (!HG.Economy.aberto(9, 18, c.hora)) return HG.UI.toast('Contratações só das 09:00 às 18:00.');
  if (c.integrantes.length >= S.limiteEquipe()) return HG.UI.toast('Equipe cheia para o seu cargo.');
  if (c.jogador.dinheiro < custo) return HG.UI.toast('Dinheiro insuficiente.');
  c.jogador.dinheiro -= custo;
  var m = HG.Career.novoIntegrante(c.cargos[c.cargos.length - 1].id, Math.min(10, Math.floor(c.jogador.exp / 20)));
  c.integrantes.push(m);
  S.log(m.nome + ' entrou na equipe.');
  S.salvar();
  HG.UI.atualizar();
};

HG.UI.acoes.gerir = function (id) {
  var S = HG.State, c = S.c, m = HG.Members.achar(id), u = HG.UI;
  var podeCargo = c.tipo === 'criar' || S.lidera();
  var sel = '';
  if (podeCargo) {
    sel = '<label for="cargoSel">Cargo</label><select id="cargoSel">' + c.cargos.filter(function (r) { return r.id !== c.cargoId; }).map(function (r) {
      return '<option value="' + r.id + '"' + (r.id === m.cargoId ? ' selected' : '') + '>' + HG.U.esc(r.nome) + '</option>';
    }).join('') + '</select>' + u.botao('Salvar cargo', 'mudarCargo', id, 'bloco');
  }
  u.modal(HG.U.esc(m.nome), '<p>Força ' + m.forca + ' · Defesa ' + m.defesa + ' · Experiência ' + m.exp + ' · Lealdade ' + m.lealdade + '%</p>' + sel,
    u.botao('Treinar · ' + HG.U.money(60), 'treinarMembro', id, 'pri bloco') +
    u.botao('Dar bônus · ' + HG.U.money(50), 'bonus', id, 'bloco') +
    u.botao('Dispensar', 'dispensar', id, 'red bloco'));
};

function gastarCom(id, valor, fn) {
  var c = HG.State.c, m = HG.Members.achar(id);
  if (c.jogador.dinheiro < valor) return HG.UI.toast('Dinheiro insuficiente.');
  c.jogador.dinheiro -= valor;
  fn(m);
  HG.State.salvar();
  HG.UI.fechar();
  HG.UI.atualizar();
}
HG.UI.acoes.treinarMembro = function (id) {
  if (HG.State.c.escondido) return HG.UI.toast('Alerta máximo: treino suspenso.');
  gastarCom(id, 60, function (m) { m.forca += 2; m.defesa += 2; m.exp += 1; HG.UI.toast(m.nome + ' treinou.'); });
};
HG.UI.acoes.bonus = function (id) {
  gastarCom(id, 50, function (m) { m.lealdade = Math.min(100, m.lealdade + 15); HG.UI.toast('Lealdade aumentou.'); });
};
HG.UI.acoes.mudarCargo = function (id) {
  var m = HG.Members.achar(id);
  m.cargoId = document.getElementById('cargoSel').value;
  HG.State.salvar();
  HG.UI.fechar();
  HG.UI.atualizar();
};
HG.UI.acoes.dispensar = function (id) {
  HG.UI.perguntar('Dispensar este integrante?', function () {
    var c = HG.State.c;
    c.integrantes = c.integrantes.filter(function (m) { return m.id !== id; });
    HG.State.salvar();
    HG.UI.atualizar();
  });
};

/* rivais podem plantar espiões na equipe; investigar tem 65% de chance de achar um */
HG.UI.acoes.investigar = function () {
  var c = HG.State.c, E = HG.Economy;
  if (!E.livre(10)) return;
  if (c.jogador.dinheiro < 150) return HG.UI.toast('Dinheiro insuficiente.');
  c.jogador.dinheiro -= 150;
  c.jogador.energia -= 10;
  var msg = 'A investigação não encontrou ninguém suspeito.';
  if (c.infiltrados.length && Math.random() < 0.65) {
    var i = c.infiltrados.shift(), nome = HG.State.gangue(i.gid).nome;
    HG.IA.Relacoes.mudar(c, c.gangId, i.gid, -20);
    msg = 'Espião de ' + nome + ' descoberto e expulso!';
  }
  HG.State.log(msg);
  E.passar(4);
  E.fim(msg);
};
