/* Atualizações de conteúdo (sem novo APK) e aviso de novo APK */
HG.Update = {
  MENSAGEM: 'Não se preocupe, é só uma atualização, então já já o jogo volta a ficar rápido.',
  GUARDA: 'hg_aplicando',
  BLOQUEADA: 'hg_bloqueada',
  versao: 0,
  ocupado: false,
  erro: '',
  apk: null,
  apkAvisado: false,
  apkBlob: null,

  /* --- armazenamento do pacote em IndexedDB (não disputa espaço com os saves) --- */
  banco: function (modo, fn) {
    return new Promise(function (ok, falha) {
      if (!window.indexedDB) return falha(new Error('Sem IndexedDB'));
      var req = indexedDB.open('hyzer_atualizacoes', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('p'); };
      req.onerror = function () { falha(req.error); };
      req.onsuccess = function () {
        var db = req.result, tx = db.transaction('p', modo), r = fn(tx.objectStore('p'));
        tx.oncomplete = function () { db.close(); ok(r.result); };
        tx.onerror = tx.onabort = function () { db.close(); falha(tx.error); };
      };
    });
  },
  backup: function () {
    try {
      var atual = localStorage.getItem(HG.CONFIG.chave);
      if (atual) localStorage.setItem(HG.CONFIG.chave + '_backup', atual);
      return true;
    } catch (e) { return false; }
  },
  tamanho: function (b) {
    if (b >= 1073741824) return (b / 1073741824).toFixed(2) + ' GB';
    if (b >= 1048576) return (b / 1048576).toFixed(1) + ' MB';
    return Math.ceil(b / 1024) + ' KB';
  },

  /* baixa aos poucos, com pausas, para não travar a partida */
  baixar: function (url, total, progresso) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('Download falhou (' + r.status + ')');
      if (!r.body || !r.body.getReader) return r.arrayBuffer().then(function (b) { return new Uint8Array(b); });
      var leitor = r.body.getReader(), partes = [], lido = 0;
      function passo() {
        return leitor.read().then(function (x) {
          if (x.done) {
            var tudo = new Uint8Array(lido), pos = 0;
            partes.forEach(function (p) { tudo.set(p, pos); pos += p.length; });
            return tudo;
          }
          partes.push(x.value);
          lido += x.value.length;
          progresso(lido, total || lido);
          return new Promise(function (ok) { setTimeout(ok, 25); }).then(passo);
        });
      }
      return passo();
    });
  },

  aplicar: function (pacote) {
    var G = this, falhou = null;
    localStorage.setItem(G.GUARDA, String(pacote.versao));
    if (pacote.css !== undefined) {
      var st = document.getElementById('estilo-atualizado');
      if (!st) { st = document.createElement('style'); st.id = 'estilo-atualizado'; document.head.appendChild(st); }
      st.textContent = pacote.css;
    }
    var d = pacote.dados || {};
    Object.keys(d.config || {}).forEach(function (k) {
      /* o conteúdo baixado nunca troca o servidor, a chave nem a versão do APK */
      if (['servidor', 'chavePublica', 'versaoCodigo', 'chave'].indexOf(k) < 0) HG.CONFIG[k] = d.config[k];
    });
    /* regiões e gangues só podem crescer, para não quebrar carreiras */
    if (d.regioes && d.regioes.length >= HG.REGIOES.length) HG.REGIOES = d.regioes;
    if (d.gangues && d.gangues.length >= HG.GANGUES.length) HG.GANGUES = d.gangues;
    if (d.eventos) HG.EVENTOS = d.eventos;
    if (d.produtos) HG.PRODUTOS = d.produtos;
    function pegar(e) { falhou = e.message || 'erro no script'; }
    window.addEventListener('error', pegar);
    (pacote.scripts || []).forEach(function (codigo) {
      var s = document.createElement('script');
      s.textContent = codigo;
      document.body.appendChild(s);
    });
    window.removeEventListener('error', pegar);
    if (falhou) throw new Error(falhou);
    HG.Map._mundo = null;
    if (HG.State.c) HG.State.migrar(HG.State.c);
    G.versao = pacote.versao;
  },
  confirmar: function () { localStorage.removeItem(this.GUARDA); },
  descartar: function (versao) {
    localStorage.setItem(this.BLOQUEADA, String(versao));
    localStorage.removeItem(this.GUARDA);
    return this.banco('readwrite', function (s) { return s.delete('pacote'); }).catch(function () {});
  },

  /* aplica na abertura o que já foi baixado, conferindo a assinatura de novo */
  carregarInstalada: function () {
    var G = this, presa = localStorage.getItem(G.GUARDA);
    if (presa) return G.descartar(presa);   /* a última aplicação travou o jogo */
    return G.banco('readonly', function (s) { return s.get('pacote'); }).then(function (p) {
      if (!p) return;
      return HG.Server.conferir(p.bytes, p.assinatura).then(function (ok) {
        if (!ok) return;
        try { G.aplicar(JSON.parse(new TextDecoder().decode(p.bytes))); }
        catch (e) { return G.descartar(p.versao); }
      });
    }).catch(function () {});
  },

  faixa: function (texto) {
    var f = document.getElementById('atualizando');
    f.classList.toggle('oculto', !texto);
    f.textContent = texto || '';
  },

  verificar: function (manual) {
    var G = this;
    if (!HG.Server.ativo()) {
      if (manual) HG.UI.toast('Servidor de atualizações ainda não configurado.');
      return Promise.resolve();
    }
    if (G.ocupado) return Promise.resolve();
    G.ocupado = true;
    if (manual) localStorage.removeItem(G.BLOQUEADA);
    return HG.Server.pedir('atualizacao.json').then(function (info) {
      if (info.apk && info.apk.versaoCodigo > HG.CONFIG.versaoCodigo) {
        G.apk = info.apk;
        if (!G.apkAvisado) { G.apkAvisado = true; G.mostrarApk(); }
      }
      var c = info.conteudo;
      if (!c || c.versao <= G.versao) { if (manual && !G.apk) HG.UI.toast('O jogo já está atualizado.'); return; }
      if (String(c.versao) === localStorage.getItem(G.BLOQUEADA)) return;
      return G.instalar(c);
    }).catch(function (e) {
      G.erro = e.message;
      if (manual) HG.UI.toast('Não foi possível atualizar. Tente novamente mais tarde.');
    }).then(function () { G.ocupado = false; });
  },

  /* "c" aponta sempre para o pacote completo mais recente, com tudo o que veio antes */
  instalar: function (c) {
    var G = this;
    G.erro = '';
    G.faixa(G.MENSAGEM);
    return G.baixar(HG.Server.url(c.url), c.bytes, function (lido, total) {
      G.faixa(G.MENSAGEM + ' (' + G.tamanho(lido) + ' · ' + Math.min(100, Math.round(lido / total * 100)) + '%)');
    }).then(function (bytes) {
      return HG.Server.conferir(bytes, c.assinatura).then(function (ok) {
        if (!ok) throw new Error('Assinatura inválida');
        var pacote = JSON.parse(new TextDecoder().decode(bytes));
        if (pacote.versao !== c.versao) throw new Error('Versão diferente da anunciada');
        if ((pacote.apkMinimo || 1) > HG.CONFIG.versaoCodigo) throw new Error('Exige um novo APK');
        if (!G.backup()) throw new Error('Sem espaço para o backup');
        return G.banco('readwrite', function (s) {
          return s.put({ versao: c.versao, bytes: bytes, assinatura: c.assinatura }, 'pacote');
        }).then(function () {
          try { G.aplicar(pacote); G.confirmar(); }
          catch (e) {
            /* desfaz recarregando sem o pacote; as carreiras não são tocadas */
            return G.descartar(c.versao).then(function () { location.reload(); });
          }
          G.faixa('');
          if (HG.UI.atual === 'menu' || HG.UI.atual === 'jogo') HG.UI.atualizar();
          HG.UI.toast('Atualização aplicada.');
        });
      });
    }).catch(function (e) {
      G.erro = e.message;
      G.faixa('');
      HG.UI.modal('Atualização pendente', '<p>Não foi possível atualizar automaticamente: ' + HG.U.esc(e.message) + '.</p>',
        HG.UI.botao('Atualizar manualmente', 'atualizarManual', null, 'pri bloco'));
    });
  },

  mostrarApk: function () {
    var a = this.apk;
    function lista(l) { return (l || []).map(function (t) { return '<p>• ' + HG.U.esc(t) + '</p>'; }).join('') || '<p class="sub">—</p>'; }
    HG.UI.modal('Nova versão ' + HG.U.esc(a.versaoNome), '<h3>Novidades</h3>' + lista(a.novidades) + '<h3>Correções</h3>' + lista(a.correcoes) +
      '<p>Tamanho do download: <b>' + this.tamanho(a.bytes) + '</b></p><div id="apkProgresso"></div>',
      HG.UI.botao('ATUALIZAR', 'baixarApk', null, 'pri bloco') +
      HG.UI.botao('Baixar pelo navegador', 'apkNavegador', null, 'bloco'));
  }
};

