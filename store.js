/* Loja premium: o benefício só vale com um comprovante assinado pelo servidor */
HG.Store = {
  itens: [],
  tem: function (id) { return this.itens.indexOf(id) >= 0; },
  /* confere o comprovante salvo; editar o armazenamento não libera nada */
  conferir: function (direitos) {
    var self = this, conta = HG.Storage.data.conta;
    if (!direitos || !conta) return Promise.resolve(false);
    return HG.Server.conferir(new TextEncoder().encode(direitos.payload), direitos.assinatura).then(function (ok) {
      if (!ok) return false;
      var p = JSON.parse(direitos.payload);
      if (p.email !== conta.email) return false;
      self.itens = p.itens || [];
      return true;
    }).catch(function () { return false; });
  },
  iniciar: function () { return this.conferir(HG.Storage.data.direitos); },
  motivo: function () {
    if (!HG.Server.ativo() || !HG.CONFIG.chavePublica) return 'Compras indisponíveis: o servidor de pagamentos ainda não foi configurado.';
    if (!HG.Storage.data.conta.verificado) return 'Verifique sua conta (em Ajustes) antes de comprar.';
    return '';
  }
};

HG.UI.telas.loja = function (app) {
  var u = HG.UI, aviso = HG.Store.motivo();
  u.pagina(app, '<h2>👑 Loja Premium</h2>' + (aviso ? '<div class="card perigo"><p>' + aviso + '</p></div>' : '') +
    HG.PRODUTOS.map(function (p) {
      var rodape = HG.Store.tem(p.id) ? '<span class="tag ok">Adquirido</span>' :
        !p.preco ? '<span class="tag">Em breve · preço a definir</span>' : u.botao('Comprar · ' + p.preco, 'comprarPremium', p.id, 'pri bloco');
      return '<div class="card destaque"><h3>' + HG.U.esc(p.nome) + '</h3><p class="sub">' + HG.U.esc(p.desc) + '</p>' + rodape + '</div>';
    }).join('') + u.botao('Já paguei: verificar compra', 'verificarCompra', null, 'bloco'), true);
};

HG.UI.acoes.comprarPremium = function (id) {
  var aviso = HG.Store.motivo();
  if (aviso) return HG.UI.toast(aviso);
  HG.UI.modal('Forma de pagamento', '<p class="sub">O benefício só é liberado depois que o servidor confirmar o pagamento.</p>' +
    HG.METODOS.map(function (m) { return HG.UI.botao(m[1], 'pagar', id + ':' + m[0], 'pri bloco'); }).join(''));
};
HG.UI.acoes.pagar = function (arg) {
  var p = arg.split(':');
  HG.Server.pedir('loja/criar', { produto: p[0], metodo: p[1] }).then(function (r) {
    if (r.pixCopiaECola) {
      HG.Store.pix = r.pixCopiaECola;
      HG.UI.modal('Pagar com Pix', '<p>Copie o código e cole no app do seu banco (Pix Copia e Cola).</p><input id="pixCod" readonly value="' + HG.U.esc(r.pixCopiaECola) + '">' +
        HG.UI.botao('Copiar código', 'copiarPix', null, 'pri bloco') + HG.UI.botao('Já paguei: verificar', 'verificarCompra', null, 'bloco'));
    } else if (r.url) {
      HG.Android.abrir(r.url);
      HG.UI.toast('Conclua o pagamento e volte para tocar em "Já paguei".');
    } else throw new Error('resposta inválida');
  }).catch(function () { HG.UI.toast('Não foi possível iniciar o pagamento. Tente mais tarde.'); });
};
HG.UI.acoes.copiarPix = function () {
  var campo = document.getElementById('pixCod');
  try { navigator.clipboard.writeText(HG.Store.pix).then(function () { HG.UI.toast('Código copiado.'); }, function () { campo.select(); }); }
  catch (e) { campo.select(); }
};
HG.UI.acoes.verificarCompra = function () {
  var aviso = HG.Store.motivo();
  if (aviso) return HG.UI.toast(aviso);
  HG.Server.pedir('loja/direitos').then(function (r) {
    return HG.Store.conferir(r).then(function (ok) {
      if (!ok || !HG.Store.itens.length) return HG.UI.toast('Nenhum pagamento confirmado até agora.');
      HG.Storage.data.direitos = r;
      HG.Storage.save();
      HG.UI.atualizar();
      HG.UI.toast('Compra confirmada pelo servidor!');
    });
  }).catch(function () { HG.UI.toast('Servidor indisponível.'); });
};
