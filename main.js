/* Inicialização */
(function () {
  function falha(e) {
    document.getElementById('app').innerHTML = '<p class="boot">Erro ao iniciar o jogo. Feche e abra novamente.</p>';
    console.error(e);
  }
  try {
    var d = HG.Storage.load();
    HG.UI.iniciar();
  } catch (e) { return falha(e); }
  HG.Update.carregarInstalada()
    .then(function () { return HG.Store.iniciar(); })
    .then(function () {
      HG.Android.iniciar();
      HG.UI.ir(!d.conta ? 'cadastro' : d.carreiras.length ? 'menu' : 'escolha');
      HG.Update.confirmar();
      /* verifica ao abrir, ao voltar para o app e a cada 10 minutos */
      HG.Update.verificar();
      setInterval(function () { if (!document.hidden) HG.Update.verificar(); }, 600000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) HG.Update.verificar(); });
      window.addEventListener('resize', function () {
        /* redimensiona o mapa sem redesenhar formulários (teclado aberto) */
        if (HG.UI.atual === 'jogo' && HG.UI.aba === 'mapa') HG.UI.atualizar();
      });
    }).catch(falha);
})();
