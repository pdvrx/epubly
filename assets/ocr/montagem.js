/* Epubly · OCR no aparelho · montagem.
   Junta as páginas lidas num documento: português corrigido com o vocabulário do próprio livro, notas numeradas em
   sequência, tamanho de letra estável, itálico e negrito, margem reta. Entrega os textos com posição, tamanho e estilo,
   no mesmo formato da camada de texto de um PDF digital. */
(function (raiz) {
'use strict';
function med(v) { if (!v.length) return 0; v = v.slice().sort(function (a, b) { return a - b; }); return v[v.length >> 1]; }
var Revisao = raiz.EpublyRevisao || (typeof require === 'function' && typeof module !== 'undefined' ? require('./revisao.js') : null);
var PONTA = /^([^A-Za-zÀ-ÿ0-9\/]*)([\s\S]*?)([^A-Za-zÀ-ÿ0-9]*)$/;
var LETRAS = /^[A-Za-zÀ-ÿ\/]+$/;

function linhasEmOrdem(pg) { return pg.l.filter(function (l) { return l.p.length; }); }

// Lixo que o reconhecedor "lê" em mancha, risco e grampo da xerox
function limparRuido(pg) {
  var hx = pg.hx * pg.esc, txt = pg.l.filter(function (l) { return l.p.reduce(function (s, w) { return s + w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length; }, 0) >= 12; });
  if (txt.length < 3) txt = pg.l;
  var es = txt.map(function (l) { return l.b.x0; }).sort(function (a, b) { return a - b; }), ds = txt.map(function (l) { return l.b.x1; }).sort(function (a, b) { return a - b; });
  var e = es[Math.floor(es.length * 0.08)] - hx * 4, d = ds[Math.floor(ds.length * 0.92)] + hx * 4;
  // ANTES: tudo o que estava fora da mancha de texto saía, até título de seção impresso na margem. AGORA: palavra bem lida fica,
  // menos na beirada da folha (pedaço da página vizinha) ou quando são muitas linhas curtas em pilha
  function foraDaColuna(l) { return l.b.x1 < e + hx * 3.4 && l.b.x1 > e - hx * 6 || l.b.x0 > d - hx * 3.4 && l.b.x0 < d + hx * 6; }   // ao lado da coluna, não do outro lado da folha
  function longe(w) { var m = (w.b.x0 + w.b.x1) / 2; return m < e || m > d; }
  function nota100(l) { return l.p.reduce(function (s, w) { return s + w.c; }, 0) / (l.p.length || 1); }
  function letrasDe(l) { return l.p.reduce(function (s, w) { return s + w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length; }, 0); }
  var margem_ = pg.l.filter(function (l) { return l.p.length && foraDaColuna(l) && letrasDe(l) >= 3 && nota100(l) >= 80 && l.b.x0 > hx * 2 && l.b.x1 < pg.w - hx * 2; });
  // as linhas curtinhas do mesmo título ("A", "o campo do") vêm junto
  for (var vz = 0; vz < 2 && margem_.length; vz++) pg.l.forEach(function (l) { if (margem_.indexOf(l) >= 0 || !l.p.length || !foraDaColuna(l) || nota100(l) < 50 || !/[A-Za-zÀ-ÿ]/.test(l.p[0].t) || l.b.x0 <= hx * 2 || l.b.x1 >= pg.w - hx * 2) return;
    if (margem_.some(function (q) { return Math.abs((q.b.y0 + q.b.y1) / 2 - (l.b.y0 + l.b.y1) / 2) < hx * 3.8 && Math.min(q.b.x1, l.b.x1) - Math.max(q.b.x0, l.b.x0) > 0; })) margem_.push(l); });
  // pedaço da página de trás ou do lado: muitas linhas, com palavras cortadas e curtas
  if (margem_.length > 10 || margem_.reduce(function (t, l) { return t + letrasDe(l); }, 0) < margem_.length * 5) margem_ = [];
  margem_.forEach(function (l) { l.mg = true; });
  // a palavra de fora só vale se vier emendada, no espaço normal, desde dentro da mancha
  function corrida(P, i, s) { for (var k = i; P[k + s]; k += s) { var v = s < 0 ? P[k].b.x0 - P[k - 1].b.x1 : P[k + 1].b.x0 - P[k].b.x1; if (v > hx * 1.5) return false; if (!longe(P[k + s])) return true; } return false; }
  pg.l.forEach(function (l) {
    var P0 = l.p; l.p = l.p.filter(function (w, i) {
      if (w.nota || margem_.indexOf(l) >= 0) return true;
      var m = (w.b.x0 + w.b.x1) / 2, letras = /[A-Za-zÀ-ÿ0-9]/.test(w.t);
      if ((m < e || m > d) && !(l.p.length > 1 && w.c >= 88 && /[A-Za-zÀ-ÿ]{3}/.test(w.t) && w.b.x0 > hx * 2 && w.b.x1 < pg.w - hx * 2 && corrida(P0, i, m > d ? -1 : 1))) return false;   // fora da mancha de texto
      if (/^[|_~\\¦=<>«»+*^°.,;:'’‘"“”\-—–]+$/.test(w.t) && !letras) {             // sinal solto
        if (/^[—–-]{1,2}[,;.]?$/.test(w.t)) return i > 0 || (w.c > 70 || w.c >= 50 && largoComoTravessao(w, pg)) && l.p.length > 2;
        if (/^[.…]{2,}$|^\.$|^[«»“”"]$/.test(w.t)) return w.c > 50;
        return false;
      }
      if (w.c < 30 && w.t.length < 4) return false;
      // ANTES: o "5" de "CAPÍTULO 5" saía: a sujeira do papel esticou a caixa dele. AGORA: letra ou número lido com nota alta fica.
      if (w.b.y1 - w.b.y0 > hx * 5 && w.t.length < 3 && !(letras && w.c >= 90)) return false;
      return true;
    });
    var l0 = l.p[0]; if (l0 && !l0.nota && /^[—–-]$/.test(l0.t) && l0.c < 90 && l.p[1] && /^[a-zà-ÿ]/.test(l.p[1].t) && !largoComoTravessao(l0, pg)) l.p.shift();   // o travessão de verdade que abre a linha fica
    var u = l.p[l.p.length - 1]; if (u && l.p.length > 3 && /^['"|.,!]$|^[oil]$/.test(u.t) && u.c < 80 && u.b.x0 - l.p[l.p.length - 2].b.x1 > hx * 1.6) l.p.pop();
    while (l.p.length > 3 && /^['"|.,!]$|^[oil]$/.test(l.p[l.p.length - 1].t) && l.p[l.p.length - 1].c < 80 && l.p[l.p.length - 1].b.x0 - l.p[l.p.length - 2].b.x1 > hx * 1.6) l.p.pop();
  });
  // número do capítulo sozinho na linha, com um cisco colado ('4.”'): ANTES a linha saía como resto. AGORA: fica o número
  pg.l.forEach(function (l) { var w = l.p[0]; if (l.p.length === 1 && !w.nota && w.c > 80 && /^\d{1,2}\.["”“’'`*]$/.test(w.t)) w.t = w.t.slice(0, -1); });
  // linha feita só de restos: poucas letras, nota baixa, longe do texto
  pg.l = pg.l.filter(function (l) {
    if (!l.p.length) return false;
    var t = l.p.map(function (w) { return w.t; }).join(''), c = l.p.reduce(function (s, w) { return s + w.c; }, 0) / l.p.length, al = t.replace(/[^A-Za-zÀ-ÿ0-9]/g, '').length;
    if (l.mg || l.p.some(function (w) { return w.nota; })) return true;
    if (!al) return false;
    if (/^\d{1,4}$/.test(t)) return c > 35;
    if (al === 1 && !/^[\dIVXLC]$/.test(t.replace(/[^A-Za-zÀ-ÿ0-9]/g, ''))) return false;
    if (al <= 3 && c < 75) return false;
    return !(c < 45 && al < 25) && al / t.length > 0.45;
  });
}

// Título lido na vertical na margem ("Fundamentos da política e da sociedade brasileiras", de pé ao lado da coluna).
// ANTES: caía no meio de uma frase. AGORA: sai quando se repete em outras páginas, como todo cabeçalho; e a letra de pé mal lida (sombra) também
function dePe(l) { var w = 0, h = 0; l.p.forEach(function (q) { w += q.b.x1 - q.b.x0; h += q.b.y1 - q.b.y0; }); return l.p.length > 1 && h > w * 1.8 && l.b.y1 - l.b.y0 > (l.b.x1 - l.b.x0) * 5; }
function tirarDePe(pgs) {
  var S = []; pgs.forEach(function (pg) { pg.l.forEach(function (l) { if (l.p.length && dePe(l)) S.push({ pg: pg, l: l, k: l.p.map(function (w) { return w.t; }).join('').toUpperCase().normalize('NFD').replace(/[^A-Z]/g, ''), c: l.p.reduce(function (t, w) { return t + w.c; }, 0) / l.p.length }); }); });
  S.forEach(function (o) { var igual = S.some(function (q) { var lim = Math.floor(Math.max(q.k.length, o.k.length) * 0.25); return q.pg !== o.pg && o.k.length >= 9 && distancia(q.k, o.k, lim) <= lim; });
    if (igual || o.c < 60 && o.pg.l.length > 3) o.pg.l = o.pg.l.filter(function (l) { return l !== o.l; }); });
}
// Sujeira entre as colunas lida como travessão ("entre o—" + "râmide de poder") costura duas linhas de colunas diferentes.
// ANTES: a linha da direita entrava no meio da frase da esquerda. AGORA: numa página de duas colunas ela é partida na rua, sem o risco
// ANTES: em folha muito ruidosa a mesma linha às vezes entrava duas vezes, uma delas aos pedaços. AGORA: na mesma altura e com as mesmas palavras no mesmo lugar, fica a mais bem lida
function semRepetidas(pg) {
  var k = function (w) { return w.t.toLowerCase().replace(/[^a-zà-ÿ\d]/g, ''); }, peso = function (l) { return l.p.reduce(function (s, w) { return s + w.c * w.t.length; }, 0); }, y = function (l) { return l.base ? (l.base[0] + l.base[1]) / 2 : l.b.y1; };
  var L = pg.l.filter(function (l) { return l.p.length; }), fora = [];
  L.forEach(function (a, i) { for (var j = i + 1; j < L.length; j++) { var b = L[j]; if (fora.indexOf(a) >= 0 || fora.indexOf(b) >= 0 || Math.abs(y(a) - y(b)) > a.hx * 0.7) continue; var md = function (l) { return peso(l) / l.p.reduce(function (s, w) { return s + w.t.length; }, 0); }, junto = a.p.length > 2 && b.p.length > 2 && k(a.p[0]) === k(b.p[0]) && Math.abs(md(a) - md(b)) > 8, c = (junto ? md(a) < md(b) : peso(a) < peso(b)) ? a : b, m = c === a ? b : a, n = 0, ig = 0;
    c.p.forEach(function (w) { var t = k(w); if (t.length < 2) return; n++; if (m.p.some(function (q) { return k(q) === t && Math.min(q.b.x1, w.b.x1) - Math.max(q.b.x0, w.b.x0) > (w.b.x1 - w.b.x0) * 0.5; })) ig++; });
    if (ig >= 2 && ig >= n * 0.8 || junto && ig >= 3 && ig > n * 0.3) fora.push(c); } });
  if (fora.length) pg.l = pg.l.filter(function (l) { return fora.indexOf(l) < 0; });
}
// ANTES: a primeira palavra da linha, lida à parte ("guma" / "na conseqüência, a coleção publicará:"), ia para depois do resto; e sombra entre duas linhas virava uma linha a mais
// ("ledge le, Soci"). AGORA: pedaço curto na mesma altura e encostado volta para a ponta da linha; o que não cabe entre duas linhas seguidas sai
function pontasSoltas(pg, dic) {
  var y = function (l) { return l.base ? (l.base[0] + l.base[1]) / 2 : l.b.y1; }, hx = pg.hx * pg.esc, L = linhasEmOrdem(pg).sort(function (a, b) { return y(a) - y(b); }), fora = [];
  L.forEach(function (a) { if (a.p.length > 2 || a.p.some(function (w) { return w.nota; }) || !/^[A-Za-zÀ-ÿ]{2,}/.test(a.p[0].t)) return;
    var fx = a.p[a.p.length - 1].b.x1, b = L.filter(function (l) { return l !== a && fora.indexOf(l) < 0 && l.p.length > 2 && Math.abs(y(l) - y(a)) < hx * 0.5 && l.b.x0 - fx > -hx * 2 && l.b.x0 - fx < hx * 1.4 && l.b.x0 > a.b.x0 + hx; })[0]; if (!b || !/^[a-zà-ÿ]{2,}/.test(a.p[0].t)) return; var ac = L.filter(function (l) { return l.p.length > 2 && y(l) < y(b) - hx && y(l) > y(b) - hx * 5; }).pop();
    if (!(ac && /[a-zà-ÿ]-$/.test(ac.p[ac.p.length - 1].t)) && !(dic && a.p.every(function (w) { return miolo(w.t).length > 2 && dic.conhece(miolo(w.t).toLowerCase()); }))) return;   // continua a palavra da linha de cima, ou é palavra de verdade
    b.p[0].b = Object.assign({}, b.p[0].b, { x0: Math.max(b.p[0].b.x0, fx + 2) }); b.p = a.p.concat(b.p); b.b = Object.assign({}, b.b, { x0: a.b.x0 }); b.n = (b.n || 0) + (a.n || 0); fora.push(a); });
  var C = L.filter(function (l) { return l.p.length > 5 && fora.indexOf(l) < 0; }), T2 = L.filter(function (l) { return l.p.length > 2 && fora.indexOf(l) < 0; }), d = []; for (var i = 1; i < T2.length; i++) { var g = y(T2[i]) - y(T2[i - 1]); if (g > hx * 1.2) d.push(g); } d.sort(function (a, b) { return a - b; }); if (d.length < 5) { if (fora.length) pg.l = pg.l.filter(function (l) { return fora.indexOf(l) < 0; }); return; } var passo = d[d.length >> 2];
  L.forEach(function (l) { var t = l.p.map(function (w) { return w.t; }).join(''); if (fora.indexOf(l) >= 0 || C.indexOf(l) >= 0 || t.length > 22 || l.p.some(function (w) { return w.nota; })) return;
    for (var i = 1; i < C.length; i++) { var a = C[i - 1], b = C[i]; if (y(a) < y(l) && y(b) > y(l) && y(b) - y(a) < passo * 1.25 && y(l) - y(a) > passo * 0.18 && y(b) - y(l) > passo * 0.18 && l.b.x0 > Math.max(a.b.x0, b.b.x0) && l.b.x1 < Math.min(a.b.x1, b.b.x1)) { fora.push(l); return; } } });
  if (fora.length) pg.l = pg.l.filter(function (l) { return fora.indexOf(l) < 0; });
}
function partirNaRua(pg) {
  var hx = pg.hx * pg.esc, L = pg.l.filter(function (l) { return l.p.length >= 3; }); if (L.length < 20) return;
  var pct = function (v, q) { return v.sort(function (a, b) { return a - b; })[Math.floor((v.length - 1) * q)]; };
  var meio = (pct(L.map(function (l) { return l.b.x0; }), 0.08) + pct(L.map(function (l) { return l.b.x1; }), 0.92)) / 2;   // um cisco na beirada não desloca o meio
  var E = L.filter(function (l) { return l.b.x1 < meio + hx * 2; }), D = L.filter(function (l) { return l.b.x0 > meio - hx * 2; }); if (E.length < 8 || D.length < 8 || E.length + D.length < L.length * 0.8) return;
  var e = E.map(function (l) { return l.b.x1; }).sort(function (a, b) { return a - b; })[Math.floor(E.length * 0.9)], d = D.map(function (l) { return l.b.x0; }).sort(function (a, b) { return a - b; })[Math.floor(D.length * 0.1)], larga = d - e >= hx * 1.5, e0 = e, d0 = d;
  // em folha torta a rua anda de cima para baixo: mede nas linhas de perto
  function perto(l) { var y = l.b.y0, v = function (S) { return S.filter(function (o) { return o !== l; }).sort(function (a, b) { return Math.abs(a.b.y0 - y) - Math.abs(b.b.y0 - y); }).slice(0, 9); }, n = function (a, b) { return a - b; };
    e = v(E).map(function (o) { return o.b.x1; }).sort(n)[6]; d = v(D).map(function (o) { return o.b.x0; }).sort(n)[2]; }
  var nov = [];
  function cortar(l, esq, dir) {
    var cx = function (ps) { return { x0: ps[0].b.x0, x1: ps[ps.length - 1].b.x1, y0: Math.min.apply(null, ps.map(function (w) { return w.b.y0; })), y1: Math.max.apply(null, ps.map(function (w) { return w.b.y1; })) }; }, base = function (x) { return l.base[0] + (l.base[1] - l.base[0]) * (x - l.b.x0) / Math.max(1, l.b.x1 - l.b.x0); };
    var bd = cx(dir), be = cx(esq); nov.push(Object.assign({}, l, { p: dir, b: bd, base: [base(bd.x0), base(bd.x1)] })); l.base = [base(be.x0), base(be.x1)]; l.p = esq; l.b = be;
  }
  pg.l.forEach(function (l) {
    if (l.b.x0 > e0 - hx * 4 || l.b.x1 < d0 + hx * 4) return; perto(l); if (!(d - e > hx * 0.8)) return;
    var P = l.p, i = P.findIndex(function (w) { return w.b.x0 > d - hx; }); if (i < 1) return;
    // ANTES: linha da esquerda lida junto com a da direita, sem risco no meio, ficava inteira na coluna da esquerda ("Mais do que prevê — Estado, entretanto, não se reduz"), e a frase da
    // direita perdia um pedaço. AGORA: parte também quando o vão cai exatamente na rua, a parte da direita começa na borda da coluna e a letra é a do texto (título atravessado não tem esse vão)
    var k = i; while (i < P.length - 1 && P[i].b.x0 < d - 2 && /^[—–_\-|~.:;,'’`]{1,3}$/.test(P[i].t)) i++;   // o risco no meio da rua não é de nenhum dos dois lados
    while (k > 1 && /^[—–_\-|~.:;,'’`]{1,3}$/.test(P[k - 1].t) && P[k - 1].b.x0 > e - hx * 0.4) k--;
    var f = P[k - 1], solto = /[A-Za-zÀ-ÿ][—–_-]{2,}$/.test(f.t); if (solto && f.b.x1 > e + hx * 0.8 && f.b.x0 < e - hx * 2) { f.t = f.t.replace(/[—–_-]+$/, '-'); f.b = Object.assign({}, f.b, { x1: e }); }
    if (f.b.x1 <= e + hx * 0.8 && P[i].b.x0 - f.b.x1 >= Math.max((d - e) * 0.65, hx * 1.1) && P[i].b.x0 < d + hx * 1.6 && Math.abs(l.hx / (pg.hx * pg.esc) - 1) < 0.45 && (P.length - i > 1 || l.b.x1 - P[i].b.x0 > hx * 5)) { cortar(l, P.slice(0, k), P.slice(i)); return; }
    e = e0; d = d0; i = P.findIndex(function (w) { return w.b.x0 > d - hx; }); if (!larga || i < 1 || P.length - i < 2) return;
    var u = P[i - 1], a = P[i - 2]; if (u.b.x1 <= e + hx * 0.8 || !/^[A-Za-zÀ-ÿ]{0,2}[—–_-]+$/.test(u.t)) return;   // só quando o que atravessa a rua é o risco
    var esq = P.slice(0, i - 1); u.t = u.t.replace(/[—–_-]+$/, ''); if (u.t.length > 1) u.t += '—';   // pode ser o hífen de "in-/formações": travessaoNoFim decide
    if (u.t) { u.b = Object.assign({}, u.b, { x1: Math.min(u.b.x1, e) }); esq.push(u); } if (!esq.length || !a) return;
    cortar(l, esq, P.slice(i));
  });
  pg.l = pg.l.concat(nov);
}
// "nati— / va": um cisco encostado no hífen de fim de linha vira travessão. Volta a ser hífen quando a palavra emendada existe
function travessaoNoFim(pg, dic) {
  if (!dic) return; var L = linhasEmOrdem(pg), hx = pg.hx * pg.esc;
  L.forEach(function (l) { var u = l.p[l.p.length - 1], m = /^([A-Za-zÀ-ÿ]{2,})(?:[—–]|-{2,})$/.exec(u.t); if (!m) return;
    var z = L.filter(function (q) { return q !== l && q.b.y0 > l.b.y0 + hx && q.b.y0 < l.b.y0 + hx * 5 && Math.abs(q.b.x0 - l.b.x0) < hx * 4; }).sort(function (a, b) { return a.b.y0 - b.b.y0; })[0], r = z && /^[a-zà-ÿ]{2,}/.exec(z.p[0].t);
    if (r && dic.conhece(m[1] + r[0]) && m[1].length + r[0].length >= 5) u.t = m[1] + '-'; });
}

// Mancha encostada na primeira palavra estica a caixa dela para fora da coluna. ANTES: a linha parecia de outra margem e saía sozinha ("pioneirismo na criação do Mi-"). AGORA: volta à borda da coluna
// ANTES: tirado o risco a lápis da margem, a caixa da linha continuava começando nele, e o recuo do parágrafo se perdia. AGORA: a caixa é a das palavras que ficaram
function caixas(pg) {
  var hx = pg.hx * pg.esc; linhasEmOrdem(pg).forEach(function (l) { var x0 = Math.min.apply(null, l.p.map(function (w) { return w.b.x0; })), x1 = Math.max.apply(null, l.p.map(function (w) { return w.b.x1; })); if (x0 - l.b.x0 > hx * 0.4 || l.b.x1 - x1 > hx * 0.4) l.b = Object.assign({}, l.b, { x0: x0, x1: x1 }); });
}
function pontaEsticada(pg) {
  var L = linhasEmOrdem(pg), hx = pg.hx * pg.esc;
  // ANTES: risco a lápis na margem encostado em "Após" comia o recuo, e o parágrafo novo saía colado no de cima. AGORA: a palavra larga demais para as letras
  // que tem volta ao tamanho dela
  L.forEach(function (l) { var w = l.p[0]; if (l.p.length < 5 || w.nota || !/^[“"(]?[A-ZÀ-Þ][a-zà-ÿ]+[,]?$/.test(w.t) || w.b.y1 - w.b.y0 > hx * 2.6) return; var o = l.p.slice(1).filter(function (q) { return !q.nota && /^[a-zà-ÿ]{3,}[.,]?$/.test(q.t); }); if (o.length < 3) return;
    var cw = med(o.map(function (q) { return (q.b.x1 - q.b.x0) / q.t.length; })), alvo = cw * (w.t.length + 0.6), tem = w.b.x1 - w.b.x0; if (tem - alvo < hx * 0.9 || tem < alvo * 1.35 || tem - alvo > hx * 5) return;
    w.b = Object.assign({}, w.b, { x0: w.b.x1 - alvo }); l.b = Object.assign({}, l.b, { x0: w.b.x0 }); });
  L.forEach(function (l, i) { var w = l.p[0]; if (l.p.length < 3 || w.nota || !/^[a-zà-ÿ]{3}/.test(w.t)) return; var a = L.filter(function (o) { return o !== l && o.p.length > 2 && Math.abs(o.b.y0 - l.b.y0) < hx * 9 && Math.min(o.b.x1, l.b.x1) - Math.max(o.b.x0, l.b.x0) > (l.b.x1 - l.b.x0) * 0.6; });
    if (a.length < 5) return; var x0 = med(a.map(function (o) { return o.b.x0; })), n = a.filter(function (o) { return Math.abs(o.b.x0 - x0) < hx * 0.4; }).length; if (n < a.length * 0.6 || x0 - l.b.x0 < hx * 0.7 || x0 - l.b.x0 > hx * 4 || w.b.x1 < x0 + hx * 1.5 || a.some(function (o) { return Math.abs(o.b.x0 - l.b.x0) < hx * 0.5; })) return;
    w.b = Object.assign({}, w.b, { x0: x0 }); l.b = Object.assign({}, l.b, { x0: x0 }); });
}
// Cisco na rua entre as colunas, ou na margem, encostado no fim da linha. ANTES: virava ponto ou traço no meio da frase ("para a prosperidade. / política", "qualquer - / transformação").
// AGORA: em texto alinhado à direita, o que passa da borda da coluna e não é letra sai; o ponto, só se a linha de baixo continua em minúscula
function ciscoNaPonta(pg) {
  var L = linhasEmOrdem(pg), hx = pg.hx * pg.esc, y = function (l) { return (l.base[0] + l.base[1]) / 2; };
  L.forEach(function (l, i) {
    var P = l.p, u = P[P.length - 1]; if (P.length < 3 || u.nota || !/^[-–—=~_.,:;'’`"“”*|\\\/]{1,3}$|[A-Za-zÀ-ÿ][.:;'’]$/.test(u.t)) return;
    var V = L.filter(function (o) { return o !== l && o.p.length > 2 && Math.min(o.b.x1, l.b.x1) - Math.max(o.b.x0, l.b.x0) > Math.min(o.b.x1 - o.b.x0, l.b.x1 - l.b.x0) * 0.6; }).sort(function (a, b) { return Math.abs(y(a) - y(l)) - Math.abs(y(b) - y(l)); }).slice(0, 14).map(function (o) { return o.b.x1; });
    var borda = 0, m = 0; V.forEach(function (e) { var n = V.filter(function (x) { return Math.abs(x - e) < hx * 0.35; }).length; if (n > m) { m = n; borda = e; } }); if (m < 5) return;
    var passa = u.b.x1 - borda; if (passa < hx * 0.45 || passa > hx * 4) return;
    if (!/[A-Za-zÀ-ÿ]/.test(u.t)) { if (P[P.length - 2].b.x1 < borda - hx * 0.8) return; P.pop(); l.b = Object.assign({}, l.b, { x1: P[P.length - 1].b.x1 }); return; }
    var z = linhaDeBaixo(L, i); if (z && z.p[0] && /^[a-zà-ÿ]/.test(z.p[0].t)) u.t = u.t.slice(0, -1);
  });
}
// Foto de celular e folha torta: a beirada do papel e a mesa em volta viram "linhas" compridas sem sentido.
// A caixa do texto vem das linhas bem lidas; o que está fora dela e não é texto sai.
function tirarBeirada(pg, dic) {
  function nota(l) { return l.p.reduce(function (s, w) { return s + w.c; }, 0) / l.p.length; }
  function letras(l) { return l.p.reduce(function (s, w) { return s + w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length; }, 0); }
  var L = linhasEmOrdem(pg), boas = L.filter(function (l) { return nota(l) >= 80 && letras(l) >= 12; }); if (boas.length < 4) return;
  // um resto grudado na ponta de uma linha boa esticaria a caixa: vale a borda da maioria
  var hx = pg.hx * pg.esc, es = boas.map(function (l) { return l.b.x0; }).sort(function (a, b) { return a - b; }), ds = boas.map(function (l) { return l.b.x1; }).sort(function (a, b) { return a - b; });
  var x0 = es[Math.floor(es.length * 0.15)] - hx * 3, x1 = ds[Math.min(ds.length - 1, Math.floor(ds.length * 0.85))] + hx * 3,
    y0 = Math.min.apply(null, boas.map(function (l) { return l.b.y0; })), y1 = Math.max.apply(null, boas.map(function (l) { return l.b.y1; }));
  // ANTES: "&", "1", "—" lidos nas duas beiradas pareciam colunas de tabela e o parágrafo entre elas virava imagem. AGORA: sai a palavra que sobra fora da caixa
  pg.l.forEach(function (l) { if (l.mg || l.p.length === 1 && /^\d{1,4}$/.test(l.p[0].t)) return; l.p = l.p.filter(function (w) { var m = (w.b.x0 + w.b.x1) / 2; return m > x0 && m < x1 || !w.nota && w.c >= 80 && /[A-Za-zÀ-ÿ0-9]{2}/.test(w.t); }); });
  pg.l = pg.l.filter(function (l) {
    if (l.mg || !l.p.length || l.p.some(function (w) { return w.nota; })) return true; var y = (l.b.y0 + l.b.y1) / 2, x = (l.b.x0 + l.b.x1) / 2;
    if (y > y0 && y < y1 && x > x0 && x < x1) return true;
    var c = nota(l); return /^\d{1,4}$/.test(l.p.map(function (w) { return w.t; }).join('')) || !(c < 50 || lixo(l, dic));
  });
}

// Resto da sombra pontilhada antes da primeira palavra da linha: "* guistics", "Hi cords", "“quire"
function tirarCiscos(pg) {
  if (!pg.pontilhado) return; var hx = pg.hx * pg.esc, L = linhasEmOrdem(pg), cont = {}, col = [];
  function bom(w) { return !w.nota && w.c >= 70 && /[A-Za-zÀ-ÿ0-9]{3}/.test(w.t); }
  L.forEach(function (l) { var w = l.p.filter(bom)[0]; if (w && l.p.length > 3) { var k = Math.round(w.b.x0 / (hx * 0.6)); cont[k] = (cont[k] || 0) + 1; } });
  Object.keys(cont).forEach(function (k) { if (cont[k] >= Math.max(4, L.length * 0.12)) col.push(k * hx * 0.6); }); if (!col.length) return;
  var esq = Math.min.apply(null, col);   // margem esquerda do texto
  L.forEach(function (l, i) {
    if (l.p.length < 2) { if (l.p.length && !/[A-Za-zÀ-ÿ0-9]{2}/.test(l.p[0].t) && l.b.x1 < esq + hx * 2 && !/^\d$/.test(l.p[0].t)) l.p = []; return; }
    while (l.p.length > 2) { var w = l.p[0], z = l.p[1], vao = z.b.x0 - w.b.x1; if (w.nota && w.num && /^\d+$/.test(w.lido || '') && w.b.x0 > esq - hx * 0.6 && vao < hx * 1.2) break;
      var fora = w.b.x1 < esq + hx * 0.25, solto = !/[A-Za-zÀ-ÿ0-9]/.test(w.t) && !/^(?:[—–•*“‘"'(\[]|\.{2,}|…)$/.test(w.t); if (!fora && !solto) break; l.p.shift(); }
    var p = l.p[0], m = !p.nota && /^["“”'‘’*«»~=_.,;:·\-]+(?=[a-zà-ÿ])/.exec(p.t); if (!m) return;
    var resto = l.p.map(function (w) { return w.t; }).join(' ').slice(m[0].length) + ' ' + (L[i + 1] ? L[i + 1].p.map(function (w) { return w.t; }).join(' ') : '');
    if (/^[“"‘']$/.test(m[0]) && /^[^“‘]*[”’"'](?![a-z])/.test(resto)) return;   // aspas que fecham adiante são de verdade
    p.t = p.t.slice(m[0].length);
  });
  pg.l = pg.l.filter(function (l) { return l.p.length; });
}

// ── Numeração das notas: o que foi lido + a sequência ───────────────────────
// Livro que chama a nota com o número entre parênteses, "(18)": em cima, miúdo; embaixo, "(18) Cf. ...". ANTES saía "() 18" e a nota não ligava.
function notasEntreParenteses(pgs) {
  var vaz = 0; pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p.forEach(function (w, i) { var z = l.p[i + 1], a = l.p[i - 1]; if (/\(\)[.,;:]*$/.test(w.t) && (z && z.nota || a && a.nota)) vaz++; }); }); }); if (vaz < 2) return;
  pgs.forEach(function (pg) { linhasEmOrdem(pg).forEach(function (l) { var w = l.p[0], m = !w.nota && /^\((\d{1,3})\)$/.exec(w.t); if (!m || l.p.length < 2 || l.b.y0 < pg.h * 0.3 || l.hx > pg.hx * pg.esc * 1.02 && !l.ca) return;
    w.nota = true; w.comeco = true; w.num = +m[1]; w.lido = m[1]; w.antes = w.t; }); });
  // ANTES: "(4) Neumann" (letra medida um pouco maior) e "6) Toward" (parêntese apagado) ficavam de fora. AGORA: entram se a nota anterior ou a seguinte está na mesma página
  // ou na vizinha
  function tem(pg, n) { return pg && pg.l.some(function (l) { return l.p[0] && l.p[0].nota && l.p[0].comeco && l.p[0].num === n; }); }
  for (var v = 0; v < 2; v++) pgs.forEach(function (pg, i) { linhasEmOrdem(pg).forEach(function (l) { var w = l.p[0], m = !w.nota && /^\(?(\d{1,3})\)$/.exec(w.t), n; if (!m || l.p.length < 2 || l.b.y0 < pg.h * 0.5 || !/^[“"]?[A-ZÀ-Þ]/.test(l.p[1].t)) return; n = +m[1];
    if (tem(pg, n) || !(tem(pg, n - 1) || tem(pg, n + 1) || tem(pgs[i - 1], n - 1) || tem(pgs[i + 1], n + 1))) return; w.nota = true; w.comeco = true; w.num = n; w.lido = m[1]; w.antes = w.t; }); });
}
// ANTES: em cópia ruim a caixa do ano ("1950") ficava só com um pedaço dele, e o resto virava uma chamada de nota: "195019". AGORA: chamada colada num número de caixa curta demais
// é pedaço do próprio número
function notasDoProprioNumero(pgs) {
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p = l.p.filter(function (w, i) { if (!w.nota || w.comeco || !i) return true; for (var j = i - 1; j > 0 && l.p[j].nota; j--); var a = l.p[j], n = (a.t.match(/\d/g) || []).length;
    return a.nota || n < 2 || a.b.x1 - a.b.x0 > l.hx * 0.5 * a.t.length || w.b.x0 > a.b.x0 + l.hx * 1.3 * a.t.length; }); }); });
}
// ANTES: "6. Da forma..." no pé da página, com o ponto lido junto, não virava nota e entrava no meio do texto. AGORA: vira, se a nota vizinha (5 ou 7) está na mesma margem
// e a entrelinha é mais apertada que a do texto (o que separa a nota de um item de lista)
function notasComPonto(pgs) {
  var b = function (l) { return (l.base[0] + l.base[1]) / 2; };
  pgs.forEach(function (pg) { var hx = pg.hx * pg.esc, L = linhasEmOrdem(pg).filter(function (l) { return l.base; }), N = L.filter(function (l) { var w = l.p[0]; return w && w.nota && w.comeco && w.num && l.b.y0 > pg.h * 0.45; }); if (!N.length) return;
    for (var v = 0; v < 3; v++) L.forEach(function (l, i) { var w = l.p[0], z = l.p[1], m = !w.nota && /^(\d{1,3})\.?$/.exec(w.t), n = m && +m[1]; if (!m || !z || !/^[“"]?[A-ZÀ-Þ]/.test(z.t) || l.b.y0 < pg.h * 0.45) return;
      if (N.some(function (o) { return o.p[0].num === n; }) || !N.some(function (o) { return (o.p[0].num === n + 1 && b(o) > b(l) || o.p[0].num === n - 1 && b(o) < b(l)) && Math.abs(o.b.x0 - l.b.x0) < hx; })) return;
      var y0 = Math.min(b(l), b(N[0])), d = [], q = L[i + 1], u = L[i - 1]; for (var k = 1; k < L.length; k++) { var g = b(L[k]) - b(L[k - 1]); if (b(L[k]) < y0 && L[k].p.length > 3 && g > hx) d.push(g); } if (d.length < 4) return; var pc = med(d);
      var perto = q && !(q.p[0].nota && q.p[0].comeco) && b(q) - b(l) > hx ? b(q) - b(l) : u && b(l) - b(u) > hx && N.some(function (o) { return b(o) <= b(u) + hx; }) ? b(l) - b(u) : 0; if (!perto || perto > pc * 0.88) return;
      w.nota = true; w.comeco = true; w.num = n; w.lido = m[1]; w.antes = w.t; N.push(l); }); });
}
// ANTES: o marcador de lista em meia-lua (◗) era lido como "D", "D)" ou "D>". AGORA: letra estreita, com vão largo depois, duas vezes ou mais na mesma margem da página = "•"
function marcadores(pgs) {
  pgs.forEach(function (pg) { var hx = pg.hx * pg.esc, C = pg.l.filter(function (l) { var w = l.p[0], z = l.p[1]; return w && z && !w.nota && !z.nota && /^(?:D[)>]?|[»›►▶◗])$/.test(w.t) && w.b.x1 - w.b.x0 < hx * 0.95 && z.b.x0 - w.b.x1 > hx * 1.7 && z.b.x0 - w.b.x1 < hx * 4; });
    C.filter(function (l) { return C.some(function (o) { return o !== l && Math.abs(o.b.x0 - l.b.x0) < hx * 0.5; }); }).forEach(function (l) { l.p[0].t = '•'; l.p[0].c = 100; delete l.p[0].t1; delete l.p[0].dv; }); });
}
function fecharParenteses(pgs) {   // "partido ().¹⁸" -> "partido.¹⁸"
  pgs.forEach(function (pg) { var larg = pg.l.map(function (l) { return l.b.x1; }).sort(function (a, b) { return b - a; })[Math.floor(pg.l.length * 0.1)] || 0; pg.l.forEach(function (l) { 
    for (var k = 1; k < l.p.length - 1; k++) { var p = l.p[k - 1], u = l.p[k + 1], r; if (!l.p[k].nota || p.nota || u.nota || !/\($/.test(p.t) || !(r = /^\)([.,;:]*)$/.exec(u.t))) continue; p.t = p.t.slice(0, -1) + r[1]; if (!p.t && l.p[k - 2] && r[1]) l.p[k - 2].t += r[1]; l.p.splice(k + 1, 1); if (!p.t || p.t === r[1]) l.p.splice(k - 1, 1); }   // "caminho” ( ¹² )."
    for (var i = l.p.length - 1; i >= 0; i--) { var w = l.p[i], z = l.p[i + 1], m; if (w.nota || !(z && z.nota) || !(m = /^(.*?)\(\)([.,;:]*)$/.exec(w.t) || /^(.*?)\(([.,;:]+)$/.exec(w.t))) continue;
    if (m[2] === ',' && l.p.slice(i + 1).every(function (q) { return q.nota; }) && pg.w - l.b.x1 > (pg.hx * pg.esc) * 8 && larg - l.b.x1 > (pg.hx * pg.esc) * 4) m[2] = '.';   // ANTES: "decisões (⁴⁸)." no fim do parágrafo saía "decisões,⁴⁸"
    var a = l.p[i - 1]; if (m[1] || !a || a.nota) { w.t = m[1] + m[2]; if (!w.t) l.p.splice(i, 1); } else { a.t += m[2]; l.p.splice(i, 1); } } }); });
}
// ANTES: em texto datilografado a aspa reta, no alto, era tomada por chamada de nota e voltava solta, depois da palavra: 'que no " Brasil'.
// AGORA: volta colada na palavra de onde saiu; sem isso, na vizinha mais perto
var SO_ASPA = /^[.,;:]?["'“”‘’]{1,3}[.,;:]?$/;
function colarAspa(l, i) {
  var w = l.p[i], a = l.p[i - 1], z = l.p[i + 1], t = w.antes, d; if (a && a.nota) a = null; if (z && z.nota) z = null; if (!a && !z) return false;
  if (a && a.b.x1 <= a.b.x0 + 2) { a.t = t.replace(/[.,;:]/g, '') + a.t; a.b = Object.assign({}, a.b, { x0: w.b.x0, x1: Math.max(w.b.x1, z ? z.b.x0 - (w.b.x1 - w.b.x0) : w.b.x1) }); l.p.splice(i, 1); return true; }   // cortada: a mancha era o começo dela
  d = !a ? 1 : !z ? -1 : /[.,;:]/.test(t) ? -1 : z.b.x0 - w.b.x1 < w.b.x0 - a.b.x1 ? 1 : -1;
  if (d > 0) { z.t = t.replace(/[.,;:]/g, '') + z.t; z.b = Object.assign({}, z.b, { x0: w.b.x0 }); } else { if (!/["”]$/.test(a.t)) a.t += t; a.b = Object.assign({}, a.b, { x1: w.b.x1 }); }
  l.p.splice(i, 1); return true;
}
function aspasDeNota(pgs) {
  var asp = 0, num = 0; function aspa(w) { return w.nota && w.num == null && SO_ASPA.test(w.antes || ''); }
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p.forEach(function (w) { if (!w.nota) return; if (aspa(w)) asp++; else if (w.num != null && !/^[º°ª]$|^\d+\.$/.test(w.antes || '')) num++; }); }); });
  var semNotas = asp >= 8 && num < asp / 4;   // o documento não tem notas: toda aspa é aspa
  // ANTES: "1. Escorço histórico…", item de ementa em letra menor, perdia o ponto e virava "¹ Escorço". AGORA: sem nenhuma nota chamada no texto da página, o número com ponto é do item
  var cham = 0; pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p.forEach(function (w, i) { if (i && w.nota && !w.comeco && w.num != null && !/^[º°ª]$/.test(w.antes || '')) cham++; }); }); });
  pgs.forEach(function (pg) { var ch = pg.l.some(function (l) { return l.p.some(function (w, i) { return i && w.nota && w.num != null && !/^[º°ª]$/.test(w.antes || ''); }); }); if (ch) return;
    if (cham > 3 && !pg.l.some(function (l) { return /^(?:SUM[ÁA]RIO|[ÍI]NDICE|CONTENTS)\W*$/i.test(l.p.map(function (w) { return w.t; }).join(' ')); })) return;   // livro com notas: na página de notas o número é da nota
    var it = []; pg.l.forEach(function (l) { var w = l.p[0]; if (w && w.nota && w.comeco && /^\d{1,2}\.$/.test(w.antes || '')) it.push(w); }); if (!it.length || Math.min.apply(null, it.map(function (w) { return w.b.y0; })) > pg.h * 0.55) return;
    if (it.length > 2) { var y0 = it[0].b.y0, y1 = it[it.length - 1].b.y0; pg.l.forEach(function (l) { var w = l.p[0]; if (w && w.nota && w.comeco && w.num != null && it.indexOf(w) < 0 && w.b.y0 >= Math.min(y0, y1) && w.b.y0 <= Math.max(y0, y1)) { w.antes = w.num + '.'; it.push(w); } }); }
    it.forEach(function (w) { w.t = w.num != null && String(w.num).indexOf(w.antes.replace('.', '')) === 0 ? w.num + '.' : w.antes; w.nota = false; }); });
  if (semNotas) pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p = l.p.filter(function (w) { return !(w.nota && w.num == null && !SO_ASPA.test(w.antes || '') && !/[A-Za-zÀ-ÿ\d]/.test(w.antes || '')); }); }); });
  // ANTES: a aspa que abre uma citação recuada (“O povo de Israel…”), lida como número de nota, virava "81 O povo de Israel". AGORA: linha na letra do texto, sem nenhuma nota chamada na página = aspa
  pgs.forEach(function (pg) { pg.cit = !pg.l.some(function (l) { return l.p.some(function (w, i) { return i && w.nota && w.num != null; }); }); });
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { for (var i = l.p.length - 1; i >= 0; i--) { var w = l.p[i], a = l.p[i - 1]; if (aspa(w) && (semNotas || pg.cit && !i && w.comeco && /["“”]/.test(w.antes) && l.p.length > 4 && l.hx > pg.hx * pg.esc * 0.89 && !l.p[1].nota && /^[A-ZÀ-Þ]/.test(l.p[1].t) || !w.comeco && /["“”]/.test(w.antes) && a && !a.nota && a.b.x1 <= a.b.x0 + 2)) colarAspa(l, i); } }); });
}
function numerarNotas(pgs) {
  function custo(q, v) { var t = q.lido || '', n = 0, s = String(v); if (q.num === v) return 0; if (q.num != null) { var u = String(q.num), dif = 0; if (u.length !== s.length) return 1.6; for (var z = 0; z < s.length; z++) if (u[z] !== s[z]) dif++; return s.length > 1 && dif === 1 ? 0.95 : 1.6; } for (var i = 0; i < t.length; i++) if (s.indexOf(t[i]) >= 0) n++; return t.length ? 1.3 - n / t.length : 0.75; }
  function resolver(evs, permitido) {   // caminho mais barato; cada evento pode ser descartado
    var M = 1; evs.forEach(function (e) { if (e.w.num) M = Math.max(M, e.w.num); }); M = Math.min(999, M + evs.length + 2);
    var est = [{ v: 0, pg: -1, c: 0, ant: null, e: null }];
    evs.forEach(function (e) {
      var nov = [];
      est.forEach(function (s) { nov.push({ v: s.v, pg: s.pg, c: s.c + (e.w.num != null ? 1.1 : 0.9), ant: s, e: null }); });
      for (var v = 1; v <= M; v++) {
        var cl = custo(e.w, v); if (cl > 1.5 || permitido && !permitido(e, v) && cl > 0.2) continue;
        if (permitido && permitido(e, v)) cl -= 0.5;
        var b = null; est.forEach(function (s) { var tr = s.v === 0 ? (v === 1 ? 0 : 0.35) : v === s.v + 1 ? 0 : v === 1 && e.pg !== s.pg ? 0.6 : v > s.v && v <= s.v + 4 ? 0.35 * (v - s.v - 1) + 0.2 : 2.2; if (!b || s.c + tr < b.c) b = { v: v, pg: e.pg, c: s.c + tr, ant: s }; });
        nov.push({ v: v, pg: e.pg, c: b.c + cl, ant: b.ant, e: e });
      }
      nov.sort(function (a, b) { return a.c - b.c; }); est = nov.slice(0, 60);
    });
    for (var s = est[0]; s; s = s.ant) if (s.e) s.e.w.val = s.v;
  }
  // "4.ª ed.", "n.º 364": o ordinal no alto não é nota
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p = l.p.filter(function (w, i) { var a = l.p[i - 1], z = l.p[i + 1]; if (!w.nota || w.comeco || !a || a.nota || !/^\.?[º°ª]$/.test(w.antes || '') || !/(?:\d|\b[nN])\.?$/.test(a.t)) return true;
    a.t = a.t.replace(/\.$/, '') + '.' + (z && (/^ed\b/i.test(z.t) || FEMININO.test(z.t)) ? 'ª' : 'º'); return false; }); }); });
  // nota de asterisco não tem número: fica o "*", em cima e embaixo. ANTES sumia
  // (no meio do texto, só se a página não tem nota numerada embaixo: um "8" borrado também é lido como "*")
  // risco a lápis depois do hífen do fim da linha ("as- *" / "sim") não é chamada: ANTES saía "assim*"
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p = l.p.filter(function (w, i) { return !(w.nota && !w.comeco && i === l.p.length - 1 && i && w.num == null && /^\*{1,3}$/.test(w.antes || '') && /[A-Za-zÀ-ÿ]-$/.test(l.p[i - 1].t)); }); }); });
  function astro(w) { return w.nota && w.num == null && !w.lido && /^\*{1,3}$/.test(w.antes || ''); }
  pgs.forEach(function (pg) { var pes = []; pg.l.forEach(function (l) { var w = l.p[0]; if (w && w.nota && w.comeco && w.b.y0 > pg.h * 0.35) pes.push(astro(w) && l.hx < pg.hx * pg.esc * 0.97); }); var numerada = pes.some(function (x) { return !x; });
    pg.l.forEach(function (l) { l.p.forEach(function (w, i) { if ((astro(w) || !w.comeco && w.nota && w.num == null && !numerada && pes.length && /^\*{1,3}$/.test(w.antes || '')) && (i === 0 && w.comeco ? l.hx < pg.hx * pg.esc * 0.97 : !numerada) && !(i && /\($/.test(l.p[i - 1].t))) { w.t = w.antes; w.nota = false; w.cola = !w.comeco; w.ok = true; w.par = pes.length > 0; } }); }); });
  var pe = [], tx = [];
  pgs.forEach(function (pg, i) { linhasEmOrdem(pg).forEach(function (l) { l.p.forEach(function (w) { if (!w.nota) return; w.val = null; (w.comeco && w.b.y0 > pg.h * 0.35 ? pe : tx).push({ w: w, pg: i, l: l }); }); }); });
  resolver(pe);
  var porPg = {}; pe.forEach(function (e) { if (e.w.val) (porPg[e.pg] = porPg[e.pg] || {})[e.w.val] = 1; });
  resolver(tx, function (e, v) { return !!(porPg[e.pg] && porPg[e.pg][v]); });
  // o que sobrou sem número não era chamada: volta o que o reconhecedor tinha lido
  // ANTES: chamada ilegível depois do ponto voltava como aspa: "that spring..”". AGORA: a aspa só volta se havia uma aberta; senão sai
  pgs.forEach(function (pg) { var ult = ''; linhasEmOrdem(pg).forEach(function (l) { l.p.forEach(function (w, i) { if (w.nota && !w.val && i && w.antes && !/[A-Za-zÀ-ÿ0-9]/.test(w.antes) && /[.,;:!?]$/.test(l.p[i - 1].t)) w.antes = ult === '“' && /[”"»]/.test(w.antes) ? '”' : ''; else if (!w.nota) { var q = w.t.match(/[“”"]|^[(\[]?[‘«]|»$/g); if (q) q = q.map(function (c) { return /[‘«]/.test(c) ? '“' : c === '»' ? '”' : c; }); if (q) ult = q[q.length - 1] === '"' ? (/^["(]/.test(w.t) ? '“' : '”') : q[q.length - 1]; } }); }); });
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { for (var i = l.p.length - 1; i >= 0; i--) { var w = l.p[i]; if (w.nota && !w.val && /["”]/.test(w.antes || '') && SO_ASPA.test(w.antes) && (i || !w.comeco)) colarAspa(l, i); } }); });
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p = l.p.filter(function (w) { if (!w.nota) return true; if (w.val) { w.t = String(w.val); return true; } if (w.antes && /[A-Za-zÀ-ÿ0-9)\]”"»]/.test(w.antes)) { w.t = w.antes; w.nota = false; w.cola = true; return true; } return false; }); }); });
}

// ── Português ───────────────────────────────────────────────────────────────
// O que só o tamanho da letra distingue (o/O, s/S) e o ordinal (º/ª): onde a frase não deixa dúvida, vale a frase.
var MIUDAS = /^(?:O|Os|Ou|Onde|Se|Ser|Sem|Seu|Sua|Seus|Suas|São|Sob|Sobre|Só|Com|Como|Contra|Cada|Um|Uma|Uns|Umas)$/;
var FEMININO = /^(?:séries?|ediç(?:ão|ões)|partes?|turmas?|reuni(?:ão|ões)|(?:re)?impress(?:ão|ões)|semanas?|fases?|etapas?|sess(?:ão|ões)|seç(?:ão|ões)|conferências?|repúblicas?|guerras?|regi(?:ão|ões)|vez|jornadas?|unidades?|câmaras?|varas?|classes?|geraç(?:ão|ões)|década|metade|tiragem|versão|leitura|aula|pessoa)\b/i;
// Trecho em outra língua dentro do livro em português (título citado, epígrafe, referência): pelas palavrinhas que só ela tem
var MARCA = { en: /^(?:the|of|and|in|to|by|with|on|from|is|are|that|this|which|was|an|at|or|its|their|his|has|were|be|it)$/, fr: /^(?:les|des|et|du|dans|est|une|pour|par|qui|sur|au|aux|avec|le|ne|pas|ce|cette|ces|il|elle|nous|sont|leur)$/, es: /^(?:el|los|las|del|y|en|una|su|sus|es|lo|con|más|como|la)$/,
  pt: /^(?:os?|as|do|da|dos|das|em|no|na|nos|nas|e|uma?|ao|aos|à|às|pelo|pela|que|com|não|é|são|seu|sua|se|mais)$/ };
function lingua(l, ant, prox) {
  function conta(v) { var n = { en: {}, fr: {}, es: {}, pt: {} }; v.forEach(function (o) { if (o) o.p.forEach(function (w) { if (w.nota) return; var t = w.t.replace(/^[“"(‘'«]+|[”").,;:?!’'»]+$/g, ''); if (t !== t.toLowerCase()) return; for (var k in n) if (MARCA[k].test(t)) n[k][t] = 1; }); }); for (var k in n) n[k] = Object.keys(n[k]).length; return n; }
  var a = conta([l]), b = conta([ant, l, prox]), m = ['en', 'fr', 'es'].sort(function (x, y) { return a[y] - a[x] || b[y] - b[x]; })[0];
  return a[m] >= 2 && a[m] > a.pt * 1.5 || a[m] >= 1 && !a.pt && b[m] >= 4 && b[m] > b.pt * 1.5 ? m : '';
}
// em linha misturada ("grande significação, como o Representation of the People Act") vale a palavrinha mais próxima
function daLingua(l, i, m) {
  function marca(q) { var w = l.p[q]; if (!w || w.nota) return ''; var t = w.t.replace(/^[“"(‘'«]+|[”").,;:?!’'»]+$/g, ''); return t !== t.toLowerCase() ? '' : MARCA.pt.test(t) && !MARCA[m].test(t) ? 'pt' : MARCA[m].test(t) ? m : ''; }
  if (/(?:ção|ções|ão|ões)[.,;:)”"]*$/.test(l.p[i].t)) return false;
  for (var d = 0; d < 7; d++) { var a = marca(i - d), b = marca(i + d); if (a === 'pt' || b === 'pt') return false; if (a || b) return true; } return true;
}
function acertarGramatica(l, ant, prox, dic) {
  l.p.forEach(function (w, i) {
    if (w.nota) return; var a = i ? l.p[i - 1] : ant && ant.p[ant.p.length - 1], z = i < l.p.length - 1 ? l.p[i + 1] : prox && prox.p[0];
    if (/^[oO]{2}$/.test(w.t)) w.t = 'o';
    if (/êê|ôô/.test(w.t)) w.t = w.t.replace('êê', 'êe').replace('ôô', 'ôo');   // "vêem", "vôo" lidos "vêêm", "vôô"
    if (/^[A-HJ-UWY-ZÀ-Þ],$/.test(w.t) && a && !a.nota && /^[“"(]?[A-ZÀ-Þ][a-zà-ÿ.]/.test(a.t) && z && !z.nota && /^[A-ZÀ-Þ][a-zà-ÿ]/.test(z.t)) w.t = w.t[0] + '.';   // "Albert O, Hirschman"
    // "portanto, E o homem": depois de vírgula, alto como quem tem acento e estreito demais para um "E"
    if (w.t === 'E' && a && /[a-zà-ÿ],$/.test(a.t) && z && /^[a-zà-ÿ]/.test(z.t) && w.b.x1 - w.b.x0 < l.hx * 1.05 && w.b.y1 - w.b.y0 > l.hx * 1.2) w.t = 'é';
    if (w.t === 'são' && z && /^(?:Paulo|Francisco|Luís|Luiz|João|José|Pedro|Bernardo|Carlos|Vicente|Gonçalo|Salvador|Leopoldo|Caetano|Sebastião)\b/.test(z.t || '') && !(a && /^(?:que|como|quem|não|eles|elas)$/i.test(a.t))) w.t = 'São';
    if (z && !z.nota && /^(?:[Pp]rofa?|[DdSs]ra?|[Cc]f)$/.test(w.t) && /^[A-ZÀ-Þ]/.test(z.t)) w.t += '.';   // o ponto some debaixo do "f"
    // "àn", "àt": em português a crase só abre "à", "às", "àquele", "àquilo"
    if (/^[“"(]?à[a-zà-ÿ]/.test(w.t) && !/^[“"(]?à(?:s(?![a-zà-ÿ])|que|qui)/.test(w.t)) w.t = w.t.replace('à', 'a');
    // cisco entre as letras lido como apóstrofo: "possibilidade’s", "contage’m"
    var ap = dic && /^([“"(]?)([A-Za-zÀ-ÿ]{4,})[’'‘]([a-zà-ÿ]{1,2})([.,;:)”"]*)$/.exec(w.t); if (ap && !(ap[3] === 's' && /^[A-ZÀ-Þ]/.test(ap[2])) && dic.conhece(ap[2] + ap[3])) w.t = ap[1] + ap[2] + ap[3] + ap[4];
    // "os país", "seus país": depois de artigo no plural são os pais; "o pais" é o país
    if (/^pa[ií]s[.,;:)”"]*$/.test(w.t) && a && !a.nota) { var pl = /^[“"(]?(?:os|aos|dos|nos|pelos|seus|meus|nossos|teus|cujos|ambos|esses|estes|dois|muitos|alguns|outros)$/i.test(a.t), sg = /^[“"(]?(?:o|ao|do|no|pelo|seu|meu|nosso|cujo|um|este|esse|deste|desse|neste|nesse|num|dum|cada|outro|todo|aquele|daquele|naquele)$/i.test(a.t); if (pl || sg) w.t = w.t.replace(/^pa[ií]s/, pl ? 'pais' : 'país'); }
    if (/^\(?\d{1,3}[ºo°]$/.test(w.t) && (z && !z.nota && FEMININO.test(z.t) || a && !a.nota && /^(?:à|da|na|uma|pela|desta|nesta|dessa|nessa|esta|essa|sua)$/i.test(a.t) && !(z && /^d[eo]$|^art/i.test(z.t)))) w.t = w.t.replace(/[ºo°]$/, 'ª');
    if (a && /^\(?\d{1,3}[ºª]$/.test(a.t) && /^[‘'][A-Za-zÀ-ÿ]+[^’']*$/.test(w.t)) w.t = w.t.slice(1);   // o "ª" contado como aspa: "1ª ‘Conferência"
    if (!i || !a || a.nota || !z || z.nota || !MIUDAS.test(w.t)) return;
    if (z.i >= 0.07 && w.b.y1 - w.b.y0 > l.hx * 1.2 && !(l.p.length > 5 && l.p.filter(function (q) { return q.i >= 0.07 || q.t.length < 3; }).length >= l.p.length * 0.8)) return;   // título de obra: "de O negro no mundo dos brancos", com o resto em itálico
    if (/^[“"(]?[a-zà-ÿ-]{1,}[,;]?$/.test(a.t) && /^[a-zà-ÿ]/.test(z.t)) { w.antesDic = w.antesDic || w.t; w.t = w.t.toLowerCase(); }
  });
}
// Digitalização ruim troca as palavras de uma ou duas letras: "o" vira "6", "os" vira "05", "a" vira "à", "de" vira "dé".
// Só mexe onde a gramática não deixa dúvida ("para à atuação", "à privilegiar", "sobre 6 período"); ruim: página de leitura difícil.
var SO_A = /^(?:para|com|sobre|entre|sob|contra|desde|perante|após|que|ou|cada|todas?|toda|ambas|são|é|foi|era)$/i, NUNCA_CRASE = /^(?:cada|partir|um|uma|ele|ela|eles|elas|esse|essa|esta|este|isso|todos|todas|todo|toda|quem|mim|si|nós|você|vocês|ser|ter|fazer|seu|seus|nenhum|nenhuma|qualquer|alguns|algumas|algum|alguma|muitos|muitas)$/i;
var SEM_ACENTO = { 'dé': 'de', 'dã': 'da', 'ná': 'na', 'ào': 'ao', 'àos': 'aos', 'dás': 'das', 'dôs': 'dos', 'pôr': '', 'nã': 'na', 'és': '' };
var ANTES_DE_NUMERO = /^(?:p|pp|pág|págs|páginas?|cap|capítulos?|dias?|notas?|n|nº|número|números|vol|volume|parte|item|itens|seção|artigo|artigos|art|arts|figura|tabela|quadro|gráfico|mapa|anexo|aos|há|tem|com|ter|turma|grupo|fase|etapa|questão|lei|decreto|sala|série)$/i;
var NAO_NOME = /^(?:de|do|da|dos|das|e|em|no|na|nos|nas|que|por|com|para|mil|milhões|bilhões|milhão|vezes|horas|anos|meses|dias|quilômetros|metros|reais|contos|vs|versus|deles|delas)$/i;
function acertarMiudas(l, ant, prox, dic, ruim) {
  function so(w) { return w && !w.nota ? w.t : ''; }
  function abriuAspa(q, i, simples) { return (ant ? ant.p : []).concat(q.p.slice(0, i)).some(function (w) { return simples ? /[‘'’]/.test(w.t) : /[“"”„]/.test(w.t); }) || simples && q.p.slice(i + 1).some(function (w) { return /[‘'’]/.test(w.t); }); }
  // "às atitudes sociais, As atitudes": o ponto miúdo lido como vírgula. Só com palavra de abrir frase, que não leva maiúscula depois de vírgula
  if (ruim && !l.ca) l.p.forEach(function (w, i) { var z = i < l.p.length - 1 ? l.p[i + 1] : prox && prox.p[0]; if (w.nota || !z || z.nota || !/[a-zà-ÿ”"’)]{2},$/.test(w.t)) return;
    if (/^(?:As?|Os|Por|Mas|Em|No|Na|Nos|Nas|Ao|Aos|Quando|Quanto|Se|Com|Para|Não|É|Então|Depois|Assim|Além|Este|Esta|Estes|Estas|Esse|Essa|Esses|Essas|Isso|Isto|Ele|Ela|Eles|Elas|Entre|Embora|Porém|Portanto|Finalmente|Inicialmente|Uma?|Hoje|Nunca|Já|Também|Desde|Como|Fui|Era|Foi|Eu|Nós|Meus?|Minhas?|Nossos?|Nossas?|Seus?|Suas?)$/.test(z.t) && !(l.p[i + 2] && /^[A-ZÀ-Þ]/.test(l.p[i + 2].t)) && !z.it) w.t = w.t.slice(0, -1) + '.'; });
  // em página boa, só com palavra que não pode vir maiúscula depois de vírgula ("situação inferior, Não tem acesso")
  if (!ruim && !l.ca) l.p.forEach(function (w, i) { var z = i < l.p.length - 1 ? l.p[i + 1] : prox && prox.p[0]; if (w.nota || !z || z.nota || !/^[a-zà-ÿ]{3,},$/.test(w.t)) return;
    if (/^(?:Não|Então|Mas|Porém|Portanto|Assim|Também|Isso|Isto|Ele|Ela|Eles|Elas|Entretanto|Está|É)$/.test(z.t) && !(l.p[i + 2] && /^[A-ZÀ-Þ]/.test(l.p[i + 2].t))) w.t = w.t.slice(0, -1) + '.'; });
  l.p.forEach(function (w, i) {
    if (w.nota || l.ca) return; var a = so(i ? l.p[i - 1] : ant && ant.p[ant.p.length - 1]), a2 = so(i > 1 ? l.p[i - 2] : null), z = so(i < l.p.length - 1 ? l.p[i + 1] : prox && prox.p[0]), zl = z.replace(/[^A-Za-zÀ-ÿ-]/g, ''), al = a.replace(/[^A-Za-zÀ-ÿ-]/g, '');
    function por(t) { w.antesDic = w.antesDic || w.t; w.t = t; w.dv = null; w.c = Math.max(w.c, 85); }
    // ANTES: "é grupo. o mulato está": o "O" itálico era lido "o". AGORA: depois de ponto, a altura da letra decide; e fala que abre com travessão começa com maiúscula
    if (w.t === 'o' && /^[a-zà-ÿ]/.test(z) && /[a-zà-ÿ0-9”"][.!?:]?[.!?”"]$/.test(a) && w.b && l.hx && w.b.y1 - w.b.y0 > l.hx * 1.2) return por('O');
    if (i === 1 && a === '—' && /^[cosvxzuw][a-zà-ÿ]*[,.]?$/.test(w.t) && ant && ant.p.length && /[.:!?]$/.test(ant.p[ant.p.length - 1].t)) return por(w.t[0].toUpperCase() + w.t.slice(1));
    // aspa que é sujeira: "37” anos", "questão de” cor", "aquilo’ que"
    if (!w.cola && !(l.p[i + 1] && (l.p[i + 1].cola || l.p[i + 1].nota)) && !/^[A-Z][”’]$/.test(w.t) && /^(?:\d+|d[eoa]s?|n[oa]s?|em|que|com|por|uma?|os?|as?|e)[”’]$/i.test(w.t) && /^[a-zà-ÿ]|^[A-ZÀ-Þ]{2}/.test(z) && !abriuAspa(l, i) || /^[a-zà-ÿ]{3,}’$/.test(w.t) && /^[a-zà-ÿ]/.test(z) && !abriuAspa(l, i, true)) return por(w.t.slice(0, -1));
    var meio = /^[a-zà-ÿ]/.test(z) && /[a-zà-ÿ,;”"]$/.test(a);   // no meio da frase
    // algarismo de um leitor, letra do outro
    if (/^[0-9]{1,2}$/.test(w.t) && /^(?:os?|as?|e|é|aos?)$/.test(w.dv || '') && meio && !/\d/.test(a + a2) && !ANTES_DE_NUMERO.test(al)) return por(w.dv);
    if (ruim && /^(?:6|05|0|65)$/.test(w.t) && meio && !/\d/.test(a + a2) && !ANTES_DE_NUMERO.test(al) && /^[a-zà-ÿ-]{4,}[,.;:]?$/.test(z) && !NAO_NOME.test(zl) && dic.conhece(zl.toLowerCase())) {
      if (w.t === '6' || w.t === '0') { if (!/s$/.test(zl)) return por('o'); } else if (w.t === '05' && /s$/.test(zl)) return por('os'); }
    if (/^(?:da|na|uma|pela|à|sua|minha|nossa|desta|nesta|dessa|nessa|um|do|no|ao|pelo|seu|meu|nosso|deste|neste|desse|nesse|grande|primeir[oa]|nov[oa])$/i.test(a)) { var mn = /^([“"(‘']?)([a-z]+)([^A-Za-zÀ-ÿ-]*)$/.exec(w.t), sb = mn && dic.substantivo(mn[2]); if (sb) return por(mn[1] + sb + mn[3]); }
    if (ruim) { var mf = /^([^A-Za-zÀ-ÿ0-9]*)([a-zà-ÿ]{5,})([^A-Za-zÀ-ÿ0-9-]*)$/.exec(w.t), viz = [al, zl].filter(function (v) { return v.length >= 2; });
      // vizinha desconhecida = trecho em outra língua ou nome: não mexe
      if (mf && !dic.conhece(mf[2]) && !w.sep && viz.length && viz.every(function (v) { return dic.conhece(v.toLowerCase()); })) { var lf = dic.corrigir(mf[2], w.c, null).t === mf[2] && dic.letraFalhada(mf[2]);   // o que a correção comum resolve fica com ela
        if (lf) return por(mf[1] + lf + mf[3]); } }
    var sa = SEM_ACENTO[w.t.toLowerCase()]; if (sa && /^[a-zà-ÿ]/.test(w.t) && z) return por(sa);
    if (!ruim) return;
    if (w.t === 'nó' && z && !/^(?:de|do|da|dos|das|que|górdio|e|em|na|no)$/i.test(zl) && !/^(?:o|um|este|esse|do|ao|no|cada|do)$/i.test(al)) return por('no');
    if (w.t === 'velo' && /^(?:a|à|ao|de|do|da|que|para|em|se|depois|antes|com)$/i.test(zl) && !/^(?:o|um|do|no)$/i.test(al)) return por('veio');
    if (w.t === 'pára' && w.c < 80 || w.t === 'pará') return por('para');
    if (/^(?:à|às)$/.test(w.t) && z) {
      var n = zl.toLowerCase(), plural = /s$/.test(n) && !/(?:ês|ás|us|is)$/.test(n);
      if (SO_A.test(al) && !(al.toLowerCase() === 'que' && /^(?:vezes|noite|tarde|época|luz)$/.test(n)) || NUNCA_CRASE.test(n) || w.t === 'à' && plural && /^[a-zà-ÿ]/.test(z) ||
        /^[a-zà-ÿ]{4,}(?:ar|er|ir)$/.test(n) && dic.conhece(n) && !/^(?:mulher|colher|qualquer)$/.test(n)) return por(w.t === 'à' ? 'a' : 'as'); }
  });
}
// hífen de fim de linha com sujeira: "amos: / tragem", "governan- / "tes", "Pare- - / ce"
// a linha seguinte de verdade: logo abaixo e na mesma coluna. ANTES valia a próxima da lista, que em página de duas colunas é a vizinha ("ime- / nos")
function linhaDeBaixo(L, i) {
  var l = L[i], p = l.p[0], u = l.p[l.p.length - 1], m = null, k = (l.hx || l.b.y1 - l.b.y0) * 5; if (!u) return null;
  L.forEach(function (o) { if (o === l || !o.p.length) return; var d = o.b.y0 - l.b.y0, z = o.p[o.p.length - 1], c = Math.min(u.b.x1, z.b.x1) - Math.max(p.b.x0, o.p[0].b.x0);
    if (d > (l.hx || 0) * 0.8 && d < k && c > Math.min(u.b.x1 - p.b.x0, z.b.x1 - o.p[0].b.x0) * 0.5 && (!m || o.b.y0 < m.b.y0)) m = o; });
  return m;
}
// linha de cima e linha de baixo de cada linha, na mesma coluna; no pé da coluna, a que vem depois na leitura (nunca a vizinha do lado)
function vizinhas(L) {
  // a última linha do parágrafo é curta e a seguinte, recuada: não se cobrem, mas começam quase no mesmo lugar
  function abaixo(l, i) { var m = linhaDeBaixo(L, i), p = l.b.x0; L.forEach(function (o) { var d = o.b.y0 - l.b.y0; if (o !== l && d > l.hx * 0.8 && d < l.hx * 5 && Math.abs(o.b.x0 - p) < l.hx * 8 && (!m || o.b.y0 < m.b.y0)) m = o; }); return m; }
  var de = L.map(function (l, i) { var m = abaixo(l, i), z = L[i + 1], y = (l.b.y0 + l.b.y1) / 2; if (m) return m; if (z && z.b.y0 > y && Math.min(z.b.x1, l.b.x1) > Math.max(z.b.x0, l.b.x0)) return z;
    if (L.some(function (o) { return o !== l && o.b.y0 > y && o.p.length > 3 && Math.min(o.b.x1, l.b.x1) - Math.max(o.b.x0, l.b.x0) > 0; })) return null;
    var topo = L.filter(function (o) { return o.b.x0 > l.b.x1 - l.hx && o.b.y0 < l.b.y0; }).sort(function (a, b) { return a.b.y0 - b.b.y0; }).slice(0, 4), parte = /[A-Za-zÀ-ÿ]-$/.test((l.p[l.p.length - 1] || {}).t || '');
    return topo.filter(function (o) { return parte ? /^[a-zà-ÿ]/.test(o.p[0].t) : o.p.length > 2; })[0] || null; }), an = L.map(function () { return null; });
  de.forEach(function (m, i) { var k = m ? L.indexOf(m) : -1, l = L[i], o = k >= 0 && an[k]; if (k < 0) return;
    if (!o || (Math.abs(o.b.y0 - l.b.y0) < l.hx ? l.b.x1 - l.b.x0 > o.b.x1 - o.b.x0 : o.b.y1 <= m.b.y1 && l.b.y0 > o.b.y0 && l.b.y0 < m.b.y0)) an[k] = l; });   // duas candidatas: a mais próxima e, na mesma altura, a mais larga
  return { an: an, de: de };
}
function hifenSujo(L, dic) {
  L.forEach(function (l, i) {
    var u = l.p[l.p.length - 1], an = l.p[l.p.length - 2], de = linhaDeBaixo(L, i), z = de && de.p[0], r; if (!u || u.nota) return;
    if (an && !an.nota && /^[-–—.,'’`´·~]$/.test(u.t) && /[A-Za-zÀ-ÿ]-$/.test(an.t)) { l.p.pop(); u = an; }
    if (!z || z.nota) return;
    if (dic && (r = /^(.*?)([A-Za-zÀ-ÿ]{2,})[:;=~*·»^]$/.exec(u.t)) && /^[a-zà-ÿ]{2,}/.test(z.t)) { var b = PONTA.exec(z.t)[2]; if (dic.conhece((r[2] + b).toLowerCase()) && !(dic.conhece(r[2].toLowerCase()) && dic.conhece(b.toLowerCase()))) u.t = r[1] + r[2] + '-'; }
    // ANTES: "experiên / cias" ficava em duas palavras quando o hífen sumia na dobra do livro. AGORA: pedaço que não é palavra e, emendado com a linha de baixo, vira palavra comum
    if (dic && /^[a-zà-ÿ]{3,}$/.test(u.t) && dic.f(u.t) === dic.MIN && !dic.conhece(u.t) && /^[a-zà-ÿ]{2,}[,.;:]?$/.test(z.t) && l.p.length > 3 && dic.f(u.t + z.t.replace(/[,.;:]$/, '')) > -5.8) u.t += '-';
    // ANTES: 'falan”- / do', 'as-*” / sim', 'verdadei!-] / ros' saíam assim. AGORA: o cisco em volta do hífen sai quando a palavra emendada existe
    if (dic && /[-–—]/.test(u.t) && !/[A-Za-zÀ-ÿ]-$/.test(u.t) && (r = /^(.*?)([A-Za-zÀ-ÿ]{2,})([^A-Za-zÀ-ÿ\d]*[-–—][^A-Za-zÀ-ÿ\d]*)[ÍÌIl]?$/.exec(u.t)) && !/^[—–]$/.test(r[3]) && /^[a-zà-ÿ]/.test(z.t) && dic.conhece((r[2] + PONTA.exec(z.t)[2].split('-')[0]).toLowerCase())) u.t = r[1] + r[2] + '-';
    if (/[a-zà-ÿ]-$/.test(u.t) && /^["“”'‘’.,·`´*~«»\/|\\]+[a-zà-ÿ]/.test(z.t) && !/^["“'‘].*["”'’]/.test(z.t)) z.t = z.t.replace(/^["“”'‘’.,·`´*~«»\/|\\]+/, '');
  });
  L.forEach(function (l, i) { if (dic && l.p.length) hifenReal(l, linhaDeBaixo(L, i), dic); });
}
// ANTES: "aplicá- / lo" virava "aplicálo" e "coisas-em- / si", "coisas-emsi": todo hífen de fim de linha era tratado como quebra.
// AGORA: quando a palavra emendada não existe e as duas metades existem, o hífen fica (pronome depois do verbo, composto já hifenizado)
var PRONOME = /^(?:se|me|te|lhes?|nos|vos|l[oa]s?)$/;
function hifenReal(l, de, dic) {
  var u = l.p[l.p.length - 1], z = de && de.p[0]; if (!u || !z || u.nota || z.nota || !/[A-Za-zÀ-ÿ]-$/.test(u.t) || !/^[a-zà-ÿ]/.test(z.t)) return;
  var esq = PONTA.exec(u.t.slice(0, -1))[2].split('-'), dir = PONTA.exec(z.t)[2].split('-'), a = esq[esq.length - 1].toLowerCase(), b = dir[0].toLowerCase();
  if (!a || !b || dic.conhece(a + b)) return; var real = false;
  if (PRONOME.test(b)) real = /^l[oa]s?$/.test(b) && /[áâêéíô]$/.test(a) || a.length >= 3 && dic.conhece(a);
  else if (esq.length > 1 || dir.length > 1) real = (a.length < 3 || dic.conhece(a)) && (b.length < 3 || dic.conhece(b));
  if (!real) return;
  u.t += z.t; u.sim = 0; de.p.shift(); if (de.p[0]) de.p[0].b = { x0: z.b.x0, y0: de.p[0].b.y0, x1: de.p[0].b.x1, y1: de.p[0].b.y1 };   // a linha continua começando na margem
}
// tira a primeira palavra da linha, que continua começando na margem
function tirarPrimeira(l) { var z = l.p.shift(); if (l.p[0]) l.p[0].b = { x0: z.b.x0, y0: l.p[0].b.y0, x1: l.p[0].b.x1, y1: l.p[0].b.y1 }; }
// "pré- Constituinte" no meio da linha, sem vão entre as duas: é uma palavra só
function colarHifen(l) {
  for (var i = l.p.length - 2; i >= 0; i--) { var a = l.p[i], z = l.p[i + 1]; if (a.nota || z.nota || !/[A-Za-zÀ-ÿ]-$/.test(a.t) || !/^[A-Za-zÀ-ÿ]/.test(z.t) || !(z.b.x0 - a.b.x1 < l.hx * 0.45)) continue;
    a.t += z.t; a.c = Math.min(a.c, z.c); a.b = { x0: a.b.x0, y0: Math.min(a.b.y0, z.b.y0), x1: z.b.x1, y1: Math.max(a.b.y1, z.b.y1) }; if (!z.sim) a.sim = 0; l.p.splice(i + 1, 1); }
}
// Referências em letra miúda: "er al." e "hups://doi org/10.1590/…"
var SOBRENOME = /^[“"(\[]?[A-ZÀ-Þ][A-ZÀ-Þ'’‘-]{2,},$/, INICIAL = /^[A-ZÀ-Þ][’']?\.(?:-?[A-ZÀ-Þ]\.)*[;,]?$/;
// Lista de referências: "NUNES, F.;" lido "NUNES, E;" (o ponto encosta no pé do F), "RAGIN, c. C.", "/n: DUARTE, J."
function acertarAutores(l, ant) {
  l.p.forEach(function (w, i) {
    if (w.nota) return; var fim = ant ? ant.p : [], a = i ? l.p[i - 1] : fim[fim.length - 1], b = i > 1 ? l.p[i - 2] : fim[fim.length - 2 + i], z = l.p[i + 1], m; if (!a || a.nota) return;
    var sob = SOBRENOME.test(a.t), ini = INICIAL.test(a.t) && b && !b.nota && (SOBRENOME.test(b.t) || INICIAL.test(b.t));
    if ((sob || ini) && (m = /^(E|F|F[Ee])([.;,]*)$/.exec(w.t)) && (w.ef || m[1].length === 1) && (m[2] || sob && z && !z.nota && INICIAL.test(z.t))) { w.t = (w.ef || m[1]) + '.' + m[2].replace(/^[.,]?/, function (q) { return q === ',' && !(z && /^[A-ZÀ-Þ][a-zà-ÿ]/.test(z.t || '')) ? ',' : ''; }).replace(/^;?/, function (q) { return q; }); return; }
    if ((ini || sob && !/^[pvntdf]/.test(w.t)) && /^[a-zç]\.[;,]?$/.test(w.t) && !(z && /^[dln]\./.test(z.t))) { w.t = w.t.toUpperCase(); return; }
    if ((sob || ini) && (m = /^(?:([ÀÁÂ])|5|s\$|\$)(\.[;,]?|;)$/.exec(w.t))) { w.t = (m[1] ? 'A' : 'S') + '.' + m[2].replace('.', ''); return; }
    if ((/^(?:[\/|\\][nru]|f[nru]|[lI1Jti][nru]|h[nr]):$/.test(w.t) || w.c < 60 && /^[^\s:]{2,3}:$/.test(w.t) && !/^(?:n|v|p|ed)/.test(w.t)) && /[.?!”"]$/.test(a.t) && z && !z.nota && /^[A-ZÀ-Þ][A-ZÀ-Þ'’-]{2,},?$/.test(z.t)) w.t = 'In:';
  });
}
function acertarReferencias(l) {
  for (var i = 0; i < l.p.length; i++) {
    var w = l.p[i], z = l.p[i + 1], m; if (w.nota) continue;
    // ANTES: o "ª" miúdo de "V. Exª" saía como asterisco, aspa, "t" ou sumia. AGORA: depois de "V." ou "S.", é sempre ele ("Ex.", com ponto, fica como está)
    // "É preciso", "É claro que" no começo da frase: ANTES o acento do E maiúsculo se perdia. AGORA: volta, porque ali "E" (conjunção) não cabe
    if (z && !z.nota && w.t === 'E' && !(i && !/[.!?:]["”»)]*$/.test(l.p[i - 1].t)) && (/^(?:preciso|necessário|possível|impossível|evidente|importante|fundamental|difícil|inegável|óbvio)$/.test(z.t) || /^(?:claro|verdade|certo)$/.test(z.t) && l.p[i + 2] && l.p[i + 2].t === 'que')) w.t = 'É';
    if (z && !z.nota && /^\W?[VS]\.$/.test(w.t) && (m = /^Ex(?:[*'’‘"”ºº°ªt9]{1,3}|,9)?(s?)([,;:.!?)]*)(?:([a-z]{3,}))?$/.exec(z.t)) && !(m[2][0] === '.' && z.t[2] === '.')) { z.t = 'Exª' + m[1] + m[2] + (m[3] ? ' ' + m[3] : ''); z.dv = null; z.ok = true; z.c = Math.max(z.c, 90); }
    if (z && !z.nota && /^[*_(]?(?:er|cr|ct|ef|et,|ez|ec)$/.test(w.t) && /^[ao4][l1If\/!][.,;:)]/.test(z.t)) { w.t = w.t.replace(/(?:er|cr|ct|ef|et,|ez|ec)$/, 'et'); z.t = z.t.replace(/^[ao4][l1If\/!]/, 'al'); }
    if ((m = /^([<(\["“]?)(h[a-z]{1,5}):([\/!|iIl;:]{1,3})(?=[a-z0-9])/.exec(w.t)) && /[\/]/.test(m[3]) && /p|u|r|ee/.test(m[2])) {
      w.t = m[1] + (/s$/.test(m[2]) ? 'https' : 'http') + '://' + w.t.slice(m[0].length);
      if (z && !z.nota && /:\/\/(?:dx\.)?doi$/.test(w.t) && /^org\//.test(z.t)) { w.t += '.' + z.t; w.b = Object.assign({}, w.b, { x1: z.b.x1 }); l.p.splice(i + 1, 1); }
    }
  }
}
// "…interesses e perspectivas," no fim do parágrafo: é o ponto, lido como vírgula. Só depois de linha cheia e antes de linha recuada com maiúscula (ou de um título)
function pontoFinal(l, an, de) {
  var w = l.p[l.p.length - 1]; if (!an || !de || !w || w.nota || !/[a-zà-ÿ0-9)”"’]{2},$/.test(w.t) || an.n < 25 || l.ca) return;
  var hx = l.hx, z = de.p[0]; if (!z || z.nota || !/^[“"(‘'—–]?[A-ZÀ-Þ0-9—–]/.test(z.t)) return;
  if (Math.abs(an.b.x0 - l.b.x0) > hx * 6 || de.b.y1 < l.b.y1) return;   // outra coluna
  var recuo = de.b.x0 - Math.min(l.b.x0, an.b.x0), curta = an.b.x1 - l.b.x1;
  if (recuo > hx * 1.1 && recuo < hx * 7 && (curta > hx * 2 || de.n > 25)) w.t = w.t.slice(0, -1) + '.';
}
var CRASE = /^(?:margem|margens|luz|sombra|guisa|espera|procura|busca|maneira|moda|deriva|beira|mesa|parte|mercê|memória|flor|venda|direita|esquerda|distância|prova|noites?|tardes?|tardinha|frente|volta|mostra|escuta|força|altura|primeira|segunda|última|vista|toa|medida|proporção|semelhança|revelia|custa|esquina|porta|cata|roda|míngua|disposição|época|hora|exceção|saída|entrada|chegada|pressa|parte|francesa|brasileira|italiana|minha|nossa|quais|qual|aquela|professora?s?|orientadora|banca|equipe|família|todas|universidade|fundação|coordena\w+|diretora|colegas?|amigas?|mãe|memoria|pergunta|medição|meia-noite)$/i;
// Máquina de escrever de letra inclinada (processos dos anos 80): o "i" sai "t", o "e" sai "c". ANTES: "tdentificadas", "rurats", "Comarea".
// AGORA: palavra que não existe, a uma ou duas dessas trocas de uma só palavra conhecida ou já lida no mesmo documento, vira a certa
function letraTorta(pgs, dic) {
  var PAR = [['t', 'i'], ['c', 'e'], ['e', 'c'], ['l', 'i'], ['i', 'l'], ['l', 't'], ['s', 'z'], ['z', 's'], ['a', 'o'], ['o', 'a'], ['n', 'r'], ['r', 'n'], ['c', 's'], ['e', 's'], ['f', 'j'], ['i', 't'], ['a', 'u'], ['q', 'a']], v = new Map(), feitas = 0;
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p.forEach(function (w) { if (!w.nota) { var k = miolo(w.t).toLowerCase(); v.set(k, (v.get(k) || 0) + 1); } }); }); });
  function nota(c) { var x = dic.f(c); if (!(x > dic.MIN)) { var a = dic.acentuar(c); if (a) { c = a; x = dic.f(a) - 0.4; } } if (!(x > dic.MIN) && (v.get(c) || 0) >= 3) x = -6.2; return x > dic.MIN ? [c, x] : null; }
  function achar(w) { var ach = {}; function passo(u, n) { PAR.forEach(function (t, q) { var i = -1; while ((i = u.indexOf(t[0], i + 1)) >= 0) { var c = u.slice(0, i) + t[1] + u.slice(i + 1), r = nota(c), pen = (n - 1) * 1.6 + (q < 6 ? 0 : 0.8); if (r) { if (!(ach[r[0]] >= r[1] - pen)) ach[r[0]] = r[1] - pen; } else if (n < 2 && w.length >= 5 && q < 6) passo(c, 2); } }); }
    passo(w, 1); var o = Object.keys(ach).sort(function (a, b) { return ach[b] - ach[a]; }); return o.length && ach[o[0]] > -7 && (!o[1] || ach[o[0]] - ach[o[1]] > 0.9) ? o[0] : null; }
  pgs.forEach(function (pg) { pg.l.forEach(function (l, li) { l.p.forEach(function (w, i) { if (w.nota || i === l.p.length - 1 && /-$/.test(w.t)) return; var m = PONTA.exec(w.t); if (!m || !/^[A-ZÀ-Þ]?[a-zà-ÿ]{2,}$/.test(m[2]) || m[2].length < 4) return; var k = m[2].toLowerCase(); if (dic.conhece(k) || dic.acentuar(k) || (v.get(k) || 0) >= 3 || !i && li && /[A-Za-zÀ-ÿ]-$/.test((pg.l[li - 1].p[pg.l[li - 1].p.length - 1] || { t: '' }).t)) return;
    var r = achar(k); if (!r) return; w.antesDic = w.t; w.t = m[1] + dic.comoEra(m[2], r) + m[3]; w.ok = true; feitas++; }); }); });
  return feitas;
}
function corrigirTexto(pgs, dic) {
  var livro = new Map(), feitas = 0;
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p.forEach(function (w) { if (w.nota) return; var m = PONTA.exec(w.t); if (m && LETRAS.test(m[2]) && w.c > 85) { var k = m[2].toLowerCase(); livro.set(k, (livro.get(k) || 0) + 1); } }); }); });
  pgs.forEach(function (pg) {
    var L = linhasEmOrdem(pg);
    hifenSujo(L, dic); L = L.filter(function (l) { return l.p.length; }); pg.l = pg.l.filter(function (l) { return l.p.length; });
    L.forEach(colarHifen);
    // ANTES: em página de duas colunas a "linha de baixo" era a da outra coluna: "técni-" + "de" virava "dê", e a frase vizinha errada decidia crase e maiúscula
    var V = vizinhas(L);
    var cur = 0, fra = 0; if (dic) L.forEach(function (l) { l.p.forEach(function (w) { if (!w.nota && /^[a-zà-ÿ]{1,3}$/.test(w.t)) { cur++; if (w.c < 91) fra++; } }); }); var ruim = cur > 40 && fra / cur > 0.025;
    L.forEach(function (l, li) {
      // versalete lido com letras trocadas ("Um MunDO"): se a linha é quase toda maiúscula, fica toda
      var lt = l.p.map(function (w) { return w.nota ? '' : w.t; }).join('').replace(/[^A-Za-zÀ-ÿ]/g, ''), mai = lt.replace(/[^A-ZÀ-Þ]/g, '').length;
      if (lt.length >= 6 && mai / lt.length > 0.6 && mai < lt.length) l.p.forEach(function (w) { if (!w.nota) w.t = w.t.toUpperCase(); });
      // ANTES: "SasiSUS" virava "SASISUS". AGORA: lida igual pelos dois leitores, fica como está
      else l.p.forEach(function (w) { if (!w.nota && w.c < 98 && !/SciELO/.test(w.t) && /^[«"“(]*[A-ZÀ-Þ][a-zà-ÿ]*[a-zà-ÿ][A-ZÀ-Þ]{2,}/.test(w.t)) w.t = w.t.toUpperCase(); });
      if (l.p.length > 1 && /^[.,'`·:]$/.test(l.p[0].t) && !l.p[0].nota) l.p.shift();   // cisco no começo da linha
      // título em versalete: o "A" grande saía "À" ("À INVENCIBILIDADE DOS MODERNOS"); a crase só fica nas locuções que começam assim
      if (dic && l.p.length > 1 && l.p[0].t === 'À' && lt.length >= 6 && mai / lt.length > 0.6 && !/^(?:margem|margens|luz|sombra|guisa|espera|procura|busca|maneira|moda|deriva|beira|mesa|parte|mercê|memória|flor|venda|direita|esquerda|distância|prova|noite|tarde|frente|volta|mostra|escuta|força|altura|primeira|última|vista|toa|medida|semelhança|revelia|custa|esquina|porta|cata|roda|míngua|disposição|conquista|francesa|brasileira|italiana|minha|sua|nossa|memoria)$/i.test(miolo(l.p[1].t))) l.p[0].t = 'A';
      // ANTES: "À questão consistia…", no começo da frase, por um cisco em cima do A. AGORA: em minúscula, só as locuções e as dedicatórias começam com crase
      if (dic) l.p.forEach(function (w, i) { var z = l.p[i + 1], a = i ? l.p[i - 1] : V.an[li] && V.an[li].p[V.an[li].p.length - 1]; if (w.t === 'À' && z && !z.nota && /^[a-zà-ÿ]{4,}/.test(z.t) && (!a || a.nota || /[.!?]["”’)]*$/.test(a.t)) && !CRASE.test(miolo(z.t)) && dic.conhece(miolo(z.t))) w.t = 'A'; });
      // ANTES: em trecho francês sumia o apóstrofo miúdo ("sest", "cest", "quils"). AGORA: só com outras palavras francesas na mesma linha
      var fr = {}; l.p.forEach(function (w) { var m = !w.nota && w.t.toLowerCase().replace(/^["“(]+|["”).,;:?!]+$/g, ''); if (m && /^(?:les|des|est|une|dans|du|qui|pas|être|cette|ces|comme|sur|pour|aux|avec|ne|il|ils|elle|nous|et|le|un|leur|donc|son|sont)$/.test(m)) fr[m] = 1; });
      if (Object.keys(fr).length >= 2) l.p.forEach(function (w) { if (!w.nota) w.t = w.t.replace(/^(["“(]?)([csnCSN])(est|était|en|ai|y|a)(?=[.,;:?!”")]*$)/, function (t, q, c, r) { return /^(?:s(?:en|ai|a|y)|c(?:ai|a|en)|na)$/i.test(c + r) ? t : q + c + "'" + r; }).replace(/^(["“(]?[qQ]u)(ils?|elles?|une?|on)(?=[.,;:?!”")]*$)/, function (t, q, r) { return /^qu(?:elles?|on)$/i.test(t) ? t : q + "'" + r; }).replace(/^(["“(]?[dD])(un|une)(?=[.,;:?!”")]*$)/, "$1'$2").replace(/^(["“(]?[jJ])(ai|en)(?=[.,;:?!”")]*$)/, "$1'$2"); });
      // ANTES: citação em inglês, francês ou espanhol passava pela correção de português: "dirigé" virava "dirige", "Area Files", "Área Files". AGORA: fica como foi lida;
      // em inglês sai o acento que o leitor de português inventa ("aspiratiónal")
      var li2 = dic ? lingua(l, V.an[li], V.de[li]) : ''; if (li2 === 'en') l.p.forEach(function (w, i) { if (!w.nota && daLingua(l, i, li2) && /^[“"(‘']*[a-zà-ÿ]/.test(w.t) && !/^\W*(?:caf|clich|prot[ée]g|expos|r[ée]sum|na[ïi]v|vis-)/.test(w.t)) w.t = w.t.replace(/[áàâã]/g, 'a').replace(/[éèê]/g, 'e').replace(/í/g, 'i').replace(/[óôõ]/g, 'o').replace(/ú/g, 'u'); });
      if (dic && !li2) acertarMiudas(l, V.an[li], V.de[li], dic, ruim);
      if (dic) pontoFinal(l, V.an[li], V.de[li]);
      acertarReferencias(l); acertarAutores(l, V.an[li]);
      acertarGramatica(l, V.an[li], V.de[li], dic);
      for (var i = 0; i < l.p.length; i++) {
        var w = l.p[i]; if (w.nota) continue;
        w.t = w.t.replace(/^([("“']?)l(?=[bcdfgjkmnpqrstvxz][a-zà-ÿ]{2})/, '$1I').replace(/^\(Euvre/, 'Œuvre').replace(/^(\(?)esegs\b/, '$1e segs').replace(/^(TABELA|QUADRO|GRÁFICO|FIGURA|MAPA)([IVXLC]+|\d+)$/, '$1 $2').replace(/[—–-]{2,}/g, '—').replace(/^\.\.$/, '...').replace(/''/g, '"');
        // palavra partida no fim da linha: decide olhando a palavra inteira
        var prox = i === l.p.length - 1 && /[A-Za-zÀ-ÿ]-$/.test(w.t) && V.de[li] && V.de[li].p[0];
        if (prox && !prox.nota && /^[a-zà-ÿ]/.test(prox.t)) {
          var a = PONTA.exec(w.t.slice(0, -1)), b = PONTA.exec(prox.t);
          if (LETRAS.test(a[2]) && LETRAS.test(b[2])) {
            var r = !dic ? { t: a[2] + b[2], ok: true } : dic.corrigir(a[2] + b[2], Math.min(w.c, prox.c), livro);
            if (r.t !== a[2] + b[2] && r.t.length === (a[2] + b[2]).length && !r.sep) { w.t = a[1] + r.t.slice(0, a[2].length) + '-'; prox.t = b[1] + r.t.slice(a[2].length) + b[3]; feitas++; }
            w.ok = prox.ok = r.ok; prox.meia = true; continue;
          }
        }
        if (w.meia) continue;
        var partes = w.t.split(/([-—–\/](?=[A-Za-zÀ-ÿ]))/), mudou = false, ok = true;
        if (/^\S+[,;:.)][A-Za-zÀ-ÿ]{2,}$/.test(w.t) && !/^\([A-Za-zÀ-ÿ]{1,4}\)/.test(w.t) && !/[@\d]|www|http|\..*\./.test(w.t)) { // "correlativamente,de"
          w.t = w.t.replace(/([a-zà-ÿ)][,;:)])([A-Za-zÀ-ÿ]{2,})$/, '$1 $2').replace(/([a-zà-ÿ]{3,}\.)([A-ZÀ-Þ][a-zà-ÿ]+)$/, '$1 $2'); partes = w.t.split(/([\s\-—–\/])/); }
        for (var k = 0; k < partes.length; k += 2) {
          var m = PONTA.exec(partes[k]); if (!m || !m[2] || !LETRAS.test(m[2])) { if (m && m[2] && /[A-Za-zÀ-ÿ]/.test(m[2]) && /\d/.test(m[2])) ok = false; continue; }
          if (m[2] === 'eo' && !li2 && dic) { partes[k] = m[1] + 'e o' + m[3]; mudou = true; continue; }
          if (m[2].length < 3) continue;
          // sigla e nome próprio no meio da frase: não mexe
          var sigla = m[2].length > 1 && m[2] === m[2].toUpperCase(), nome = !sigla && /^[A-ZÀ-Þ]/.test(m[2]) && i > 0 && !/[.!?:]["”»]?$/.test(l.p[i - 1].t);
          if (/^-/.test(partes[k + 1] || '') && /^(?:l[oa]s?|n[oa]s?|se|lhes?|me|te|vos)\b/.test(partes[k + 2] || '') && /[áêéíô]$/.test(m[2])) continue;   // continuá-lo
          if (!dic) continue;
          if (li2 && w.c >= 85 && daLingua(l, i, li2)) continue;
          var gru = !li2 && !sigla && !nome && !w.nota && !(livro.get(m[2].toLowerCase()) >= 3) && dic.colada(m[2]); if (gru) { partes[k] = m[1] + gru.join(' ') + m[3]; mudou = true; continue; }
          var x = dic.corrigir(m[2], w.c, livro);
          if (x.t !== m[2] && !((sigla && l.p.length > 3 || nome) && (x.sep && !x.livro || x.troca && !(nome && w.c < 92 && dic.f(x.t.toLowerCase()) > -5.3)))) { partes[k] = m[1] + x.t + m[3]; mudou = true; }
          if (!x.ok) ok = false;
        }
        if (mudou) { w.antesDic = w.t; w.t = partes.join(''); feitas++; }
        w.ok = ok;
      }
    });
  });
  return feitas;
}

// ── Tamanho da letra, estilo e margens ──────────────────────────────────────
// ANTES: a letra itálica, que é mais baixa que a reta no mesmo tamanho, passava por letra menor; em livro com muita entrevista em itálico o texto reto virava "letra grande"
// e saía um parágrafo por linha. AGORA: mede nas páginas que têm as duas e desconta a diferença
function inclinada(l) { var n = 0, t = 0; l.p.forEach(function (w) { if (w.t.length < 4 || w.i == null) return; t++; if (w.i >= 0.13) n++; }); return t >= 2 && n >= t * 0.7; }
function razaoItalico(pgs) {
  var R = [], N = 0; pgs.forEach(function (pg) { var a = [], b = []; pg.l.forEach(function (l) { if (l.ca || l.p.length < 5) return; if (inclinada(l)) a.push(l.hx); else if (!l.p.some(function (w) { return w.t.length > 3 && w.i >= 0.13; })) b.push(l.hx); }); N += a.length; if (a.length >= 4 && b.length >= 3) R.push(med(b) / med(a)); });
  var r = R.length ? med(R) : 1; return N >= 8 && r > 1.05 && r < 1.22 ? r : 1;
}
// a linha logo acima de cada uma, na mesma coluna
function acimaDe(L, hx) { var y = function (l) { return (l.base[0] + l.base[1]) / 2; };
  return L.map(function (l) { var c = null; L.forEach(function (o) { if (o === l || y(o) >= y(l) - hx * 0.8 || Math.min(o.b.x1, l.b.x1) - Math.max(o.b.x0, l.b.x0) < hx * 2) return; if (!c || y(o) > y(c)) c = o; }); return c; }); }
// A letra não muda de tamanho no meio da frase. ANTES: em livro de duas colunas a altura de uma linha ou outra era medida pelas letras altas ("tionamento da Sociedade brasi-" saía
// 40% maior) e ela virava citação solta fora do lugar; e a xerox que encolhe no pé da folha fazia o fim da página virar nota de rodapé. AGORA: linhas que continuam a mesma frase,
// na mesma coluna e entrelinha, têm uma letra só (a do texto, se alguma delas a tem); e o resto do pé da folha, medido junto, acompanha
function umaLetraPorFrase(pg, corpo) {
  var L = linhasEmOrdem(pg), hx = pg.hx * pg.esc, y = function (l) { return (l.base[0] + l.base[1]) / 2; };
  var cima = acimaDe(L, hx), ps = []; L.forEach(function (l, i) { if (cima[i] && l.n > 15 && cima[i].n > 15) ps.push(y(l) - y(cima[i])); }); var passo = med(ps); if (!passo) return;
  var regular = function (l, a) { return Math.abs(y(l) - y(a) - passo) < passo * 0.2; };
  var de = L.map(function (l, i) { return i; }), raiz_ = function (i) { while (de[i] !== i) i = de[i]; return i; };
  L.forEach(function (l, i) { var a = cima[i]; if (!a || l.ca || a.ca || !regular(l, a)) return; var u = a.p[a.p.length - 1], p = l.p[0]; if (u.nota || p.nota || !/[a-zà-ÿ],?$|[a-zà-ÿ]-$/.test(u.t) || !/^[a-zà-ÿ]/.test(p.t)) return;
    var k = L.indexOf(a), aa = cima[k], recuo = a.b.x0 - l.b.x0; if (recuo < -hx || recuo > hx * 6 || recuo > hx && aa && Math.abs(aa.b.x0 - a.b.x0) < hx) return;   // só a 1ª linha do parágrafo pode estar recuada; citação recuada tem letra própria
    de[raiz_(i)] = raiz_(k); });
  var C = {}; L.forEach(function (l, i) { var r = raiz_(i); (C[r] = C[r] || []).push(l); });
  Object.keys(C).forEach(function (r) { var c = C[r], n = 0, peso = {}, m = 0, f = 0; if (c.length < 2 || !c.some(function (l) { return l.fs !== c[0].fs; })) return;
    c.forEach(function (l) { if (l.fs === corpo) n++; peso[l.fs] = (peso[l.fs] || 0) + l.n; }); Object.keys(peso).forEach(function (q) { if (peso[q] > m) { m = peso[q]; f = +q; } });
    if (n >= 2 || n >= c.length * 0.25) f = corpo;
    c.forEach(function (l) { if (l.fs === f) return; var era = l.fs, T = l.turma; l.fs = f; if (f !== corpo || era >= corpo || era < corpo * 0.8 || !T || T.length < 3) return;
      var vai = [l]; T.slice().sort(function (a, b) { return y(a) - y(b); }).forEach(function (q) { var i = L.indexOf(q), a = cima[i];   // desce linha a linha e para no primeiro vão grande: depois dele pode ser nota de verdade
        if (i < 0 || q === l || q.ca || !a || y(q) <= y(l) || q.p[0].nota || vai.indexOf(a) < 0 || !regular(q, a) && !(y(q) - y(a) < passo * 1.45 && y(q) > y(a) + passo && /^[A-ZÀ-Þ]/.test(q.p[0].t)) || q.fs !== era && q.fs !== corpo) return; vai.push(q); q.fs = corpo; }); }); });
}
function medidas(pgs, torto) {
  var pesos = {}, corpo = 10, razao = torto ? 1 : razaoItalico(pgs);
  pgs.forEach(function (pg) {
    var k = pg.pt / pg.esc; // pontos por px da página pronta
    pg.l.forEach(function (l) { l.fs = l.hx * k / 0.455 * (inclinada(l) ? razao : 1); l.n = l.p.reduce(function (s, w) { return s + w.t.length; }, 0); });
    // vizinhas de tamanho parecido ficam iguais (a medida letra a letra oscila ±5%)
    var L = pg.l.slice().sort(function (a, b) { return a.b.y1 - b.b.y1; }), i = 0;
    while (i < L.length) { var j = i + 1, g = [L[i]], cx = L[i].ca;
      while (j < L.length && Math.abs(L[j].fs - med(g.map(function (q) { return q.fs; }))) < L[j].fs * 0.09 && !L[j].ca === !cx) g.push(L[j++]);
      var tot = [], m; g.forEach(function (q) { for (var z = 0; z < Math.min(60, q.n); z += 6) tot.push(q.fs); }); m = med(tot.length ? tot : g.map(function (q) { return q.fs; }));
      g.forEach(function (q) { q.fs = m; q.grupo = g.length; q.turma = g; }); i = j; }
    pg.l.forEach(function (l) { if (!l.ca) { var q = Math.round(l.fs * 2) / 2; pesos[q] = (pesos[q] || 0) + l.n; } });
  });
  var best = 0; Object.keys(pesos).forEach(function (q) { var v = pesos[q] + (pesos[+q + 0.5] || 0) * 0.6 + (pesos[+q - 0.5] || 0) * 0.6; if (v > best) { best = v; corpo = +q; } });
  pgs.forEach(function (pg) {
    // tamanho do corpo nesta página (a ampliação da xerox muda de folha para folha)
    var v = []; pg.l.forEach(function (l) { if (!l.ca && Math.abs(l.fs / corpo - 1) < 0.14) for (var z = 0; z < l.n; z += 10) v.push(l.fs); });
    var c = v.length > 20 ? med(v) : corpo;
    pg.l.forEach(function (l) { var r = l.fs / c; l.fs = Math.abs(r - 1) < 0.075 || l.ca && r > 0.8 && r < 1.12 ? corpo : Math.round(corpo * r * 2) / 2; });
    // espessura do traço: comparada com a da própria página (uma folha sai mais escura que a outra na xerox)
    var tp = []; pg.l.forEach(function (l) { l.p.forEach(function (w) { if (w.n && w.t.length > 3) tp.push(w.n * l.hx / l.fs); }); }); tp.sort(function (a, b) { return a - b; });
    var t50 = pg.t50 = tp[tp.length >> 1] || 1, t75 = tp[Math.floor(tp.length * 0.75)] || t50; pg.traco = Math.max(t50 * 1.27, t50 + (t75 - t50) * 3.6);
    var acima = 0, solto = 0; pg.l.forEach(function (l) { var n = l.p.filter(function (w) { return w.t.length > 3 && w.n * l.hx / l.fs > pg.traco; }).length; if (n && n < l.p.length * 0.5) solto++; acima += n; });
    if (solto > pg.l.length * 0.2) pg.traco = 1e9;   // escuro aqui e ali na página toda: é toner, não negrito
  });
  pgs.forEach(function (pg) {
    var L = pg.l.slice().sort(function (a, b) { return a.b.y1 - b.b.y1; }), ini = -1;
    L.forEach(function (l, i) { if (ini < 0 && l.p[0] && l.p[0].nota && l.p[0].comeco && l.b.y0 > pg.h * 0.35) ini = i; });
    if (ini < 0) return; var N = L.slice(ini).filter(function (l) { return !(l.p.length === 1 && /^\d{1,4}$/.test(l.p[0].t)); }), v = [];
    N.forEach(function (l) { for (var z = 0; z < l.n; z += 8) v.push(l.fs); }); var f = med(v);
    // ANTES: nota na letra do texto (revista antiga) saía partida, uma linha em cada parágrafo. AGORA: entrelinha mais apertada que a do texto também diz que é nota
    var lado = 0; for (var q = 1; q < L.length; q++) if (L[q].b.x0 > L[q - 1].b.x1 || L[q].b.x1 < L[q - 1].b.x0) lado++;   // duas colunas: a entrelinha não se mede assim
    if (f >= corpo * 0.96 && lado < L.length * 0.2) { var pas = function (S) { var d = []; for (var i = 1; i < S.length; i++) { var g = (S[i].base[0] + S[i].base[1] - S[i - 1].base[0] - S[i - 1].base[1]) / 2; if (g > pg.hx * pg.esc) d.push(g); } return d.length ? med(d) : 0; }, cima = L.slice(0, ini).filter(function (l) { return l.n > 25; }), pc = pas(cima), pn = pas(N), vao = ini ? (L[ini].base[0] + L[ini].base[1] - L[ini - 1].base[0] - L[ini - 1].base[1]) / 2 : 0;
      if (cima.length >= 5 && pc && L[ini].b.y0 > pg.h * 0.45 && (N.length > 1 && pn < pc * 0.88 || N.length === 1 && vao > pc * 1.35 && L[ini].b.y0 > pg.h * 0.7)) f = Math.round(corpo * 0.85 * 2) / 2; }
    if (f && f < corpo) N.forEach(function (l) { l.fs = f; });
  });
  // ANTES: citação datilografada saía uma linha em cada bloco, porque a altura medida varia de linha para linha. AGORA: máquina de escrever tem um tamanho só; e linha entre duas
  // iguais, na mesma margem e entrelinha, tem a letra delas
  if (torto) pgs.forEach(function (pg) { pg.l.forEach(function (l) { if (l.fs > corpo * 0.75 && l.fs < corpo * 1.4) l.fs = corpo; }); });
  if (!torto) pgs.forEach(function (pg) { umaLetraPorFrase(pg, corpo); });
  pgs.forEach(function (pg) { var L = pg.l.filter(function (l) { return l.n > 25; }).sort(function (a, b) { return a.base[0] - b.base[0]; }), y = function (l) { return (l.base[0] + l.base[1]) / 2; }, hx = pg.hx * pg.esc;
    for (var i = 1; i < L.length - 1; i++) { var a = L[i - 1], l = L[i], z = L[i + 1], g = y(l) - y(a), h = y(z) - y(l); if (l.fs !== a.fs && a.fs === z.fs && l.fs / a.fs > 0.84 && l.fs / a.fs < 1.22 && !l.ca && Math.abs(l.b.x0 - z.b.x0) < hx && Math.abs(l.b.x1 - a.b.x1) < hx * 3 && g > hx && Math.abs(g - h) < g * 0.2) l.fs = a.fs;
      // linha riscada a lápis no meio do parágrafo mede bem mais alta ("it por- / trays the hegemony"): ANTES saía do parágrafo. AGORA: mesma largura das vizinhas e frase que continua = mesma letra
      else if (l.fs !== a.fs && a.fs === z.fs && l.fs / a.fs > 0.7 && l.fs / a.fs < 1.6 && !l.ca && !l.tit && l.n > 35 && a.n > 35 && Math.abs(l.b.x0 - z.b.x0) < hx * 1.2 && Math.abs(l.b.x1 - a.b.x1) < hx * 1.2 && Math.abs(l.b.x1 - z.b.x1) < hx * 3 && /^[a-zà-ÿ]/.test(l.p[0].t) && (/^[a-zà-ÿ]/.test(z.p[0].t) || /[A-Za-zÀ-ÿ]-$/.test(a.p[a.p.length - 1].t))) l.fs = a.fs; } });
  // ANTES: a última linha do parágrafo, com uma palavra só ("turais."), media maior e abria outro parágrafo. AGORA: continua a frase de cima, na mesma entrelinha, tem a letra dela
  pgs.forEach(function (pg) { var L = linhasEmOrdem(pg), b = function (l) { return (l.base[0] + l.base[1]) / 2; }, d = []; for (var i = 1; i < L.length; i++) if (L[i].n > 25 && L[i - 1].n > 25) d.push(b(L[i]) - b(L[i - 1])); var pc = med(d); if (!pc) return;
    for (var k = 1; k < L.length; k++) { var l = L[k], a = null; if (l.n > 25) continue; L.forEach(function (o) { if (b(o) < b(l) - pc * 0.5 && o.b.x0 < l.b.x1 && o.b.x1 > l.b.x0 && (!a || b(o) > b(a))) a = o; }); if (!a) continue; var g = b(l) - b(a), u = a.p[a.p.length - 1], hx = pg.hx * pg.esc; if (l.n > 25 || l.fs === a.fs || a.n < 25 || g <= 0 || g > pc * 1.25 || l.fs / a.fs > 1.4 || l.fs / a.fs < 0.7 || !u || u.nota || !/[a-zà-ÿ,-]$/.test(u.t) || a.b.x1 - a.b.x0 < l.b.x1 - l.b.x0 + hx * 3 || l.b.x0 > a.b.x0 + hx || l.p[0].nota) continue; l.fs = a.fs; } });
  return { corpo: corpo };
}
function estilos(pg, M) {
  pg.l.forEach(function (l) {
    var ns = l.p.filter(function (w) { return !w.nota; });
    ns.forEach(function (w) {
      var let_ = w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length;
      w.it = let_ >= 3 ? w.i >= 0.15 && w.g >= 1.12 : let_ === 2 ? w.i >= 0.19 && w.g >= 1.2 : false;
      w.talvez = let_ < 5 && w.i >= 0.1 && w.g > 1.03;
      w.ng = let_ >= 3 && w.n * l.hx / l.fs > pg.traco;
    });
    // palavra curta encostada em itálico acompanha
    ns.forEach(function (w, i) { var a = ns[i - 1], b = ns[i + 1], n = w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length;
      if (!w.it && n < 4 && (a && a.it && !/[.;:]$/.test(a.t) && b && b.it || w.talvez && (a && a.it && !/[,.;:]$/.test(a.t) || b && b.it))) w.it2 = true; });
    ns.forEach(function (w) { if (w.it2) w.it = true; });
    // palavra um pouco menos inclinada entre itálicos (maiúscula e "o" medem pouco)
    for (var v = 0; v < 2; v++) ns.forEach(function (w, i) { var a = ns[i - 1], b = ns[i + 1]; if (w.it || !(w.i >= 0.07) || /^[“"(]/.test(w.t)) return; if (a && a.it && !/[.;:)”"]$/.test(a.t) || b && b.it && !/[.,;:)”"]$/.test(w.t)) w.it = true; });
    // negrito só quando é a linha toda (título): no meio da frase, palavra mais escura quase sempre é toner
    var nl = ns.filter(function (w) { return w.t.length > 3; }), nb = nl.filter(function (w) { return w.ng; }).length, tudo = nl.length && nb >= nl.length * 0.6;
    ns.forEach(function (w) { w.ng = !!tudo; });
  });
  // trecho longo em itálico (entrevista, citação): a palavra que mediu pouco no meio dele não quebra o itálico em pedaços
  function letras(w) { return w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length; }
  var L = pg.l.filter(function (l) { return l.p.length; }), parte = L.map(function (l) { var t = 0, n = 0; l.p.forEach(function (w) { if (w.nota) return; var k = letras(w); if (k < 3) return; t += k; if (w.it) n += k; }); return t >= 14 ? n / t : -1; });
  L.forEach(function (l, i) {
    if (parte[i] < 0.6) return; var ns = l.p.filter(function (w) { return !w.nota; });
    for (var k = 0; k < ns.length; k++) { if (ns[k].it) continue; var z = k; while (z + 1 < ns.length && !ns[z + 1].it) z++;
      var trecho = ns.slice(k, z + 1), reto = trecho.some(function (w) { return letras(w) >= 5 && w.i < 0.04; }), ini = k === 0, fim = z === ns.length - 1;
      if (!reto && trecho.length <= 4 && (!ini || parte[i - 1] >= 0.6 || trecho.length === 1 && letras(trecho[0]) < 3) && (!fim || parte[i + 1] >= 0.6 || trecho.length === 1 && letras(trecho[0]) < 4)) trecho.forEach(function (w) { w.it = true; });
      k = z; }
  });
  // ANTES: palavra partida no fim da linha saía metade em itálico e metade reta, e não voltava a juntar ("com- _binazione_"). AGORA: as duas metades têm o estilo da maior
  L.forEach(function (l, i) { var w = l.p[l.p.length - 1], z, q; if (w.nota || !/[A-Za-zÀ-ÿ]-$/.test(w.t) || !(z = linhaDeBaixo(L, i))) return; q = z.p[0]; if (q.nota || !/^[a-zà-ÿ]/.test(q.t) || !q.it === !w.it) return; if (letras(q) > letras(w)) w.it = !!q.it; else q.it = !!w.it; });
}
// margem esquerda reta: desconta o quanto o começo das linhas escorrega de cima a baixo
function margem(pg) {
  var L = pg.l.filter(function (l) { return l.n > 25; }); if (L.length < 8) return function () { return 0; };
  var pts = L.map(function (l) { return { y: l.b.y1, x: l.p[0].b.x0 }; }), a = 0, b = Math.min.apply(null, pts.map(function (p) { return p.x; })), hx = pg.hx * pg.esc, best = -1;
  for (var i = 0; i < pts.length; i++) for (var j = i + 4; j < pts.length; j++) { var dy = pts[j].y - pts[i].y; if (dy < hx * 12) continue;
    var s = (pts[j].x - pts[i].x) / dy; if (Math.abs(s) > 0.06) continue; var n = 0, fora = 0; pts.forEach(function (p) { var r = p.x - (pts[i].x + s * (p.y - pts[i].y)); if (Math.abs(r) < hx * 0.35) n++; else if (r < -hx * 0.35) fora++; });
    if (n - fora * 1.5 > best) { best = n - fora * 1.5; a = s; b = pts[i].x - s * pts[i].y; } }
  if (best < Math.max(5, pts.length * 0.35)) return function () { return 0; };
  var meio = pg.h / 2; return function (y) { return a * (y - meio); };
}

// ── Tabelas, figuras e páginas deitadas: viram imagem ───────────────────────
function lixo(l, dic) {   // linha que não é texto: palavras que não existem e nota baixa
  var n = 0, ok = 0, c = 0; l.p.forEach(function (w) { c += w.c; (w.t.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).forEach(function (p) { n++; if (dic && dic.conhece(p)) ok++; }); });
  c /= l.p.length || 1; return dic ? c < 62 && (n ? ok / n < 0.4 : c < 45) : c < 45;
}
// ANTES: só o esquema com "Fonte:" embaixo era achado. Com a legenda em cima ("FIGURA 4") e o texto logo depois, o desenho sumia e os rótulos
// viravam parágrafos soltos. AGORA: a imagem vai da legenda até a primeira linha de texto corrido, ou até o rodapé da página
var LEGENDA = /^\W?(?:figura|gráfico|grafico|fluxograma|mapa|esquema|organograma|diagrama|ilustração|imagem|quadro|figure|fig\.?|chart|diagram)$/i;
function esquemas(pg, folha, regs, hx, k) {
  var L = pg.l.slice().sort(function (a, b) { return a.b.y0 - b.b.y0; }), vao = hx * 2.2, out = []; if (!folha.mapa || L.length < 4) return out;
  function buraco(l) { for (var i = 1; i < l.p.length; i++) if (l.p[i].b.x0 - l.p[i - 1].b.x1 > vao) return true; return false; }
  function pal(l) { return l.p.filter(function (w) { return /[A-Za-zÀ-ÿ]{2}/.test(w.t); }).length; }
  var cheias = L.filter(function (l) { return pal(l) >= 7 && !buraco(l); }).map(function (l) { return l.b.x1 - l.b.x0; }).sort(function (a, b) { return a - b; }), larg = cheias.length > 3 ? cheias[cheias.length >> 1] : pg.w * 0.6;
  function corrida(l) { return pal(l) >= 5 && !buraco(l) && l.b.x1 - l.b.x0 > larg * 0.8 && !emColunas(l); }
  // quadro de duas colunas lido como uma linha só: o vão maior cai no mesmo lugar em duas linhas vizinhas
  function vaos(l) { if (l.vaos) return l.vaos; var P = l.p.filter(function (w) { return !/^[—–\-|]+$/.test(w.t); }), v = []; for (var i = 1; i < P.length; i++) if (P[i].b.x0 - P[i - 1].b.x1 > hx * 1.15) v.push([P[i - 1].b.x1, P[i].b.x0]); return l.vaos = v; }
  function emColunas(l) { var i = L.indexOf(l); return vaos(l).some(function (v) { var n = 0; for (var j = Math.max(0, i - 3); j < Math.min(L.length, i + 4); j++) if (j !== i && Math.abs(L[j].b.y0 - l.b.y0) < hx * 8 && vaos(L[j]).some(function (u) { return Math.min(u[1], v[1]) - Math.max(u[0], v[0]) > hx * 0.8; })) n++; return n >= 1; }); }
  L.forEach(function (c, ic) {
    var i = c.p.findIndex(function (w, j) { return LEGENDA.test(w.t) && c.p[j + 1] && /^\d{1,3}[.:]?$/.test(c.p[j + 1].t); }); if (i < 0) return;
    if (i && c.p[i].b.x0 - c.p[i - 1].b.x1 < vao || c.p[i + 2] && c.p[i + 2].b.x0 - c.p[i + 1].b.x1 < vao) return;   // "ver figura 4 adiante"
    var so = c.p.length === 2, cx0 = c.p[i].b.x0, cx1 = c.p[i + 1].b.x1, rot = !so && c.p.length - i - 2 < 5, topo = rot ? c.b.y0 : c.b.y1, y = (c.b.y0 + c.b.y1) / 2;
    if (out.some(function (r) { return y > r.y0 && y < r.y1; })) return;
    function junto(l) { return Math.min(l.b.x1, cx1) - Math.max(l.b.x0, cx0) > 0; }
    var col = L.filter(function (l) { return corrida(l) && junto(l); }), lado = L.filter(function (l) { return corrida(l) && !junto(l); }), dep = L.filter(function (l) { return l !== c && l.b.y0 > topo - hx * 0.5 && (l.b.y0 + l.b.y1) / 2 > (rot ? c.b.y0 : c.b.y1); });
    var xa = col.length ? Math.min.apply(null, col.map(function (l) { return l.b.x0; })) : 0, xb = col.length ? Math.max.apply(null, col.map(function (l) { return l.b.x1; })) : pg.w;
    if (lado.length > 3) { if (!col.length) return; dep = dep.filter(function (l) { return l.b.x1 > xa - hx && l.b.x0 < xb + hx; }); }   // página de duas colunas: só a coluna da legenda
    var fim = dep.filter(function (l) { return junto(l) && (corrida(l) || /^[^A-Za-zÀ-ÿ]{0,2}(?:Fonte|Fuente|Source)\b/i.test(l.p.map(function (w) { return w.t; }).join(' '))); })[0], base = fim && fim.b.y0;
    if (!fim) { var u = L[L.length - 1], fila = L.filter(function (l) { return Math.abs((l.b.y0 + l.b.y1) / 2 - (u.b.y0 + u.b.y1) / 2) < hx * 1.2; }).sort(function (a, b) { return a.b.x0 - b.b.x0; }), pn = L.filter(function (l) { return fila.indexOf(l) < 0; }).pop();   // rodapé: fileira de baixo, separada do resto
      var ft = fila.map(function (l) { return l.p.map(function (w) { return w.t; }).join(' '); }).join(' '), fy = Math.min.apply(null, fila.map(function (l) { return l.b.y0; }));
      base = fila.indexOf(c) < 0 && fy > pg.h * 0.86 && ft.length < 80 && pn && fy - pn.b.y1 > hx * (/^\D{0,2}\d{1,4}\b|\b\d{1,4}\D{0,2}$/.test(ft) ? 0.8 : 1.6) ? fy : null;
      if (base == null) base = Math.max.apply(null, dep.map(function (l) { return l.b.y1; }).concat(topo)) + hx * 2; }
    // ANTES: a legenda centralizada embaixo do desenho ("A explicação parte de um dos extremos / e aproxima-se do ponto de encontro…") entrava pela metade
    // na imagem e o resto ia para o meio do texto. AGORA: letra menor, centralizada na coluna e com cinco palavras ou mais: é legenda, sai junto e na ordem
    var comLeg = false;
    if (col.length > 3) {
      var ch = med(col.map(function (l) { return l.hx; })), leg = dep.filter(function (l) { var e = l.b.x0 - xa, d = xb - l.b.x1; return l.b.y0 > topo + hx * 3 && l.hx < ch * 0.94 && pal(l) >= 5 && l.p.reduce(function (n, w) { return n + (w.c || 0); }, 0) / l.p.length > 82 && !buraco(l) && e > hx * 1.2 && d > hx * 1.2 && Math.abs(e - d) < hx * 1.8 && l.b.x1 - l.b.x0 > (xb - xa) * 0.35; });
      for (var g = 0; g < leg.length; g++) { var gr = [leg[g]]; while (leg[g + 1] && leg[g + 1].b.y0 - leg[g].b.y0 < hx * 2.9) gr.push(leg[++g]);
        for (var ac; ac = dep[dep.indexOf(gr[0]) - 1];) { if (gr[0].b.y0 - ac.b.y0 > hx * 2.9 || ac.hx > ch * 0.94 || pal(ac) < 3 || buraco(ac) || xb - ac.b.x1 < hx * 1.2 || Math.abs(ac.b.x0 - gr[0].b.x0) > hx * 0.6 && Math.abs(ac.b.x0 + ac.b.x1 - xa - xb) > hx * 1.8) break; gr.unshift(ac); }   // legenda alinhada à esquerda
        var ab = dep[dep.indexOf(gr[gr.length - 1]) + 1]; if (gr.length > 5 || ab && ab.b.y0 - gr[gr.length - 1].b.y0 < hx * 3 && ab.hx < ch * 0.94) continue;
        gr.forEach(function (l) { l.leg = Math.round(gr[0].b.y0) + 1; }); base = Math.min(base, gr[0].b.y0 - hx * 0.1); comLeg = true; break; }
    }
    var ent = dep.filter(function (l) { return (l.b.y0 + l.b.y1) / 2 < base; }); if (ent.length < (comLeg ? 1 : 3) || base - topo < hx * 7) return;
    // tem de haver traço: tinta fora das caixas das letras
    var m = folha.mapa, s = m.lado, tr = 0, x0 = Math.min.apply(null, ent.map(function (l) { return l.b.x0; }).concat(xa || 1e9)) - hx, x1 = Math.max.apply(null, ent.map(function (l) { return l.b.x1; }).concat(col.length ? xb : 0)) + hx;
    if (lado.length > 3) { x0 = Math.max(x0, xa - hx); x1 = Math.min(x1, xb + hx); }
    for (var cy = Math.ceil(topo * k / s); cy < base * k / s - 1 && cy < m.h; cy++) for (var qx = Math.ceil((pg.x0 + x0 * k) / s); qx < (pg.x0 + x1 * k) / s - 1 && qx < m.w; qx++) if (parseInt(m.l[cy][qx], 16) >= 1) {
      var X = ((qx + 0.5) * s - pg.x0) / k, Y = (cy + 0.5) * s / k; if (!ent.some(function (l) { return X > l.b.x0 - hx * 0.6 && X < l.b.x1 + hx * 0.6 && Y > l.b.y0 - hx * 0.4 && Y < l.b.y1 + hx * 0.4; })) tr++; }
    if (tr * s / (hx * k) < 25) return;
    // gráfico com título na legenda que as outras etapas já recortaram: fica o recorte delas
    if (!so && regs.some(function (g) { return Math.min(g.y1, base) - Math.max(g.y0, topo) > (base - topo) * 0.6 && Math.min(g.x1, x1) - Math.max(g.x0, x0) > (x1 - x0) * 0.5; })) return;
    out.push({ x0: x0, x1: x1, y0: topo + (rot ? -hx * 0.4 : hx * 0.3),   // rótulos na mesma altura da legenda ("Pólo natureza  FIGURA 8  Pólo sujeito") vão na imagem
      y1: Math.min(base - hx * 0.1, Math.max(base - hx * 0.4, Math.max.apply(null, ent.map(function (l) { return l.b.y1; })) + hx * 0.15)), tipo: 'figura' });
  });
  L.forEach(function (l) { delete l.vaos; });
  return out;
}
// Tabela com linhas traçadas: acha a moldura no mapa de tinta (traços de cima a baixo cruzados por quatro ou mais de lado a lado). Medidas em quadradinhos do mapa
function molduras(m, c0, c1) {
  var i, j, T = m.l.map(function (l) { return l.split('').map(function (c) { return parseInt(c, 16); }); }); c0 = Math.max(0, c0); c1 = Math.min(m.w - 1, c1);
  function parelho(v) { var o = v.slice().sort(function (a, b) { return a - b; }), q = o[o.length >> 1]; return v.filter(function (x) { return Math.abs(x - q) <= 1; }).length / v.length; }   // traço tem tinta uniforme; letra, não
  // traços em pé: numa folha torta passam para a coluna vizinha
  var pes = [], usado = {}; for (i = c0; i <= c1; i++) for (j = 0; j < m.h; j++) { if (!T[j][i] || usado[j * m.w + i]) continue; var x = i, y = j, v = [], cam = [], d = 0, giro = 0;
    while (y < m.h) { if (!T[y][x]) { var viz = [x - d || x + 1, x + (d || -1), x + 1, x - 1].filter(function (c) { return c >= c0 && c <= c1 && T[y][c]; }); viz = viz.filter(function (c) { return Math.abs(c - i) <= 2; }); if (!viz.length) break; d = viz[0] > x ? 1 : -1; x = viz[0]; if (++giro > 3) break; } v.push(T[y][x]); cam.push(y * m.w + x); y++; }
    if (v.length < 9 || parelho(v) < 0.72) continue; cam.forEach(function (c) { usado[c] = 1; });
    var lim = 0; cam.forEach(function (c) { var yy = c / m.w | 0, xx = c % m.w; if (!(T[yy][xx - 1] || 0) || !(T[yy][xx + 1] || 0)) lim++; }); if (lim < cam.length * 0.6) continue;   // branco de um lado, pelo menos
    pes.push({ x0: Math.min(i, x), x1: Math.max(i, x), y0: j, y1: y - 1 }); }
  pes.sort(function (a, b) { return (b.y1 - b.y0) - (a.y1 - a.y0); }); var out = [];
  while (pes.length) {
    var g = pes[0], G = pes.filter(function (p) { return Math.min(p.y1, g.y1) - Math.max(p.y0, g.y0) > (g.y1 - g.y0) * 0.8; }); pes = pes.filter(function (p) { return G.indexOf(p) < 0; });
    var x0 = Math.min.apply(null, G.map(function (p) { return p.x0; })), x1 = Math.max.apply(null, G.map(function (p) { return p.x1; })), y0 = Math.min.apply(null, G.map(function (p) { return p.y0; })), y1 = Math.max.apply(null, G.map(function (p) { return p.y1; }));
    if (G.length < 2 || x1 - x0 < 12) continue; var tr = 0, ult = -9, pri = -1, fim = -1, es = [], di = [];
    // traços deitados, de uma ponta à outra; na folha torta, repartidos em duas fileiras
    for (j = y0; j <= y1; j++) { var ate = j, ok = [0, 1].some(function (k) { ate = j + k; var v = []; for (var c = x0; c <= x1; c++) v.push(T[j][c] + (k && j + 1 < m.h ? T[j + 1][c] : 0)); var cheio = v.filter(Boolean).length, liso = 0; for (c = 1; c < v.length; c++) if (Math.abs(v[c] - v[c - 1]) <= 1) liso++; return cheio >= v.length * 0.97 && liso >= (v.length - 1) * 0.85; });
      if (ok) { if (j - ult > 2) tr++; ult = j; if (pri < 0) pri = j; fim = Math.min(ate, m.h - 1); [-1, 1].forEach(function (d) { var c = d < 0 ? x0 : x1; while (c + d >= c0 && c + d <= c1 && (T[j][c + d] || j + 1 < m.h && T[j + 1][c + d])) c += d; (d < 0 ? es : di).push(c); }); } }
    // a letra encostada no traço da ponta esconde a uniformidade dele: a ponta é onde os traços deitados acabam
    if (tr >= 4) { es.sort(function (a, b) { return a - b; }); di.sort(function (a, b) { return a - b; }); x0 = es[es.length >> 1]; x1 = di[di.length >> 1]; if (pri - y0 <= 4) y0 = pri; if (y1 - fim <= 4) y1 = fim; }   // a legenda encostada na moldura fica como texto
    // coluna do meio: sem ela é um quadro de texto, não uma tabela
    if (tr >= 4 && G.some(function (p) { return p.x0 > x0 + 4 && p.x1 < x1 - 4; })) if (!out.some(function (q) { return q.x0 < x1 && q.x1 > x0 && q.y0 < y1 && q.y1 > y0; })) out.push({ x0: x0, x1: x1, y0: y0, y1: y1, tr: tr });
  }
  return out;
}
function acharRegioes(pg, folha, dic) {
  var hx = pg.hx * pg.esc, regs = [], L = pg.l, k = 1 / pg.esc; if (!pg.l.length && !folha.mapa) return regs;
  // 1. página inteira ilegível (tabela deitada): sai o "texto", fica a imagem
  var ruins = L.filter(function (l) { return lixo(l, dic); }), pr = ruins.reduce(function (s, l) { return s + l.p.length; }, 0), pt = L.reduce(function (s, l) { return s + l.p.length; }, 0);
  var np = 0, okp = 0, cp = 0; L.forEach(function (l) { l.p.forEach(function (w) { cp += w.c; (w.t.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).forEach(function (p) { np++; if (dic && dic.conhece(p)) okp++; }); }); });
  if (pt && (pr > pt * 0.5 || dic && pt > 12 && cp / pt < 74 && okp < Math.max(1, np) * 0.5)) L = pg.l = [];
  // 1b. pedaço da página ilegível (tabela deitada em cima, texto embaixo): saem as linhas, a etapa 3 recorta a imagem
  if (dic && L.length) {
    var ord = L.slice().sort(function (a, b) { return a.b.y1 - b.b.y1; }).map(function (l) {
      var n = 0, ok = 0, c = 0; l.p.forEach(function (w) { c += w.c; (w.t.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).forEach(function (p) { n++; if (dic.conhece(p)) ok++; }); });
      c /= Math.max(1, l.p.length); return { l: l, ruim: c < 72 && (n ? ok / n < 0.4 : true) || n > 0 && !ok && c < 82, boa: n >= 4 && ok / n > 0.7 };
    });
    for (var u = 0; u < ord.length; u++) {
      if (!ord[u].ruim) continue; var v = u, nr = 1;
      for (var j2 = u + 1; j2 < ord.length && !ord[j2].boa && j2 - v <= 4; j2++) if (ord[j2].ruim) { nr++; v = j2; }
      if (nr >= 5 && nr >= (v - u + 1) * 0.45) { var fora1 = ord.slice(u, v + 1).map(function (o) { return o.l; }); L = pg.l = pg.l.filter(function (l) { return fora1.indexOf(l) < 0; }); }
      u = v;
    }
  }
  // 2. tabelas: linhas com colunas de números
  var filas = [];
  L.slice().sort(function (a, b) { return a.b.y1 - b.b.y1; }).forEach(function (l) {
    var y = (l.base[0] + l.base[1]) / 2, f = filas.filter(function (q) { return Math.abs(q.y - y) < hx * 0.7; })[0];
    if (!f) filas.push(f = { y: y, p: [], ls: [] }); f.p = f.p.concat(l.p.filter(function (w) { return !w.nota; })); f.ls.push(l);
  });
  filas.sort(function (a, b) { return a.y - b.y; });
  filas.forEach(function (f) {
    f.p.sort(function (a, b) { return a.b.x0 - b.b.x0; }); var segs = [];
    f.p.forEach(function (w, i) { if (i && w.b.x0 - f.p[i - 1].b.x1 < hx * 2.4) segs[segs.length - 1] += ' ' + w.t; else segs.push(w.t); });
    f.n = segs.length; f.num = segs.filter(function (s) { return /^[\d.,()%*+\-—–\s]*\d[\d.,()%*+\-—–\s]*$|^[—–-]$/.test(s); }).length;
    f.tab = f.num >= 2 || f.num >= 1 && f.n >= 3; f.x0 = f.p.length ? f.p[0].b.x0 : 0; f.x1 = f.p.length ? f.p[f.p.length - 1].b.x1 : 0;
    f.y0 = Math.min.apply(null, f.ls.map(function (l) { return l.b.y0; })); f.y1 = Math.max.apply(null, f.ls.map(function (l) { return l.b.y1; }));
    f.txt = segs.join(' ');
  });
  for (var i = 0; i < filas.length; i++) {
    if (!filas[i].tab) continue; var a = i, z = i, n = 1;
    for (var j = i + 1; j < filas.length && j - z <= 3 && filas[j].y - filas[z].y < hx * 9; j++) { if (filas[j].tab) n++; if (filas[j].tab || !/[A-Za-zÀ-ÿ]{4,}/.test(filas[j].txt)) z = j; }
    if (n < 3) continue;
    // texto corrido nunca vira imagem: se metade das linhas é frase, não é tabela
    var prosa = filas.slice(i, z + 1).filter(function (f) { var ws = f.txt.match(/[A-Za-zÀ-ÿ]{2,}/g) || []; return ws.length >= 7 && ws.join('').length > f.txt.replace(/\s/g, '').length * 0.8 && f.p.reduce(function (s, w) { return s + w.c; }, 0) / f.p.length > 75; }).length;
    if (prosa >= 3 && prosa >= (z - i + 1) * 0.5) continue;
    while (z > i && !filas[z].tab && filas[z].txt.length < 3) z--;
    // cabeçalho da tabela: linhas em colunas logo acima; o título ("TABELA IX ...") continua texto
    while (a > 0 && i - a < 5 && filas[a].y - filas[a - 1].y < hx * (filas[a - 1].n >= 2 ? 9 : 6) && (filas[a - 1].n >= 2 || filas[a - 1].txt.length < 24 && !/^(TABELA|QUADRO|GRÁFICO|%$)/i.test(filas[a - 1].txt) && a - 1 > 0 && filas[a - 2].n >= 2)) a--;
    var fs = filas.slice(a, z + 1), r = { x0: Math.min.apply(null, fs.map(function (f) { return f.x0; })) - hx * 1.5, x1: Math.max.apply(null, fs.map(function (f) { return f.x1; })) + hx * 1.5, y0: fs[0].y0 - hx * 0.9, y1: fs[fs.length - 1].y1 + hx * 0.9, tipo: 'tabela' };
    if (a > 0) r.y0 = Math.max(r.y0, filas[a - 1].y1 + 1); if (z < filas.length - 1) r.y1 = Math.min(r.y1, filas[z + 1].y0 - 1);
    regs.push(r); i = z;
  }
  // 2b. esquema ou gráfico entre a legenda ("Figura 3 — ...") e a "Fonte:": os rótulos soltos ("Construct 1", "2004 2006") saem do texto e vão na imagem
  function dizer(l) { return l.p.filter(function (w) { return !w.nota; }).map(function (w) { return w.t; }).join(' '); }
  function pals(l) { return (dizer(l).match(/[A-Za-zÀ-ÿ]{2,}/g) || []).length; }
  L.forEach(function (c) {
    if (!/^[^A-Za-z]{0,2}(?:figura|gráfico|grafico|fluxograma|mapa|esquema|organograma|diagrama|ilustração|imagem|figure|fig\.|chart|map|graph)\s*\d/i.test(dizer(c))) return;
    function junto(l) { return Math.min(l.b.x1, c.b.x1) - Math.max(l.b.x0, c.b.x0) > hx; }
    var fonte = L.filter(function (l) { return l.b.y0 > c.b.y1 && /^[^A-Za-z]{0,2}(?:fonte|source|fuente|elabora[çd])/i.test(dizer(l)) && (junto(l) || Math.abs(l.b.x0 - c.b.x0) < pg.w * 0.25); }).sort(function (a, b) { return a.b.y0 - b.b.y0; })[0]; if (!fonte || fonte.b.y0 - c.b.y1 < hx * 7) return;
    var ent = L.filter(function (l) { var y = (l.b.y0 + l.b.y1) / 2; return l !== c && l !== fonte && y > c.b.y1 && y < fonte.b.y0; }), xl = -1, xr = 1e9;
    // a coluna de texto ao lado limita a figura
    ent.forEach(function (l) { if (pals(l) < 4) return; if (l.b.x0 > c.b.x1 && l.b.x0 > fonte.b.x1) xr = Math.min(xr, l.b.x0); else if (l.b.x1 < c.b.x0 && l.b.x1 < fonte.b.x0) xl = Math.max(xl, l.b.x1); });
    var meio = ent.filter(function (l) { return l.b.x0 > xl && l.b.x1 < xr; }).sort(function (a, b) { return a.b.y0 - b.b.y0; }), topo = c.b.y1;
    while (meio.length && pals(meio[0]) >= 4 && meio[0].b.y0 - topo < hx * 1.8) topo = meio.shift().b.y1;   // legenda de mais de uma linha
    if (!meio.length || meio.some(function (l) { return pals(l) >= 9; }) || meio.filter(function (l) { return pals(l) >= 6; }).length > meio.length * 0.25) return;   // há frase no meio
    // os números do eixo pareciam tabela e a imagem saía cortada: a figura inteira substitui o pedaço
    regs = regs.filter(function (r) { return !(r.y0 > c.b.y0 - hx && r.y1 < fonte.b.y1 + hx && r.x0 < xr && r.x1 > xl); }); if (regs.some(function (r) { return r.y0 < fonte.b.y0 && r.y1 > topo && r.x0 < xr && r.x1 > xl; })) return;
    var cx = L.filter(function (l) { return l.b.x0 > xl && l.b.x1 < xr; });
    regs.push({ x0: Math.max(xl + hx * 0.5, Math.min.apply(null, cx.map(function (l) { return l.b.x0; })) - hx), x1: Math.min(xr - hx * 0.5, Math.max.apply(null, cx.map(function (l) { return l.b.x1; })) + hx), y0: topo + hx * 0.4, y1: fonte.b.y0 - hx * 0.4, tipo: 'figura' });
  });
  var chs = L.filter(function (l) { return pals(l) >= 7; }), larg = med(chs.map(function (l) { return l.b.x1 - l.b.x0; })) || pg.w * 0.7, mesq = med(chs.map(function (l) { return l.b.x0; }));
  // 2c. tabela de palavras ("experimento | como, por que | sim | sim"), sem números. ANTES: cada célula virava um parágrafo solto. AGORA: fileiras em três colunas ou mais,
  // encostadas numa legenda ("Figura 1.1", "Quadro 2"), vão como imagem
  L.forEach(function (c) {
    if (!/^[^A-Za-z]{0,2}(?:figura|quadro|tabela|figure|table|box)\s*\d/i.test(dizer(c))) return; var yc = (c.base[0] + c.base[1]) / 2, ic = -1; filas.forEach(function (f, i) { if (f.ls.indexOf(c) >= 0) ic = i; }); if (ic < 0) return;
    var pra = function (f) { return f && f.n < 3 && (f.txt.match(/[A-Za-zÀ-ÿ]{2,}/g) || []).length >= 6 && f.x1 - f.x0 > larg * 0.72 && Math.abs(f.x0 - mesq) < hx * 5; };
    if (/\d[),;]/.test(dizer(c).slice(0, 16)) || pra(filas[ic - 1]) && yc - filas[ic - 1].y < hx * 2.7 && pra(filas[ic])) return;   // "…(veja a / Figura 2.4). A matriz presume"
    [-1, 1].forEach(function (d) {
      var G = [], ant = yc, col = 0, duas = 0; for (var i = ic + d; i >= 0 && i < filas.length; i += d) { var f = filas[i], nw = (f.txt.match(/[A-Za-zÀ-ÿ]{2,}/g) || []).length;
        if (Math.abs(f.y - ant) > hx * (d < 0 ? 11 : 7) || (d < 0 ? pra(f) : f.n < 3 && nw >= 6) || /^[^A-Za-z]{0,2}(?:fonte|source|fuente|nota)\b/i.test(f.txt) && (d > 0 || G.length)) break; G.push(f); ant = f.y; if (f.n >= 3) col++; if (f.n >= 2) duas++; }
      if (d < 0) { while (G.length && pra(filas[i]) && G[G.length - 1].y - filas[i].y < hx * 2.7) { i++; G.pop(); }   // última linha do parágrafo de cima
        if (G.length > 1 && G[G.length - 1].y < pg.h * 0.1 && G[G.length - 2].y - G[G.length - 1].y > hx * 3) G.pop(); }   // cabeçalho da página
      else while (G.length && G[G.length - 1].n < 2) G.pop();
      if (!(col >= 4 && col >= G.length * 0.45) && !(d < 0 && G.length >= 4 && duas >= 3 && G.filter(function (f) { return f.txt.length > 70; }).length <= G.length * 0.2)) return;
      var r = { x0: Math.min.apply(null, G.map(function (f) { return f.x0; })) - hx * 3, x1: Math.max.apply(null, G.map(function (f) { return f.x1; })) + hx * 6, y0: Math.min.apply(null, G.map(function (f) { return f.y0; })) - hx * 0.9, y1: Math.max.apply(null, G.map(function (f) { return f.y1; })) + hx * 0.9, tipo: 'tabela' };
      if (d < 0) r.y1 = c.b.y0 - hx * 0.3; else r.y0 = Math.max(r.y0, c.b.y1 + 2);
      regs = regs.filter(function (g) { return !(g.y0 > r.y0 - hx * 2 && g.y1 < r.y1 + hx * 2); }); if (regs.some(function (g) { return g.y0 < r.y1 && g.y1 > r.y0 && g.x0 < r.x1 && g.x1 > r.x0; })) return; regs.push(r);
    }); });
  esquemas(pg, folha, regs, hx, k).forEach(function (r) { regs = regs.filter(function (g) { return !(g.y0 < r.y1 && g.y1 > r.y0 && g.x0 < r.x1 && g.x1 > r.x0); }); regs.push(r); });
  // ANTES: a tabela era recortada pelo texto e podia parar no meio: o começo virava imagem, o fim virava palavra solta. AGORA: se ela tem linhas traçadas, vale a moldura
  if (folha.mapa) molduras(folha.mapa, Math.ceil(pg.x0 / folha.mapa.lado), Math.floor(pg.x1 / folha.mapa.lado)).forEach(function (q) {
    var s = folha.mapa.lado, r = { x0: (q.x0 * s - 6 - pg.x0) / k, x1: ((q.x1 + 1) * s + 6 - pg.x0) / k, y0: (q.y0 * s - 6) / k, y1: ((q.y1 + 1) * s + 6) / k, tipo: 'tabela' };
    if (r.y1 - r.y0 > pg.h * 0.93) return;
    regs = regs.filter(function (g) { var w = Math.min(g.x1, r.x1) - Math.max(g.x0, r.x0), h = Math.min(g.y1, r.y1) - Math.max(g.y0, r.y0); if (w <= 0 || h <= 0) return true;
      if (g.tipo === 'tabela' && r.y0 - g.y0 > 0 && r.y0 - g.y0 < pg.h * 0.12) r.cab = g.y0;   // cabeçalho da tabela acima do primeiro traço
      return w * h < Math.min((g.x1 - g.x0) * (g.y1 - g.y0), (r.x1 - r.x0) * (r.y1 - r.y0)) * 0.3; });
    if (r.cab) { r.y0 = r.cab; delete r.cab; } if (!regs.some(function (g) { return g.x0 < r.x1 && g.x1 > r.x0 && g.y0 < r.y1 && g.y1 > r.y0; })) regs.push(r);
  });
  regs.forEach(function (r) { pg.l.forEach(function (l) { l.p = l.p.filter(function (w) { var x = (w.b.x0 + w.b.x1) / 2, y = (w.b.y0 + w.b.y1) / 2; return !(x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1); }); }); });
  pg.l = pg.l.filter(function (l) { return l.p.length; });
  // da página pronta para a folha
  regs = regs.map(function (r) { return { x0: Math.max(pg.x0, pg.x0 + r.x0 * k), x1: Math.min(pg.x1, pg.x0 + r.x1 * k), y0: Math.max(0, r.y0 * k), y1: Math.min(folha.H, r.y1 * k), tipo: r.tipo }; });
  // 3. figuras: faixa alta sem texto e com tinta
  if (folha.mapa) {
    var m = folha.mapa, s = m.lado, cx0 = Math.ceil(pg.x0 / s) + 1, cx1 = Math.floor(pg.x1 / s) - 1, h1 = pg.hx, oc = new Uint8Array(m.h);
    pg.l.concat().forEach(function (l) { if (lixo(l, dic) && l.p.length < 6) return; for (var y = Math.floor((l.b.y0 * k - h1 * 0.6) / s); y <= Math.floor((l.b.y1 * k + h1 * 0.6) / s); y++) if (y >= 0 && y < m.h) oc[y] = 1; });
    regs.forEach(function (r) { for (var y = Math.floor(r.y0 / s); y <= Math.floor(r.y1 / s); y++) oc[y] = 1; });
    var t = function (x, y) { return parseInt(m.l[y][x], 16); };
    // sombra de lombada e borda: tinta ligada à beirada da folha
    var fora = new Uint8Array(m.w * m.h), pilha = [];
    for (var y = 0; y < m.h; y++) for (var q = 0; q < 2; q++) [cx0 + q, cx1 - q].forEach(function (x) { if (t(x, y) >= 2) pilha.push([x, y]); });
    for (var x = cx0; x <= cx1; x++) [0, 1, m.h - 2, m.h - 1].forEach(function (y) { if (t(x, y) >= 2) pilha.push([x, y]); });
    while (pilha.length) { var c = pilha.pop(), id = c[1] * m.w + c[0]; if (c[0] < cx0 || c[0] > cx1 || c[1] < 0 || c[1] >= m.h || fora[id] || t(c[0], c[1]) < 3) continue; fora[id] = 1; pilha.push([c[0] + 1, c[1]], [c[0] - 1, c[1]], [c[0], c[1] + 1], [c[0], c[1] - 1]); }
    // 3a. foto dentro de uma coluna, com texto ao lado. ANTES: só faixa sem texto nenhum virava imagem; a foto saía cortada e a placa dentro dela virava título.
    // AGORA: mancha grande e escura, com texto bem lido ao lado, é recortada inteira e o que foi "lido" dentro dela sai
    var dens = {}, dv = {}; for (y = 2; y < m.h - 2; y++) for (x = cx0; x <= cx1; x++) if (!fora[y * m.w + x] && t(x, y) >= 9) dens[y * m.w + x] = 1;
    Object.keys(dens).forEach(function (k0) { if (dv[k0]) return; var pl = [+k0], G = { n: 0, x0: 1e9, x1: -1, y0: 1e9, y1: -1 }; dv[k0] = 1;
      while (pl.length) { var e = pl.pop(), ex = e % m.w, ey = e / m.w | 0; G.n++; G.x0 = Math.min(G.x0, ex); G.x1 = Math.max(G.x1, ex); G.y0 = Math.min(G.y0, ey); G.y1 = Math.max(G.y1, ey);
        for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) { var v = (ey + a) * m.w + ex + b; if (dens[v] && !dv[v]) { dv[v] = 1; pl.push(v); } } }
      var w = G.x1 - G.x0 + 1, h = G.y1 - G.y0 + 1; if (w < (cx1 - cx0) * 0.18 || h < m.h * 0.08 || G.n < w * h * 0.35) return;
      var r = { x0: G.x0 * s - 4, x1: (G.x1 + 1) * s + 4, y0: G.y0 * s - 4, y1: (G.y1 + 1) * s + 4, tipo: 'figura' }, lado = 0, dentro = 0;
      var X = function (v) { return pg.x0 + v * k; }; pg.l.forEach(function (l) { var yy = (l.b.y0 + l.b.y1) / 2 * k; if (yy < r.y0 || yy > r.y1) return; var q = l.p.filter(function (w) { return w.c >= 85 && /[A-Za-zÀ-ÿ]{3}/.test(w.t); });
        var fo = q.filter(function (w) { return X(w.b.x0) > r.x1 - h1 || X(w.b.x1) < r.x0 + h1; }).length; if (fo >= 3) lado++; if (q.length - fo >= 3) dentro++; });
      if (lado < 4 || dentro > 2 || regs.some(function (g) { return g.x0 < r.x1 && g.x1 > r.x0 && g.y0 < r.y1 && g.y1 > r.y0; })) return;
      regs.push(r); pg.l.forEach(function (l) { l.p = l.p.filter(function (w) { var x = X((w.b.x0 + w.b.x1) / 2), yy = (w.b.y0 + w.b.y1) / 2 * k; return !(x > r.x0 && x < r.x1 && yy > r.y0 && yy < r.y1); });
        if (l.p.length) { l.b = Object.assign({}, l.b, { x0: l.p[0].b.x0, x1: l.p[l.p.length - 1].b.x1 }); } });
      pg.l = pg.l.filter(function (l) { return l.p.length; }); for (var yo = G.y0; yo <= G.y1; yo++) oc[yo] = 1; });
    var min = Math.max(5, Math.round(m.h * 0.07)), ini = -1;
    for (y = 0; y <= m.h; y++) {
      if (y < m.h && !oc[y]) { if (ini < 0) ini = y; continue; }
      if (ini >= 0 && y - ini >= min) {
        var bx0 = 1e9, bx1 = -1, by0 = 1e9, by1 = -1, cheias = 0, cel = {};
        for (var yy = ini; yy < y; yy++) for (x = cx0; x <= cx1; x++) if (!fora[yy * m.w + x] && t(x, yy) >= 1) {
          var viz = 0; for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) if ((dx || dy) && yy + dy >= ini && yy + dy < y && x + dx >= cx0 && x + dx <= cx1 && t(x + dx, yy + dy) >= 1) viz++;
          if (viz < 2) continue; cel[yy * m.w + x] = 1; }
        // junta os quadrados vizinhos e fica com o conjunto principal (respingo longe dele não conta)
        var grupos = [], visto = {};
        Object.keys(cel).forEach(function (k0) { if (visto[k0]) return; var pl = [+k0], G = { n: 0, x0: 1e9, x1: -1, y0: 1e9, y1: -1 }; visto[k0] = 1;
          while (pl.length) { var e = pl.pop(), ex = e % m.w, ey = e / m.w | 0; G.n++; G.x0 = Math.min(G.x0, ex); G.x1 = Math.max(G.x1, ex); G.y0 = Math.min(G.y0, ey); G.y1 = Math.max(G.y1, ey);
            for (var a = -3; a <= 3; a++) for (var b = -3; b <= 3; b++) { var v = (ey + a) * m.w + ex + b; if (cel[v] && !visto[v]) { visto[v] = 1; pl.push(v); } } }
          grupos.push(G); });
        var maior = Math.max.apply(null, grupos.map(function (G) { return G.n; }).concat(0));
        grupos.sort(function (a, b) { return b.n - a.n; });
        grupos.forEach(function (G) { var perto = bx1 >= 0 && G.n >= 12 && G.x0 < bx1 + 10 && G.x1 > bx0 - 10 && G.y0 < by1 + 8 && G.y1 > by0 - 8; if (G.n < maior * 0.12 && !perto) return; cheias += G.n; bx0 = Math.min(bx0, G.x0); bx1 = Math.max(bx1, G.x1); by0 = Math.min(by0, G.y0); by1 = Math.max(by1, G.y1); });
        var w = bx1 - bx0 + 1, h = by1 - by0 + 1;
        // papel sujo, sombra pontilhada, risco e número de página não são figura: tem de haver tinta de verdade num pedaço com corpo
        var forte = 0, mx = (cx1 - cx0) * 0.1, qx0 = Math.max(bx0, cx0 + mx), qx1 = Math.min(bx1, cx1 - mx), qy0 = Math.max(by0, m.h * 0.07), qy1 = Math.min(by1, m.h * 0.92);   // a beirada da folha não conta
        Object.keys(cel).forEach(function (v) { var x = v % m.w, yy = v / m.w | 0; if (x >= qx0 && x <= qx1 && yy >= qy0 && yy <= qy1 && t(x, yy) >= 2) forte++; });
        if (forte < 24 || forte < (qx1 - qx0) * (qy1 - qy0) * 0.02) { ini = -1; continue; }
        // risco e sombra na beira da folha não são figura
        var beira = (bx0 <= cx0 + 2) + (bx1 >= cx1 - 2) + (by1 >= m.h - 4) + (by0 <= 3);
        if (cheias > 24 && beira < 2 && !(beira && h < m.h * 0.12) && w > (cx1 - cx0) * 0.15 && h >= min * 0.7 && cheias / (w * h) > 0.05) regs.push({ x0: bx0 * s - 6, x1: (bx1 + 1) * s + 6, y0: by0 * s - 6, y1: (by1 + 1) * s + 6, tipo: 'figura' });
      }
      ini = -1;
    }
  }
  return regs;
}

// ── Itens com posição, como os de um PDF digital ────────────────────────────
function itensDaPagina(pg, folha, M) {
  var k = pg.pt / pg.esc, desl = margem(pg), out = [], alt = folha.hPt;
  linhasEmOrdem(pg).forEach(function (l, il) {
    var y = alt - (l.base[0] + l.base[1]) / 2 * k, run = null, d = desl((l.b.y0 + l.b.y1) / 2), h = l.hx;
    var X = function (x) { return Math.max(0.5, pg.x0 * pg.pt + (x - d) * k); };
    function fecha() { if (run) { run.linha = il; run.tit = l.tit; run.leg = l.leg; out.push(run); run = null; } }   // linha: groupIntoLines não junta pedaços de colunas vizinhas
    l.p.forEach(function (w, i) {
      var x0 = X(w.b.x0), x1 = X(w.b.x1);
      if (w.nota) {
        fecha(); var fs = l.fs * 0.62;
        out.push({ str: w.t, transform: [fs, 0, 0, fs, x0, y + l.fs * 0.36], width: Math.max(1, x1 - x0), height: fs, fontName: 'ocr', hasEOL: false, linha: il }); return;
      }
      var ant = l.p[i - 1], vao = ant ? w.b.x0 - ant.b.x1 : 0, nome = w.ng ? 'ocr-Bold' : 'ocr';
      if (run && run.fontName === nome && run._it === w.it && vao < h * 3 && !(ant && ant.nota)) { run.str += (w.cola ? '' : ' ') + w.t; run.width = x1 - run.transform[4]; run._w.push(w); return; }
      fecha();
      run = { str: w.t, transform: [l.fs, 0, w.it ? l.fs * 0.21 : 0, l.fs, x0, y], width: x1 - x0, height: l.fs, fontName: nome, hasEOL: false, _it: w.it, _w: [w] };
    });
    fecha();
  });
  return out;
}

// Cabeçalho que se repete no alto (ou no pé) das páginas e numa delas saiu com letra trocada ("CTÊNCIA"): vale o texto da maioria.
// Sem isto, a cópia errada não é reconhecida como cabeçalho e vira título de capítulo.
function distancia(a, b, lim) {
  if (Math.abs(a.length - b.length) > lim) return lim + 1;
  var ant = [], i, j; for (j = 0; j <= b.length; j++) ant[j] = j;
  for (i = 1; i <= a.length; i++) { var at = [i]; for (j = 1; j <= b.length; j++) at[j] = Math.min(ant[j] + 1, at[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); ant = at; }
  return ant[b.length];
}
function igualarCabecalhos(pgs) {
  var cand = [], conta = {}, textos = {};
  pgs.forEach(function (pg) {
    var ls = linhasEmOrdem(pg); if (ls.length < 4) return;
    [ls[0], ls[ls.length - 1]].forEach(function (l, pe) {
      var ws = l.p.filter(function (w) { return !w.nota && !/^[\d\W]+$/.test(w.t); }); if (!ws.length || (pe ? l.b.y0 < pg.h * 0.85 : l.b.y1 > pg.h * 0.2)) return;
      var tx = ws.map(function (w) { return w.t; }), k = pe + tx.join('').toUpperCase().normalize('NFD').replace(/[^A-Z]/g, ''); if (k.length < 9) return;
      cand.push({ l: l, ws: ws, k: k }); conta[k] = (conta[k] || 0) + 1; (textos[k] = textos[k] || {})[tx.join(' ')] = (textos[k][tx.join(' ')] || 0) + 1;
    });
  });
  var bons = Object.keys(conta).filter(function (k) { return conta[k] >= 3; });
  cand.forEach(function (c) {
    if (conta[c.k] >= 3) return;
    var lim = Math.max(1, Math.floor(c.k.length * 0.12)), alvo = bons.filter(function (k) { return k[0] === c.k[0] && conta[k] >= 2 * conta[c.k] && distancia(c.k, k, lim) <= lim; }).sort(function (a, b) { return conta[b] - conta[a]; })[0];
    if (!alvo) return;
    var tx = Object.keys(textos[alvo]).sort(function (a, b) { return textos[alvo][b] - textos[alvo][a]; })[0].split(' ');
    if (tx.length === c.ws.length) c.ws.forEach(function (w, i) { w.t = tx[i]; w.ok = true; });
    else { c.ws[0].t = tx.join(' '); c.ws[0].ok = true; c.ws[0].b = { x0: c.ws[0].b.x0, y0: c.ws[0].b.y0, x1: c.ws[c.ws.length - 1].b.x1, y1: c.ws[0].b.y1 }; c.l.p = c.l.p.filter(function (w) { return w === c.ws[0] || c.ws.indexOf(w) < 0; }); }
  });
}
// Cabeçalho e rodapé correntes, e o que sobra na borda da folha. O motor do Epubly só reconhece cabeçalho que se repete em 3
// folhas; aqui basta repetir em 2 páginas, ou estar sozinho, miúdo, em cima de texto corrido.
// ANTES: o número da página ia junto com o cabeçalho que se repete ou com a sujeira da beirada, e o livro ficava com poucas páginas
// para acertar a numeração. AGORA: é anotado antes de qualquer limpeza, à parte do texto
function folios(pg) {
  var hx = pg.hx * pg.esc, L = linhasEmOrdem(pg), m = function (l) { return (l.b.y0 + l.b.y1) / 2; }, N = function (l) { return l.p.reduce(function (t, w) { return t + w.t.length; }, 0); }, out = []; if (!L.length || !pg.h) return out;
  var T = L.filter(function (l) { return N(l) > 25 && !/^\d{1,4}$/.test(l.p[0].t) && !/^\d{1,4}$/.test(l.p[l.p.length - 1].t); }), a = T.length ? Math.min.apply(null, T.map(m)) : pg.h * 0.15, z = T.length ? Math.max.apply(null, T.map(m)) : pg.h * 0.85;
  L.forEach(function (l) { var y = m(l), pe = y >= z - hx * 0.8, alto = y <= a + hx * 0.8; if (!pe && !alto || y > pg.h * 0.25 && y < pg.h * 0.75) return;
    [0, l.p.length - 1].forEach(function (i, q) { var w = l.p[i], v = l.p[i + (q ? -1 : 1)]; if (q && !i || !w || w.dv || w.c < 60 || !/^\d{1,4}$/.test(w.t) || +w.t < 1) return;
      var t = N(l), risco = v && /^[—–\-|•·]$/.test(v.t); if (v && (t > 80 || t > 25 && !risco && (q ? w.b.x0 - v.b.x1 : v.b.x0 - w.b.x1) < hx * 1.5 || !risco && !/[A-Za-zÀ-ÿ]{2}/.test(v.t) || /^(?:p|pp|v|vol|n|nº|no|cap|fig|tabela|quadro|de|em)\.?$/i.test(v.t))) return;
      out.push({ v: +w.t, c: w.c, pe: pe, y: y / pg.h, so: l.p.length === 1 }); }); });
  return out;
}
function tirarBordas(pgs, M, dic) {
  var vistos = {}, lista = [], tp = [], bs = [];
  // folha com margem enorme (livro pequeno no meio da página): "em cima" é onde o texto costuma começar
  pgs.forEach(function (pg) { var L = linhasEmOrdem(pg); if (L.length < 4) return; tp.push(Math.min.apply(null, L.map(function (l) { return l.base[0]; })) / pg.h); bs.push(Math.max.apply(null, L.map(function (l) { return l.base[0]; })) / pg.h); });
  var lt = Math.max(0.2, med(tp) + 0.03), lb = Math.min(0.85, med(bs) - 0.03);
  pgs.forEach(function (pg) {
    var L = linhasEmOrdem(pg).slice().sort(function (a, b) { return a.b.y1 - b.b.y1; }); if (L.length < 4) return;
    var meio = L.filter(function (l) { return l.n > 25; }), d = []; for (var i = 1; i < meio.length; i++) d.push((meio[i].base[0] + meio[i].base[1] - meio[i - 1].base[0] - meio[i - 1].base[1]) / 2);
    var passo = med(d) || pg.hx * pg.esc * 3, b = function (l) { return (l.base[0] + l.base[1]) / 2; };
    [0, 1].forEach(function (pe) {
      var l = pe ? L[L.length - 1] : L[0], ls = L.filter(function (q) { return Math.abs(b(q) - b(l)) < passo * 0.45; }).sort(function (a, c) { return a.b.x0 - c.b.x0; }), resto = L.filter(function (q) { return ls.indexOf(q) < 0; });
      // ANTES: "1034 | THE AMERICAN REVIEW | VOL. 64", lido em três pedaços na mesma altura, não era visto como cabeçalho. AGORA: vale a fileira inteira
      if (!resto.length) return; var viz = pe ? resto[resto.length - 1] : resto[0], t = ls.map(function (q) { return q.p.map(function (w) { return w.nota ? '' : w.t; }).join(' '); }).join(' '); if (ls.length > 1) l = ls.slice().sort(function (a, c) { return c.n - a.n; })[0];
      if (pe ? b(l) < pg.h * lb : b(l) > pg.h * lt) return;
      var k = pe + t.toUpperCase().normalize('NFD').replace(/[^A-Z]/g, ''), o = { pg: pg, l: l, ls: ls, k: k, t: t, viz: viz, longe: Math.abs(b(viz) - b(l)) > passo * 1.35, pe: pe, y: b(l) / pg.h, x0: l.b.x0 / pg.w, x1: l.b.x1 / pg.w };
      if (k.length >= 7) vistos[k] = (vistos[k] || 0) + 1; lista.push(o);
    });
    // borda (4% de cima e de baixo): fica a linha comprida e legível, ou a que continua o texto na distância normal
    var fora = []; [L, L.slice().reverse()].forEach(function (S, baixo) {
      var perto = null; S.slice().reverse().forEach(function (l) {
        var y = b(l) / pg.h; if (baixo ? y <= 0.96 : y >= 0.04) { perto = l; return; }
        var mesma = perto && Math.abs(b(perto) - b(l)) < passo * 0.5;
        var texto = l.n >= 30 && l.p.length >= 4 && !lixo(l, dic);   // nota de rodapé longe do corpo
        if (!texto && (!perto || Math.abs(b(perto) - b(l)) > passo * 1.9 || !mesma && (lixo(l, dic) || l.n < 3))) fora.push(l); else perto = l; }); });
    if (fora.length) pg.l = pg.l.filter(function (l) { return fora.indexOf(l) < 0; });
  });
  // ANTES: cabeçalho só contava como repetido se lido igualzinho; "Peoples’ History" / "Peoples History" ficavam no texto.
  // AGORA: valem as páginas vizinhas com texto quase igual, ou parecido e no mesmo lugar da folha
  lista.forEach(function (o, i) {
    var n = vistos[o.k] || 0; if (n < 4 && o.k.length >= 9 && !/^\W*(?:cap[íi]t|parte|livro|anexo|ap[êe]nd|quadro|tabela|gr[áa]f|fig|mapa)/i.test(o.t)) {   // "TABELA XXIV" não é repetição de "TABELA XXIII"
      var v = 1; for (var j = Math.max(0, i - 24); j < Math.min(lista.length, i + 25); j++) { var q = lista[j]; if (q === o || q.pe !== o.pe || q.k.length < 9) continue;
      var tam = Math.max(q.k.length, o.k.length), lugar = Math.abs(q.y - o.y) < 0.008 && (Math.abs(q.x0 - o.x0) < 0.015 || Math.abs(q.x1 - o.x1) < 0.015), lim = Math.floor(tam * (lugar ? 0.35 : 0.12)); if (q.k === o.k || distancia(q.k, o.k, lim) <= lim) v++; } n = Math.max(n, v); }
    // ANTES: "ADI Nº 1512-5/RR 4797" e "MS n. 20.615-0 233 05", quase só algarismos, ficavam no meio do texto. AGORA: fileira afastada do texto, no mesmo lugar
    // da folha em boa parte das páginas, é cabeçalho mesmo quando a leitura sai diferente em cada uma
    var alg = function (q) { var t = q.t.replace(/[^A-Za-zÀ-ÿ\d]/g, ''); return t.length > 2 && t.replace(/\D/g, '').length >= t.length * 0.5; };
    if (!o.pe && o.longe && n < 5 && o.t.length < 60) { var ig = lista.filter(function (q) { return !q.pe && q.longe && Math.abs(q.y - o.y) < 0.013 && (alg(o) ? alg(q) : !alg(q) && q.t.length < 60 && (Math.abs(q.x0 - o.x0) < 0.015 || Math.abs(q.x1 - o.x1) < 0.015)); }).length;
      if (ig >= 5 && ig >= pgs.length * 0.4) { n = 5; o.fixo = true; } }
    // ANTES: carimbo da biblioteca por cima do rodapé ("Jamais Fomos Mibtiveca Serorial! de Cipcias") virava parágrafo e partia a frase da virada. AGORA: na altura do rodapé
    // e com o mesmo começo dele, é rodapé; o risco solto entre ele e o texto sai junto
    if (n < 4 && o.pe && o.k.length > 9) { var ro = lista.filter(function (q) { return q !== o && q.pe && vistos[q.k] >= 4 && q.k.length >= 9 && Math.abs(q.y - o.y) < 0.02 && o.k.slice(0, Math.max(9, Math.ceil(q.k.length * 0.6))) === q.k.slice(0, Math.max(9, Math.ceil(q.k.length * 0.6))); })[0];
      if (ro) { n = 5; o.fixo = o.longe = true; if (o.viz.n < 12 && !/[a-zà-ÿ]{4}/i.test(o.viz.p.map(function (w) { return w.t; }).join(' '))) o.ls = o.ls.concat([o.viz]); } }
    o.vez = n; });
  lista.forEach(function (o) {
    var l = o.l, repete = o.fixo || o.vez >= 2 && o.k.length >= 9 && l.fs <= M.corpo * (o.vez >= 4 ? 1.2 : 1.08);
    var sozinho = !o.pe && o.k.length >= 7 && o.longe && l.fs < M.corpo * 0.93 && o.t.length < 60 && o.viz.n > 25 && Math.abs(o.viz.fs / M.corpo - 1) < 0.08 && !/[.:;]$/.test(o.t) && !/^\W*(?:cap|parte|livro|se[cç]|t[ií]tulo|anexo|ap[eê]ndice|quadro|tabela|fig)/i.test(o.t);
    // cabeçalho de duas linhas miúdas ("CAPÍTULO 2 / TEORIAS DEMOCRÁTICAS"): a de cima se repete e a de baixo está longe do texto
    if (!o.longe && !o.pe && repete && o.vez >= 3 && l.fs < M.corpo * 0.8 && o.viz.fs < M.corpo * 0.8 && o.viz.n < 60) {
      var yv = (o.viz.base[0] + o.viz.base[1]) / 2, abaixo = o.pg.l.filter(function (q) { return (q.base[0] + q.base[1]) / 2 > yv + 4; }).map(function (q) { return (q.base[0] + q.base[1]) / 2; });
      if (abaixo.length && Math.min.apply(null, abaixo) - yv > o.pg.hx * o.pg.esc * 3.5) { o.ls = o.ls.concat([o.viz]); o.longe = true; } }
    if (o.longe && repete || sozinho) {
      var dono = null, num = null; o.ls.forEach(function (q) { q.p.forEach(function (w, i) { if (!num && !w.nota && /^\d{1,4}$/.test(w.t) && (i === 0 || i === q.p.length - 1)) { num = w; dono = q; } }); });
      o.pg.l = o.pg.l.filter(function (q) { return o.ls.indexOf(q) < 0; });
      if (num) o.pg.l.push(Object.assign({}, dono, { p: [num], b: num.b, n: num.t.length }));   // o número da página fica: o motor usa
    }
  });
}
// Subtítulo: linha centralizada, um pouco maior que o corpo e com espaço em cima e embaixo. O motor pede uma diferença de
// tamanho maior do que a de muitos livros; aqui a posição na página já diz o que é.
function realcarTitulos(pgs, M) {
  var alvo = Math.round(M.corpo * 1.3 * 2) / 2, b = function (l) { return (l.base[0] + l.base[1]) / 2; };
  pgs.forEach(function (pg) {
    var L = linhasEmOrdem(pg).slice().sort(function (a, c) { return b(a) - b(c); }), m = L.filter(function (l) { return l.n > 25; }), d = []; if (m.length < 8) return;
    for (var i = 1; i < m.length; i++) d.push(b(m[i]) - b(m[i - 1]));
    var passo = med(d), x0 = med(m.map(function (l) { return l.b.x0; })), x1 = med(m.map(function (l) { return l.b.x1; })), larg = x1 - x0; if (!(passo > 0) || !(larg > 0)) return;
    L.forEach(function (l, i) {
      var t = l.p.map(function (w) { return w.nota ? '' : w.t; }).join(' ').trim(), viz = L[i + 1], ant = L[i - 1];
      if (!viz || l.fs < M.corpo * 1.1 || l.fs >= alvo || l.n < 5 || t.length > 90 || /[.,;:-]$/.test(t) || !/^["“‘«(]?[A-ZÀ-Þ\d]/.test(t)) return;
      if (Math.abs((l.b.x0 + l.b.x1) / 2 - (x0 + x1) / 2) > larg * 0.07 || l.b.x1 - l.b.x0 > larg * 0.92 || l.b.x0 < x0 + larg * 0.02) return;
      if (ant && b(l) - b(ant) < passo * 1.45 || b(viz) - b(l) < passo * 1.25) return;
      l.fs = alvo;
    });
  });
}
// Título de seção em letra do tamanho do texto, isolado por espaço em cima e embaixo ("XII - Política Agrícola", "VII - O Estado a Serviço da / Sociedade").
// ANTES: em página de duas colunas grudava na primeira linha do parágrafo e saía como citação. AGORA: vira título quando é numerado, ou quando está em negrito e no meio da coluna
function titulosIsolados(pgs, M) {
  var y = function (l) { return (l.base[0] + l.base[1]) / 2; }, diz = function (l) { return l.p.map(function (w) { return w.nota ? '' : w.t; }).join(' ').trim(); };
  pgs.forEach(function (pg) {
    var L = linhasEmOrdem(pg), hx = pg.hx * pg.esc, cima = acimaDe(L, hx), ps = []; if (L.length < 12) return;
    L.forEach(function (l, i) { if (cima[i] && l.n > 15 && cima[i].n > 15) ps.push(y(l) - y(cima[i])); }); var passo = med(ps); if (!passo) return;
    var forte = function (l) { var v = l.p.filter(function (w) { return w.n && w.t.length > 2; }).map(function (w) { return w.n * l.hx / l.fs; }); return v.length && med(v) > pg.t50 * 1.14; };
    L.forEach(function (l, i) {
      var t = diz(l); if (l.ca || Math.abs(l.fs / M.corpo - 1) > 0.12 || !/^["“«(]?[A-ZÀ-Þ\d]/.test(t) || cima[i] && y(l) - y(cima[i]) < passo * 1.5) return;
      var num = /^(?:[IVXLC]{1,6}|\d{1,2}(?:\.\d{1,2})*) ?[-–—] ?["“]?[A-ZÀ-Þ]/.test(t), g = [l], u = l;
      for (var k = 0; k < 2; k++) { var z = L.filter(function (o, j) { return cima[j] === u; }).sort(function (a, b) { return y(a) - y(b); })[0]; if (!z || y(z) - y(u) > passo * 1.3 || z.ca) break; g.push(z); u = z; }
      var fim = L.filter(function (o, j) { return cima[j] === u; }).sort(function (a, b) { return y(a) - y(b); })[0], tudo = g.map(diz).join(' '); if (!fim || y(fim) - y(u) < passo * 1.4 || tudo.length > 110 || /[.,;:]$/.test(tudo) || g.some(function (q) { return q.p.some(function (w) { return w.nota; }); })) return;
      if (!num) { var col = L.filter(function (o) { return o.n > 15 && Math.min(o.b.x1, l.b.x1) - Math.max(o.b.x0, l.b.x0) > hx * 2; }); if (col.length < 6 || tudo.replace(/[^A-Za-zÀ-ÿ]/g, '').length < 5) return; var x0 = med(col.map(function (o) { return o.b.x0; })), x1 = med(col.map(function (o) { return o.b.x1; })), larg = x1 - x0;
        if (!g.every(function (q) { return forte(q) && Math.abs((q.b.x0 + q.b.x1) / 2 - (x0 + x1) / 2) < larg * 0.07 && q.b.x1 - q.b.x0 < larg * 0.92; })) return; }
      g.forEach(function (q, z) { q.tit = z ? 2 : 1; });   // o index.html já tem a marca de subtítulo na letra do texto (_subHead)
    });
  });
}
// Título de seção impresso na margem, ao lado do parágrafo ("Grandes / esperanças / ou alianças / perigosas?"): vira uma linha só, acima do parágrafo.
// Nota de margem (letra comum) faz o mesmo caminho, sem virar título.
function trazerDaMargem(pgs, M) {
  var alvo = Math.round(M.corpo * 1.3 * 2) / 2, b = function (l) { return (l.base[0] + l.base[1]) / 2; };
  pgs.forEach(function (pg) {
    var L = linhasEmOrdem(pg).slice().sort(function (a, c) { return b(a) - b(c); }), m = L.filter(function (l) { return l.n > 25; }), d = [], hx = pg.hx * pg.esc; if (m.length < 8) return;
    for (var i = 1; i < m.length; i++) d.push(b(m[i]) - b(m[i - 1])); var passo = med(d); if (!(passo > 0)) return;
    var es = m.map(function (l) { return l.b.x0; }).sort(function (a, c) { return a - c; }), ds = m.map(function (l) { return l.b.x1; }).sort(function (a, c) { return a - c; }), x0 = es[Math.floor(es.length * 0.08)], x1 = ds[Math.floor(ds.length * 0.92)];
    var fora = L.filter(function (l) { return (l.b.x1 < x0 - hx * 0.6 || l.b.x0 > x1 + hx * 0.6) && l.n >= 1 && !l.p.some(function (w) { return w.nota; }) && !/^\W*\d{1,4}\W*$/.test(l.p.map(function (w) { return w.t; }).join('')); }); if (!fora.length || fora.length > 14) return;
    var grupos = []; fora.forEach(function (l) { var g = grupos[grupos.length - 1], u = g && g[g.length - 1]; if (u && b(l) - b(u) < passo * 1.6 && (u.b.x0 < x0) === (l.b.x0 < x0)) g.push(l); else grupos.push([l]); });
    if (grupos.length > 3) return;   // bibliografia com o autor na coluna da esquerda, tabela
    grupos.forEach(function (g) {
      var letras = g.reduce(function (s, l) { return s + l.p.reduce(function (z, w) { return z + w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length; }, 0); }, 0); if (letras < 4 || g.length > 8) return;
      var corpoHx = med(m.map(function (l) { return l.hx; })), grande = med(g.map(function (l) { return l.hx; })) > corpoHx * 1.1 || g.filter(function (l) { return l.p.every(function (w) { return w.ng; }); }).length > g.length / 2;
      var dono = m.filter(function (l) { return b(l) > b(g[0]) - passo * 0.6; })[0]; if (!dono) return;
      var i = m.indexOf(dono), ant = m[i - 1], ps = []; g.forEach(function (l) { l.p.forEach(function (w) { var u = ps[ps.length - 1]; if (u && l.p[0] === w && /[a-zà-ÿ]-$/.test(u.t) && /^[a-zà-ÿ]/.test(w.t)) { u.t = u.t.slice(0, -1) + w.t; return; } ps.push(w); }); });
      var y = ant && b(dono) - b(ant) < passo * 3 ? (b(dono) + b(ant)) / 2 : b(dono) - passo * 1.4, x = x0 + (grande ? 0 : hx * 2), h = hx * 1.6;
      ps.forEach(function (w) { var larg = Math.max(hx, (w.b.x1 - w.b.x0)); w.b = { x0: x, y0: y - h, x1: x + larg, y1: y }; x += larg + hx * 0.7; });
      var nova = Object.assign({}, g[0], { p: ps, base: [y, y], b: { x0: ps[0].b.x0, y0: y - h, x1: ps[ps.length - 1].b.x1, y1: y }, n: ps.reduce(function (s, w) { return s + w.t.length; }, 0), fs: grande ? alvo : g[0].fs, daMargem: true });
      pg.l = pg.l.filter(function (l) { return g.indexOf(l) < 0; }); pg.l.push(nova); pg.l.sort(function (a, c) { return b(a) - b(c); });
    });
  });
}
// Item de lista com a continuação recuada: "a) assumir um papel…" numa linha e o resto mais para dentro. O motor lia o recuo como citação e
// quebrava a frase no meio. Aqui o item passa a ter a forma de um parágrafo comum: primeira linha recuada, as outras na margem.
function itensDeLista(pgs) {
  var b = function (l) { return (l.base[0] + l.base[1]) / 2; }, marca = /^(?:\(?[a-zA-Z]\)|\(?[ivxIVX]{1,4}\)|\(?\d{1,2}\)|\d{1,2}\.|[•●■▪])/;
  function mover(l, x) { l.p[0].b = Object.assign({}, l.p[0].b, { x0: x }); l.b = Object.assign({}, l.b, { x0: x }); }
  pgs.forEach(function (pg) {
    var L = linhasEmOrdem(pg).slice().sort(function (a, c) { return b(a) - b(c); }), m = L.filter(function (l) { return l.n > 25; }), hx = pg.hx * pg.esc, d = []; if (m.length < 8) return;
    for (var i = 1; i < m.length; i++) d.push(b(m[i]) - b(m[i - 1])); var passo = med(d), dir = m.map(function (l) { return l.b.x1; }).sort(function (a, c) { return a - c; }), x1 = dir[Math.floor(dir.length * 0.9)];
    var es = m.map(function (l) { return l.b.x0; }).sort(function (a, c) { return a - c; }), x0 = es[Math.floor(es.length * 0.1)]; if (!(passo > 0) || es[Math.floor(es.length * 0.95)] - x0 > (x1 - x0) * 0.4) return;   // duas colunas: fica como está
    L.forEach(function (l, i) {
      if (!l.p[0] || l.p[0].nota || l.n < 20 || !marca.test(l.p[0].t) || l.b.x0 < x0 - hx || l.b.x1 < x1 - (x1 - x0) * 0.2) return;
      var c = []; for (var j = i + 1; j < L.length && c.length < 25; j++) { var q = L[j], r = q.b.x0 - l.b.x0; if (b(q) - b(L[j - 1]) > passo * 1.4 || marca.test(q.p[0].t) || q.p[0].nota || r < hx * 0.7 || r > hx * 6 || c.length && Math.abs(q.b.x0 - c[0].b.x0) > hx * 0.8) break; c.push(q); }
      if (!c.length) return; var raso = l.b.x0 - x0 < hx; c.forEach(function (q) { mover(q, x0); }); if (raso) mover(l, x0 + Math.min(hx * 1.5, (l.p[0].b.x1 - x0) * 0.6));
    });
  });
}
// "pareceu-" no fim da linha e "-me" no começo da outra: o hífen repetido é regra de quebra, não faz parte da palavra
// ANTES: quando "-me" era a linha inteira, ela ficava vazia e a volta seguinte parava a conversão. AGORA: linha vazia é pulada (!a)
function juntarHifen(pgs, duv) {
  var pend = duv.map(function (d) { return d.w; });
  pgs.forEach(function (pg) { var L = linhasEmOrdem(pg); L.forEach(function (l, i) {
    var q = L[i + 1], a = l.p[l.p.length - 1], z = q && q.p[0]; if (!a || !z || a.nota || z.nota || pend.indexOf(a) >= 0 || pend.indexOf(z) >= 0) return;
    if (/[A-Za-zÀ-ÿ]-$/.test(a.t) && /^-[A-Za-zÀ-ÿ]/.test(z.t)) { a.t += z.t.slice(1); q.p.shift(); if (q.p[0]) q.p[0].b = { x0: z.b.x0, y0: q.p[0].b.y0, x1: q.p[0].b.x1, y1: q.p[0].b.y1 }; } });   // a linha continua começando na margem
    pg.l = pg.l.filter(function (l) { return l.p.length; }); });
}
// Carimbo ("Biblioteca Setorial de Ciências Sociais e Humanidades") batido no pé de várias folhas, cada vez lido de um jeito: sai a linha cujas palavras
// compridas reaparecem, mais ou menos iguais, na mesma beirada de outras duas folhas. A sigla solta em cima dele ("U F R G S") sai junto
function tirarCarimbo(pgs) {
  // ANTES: carimbo torto no pé da folha ("UFRGS de Eno 6") virava título. AGORA: poucas palavras mal lidas numa caixa bem mais alta que a letra = carimbo, sai
  pgs.forEach(function (pg) { pg.l = pg.l.filter(function (l) { var c = l.p.reduce(function (s, w) { return s + (w.c || 0); }, 0) / Math.max(1, l.p.length); return !(l.b.y0 > pg.h * 0.87 && l.p.length && l.p.length <= 6 && !l.p.some(function (w) { return w.nota || /\b(?:1[89]|20)\d\d\b/.test(w.t); }) && l.b.y1 - l.b.y0 > (l.hx || pg.hx * pg.esc) * 4 && c < 88); }); });
  var C = []; pgs.forEach(function (pg, n) { pg.l.forEach(function (l) { var y = (l.b.y0 + l.b.y1) / 2 / pg.h, z = y > 0.87 ? 1 : -1; if (z < 0 || l.p.length > 14) return;   // só no pé: o alto é do cabeçalho corrente, que tem regra própria
   
    var ps = l.p.map(function (w) { return w.t.toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''); }).filter(function (t) { return t.length >= 6; }); if (ps.length >= 3) C.push({ pg: pg, n: n, z: z, l: l, ps: ps }); }); });
  C.forEach(function (a) { var vistas = {}; C.forEach(function (b) { if (b.n === a.n || b.z !== a.z) return; if (a.ps.filter(function (p) { return b.ps.some(function (q) { var lim = Math.floor(p.length * 0.25); return distancia(p, q, lim) <= lim; }); }).length >= 3) vistas[b.n] = 1; });
    a.sai = Object.keys(vistas).length >= 2; });
  C.forEach(function (a) { if (!a.sai) return; var hx = a.pg.hx * a.pg.esc; a.pg.l = a.pg.l.filter(function (l) { return l !== a.l && !(Math.abs(l.b.y0 - a.l.b.y0) < hx * 4 && /^[A-Z][A-Z .]{2,11}$/.test(l.p.map(function (w) { return w.t; }).join(' '))); }); });
}
// Carimbo de tombo da biblioteca, preenchido a mão, nas primeiras folhas. ANTES: "TR 13.00", "Cris 9 0951)", "PELADO, T" viravam parágrafos e a moldura do carimbo, uma figura.
// AGORA: quatro linhas curtas ou mais, seguidas, todas mal lidas (ou só com números) e sem nenhuma frase = carimbo; sai o texto e o recorte dele
function carimboDeTombo(folhas, dic) {
  if (!dic) return; folhas.slice(0, 6).concat(folhas.slice(-3)).forEach(function (f) { f.paginas.forEach(function (p) {
    if (!p.l || p.tombo) return; var hx = p.hx * p.esc, L = p.l.filter(function (l) { return l.p.length; }).sort(function (a, b) { return a.b.y0 - b.b.y0; }), g = [], G = [g];
    function ruim(l) { var c = l.p.reduce(function (s, w) { return s + (w.c || 0); }, 0) / l.p.length, let_ = l.p.filter(function (w) { return /[A-Za-zÀ-ÿ]{4}/.test(w.t); }); return l.p.length < 7 && (c < 88 && !let_.some(function (w) { return w.c > 88 && dic.conhece(miolo(w.t).toLowerCase()); }) || !let_.length && l.hx > hx * 1.3); }
    L.forEach(function (l, i) { if (!ruim(l) || i && l.b.y0 - L[i - 1].b.y1 > hx * 9) { g = []; G.push(g); if (!ruim(l)) return; } g.push(l); });
    G.forEach(function (q) { if (q.length < 4 || q.filter(function (l) { return l.p.some(function (w) { return w.c < 80; }); }).length < 3) return; p.tombo = [Math.min.apply(null, q.map(function (l) { return l.b.y0; })) - hx * 3, Math.max.apply(null, q.map(function (l) { return l.b.y1; })) + hx * 3]; p.l = p.l.filter(function (l) { return q.indexOf(l) < 0; }); });
  }); });
}
// folhas: [{ n, wPt, hPt, ox, oy, W, paginas: [ {w,h,esc,x0,x1,lado,hx,l:[...]} ] }]
// Aspa curva lida como número pequeno: “They killed the teacher.” virava "44 They killed…", uma nota de rodapé falsa que ia para o fim do capítulo.
// Só vale quando a primeira aspa que aparece depois já é a de fechar (ou quando a aberta na linha nunca fecha).
function largoComoTravessao(w, pg) { var k = pg.hx * pg.esc, n = w.b.x1 - w.b.x0; return w.t === '—' && n > k * 1.2 && n < k * 2.6 && w.b.y1 - w.b.y0 < k * 0.5; }
function aspasComoNumero(pg) {
  // aspa de abrir tomada por chamada de nota no meio da linha: “totalidade” saía "113 totalidade”"
  pg.l.forEach(function (l) { for (var i = l.p.length - 2; i >= 0; i--) { var w = l.p[i], z = l.p[i + 1]; if (w.nota && w.num == null && /^[“"]$/.test(w.antes || '') && !z.nota && /^[A-Za-zÀ-ÿ][^“”"]*[”"][.,;:)]*$/.test(z.t)) { z.t = '“' + z.t; z.b = Object.assign({}, z.b, { x0: w.b.x0 }); l.p.splice(i, 1); } } });
  // a releitura de um vão às vezes repete um pedaço da palavra vizinha ("“to" + "totalidade”"): sai o pedaço
  var hx = pg.hx * pg.esc, y = function (l) { return (l.base[0] + l.base[1]) / 2; };
  pg.l.forEach(function (a) { if (a.p.length > 5) return; pg.l.forEach(function (b) { if (a === b || b.p.length <= a.p.length || Math.abs(y(a) - y(b)) > hx * 0.6) return;
    a.p = a.p.filter(function (w) { var t = miolo(w.t).toLowerCase(); return w.nota || !t || !b.p.some(function (v) { var u = miolo(v.t).toLowerCase(), c = Math.min(w.b.x1, v.b.x1) - Math.max(w.b.x0, v.b.x0); return !v.nota && v.c >= w.c - 10 && c > (w.b.x1 - w.b.x0) * 0.5 && (u.indexOf(t) === 0 || u.slice(-t.length) === t); }); }); }); });
  pg.l = pg.l.filter(function (l) { return l.p.length; });
  // "Decreto Nº 1.775/96" lido como "775/96": o segundo leitor viu o milhar e ele não aparece do nada
  pg.l.forEach(function (l) { l.p.forEach(function (w) { if (w.dv && /^\d{3}(?!\d)/.test(w.t) && /^\d{1,3}\./.test(w.dv) && w.dv.replace(/^\d{1,3}\./, '') === w.t) { var x = w.t; w.t = w.dv; w.dv = x; } }); });
  // parágrafo que começa por "chamada de nota" ("45 A homeostasia"), encostada na palavra, e depois fecha aspas que não abriu: era a aspa de abrir
  pg.l.forEach(function (l, i) { var a = l.p[0], b = l.p[1]; if (!b || !a.nota || b.nota || l.p.length < 5 || !/^[A-Za-zÀ-ÿ]/.test(b.t) || b.b.x0 - a.b.x1 > hx * 0.8 || !/^[“"]$/.test(a.antes || '') || l.b.y0 > pg.h * 0.8) return;
    var ab = 0, fe = 0; for (var j = i; j < pg.l.length && j < i + 25; j++) { var m = pg.l[j]; if (j > i && (y(m) - y(pg.l[j - 1]) > hx * 3.4 || y(m) < y(pg.l[j - 1]))) break; m.p.forEach(function (w) { ab += (w.t.match(/“/g) || []).length; fe += (w.t.match(/”/g) || []).length; }); }
    if (fe !== ab + 1) return; b.t = '“' + b.t; b.b = Object.assign({}, b.b, { x0: a.b.x0 }); l.p.shift(); });
  // "‘sociedades frias ? da Amazônia": o apóstrofo que fecha, tomado por chamada de nota
  pg.l.forEach(function (l) { for (var i = l.p.length - 1; i > 0; i--) { var w = l.p[i], a = l.p[i - 1]; if (!w.nota || w.comeco || w.num != null || a.nota || !/^['’]$/.test(w.antes || '') || !/[A-Za-zÀ-ÿ]$/.test(a.t) || w.b.x0 - a.b.x1 > hx * 0.5) continue;
    var t = l.p.slice(0, i).map(function (x) { return x.nota ? '' : x.t; }).join(' '); if (/(?:^|[\s(“])‘[^‘’]*$/.test(t)) { a.t += '’'; a.b = Object.assign({}, a.b, { x1: w.b.x1 }); l.p.splice(i, 1); } } });
  // "6 encontrar": aspa de abrir, no alto e encostada na primeira palavra
  pg.l.forEach(function (l) { var a = l.p[0], b = l.p[1]; if (b && /^(?:6|66|44)$/.test(a.t) && !b.nota && /^[a-zà-ÿ]{2,}/.test(b.t) && b.b.x0 - a.b.x1 < hx * 0.6 && a.b.y1 < y(l) - hx * 0.4) { b.t = '“' + b.t; b.b = Object.assign({}, b.b, { x0: a.b.x0 }); l.p.shift(); } });
  pg.l.forEach(function (l) { if (l.p.length < 3) return; var a = l.p[0], z = l.p[l.p.length - 1], q = function (ps) { return (ps.map(function (w) { return w.t; }).join(' ').match(/[“”‘"«»]/g) || []); }, d;
    if (/^(?:44|66|11)$/.test(a.t)) { d = q(l.p.slice(1)); if (d[0] === '”') { l.p[1].t = '“' + l.p[1].t; l.p.shift(); return; } }
    if (/^(?:44|66|99)$/.test(z.t) && z.nota) { d = q(l.p.slice(0, -1)); var u = d[d.length - 1], w = l.p[l.p.length - 2]; if ((u === '“' || u === '‘') && /[.,!?]$/.test(w.t)) { w.t += '”'; l.p.pop(); } }
  });
}
function miolo(t) { return PONTA.exec(t)[2]; }
// palavras lidas com segurança em qualquer página do livro
function vocabulario(pgs) { var v = new Map(); pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p.forEach(function (w) { if (w.nota || w.dv || w.c < 88) return; var m = miolo(w.t); if (m.length > 3) v.set(m, (v.get(m) || 0) + 1); }); }); }); return v; }
// ANTES: na discordância com o texto do primeiro leitor mantido, a sugestão certa só entrava se a pessoa tocasse nela ("(Latour, 19882)" / "1988a").
// AGORA: entra sozinha nos casos em que o gabarito mostrou que ela acerta; nos outros continua indo para a conferência
// risco ou dobra na margem come a última letra da linha: "um quarto do trabalh", "constituições polít / cas". Volta quando só uma palavra cabe ali
function pontaComida(pg, dic, livro) {
  var L = linhasEmOrdem(pg), hx = pg.hx * pg.esc, ds = L.filter(function (l) { return l.p.length > 5; }).map(function (l) { return l.p[l.p.length - 1].b.x1; }).sort(function (a, b) { return a - b; }); if (ds.length < 8) return;
  L.forEach(function (l, i) {
    var u = l.p[l.p.length - 1], m, best = null, bf = -5.2, seg = -99; if (l.p.length < 6 || u.nota || !/^[a-zà-ÿ]{4,}$/.test(m = u.t.replace(/^[“"(]/, '')) || dic.conhece(m) && dic.f(m) > -7 || livro.get(m) > 1) return;
    var perto = ds.filter(function (x) { return x > u.b.x1 + hx * 0.3 && x < u.b.x1 + hx * 3; }), de = linhaDeBaixo(L, i), z = de && de.p[0] && !de.p[0].nota && /^[a-zà-ÿ]{2,}[.,;:)”]*$/.test(de.p[0].t) ? miolo(de.p[0].t) : ''; if (perto.length < ds.length * 0.5) return;
    'aeiosrmlz'.split('').forEach(function (c) { [[m + c, m + c], z && dic.f(z) < -5 ? [m + c + z, m + c + '-'] : null].forEach(function (q) { if (!q) return; var x = dic.f(q[0]); if (x > bf) { seg = bf; bf = x; best = q[1]; } else if (x > seg) seg = x; }); });
    if (!best || bf - seg < 0.55 || bf - dic.f(m) < 2.5) return; u.t1 = u.t; u.dv = u.t; u.t = u.t.slice(0, u.t.length - m.length) + best; u.sim = 0; u.c = Math.min(u.c, 70); });
}
function preferirOutra(w, an, de, dic, livro, antesDe, depoisDe) {
  if (!w.dv || w.nota) return; var q = PONTA.exec(w.t), m = q[2], d = miolo(w.dv), x, n = function (t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }; if (!d) return;
  function fica(t, certo) { w.t1 = w.t; w.t = t; w.dv = certo ? null : w.t1; if (certo) w.c = Math.max(w.c, 90); }
  var FIM = { 'á': 'ar', 'ê': 'er', 'í': 'ir', 'ô': 'or' };
  function existe(t) { var v = dic && /^(.{2,}?)([áêíô])-l[oa]s?$/.exec(t.toLowerCase()); return dic && dic.conhece(t.toLowerCase()) || livro.has(t) || v && dic.conhece(v[1] + FIM[v[2]]); }   // "[rea]lizá-lo" vem de "realizar"
  // nenhum dos dois acertou, mas os dois erram em volta da mesma palavra: "continuemios" / "continuernos"
  if (dic && !existe(m) && !existe(d) && !antesDe && !depoisDe && /^[a-zà-ÿ]{6,}$/.test(m)) { var alvo = dic.conhece(d.replace(/rn/g, 'm')) ? d.replace(/rn/g, 'm') : dic.vizinho(m); if (alvo && alvo !== m && dic.f(alvo) > -6.3 && distancia(n(alvo), n(m), 9) <= 1 && distancia(n(alvo), n(d.replace(/rn/g, 'm')), 9) <= 3) return fica(q[1] + alvo + q[3], false); }
  if (w.t1) return;   // já é a leitura do segundo leitor
  if ((x = /^((?:1[5-9]|20)\d\d)\d$/.exec(m)) && new RegExp('^' + x[1] + '[a-h]$').test(d)) return fica(q[1] + d + q[3], true);
  if (/^[1568]$/.test(m) && /^[SLIJGB]$/.test(d) && an && !an.nota && /^\W?[A-ZÀ-Þ][A-Za-zÀ-ÿ'’-]*[.,]?$/.test(an.t) && /[.,]/.test(w.t)) return fica(q[1] + d + '.' + (/^,/.test(q[3]) && /,/.test(w.dv) ? ',' : ''), true);   // inicial do nome: "SHAPIN 5."
  if (/^[06]$/.test(w.t) && d === 'o' && de && !/^\d/.test(de.t)) return fica('o', true);
  if ((x = /^[ldnsqjcLD][’'](.{3,})$/.exec(d)) && m.length <= d.length && n(m).slice(-x[1].length) === n(x[1])) return fica(q[1] + d + q[3], true);   // "Panthropologie" / "l'anthropologie"
  if (/^\W?https?:\/\/\w/.test(w.dv) && !/^\W?https?:\/\/\w/.test(w.t) && Math.abs(w.dv.length - w.t.length) < 6) return fica(w.dv, false);
  if (/^[eao]$/i.test(d) && m.toLowerCase() === d.toLowerCase() + d.toLowerCase()) return fica(q[1] + d + q[3], true);   // "Ee"
  if (dic && /^\d{2,4}$/.test(m) && w.c < 70 && /^[a-zà-ÿ]{3,}$/.test(d) && dic.conhece(d) && an && !an.nota && /^[a-zà-ÿ]+$/.test(an.t)) return fica(q[1] + d + q[3], false);   // "para 1850 a" / "isso"
  if (/\d/.test(m + d) || / /.test(d) || Math.abs(m.length - d.length) > 3 || d.length < 3) return;
  // metade de palavra partida no fim da linha ("trabalha- / dor"): vale a palavra inteira
  function sabe(t) { return existe(t) || depoisDe && existe(t.replace(/-$/, '') + depoisDe) || antesDe && existe(antesDe + t); }
  var cm = sabe(m), cd = sabe(d), lon = distancia(n(m), n(d), 99) / Math.max(m.length, d.length);
  if (cd && !cm && lon <= (dic ? 0.7 : 0.5)) return fica(q[1] + d + q[3], true);
  if (!cm && w.c < 60 && lon <= 0.5) return fica(q[1] + d + q[3], false);
}
// nota do tradutor com "*" num livro sem notas numeradas: o leitor de números via um "3" no asterisco de baixo, a chamada e a nota não casavam e a
// nota entrava no meio do parágrafo. Vale o "*" quando é a única nota do pé e não há notas numeradas por perto
function soAsteriscos(folhas) {
  var P = [].concat.apply([], folhas.map(function (f) { return f.paginas; })), S = /^\*{1,3}$/;
  var pes = P.map(function (p) { return (p.l || []).filter(function (l) { var w = l.p[0]; return w && w.nota && w.comeco && w.b.y0 > p.h * 0.35 && !(l.p.length < 9 && p.l.every(function (o) { return o === l || o.b.y0 < l.b.y0 - p.hx * p.esc * 3 || Math.abs(o.b.y0 - l.b.y0) < p.hx * p.esc; })); }).map(   // sem o rodapé "46   Bruno Latour"
    function (l) { return l.p[0]; }); });
  P.forEach(function (p, i) { if (pes[i].length !== 1 || !S.test(pes[i][0].antes || '')) return;
    for (var j = Math.max(0, i - 6); j < Math.min(P.length, i + 7); j++) if (j !== i && pes[j].some(function (w) { return w.num != null && P[j].l.some(function (l) { return l.p[0] === w && l.b.y0 > P[j].h * 0.45 && l.p.slice(1).some(function (q) { return /[a-zà-ÿ]{2}/.test(q.t); }) && !(w.num === 1 && l.p.slice(2).some(function (q) { return /^(?:2|I)[.,]$/.test(q.t); })) && (l.hx || (l.b.y1 - l.b.y0) / 2) < P[j].hx * P[j].esc * 0.98; }); })) return;   // os números do sumário ("1 CRISE") e da ficha ("1. Filosofia francesa. 2. Filosofia moderna") não são notas
    var ch = []; p.l.forEach(function (l) { l.p.forEach(function (w, k) { if (w.nota && !w.comeco && !(k && /-$/.test(l.p[k - 1].t))) ch.push(w); }); });
    [pes[i][0]].concat(ch.length === 1 && S.test(ch[0].antes || '') && ch[0].num == null ? ch : []).forEach(function (w) { w.num = null; w.lido = ''; }); });
}
// as que a revisão marcou (w.sus) entram na conferência depois das leituras que não bateram; o que se resolve sozinho sai dela
function suspeitas(pgs, duv) {
  var ja = new Set(duv.map(function (d) { return d.w; })), PESO = { letra: 30, ano: 40, estranha: 45, aspas: 75 };
  pgs.forEach(function (p) { p.l.forEach(function (l) { l.p.forEach(function (w, i) { if (!w.sus || w.nota || !w.f || ja.has(w)) return; var a = l.p[i - 1], z = l.p[i + 1];
    duv.push({ w: w, peso: PESO[w.sus] || 60, ou: w.sug || (w.antesRev && w.antesRev !== w.t ? w.antesRev : ''), folha: p.folha, lado: p.lado, caixa: w.f, antes: a && !a.nota ? a.t : '', depois: z && !z.nota ? z.t : '' }); }); }); });
  // ANTES: "et al." contra "er al.", "https://" contra "htps://" e "44-99" contra "44-9" (o segundo leitor come número repetido) enchiam a lista. AGORA: não são dúvida
  for (var i = duv.length - 1; i >= 0; i--) { var d = duv[i], t = d.w.t, o = d.ou; if (!o) continue;
    if (/^\(?et$/.test(t) && /^al\b/.test(d.depois) || /^al\./.test(t) && /et$/.test(d.antes)) { duv.splice(i, 1); continue; }
    if (/:\/\//.test(t)) { if (t.replace(/^[^\/]*\/\//, '') === o.replace(/^[^\/]*\/*/, '')) { duv.splice(i, 1); continue; } d.peso += 80; continue; }
    var n = t.replace(/\D/g, ''), m = o.replace(/\D/g, ''); if (/^[(\[]?\d+(?:[-–]\d+)?[.,;:)\]]*$/.test(t) && m.length === n.length - 1 && /^\d/.test(o)) for (var k = 0; k < n.length; k++) if ((n[k] === n[k - 1] || n[k] === n[k + 1]) && n.slice(0, k) + n.slice(k + 1) === m) { duv.splice(i, 1); break; } }
}
function montar(folhas, dic) {
  var usaDic = !!dic;
  var pgs = [];
  soAsteriscos(folhas); tirarDePe([].concat.apply([], folhas.map(function (f) { f.paginas.forEach(function (p) { p.l = p.l || []; }); return f.paginas; })));
  folhas.forEach(function (f) { f.paginas.forEach(function (p) { p.pt = f.wPt / f.W; p.folha = f.n; p.l = p.l || []; p.fol = p.l.length ? folios(p) : []; if (p.l.length) { semRepetidas(p); pontasSoltas(p, dic); partirNaRua(p); travessaoNoFim(p, dic); limparRuido(p); aspasComoNumero(p); tirarCiscos(p); tirarBeirada(p, dic); pontaEsticada(p); ciscoNaPonta(p); caixas(p); pgs.push(p); } }); });
  carimboDeTombo(folhas, dic);
  folhas.forEach(function (f) { f.regioes = []; f.paginas.forEach(function (p) { f.regioes = f.regioes.concat(acharRegioes(p, f, dic)); p.l.forEach(function (l) { l.p = l.p.filter(function (w) { return w.t; }); }); }); });
  // o recorte do carimbo tirado (ver carimboDeTombo) sai junto; figura de verdade é maior
  folhas.forEach(function (f) { f.paginas.forEach(function (p) { if (p.tombo) f.regioes = f.regioes.filter(function (g) { var k = 1 / p.esc, y0 = p.tombo[0] * k, y1 = p.tombo[1] * k; return !(g.x0 < p.x0 + p.w * k && g.x1 > p.x0 && Math.min(g.y1, y1) - Math.max(g.y0, y0) > (g.y1 - g.y0) * 0.5 && g.y1 - g.y0 < p.h * k * 0.4); }); }); });
  // número de nota lido como "?" ou "»" no começo da linha: só quando o livro tem outras notas numeradas, que dizem qual é
  if (pgs.some(function (pg) { return pg.l.some(function (l) { return l.p.some(function (w) { return w.nota && w.num; }); }); })) pgs.forEach(function (pg) { pg.l.forEach(function (l) {
    var w = l.p[0]; if (l.p.length > 2 && !w.nota && /^[?»º°*]$/.test(w.t) && /^["“(]?[A-ZÀ-Þ]/.test(l.p[1].t) && l.b.y0 > pg.h * 0.35 && (w.t !== '*' || l.hx < pg.hx * pg.esc * 0.95)) { w.nota = true; w.comeco = true; w.num = null; w.lido = ''; w.antes = w.t; } }); });
  notasDoProprioNumero(pgs); notasEntreParenteses(pgs); notasComPonto(pgs); aspasDeNota(pgs);
  numerarNotas(pgs); fecharParenteses(pgs); marcadores(pgs);
  igualarCabecalhos(pgs);
  // ANTES: máquina de escrever com letra inclinada deixava o livro inteiro em itálico, aos pedaços. AGORA: inclinação que é do livro todo não é itálico
  var incl = []; pgs.forEach(function (p) { p.l.forEach(function (l) { l.p.forEach(function (w) { if (!w.nota && w.i != null && w.t.length > 4) incl.push(w.i); }); }); });
  incl.sort(function (a, b) { return a - b; }); var torto = incl.length > 50 && incl[incl.length >> 2] >= 0.15; if (torto) pgs.forEach(function (p) { p.l.forEach(function (l) { l.p.forEach(function (w) { w.i = 0; }); }); });
  if (torto && dic) letraTorta(pgs, dic);
  tirarCarimbo(pgs); var fix = corrigirTexto(pgs, dic), M = medidas(pgs, torto), duv = [];
  tirarBordas(pgs, M, dic); tirarBordas(pgs, M, dic);   // cabeçalho de duas linhas
  trazerDaMargem(pgs, M);
  itensDeLista(pgs);
  realcarTitulos(pgs, M); titulosIsolados(pgs, M);
  pgs.forEach(function (p) { estilos(p, M); });
  var livro = vocabulario(pgs); if (dic) pgs.forEach(function (p) { pontaComida(p, dic, livro); }); pgs.forEach(function (p) { var L = linhasEmOrdem(p); L.forEach(function (l, k) { l.p.forEach(function (w, i) { if (!w.dv) return;
    var fim = i === l.p.length - 1 && /[A-Za-zÀ-ÿ]-$/.test(w.t) && linhaDeBaixo(L, k), ini = !i && L.filter(function (o, j) { return j !== k && /[A-Za-zÀ-ÿ]-$/.test(o.p[o.p.length - 1].t) && Math.abs(o.b.y0 - l.b.y0) < l.hx * 5 && linhaDeBaixo(L, j) === l; })[0];
    preferirOutra(w, l.p[i - 1], l.p[i + 1], dic, livro, ini ? miolo(ini.p[ini.p.length - 1].t.slice(0, -1)) : '', fim ? miolo(fim.p[0].t) : ''); }); }); });
  // revisão final, com o livro inteiro à vista (revisao.js)
  // ANTES: um erro aqui parava a conversão inteira, com todas as folhas já lidas. AGORA: o livro sai assim mesmo, só sem o resto da revisão
  var rev = { feitas: 0 }; try { if (Revisao) rev = Revisao.revisar(pgs, dic, { linhas: linhasEmOrdem, vizinhas: vizinhas, lingua: lingua, distancia: distancia, tirarPrimeira: tirarPrimeira }); } catch (e) { console.error('revisão final interrompida', e); }
  fix += rev.feitas; pgs.forEach(caixas);
  pgs.forEach(function (p) { p.l = p.l.filter(function (l) { l.p = l.p.filter(function (w) { return w.nota || w.t; }); return l.p.length; }); });
  pgs.forEach(function (p) { var ordem = linhasEmOrdem(p); p.l.forEach(function (l) { l.p.forEach(function (w, i) {
    if (w.dv && w.dv.replace(/[^A-Za-zÀ-ÿ\d]/g, '') === w.t.replace(/[^A-Za-zÀ-ÿ\d]/g, '')) w.dv = null;   // o dicionário já resolveu
    var num = w.dv && /\d/.test(w.t + w.dv); if (num && l.p.length < 3) return;   // número de página
    // ANTES: "ilus- / trado" ia para a conferência porque a metade não existe. AGORA: vale a palavra inteira
    if (dic && w.dv && !/\d/.test(w.t)) { var pv = ordem[ordem.indexOf(l) + (i ? 1 : -1)], me = miolo(w.t), int = i === l.p.length - 1 && /[A-Za-zÀ-ÿ]-$/.test(w.t) && pv && pv.p[0] ? miolo(w.t.slice(0, -1)) + miolo(pv.p[0].t) : !i && pv && pv.p.length && /[A-Za-zÀ-ÿ]-$/.test(pv.p[pv.p.length - 1].t) ? miolo(pv.p[pv.p.length - 1].t.slice(0, -1)) + me : /\d/.test(w.dv) ? me : '';
      if (int && dic.conhece(int.toLowerCase())) return; }
    if (w.nota || !w.f || !num && !/[A-Za-zÀ-ÿ]{2}/.test(w.t) || w.sim) return;   // sim: os dois leitores leram igual
    var ruim = w.dv || (usaDic ? w.ok === false && w.c < 80 : w.c < 60); if (!ruim) return;
    // nos gabaritos, palavra que existe, lida pelo segundo leitor, contra outra que não existe: certa em todas menos uma. Não precisa de conferência
    if (dic && w.t1 && w.dv && w.c >= 60 && !/\d/.test(w.t + w.dv) && /^[a-zà-ÿ]{3,}$/.test(miolo(w.t)) && dic.conhece(miolo(w.t)) && !dic.conhece(miolo(w.dv).toLowerCase())) return;
    var a = l.p[i - 1], z = l.p[i + 1];
    duv.push({ w: w, peso: w.c + (w.t1 && w.dv ? 40 : 0) + (dic && !/\d/.test(w.t) && dic.conhece(miolo(w.t).toLowerCase()) ? 20 : 0), ou: w.dv || '', folha: p.folha, lado: p.lado, caixa: w.f, antes: a && !a.nota ? a.t : '', depois: z && !z.nota ? z.t : '' });
  }); }); });
  suspeitas(pgs, duv); juntarHifen(pgs, duv);
  // linhas que existem na imagem e ficaram sem leitura: só dentro da caixa do texto e fora de tabela e figura (essas ficam como imagem)
  var faltas = []; pgs.forEach(function (p) { if (!p.falta || !p.falta.length) return; var L = linhasEmOrdem(p).filter(function (l) { return l.n > 25; }); if (L.length < 4) return; var hx = p.hx * p.esc, k = 1 / p.esc;
    var x0 = Math.min.apply(null, L.map(function (l) { return l.b.x0; })), x1 = Math.max.apply(null, L.map(function (l) { return l.b.x1; })), y0 = Math.min.apply(null, L.map(function (l) { return l.b.y0; })), y1 = Math.max.apply(null, L.map(function (l) { return l.b.y1; })), f = folhas.filter(function (q) { return q.n === p.folha; })[0];
    p.falta.forEach(function (r) { var x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2; if (r[2] - r[0] < hx * 5 || x < x0 || x > x1 || y < y0 - hx * 6 || y > y1 + hx * 6) return;
      if (f && f.regioes.some(function (g) { var X = p.x0 + x * k, Y = y * k; return X > g.x0 && X < g.x1 && Y > g.y0 && Y < g.y1; })) return; faltas.push({ folha: p.folha, lado: p.lado }); }); });
  return { folhas: folhas, M: M, rev: rev, corrigidas: fix, duvidas: duv, paginas: pgs, faltas: faltas };
}
function resumo(st) {
  var out = {};
  st.folhas.forEach(function (f) {
    var its = []; f.paginas.forEach(function (p, ip) { its = its.concat(itensDaPagina(p, f, st.M).map(function (t) { t.lado_ = ip; return t; })); });
    out[f.n] = { itens: its.map(function (t) { return { str: t.str, dir: 'ltr', transform: [t.transform[0], 0, t.transform[2], t.transform[3], t.transform[4] + (f.ox || 0), t.transform[5] + (f.oy || 0)], width: t.width, height: t.height, fontName: t.fontName, hasEOL: false, linha: (f.paginas.length > 1 ? (t.lado_ || 0) * 1000 : 0) + t.linha, tit: t.tit, leg: t.leg }; }),
      regioes: (f.regioes || []).map(function (r) { var k = f.wPt / f.W; return { left: r.x0 * k, right: r.x1 * k, top: r.y0 * k, bottom: r.y1 * k, tipo: r.tipo }; }),
      folios: f.paginas.map(function (p) { return p.fol || []; }),
      lombada: f.paginas.length > 1 ? f.paginas[1].x0 * f.wPt / f.W : null };
  });
  return { folhas: out, corpo: st.M.corpo, corrigidas: st.corrigidas, faltas: st.faltas,
    duvidas: st.duvidas.map(function (d, i) { return { i: i, t: d.w.t, c: d.w.c, peso: d.peso, folha: d.folha, lado: d.lado, caixa: d.caixa, antes: d.antes, depois: d.depois, ou: d.ou }; }) };
}
// respostas da pessoa na conferência: [{ i: número da dúvida, t: texto certo ('' apaga) }]
function corrigir(st, trocas) {
  trocas.forEach(function (x) { var d = st.duvidas[x.i]; if (d) d.w.t = x.t; });
  st.paginas.forEach(function (p) { p.l.forEach(function (l) { l.p = l.p.filter(function (w) { return w.t; }); }); });
}
var api = { montar: montar, resumo: resumo, corrigir: corrigir };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EpublyMontagem = api;
})(typeof self !== 'undefined' ? self : this);
