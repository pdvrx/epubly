/* Epubly · OCR no aparelho · conferência da leitura.
   O reconhecedor (Tesseract) lê a página; aqui a leitura é conferida contra a própria imagem: acha as linhas de texto
   por conta própria, manda reler a que faltou ou embolou, confere acento e maiúscula pelo desenho da letra, separa a
   chamada de nota, mede itálico e negrito. Só contas sobre vetores: roda em Web Worker e em Node. */
(function (raiz) {
'use strict';
var P = (typeof module !== 'undefined' && module.exports) ? require('./preparo.js') : raiz.EpublyPreparo;
function mediana(v) { if (!v.length) return 0; v = v.slice().sort(function (a, b) { return a - b; }); return v[v.length >> 1]; }

// ── Linhas de texto, pela imagem ────────────────────────────────────────────
function acharLinhas(g, W, H) {
  var M = P.manchas(g, W, H, 128), hx = P.alturaLetra(M.cs), cs = M.cs;
  var ls = cs.filter(function (c) { return c.h >= hx * 0.6 && c.h <= hx * 5 && c.w <= hx * 14 && c.n >= hx * hx * 0.1; }).sort(function (a, b) { return a.x0 - b.x0; });
  var abertas = [], prontas = [];
  ls.forEach(function (c) {
    var m = null, md = 1e9, papel = null;
    for (var i = abertas.length - 1; i >= 0; i--) {
      var l = abertas[i], vao = c.x0 - l.x1;
      if (vao > Math.max(l.hx, hx) * 5) { prontas.push(l); abertas.splice(i, 1); continue; }
      if (vao < -l.hx * 1.5) continue;
      var d = Math.abs(c.y1 - l.b), k = null, tam = c.h / l.hx;
      if (d <= l.hx * 0.3 && tam < 2.6) k = 'base';
      else if (c.y1 > l.b && c.y1 - l.b < l.hx * 0.75 && c.y0 < l.b - l.hx * 0.6 && Math.abs(c.y0 - (l.b - l.hx)) < l.hx * 0.75) { k = 'desce'; d = Math.abs(c.y0 - (l.b - l.hx)); }
      if (k && d < md) { md = d; m = l; papel = k; }
    }
    if (!m) { if (c.h < hx * 0.75) return; m = { x0: c.x0, x1: c.x1, b: c.y1, hx: Math.min(c.h, hx * 1.0), bs: [], cs: [] }; if (c.h > hx * 2.3) m.hx = c.h / 1.45; abertas.push(m); papel = 'base'; }
    m.cs.push(c); if (c.x1 > m.x1) m.x1 = c.x1;
    if (papel === 'base') { m.bs.push({ x: (c.x0 + c.x1) / 2, y: c.y1 }); m.b = mediana(m.bs.slice(-5).map(function (p) { return p.y; })); }
  });
  prontas = prontas.concat(abertas).filter(function (l) { return l.cs.length >= 2 && l.x1 - l.x0 > hx * 1.2 || l.cs.length === 1 && l.cs[0].h > hx * 0.9; });
  prontas.forEach(function (l) {
    // altura do "x" da linha: moda das alturas das letras baixas
    var hs = l.cs.map(function (c) { return c.h; }).sort(function (a, b) { return a - b; });
    l.hxl = hs[Math.floor(hs.length * 0.3)] || hx;
    l.y0 = Math.min.apply(null, l.cs.map(function (c) { return c.y0; })); l.y1 = Math.max.apply(null, l.cs.map(function (c) { return c.y1; }));
    l.base = function (x) { // base local: mediana dos 7 vizinhos
      var b = l.bs; if (b.length < 8) return mediana(b.map(function (p) { return p.y; }));
      var i = 0; while (i < b.length - 1 && b[i].x < x) i++;
      return mediana(b.slice(Math.max(0, i - 4), i + 4).map(function (p) { return p.y; }));
    };
  });
  return { linhas: prontas, hx: hx, M: M };
}

function todasPalavras(blocos) {
  var out = [];
  (blocos || []).forEach(function (b, bi) { (b.paragraphs || []).forEach(function (p) { (p.lines || []).forEach(function (l) {
    var L = { bbox: l.bbox, alt: l.rowAttributes ? l.rowAttributes.rowHeight : l.bbox.y1 - l.bbox.y0, base: l.baseline, bloco: bi, palavras: [] };
    (l.words || []).forEach(function (w) { L.palavras.push({ t: w.text, c: w.confidence, b: w.bbox, s: (w.symbols || []).map(function (s) { return { t: s.text, b: s.bbox, c: s.confidence }; }) }); });
    out.push(L);
  }); }); });
  return out;
}

// Quais linhas da imagem o reconhecedor não leu, leu mal ou embolou com a vizinha.
// parte das palavras de uma linha que existe no dicionário (null: sem dicionário ou linha curta demais para dizer)
function conhecidas(ps, conhece) {
  if (!conhece) return null; var n = 0, ok = 0;
  ps.forEach(function (w) { (w.t.match(/[A-Za-zÀ-ÿ\/]{3,}/g) || []).forEach(function (p) { n += p.length; if (conhece(p)) ok += p.length; }); });
  return n < 12 ? null : ok / n;
}
function linhasParaReler(A, lidas, conhece) {
  var hx = A.hx, reler = [];
  // linha do reconhecedor alta demais = duas linhas de texto lidas como uma
  lidas.forEach(function (L) {
    var dentro = A.linhas.filter(function (l) { var xm = Math.max(l.x0, L.bbox.x0), xM = Math.min(l.x1, L.bbox.x1); if (xM - xm < 0.4 * Math.min(l.x1 - l.x0, L.bbox.x1 - L.bbox.x0)) return false;
      var y = l.base((xm + xM) / 2) - l.hxl * 0.5; return y > L.bbox.y0 && y < L.bbox.y1 && l.cs.length >= 8; });
    // duas linhas uma sobre a outra (não dois pedaços da mesma linha)
    L.embolada = dentro.length > 1 && dentro.some(function (a) { return dentro.some(function (b) { return Math.abs(a.b - b.b) > hx * 1.1 && Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > hx * 8; }); }) && L.bbox.y1 - L.bbox.y0 > hx * 3.2;
  });
  A.linhas.forEach(function (l) {
    if (l.cs.length < 3) return;
    var n = 0, ok = 0, conf = [], ps = [];
    l.cs.forEach(function (c) {
      var x = (c.x0 + c.x1) / 2, y = l.base(x) - l.hxl * 0.5; n++;
      for (var i = 0; i < lidas.length; i++) { var L = lidas[i]; if (L.embolada || y < L.bbox.y0 - 2 || y > L.bbox.y1 + 2) continue;
        for (var j = 0; j < L.palavras.length; j++) { var b = L.palavras[j].b; if (x >= b.x0 - 2 && x <= b.x1 + 2 && y >= b.y0 - hx * 0.2 && y <= b.y1 + hx * 0.2) { ok++; conf.push(L.palavras[j].c); if (ps.indexOf(L.palavras[j]) < 0) ps.push(L.palavras[j]); return; } } }
    });
    l.cob = ok / n; l.conf = conf.length ? conf.reduce(function (a, b) { return a + b; }, 0) / conf.length : 0;
    l.conh = conhecidas(ps, conhece);
    if (l.cob < 0.8 || l.conf < 78 || l.conh != null && l.conh < 0.6 && l.conf < 92) reler.push(l);
  });
  return reler;
}

// Monta uma página nova só com as linhas a reler, cada uma na horizontal, sem os vizinhos, com bastante espaço entre elas.
// Cada linha entra duas vezes: como está e com os traços engrossados, que religa letra falhada.
function paginaDeReleitura(g, W, H, A, linhas) {
  var hx = A.hx, faixa = Math.round(hx * 5), marg = 40, w = 0, alt = marg, pos = [];
  linhas.forEach(function (l) {
    // letra falhada (toner no fim) deixa a linha curta e fora de lugar: a largura vem também das vizinhas
    l._h = Math.max(l.hxl, hx * 0.95); l._x0 = l.x0; l._x1 = l.x1;
    A.linhas.forEach(function (v) { if (v !== l && v.cs.length > 12 && Math.abs(v.b - l.b) < hx * 4 && Math.min(v.x1, l.x1) - Math.max(v.x0, l.x0) > (l.x1 - l.x0) * 0.6) { if (l.cs.length > 12) { l._x0 = Math.min(l._x0, v.x0); l._x1 = Math.max(l._x1, v.x1); } } });
    // ANTES: linha partida em dois pedaços (nota no meio): reler o segundo apagava o primeiro. AGORA: o alargamento para no pedaço vizinho
    A.linhas.forEach(function (v) { if (v === l || v.cs.length < 3 || Math.abs(v.b - l.b) > hx * 0.7) return; if (v.x1 <= l.x0 + hx * 0.5) l._x0 = Math.max(l._x0, Math.min(l.x0, v.x1 + hx * 0.6)); if (v.x0 >= l.x1 - hx * 0.5) l._x1 = Math.min(l._x1, Math.max(l.x1, v.x0 - hx * 0.6)); });
    l._f = Math.round(Math.max(faixa, l._h * 5.4)); w = Math.max(w, l._x1 - l._x0); pos.push(alt); alt += l._f; });
  w = Math.ceil(w + marg * 2 + hx * 2); var meia = alt; alt = alt * 2 + marg;
  var o = new Uint8Array(w * alt).fill(255), M = A.M, dono = new Int32Array(M.cs.length + 1).fill(-1);
  A.linhas.forEach(function (l, i) { l.cs.forEach(function (c) { dono[M.cs.indexOf(c) + 1] = i; }); });
  linhas.forEach(function (l, k) {
    var eu = A.linhas.indexOf(l), x0 = Math.max(0, Math.round(l._x0 - hx * 0.8)), x1 = Math.min(W, Math.round(l._x1 + hx * 0.8)), bs = pos[k] + Math.round(l._f * 0.55);
    for (var x = x0; x < x1; x++) {
      var b = Math.round(l.base(x)), y0 = Math.max(0, Math.round(b - l._h * 2.2)), y1 = Math.min(H - 1, Math.round(b + l._h * 1.2));
      for (var y = y0; y <= y1; y++) {
        var v = g[y * W + x]; if (v > 250) continue;
        var rx = Math.min(M.w - 2, Math.max(1, x >> 1)), ry = Math.min(M.h - 2, Math.max(1, y >> 1)), rk = ry * M.w + rx, id = M.rot[rk];
        // contorno claro da letra: pertence à mancha encostada
        if (!id) id = M.rot[rk - 1] || M.rot[rk + 1] || M.rot[rk - M.w] || M.rot[rk + M.w] || M.rot[rk - M.w - 1] || M.rot[rk - M.w + 1] || M.rot[rk + M.w - 1] || M.rot[rk + M.w + 1];
        var d = dono[id];
        if (id && d >= 0 && d !== eu && (A.linhas[d].cs.length >= 8 || Math.abs(A.linhas[d].b - l.b) > hx * 1.2)) continue;
        o[(bs + y - b) * w + marg + x - x0] = v;
      }
    }
    l._pos = { x0: x0, topo: pos[k], fim: pos[k] + l._f, base: bs };
  });
  for (var y = 1; y < meia - 1; y++) for (var x = 1; x < w - 1; x++) { var i = y * w + x; o[i + meia * w] = Math.min(o[i], o[i - w], o[i + w], (o[i - 1] + 128) >> 1, (o[i + 1] + 128) >> 1); }
  return { g: o, w: w, h: alt, marg: marg, meia: meia };
}

// Encaixa a releitura no lugar da leitura ruim (se for melhor que ela).
function letras_(t) { return (t.match(/[A-Za-zÀ-ÿ]/g) || []).length; }
function sinais_(t) { return (t.match(/[A-Za-zÀ-ÿ0-9]/g) || []).length; }
function juntarReleitura(A, lidas, reler, R, relidas, conhece) {
  var trocadas = 0;
  var antes = []; lidas.forEach(function (L) { L.palavras.forEach(function (w) { antes.push(w); }); });
  function pegar(p, dy) { var v = []; relidas.forEach(function (L) { L.palavras.forEach(function (w) { var ym = (w.b.y0 + w.b.y1) / 2 - dy; if (ym > p.topo && ym < p.fim) v.push(dy ? { t: w.t, c: w.c, b: desce(w.b, dy), s: w.s.map(function (s) { return { t: s.t, b: desce(s.b, dy), c: s.c }; }) } : w); }); }); return v.sort(function (a, b) { return a.b.x0 - b.b.x0; }); }
  function desce(b, dy) { return { x0: b.x0, x1: b.x1, y0: b.y0 - dy, y1: b.y1 - dy }; }
  function nota(ps) { var n = 0, s = 0; ps.forEach(function (w) { s += w.c * w.t.length; n += w.t.length; }); return n ? s / n : 0; }
  // vale mais acertar palavras do dicionário que a confiança do reconhecedor
  function valor(ps) { var k = conhecidas(ps, conhece); return k == null ? nota(ps) : nota(ps) * 0.5 + k * 50; }
  reler.forEach(function (l) {
    var p = l._pos, hx = A.hx, novas = pegar(p, 0), outra = R.meia ? pegar(p, R.meia) : []; if (outra.length && valor(outra) > valor(novas) + 1) novas = outra;
    if (!novas.length) return;
    var cn = novas.reduce(function (s, w) { return s + w.c * w.t.length; }, 0) / novas.reduce(function (s, w) { return s + w.t.length; }, 0);
    if (l.cob >= 0.8 && valor(novas) < (l.conh == null ? l.conf : l.conf * 0.5 + l.conh * 50) + 2) return;
    if (cn < 45) return;
    var conv = function (b) { var xm = (b.x0 + b.x1) / 2 - R.marg + p.x0, dy = l.base(xm) - p.base; return { x0: b.x0 - R.marg + p.x0, x1: b.x1 - R.marg + p.x0, y0: b.y0 + dy, y1: b.y1 + dy }; };
    novas = novas.map(function (w) { return { t: w.t, c: w.c, b: conv(w.b), s: w.s.map(function (s) { return { t: s.t, b: conv(s.b), c: s.c }; }), relida: true }; });
    // tira da leitura antiga o que ocupa esta linha
    var resto = [], donas = [];
    lidas.forEach(function (L) { var tinha = L.palavras.length; L.palavras = L.palavras.filter(function (w) {
      var xm = (w.b.x0 + w.b.x1) / 2, ym = (w.b.y0 + w.b.y1) / 2; if (xm < l._x0 - hx * 0.5 || xm > l._x1 + hx * 0.5) return true;
      if (L.embolada) return false;
      if (Math.abs(ym - (l.base(xm) - l.hxl * 0.6)) > l.hxl * 0.9) return true;
      // ANTES: saía mesmo a palavra em cujo lugar a releitura não pôs nada ("De acordo com esta determi-" perdia o "determi-"). AGORA: palavra lida com firmeza só sai se outra entra no lugar
      // (vale também a palavra do dicionário lida sem firmeza: "Enfim, o conhecimento" virava ", |"; e risco ou vírgula não conta como outra palavra; número também: "art. 232/CF." virava "art. 2")
      if (sinais_(w.t) >= (w.c >= 85 ? 2 : 3) && (w.c >= 60 || w.c > 15 && letras_(w.t) >= 4 && conhece && conhece(w.t.toLowerCase().replace(/^[^a-zà-ÿ]+|[^a-zà-ÿ]+$/g, '')))) {
        var em = novas.filter(function (v) { return Math.min(v.b.x1, w.b.x1) - Math.max(v.b.x0, w.b.x0) > Math.min(w.b.x1 - w.b.x0, v.b.x1 - v.b.x0) * 0.2; });
        if (em.reduce(function (s, v) { return s + sinais_(v.t); }, 0) < sinais_(w.t) * 0.5) { resto.push(w); novas = novas.filter(function (v) { return em.indexOf(v) < 0 || sinais_(v.t) > 0 && (v.b.x0 + v.b.x1) / 2 < w.b.x0 || (v.b.x0 + v.b.x1) / 2 > w.b.x1; }); } }
      return false;
    }); if (L.palavras.length && L.palavras.length < tinha && !L.embolada) donas.push(L); });
    if (resto.length) novas = novas.concat(resto).sort(function (a, b) { return a.b.x0 - b.b.x0; });
    if (!novas.length) return;
    var bb = { x0: novas[0].b.x0, x1: novas[novas.length - 1].b.x1, y0: Math.min.apply(null, novas.map(function (w) { return w.b.y0; })), y1: Math.max.apply(null, novas.map(function (w) { return w.b.y1; })) };
    trocadas++; l._trocou = true;
    // ANTES: o pedaço relido virava sempre uma linha à parte, e o fim da linha ("De acordo com esta" + "determi-") se perdia na montagem. AGORA: se saiu de uma linha só, que continua, volta para ela
    var D = donas.length === 1 && novas.length < donas[0].palavras.length + 3 && donas[0], xd = (bb.x0 + bb.x1) / 2;
    if (D && D.base && Math.abs(D.base.y0 + (D.base.y1 - D.base.y0) * (xd - D.base.x0) / Math.max(1, D.base.x1 - D.base.x0) - l.base(xd)) < l.hxl * 0.45) {
      var dentro_ = function (v, w) { return Math.min(v.b.x1, w.b.x1) - Math.max(v.b.x0, w.b.x0) > (v.b.x1 - v.b.x0) * 0.7; };
      novas = novas.filter(function (v) { return !D.palavras.some(function (w) { return w.c >= 60 && dentro_(v, w) && letras_(w.t) > letras_(v.t); }); });   // "ção." relido dentro de "peração.", que continua na linha
      D.palavras = D.palavras.filter(function (w) { return !novas.some(function (v) { return Math.min(v.b.x1, w.b.x1) - Math.max(v.b.x0, w.b.x0) > (w.b.x1 - w.b.x0) * 0.7 && letras_(v.t) >= letras_(w.t); }); });   // a releitura já trouxe a palavra inteira ("peração." sobre "ção.")
      D.palavras = D.palavras.concat(novas).sort(function (a, b) { return a.b.x0 - b.b.x0; });
      // duas metades da mesma palavra, uma de cada leitura ("pera" + "ção."): encostadas, são uma só
      for (var j = D.palavras.length - 1; j > 0; j--) { var e = D.palavras[j - 1], d = D.palavras[j], vao = d.b.x0 - e.b.x1; if (!e.relida === !d.relida || vao > l.hxl * 0.14 || vao < -l.hxl * 0.4 || !/[A-Za-zÀ-ÿ]$/.test(e.t) || !/^[a-zà-ÿ]/.test(d.t)) continue;
        D.palavras.splice(j - 1, 2, { t: e.t + d.t, c: Math.min(e.c, d.c), b: { x0: e.b.x0, x1: d.b.x1, y0: Math.min(e.b.y0, d.b.y0), y1: Math.max(e.b.y1, d.b.y1) }, s: e.s.concat(d.s), relida: true }); }
      D.bbox = { x0: Math.min(D.bbox.x0, bb.x0), x1: Math.max(D.bbox.x1, bb.x1), y0: D.bbox.y0, y1: D.bbox.y1 }; return; }
    lidas.push({ bbox: bb, alt: bb.y1 - bb.y0, base: { x0: l.x0, y0: l.base(l.x0), x1: l.x1, y1: l.base(l.x1) }, bloco: -1, palavras: novas });
  });
  // resto de linha que o reconhecedor "viu" em cima de outra já relida
  // ANTES: valia para toda linha posta a reler, e a linha curta que a releitura não melhorou ("mética.") apagava a si mesma. AGORA: só se a outra foi mesmo trocada
  for (var z = lidas.length - 1; z >= 0; z--) { var Z = lidas[z], k = conhecidas(Z.palavras, conhece); if (Z.palavras.some(function (w) { return w.relida; })) continue;
    if ((k == null ? nota(Z.palavras) < 55 : k < 0.5 && nota(Z.palavras) < 75) && reler.some(function (l) { if (!l._trocou) return false; var m = (Z.bbox.x0 + Z.bbox.x1) / 2; return m > l._x0 && m < l._x1 && Math.abs((Z.bbox.y0 + Z.bbox.y1) / 2 - (l.base(m) - l.hxl * 0.5)) < A.hx * 2.2; })) Z.palavras = []; }
  for (var i = lidas.length - 1; i >= 0; i--) if (!lidas[i].palavras.length) lidas.splice(i, 1);
  // rede de segurança: linha da imagem que tinha leitura e ficou sem nenhuma recebe de volta o que foi lido primeiro
  semLeitura(A, lidas).forEach(function (r) {
    var v = antes.filter(function (w) { var x = (w.b.x0 + w.b.x1) / 2, y = (w.b.y0 + w.b.y1) / 2; return x > r[0] - A.hx && x < r[2] + A.hx && y > r[1] - A.hx * 0.3 && y < r[3] + A.hx * 0.3; }).sort(function (a, b) { return a.b.x0 - b.b.x0; }); if (!v.length || nota(v) < 40) return;
    // a releitura ficou com um pedaço da palavra ("ção.") e a primeira tinha a palavra inteira ("peração."): completa no lugar, sem dobrar
    function so(t) { return t.toLowerCase().replace(/[^a-zà-ÿ]/g, ''); }
    v = v.filter(function (w) { var ym = (w.b.y0 + w.b.y1) / 2; return !lidas.some(function (L) { return L.palavras.some(function (p) {
      if (!(Math.min(p.b.x1, w.b.x1) - Math.max(p.b.x0, w.b.x0) > (p.b.x1 - p.b.x0) * 0.7) || Math.abs((p.b.y0 + p.b.y1) / 2 - ym) > A.hx * 0.7 || letras_(p.t) < 2 || so(w.t).length <= so(p.t).length || so(w.t).indexOf(so(p.t)) < 0) return false;
      p.t = w.t; p.b = w.b; p.s = w.s; p.c = Math.min(p.c, Math.max(w.c, 60)); L.bbox = { x0: Math.min(L.bbox.x0, w.b.x0), x1: Math.max(L.bbox.x1, w.b.x1), y0: L.bbox.y0, y1: L.bbox.y1 }; return true; }); }); }); if (!v.length) return;
    var bb = { x0: v[0].b.x0, x1: v[v.length - 1].b.x1, y0: Math.min.apply(null, v.map(function (w) { return w.b.y0; })), y1: Math.max.apply(null, v.map(function (w) { return w.b.y1; })) };
    lidas.push({ bbox: bb, alt: bb.y1 - bb.y0, base: { x0: r[0], y0: r[3], x1: r[2], y1: r[3] }, bloco: -1, palavras: v });
  });
  return trocadas;
}

// ── Conferência letra a letra ───────────────────────────────────────────────
var SEM = { 'à': 'a', 'á': 'a', 'é': 'e', 'è': 'e', 'ó': 'o', 'ò': 'o', 'À': 'A', 'Á': 'A', 'É': 'E', 'Ó': 'O' };
// A altura da caixa da letra diz se há acento: medido em 55 mil letras, sem acento a caixa fica até 1,1 altura de "x"; com acento, de 1,25 para cima
function alturaDoTopo(L, b, x) { return (L.baseEm((b.x0 + b.x1) / 2) - b.y0) / x; }
function conferir(A, g, W, H, lidas, comum) { A.g = g; A.W = W;
  var hx = A.hx, cs = A.M.cs, cel = Math.max(24, hx * 3), gw = Math.ceil(W / cel), gr = {};
  cs.forEach(function (c) { for (var y = c.y0 / cel | 0; y <= (c.y1 / cel | 0); y++) for (var x = c.x0 / cel | 0; x <= (c.x1 / cel | 0); x++) (gr[y * gw + x] = gr[y * gw + x] || []).push(c); });
  function em(b) { var r = []; for (var y = Math.max(0, b.y0 / cel | 0); y <= (b.y1 / cel | 0); y++) for (var x = Math.max(0, b.x0 / cel | 0); x <= (b.x1 / cel | 0); x++) (gr[y * gw + x] || []).forEach(function (c) {
    if (r.indexOf(c) < 0 && (c.x0 + c.x1) / 2 >= b.x0 - 1 && (c.x0 + c.x1) / 2 <= b.x1 + 1 && c.y1 > b.y0 && c.y0 < b.y1) r.push(c); }); return r; }
  // "À" e "Às" maiúsculos: sem tinta em cima do A, é "A" e "As"
  function semCrase(w, base, x) {
    var ini = w.b.x0 + (/^[“"(‘']/.test(w.t) ? x * 0.8 : 0), A1 = cs.filter(function (c) { return c.x1 > ini - x * 0.6 && c.x0 < ini + x * 0.9 && c.h > x * 1.2 && c.h < x * 2.6 && c.w > x * 0.8 && c.w < x * 2.4 && Math.abs(c.y1 - base) < x * 0.4; }).sort(function (a, b) { return a.x0 - b.x0; })[0];
    if (!A1 || A1.h > x * 1.75) return;
    if (cs.some(function (c) { return c !== A1 && c.y1 <= A1.y0 + x * 0.2 && c.y1 > A1.y0 - x * 0.6 && c.x1 > A1.x0 && c.x0 < A1.x1 && c.n >= x * x * 0.018 && c.h < x * 0.8; })) return;
    w.orig = w.t; w.t = w.t.replace(/[ÀÁ]/, 'A'); w.s.forEach(function (q) { if (/^[ÀÁ]$/.test(q.t)) q.t = 'A'; });
  }
  var maiusculas = [];
  lidas.forEach(function (L) {
    // base e altura do "x" medidas nas letras desta linha
    var bases = [], xs = [];
    L.palavras.forEach(function (w) { w.s.forEach(function (s) { if (/^[acemnorsuvxzrw]$/.test(s.t)) { var h = s.b.y1 - s.b.y0; if (h > hx * 0.4 && h < hx * 4) xs.push(h); } }); });
    L.hx = xs.length >= 3 ? mediana(xs) : 0;
    // ANTES: em linha relida a caixa das letras vinha inflada (39 em vez de 23), a linha parecia título e saía do lugar. AGORA: a tinta confere a medida
    if (L.hx > hx * 1.25) { var hk = [];   // só quando a linha diz ser maior que o texto: em letra falhada a tinta engana para menos
      L.palavras.forEach(function (w) { em({ x0: w.b.x0, x1: w.b.x1, y0: w.b.y0 - 2, y1: w.b.y1 + 2 }).forEach(function (c) { if (c.h > hx * 0.6 && c.h < hx * 4) hk.push(c.h); }); }); hk.sort(function (a, b) { return a - b; });
      var qk = hk[Math.floor(hk.length * 0.3)]; if (hk.length >= 8 && L.hx > qk * 1.3) L.hx = qk; }
    L.palavras.forEach(function (w) {
      var ks = em({ x0: w.b.x0, x1: w.b.x1, y0: w.b.y0 - hx * 0.4, y1: w.b.y1 + 2 });
      w.k = ks;
      ks.forEach(function (c) { if (c.h > (L.hx || hx) * 0.8) bases.push({ x: (c.x0 + c.x1) / 2, y: c.y1 }); });
    });
    bases.sort(function (a, b) { return a.x - b.x; });
    L.baseEm = function (x) { if (!bases.length) return L.bbox.y1; if (bases.length < 8) return mediana(bases.map(function (p) { return p.y; }).sort(function (a, b) { return a - b; }).slice(0, Math.ceil(bases.length * 0.8)));
      var i = 0; while (i < bases.length - 1 && bases[i].x < x) i++; return mediana(bases.slice(Math.max(0, i - 6), i + 6).map(function (p) { return p.y; })); };
    // a medida só vale se as palavras de letra baixa da linha ("em", "mais" sem o i, "nosso") derem mesmo 1 altura de "x": em linha relida a caixa vem inflada
    var bx = []; if (xs.length >= 3) L.palavras.forEach(function (w) { if (/^[acemnorsuvxz]{2,}$/.test(w.t)) bx.push(alturaDoTopo(L, w.b, L.hx)); });
    L.firme = xs.length >= 3 && (bx.length ? mediana(bx) > 0.88 && mediana(bx) <= 1.13 : !L.palavras.some(function (w) { return w.relida; }));
    if (!L.hx) { var hs = []; L.palavras.forEach(function (w) { w.k.forEach(function (c) { if (c.h > hx * 0.6) hs.push(c.h); }); }); L.caixaAlta = true; L.hx = hs.length ? mediana(hs) / 1.42 : hx; }
    L.palavras.forEach(function (w) {
      var base = L.baseEm((w.b.x0 + w.b.x1) / 2), x = L.hx;
      // acento de "a", "e", "o" sozinhos: existe tinta acima da altura da letra?
      var alto = w.t.length === 1 && /[aàáeéèoóò]/.test(w.t) && L.firme && !L.caixaAlta ? alturaDoTopo(L, w.b, x) : 0;
      if (alto > 0.7 && alto <= 1.13 && SEM[w.t]) { w.orig = w.t; w.t = SEM[w.t]; if (w.s[0]) w.s[0].t = w.t; }
      if (w.t.length === 1 && /[aàáeéèoóòAÀÁEÉOÓ]/.test(w.t)) {
        var corpo = w.k.filter(function (c) { return c.h > x * 0.75 && Math.abs(c.y1 - base) < x * 0.35; }).sort(function (a, b) { return b.h - a.h; })[0];
        if (corpo) {
          var acima = cs.filter(function (c) { return c !== corpo && c.y1 <= corpo.y0 + x * 0.2 && c.y1 > corpo.y0 - x * 0.75 && c.x1 > corpo.x0 - x * 0.1 && c.x0 < corpo.x1 + x * 0.1 && c.n >= (w.t === 'É' ? 4 : x * x * 0.018) && c.h < x * 0.8; });   // o acento do "É" sai fraco em digitalização clara: basta um resto dele
          var maius = /[AÀÁEÉOÓ]/.test(w.t), colado = corpo.h > x * (maius ? 1.75 : 1.3) && !(/[oóòOÓ]/.test(w.t));
          var tem = acima.length > 0 || colado, lim = SEM[w.t] || w.t;
          var n = w.t;
          // ANTES: em cópia clara o acento saía fraco e "à" virava "a"; um cisco em cima fazia o contrário. AGORA: a altura da caixa decide, e a tinta só quando ela não diz
          if (alto >= 1.22 && alto < 1.75) { if (!w.relida && acima.some(function (c) { return c.n >= x * x * 0.05; })) { if (w.t === 'a') n = 'à'; else if (w.t === 'e') n = 'é'; } }
          else if (alto > 0.7 && alto <= 1.13) n = lim;
          else if (!tem && SEM[w.t]) n = lim; else if (tem && w.c < 85 && acima.some(function (c) { return c.n >= x * x * 0.05; })) { if (w.t === 'a') n = 'à'; else if (w.t === 'e') n = 'é'; }
          if (/[oO]/.test(n)) n = corpo.h > x * 1.25 ? 'O' : corpo.h < x * 1.15 ? 'o' : n;
          if (n !== w.t) { w.orig = w.t; w.t = n; if (w.s[0]) w.s[0].t = n; }
        }
      } else if (!L.caixaAlta && /^[“"(‘']?[ÀÁ]s$/.test(w.t)) semCrase(w, base, x);
      // ANTES: a caixa do leitor às vezes sai estreita, a letra não era achada e "A tendência" ficava "À tendência"
      if (!L.caixaAlta && /^[“"(‘']?[ÀÁ]$/.test(w.t)) semCrase(w, base, x);
      // ANTES: cisco em cima de uma letra dava acento a mais: "às", "dá", "átores". AGORA: letra da altura do "x" não tem acento, se a palavra existe sem ele
      if (!L.caixaAlta && L.firme && w.t.length > 1 && w.s.length === w.t.length && /[áàâãéêóôõ]/.test(w.t)) {
        var lts = w.t.split(''), tirou = false; w.s.forEach(function (q, i) { if (!/[áàâãéêóôõ]/.test(q.t) || q.t !== lts[i]) return; var h = alturaDoTopo(L, q.b, x); if (h > 0.7 && h <= 1.13) { lts[i] = q.t.normalize('NFD')[0]; tirou = true; } });
        var nova = lts.join(''), mi = nova.replace(/[^A-Za-zÀ-ÿ]/g, ''); if (tirou && (/^[ao]s$/.test(mi) || comum && comum(mi.toLowerCase()))) { w.orig = w.t; w.t = nova; w.s.forEach(function (q, i) { q.t = lts[i]; }); }
      }
      // "NUNES, F.;" sai "NUNES, E;": o ponto encosta no pé do F. O que separa as duas é a barra de baixo: no E ela nasce colada na haste
      if (/^(?:[EF]|FE|EF)[.;,]*$/.test(w.t)) {
        var le = w.k.filter(function (c) { return c.h > x * 1.05 && c.h < x * 2.2 && c.w > x * 0.2 && Math.abs(c.y1 - base) < x * 0.4; }).sort(function (a, b) { return a.x0 - b.x0; })[0];
        if (le) { var pe = 0, tt = 0, esc = 255, cla = 0, xx, yy; for (yy = le.y0; yy <= le.y1; yy++) for (xx = le.x0; xx <= le.x0 + le.h * 0.6; xx++) { var gv = g[yy * W + xx]; if (gv < esc) esc = gv; if (gv > cla) cla = gv; }
          for (xx = Math.round(le.x0 + le.h * 0.34); xx <= Math.round(le.x0 + le.h * 0.5); xx++) { var mi = 255; for (yy = Math.round(le.y1 - le.h * 0.16); yy <= Math.min(H - 1, le.y1 + 1); yy++) mi = Math.min(mi, g[yy * W + xx]); tt++; pe += (cla - mi) / (cla - esc || 1); }
          w.pe = +(pe / tt).toFixed(2); w.ef = w.pe < 0.17 ? 'F' : 'E'; } }
      if (L.firme && !L.caixaAlta) w.s.forEach(function (q) { if (/^[BDEFHIKLMNPRTUVXZ]$/.test(q.t)) { var h = alturaDoTopo(L, q.b, x); if (h > 1.1 && h < 1.8) maiusculas.push(h); } });
      if (/^[OoSsCcVvUuXxZzWw]/.test(w.t) && w.t.length > 1 && !L.caixaAlta && !w.relida && w.s[0] && w.k.length) {
        // maiúscula ou minúscula no começo da palavra, quando só o tamanho muda
        var pr = w.k.filter(function (c) { return Math.abs(c.y1 - base) < x * 0.35 && c.x0 <= w.s[0].b.x0 + x * 0.5 && c.h > x * 0.7 && c.w < x * 2; }).sort(function (a, b) { return a.x0 - b.x0; })[0];
        // letra partida pelo toner não serve de medida
        if (pr && w.k.some(function (c) { return c !== pr && c.x0 < pr.x1 && c.x1 > pr.x0 && c.y1 <= pr.y0 + 3 && c.n > 6; })) pr = null;
        // ANTES: "classes" virava "Classes": o "c" encostado no "l" era medido junto. AGORA: mancha que invade a 2ª letra não serve de medida
        if (pr && pr.h > x * 1.13 && w.s[1] && pr.x1 > w.s[1].b.x0 + x * 0.25) pr = null;
        if (pr) { var c0 = w.t[0], mai = c0 === c0.toUpperCase(), r = pr.h / x, resto = w.t.slice(1);
          var q = r > 1.3 ? c0.toUpperCase() : r < 1.13 ? c0.toLowerCase() : c0;
          // ANTES: "Oaks" e "S." lidos certos viravam "oaks" e "s." quando a letra saía partida. AGORA: a altura da caixa precisa concordar
          var hq = L.firme ? alturaDoTopo(L, w.s[0].b, x) : 0; if (hq && (q !== c0) && (mai ? hq > 1.18 : hq < 1.18)) q = c0;
          if (q !== c0 && (resto === resto.toLowerCase())) { w.orig = w.t; w.t = q + resto; w.s[0].t = q; } }
      }
      if (/^[A-ZÀ-Þ][OS]$/.test(w.t) && !L.caixaAlta) { // "AO" por "Ao", "OS" por "os"
        var lt = w.k.filter(function (c) { return Math.abs(c.y1 - base) < x * 0.35 && c.h > x * 0.7; }).sort(function (a, b) { return a.x0 - b.x0; }), pri = lt[0], ult = lt[lt.length - 1];
        if (ult && ult !== pri && ult.h < x * 1.15) { w.orig = w.t; w.t = (w.t[0] === 'O' && pri.h < x * 1.15 ? 'o' : w.t[0]) + w.t[1].toLowerCase(); }
      }
      medirEstilo(w, g, W, H, base, x);
    });
  });
  // ANTES: "É" perdia o acento ("E preciso…"). AGORA: compara com a altura das outras maiúsculas da folha
  var ma = maiusculas.length >= 8 ? mediana(maiusculas) : 0;
  if (ma) lidas.forEach(function (L) { if (!L.caixaAlta && L.firme) L.palavras.forEach(function (w) { var m = /^(["“(‘'«]?)([EÉÀÁ])$/.exec(w.t), q = m && w.s[w.s.length - 1]; if (!q) return; var h = alturaDoTopo(L, m[1] ? q.b : w.b, L.hx) / ma, n = /[EÉ]/.test(m[2]) ? h >= 1.17 && h < 1.6 ? 'É' : h > 0.85 && h <= 1.07 ? 'E' : m[2] : h > 0.85 && h <= 1.07 ? 'A' : m[2]; if (n !== m[2]) { w.orig = w.t; w.t = m[1] + n; q.t = n; } }); });
}

// Itálico: a inclinação em que as hastes da palavra ficam em pé. Negrito: espessura do traço.
function medirEstilo(w, g, W, H, base, x) {
  var x0 = Math.max(1, w.b.x0 | 0), x1 = Math.min(W - 1, Math.ceil(w.b.x1)), y0 = Math.max(1, Math.round(base - x * 1.6)), y1 = Math.min(H - 1, Math.round(base));
  var larg = x1 - x0; w.incl = 0; w.traco = 0;
  if (larg < x * 0.8 || !/[A-Za-zÀ-ÿ]{2}/.test(w.t)) return;
  // ANTES: "Women", "Vieira", "Work" em itálico mediam em pé, porque A, V, W, M, x, y têm pernas para os dois lados. AGORA: havendo outras letras, essas não votam
  var fora = new Uint8Array(larg + 1), retas = 0; if (w.s && w.s.length === w.t.length) w.s.forEach(function (q) { if (!/[A-Za-zÀ-ÿ]/.test(q.t)) return; if (!/[AÀÁÂÃVWMXYvwxyz]/.test(q.t)) { retas++; return; } for (var k = Math.max(0, Math.floor(q.b.x0 - x0)); k < Math.min(larg, q.b.x1 - x0); k++) fora[k] = 1; });
  if (retas < 2) fora.fill(0);
  var pts = [], area = 0, per = 0;
  for (var y = y0; y < y1; y++) for (var i = x0; i < x1; i++) { if (g[y * W + i] >= 128) continue; area++; if (!fora[i - x0]) pts.push(i - x0, y1 - y);
    if (g[y * W + i - 1] >= 128) per++; if (g[y * W + i + 1] >= 128) per++; if (g[(y - 1) * W + i] >= 128) per++; if (g[(y + 1) * W + i] >= 128) per++; }
  if (area < 30) return;
  w.traco = 2.5 * area / per / x;   // em alturas de "x"
  var n = larg + Math.ceil(x), hs = new Float32Array(n * 2), ref = 0, best = 0, bs = 0;
  for (var s = -0.08; s <= 0.4; s += 0.04) {
    hs.fill(0); var q = 0;
    for (i = 0; i < pts.length; i += 2) hs[Math.round((pts[i] - pts[i + 1] * s + x) * 1)]++;
    for (i = 0; i < hs.length; i++) q += hs[i] * hs[i];
    if (Math.abs(s) < 0.01) ref = q;
    if (q > bs) { bs = q; best = s; }
  }
  w.incl = best; w.ganho = ref ? bs / ref : 1;
}

// ── Chamadas de nota ────────────────────────────────────────────────────────
// O reconhecedor lê o "¹" como ' ? * º. Aqui a chamada é achada pela geometria: mancha com altura de algarismo pequeno,
// com o pé bem acima da base da linha e sem letra embaixo (senão seria acento).
function acharChamadas(A, lidas) {
  var hx = A.hx, todas = [];
  lidas.forEach(function (L) {
    var x = L.hx, vistas = {};
    if (L.caixaAlta) return;
    var ini = Math.min.apply(null, L.palavras.map(function (w) { return w.b.x0; })), fim = Math.max.apply(null, L.palavras.map(function (w) { return w.b.x1; }));
    var alt = A.M.cs.filter(function (c) {
      if (c.x1 < ini - x * 2.2 || c.x0 > fim + x * 1.6 || c.h < x * 0.55 || c.h > x * 1.25 || c.w > x * 1.1 || c.n < x * x * 0.06) return false;
      var b = L.baseEm((c.x0 + c.x1) / 2), pe = b - c.y1; if (pe < x * 0.38 || pe > x * 1.15 || c.y0 < b - x * 2.05) return false;
      // tem corpo de letra embaixo: é acento, pingo ou pedaço de letra
      return !A.M.cs.some(function (o) { return o !== c && o.y1 > c.y1 + x * 0.25 && o.y0 < b && o.y1 > b - x * 0.45 && Math.min(o.x1, c.x1) - Math.max(o.x0, c.x0) > Math.min(c.w, o.w) * 0.35; });
    }).sort(function (a, b) { return a.x0 - b.x0; });
    var gr = [];
    alt.forEach(function (c) { var u = gr[gr.length - 1]; if (u && c.x0 - u.x1 < x * 0.45) { u.x1 = Math.max(u.x1, c.x1); u.y0 = Math.min(u.y0, c.y0); u.y1 = Math.max(u.y1, c.y1); u.cs.push(c); } else gr.push({ x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1, cs: [c] }); });
    gr = gr.filter(function (q) { return q.cs.length <= 3 && q.y1 - q.y0 >= x * 0.6; });
    // aspas também ficam no alto; ordinal (1º, 2ª) vem depois de algarismo
    // ANTES: só saía o que tinha h < 0,6 x, e as aspas altas de algumas letras viravam nota e sumiam. AGORA: baixo e com o pé bem no alto é aspa
    gr = gr.filter(function (q) { return !(q.y1 - q.y0 < x * 0.73 && L.baseEm((q.x0 + q.x1) / 2) - q.y1 > x * 0.85); });
    // ANTES: em digitalização de 150 dpi a metade esquerda do "9" se solta da haste e "1990" perdia o 9 para uma nota que não existe.
    // AGORA: haste alta encostada à direita, pisando na linha, quer dizer algarismo partido
    gr = gr.filter(function (q) { var b = L.baseEm((q.x0 + q.x1) / 2);
      return !A.M.cs.some(function (o) { return q.cs.indexOf(o) < 0 && o.h > x * 1.15 && o.h < x * 2.2 && o.w < x * 1.3 && o.y1 > b - x * 0.35 && o.y1 < b + x * 0.5 && o.x0 <= q.x1 + 1 && o.x0 > q.x0 && o.x1 > q.x1; }); });
    gr.forEach(function (q) {
      var ant = null, dono = null, k = -1;
      L.palavras.forEach(function (w, i) { var xm = (q.x0 + q.x1) / 2; if (w.b.x0 - 2 <= xm && w.b.x1 + 2 >= xm) { dono = w; k = i; } else if (w.b.x1 <= q.x0 + x * 0.3 && (!ant || w.b.x1 > ant.b.x1)) { ant = w; if (k < 0 || !dono) k = i; } });
      var comeco = q.x0 <= ini + x * 0.6;
      if (dono) {
        // que letra o reconhecedor pôs nesse lugar?
        var i0 = -1, i1 = -1; dono.s.forEach(function (s, i) { var m = (s.b.x0 + s.b.x1) / 2; if (m >= q.x0 - x * 0.25 && m <= q.x1 + x * 0.25) { if (i0 < 0) i0 = i; i1 = i; } });
        if (i0 < 0 && /[^A-Za-zÀ-ÿ]$/.test(dono.t) && q.x0 >= dono.b.x1 - x) i0 = i1 = dono.s.length - 1;
        var txt = i0 >= 0 ? dono.s.slice(i0, i1 + 1).map(function (s) { return s.t; }).join('') : '';
        if (/[A-Za-zÀ-ÿ]{2}/.test(txt) || /^[A-Za-zÀ-ÿ]$/.test(txt) && dono.s.length > 2 && i0 < dono.s.length - 1 && !comeco) return;
        if (i0 > 0 && /\d/.test(dono.s[i0 - 1].t) && /[ºª°oa]/.test(txt)) return;
        if (i0 > 0 && i1 < dono.s.length - 1 && /[A-Za-zÀ-ÿ]/.test(dono.s[i1 + 1].t) && /^['’‘`´]$/.test(txt)) return;   // d'administration
        q.i0 = i0; q.i1 = i1; q.txt = txt; q.w = dono;
      } else if (!ant && !comeco) return;
      else if (ant && q.x0 - ant.b.x1 > x * 1.2 && !comeco) return;
      // "12" com o 1 quase apagado: no começo da nota, a tinta fraca logo à esquerda também entra no recorte
      if (comeco && A.g) {
        var lim = Math.max(1, Math.round(q.x0 - x * 0.75)), nx = q.x0, vaz = 0;
        for (var cx = Math.round(q.x0) - 1; cx >= lim; cx--) { var tn = 0; for (var cy = Math.round(q.y0); cy <= q.y1; cy++) if (A.g[cy * A.W + cx] < 170) tn++; if (tn >= (q.y1 - q.y0) * 0.35) { nx = cx; vaz = 0; } else if (++vaz > x * 0.4) break; }
        q.x0 = nx;
      }
      q.ant = dono || ant; q.L = L; q.comeco = comeco; q.x = x; q.base = L.baseEm((q.x0 + q.x1) / 2); todas.push(q);
    });
  });
  // linha lida em dois pedaços: a mesma chamada aparece no fim de um e no começo do outro; fica a do fim
  return todas.filter(function (q) { return !todas.some(function (o) { return o !== q && o.L !== q.L && o.cs[0] === q.cs[0] && (q.comeco && !o.comeco || q.comeco === o.comeco && todas.indexOf(o) < todas.indexOf(q)); }); });
}
// Página só com as chamadas, ampliadas ao tamanho de texto, uma por linha: vai ao reconhecedor aceitando só algarismos.
function paginaDeChamadas(g, W, H, qs) {
  var alt = 110, COP = 4, larg = 60 + 190 * COP, o = new Uint8Array(larg * (alt * qs.length + 60)).fill(255), h = alt * qs.length + 60;
  qs.forEach(function (q, k) {
    var e = 40 / (q.y1 - q.y0), w = Math.min(150, Math.round((q.x1 - q.x0 + 4) * e)), hh = Math.round((q.y1 - q.y0 + 4) * e);
    q._topo = 30 + k * alt;
    for (var y = 0; y < hh; y++) for (var x = 0; x < w; x++) {
      var sx = q.x0 - 2 + x / e, sy = q.y0 - 2 + y / e, a = sx | 0, b = sy | 0; if (a < 0 || b < 0 || a >= W - 1 || b >= H - 1) continue;
      var u = sx - a, v = sy - b, i = b * W + a;
      var val = (g[i] * (1 - u) + g[i + 1] * u) * (1 - v) + (g[i + W] * (1 - u) + g[i + W + 1] * u) * v;
      for (var c = 0; c < COP; c++) o[(q._topo + 25 + y) * larg + 40 + c * (w + 34) + x] = val;   // repetida: sozinho, um algarismo é difícil de ler
    }
  });
  return { g: o, w: larg, h: h };
}
function lerChamadas(qs, relidas) {
  qs.forEach(function (q) { var v = {}, n = 0, best = null, tudo = ''; relidas.forEach(function (L) { L.palavras.forEach(function (w) { var m = (w.b.y0 + w.b.y1) / 2; if (m <= q._topo || m >= q._topo + 110) return; tudo += w.t; if (/^\d{1,3}$/.test(w.t)) { v[w.t] = (v[w.t] || 0) + 1; n++; } }); });
    if (n < 2 && /^(\d{1,3})\1+$/.test(tudo)) { best = /^(\d{1,3}?)\1+$/.exec(tudo)[1]; v[best] = 4; }   // "5555" lido junto
    if (/^(\d)\1+$/.test(tudo) && q.cs.length === 2) { best = tudo.slice(0, 2); v[best] = 4; }   // "33" repetido também é só 3: quem decide são as duas manchas
    Object.keys(v).forEach(function (k) { if (!best || v[k] > v[best]) best = k; });
    if (best && +best === 0) best = null;   // não existe nota 0
    q.num = best && v[best] >= 2 ? +best : null; q.conf = best ? v[best] * 25 : 0; q.lido = tudo; });
}
// ANTES: as aspas de "“Analytics Reconsidered,”" ficam no alto como a chamada e viravam número de nota (e a de abertura sumia).
// AGORA: o leitor viu aspa? Aspa que abre nunca é nota; a que fecha uma aberta há pouco também não, salvo número lido com firmeza.
function separarAspas(qs, lidas) {
  var ordem = lidas.slice().sort(function (a, b) { return a.bbox.y1 - b.bbox.y1; }), doL = new Map();
  qs.forEach(function (q) { if (!doL.has(q.L)) doL.set(q.L, []); doL.get(q.L).push(q); });
  // outra coluna do lado não conta: só linhas que se cobrem na horizontal
  function cobre(a, b) { return Math.min(a.bbox.x1, b.bbox.x1) - Math.max(a.bbox.x0, b.bbox.x0) > 0; }
  function sinais(L) {   // aspas da linha em ordem: 1 abre, -1 fecha
    if (L._asp) return L._asp; var o = [];
    L.palavras.forEach(function (w) { if (w.nota) return; var t = w.t, m = t.length; for (var i = 0; i < m; i++) { var c = t[i], v = c === '“' ? 1 : c === '”' ? -1 : c === '"' ? (/[A-Za-zÀ-ÿ0-9]/.test(t.slice(0, i)) ? -1 : 1) : 0; if (v) o.push({ x: w.b.x0 + (w.b.x1 - w.b.x0) * (i + 0.5) / m, v: v }); } });
    (doL.get(L) || []).forEach(function (q) { if (q.i0 < 0 || !q.w) if (abre(q)) o.push({ x: q.x0, v: 1 }); });
    return L._asp = o.sort(function (a, b) { return a.x - b.x; });
  }
  function abre(q) { return /^[(\[‘'“"]*“$/.test(q.txt || '') && (q.comeco ? q.num == null && (q.lido || '').length < 4 : true); }
  function aberta(q) {
    var u = null, k = ordem.indexOf(q.L), n = 0; sinais(q.L).forEach(function (s) { if (s.x < q.x0 - q.x * 0.5) u = s.v; });
    for (k--; u == null && k >= 0 && n < 10; k--) if (cobre(ordem[k], q.L)) { n++; var o = sinais(ordem[k]); if (o.length) u = o[o.length - 1].v; }
    return u === 1;
  }
  qs.forEach(function (q) { if (abre(q)) q.aspa = 1; });
  qs.forEach(function (q) { var par = q.num != null && /^(?:11+|66+|77+|99+|[3469]*(?:39|93|46|64)[3469]*)$/.test(String(q.num));   // “ e ” lidos com um leitor que só conhece algarismo
    if (!q.aspa && !q.comeco && /^[.,;:!?)]*["”]+['’]?[.,;:]*$/.test(q.txt || '') && (q.num == null || par) && aberta(q)) q.aspa = 1; });
  ordem.forEach(function (L) { delete L._asp; });
}
// tira o sinal errado da palavra e guarda a chamada nela
function aplicarChamadas(qs, lidas) {
  if (lidas) separarAspas(qs, lidas);
  qs.forEach(function (q) {
    if (q.aspa) return;
    if (q.num == null && !q.lido && !(q.txt && /^[\d'’‘"”“?*º°ª!¹²³.,)]+$/.test(q.txt)) && !(q.comeco && !q.txt)) return;
    if (/^[A-Za-zÀ-ÿ]/.test(q.txt || '') && q.num == null) return;
    if (q.num == null && /^\d$/.test(q.txt || '') && q.w && q.i0 > 0 && q.w.t.replace(/\D/g, '').length <= 4 && /\d{3}/.test(q.w.t)) return;   // ano não perde algarismo para nota que ninguém leu
    // ANTES: em papel falhado o "9" sai partido, a metade de cima parecia chamada e "359-366" virava "35-366", "963-976" virava "63-97". AGORA: algarismo seguido de outro algarismo, ou no fim
    // de um intervalo de páginas, é do próprio número, se ninguém leu ali uma nota
    if (q.w && !q.comeco && /^\d{1,2}$/.test(q.txt || '') && q.i0 >= 0) { var dpois = q.w.s.slice(q.i1 + 1).map(function (s) { return s.t; }).join(''), tudo_ = q.w.s.map(function (s) { return s.t; }).join('');
      if (/^\d/.test(dpois) || q.num == null && (/^[-–]\d/.test(dpois) || /\d[-–]\d/.test(tudo_) && !/\d{4}[-–]\d{5}/.test(tudo_))) return; }
    var L = q.L;
    // a vírgula antes da chamada ("africana”,²") fica: ela pisa na linha, a chamada não
    if (q.w && q.i0 >= 0) { var fica = q.w.s.slice(q.i0, q.i1 + 1).filter(function (s) { return /^[.,;:)]$/.test(s.t) && s.b.y1 > q.base - q.x * 0.2 && s.b.y0 > q.base - q.x * 0.75; }); Array.prototype.splice.apply(q.w.s, [q.i0, q.i1 - q.i0 + 1].concat(fica)); q.w.t = q.w.s.map(function (s) { return s.t; }).join(''); if (q.comeco && q.w.s.length) q.w.b = Object.assign({}, q.w.b, { x0: q.w.s[0].b.x0 }); else if (q.w.s.length) q.w.b = Object.assign({}, q.w.b, { x1: Math.min(q.w.b.x1, q.x0) }); }
    var nova = { t: q.num == null ? '?' : String(q.num), c: q.conf || 0, b: { x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1 }, s: [], nota: true, comeco: q.comeco, num: q.num, lido: q.lido, antes: q.txt || '' };
    if (q.comeco) L.palavras.unshift(nova); else { var i = q.ant ? L.palavras.indexOf(q.ant) : -1; L.palavras.splice(i + 1, 0, nova); }
    if (q.w && !q.w.t) L.palavras.splice(L.palavras.indexOf(q.w), 1);
    q.ok = true;
  });
  return qs.filter(function (q) { return q.ok; });
}

// ── Ponto ou vírgula ────────────────────────────────────────────────────────
// Em letra miúda ou falhada o ponto é lido como vírgula ("…na década de 1960, Habermas"). A mancha decide: a vírgula é mais alta e desce da linha.
// A medida é da própria página: compara com as vírgulas e os pontos que o contexto confirma.
function acertarPontos(A, lidas) {
  var cs = A.M.cs, ord = lidas.slice().sort(function (a, b) { return a.bbox.y1 - b.bbox.y1; }), O = [], V = [], P = [];
  ord.forEach(function (L, li) { if (L.caixaAlta) return; var ps = L.palavras.filter(function (w) { return !w.nota; }), x = L.hx;
    ps.forEach(function (w, i) {
      var u = w.s && w.s[w.s.length - 1]; if (!u || !/^[.,]$/.test(u.t) || !/[a-zà-ÿ0-9)”"’][.,]$/.test(w.t) || w.t.length < 3) return;
      var z = ps[i + 1], fim = !z; if (fim) for (var k = li + 1; k < ord.length && !z; k++) { var q = ord[k]; if (q.bbox.y1 > L.bbox.y1 + x * 1.2 && Math.min(q.bbox.x1, L.bbox.x1) - Math.max(q.bbox.x0, L.bbox.x0) > 0) { if (q.bbox.y1 > L.bbox.y1 + x * 9) break; z = q.palavras.filter(function (v) { return !v.nota; })[0]; } }
      var b = L.baseEm(u.b.x1), c = cs.filter(function (c) { return c.x0 > w.b.x1 - x * 0.9 && c.x1 < w.b.x1 + x * 0.5 && c.h < x * 0.8 && c.y0 > b - x * 0.5 && c.y1 > b - x * 0.2 && c.y1 < b + x * 0.7 && c.n >= 3; }).sort(function (a, b) { return b.x0 - a.x0; })[0]; if (!c) return;
      var pr = z ? z.t.replace(/^[“"(‘'—–\[]+/, '') : '', o = { w: w, u: u, m: c.h / x + (c.y1 - b) / x, mai: /^[A-ZÀ-Þ]/.test(pr), min: /^[a-zà-ÿ]/.test(pr), fim: fim, z: z }; O.push(o);
      if (u.t === ',' && o.min) V.push(o.m); if (u.t === '.' && o.mai) P.push(o.m);
    }); });
  if (V.length < 6 || P.length < 3) return 0; V.sort(function (a, b) { return a - b; }); P.sort(function (a, b) { return a - b; });
  var mv = mediana(V), mp = mediana(P), n = 0; if (mv - mp < 0.15) return 0;   // vírgula sem rabo nesta página: não dá para decidir
  O.forEach(function (o) {
    if (o.u.t === ',' && (o.mai || !o.z) && o.m <= mp + (mv - mp) * 0.45) { o.u.t = '.'; o.w.orig = o.w.orig || o.w.t; o.w.t = o.w.t.slice(0, -1) + '.'; n++; }
    else if (o.u.t === '.' && o.min && o.m >= mp + (mv - mp) * 0.8 && /[a-zà-ÿ]{5,}\.$/.test(o.w.t)) { o.u.t = ','; o.w.orig = o.w.orig || o.w.t; o.w.t = o.w.t.slice(0, -1) + ','; n++; }
  });
  return n;
}

// ── Aspas ───────────────────────────────────────────────────────────────────
// O reconhecedor troca ‘ por “, perde uma delas ou lê "'". Aqui as aspas são contadas na imagem: uma mancha é simples, duas são duplas.
function acertarAspas(A, lidas, chamadas, g, W) {
  var ASP = /[“”"„‘’'`´]/, usadas = []; (chamadas || []).forEach(function (q) { usadas = usadas.concat(q.cs); });
  lidas.forEach(function (L) {
    var x = L.hx, ps = L.palavras.filter(function (w) { return !w.nota && w.s && w.s.length && /[A-Za-zÀ-ÿ0-9]/.test(w.t); }); if (L.caixaAlta || !ps.length) return;
    var ini = ps[0].b.x0, fim = ps[ps.length - 1].b.x1;
    var alt = A.M.cs.filter(function (c) {
      if (c.x1 < ini - x * 1.6 || c.x0 > fim + x * 1.6 || c.h < x * 0.38 || c.h > x * 0.8 || c.w > x * 0.95 || c.w < x * 0.1 || c.n < x * x * 0.04 || usadas.indexOf(c) >= 0) return false;
      var b = L.baseEm((c.x0 + c.x1) / 2), pe = b - c.y1; if (pe < x * 0.68 || pe > x * 1.3 || c.y0 < b - x * 2.1) return false;
      return !A.M.cs.some(function (o) { return o !== c && o.h > x * 0.3 && o.y1 > c.y1 + x * 0.25 && o.y0 < b && o.y1 > b - x * 0.45 && Math.min(o.x1, c.x1) - Math.max(o.x0, c.x0) > Math.min(c.w, o.w) * 0.35; });
    }).sort(function (a, b) { return a.x0 - b.x0; });
    if (!alt.length) return;
    // pontas da palavra pelas letras que pisam na linha (a caixa do reconhecedor às vezes engole a aspa)
    ps.forEach(function (w) { var b = L.baseEm((w.b.x0 + w.b.x1) / 2), ks = (w.k || []).filter(function (c) { return alt.indexOf(c) < 0 && c.h > x * 0.85 && c.y1 > b - x * 0.35; });
      w._e = ks.length ? Math.min.apply(null, ks.map(function (c) { return c.x0; })) : w.b.x0; w._d = ks.length ? Math.max.apply(null, ks.map(function (c) { return c.x1; })) : w.b.x1; w._E = []; w._D = []; });
    var gr = []; alt.forEach(function (c) { var u = gr[gr.length - 1]; if (u && c.x0 - u.x1 < x * 0.4) { u.x1 = Math.max(u.x1, c.x1); u.cs.push(c); } else gr.push({ x0: c.x0, x1: c.x1, cs: [c] }); });
    gr.forEach(function (c) {   // cada grupo de manchas vai para a ponta de palavra mais próxima
      var melhor = null, dm = x * 1.5;
      // ANTES: o apóstrofo de "master’s degree" virava aspa em "‘degree". AGORA: mancha no meio da palavra é dela; se o leitor não a viu, entra o apóstrofo
      var den = ps.filter(function (w) { return c.x0 > w._e + x * 0.5 && c.x1 < w._d - x * 0.2; })[0];
      if (den) { if (c.cs.length === 1 && !ASP.test(den.t.slice(1, -1))) { var k = -1; den.s.forEach(function (s, i) { if (k < 0 && s.b.x0 >= c.x0 - x * 0.15) k = i; });
          if (k > 1 && /^(?:s|t|d|m|ll|re|ve)$/.test(den.s.slice(k).map(function (s) { return s.t; }).join('').replace(/[^A-Za-zÀ-ÿ]+$/, '')) && den.s.map(function (s) { return s.t; }).join('') === den.t) { den.s.splice(k, 0, { t: '’', b: { x0: c.x0, x1: c.x1, y0: c.cs[0].y0, y1: c.cs[0].y1 }, c: 80 }); den.orig = den.orig || den.t; den.t = den.s.map(function (s) { return s.t; }).join(''); } }
        return; }
      ps.forEach(function (w) { var de = w._e - c.x1, dd = c.x0 - w._d; if (de > -x * 0.4 && c.x0 < w._e && Math.max(0, de) < dm) { dm = Math.max(0, de); melhor = w._E; } if (dd > -x * 0.4 && c.x1 > w._d && Math.max(0, dd) < dm) { dm = Math.max(0, dd); melhor = w._D; } });
      if (melhor) c.cs.forEach(function (k) { melhor.push(k); });
    });
    function pecas(cs) { var n = 0; cs.forEach(function (c) { n += c.w > x * 0.55 || c.w > x * 0.42 && c.w >= c.h * 0.9 ? 2 : 1; }); return n; }
    // tem mais tinta colada nessa mancha, dos lados? Então pode ser aspa dupla quebrada: vale o que o reconhecedor leu
    function quebrada(c, w) { if (!g) return false; for (var lado = -1; lado < 2; lado += 2) for (var k = 2; k <= x * 0.45; k++) { var cx = lado < 0 ? c.x0 - k : c.x1 + k, t = 0; if (cx < 0 || cx >= W || cx > w._e - 2 && cx < w._d + 2) continue; for (var y = c.y0; y <= c.y1; y++) if (g[y * W + cx] < 170) t++; if (t >= 2) return true; } return false; }
    ps.forEach(function (w) {
      var m = /^([^A-Za-zÀ-ÿ0-9]*)([\s\S]*?)([^A-Za-zÀ-ÿ0-9]*)$/.exec(w.t), a = m[1], z = m[3], ne = pecas(w._E), nd = pecas(w._D), q, k;
      if (ne === 1 && /[“”"„]/.test(a) && quebrada(w._E[0], w)) ne = 2; if (nd === 1 && /[“”"„]/.test(z) && quebrada(w._D[0], w)) nd = 2;
      if (ne === 1 && nd === 2) ne = 2; else if (ne === 2 && nd === 1) nd = 2;   // abre e fecha na mesma palavra: iguais
      if (ne >= 1 && ne <= 3) { q = ['‘', '“', '“‘'][ne - 1]; if (ASP.test(a)) a = a.replace(/[“”"„‘’'`´]+/, q); else if (ne > 1 || w._E[0].h > x * 0.5) a += q; }
      if (nd >= 1 && nd <= 3 && !/[º°ª!?*]/.test(z)) { q = ['’', '”', '’”'][nd - 1];
        if (ASP.test(z)) z = z.replace(/[“”"„‘’'`´]+/, q);
        else if (nd > 1 || w._D[0].h > x * 0.5) { k = w._D[0].x0; var p = w.s.filter(function (s) { return /^[.,;:)]$/.test(s.t) && s.b.x0 > w._d - 2; })[0]; z = p && (p.b.x0 + p.b.x1) / 2 < k ? z + q : q + z; } }
      if (a + m[2] + z !== w.t) { w.orig = w.orig || w.t; w.t = a + m[2] + z; }
    });
  });
}

// Conferência final contra a imagem: linhas de letra que nenhuma palavra lida cobre. Serve para avisar em vez de perder em silêncio.
function semLeitura(A, lidas) {
  var hx = A.hx, out = [];
  A.linhas.forEach(function (l) {
    var cs = l.cs.filter(function (c) { return c.h >= hx * 0.7 && c.h <= hx * 2.4 && c.w <= hx * 5 && Math.abs(c.y1 - l.base((c.x0 + c.x1) / 2)) < hx * 0.7; }); if (cs.length < 4 || cs.length < l.cs.length * 0.6 || l.x1 - l.x0 < hx * 3) return;
    var tinta = 0; cs.forEach(function (c) { tinta += c.n / (c.w * c.h); }); tinta /= cs.length; if (tinta < 0.08 || tinta > 0.8) return;   // chuvisco ou borrão, não letra
    var ok = 0; cs.forEach(function (c) { var x = (c.x0 + c.x1) / 2, y = (c.y0 + c.y1) / 2; if (lidas.some(function (L) { return L.palavras.some(function (w) { return x >= w.b.x0 - hx * 0.4 && x <= w.b.x1 + hx * 0.4 && y >= w.b.y0 - hx * 0.4 && y <= w.b.y1 + hx * 0.4; }); })) ok++; });
    if (ok < cs.length * 0.5) out.push([Math.round(l.x0), Math.round(l.y0), Math.round(l.x1), Math.round(l.y1), cs.length]);
  });
  return out;
}

// só o que a montagem usa; f: caixa da palavra na folha original (para mostrar o recorte na conferência)
function enxuta(l, paraFolha) {
  return { b: l.bbox, hx: l.hx, ca: l.caixaAlta, base: [l.baseEm(l.bbox.x0), l.baseEm(l.bbox.x1)], p: l.palavras.map(function (w) {
    var o = { t: w.t, c: Math.round(w.c), b: w.b, i: w.incl, g: w.ganho, n: w.traco }; if (w.ef) o.ef = w.ef;
    if (w.nota) { o.nota = true; o.comeco = w.comeco; o.num = w.num; o.lido = w.lido; o.antes = w.antes; }
    else if (paraFolha && w.c < 92) { var a = paraFolha(w.b.x0, w.b.y0), z = paraFolha(w.b.x1, w.b.y1); o.f = [Math.round(a[0]), Math.round(a[1]), Math.round(z[0]), Math.round(z[1])]; }
    return o; }) };
}
var api = { acertarPontos: acertarPontos, separarAspas: separarAspas, semLeitura: semLeitura, enxuta: enxuta, acharLinhas: acharLinhas, todasPalavras: todasPalavras, linhasParaReler: linhasParaReler, paginaDeReleitura: paginaDeReleitura, juntarReleitura: juntarReleitura, conferir: conferir, mediana: mediana, acharChamadas: acharChamadas, paginaDeChamadas: paginaDeChamadas, lerChamadas: lerChamadas, aplicarChamadas: aplicarChamadas, acertarAspas: acertarAspas };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EpublyLeitura = api;
})(typeof self !== 'undefined' ? self : this);
