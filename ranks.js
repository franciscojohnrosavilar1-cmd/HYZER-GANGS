/* Cargos e hierarquia. Índice 0 = topo. Editável apenas em gangue própria. */
HG.Ranks = {
  nome: function (c, id) {
    var r = c.cargos.filter(function (x) { return x.id === id; })[0];
    return r ? r.nome : '—';
  },
  indice: function (c, id) {
    for (var i = 0; i < c.cargos.length; i++) if (c.cargos[i].id === id) return i;
    return -1;
  },
  view: function () {
    var c = HG.State.c, u = HG.UI, proprio = c.tipo === 'criar';
    var html = c.cargos.map(function (r, i) {
      var qtd = c.integrantes.filter(function (m) { return m.cargoId === r.id; }).length;
      var eu = r.id === c.cargoId;
      var perms = r.perms.map(function (p) { return HG.PERMISSOES[p][0]; }).join(', ') || 'sem permissões';
      var botoes = '';
      if (proprio) {
        botoes = '<div class="linha">' + u.botao('↑', 'subirCargo', r.id) + u.botao('↓', 'descerCargo', r.id) + u.botao('＋ acima', 'criarAcima', r.id) + u.botao('＋ abaixo', 'criarAbaixo', r.id) +
          (eu ? '' : u.botao('Permissões', 'permissoes', r.id)) +
          (r.fixo ? '' : u.botao('✎', 'editarCargo', r.id) + u.botao('✕', 'excluirCargo', r.id)) + '</div>';
      }
      return '<div class="card"><b>' + (i + 1) + '. ' + HG.U.esc(r.nome) + '</b> <span class="tag">' + (r.fixo ? 'predefinido' : 'personalizado') +
        '</span><p class="sub">' + qtd + ' integrante(s)' + (eu ? ' · você (todas as permissões)' : ' · ' + perms) + '</p>' + botoes + '</div>';
    }).join('');
    return '<h2>Cargos</h2>' + html + (proprio
      ? '<input id="novoCargo" maxlength="18" placeholder="Nome do cargo; depois toque em ＋ acima/abaixo">' + u.botao('Criar cargo', 'criarCargo', null, 'pri bloco')
      : '<p class="sub">Organização existente: a estrutura é fixa. Ganhe reputação para subir.</p>');
  },
  mover: function (id, passo) {
    var c = HG.State.c;
    if (c.tipo !== 'criar') return;
    var i = this.indice(c, id), j = i + passo;
    /* o cargo do fundador permanece no topo */
    if (i < 0 || j < 0 || j >= c.cargos.length || c.cargos[i].id === c.cargoId || c.cargos[j].id === c.cargoId) {
      return HG.UI.toast('Esse cargo não pode ser movido nessa direção.');
    }
    var t = c.cargos[i]; c.cargos[i] = c.cargos[j]; c.cargos[j] = t;
    HG.State.salvar();
    HG.UI.atualizar();
  }
};

HG.UI.acoes.subirCargo = function (id) { HG.Ranks.mover(id, -1); };
HG.UI.acoes.descerCargo = function (id) { HG.Ranks.mover(id, 1); };
HG.UI.acoes.criarCargo = function () {
  var c = HG.State.c, nome = document.getElementById('novoCargo').value.trim();
  if (nome.length < 2) return HG.UI.toast('Digite o nome do cargo.');
  if (c.cargos.length >= 12) return HG.UI.toast('Máximo de 12 cargos.');
  c.cargos.push({ id: HG.U.id(), nome: nome, fixo: false, perms: [] });
  HG.State.salvar();
  HG.UI.atualizar();
};
HG.UI.acoes.permissoes = function (id) {
  var r = HG.State.c.cargos.filter(function (x) { return x.id === id; })[0];
  HG.UI.modal('Permissões: ' + HG.U.esc(r.nome), Object.keys(HG.PERMISSOES).map(function (p) {
    var tem = r.perms.indexOf(p) >= 0;
    return HG.UI.botao((tem ? '☑ ' : '☐ ') + HG.PERMISSOES[p][0] + '<br><span class="sub">' + HG.PERMISSOES[p][1] + '</span>',
      'alternarPerm', id + ':' + p, 'bloco' + (tem ? ' pri' : ''));
  }).join(''));
};
HG.UI.acoes.alternarPerm = function (arg) {
  var par = arg.split(':'), c = HG.State.c;
  if (c.tipo !== 'criar') return;
  c.cargos.forEach(function (r) {
    if (r.id !== par[0]) return;
    var i = r.perms.indexOf(par[1]);
    if (i >= 0) r.perms.splice(i, 1); else r.perms.push(par[1]);
  });
  HG.State.salvar();
  HG.UI.atualizar();
  HG.UI.acoes.permissoes(par[0]);
};
HG.UI.acoes.editarCargo = function (id) {
  if (HG.State.c.cargos.some(function (r) { return r.id === id && r.fixo; })) return;
  HG.UI.modal('Renomear cargo', '<input id="renome" maxlength="18" value="' + HG.U.esc(HG.Ranks.nome(HG.State.c, id)) + '">',
    HG.UI.botao('Salvar', 'salvarCargo', id, 'pri bloco'));
};
HG.UI.acoes.salvarCargo = function (id) {
  var nome = document.getElementById('renome').value.trim();
  if (nome.length < 2) return HG.UI.toast('Nome muito curto.');
  HG.State.c.cargos.forEach(function (r) { if (r.id === id && !r.fixo) r.nome = nome; });
  HG.State.salvar();
  HG.UI.fechar();
  HG.UI.atualizar();
};
HG.UI.acoes.excluirCargo = function (id) {
  var c = HG.State.c;
  if (c.cargos.some(function (r) { return r.id === id && r.fixo; })) return HG.UI.toast('Cargos predefinidos não podem ser excluídos.');
  if (id === c.cargoId) return HG.UI.toast('Você não pode excluir o seu próprio cargo.');
  if (c.cargos.length <= 2) return HG.UI.toast('A gangue precisa de ao menos 2 cargos.');
  HG.UI.perguntar('Excluir o cargo? Os integrantes vão para o último cargo.', function () {
    c.cargos = c.cargos.filter(function (r) { return r.id !== id; });
    var ultimo = c.cargos[c.cargos.length - 1].id;
    c.integrantes.forEach(function (m) { if (m.cargoId === id) m.cargoId = ultimo; });
    HG.State.salvar();
    HG.UI.atualizar();
  });
};

/* cria um cargo logo acima ou abaixo de outro; nunca acima do cargo do fundador */
HG.Ranks.inserir = function (id, delta) {
  var c = HG.State.c;
  if (c.tipo !== 'criar') return;
  var nome = document.getElementById('novoCargo').value.trim();
  if (nome.length < 2) return HG.UI.toast('Digite o nome do cargo no campo.');
  if (c.cargos.length >= 12) return HG.UI.toast('Máximo de 12 cargos.');
  var pos = this.indice(c, id) + (delta < 0 ? 0 : 1);
  if (pos <= this.indice(c, c.cargoId)) return HG.UI.toast('Nenhum cargo pode ficar acima do seu.');
  c.cargos.splice(pos, 0, { id: HG.U.id(), nome: nome, fixo: false, perms: [] });
  HG.State.salvar();
  HG.UI.atualizar();
};
HG.UI.acoes.criarAcima = function (id) { HG.Ranks.inserir(id, -1); };
HG.UI.acoes.criarAbaixo = function (id) { HG.Ranks.inserir(id, 1); };