HG.UI.acoes.atualizarManual = function () { HG.UI.fechar(); HG.Update.verificar(true); };
HG.UI.acoes.verApk = function () { HG.Update.mostrarApk(); };
HG.UI.acoes.apkNavegador = function () {
  HG.Update.backup();
  HG.Android.abrir(HG.Server.url(HG.Update.apk.url));
};
HG.UI.acoes.baixarApk = function (x, botao) {
  var G = HG.Update, a = G.apk;
  if (!G.backup()) return HG.UI.toast('Sem espaço para o backup. Libere memória.');
  botao.disabled = true;
  function mostrar(html) {
    var el = document.getElementById('apkProgresso');
    if (el) el.innerHTML = html;
  }
  G.baixar(HG.Server.url(a.url), a.bytes, function (lido, total) {
    var p = Math.min(100, Math.round(lido / total * 100));
    mostrar('<p>' + G.tamanho(lido) + ' de ' + G.tamanho(total) + ' · ' + p + '%</p>' + HG.U.barra(p));
  }).then(function (bytes) {
    return HG.Server.conferir(bytes, a.assinatura).then(function (ok) {
      if (!ok) throw new Error('arquivo não confere com a assinatura');
      G.apkBlob = new Blob([bytes], { type: 'application/vnd.android.package-archive' });
      mostrar('<p class="tag ok">Download conferido</p>' + HG.UI.botao('Instalar', 'instalarApk', null, 'red bloco') +
        '<p class="sub">O Android vai pedir sua autorização. Se nada acontecer, use "Baixar pelo navegador".</p>');
    });
  }).catch(function (e) {
    botao.disabled = false;
    mostrar('<p class="tag red">Falhou: ' + HG.U.esc(e.message) + '</p>');
  });
};
HG.UI.acoes.instalarApk = function () {
  var link = document.createElement('a');
  link.href = URL.createObjectURL(HG.Update.apkBlob);
  link.download = 'hyzer-gangs.apk';
  document.body.appendChild(link);
  link.click();
  link.remove();
};
