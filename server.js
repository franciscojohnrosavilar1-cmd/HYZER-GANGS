/* Comunicação com o backend e conferência de assinaturas. Nenhum segredo fica no app. */
HG.Server = {
  ativo: function () {
    var u = HG.CONFIG.servidor;
    /* só HTTPS (localhost é aceito para testes) */
    return /^https:\/\//.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(u);
  },
  url: function (caminho) {
    return /^https?:\/\//.test(caminho) ? caminho : HG.CONFIG.servidor.replace(/\/$/, '') + '/' + caminho.replace(/^\//, '');
  },
  pedir: function (caminho, corpo) {
    var conta = HG.Storage.data.conta, op = { cache: 'no-store', headers: {} };
    if (conta && conta.token) op.headers.Authorization = 'Bearer ' + conta.token;
    if (corpo) {
      op.method = 'POST';
      op.headers['Content-Type'] = 'application/json';
      op.body = JSON.stringify(corpo);
    }
    var controle = window.AbortController ? new AbortController() : null;
    if (controle) op.signal = controle.signal;
    var limite = setTimeout(function () { if (controle) controle.abort(); }, 15000);
    return fetch(this.url(caminho), op).then(function (r) {
      clearTimeout(limite);
      if (!r.ok) throw new Error('Servidor respondeu ' + r.status);
      return r.json();
    });
  },
  /* assinatura ECDSA P-256 / SHA-256 em base64. Resolve true ou false. */
  conferir: function (bytes, assinatura) {
    var chave = HG.CONFIG.chavePublica;
    if (!chave || !assinatura || !window.crypto || !crypto.subtle) return Promise.resolve(false);
    var sig;
    try { sig = Uint8Array.from(atob(assinatura), function (c) { return c.charCodeAt(0); }); }
    catch (e) { return Promise.resolve(false); }
    return crypto.subtle.importKey('jwk', chave, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
      .then(function (k) { return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, sig, bytes); })
      .catch(function () { return false; });
  }
};
