/* Conta: a verificação (humana e de e-mail) é feita exclusivamente pelo servidor */
HG.Auth = {
  rascunho: { nome: '', email: '' },
  emailValido: function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e); },
  status: function () {
    var c = HG.Storage.data.conta;
    return c.verificado ? '<span class="tag ok">Verificada</span>' : '<span class="tag red">Não verificada</span>';
  },
  criarConta: function (verificado, token) {
    var d = HG.Storage.data, r = this.rascunho;
    d.conta = { nome: r.nome, email: r.email, verificado: verificado, token: token || null };
    HG.Storage.save();
    HG.UI.ir(d.carreiras.length ? 'menu' : 'escolha');
  }
};

HG.UI.telas.cadastro = function (app) {
  var r = HG.Auth.rascunho;
  HG.UI.pagina(app, '<h1>Hyzer <span>Gangs</span></h1><p class="sub centro">Primeiro acesso</p><div class="card destaque">' +
    '<label for="nome">Nome de identificação</label><input id="nome" maxlength="20" autocomplete="off" value="' + HG.U.esc(r.nome) + '">' +
    '<label for="email">E-mail</label><input id="email" type="email" maxlength="80" value="' + HG.U.esc(r.email) + '">' +
    HG.UI.botao('Continuar', 'cadastrar', null, 'pri bloco') + '</div>');
};

HG.UI.acoes.cadastrar = function () {
  var nome = document.getElementById('nome').value.trim(), email = document.getElementById('email').value.trim();
  if (nome.length < 3) return HG.UI.toast('Use um nome com pelo menos 3 caracteres.');
  if (!HG.Auth.emailValido(email)) return HG.UI.toast('Digite um e-mail em formato válido.');
  HG.Auth.rascunho = { nome: nome, email: email };
  HG.UI.ir('verificacao');
};

HG.UI.telas.verificacao = function (app) {
  var u = HG.UI, corpo;
  if (HG.Server.ativo()) {
    corpo = '<p>1. Abra a verificação humana. O código chegará ao seu e-mail.</p>' +
      u.botao('Abrir verificação', 'abrirVerificacao', null, 'pri bloco') +
      '<label for="codigo">2. Código recebido</label><input id="codigo" inputmode="numeric" maxlength="12">' +
      u.botao('Confirmar código', 'confirmarCodigo', null, 'red bloco');
  } else {
    corpo = '<div class="card perigo"><p>O serviço de verificação ainda não foi configurado nesta versão de teste.</p>' +
      '<p class="sub">Sua conta ficará como <b>não verificada</b> e a loja ficará indisponível.</p></div>' +
      u.botao('Continuar sem verificação', 'semVerificacao', null, 'pri bloco');
  }
  u.pagina(app, '<h2>Verificação humana</h2>' + corpo, true);
};

HG.UI.acoes.semVerificacao = function () {
  if (HG.Server.ativo()) return;
  HG.Auth.criarConta(false);
};
HG.UI.acoes.abrirVerificacao = function () {
  HG.Server.pedir('conta/iniciar', HG.Auth.rascunho).then(function (r) {
    HG.Android.abrir(r.desafioUrl);
  }).catch(function () { HG.UI.toast('Servidor indisponível. Verifique sua internet.'); });
};
HG.UI.acoes.confirmarCodigo = function () {
  var codigo = document.getElementById('codigo').value.trim();
  if (!codigo) return HG.UI.toast('Digite o código recebido.');
  HG.Server.pedir('conta/confirmar', { email: HG.Auth.rascunho.email, codigo: codigo }).then(function (r) {
    if (!r.ok) return HG.UI.toast('Código incorreto ou expirado.');
    HG.Auth.criarConta(true, r.token);
  }).catch(function () { HG.UI.toast('Não foi possível confirmar agora.'); });
};

/* Ajustes: conta, som e atualizações */
HG.UI.telas.ajustes = function (app) {
  var u = HG.UI, d = HG.Storage.data, c = d.conta, a = d.ajustes, G = HG.Update;
  u.pagina(app, '<h2>Ajustes</h2><div class="card"><h3>Som</h3><label for="volume">Volume dos efeitos</label>' +
    '<input id="volume" type="range" min="0" max="100" value="' + Math.round(a.volume * 100) + '">' +
    u.botao(a.som ? 'Desligar efeitos' : 'Ligar efeitos', 'ligarSom', null, 'bloco') + '<div class="grade">' +
    u.botao('Ouvir vitória', 'testarSom', 'vitoria') + u.botao('Ouvir derrota', 'testarSom', 'derrota') + '</div></div>' +
    '<div class="card"><h3>Conta</h3><p>' + HG.U.esc(c.nome) + '</p><p class="sub">' + HG.U.esc(c.email) + '</p><p>' + HG.Auth.status() + '</p>' +
    (!c.verificado && HG.Server.ativo() ? u.botao('Verificar conta', 'verificarConta', null, 'pri bloco') : '') + '</div>' +
    '<div class="card"><h3>Atualizações</h3><p class="sub">Jogo ' + HG.CONFIG.versao + ' · conteúdo ' + G.versao + '</p>' +
    u.botao('Atualizar manualmente', 'atualizarManual', null, 'bloco') +
    (G.apk ? u.botao('Ver nova versão do APK', 'verApk', null, 'red bloco') : '') + '</div>', true);
  document.getElementById('volume').onchange = function () {
    a.volume = Number(this.value) / 100;
    HG.Storage.save();
    HG.Sound.tocar('vitoria');
  };
};
HG.UI.acoes.verificarConta = function () {
  var c = HG.Storage.data.conta;
  HG.Auth.rascunho = { nome: c.nome, email: c.email };
  HG.UI.ir('verificacao');
};
