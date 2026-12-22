HG.U = {
  esc: function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  },
  clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); },
  rand: function (a, b) { return a + Math.random() * (b - a); },
  int: function (a, b) { return Math.floor(HG.U.rand(a, b + 1)); },
  pick: function (l) { return l[Math.floor(Math.random() * l.length)]; },
  id: function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
  /* calendário fictício a partir de 01/01/2030 */
  data: function (dia) {
    var d = new Date(Date.UTC(2030, 0, dia));
    return String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear();
  },
  money: function (v) { return '$ ' + Math.round(v).toLocaleString('pt-BR'); },
  /* gerador com semente: o mapa é sempre o mesmo */
  rng: function (seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  },
  barra: function (pct, cls) {
    return '<div class="barra ' + (cls || '') + '"><i style="width:' + HG.U.clamp(pct, 0, 100) + '%"></i></div>';
  }
};
/* Persistência em localStorage */
HG.Storage = {
  data: null,
  vazio: function () {
    return { versao: 2, conta: null, carreiras: [], ultima: null, ajustes: { som: true, volume: 0.7 }, direitos: null };
  },
  load: function () {
    var d = null;
    try {
      var raw = localStorage.getItem(HG.CONFIG.chave);
      if (raw) {
        d = JSON.parse(raw);
        if (!d || !Array.isArray(d.carreiras)) throw new Error('formato');
      }
    } catch (e) {
      /* guarda uma cópia do save ilegível antes de recomeçar */
      try { localStorage.setItem(HG.CONFIG.chave + '_copia', localStorage.getItem(HG.CONFIG.chave)); } catch (x) {}
      d = null;
    }
    this.data = d || this.vazio();
    if (!this.data.ajustes) this.data.ajustes = { som: true, volume: 0.7 };
    return this.data;
  },
  save: function () {
    try {
      localStorage.setItem(HG.CONFIG.chave, JSON.stringify(this.data));
      return true;
    } catch (e) {
      HG.UI.toast('Não foi possível salvar: armazenamento cheio ou bloqueado.');
      return false;
    }
  },
  limite: function () {
    return HG.Store.tem('carreiras10') ? HG.CONFIG.limiteDesbloqueado : HG.CONFIG.limiteGratis;
  }
};
/* Carreira em andamento */
HG.State = {
  c: null,
  abrir: function (id) {
    var d = HG.Storage.data;
    this.c = d.carreiras.filter(function (x) { return x.id === id; })[0] || null;
    if (this.c) { this.migrar(this.c); d.ultima = id; HG.Storage.save(); }
    return this.c;
  },
  /* completa carreiras antigas e acrescenta conteúdo novo sem apagar nada */
  migrar: function (c) {
    c.cargos.forEach(function (r, i) {
      if (r.fixo === undefined) r.fixo = c.tipo !== 'criar' || HG.CARGOS_NOVA.indexOf(r.nome) >= 0;
      if (!r.perms) r.perms = (HG.PERMISSOES_INICIAIS[i] || []).slice();
    });
    c.espioes = c.espioes || {};
    c.infiltrados = c.infiltrados || [];
    var novo = HG.IA.Motor.criarMundo();
    Object.keys(novo.gangues).forEach(function (id) { if (!c.ia.gangues[id]) c.ia.gangues[id] = novo.gangues[id]; });
  },
  tem: function (perm) {
    var c = this.c;
    return c.integrantes.some(function (m) {
      return c.cargos.some(function (r) { return r.id === m.cargoId && r.perms.indexOf(perm) >= 0; });
    });
  },
  salvar: function () {
    if (this.c) this.c.atualizada = Date.now();
    return HG.Storage.save();
  },
  log: function (texto) {
    this.c.log.unshift({ d: this.c.dia, h: this.c.hora, t: texto });
    if (this.c.log.length > 60) this.c.log.length = 60;
  },
  /* id da gangue do jogador no mundo */
  minha: function () { return this.c.gangId; },
  /* dados de exibição de qualquer gangue */
  gangue: function (id) {
    var c = this.c;
    if (id === 'player') return { id: id, nome: c.nome, sigla: c.sigla, img: c.img, cor: '#ffffff' };
    var i = Number(id.slice(1)), g = HG.GANGUES[i];
    return { id: id, nome: g[0], sigla: g[1], img: HG.Images.gangue(i), cor: HG.Images.cor(i) };
  },
  cargoJogador: function () {
    var c = this.c;
    return c.cargos.filter(function (r) { return r.id === c.cargoId; })[0] || c.cargos[0];
  },
  /* degrau 0 (base) a 4 (topo) em gangues existentes */
  degrau: function () {
    var c = this.c;
    if (c.tipo === 'criar') return 4;
    var n = 0;
    for (var i = 0; i < HG.REPUTACAO.length; i++) if (c.reputacao >= HG.REPUTACAO[i]) n = i;
    return n;
  },
  lidera: function () { return this.degrau() === 4; },
  limiteEquipe: function () { return this.c.tipo === 'criar' ? 30 : HG.LIMITE_EQUIPE[this.degrau()]; }
};
