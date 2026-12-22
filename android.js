/* Apoio ao Android em WebView (sem código nativo): botão voltar e orientação */
HG.Android = {
  /* abre páginas externas (verificação, pagamento, download) */
  abrir: function (url) {
    if (/^https:\/\//.test(url)) window.open(url, '_blank');
  },
  iniciar: function () {
    var ultimo = 0;
    function voltar() {
      if (HG.UI.voltar()) return true;
      if (Date.now() - ultimo < 2000) return false;
      ultimo = Date.now();
      HG.UI.toast('Toque em voltar novamente para sair.');
      return true;
    }
    try {
      history.pushState({ hg: 1 }, '');
      window.addEventListener('popstate', function () {
        if (voltar()) history.pushState({ hg: 1 }, '');
        else history.back();
      });
    } catch (e) { /* alguns conversores bloqueiam o histórico em arquivos locais */ }
    /* conversores baseados em Cordova disparam este evento */
    document.addEventListener('backbutton', function (e) {
      e.preventDefault();
      if (!voltar() && navigator.app) navigator.app.exitApp();
    });
    try {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(function () {});
    } catch (e) {}
    function orientacao() {
      /* usa o sensor, não o tamanho da janela, para o teclado não acionar o aviso */
      var deitado = !!(screen.orientation && /landscape/.test(screen.orientation.type)) && screen.width > screen.height;
      var celular = Math.min(screen.width, screen.height) < 600;
      document.getElementById('girar').classList.toggle('oculto', !(deitado && celular));
    }
    if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', orientacao);
    orientacao();
  }
};
