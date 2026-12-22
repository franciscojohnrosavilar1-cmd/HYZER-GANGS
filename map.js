/* Mundo fictício gerado por semente fixa + mapa com arrastar e zoom */
HG.Map = {
  COLS: 4, LARG: 1000, ALT: 1200,
  _mundo: null,
  vista: null,
  imgs: {},
  mundo: function () {
    if (this._mundo) return this._mundo;
    var cidades = [], territorios = [], self = this;
    var ini = ['Porto','Nova','Alta','Vila','Monte','Forte','Santa','Campo','Lago','Ponta','Boa','Rio'];
    var fim = ['Lume','Aço','Brisa','Cinzas','Aurora','Pedra','Vértice','Sombra','Coral','Trigo','Faísca','Orvalho','Âmbar','Cobalto','Jade','Neblina'];
    var bairros = ['Centro', 'Docas', 'Feira', 'Alto', 'Estação', 'Parque'];
    HG.REGIOES.forEach(function (reg, r) {
      var sorte = HG.U.rng(1000 + r * 77);
      var ox = (r % self.COLS) * self.LARG, oy = Math.floor(r / self.COLS) * self.ALT;
      var usados = {};
      for (var i = 0; i < HG.CONFIG.cidadesPorRegiao; i++) {
        var nome;
        do { nome = ini[Math.floor(sorte() * ini.length)] + ' ' + fim[Math.floor(sorte() * fim.length)]; } while (usados[nome]);
        usados[nome] = true;
        var x = ox + 180 + (i % 3) * 310 + (sorte() - 0.5) * 120;
        var y = oy + 200 + Math.floor(i / 3) * 270 + (sorte() - 0.5) * 100;
        var cid = { id: 'r' + r + 'c' + i, nome: nome, regiao: r, x: x, y: y, pop: 40 + Math.floor(sorte() * 900) };
        cidades.push(cid);
        for (var t = 0; t < HG.CONFIG.territoriosPorCidade; t++) {
          territorios.push({
            id: cid.id + 't' + t, cidade: cid.id, regiao: r, nome: bairros[(i + t) % bairros.length] + ' de ' + nome,
            x: x + (t % 2 ? 40 : -40), y: y + (t < 2 ? -40 : 40), valor: 1 + Math.floor(sorte() * 4), sede: false
          });
        }
      }
    });
    this._mundo = { cidades: cidades, territorios: territorios, porC: {}, porT: {} };
    var m = this._mundo;
    cidades.forEach(function (c) { m.porC[c.id] = c; });
    territorios.forEach(function (t) { m.porT[t.id] = t; });
    HG.GANGUES.forEach(function (g, i) { var t = m.porT[self.sede(i) + 't0']; if (t) t.sede = true; });
    return m;
  },
  cidade: function (id) { return this.mundo().porC[id]; },
  territorio: function (id) { return this.mundo().porT[id]; },
  sede: function (i) { return 'r' + Math.floor(i / 2) + 'c' + (i % 2 ? 5 : 0); },
  donosIniciais: function () {
    var d = {}, self = this;
    HG.GANGUES.forEach(function (g, i) {
      var base = self.sede(i), viz = base.slice(0, -1) + (i % 2 ? 4 : 1);
      for (var t = 0; t < 4; t++) d[base + 't' + t] = 'g' + i;
      d[viz + 't0'] = d[viz + 't1'] = 'g' + i;
    });
    return d;
  },
  contar: function (c, gid) {
    return Object.keys(c.donos).filter(function (t) { return c.donos[t] === gid; }).length;
  },
  imagem: function (src) {
    var self = this;
    if (!this.imgs[src]) {
      var i = new Image();
      i.onload = function () { self.desenhar(); };
      i.src = src;
      this.imgs[src] = i;
    }
    return this.imgs[src];
  },
  centrar: function (x, y, z) {
    var cv = this.cv;
    this.vista.z = z;
    this.vista.x = cv.clientWidth / 2 - x * z;
    this.vista.y = cv.clientHeight / 2 - y * z;
    this.desenhar();
  },
  zoom: function (fator, px, py) {
    var v = this.vista, z = HG.U.clamp(v.z * fator, 0.07, 2);
    v.x = px - (px - v.x) * z / v.z;
    v.y = py - (py - v.y) * z / v.z;
    v.z = z;
    this.desenhar();
  },
  montar: function (area) {
    var self = this, u = HG.UI, c = HG.State.c;
    var ops = '<option value="">Ir para região…</option>' + HG.REGIOES.map(function (r, i) { return '<option value="' + i + '">' + r[0] + '</option>'; }).join('');
    area.innerHTML = '<canvas aria-label="Mapa mundial"></canvas><div class="mapa-ctrl"><select id="irRegiao">' + ops + '</select>' +
      u.botao('＋', 'zoom', 1.4) + u.botao('－', 'zoom', 0.7) + u.botao('◎', 'meuLocal') + u.botao('ⓘ', 'infoRegiao') + u.botao('⇄', 'linhas', null, this.linhas ? 'pri' : '') + '</div>';
    var cv = this.cv = area.querySelector('canvas');
    cv.width = cv.clientWidth * (window.devicePixelRatio || 1);
    cv.height = cv.clientHeight * (window.devicePixelRatio || 1);
    area.querySelector('#irRegiao').onchange = function () {
      if (this.value === '') return;
      var r = Number(this.value);
      self.centrar((r % self.COLS) * self.LARG + 500, Math.floor(r / self.COLS) * self.ALT + self.ALT / 2, cv.clientWidth / 1050);
    };
    var dedos = {}, moveu = 0;
    function pos(e) { var b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
    cv.onpointerdown = function (e) {
      if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
      if (!Object.keys(dedos).length) moveu = 0;
      dedos[e.pointerId] = pos(e);
    };
    cv.onpointermove = function (e) {
      var ant = dedos[e.pointerId];
      if (!ant) return;
      var p = pos(e), ids = Object.keys(dedos);
      if (ids.length === 1) {
        self.vista.x += p.x - ant.x;
        self.vista.y += p.y - ant.y;
        moveu += Math.abs(p.x - ant.x) + Math.abs(p.y - ant.y);
        self.desenhar();
      } else if (ids.length === 2) {
        var o = dedos[ids[0] === String(e.pointerId) ? ids[1] : ids[0]];
        var antes = Math.hypot(ant.x - o.x, ant.y - o.y), depois = Math.hypot(p.x - o.x, p.y - o.y);
        moveu = 99;
        if (antes > 0) self.zoom(depois / antes, (p.x + o.x) / 2, (p.y + o.y) / 2);
      }
      dedos[e.pointerId] = p;
    };
    cv.onpointerup = function (e) {
      var p = pos(e);
      delete dedos[e.pointerId];
      if (moveu < 10) self.tocar(p.x, p.y);
    };
    cv.onpointercancel = function (e) { delete dedos[e.pointerId]; };
    var local = this.cidade(c.local);
    if (!this.vista || this.carreira !== c.id) {
      this.carreira = c.id;
      this.vista = { x: 0, y: 0, z: 0.55 };
      this.centrar(local.x, local.y, 0.55);
    } else this.desenhar();
  },
  desenhar: function () {
    var cv = this.cv, c = HG.State.c;
    if (!cv || !cv.isConnected || !c) return;
    var g = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, v = this.vista, m = this.mundo(), self = this;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#07040c';
    g.fillRect(0, 0, cv.clientWidth, cv.clientHeight);
    g.translate(v.x, v.y);
    g.scale(v.z, v.z);
    g.textAlign = 'center';
    HG.REGIOES.forEach(function (r, i) {
      var x = (i % self.COLS) * self.LARG, y = Math.floor(i / self.COLS) * self.ALT;
      g.fillStyle = i % 2 ? '#150d25' : '#1c0d1b';
      g.fillRect(x + 8, y + 8, self.LARG - 16, self.ALT - 16);
      g.fillStyle = '#bda6e8';
      g.font = 'bold ' + Math.min(90, Math.max(36, 13 / v.z)) + 'px sans-serif';
      g.fillText(r[0], x + 500, y + 90);
    });
    /* estradas */
    g.strokeStyle = '#4a3670';
    g.lineWidth = 3;
    g.beginPath();
    m.cidades.forEach(function (cid, i) {
      var ant = m.cidades[i - 1];
      if (ant && ant.regiao === cid.regiao) { g.moveTo(ant.x, ant.y); g.lineTo(cid.x, cid.y); }
    });
    g.stroke();
    m.territorios.forEach(function (t) {
      var dono = c.donos[t.id];
      g.fillStyle = !dono ? '#3b3450' : dono === c.gangId ? '#ffffff' : HG.State.gangue(dono).cor;
      g.fillRect(t.x - 16, t.y - 16, 32, 32);
    });
    m.cidades.forEach(function (cid) {
      var donos = {}, lider = null, max = 0;
      for (var t = 0; t < HG.CONFIG.territoriosPorCidade; t++) {
        var d = c.donos[cid.id + 't' + t];
        if (!d) continue;
        donos[d] = (donos[d] || 0) + 1;
        if (donos[d] > max) { max = donos[d]; lider = d; }
      }
      if (donos[c.gangId]) lider = c.gangId;
      if (lider) {
        var img = self.imagem(lider === c.gangId ? c.img : HG.State.gangue(lider).img);
        if (img.complete && img.naturalWidth) g.drawImage(img, cid.x - 24, cid.y - 24, 48, 48);
      }
      if (cid.id === c.local) {
        g.strokeStyle = '#ff2b55';
        g.lineWidth = 8;
        g.beginPath();
        g.arc(cid.x, cid.y, 78, 0, Math.PI * 2);
        g.stroke();
      }
      if (v.z > 0.28) {
        g.fillStyle = '#fff';
        g.font = '26px sans-serif';
        g.fillText(cid.nome, cid.x, cid.y + 100);
      }
    });
    if (this.linhas) this.desenharLinhas(g, c);
    if (v.z > 0.2) this.desenharNomes(g, c, v.z);
  },
  sedeDe: function (c, id) {
    if (id !== 'player') return this.cidade(this.sede(Number(id.slice(1))));
    var t = this.mundo().territorios.filter(function (t) { return c.donos[t.id] === 'player'; })[0];
    return this.cidade(t ? t.cidade : c.local);
  },
  desenharLinhas: function (g, c) {
    var self = this;
    Object.keys(c.ia.relacoes).forEach(function (k) {
      var par = k.split('|'), s = HG.IA.Relacoes.status(c, par[0], par[1]);
      if (s === 'NEUTRO') return;
      var a = self.sedeDe(c, par[0]), b = self.sedeDe(c, par[1]);
      g.strokeStyle = s === 'ALIADO' ? '#2fd17c' : '#e5173f';
      g.lineWidth = 3 / self.vista.z;
      g.setLineDash(s === 'ALIADO' ? [] : [20, 14]);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    });
    g.setLineDash([]);
  },
  /* nome da organização na sede; a etiqueta ALIADO é recalculada a cada desenho */
  desenharNomes: function (g, c, z) {
    var self = this, t = Math.max(24, 11 / z);
    var ids = HG.GANGUES.map(function (x, i) { return 'g' + i; });
    if (c.gangId === 'player') ids.push('player');
    /* círculo verde bem claro: aliados e organizações com espião seu */
    ids.forEach(function (id) {
      if (id === c.gangId) return;
      var aliado = HG.IA.Relacoes.status(c, c.gangId, id) === 'ALIADO';
      if (!aliado && !c.espioes[id]) return;
      var s = self.sedeDe(c, id);
      g.fillStyle = 'rgba(175,255,210,0.16)';
      g.strokeStyle = 'rgba(190,255,215,0.75)';
      g.lineWidth = 3 / z;
      g.beginPath(); g.arc(s.x, s.y, 85, 0, Math.PI * 2); g.fill(); g.stroke();
    });
    ids.forEach(function (id) {
      var sede = self.sedeDe(c, id), nome = z < 0.4 ? HG.State.gangue(id).sigla : HG.State.gangue(id).nome;
      var aliado = id !== c.gangId && HG.IA.Relacoes.status(c, c.gangId, id) === 'ALIADO';
      var y = sede.y - 90 - (aliado ? t : 0);
      g.font = 'bold ' + t + 'px sans-serif';
      g.lineWidth = t / 5;
      g.strokeStyle = '#000';
      g.strokeText(nome, sede.x, y);
      g.fillStyle = id === c.gangId ? '#ff6b86' : '#fff';
      g.fillText(nome, sede.x, y);
      if (aliado) {
        g.strokeText('ALIADO', sede.x, y + t);
        g.fillStyle = '#2fd17c';
        g.fillText('ALIADO', sede.x, y + t);
      }
    });
  },
  tocar: function (px, py) {
    var v = this.vista, x = (px - v.x) / v.z, y = (py - v.y) / v.z, melhor = null, dist = Math.max(110, 30 / v.z);
    this.mundo().cidades.forEach(function (c) {
      var d = Math.hypot(c.x - x, c.y - y);
      if (d < dist) { dist = d; melhor = c; }
    });
    if (melhor) this.abrirCidade(melhor.id);
  },
  viagem: function (de, para) {
    var d = Math.hypot(de.x - para.x, de.y - para.y);
    return { h: Math.max(1, Math.ceil(d / 400)), custo: Math.ceil(d * 0.08), energia: Math.min(50, 5 + Math.round(d / 200)) };
  },
  abrirCidade: function (id) {
    var c = HG.State.c, u = HG.UI, cid = this.cidade(id), reg = HG.REGIOES[cid.regiao], aqui = id === c.local, self = this;
    var terr = this.mundo().territorios.filter(function (t) { return t.cidade === id; }).map(function (t) {
      var d = c.donos[t.id], nome = d ? HG.U.esc(HG.State.gangue(d).nome) : 'Livre';
      if (d && d !== c.gangId) nome += ' ' + HG.IA.Relacoes.etiqueta(HG.IA.Relacoes.status(c, c.gangId, d));
      return '<div class="card linha"><div class="cresce"><b>' + t.nome + '</b>' + (t.sede ? ' <span class="tag">sede</span>' : '') +
        '<br><span class="sub">' + nome + ' · valor ' + t.valor + '</span></div>' +
        (aqui && d !== c.gangId ? u.botao('Disputar', 'disputar', t.id, 'red') : '') + '</div>';
    }).join('');
    var acao = '<p class="tag ok">Você está aqui</p>';
    if (!aqui) {
      var v = self.viagem(this.cidade(c.local), cid);
      acao = u.botao('Viajar · ' + v.h + 'h · ' + HG.U.money(v.custo) + ' · energia ' + v.energia, 'viajar', id, 'pri bloco');
    }
    u.modal(cid.nome, '<p class="sub">' + reg[0] + ' · ' + cid.pop + ' mil habitantes · economia ×' + reg[1] + '</p>' + acao + terr);
  }
};

HG.UI.acoes.linhas = function () { HG.Map.linhas = !HG.Map.linhas; HG.UI.ir('jogo'); };
HG.UI.acoes.zoom = function (f) { var cv = HG.Map.cv; HG.Map.zoom(Number(f), cv.clientWidth / 2, cv.clientHeight / 2); };
HG.UI.acoes.meuLocal = function () { var c = HG.Map.cidade(HG.State.c.local); HG.Map.centrar(c.x, c.y, 0.6); };
HG.UI.acoes.infoRegiao = function () {
  var M = HG.Map, v = M.vista, cv = M.cv, c = HG.State.c;
  var x = (cv.clientWidth / 2 - v.x) / v.z, y = (cv.clientHeight / 2 - v.y) / v.z;
  var col = HG.U.clamp(Math.floor(x / M.LARG), 0, M.COLS - 1), lin = Math.max(0, Math.floor(y / M.ALT));
  var r = Math.min(HG.REGIOES.length - 1, lin * M.COLS + col), reg = HG.REGIOES[r], cont = {}, livres = 0;
  M.mundo().territorios.forEach(function (t) {
    if (t.regiao !== r) return;
    var d = c.donos[t.id];
    if (d) cont[d] = (cont[d] || 0) + 1; else livres++;
  });
  var lista = Object.keys(cont).sort(function (a, b) { return cont[b] - cont[a]; }).map(function (d) {
    return '<p>' + HG.U.esc(HG.State.gangue(d).nome) + ': ' + cont[d] + '</p>';
  }).join('');
  HG.UI.modal(reg[0], '<p>' + reg[2] + '</p><p>Economia regional: ×' + reg[1] + '</p><h3>Territórios</h3>' + lista + '<p class="sub">Livres: ' + livres + '</p>');
};
HG.UI.acoes.viajar = function (id) {
  var c = HG.State.c, E = HG.Economy, v = HG.Map.viagem(HG.Map.cidade(c.local), HG.Map.cidade(id));
  if (!E.livre(v.energia)) return;
  if (c.jogador.dinheiro < v.custo) return HG.UI.toast('Dinheiro insuficiente para a viagem.');
  c.jogador.energia -= v.energia;
  c.jogador.dinheiro -= v.custo;
  c.local = id;
  HG.State.log('Viagem para ' + HG.Map.cidade(id).nome + '.');
  E.passar(v.h);
  E.fim('Você chegou a ' + HG.Map.cidade(id).nome + '.');
};
