/* Epubly · OCR no aparelho · Web Worker que faz as contas pesadas fora da tela.
   Uma folha passa por: preparar -> (reconhecedor) -> conferir -> (releitura) -> chamadas -> (algarismos) -> fechar -> (segundo leitor) -> segunda. */
importScripts('preparo.js', 'leitura.js', 'segunda.js', 'dicionario.js', 'revisao.js', 'olhada.js', 'montagem.js');
var P = self.EpublyPreparo, L = self.EpublyLeitura, D = self.EpublyDicionario, M = self.EpublyMontagem, S = self.EpublySegunda, O = self.EpublyOlhada;
var paginas = {}, dic = null, estado = null;
function conhece(w) { return dic.conhece(w); }
function comum(w) { return dic.f(w) > -6; }
function pgm(q) { return P.paraPGM(q.g, q.w, q.h); }
var OPS = {
  dicionario: function (m) { return fetch(m.url).then(function (r) { if (!r.ok) throw new Error('dicionário ' + r.status); return r.text(); }).then(function (t) { dic = D.criar(D.carregar(t), m.lg); return true; }); },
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
    r.l = S.soNoPapel(S.semFantasmas(r.l), q.papel, q.paraFolha, dic && conhece);
    // ANTES: carimbo da biblioteca cortado pela beira da folha ganhava palavras do segundo leitor ("UNI E amadas A D E do ED") e entrava no meio da frase. AGORA: linha cortada no pé e mal lida não é relida
    r.l.forEach(function (l) { l.cortada = l.b.y1 > q.h - 6 && l.p.reduce(function (t, w) { return t + w.c; }, 0) < l.p.length * 55; });
    var trs = m.segunda ? S.escolher(r.l, dic && conhece, 3000) : [];   // ANTES: 1200 alturas de linha, e só as palavras suspeitas; "the state ar society" passava porque o primeiro leitor tinha certeza do erro. AGORA: a página toda (a maior folha medida, duas páginas de revista em letra miúda, tem 2.456)
    q.per = []; try { if (m.segunda) q.per = S.perdidas(r.l, q.A, q.g, q.w, q.h); } catch (x) { console.warn('[Epubly] linha pulada:', x); }   // linha riscada de caneta, que o primeiro leitor pulou
    q.mk = []; if (trs.length) try { q.mk = O.procurar(q.g, q.w, q.h, r.l); } catch (x) { console.warn('[Epubly] marcas puladas:', x); }   // toda marca que flutua acima da linha, para a segunda olhada nas notas (olhada.js)
    q.gr = []; if (trs.length) try { q.gr = O.grandes(q.g, q.w, q.h, r.l, q.soltas); } catch (x) { console.warn('[Epubly] letra grande pulada:', x); }   // a letra grande que abre o capítulo
    if (trs.length) {
      var recs = trs.map(function (t) { return S.recortar(q.g, q.w, q.h, r.l[t.li], t); }); q.altas = S.altas(q.g, q.w, q.h, r.l, trs);   // e cada chamada de nota sozinha, ampliada
      q.r = r; q.trs = trs; return { recortes: recs.concat(q.altas.map(function (a) { return S.recortarNota(q.g, q.w, q.h, a); }), [].concat.apply([], q.per.map(function (l) { return l.ts.map(function (t) { return S.recortar(q.g, q.w, q.h, l, t); }); })), q.mk.map(function (m) { return O.recorte(q.g, q.w, q.h, m.q); }), q.gr.map(function (x) { return O.recorteGrande(q.g, q.w, q.h, x); })) }; }
    try { S.seculos(r.l, q.g, q.w, q.h); } catch (x) { console.warn('[Epubly] século pulado:', x); }
    delete paginas[m.id]; return r;
  },
  segunda: function (m) {
    var q = paginas[m.id], r = q.r, s = { n: 0, mud: 0, dis: 0 }; delete paginas[m.id];
    if (m.lidos) s.mud += S.chamadas(r.l, q.altas, m.lidos.slice(q.trs.length, q.trs.length + q.altas.length));
    if (m.lidos) q.trs.forEach(function (t, k) {
      var l = r.l[t.li]; s.n += t.alvo.length; s.mud += S.aplicar(l, t, m.lidos[k], dic, l.hx < r.hx * (r.esc || 1) * 0.95);
      t.alvo.forEach(function (i) { var w = l.p[i]; if (w.dv) s.dis++; });
    });
    if (m.lidos && q.per.length) { var ip = q.trs.length + q.altas.length, n0 = r.l.length; q.per.forEach(function (l) { var k = l.ts.length; try { if (S.lerPerdida(l, m.lidos.slice(ip, ip + k), r.l, dic)) r.l.push(l); } catch (x) { console.warn('[Epubly] linha pulada:', x); } ip += k; }); if (r.l.length > n0) r.l.sort(function (a, b) { return a.b.y1 - b.b.y1; }); }
    if (m.lidos) q.gr.forEach(function (x, i) { O.guardarGrande(x, m.lidos[m.lidos.length - q.gr.length + i]); });
    if (m.lidos && q.mk.length) { var im = m.lidos.length - q.gr.length - q.mk.length; q.mk.forEach(function (x, i) { O.guardar(x.l, x.q, m.lidos[im + i]); }); }
    r.l.forEach(S.porNotas); r.l = r.l.filter(function (l) { return l.p.length; }); try { S.seculos(r.l, q.g, q.w, q.h); } catch (x) { console.warn('[Epubly] século pulado:', x); }
    // ANTES: só a palavra pedida ao segundo leitor ganhava a posição na folha. AGORA: toda palavra que saiu da votação com dúvida; sem posição ela não tem recorte e não entra na conferência
    r.l.forEach(function (l) { l.p.forEach(function (w) { if (w.nota || w.f || !w.b || !(w.dv || w.c < 92 || dic && self.EpublyRevisao.curta(w.t, dic))) return; var a = q.paraFolha(w.b.x0, w.b.y0), z = q.paraFolha(w.b.x1, w.b.y1); w.f = [Math.round(a[0]), Math.round(a[1]), Math.round(z[0]), Math.round(z[1])]; }); });
    r.s2 = s; return r;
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
