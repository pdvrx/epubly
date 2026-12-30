/* Epubly · OCR no aparelho · Web Worker que faz as contas pesadas fora da tela.
   Uma folha passa por: preparar -> (reconhecedor) -> conferir -> (releitura) -> chamadas -> (algarismos) -> fechar -> (segundo leitor) -> segunda. */
importScripts('preparo.js', 'leitura.js', 'segunda.js', 'dicionario.js', 'revisao.js', 'montagem.js');
var P = self.EpublyPreparo, L = self.EpublyLeitura, D = self.EpublyDicionario, M = self.EpublyMontagem, S = self.EpublySegunda;
var paginas = {}, dic = null, estado = null;
function conhece(w) { return dic.conhece(w); }
function comum(w) { return dic.f(w) > -6; }
function pgm(q) { return P.paraPGM(q.g, q.w, q.h); }
var OPS = {
  dicionario: function (m) { return fetch(m.url).then(function (r) { if (!r.ok) throw new Error('dicionário ' + r.status); return r.text(); }).then(function (t) { dic = D.criar(D.carregar(t)); return true; }); },
  preparar: function (m) {
    var px = new Uint8ClampedArray(m.rgba), n = m.W * m.H, g = new Uint8Array(n);
    for (var i = 0, j = 0; i < n; i++, j += 4) g[i] = (px[j] * 77 + px[j + 1] * 150 + px[j + 2] * 29) >> 8;
    var f = P.prepararFolha(g, m.W, m.H, { dividir: m.dividir, girar: m.girar }); if (f.sentido) return { sentido: f.sentido, paginas: [] };
    return { lombada: f.lombada, mapa: f.mapa, paginas: f.paginas.map(function (q, i) {
      var id = m.n + (q.lado ? q.lado[0] : ''); q.W = m.W; q.H = m.H;
      if (q.letras < 12 || !(q.hx > 0)) { return { id: id, vazia: true, lado: q.lado, x0: q.x0, x1: q.x1, w: q.w, h: q.h, esc: q.esc || 1, hx: q.hx || 0 }; }
      q.pontilhado = f.pontilhado || 0; paginas[id] = q; return { id: id, lado: q.lado, pgm: pgm(q) };
    }) };
  },
  conferir: function (m) {
    var q = paginas[m.id]; q.lidas = L.todasPalavras(m.blocos); q.A = L.acharLinhas(q.g, q.w, q.h); q.re = L.linhasParaReler(q.A, q.lidas, dic && conhece);
    if (!q.re.length) return null;
    q.R = L.paginaDeReleitura(q.g, q.w, q.h, q.A, q.re); return pgm(q.R);
  },
  chamadas: function (m) {
    var q = paginas[m.id]; if (m.blocos) L.juntarReleitura(q.A, q.lidas, q.re, q.R, L.todasPalavras(m.blocos), dic && conhece);
    L.conferir(q.A, q.g, q.w, q.h, q.lidas, dic && comum); q.ch = L.acharChamadas(q.A, q.lidas); if (!q.ch.length) return null;
    return pgm(L.paginaDeChamadas(q.g, q.w, q.h, q.ch));
  },
  fechar: function (m) {
    var q = paginas[m.id], ch = []; if (m.blocos) { L.lerChamadas(q.ch, L.todasPalavras(m.blocos)); ch = L.aplicarChamadas(q.ch, q.lidas); }
    L.acertarPontos(q.A, q.lidas);
    L.acertarAspas(q.A, q.lidas, ch, q.g, q.w);
    q.lidas.sort(function (a, b) { return a.bbox.y1 - b.bbox.y1; });
    var r = { id: m.id, lado: q.lado, w: q.w, h: q.h, esc: q.esc, x0: q.x0, x1: q.x1, hx: q.hx, pontilhado: q.pontilhado, l: q.lidas.map(function (l) { return L.enxuta(l, q.paraFolha); }) };
    r.falta = L.semLeitura(q.A, q.lidas);
    r.l = S.semFantasmas(r.l);
    var trs = m.segunda ? S.escolher(r.l, dic && conhece, 1200) : [];   // ANTES: 320 alturas de linha (8 a 12 linhas de texto); em xerox fraco sobrava palavra errada. AGORA: até uma página quase inteira
    if (trs.length) { q.r = r; q.trs = trs; return { recortes: trs.map(function (t) { return S.recortar(q.g, q.w, q.h, r.l[t.li], t); }) }; }
    delete paginas[m.id]; return r;
  },
  segunda: function (m) {
    var q = paginas[m.id], r = q.r, s = { n: 0, mud: 0, dis: 0 }; delete paginas[m.id];
    if (m.lidos) q.trs.forEach(function (t, k) {
      var l = r.l[t.li]; s.n += t.alvo.length; s.mud += S.aplicar(l, t, m.lidos[k], dic, l.hx < r.hx * (r.esc || 1) * 0.95);
      t.alvo.forEach(function (i) { var w = l.p[i]; if (w.dv) s.dis++; if (w.dv && !w.f) { var a = q.paraFolha(w.b.x0, w.b.y0), z = q.paraFolha(w.b.x1, w.b.y1); w.f = [Math.round(a[0]), Math.round(a[1]), Math.round(z[0]), Math.round(z[1])]; } });
    });
    r.l.forEach(S.porNotas); r.s2 = s; return r;
  },
  montar: function (m) { estado = M.montar(m.folhas, m.usaDic ? dic : null); return M.resumo(estado); },
  corrigir: function (m) { M.corrigir(estado, m.trocas); return M.resumo(estado); }
};
self.onmessage = function (e) {
  var m = e.data;
  Promise.resolve().then(function () { return OPS[m.op](m); }).then(function (r) {
    var t = []; if (r && r.buffer) t.push(r.buffer); if (r && r.paginas) r.paginas.forEach(function (p) { if (p.pgm) t.push(p.pgm.buffer); });
    self.postMessage({ k: m.k, r: r }, t);
  }).catch(function (x) { self.postMessage({ k: m.k, erro: String(x && x.message || x) }); });
};
