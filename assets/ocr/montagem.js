/* Epubly · OCR no aparelho · montagem.
   Junta as páginas lidas num documento: português corrigido com o vocabulário do próprio livro, notas numeradas em
   sequência, tamanho de letra estável, itálico e negrito, margem reta. Entrega os textos com posição, tamanho e estilo,
   no mesmo formato da camada de texto de um PDF digital. */
(function (raiz) {
'use strict';
function med(v) { if (!v.length) return 0; v = v.slice().sort(function (a, b) { return a - b; }); return v[v.length >> 1]; }
var Olhada = raiz.EpublyOlhada || (typeof require === 'function' && typeof module !== 'undefined' ? require('./olhada.js') : null);
var Revisao = raiz.EpublyRevisao || (typeof require === 'function' && typeof module !== 'undefined' ? require('./revisao.js') : null);
var PONTA = /^([^A-Za-zÀ-ÿ0-9\/]*)([\s\S]*?)([^A-Za-zÀ-ÿ0-9]*)$/;
var LETRAS = /^[A-Za-zÀ-ÿ\/]+$/;

function linhasEmOrdem(pg) { return pg.l.filter(function (l) { return l.p.length; }); }

// ANTES: palavra lida como linha à parte no meio de outra linha ("(Superior Tribunal de Justiça); [Ação] Possessória nº") ia para o fim dela. AGORA: volta para o buraco de onde saiu
function encaixar(pg) {
  var y = function (l) { return (l.base[0] + l.base[1]) / 2; }, L = pg.l.filter(function (l) { return l.p.length && l.base; }), fora = [];
  L.forEach(function (a) { if (a.p.length > 6) return; var hx = pg.hx * pg.esc; L.some(function (l) { if (l === a || l.p.length <= a.p.length || fora.indexOf(l) >= 0 || Math.abs(y(l) - y(a)) > hx * 0.5 || Math.abs(l.hx / a.hx - 1) > 0.25) return false;
    for (var i = 1; i < l.p.length; i++) { var e = l.p[i - 1].b.x1, d = l.p[i].b.x0; if (a.b.x0 > e + hx * 0.2 && a.b.x1 < d - hx * 0.2 && (a.b.x1 - a.b.x0) > (d - e) * 0.3) { l.p = l.p.slice(0, i).concat(a.p, l.p.slice(i)); fora.push(a); return true; } } return false; }); });
  // ANTES: a mesma linha impressa lida em dois pedaços ("(desde a Constituição de 1934, art. 128, com" e "pequena") seguia como duas linhas, e o texto saía fora de ordem.
  // AGORA: o pedaço da ponta volta para a sua linha, se as linhas de cima e de baixo passam direto por aquele ponto (não é calha de coluna, tabela nem número na margem)
  // (a caixa da linha pode ser maior que as palavras que sobraram nela: vale a das palavras)
  L = L.filter(function (l) { return fora.indexOf(l) < 0; }); var ini = function (l) { return Math.min.apply(null, l.p.map(function (w) { return w.b.x0; })); }, fim_ = function (l) { return Math.max.apply(null, l.p.map(function (w) { return w.b.x1; })); };
  var direto = function (q, x0, x1) { if (q.b.x0 > x0 - q.hx * 2 || q.b.x1 < x1) return false; for (var i = 1; i < q.p.length; i++) { var e = q.p[i - 1].b.x1, d = q.p[i].b.x0; if (d - e > q.hx * 3 && e < x1 && d > x0) return false; } return true; };
  // a fileira inteira (também lida em pedaços) tem palavra dos dois lados, e o meio do vão não cai num vão dela
  var passa = function (F, x0, x1) { var ws = [].concat.apply([], F.map(function (q) { return q.p; })).map(function (w) { return w.b; }).sort(function (a, b) { return a.x0 - b.x0; }), m = (x0 + x1) / 2, h = F[0].hx, fim = -1e9; if (ws[0].x0 > x0 - h * 2 || Math.max.apply(null, ws.map(function (b) { return b.x1; })) < x1 + h * 0.8) return false;
    for (var i = 0; i < ws.length; i++) { if (ws[i].x0 > m) return ws[i].x0 - fim < h * 0.9; fim = Math.max(fim, ws[i].x1); if (fim >= m) return true; } return false; };
  // (pedaço curto com chamada de nota, "MP 115": a base dele sai errada por causa do número no alto, mas o pé da caixa é o mesmo)
  L.forEach(function (a) { if (a.p.length > 6) return; var hx = pg.hx * pg.esc; L.some(function (l) { if (l === a || l.p.length <= a.p.length || l.p.length < 4 || fora.indexOf(l) >= 0 || fora.indexOf(a) >= 0 || Math.abs(y(l) - y(a)) > hx * 0.45 && !(a.p.length < 4 && Math.abs(l.b.y1 - a.b.y1) < hx * 0.2) || Math.abs(l.hx / a.hx - 1) > 0.3) return false;
    var A = a.p, P = l.p, dir = ini(a) > ini(l), u = dir ? P[P.length - 1] : P[0], v = dir ? A[0] : A[A.length - 1], cobre = Math.min(u.b.x1, v.b.x1) - Math.max(u.b.x0, v.b.x0), resto = 0;
    // o começo da palavra lido também na linha comprida ("P:" em cima de "pequena") sai
    if (cobre > hx * 0.3) { if (u.t.replace(/[^A-Za-zÀ-ÿ\d]/g, '').length > 2 || u.b.x1 - u.b.x0 > (v.b.x1 - v.b.x0) * 0.5 || P.length < 5) return false; resto = 1; u = dir ? P[P.length - 2] : P[1]; if (Math.min(u.b.x1, v.b.x1) - Math.max(u.b.x0, v.b.x0) > hx * 0.3) return false; }
    var x0 = dir ? u.b.x1 : v.b.x1, x1 = dir ? v.b.x0 : u.b.x0; if (x1 - x0 > hx * 9 || x1 - x0 < -hx * 0.3) return false;
    // as linhas vizinhas, inteiras, passam direto por ali
    var viz = L.filter(function (q) { return q !== a && q !== l && Math.abs(y(q) - y(l)) > hx * 0.8 && Math.abs(y(q) - y(l)) < hx * 7; }).sort(function (q, z) { return Math.abs(y(q) - y(l)) - Math.abs(y(z) - y(l)); }).slice(0, 4);
    if (viz.filter(function (q) { return direto(q, x0, dir ? v.b.x1 - hx * 2 : x1); }).length < 2) {
      // datilografia de vãos largos: vale a fileira (também lida em pedaços), se nenhuma outra linha começa por ali (seria coluna)
      var xd = ini(dir ? a : l); if (L.filter(function (q) { return q !== a && q !== l && Math.abs(ini(q) - xd) < hx * 4.5 && Math.abs(y(q) - y(l)) < hx * 22 && !(q.p.length === 1 && L.some(function (z) { return z !== q && z.p.length > 3 && fim_(z) < ini(q) && Math.abs(y(z) - y(q)) < hx * 0.45; })); }).length > 1) return false;
      var fil = []; L.forEach(function (q) { if (q === a || q === l || Math.abs(y(q) - y(l)) < hx * 0.8 || Math.abs(y(q) - y(l)) > hx * 22) return; var f = fil.filter(function (F) { return Math.abs(y(F[0]) - y(q)) < hx * 0.45; })[0]; if (f) f.push(q); else fil.push([q]); });
      fil.sort(function (q, z) { return Math.abs(y(q[0]) - y(l)) - Math.abs(y(z[0]) - y(l)); });
      var N = fil.slice(0, 12), quer = function (F) { return passa(F, x0, x1); }; if (N.length < 4 || Math.abs(y(N[1][0]) - y(l)) > hx * 7 || N.slice(0, 6).filter(quer).length < 2 || N.filter(quer).length < N.length * 0.4) return false; }
    if (dir && !resto && P.length > 4 && /^[b-df-hj-np-tv-xzíúçãõâêô]$/i.test(P[P.length - 1].t)) resto = 1;   // letra solta que não é palavra, no fim do pedaço: começo mal lido do que vem
    if (resto) l.p = dir ? P.slice(0, -1) : P.slice(1); l.p = dir ? l.p.concat(A) : A.concat(l.p); l.b = { x0: Math.min(ini(l), ini(a)), y0: Math.min(l.b.y0, a.b.y0), x1: Math.max(fim_(l), fim_(a)), y1: Math.max(l.b.y1, a.b.y1) }; fora.push(a); return true; }); });
  if (fora.length) pg.l = pg.l.filter(function (l) { return fora.indexOf(l) < 0; });
}
// ANTES: na lista de notas do fim do livro, o "1." lido só como "." era jogado fora como cisco, e a nota ficava sem número (e sem ligação). AGORA: ponto sozinho na margem, no lugar do número, antes de maiúscula, diz que ali começa uma nota;
// o número vem das vizinhas: entre a 4 e a 7 há dois pontos, são a 5 e a 6; depois de um título, a conta recomeça do 1. Se a conta não fecha, fica como estava
function numeroDeNotaPerdido(pgs) {
  var V = [], n = 0; pgs.forEach(function (pg) { var hx = pg.hx * pg.esc, L = linhasEmOrdem(pg); if (!L.length) return; var xs = L.filter(function (l) { return l.p.length > 4; }).map(function (l) { return l.b.x0; }).sort(function (a, b) { return a - b; }), esq = xs[xs.length >> 1]; if (xs.length < 6) { V.push({ fim: 1 }); return; }
    L.forEach(function (l, i) { var w = l.p[0], z = l.p[1], so = l.p.map(function (q) { return q.t; }).join(' '), fora = l.b.x0 < esq - hx * 0.5 && l.b.x0 > esq - hx * 5;   // o número fica para fora do resto do texto
      var num = /^(\d{1,3})[.,]?$/.test(w.nota ? String(w.num || w.t) : w.t), borda = (!i || i === L.length - 1) && !/[.,]$/.test(w.t);   // na primeira e na última linha, número sem ponto é o da página
      if (fora && num && !borda && (z || /\.$/.test(w.t))) { var o = { v: parseInt(w.nota && w.num || w.t, 10), nota: w.nota && w, pg: pg, y: l.b.y0 }; V.push(o); return; }
      if (fora && z && !w.nota && /^[.,:]$/.test(w.t) && w.c >= 50 && /^["“‘'(\[]?[A-ZÀ-Þ]/.test(z.t)) { V.push({ w: w, pg: pg, y: l.b.y0 }); return; }
      if (l.p.length < 8 && l.b.x1 - l.b.x0 < (pg.w || 1e9) * 0.6 && i && i < L.length - 1 && /^(?:\d{1,2}[.)]?\s+)?["“]?[A-ZÀ-Þ]/.test(so) && !/[.,;:]$/.test(so) && !fora && L[i + 1].b.y0 - l.b.y1 > hx * 1.6 && l.b.y0 - L[i - 1].b.y1 > hx * 1.6) V.push({ tit: 1 }); }); });
  // ANTES: na mesma lista, o número lido pequeno ("³ Readers") era tomado por chamada no meio da frase, e a nota grudava na de cima. AGORA: em folha que é só lista de notas, é o número da nota como os outros
  var doPg = {}; V.forEach(function (x) { if (!x.pg) return; var k = pgs.indexOf(x.pg); (doPg[k] = doPg[k] || []).push(x); });
  Object.keys(doPg).forEach(function (k) { var X = doPg[k], claros = X.filter(function (x) { return !x.nota; }).length; if (X.length < 4 || claros < X.length * 0.5 || Math.min.apply(null, X.map(function (x) { return x.y; })) > X[0].pg.h * 0.35) return;
    X.forEach(function (x) { var w = x.nota; if (!w) return; w.t = x.v + '.'; ['nota', 'comeco', 'num', 'lido', 'antes', 'dv', 't1'].forEach(function (q) { delete w[q]; }); w.c = Math.max(w.c, 85); n++; }); });
  // o ponto solto só vale em folha que tem pelo menos três notas numeradas, ou vizinha de uma: numa decisão da justiça, sujeira na margem virava "1. Justiça"
  function claras(k) { return (doPg[k] || []).filter(function (o) { return o.v; }).length; }
  V = V.filter(function (x) { if (!x.w) return true; var k = pgs.indexOf(x.pg); return claras(k) >= 3 || Math.max(claras(k - 1), claras(k + 1)) >= 3; });
  var a = null, pend = []; function fecha(b) { if (pend.length && (a === null ? 0 : 1)) { var k = b == null ? null : b - a - 1; if (k === pend.length || b == null && pend.length) pend.forEach(function (w, i) { w.t = (a + 1 + i) + '.'; w.c = Math.max(w.c, 85); n++; }); } pend = []; }
  V.forEach(function (x) { if (x.fim) return; if (x.tit) { fecha(null); a = 0; return; } if (x.w) { pend.push(x.w); return; } if (a !== null && x.v === 1 && a + pend.length > 0 && pend.length === 0) { a = 1; return; } fecha(x.v); a = x.v; }); fecha(null);
  return n;
}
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
  // enfeite da capa lido como fileira de palavras em pé, uma em cima da outra ("TRES CARENTE RS ANTE reeio")
  // ANTES: o fim de um endereço, relido, virava também uma linha só dele em cima da linha inteira ("10.1590/" e, por baixo, "1590"), e o número entrava no meio da frase de cima. AGORA: pedaço que está dentro de outra linha e já escrito nela sai
  var liso = function (l) { return l.p.map(function (w) { return w.t; }).join('').toLowerCase().replace(/[^a-zà-ÿ\d]/g, ''); };
  pg.l = pg.l.filter(function (l) { var t = l.p.length < 3 && l.p.every(function (w) { return !w.nota; }) && liso(l); if (!t || t.length < 3 || /^\d{3}$/.test(t)) return true; var m = (l.b.y0 + l.b.y1) / 2;
    return !pg.l.some(function (o) { return o !== l && o.p.length > 3 && l.b.x0 > (o.b.x0 + o.b.x1) / 2 && l.b.x1 <= o.b.x1 + 4 && m > o.b.y0 && m < o.b.y1 && l.b.y0 >= o.b.y0 - 4 && l.b.y1 <= o.b.y1 + 4 && liso({ p: o.p.slice(-2) }).slice(-t.length - 3).indexOf(t) >= 0; }); });
  pg.l = pg.l.filter(function (l) { return !(l.p.length > 3 && l.b.y1 - l.b.y0 > (l.b.x1 - l.b.x0) * 3 && l.p.filter(function (w) { return w.c < 50; }).length > l.p.length * 0.8); });
  // ANTES: no sumário de títulos curtos, a coluna dos números de página fica longe do texto e saía inteira como sujeira. AGORA: três números ou mais, sozinhos na linha, alinhados pela direita e crescendo de cima para baixo, ficam
  var colNum = pg.l.filter(function (l) { return l.p.length === 1 && !l.p[0].nota && /^\d{1,4}$/.test(l.p[0].t) && l.p[0].c >= 40 && l.b.x0 > d && l.b.x1 < pg.w - hx; }), xn = colNum.map(function (l) { return l.b.x1; }).sort(function (a, b) { return a - b; })[colNum.length >> 1];
  colNum = colNum.filter(function (l) { return Math.abs(l.b.x1 - xn) < hx * 1.2; }).sort(function (a, b) { return a.b.y0 - b.b.y0; }); var sobe = colNum.filter(function (l, i) { return !i || +l.p[0].t >= +colNum[i - 1].p[0].t; }).length; if (colNum.length < 3 || sobe < colNum.length * 0.8) colNum = [];
  // ANTES: na lista de notas com o número para fora ("(10) A capilaridade social…"), o número lido certinho era apagado por estar fora da coluna do texto. AGORA: dois ou mais, um embaixo do outro, logo antes do texto, ficam, mesmo um lido com menos certeza entre outros bem lidos
  var naBeira = pg.l.filter(function (l) { var w = l.p[0], z = l.p[1]; return w && !w.nota && /^(?:\(\d{1,3}[a-z]?\)|\d{1,3}[a-z]?[.)])\.?$/.test(w.t) && w.c >= 40 && (!z || z.b.x0 - w.b.x1 < hx * 6); }); function vN(l) { return parseInt(l.p[0].t.replace(/\D/, ''), 10); }
  naBeira = naBeira.filter(function (l) { return naBeira.some(function (o) { var dv = vN(o) - vN(l), dy = o.b.y0 - l.b.y0; return o !== l && Math.max(o.p[0].c, l.p[0].c) >= 70 && Math.abs(o.p[0].b.x0 - l.p[0].b.x0) < hx * 1.5 && Math.abs(dv) <= 3 && (dv * dy > 0 || !dv && /[a-z]/.test(o.p[0].t + l.p[0].t)); }); });   // e em ordem: 4, 5, 6
  naBeira.forEach(function (l) { l.p[0].beira = true; });
  pg.l.forEach(function (l) {
    var P0 = l.p; l.p = l.p.filter(function (w, i) {
      if (w.nota || margem_.indexOf(l) >= 0 || colNum.indexOf(l) >= 0 || w.beira) return true;
      var m = (w.b.x0 + w.b.x1) / 2, letras = /[A-Za-zÀ-ÿ0-9]/.test(w.t);
      if ((m < e || m > d) && !(l.p.length > 1 && w.c >= 88 && /[A-Za-zÀ-ÿ]{3}/.test(w.t) && w.b.x0 > hx * 2 && w.b.x1 < pg.w - hx * 2 && corrida(P0, i, m > d ? -1 : 1))) return false;   // fora da mancha de texto
      if (/^[|_~\\¦=<>«»+*^°.,;:'’‘"“”\-—–]+$/.test(w.t) && !letras) {             // sinal solto
        if (/^[—–-]{1,2}[,;.]?$/.test(w.t)) return i > 0 || (w.c > 70 || w.c >= 50 && largoComoTravessao(w, pg)) && l.p.length > 2;
        if (/^[.…]{2,}$|^\.$|^[«»“”"]$/.test(w.t)) return w.c > 50;
        return false;
      }
      if (w.c < 30 && w.t.length < 4 && !(i && P0[i + 1] && /^[A-ZÀ-Þ]\.[.,;:]?$/.test(w.t) && P0[i - 1].c >= 80 && P0[i + 1].c >= 80)) return false;   // a inicial no meio do nome ("KELLSTEDT, P. M.;") fica, mesmo mal lida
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
    if (l.mg || l.p[0].beira || l.p.some(function (w) { return w.nota; })) return true;
    if (!al) return false;
    if (/^\d{1,4}$/.test(t)) return c > 35;
    if (al > 5 && l.p.every(function (w) { return w.sim; })) return true;   // última linha do parágrafo com uma palavra só, que os dois leitores leram igual ("privatização.")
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
    // ("gera--—" que o segundo leitor já acertou para "gera-" continua com a caixa esticada até a outra coluna)
    var f = P[k - 1], solto = /[A-Za-zÀ-ÿ][—–_-]{2,}$/.test(f.t) || /[A-Za-zÀ-ÿ]-$/.test(f.t) && /[—–_-]{2,}$/.test(f.t1 || ''); if (solto && f.b.x1 > e + hx * 0.8 && f.b.x0 < e - hx * 2) { f.t = f.t.replace(/[—–_-]+$/, '-'); f.b = Object.assign({}, f.b, { x1: e }); }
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
// Risco da dobra ou da beira do papel, longe à esquerda do texto. ANTES: "] acriticamente um elemento", "j mentam os jovens": saía no texto e puxava a margem da página inteira.
// AGORA: sinal ou letra sozinha bem à esquerda, com a segunda palavra exatamente onde as outras linhas começam, sai
function riscoNaMargem(pg) {
  var L = linhasEmOrdem(pg), hx = pg.hx * pg.esc, ini = L.filter(function (l) { return textoDa(l).length > 30; }).map(function (l) { return l.p[0].b.x0; }); if (ini.length < 8) return;
  L.forEach(function (l) {
    var w = l.p[0], z = l.p[1]; if (l.p.length < 3 || w.nota || l.mg || !/^(?:[^\dA-Za-zÀ-ÿ—–•*“"‘(\[§]{1,2}|[b-dfghj-nqrt-zíìîïJÍÌ])$/.test(w.t)) return;
    var perto = ini.filter(function (x) { return Math.abs(x - z.b.x0) < hx * 0.6; }).length, antes = ini.filter(function (x) { return x < w.b.x1 + hx * 0.8; }).length, vao = z.b.x0 - w.b.x1;
    if (vao < hx * 1.5 || perto < (vao > hx * 4 ? 2 : 5) || antes > Math.max(1, ini.length * 0.2)) return;
    l.p.shift(); l.b = Object.assign({}, l.b, { x0: z.b.x0 }); });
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
  // ANTES: em folha quase toda de citação recuada, o número da nota do pé, que fica na margem de verdade, sobrava fora da caixa e sumia. AGORA: fica
  pg.l.forEach(function (l) { if (l.mg || l.p.length === 1 && /^\d{1,4}$/.test(l.p[0].t)) return; l.p = l.p.filter(function (w, i) { var m = (w.b.x0 + w.b.x1) / 2; return m > x0 && m < x1 || w.beira || !i && w.nota && w.comeco && w.num && l.p[1] && l.p[1].b.x0 > x0 && l.p[1].b.x0 - w.b.x1 < hx * 1.5 && l.b.y0 > pg.h * 0.5 || !w.nota && w.c >= 80 && /[A-Za-zÀ-ÿ0-9]{2}/.test(w.t); }); });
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
    while (l.p.length > 2) { var w = l.p[0], z = l.p[1], vao = z.b.x0 - w.b.x1; if (w.beira || w.nota && w.num && /^\d+$/.test(w.lido || '') && w.b.x0 > esq - hx * 0.6 && vao < hx * 1.2) break;
      var fora = w.b.x1 < esq + hx * 0.25, solto = !/[A-Za-zÀ-ÿ0-9]/.test(w.t) && !/^(?:[—–•*“‘"'(\[]|\.{2,}|…)$/.test(w.t); if (!fora && !solto) break; l.p.shift(); }
    var p = l.p[0], m = !p.nota && /^["“”'‘’*«»~=_.,;:·\-]+(?=[a-zà-ÿ])/.exec(p.t); if (!m) return;
    var resto = l.p.map(function (w) { return w.t; }).join(' ').slice(m[0].length) + ' ' + (L[i + 1] ? L[i + 1].p.map(function (w) { return w.t; }).join(' ') : '');
    if (/^[“"‘']$/.test(m[0]) && /^[^“‘]*[”’"'](?![a-z])/.test(resto)) return;   // aspas que fecham adiante são de verdade
    p.t = p.t.slice(m[0].length);
  });
  pg.l = pg.l.filter(function (l) { return l.p.length; });
}

// ── Numeração das notas: o que foi lido + a sequência ───────────────────────
// A altura da folha a partir de onde uma linha pode ser do pé. ANTES: sempre 35%, e a nota muito comprida, que começa mais acima, ficava no meio do texto. AGORA: mais alto, se dali até o fim da folha só há letra menor,
// que começa por um número de nota, com texto comum em cima
function altoDoPe(pg) {
  if (!pg.co) return pg.h * 0.35; if (pg.altoPe && pg.altoPe[0] === pg.l.length) return pg.altoPe[1];
  var L = linhasEmOrdem(pg).filter(function (l) { return l.base && l.p.length > 3; }), i = L.length, y = pg.h * 0.35; while (i > 0 && L[i - 1].hx < pg.co * 0.93) i--;
  var w = L[i] && L[i].p[0]; if (i > 2 && w && w.nota && w.comeco && w.num != null && w.c >= 60 && L.length - i > 5 && L[i].b.y0 > pg.h * 0.15 && L[i].b.y0 - 1 < y && !L[i].tab) y = L[i].b.y0 - pg.co * 0.4; pg.altoPe = [pg.l.length, y]; return y;
}
// Livro que chama a nota com o número entre parênteses, "(18)": em cima, miúdo; embaixo, "(18) Cf. ...". ANTES saía "() 18" e a nota não ligava.
// ANTES: livro que chama a nota com o número entre parênteses, do tamanho do texto ("na capital (1). Em 1848" e, no pé, "(1) O discurso…"), costume das edições brasileiras até os anos
// 1960, saía sem nenhuma nota ligada, e a nota entrava no meio do texto. AGORA: o mesmo número em cima e embaixo, na mesma página, com a letra de baixo menor, é chamada e nota
function notasComParenteses(pgs) {
  var UM = { l: 1, I: 1, i: 1, '!': 1, J: 1, t: 1, '|': 1, z: 2, Z: 2, '*': 0 }, pares = [], soltos = 0;
  pgs.forEach(function (pg) { var L = linhasEmOrdem(pg), F = [], C = [];
    // a primeira nota tem letra menor que a das linhas logo acima dela (numa página quase só de notas a letra do meio é a das notas); as seguintes, a mesma letra da primeira
    var menor = function (l, li) { if (F.length) return l.hx < F[0].l.hx * 1.1; var A = L.slice(0, li).filter(function (o) { return o.p.length > 2; }).slice(-4).map(function (o) { return o.hx; }); return A.length > 0 && l.hx < med(A) * (l.b.y0 > pg.h * 0.6 ? 0.97 : 0.93) || l.b.y0 > pg.h * 0.6 && l.hx < pg.hx * pg.esc * 0.93 || junta(l, li); };
    // ANTES: página em que a letra da nota mede igual à do texto ficava sem nenhuma nota. AGORA: vale também o espaço: um vão maior antes dela, e as linhas dela mais juntas que as do texto
    var junta = function (l, li) { if (l.b.y0 < pg.h * 0.5 || li < 7 || !L[li + 1] || !l.base) return false; var d = [], y = function (o) { return o.b.y0; }; for (var k = li - 6; k < li; k++) d.push(y(L[k]) - y(L[k - 1])); var passo = med(d); return y(l) - y(L[li - 1]) > passo * 1.3 && y(L[li + 1]) - y(l) < passo * 0.9 && y(L[li + 1]) - y(l) > passo * 0.5; };
    L.forEach(function (l, li) { l.p.forEach(function (w, i) { var m, v = l.p[i + 1];
      if (!i && l.p.length > 1 && l.b.y0 > pg.h * 0.12 && menor(l, li) && (m = /^\(([\dlIi!Jt|zZ]{0,2}|[*º°])\){1,2}$/.exec(w.nota ? w.antes || '' : w.t) || /^(\d{1,2})\)$/.exec(w.nota ? '' : w.t)) && /[A-Za-zÀ-ÿ«“"]/.test(v.t)) return F.push({ l: l, w: w, li: li, n: /\d/.test(m[1]) ? +m[1] : UM[m[1]] || 0 });
      if (w.nota || !(m = /^([^()]*)\(([\dlIi!Jt|zZ]{0,2}|[*º°?'"’”]{1,2})\)([.,;:!?»”"]*)$/.exec(w.t))) return;
      if ((v && v.nota && !v.comeco || i && l.p[i - 1].nota) && !(/^\d+$/.test(m[2]) && ![v, l.p[i - 1]].some(function (q) { return q && q.nota && q.num != null; }))) { if (/^\D+$/.test(m[2])) w.t = m[1] + '()' + m[3]; return; }   // "(¹²)" lido "(*)" e, à parte, 12: fica com a regra de baixo
      if (!i && !m[3] && !/^[a-zà-ÿ]/.test((v || {}).t || '')) return;   // "(15). Mesmo" no começo da linha é chamada; "(15) Os fazendeiros", nota
      C.push({ l: l, w: w, li: li, i: i, m: m, certo: /^\d+$/.test(m[2]), n: /\d/.test(m[2]) ? +m[2] : UM[m[2]] || 0 }); }); });
    if (!F.length) return;
    // o "(9)" do pé não foi lido: a linha começa onde começa o texto das outras notas, logo depois do fim de uma delas, e em cima há um "(9)" sem par
    if (F.length > 1) { var xt = med(F.map(function (f) { return f.l.p[1].b.x0; })), xn = med(F.map(function (f) { return f.w.b.x0; })); L.forEach(function (l, li) { var f = F.filter(function (o) { return o.li < li; }).pop(), u = L[li - 1]; if (!f || !f.n || F.some(function (o) { return o.li === li; }) || l.p.length < 3 || l.p[0].nota || Math.abs(l.b.x0 - xt) > l.hx * 0.8 || xt - xn < l.hx * 2 || !/^[“"‘']?[A-ZÀ-Þ]/.test(l.p[0].t) || !/[.!?)”"’»]$/.test(u.p[u.p.length - 1].t)) return;
      var n = f.n + 1; if (F.some(function (o) { return o.n === n; }) || C.filter(function (c) { return c.certo && c.n === n && c.li < F[0].li; }).length !== 1) return;
      var w = { t: '(' + n + ')', c: 60, b: { x0: xn, y0: l.b.y0, x1: l.b.x0 - l.hx * 0.4, y1: l.b.y1 } }; l.p.unshift(w); l.b = Object.assign({}, l.b, { x0: xn }); F.splice(F.indexOf(f) + 1, 0, { l: l, w: w, li: li, n: n }); }); }
    var de = F[0].li, ult = -1, U = []; C = C.filter(function (c) { return c.li < de; });
    F.forEach(function (f, k) { var n = f.n = f.n || (k ? F[k - 1].n + 1 : F[1] && F[1].n > 1 ? F[1].n - 1 : 1), V = C.filter(function (c) { return c.n === n && C.indexOf(c) > ult; }); var certos = V.filter(function (c) { return c.certo; }); if (certos.length) V = certos;
      if (V.length === 1) { ult = C.indexOf(V[0]); V[0].usada = 1; pares.push({ f: f, c: V[0], n: n, L: L }); } else if (!L.some(function (l) { return l.p.some(function (w, i) { return i && w.nota && w.num === n; }); })) U.push(f); });   // "(¹)", com o número miúdo dentro dos parênteses, é com a regra de baixo
    // uma nota sem chamada e um "(º)" que ninguém leu direito: é ela
    var Q = C.filter(function (c) { return !c.usada && !c.n && (c.m[2] || c.l.p.length > 2); }); if (U.length === 1 && Q.length === 1) pares.push({ f: U[0], c: Q[0], n: U[0].n, L: L }); else soltos += U.length; });
  if (pares.length < 2 || pares.length < soltos) return;
  pares.forEach(function (p) { var c = p.c, l = c.l, i = l.p.indexOf(c.w), m = c.m, w = c.w, t = String(p.n), larg = (w.b.x1 - w.b.x0) / Math.max(1, w.t.length), ant = l.p[i - 1];
    p.f.w.nota = true; p.f.w.comeco = true; p.f.w.num = p.n; p.f.w.lido = t; p.f.w.antes = t; p.f.w.t = t; p.f.w.c = 99; p.f.w.paren = 1;
    var nova = { t: t, c: 99, b: { x0: w.b.x0 + larg * m[1].length, x1: w.b.x1, y0: w.b.y0, y1: w.b.y1 }, nota: true, comeco: false, num: p.n, lido: t, antes: t, firme: true, paren: 1 };
    if (m[1]) { w.t = m[1] + m[3]; w.b = Object.assign({}, w.b, { x1: nova.b.x0 - 1 }); l.p.splice(i + 1, 0, nova); return; }
    if (!ant && m[3]) { var q = p.L[c.li - 1]; ant = q && q.p[q.p.length - 1]; } if (ant && m[3] && !ant.nota) { ant.t1 = ant.t1 || ant.t; ant.t += /[.…]$/.test(ant.t) ? m[3].replace(/^\./, '') : m[3]; } l.p[i] = nova; });
}
function notasEntreParenteses(pgs) {
  notasComParenteses(pgs);
  var vaz = 0; pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p.forEach(function (w, i) { var z = l.p[i + 1], a = l.p[i - 1]; if (/\(\)[.,;:]*$/.test(w.t) && (z && z.nota || a && a.nota)) vaz++; }); }); }); if (vaz < 2) return;
  pgs.forEach(function (pg) { linhasEmOrdem(pg).forEach(function (l) { var w = l.p[0], m = !w.nota && /^\((\d{1,3})\)$/.exec(w.t); if (!m || l.p.length < 2 || l.b.y0 < pg.h * 0.3 || l.hx > pg.hx * pg.esc * 1.02 && !l.ca) return;
    w.nota = true; w.comeco = true; w.num = +m[1]; w.lido = m[1]; w.antes = w.t; }); });
  // ANTES: "(4) Neumann" (letra medida um pouco maior) e "6) Toward" (parêntese apagado) ficavam de fora. AGORA: entram se a nota anterior ou a seguinte está na mesma página
  // ou na vizinha
  function tem(pg, n) { return pg && pg.l.some(function (l) { return l.p[0] && l.p[0].nota && l.p[0].comeco && l.p[0].num === n; }); }
  // folha sem nota no meio: o número também cabe se a última nota de trás e a primeira da frente, a até 4 folhas, são as duas vizinhas dele
  function perto(i, d, n) { for (var k = 1; k < 5; k++) { var q = pgs[i + d * k], v = !q ? [] : q.l.map(function (l) { var w = l.p[0], o = w && l.p.length > 1 && l.b.y0 > q.h * 0.5 && /^\(?(\d{1,3})\)$/.exec(w.nota ? w.antes || '' : w.t); return o ? +o[1] : 0; }).filter(Boolean); if (v.length) return v.indexOf(n) >= 0; } return false; }
  for (var v = 0; v < 2; v++) pgs.forEach(function (pg, i) { linhasEmOrdem(pg).forEach(function (l) { var w = l.p[0], m = !w.nota && /^\(?(\d{1,3})\)$/.exec(w.t), n; if (!m || l.p.length < 2 || l.b.y0 < pg.h * 0.5 || !/^[“"]?[A-ZÀ-Þ]/.test(l.p[1].t)) return;
    // ANTES: "(63)" lido "(03)" ficava de fora, e a nota cortava a frase que segue na outra página. AGORA: vale também o número do outro leitor, se é ele que cabe na sequência
    var cabe = [m[1]].concat([w.dv, w.t1].map(function (t) { var o = /^\(?(\d{1,3})\)$/.exec(t || ''); return o && o[1]; })).filter(function (t) { n = +t; return t && !tem(pg, n) && (tem(pg, n - 1) || tem(pg, n + 1) || tem(pgs[i - 1], n - 1) || tem(pgs[i + 1], n + 1) || perto(i, -1, n - 1) && perto(i, 1, n + 1)); })[0]; if (!cabe) return;
    w.nota = true; w.comeco = true; w.num = +cabe; w.lido = cabe; w.antes = '(' + cabe + ')'; if (cabe !== m[1]) w.dv = null; }); });
}
// ANTES: "14. Considerando que…", parágrafo numerado de parecer, era tomado por nota de rodapé: o ponto sumia e a conta das notas de verdade se perdia. AGORA: a forma diz o que é: o número
// da nota fica no alto da linha ou numa linha de letra menor; o do parágrafo tem a letra do texto e assenta na mesma linha dele
function corpoDaPagina(pg) { var L = linhasEmOrdem(pg), lg = med(L.map(function (l) { return l.b.x1 - l.b.x0; })); return med(L.filter(function (l) { return l.b.y0 < pg.h * 0.6 && l.b.x1 - l.b.x0 > lg * 0.7; }).map(function (l) { return l.hx; })) || pg.hx * pg.esc; }
// folha com mais nota que texto: a letra do texto é a do livro
function acertarCorpos(pgs) { pgs.forEach(function (pg) { pg.co = corpoDaPagina(pg); }); var c = med(pgs.map(function (pg) { return pg.co / pg.esc; })); if (pgs.length < 4) return;
  pgs.forEach(function (pg) { var k = c * pg.esc; if (pg.co < k * 0.93 && pg.l.filter(function (l) { return l.p.length > 4 && l.hx > k * 0.95 && l.hx < k * 1.1; }).length > 1) pg.co = k; }); }
function numerosDeParagrafo(pgs) {
  acertarCorpos(pgs);
  pgs.forEach(function (pg) { var co = pg.co, L = linhasEmOrdem(pg).filter(function (l) { return l.base; }), b = function (l) { return (l.base[0] + l.base[1]) / 2; };
    var miuda = L.some(function (l) { var w = l.p[0]; return w.nota && w.comeco && l.hx < co * 0.9 && l.b.y0 > pg.h * 0.4; }), chama = {}; L.forEach(function (l) { l.p.forEach(function (w, i) { if (i && w.nota && w.num) chama[w.num] = 1; }); });
    L.forEach(function (l, i) { var w = l.p[0]; if (!w.nota || !w.comeco || !/^\d{1,3}[.)]?$/.test(w.antes || '') || l.p.length < 2 || l.hx < co * 0.93 || (l.base[1] - w.b.y1) / l.hx > 0.2 || (l.base[0] - w.b.y1) / l.hx > 0.2) return;
      // nota na mesma letra do texto (livro datilografado): só embaixo, chamada na página, depois de um vão
      if (!miuda && chama[w.num] && l.b.y0 > pg.h * 0.45) { var g = []; for (var k = 1; k < L.length; k++) { var d = b(L[k]) - b(L[k - 1]); if (d > co) g.push(d); } var m = med(g); for (k = i; k > 0 && k > i - 25; k--) if (L[k].b.y0 > pg.h * 0.4 && b(L[k]) - b(L[k - 1]) > m * 1.35) return; }
      w.t = w.num != null && String(w.num).indexOf(w.antes.replace(/\D/g, '')) === 0 ? w.antes.replace(/^\d+/, w.num) : w.antes; ['nota', 'comeco', 'num', 'lido', 'antes'].forEach(function (q) { delete w[q]; }); }); });
}
// ANTES: em cópia ruim a caixa do ano ("1950") ficava só com um pedaço dele, e o resto virava uma chamada de nota: "195019". AGORA: chamada colada num número de caixa curta demais
// é pedaço do próprio número
// ANTES: o "44" da nota, sozinho na margem à esquerda da linha, saía como número de página. AGORA: volta para o começo da nota
function numeroNaMargem(pgs) {
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { var w = l.p[0]; if (!w || l.p.length > 3 || !l.base || !/^\d{1,3}$/.test(w.t) && !w.nota || l.p.length > 1 && w.b.x1 - w.b.x0 > l.hx * 3 || l.b.y0 < pg.h * 0.3) return;
    var d = pg.l.filter(function (o) { return o !== l && o.p.length > 2 && o.base && Math.abs(o.base[0] - l.base[1]) < o.hx * 0.4 && o.b.x0 > l.b.x1 && o.b.x0 - l.b.x1 < o.hx * 4; })[0];
    if (!d || d.p[0].nota || d.hx > pg.hx * pg.esc * 0.93 || !/^[“"‘'(\[]?[A-ZÀ-Þ]/.test((l.p[1] || d.p[0]).t)) return;
    var naMargem = pg.l.filter(function (o) { return o.p.length > 2 && o.b.x0 < l.b.x1 && Math.abs(o.b.y0 - l.b.y0) > o.hx; }).length; if (naMargem > pg.l.length * 0.5) return;
    if (!w.nota) { w.num = +w.t; w.lido = w.antes = w.t; w.sim = 0; } w.nota = w.comeco = true; d.p = l.p.concat(d.p); d.b = { x0: l.b.x0, y0: Math.min(l.b.y0, d.b.y0), x1: d.b.x1, y1: d.b.y1 }; l.p = []; }); pg.l = pg.l.filter(function (l) { return l.p.length; }); });
}
function notasDoProprioNumero(pgs) {
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p = l.p.filter(function (w, i) { if (!w.nota || w.comeco || !i) return true; for (var j = i - 1; j > 0 && l.p[j].nota; j--); var a = l.p[j], n = (a.t.match(/\d/g) || []).length;
    // ANTES: "12,24%" miúdo na folha gasta virava chamada de nota (12,24²⁰). AGORA: o que o leitor leu como "%" depois de número é "%"
    if (w.antes === '%' && !a.nota && /\d$/.test(a.t)) { a.t += '%'; a.b = { x0: a.b.x0, y0: Math.min(a.b.y0, w.b.y0), x1: w.b.x1, y1: a.b.y1 }; return false; }
    return a.nota || n < 2 || a.b.x1 - a.b.x0 > l.hx * 0.5 * a.t.length || w.b.x0 > a.b.x0 + l.hx * 1.3 * a.t.length; }); }); });
}
// ANTES: "6. Da forma..." no pé da página, com o ponto lido junto, não virava nota e entrava no meio do texto. AGORA: vira, se a nota vizinha (5 ou 7) está na mesma margem
// e a entrelinha é mais apertada que a do texto (o que separa a nota de um item de lista)
function notasComPonto(pgs) {
  var b = function (l) { return (l.base[0] + l.base[1]) / 2; };
  // ANTES: livro que numera a nota do pé na letra da própria nota ("17. Kolesar, supra note 16", comum em revista de direito) só tinha a primeira de cada página, as outras grudavam nela e metade das chamadas
  // ficava sem link. AGORA: o número que abre uma linha de letra menor, ou de entrelinha mais apertada que a do texto, e é chamado no texto de cima é nota, se isso se repete no livro
  var S = []; pgs.forEach(function (pg) { var L = linhasEmOrdem(pg).filter(function (l) { return l.base; }), C = {}, H = []; L.forEach(function (l) { l.p.forEach(function (w, i) { if (w.nota && i && !w.comeco && w.num != null && w.c >= 60) { C[w.num] = C[w.num] == null ? b(l) : Math.min(C[w.num], b(l)); H.push(l.hx); } }); }); if (!H.length) return; var co = med(H);
    var hx = pg.hx * pg.esc, apertada = function (l, i) { var d = [], k, g; for (k = i - 1; k > 0 && d.length < 14; k--) { g = b(L[k]) - b(L[k - 1]); if (L[k].p.length > 3 && g > hx && g < hx * 5) d.push(g); } if (d.length < 6) return false; var q = L[i + 1], u = L[i - 1], e = q && q.p.length > 1 && b(q) - b(l) > hx * 0.8 ? b(q) - b(l) : 99999; d.sort(function (x, y) { return x - y; });
      if (e > hx * 5 && S.some(function (x) { return x[2] === pg; })) e = b(l) - b(u); return l.b.y0 > altoDoPe(pg) && e < d[Math.floor(d.length * 0.75)] * 0.85; };
    L.forEach(function (l, i) { var w = l.p[0], z = l.p[1], cola = w && !w.nota && /^(\d{1,3})\.([“"]?[A-ZÀ-Þ].*)$/.exec(w.t), m = cola || w && !w.nota && /^(\d{1,3})\.$/.exec(w.t); if (!m || !z || !cola && (z.nota || !/^[“"‘'(\[]{0,2}[A-ZÀ-Þ]/.test(z.t)) || l.b.y0 < pg.h * 0.25 || !(C[+m[1]] < b(l)) || !(l.hx < co * 0.9 || apertada(l, i))) return; S.push([l, m[1], pg, cola && cola[2]]); }); });
  if (S.length > 2) S.forEach(function (x) { var w = x[0].p[0]; if (x[3]) { var xm = w.b.x0 + (w.b.x1 - w.b.x0) * (x[1].length + 1) / w.t.length, r = Object.assign({}, w, { t: x[3], dv: '', b: Object.assign({}, w.b, { x0: xm }) }); w.b = Object.assign({}, w.b, { x1: xm - 1 }); w.t = x[1] + '.'; x[0].p.splice(1, 0, r); } w.antes = w.t; w.nota = w.comeco = true; w.num = +x[1]; w.lido = x[1]; w.t = x[1]; w.ponto = 1; });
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
// ANTES: a bolinha da lista, pequena e solta no começo da linha, era tomada por chamada de nota e o livro ganhava as notas "10", "11", "12", ou um "*". AGORA: a forma diz o que ela é:
// redonda, menor que a letra, com vão depois e no MEIO da altura da linha (a chamada de nota fica no alto). Uma só no livro inteiro não basta
function bolinhas(pgs) {
  var C = []; pgs.forEach(function (pg) { pg.l.forEach(function (l) { var w = l.p[0], z = l.p[1], cisco = null; if (w && z && l.p[2] && z.nota && z.num == null && !w.nota && w.c < 75 && /^[—–\-.,'|]$/.test(w.t)) { cisco = w; w = z; z = l.p[2]; }   // risco da folha antes da bolinha
    if (!w || !z || !l.base || z.nota || !/[A-Za-zÀ-ÿ\d]/.test(z.t)) return;
    if (w.nota ? w.num != null || !w.comeco && !cisco : !/^(?:[^A-Za-zÀ-ÿ\d"'“”‘’(\[—–.-]|[eoacEOC06])$/.test(w.t)) return;
    var hx = l.hx || pg.hx * pg.esc, y = (l.base[0] - (w.b.y0 + w.b.y1) / 2) / hx, h = (w.b.y1 - w.b.y0) / hx, lg = (w.b.x1 - w.b.x0) / hx, v = (z.b.x0 - w.b.x1) / hx;
    if (y > 0.58 && y < 0.93 && h > 0.4 && h < 0.86 && lg > 0.4 && lg < 0.86 && Math.abs(h - lg) < 0.2 && v > 0.5 && v < 5) C.push([l, cisco]); }); });
  if (C.length > 1) C.forEach(function (o) { var l = o[0]; if (o[1]) l.p.shift(); var w = l.p[0]; ['nota', 'comeco', 'num', 'lido', 'antes', 't1', 'dv'].forEach(function (k) { delete w[k]; }); w.t = '•'; w.c = 100; });
}
function fecharParenteses(pgs) {   // "partido ().¹⁸" -> "partido.¹⁸"
  pgs.forEach(function (pg) { var larg = pg.l.map(function (l) { return l.b.x1; }).sort(function (a, b) { return b - a; })[Math.floor(pg.l.length * 0.1)] || 0; pg.l.forEach(function (l) { 
    for (var k = 1; k < l.p.length - 1; k++) { var p = l.p[k - 1], u = l.p[k + 1], r; if (!l.p[k].nota || p.nota || u.nota || !/\($/.test(p.t) || !(r = /^\)([.,;:]*)$/.exec(u.t))) continue; p.t = p.t.slice(0, -1) + r[1]; if (!p.t && l.p[k - 2] && r[1]) l.p[k - 2].t += r[1]; l.p.splice(k + 1, 1); if (!p.t || p.t === r[1]) l.p.splice(k - 1, 1); }   // "caminho” ( ¹² )."
    for (var i = l.p.length - 1; i >= 0; i--) { var w = l.p[i], z = l.p[i + 1], m; if (w.nota || !(z && z.nota) || !(m = /^(.*?)\(\)([.,;:]*)$/.exec(w.t) || /^(.*?)\(([.,;:]+)$/.exec(w.t))) continue;
    if (m[2] === ',' && l.p.slice(i + 1).every(function (q) { return q.nota; }) && pg.w - l.b.x1 > (pg.hx * pg.esc) * 8 && larg - l.b.x1 > (pg.hx * pg.esc) * 4) m[2] = '.';   // ANTES: "decisões (⁴⁸)." no fim do parágrafo saía "decisões,⁴⁸"
    var a = l.p[i - 1]; if (m[1] || !a || a.nota) { w.t = m[1] + m[2]; if (!w.t) l.p.splice(i, 1); } else { if (!/[.,;:!?][”"’']{0,2}$/.test(a.t)) a.t += m[2]; l.p.splice(i, 1); } } }); });   // ANTES: "mel. (¹)." saía "mel..¹". AGORA: quem já tem ponto não ganha outro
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
// página de duas ou três colunas: a ordem da leitura é a da coluna, não a da altura
function colunaDe(pg) {
  var m = pg.l.filter(function (l) { return l.p.length > 2; }); if (m.length < 8) return null;
  var a = m.map(function (l) { return l.b.x0; }).sort(function (x, z) { return x - z; })[Math.floor(m.length * 0.03)], b = m.map(function (l) { return l.b.x1; }).sort(function (x, z) { return z - x; })[Math.floor(m.length * 0.03)], lg = b - a, folga = lg * 0.02;
  for (var k = 3; k > 1; k--) { var n = []; for (var i = 0; i < k; i++) n.push(0); m.forEach(function (l) { var c = Math.floor(((l.b.x0 + l.b.x1) / 2 - a) / lg * k); if (c >= 0 && c < k && l.b.x0 > a + lg * c / k - folga && l.b.x1 < a + lg * (c + 1) / k + folga) n[c]++; });
    if (n.every(function (x) { return x > m.length * (k === 3 ? 0.15 : 0.22); }) && n.reduce(function (s, x) { return s + x; }, 0) > m.length * 0.6) return (function (k) {
      // notas de lado a lado embaixo das colunas: vêm depois da última coluna, na ordem da altura
      var T = pg.l.filter(function (l) { return l.p.length; }).sort(function (x, z) { return z.b.y0 - x.b.y0; }), larga = 0, pe = Infinity; T.forEach(function (l, i) { if (l.b.x1 - l.b.x0 > lg / k * 1.25) { larga++; if (larga > (i + 1) * 0.4 && l.b.y0 > pg.h * 0.4) pe = l.b.y0; } });
      var f = function (l) { return l.b.y0 >= pe ? k - 1 : l.b.x1 - l.b.x0 > lg / k * 1.25 ? 0 : Math.max(0, Math.min(k - 1, Math.floor(((l.b.x0 + l.b.x1) / 2 - a) / lg * k))); }; f.n = k; return f; })(k); }
  return null;
}
// O pé da página, antes de numerar. ANTES: a nota cujo número a leitura não viu ("⁶⁹ Nesse sentido, ver…") ficava colada na de cima ou virava parágrafo, e o "**" borrado de um "66" valia
// como nota de asterisco. AGORA: a linha que começa onde começa o texto das outras notas, depois de uma nota acabada, entra na conta como nota sem número: só fica se a sequência pedir
// ANTES: o número da nota partido em duas manchas ("2" e "1") virava duas notas, ou uma nota e uma chamada falsa: saía "211 This section", e a chamada 21 não ligava. AGORA: as manchas do
// começo da nota são um número só. Onde os dois leitores discordam, guarda-se o que cada um viu, e a sequência das notas escolhe
function numeroPartido(l) {
  var P = l.p, k = 0, nn = 0, ops = []; function dig(t) { return (/^[“"*'’]?(\d{1,3})[º°*.)]?$/.exec(t || '') || [])[1]; }
  for (; k < P.length && k < 3; k++) { var w = P[k], v = []; if (k && w.b.x0 - P[k - 1].b.x1 > l.hx * 0.75) break;
    if (w.nota) { nn++; var a = dig(w.antes) || (/^[SsB]$/.test(w.antes || '') ? '5' : ''); if (a && +a) v.push(a); else if (a && w.num != null) v.push(a); if (w.num != null && v.indexOf(String(w.num)) < 0) v.push(String(w.num)); }
    else if (/^\d$/.test(w.t)) v.push(w.t); else if (k && /^[SsB]$/.test(w.t) && P[k + 1] && P[k + 1].nota) continue; else break;
    if (!v.length) break; ops.push(v); }
  var z = P[k]; if (!nn || !z || !/^[“"‘'«(\[]?[A-Za-zÀ-ÿ]/.test(z.t)) return;
  if (P[1] && !P[1].nota && P[2] && P[2].nota && P[0].b.x1 >= P[1].b.x0 && P[2].b.x1 < P[1].b.x1) { P[1].b = Object.assign({}, P[1].b, { x0: P[2].b.x1 + 1 }); P.splice(2, 1); }   // o resto do número caiu depois da primeira palavra
  var w = P[0], alts = {}; function poe(t, c) { var n = +t; if (n && n < 1000 && !/^0/.test(t) && !(alts[n] <= c)) alts[n] = c; }
  if (ops.length < 2) { if (ops[0].length < 2 || k > 1) return; ops[0].forEach(function (t) { poe(t, 0.15); }); delete alts[w.num]; w.alts = alts; return; }
  if (k > ops.length) { ops.length = 2; }   // "1 S 5": o S do meio é o 5 do outro leitor
  var js = ['']; ops.forEach(function (v) { var o = []; js.forEach(function (j) { v.forEach(function (t) { o.push(j + t); }); }); js = o; });
  js.forEach(function (j, i) { poe(j, i ? 0.1 : 0); }); ops.forEach(function (v) { v.forEach(function (t) { if (t.length > 1) poe(t, 0.1); else poe(t, 0.6); }); }); if (ops.length === 2) ops[1].forEach(function (b) { ops[0].forEach(function (a) { poe(b + a, 0.35); }); });
  w.nota = w.comeco = true; w.num = +js[0]; w.lido = w.antes = w.t = js[0]; w.c = 60; w.alts = alts; w.b = { x0: Math.min(w.b.x0, P[k - 1].b.x0), y0: w.b.y0, x1: Math.max(w.b.x1, P[k - 1].b.x1), y1: w.b.y1 }; P.splice(1, k - 1);
}
// ANTES: o primeiro algarismo de um ano no começo da linha virava número de nota ("1 975, John Wiley"), e o número colado na primeira palavra ficava no texto ("9This", "8Cf.").
// AGORA: o ano volta inteiro, e o número colado vira o número da nota
function numeroColado(pg, l) {
  var w = l.p[0], z = l.p[1], m; if (!w) return;
  if (w.nota && w.num != null && z && !z.nota && z.b.x0 - w.b.x1 < l.hx * 0.4 && /^\d{2,3}(?!\d)/.test(z.t) && /^(?:1[5-9]|20)\d\d(?!\d)/.test(w.num + z.t)) { z.t = w.num + z.t; z.b = Object.assign({}, z.b, { x0: Math.min(w.b.x0, z.b.x0) }); l.p.shift(); return; }
  if (w.nota || l.p.length < 2 || !(l.b.y0 > pg.h * 0.45 && l.hx < pg.co * 0.93) || !(m = /^[“"‘'*]?([1-9]\d{0,2})([A-ZÀ-Þ][^\d\s]*)$/.exec(w.t)) || m[2].length < 2 && !pg.l.some(function (o) { return o.p.some(function (q, i) { return i && q.nota && q.num === +m[1]; }); })) return;
  var x = w.b.x0 + (w.b.x1 - w.b.x0) * m[1].length / w.t.length; l.p.unshift({ t: m[1], nota: true, comeco: true, num: +m[1], lido: m[1], antes: m[1], c: 60, s: [], b: { x0: w.b.x0, y0: w.b.y0, x1: x, y1: w.b.y1 } }); w.t = m[2]; w.b = Object.assign({}, w.b, { x0: x + 1 });
}
// ANTES: a nota cujo número ninguém leu ficava sem ligação, mesmo com a chamada bem lida na página. AGORA: se sobra uma chamada bem lida sem nota e há um só começo de nota sem número onde ela caberia, é a nota dela
var CREDITO = /^[“"‘']?\*?(?:From\b|Reprinted|Reproduced|Adapted|Source|Copyright|©|Fontes?\b|Font[a-z]:|Obs|Nota:|Note:|Elabora|Extraíd|Tradu|Transl|Tabel|Table|Figur|Quadro|Gráfico)/i;
function notasSemNumero(pgs, pe, porPg) {
  function sinal(l) { var t = l.p[0].t; return /^[“"‘']?\*/.test(t) || /^[‘'"]/.test(t) && !/[’'”"]/.test(textoDa(l).slice(1)); }   // o número lido como "*" ou aspa
  if (pe.filter(function (e) { return e.w.val && e.w.num === e.w.val; }).length < 5) return;   // livro sem notas numeradas no pé
  var ult = 0; pgs.forEach(function (pg, pi) { var N = porPg[pi] || {}, L = linhasEmOrdem(pg).filter(function (l) { return l.base; }), meu = pe.filter(function (e) { return e.pg === pi && e.w.val; }), F = {}, antes = ult, col = colunaDe(pg);
    if (meu.length) ult = meu[meu.length - 1].w.val; if (col) { var V = L; L = []; for (var c = 0; c < col.n; c++) L = L.concat(V.filter(function (l) { return col(l) === c; })); }
    L.forEach(function (l) { if (l.hx < pg.co * 0.93 && l.b.y0 > pg.h * 0.5) return; l.p.forEach(function (w, i) { if (i && w.nota && !w.comeco && w.num && w.c >= 85 && (w.lido === String(w.num) || w.lido === String(w.num).repeat(4)) && !N[w.num] && /[.,;:!?)\]”"’A-Za-zÀ-ÿ]$/.test(l.p[i - 1].t)) F[w.num] = (F[w.num] || 0) + 1; }); });
    Object.keys(F).forEach(function (n) { if (!(+n > antes && +n <= antes + 6 || +n < 3)) delete F[n]; });   // fora da conta do livro
    var P = L.filter(function (l, i) { return l.hx < pg.co * 0.93 && l.b.y0 > pg.h * 0.5 && !L.some(function (o, j) { return j > i && o.hx >= pg.co * 0.93 && o.p.length > 3 && (!col || col(o) === col(l)); }); }); if (!P.length || !Object.keys(F).length) return; var b = function (l) { return (l.base[0] + l.base[1]) / 2; }, g = []; for (var i = 1; i < P.length; i++) g.push((b(P[i]) - b(P[i - 1])) / pg.h); g = g.filter(function (x) { return x > 0; }); var m = g.length ? Math.min.apply(null, g) : 0;
    g = []; for (i = 1; i < L.length; i++) if (L[i].hx >= pg.co * 0.93 && L[i - 1].hx >= pg.co * 0.93 && b(L[i]) > b(L[i - 1])) g.push(b(L[i]) - b(L[i - 1])); var passo = g.length ? med(g) : 0;
    var C = P.filter(function (l, i) { var u = P[i - 1], w = l.p[0]; if (w.nota || l.p.length < 2 || !/^[“"‘']?\*?[A-ZÀ-Þ]/.test(w.t) || CREDITO.test(w.t) || !/[a-zà-ÿ]{2}/.test(textoDa(l)) || l.b.x1 - l.b.x0 < pg.co * 3) return false;
      if (!u || col && col(u) !== col(l)) { var q = L[L.indexOf(l) - 1]; return !!q && (!col || col(q) === col(l)) && q.hx >= pg.co * 0.93 && b(l) - b(q) > passo * 1.15; } if (!/[.!?)\]”"’»]$/.test(u.p[u.p.length - 1].t)) return false; return (b(l) - b(u)) / pg.h > m * 1.25 || sinal(l) || l.b.x0 - u.b.x0 > l.hx * 0.8; });
    Object.keys(F).forEach(function (n) { n = +n; if (F[n] > 1) return; var K = C.filter(function (l) { return l.p[0].val == null && meu.every(function (e) { return L.indexOf(e.l) < L.indexOf(l) ? e.w.val < n : e.w.val > n; }); }); if (K.length > 1 && K.filter(sinal).length === 1) K = K.filter(sinal); if (K.length !== 1) return; if (Object.keys(F).some(function (r) { return +r !== n && meu.every(function (e) { return L.indexOf(e.l) < L.indexOf(K[0]) ? e.w.val < +r : e.w.val > +r; }); })) return;
      var l = K[0], w = l.p[0], k = { t: String(n), nota: true, comeco: true, num: n, val: n, lido: '', antes: '', c: 60, s: [], b: { x0: w.b.x0 - l.hx * 0.5, y0: w.b.y0, x1: w.b.x0 - 1, y1: w.b.y1 } }; if (sinal(l)) w.t = w.t.replace(/^[“"‘']?\*|^[‘'"]/, '');
      if (/^[A-ZÀ-Þ]{2}[a-zà-ÿ]/.test(w.t) || w.t === 'TA' && /7/.test(n)) w.t = w.t.slice(1);   // o número lido como letra: "BEd" = "¹³Ed"
      l.p.unshift(k); l.b = Object.assign({}, l.b, { x0: k.b.x0 }); ult = Math.max(ult, n); pe.push({ w: k, pg: pi, l: l }); (porPg[pi] = porPg[pi] || {})[n] = 1; }); });
}
function notasDoPe(pgs, dic) {
  // ANTES: a caixa de um número de nota às vezes descia até a linha de baixo, e ele saía como número comum ("gerações 17 jovens,"). AGORA: a altura dele é a de um número de nota
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p.forEach(function (w, i) { var z = l.p[i - 1]; if (w.nota && w.num != null && !w.paren && l.hx && w.b.y1 - w.b.y0 > l.hx * 1.7) { w.b = Object.assign({}, w.b, { y1: w.b.y0 + l.hx }); if (z && l.p[i + 1] && !z.nota && z.b.x1 > w.b.x0 && z.b.x1 < w.b.x1) w.b.x0 = Math.min(z.b.x1 + 1, w.b.x1 - l.hx * 0.3); } }); }); });
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { numeroColado(pg, l); }); });
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { if (l.b.y0 > altoDoPe(pg) && l.hx < pg.co * 0.93) numeroPartido(l); }); });
  var numeros = 0, astros = 0; pgs.forEach(function (pg) { pg.chama = {}; pg.l.forEach(function (l) { l.p.forEach(function (w, i) { if (!w.nota) return; if (w.num != null && (i || !w.comeco)) { numeros++;
    // número achado dentro da própria linha da nota não é chamada; chamada bem lida vale mais que a adivinhada
    var q = l.p[0]; if (!(i && q.nota && q.comeco && l.b.y0 > altoDoPe(pg))) pg.chama[w.num] = Math.max(pg.chama[w.num] || 0, w.c >= 60 && w.lido === String(w.num) ? 2 : 1); } else if (i && /^\*{1,3}$/.test(w.antes || '')) astros++; }); }); });
  var livroNumerado = numeros > 4 && numeros > astros * 2;
  // cisco no começo de uma linha do texto ("Í caba todas"): nota não começa por minúscula na letra do texto
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { var w = l.p[0], z = l.p[1]; if (w && z && w.nota && w.comeco && w.num == null && !z.nota && /^[a-zà-ÿ]/.test(z.t) && l.p.length > 3 && l.hx > pg.co * 0.93 && l.b.y0 > altoDoPe(pg)) { l.p.shift(); l.b = Object.assign({}, l.b, { x0: z.b.x0 }); } }); });
  // ANTES: a letra da ponta da linha lida como número ("read- / 1 ly apprehensible") virava nota de rodapé no meio do texto, e a conta da página quebrava. AGORA: se com "i" ou "l" ela completa a palavra, é letra
  if (dic) pgs.forEach(function (pg) { linhasEmOrdem(pg).forEach(function (l, i, L) { var w = l.p[0], z = l.p[1], u = L[i - 1]; if (!u || !z || !w.nota || !w.comeco || w.num !== 1 || z.nota || !/^[a-zà-ÿ]/.test(z.t) || l.hx <= pg.co * 0.93 || l.p.length < 4) return; var a = u.p[u.p.length - 1].t, h = /^(.*[a-zà-ÿ])-$/.exec(a); if (/[.!?]$/.test(a)) return;
    var limpo = function (t) { return t.toLowerCase().replace(/[^a-zà-ÿ]+$/, '').replace(/^[^a-zà-ÿ]+/, ''); }, c = (h ? ['i', 'l', 't'] : ['i', 'l']).filter(function (x) { return h ? dic.conhece(limpo(h[1]) + x + limpo(z.t)) : !dic.conhece(limpo(z.t)) && dic.conhece(x + limpo(z.t)); })[0]; if (!c) return;
    z.t = c + z.t; if (h) z.resto = true; z.b = Object.assign({}, z.b, { x0: w.b.x0 }); l.p.shift(); }); });
  pgs.forEach(function (pg) { var co = pg.co, L = linhasEmOrdem(pg).filter(function (l) { return l.base; }), pe = L.filter(function (l) { return l.b.y0 > altoDoPe(pg) && l.hx < co * 0.93; }); if (!pe.length) return;
    pe.forEach(function (l) { var w = l.p[0], z = l.p[1]; if (w.nota && !w.comeco && l.p.length > 2) w.comeco = true;
      if (z && z.nota && !w.nota && /^[*'’"”º°.,]{1,2}$/.test(w.t) && l.p.length > 3) { l.p.shift(); z.comeco = true; z.b = { x0: w.b.x0, y0: z.b.y0, x1: z.b.x1, y1: z.b.y1 }; }
      else if (w.nota && z && !z.nota && /^\*{1,2}$/.test(z.t) && l.p.length > 3) l.p.splice(1, 1); });
    // ANTES: "5 — Debruçar-nos-emos", "42 —Aqui dois pontos" (risco no vão entre o número e a nota) e "4" seguido de um espaço ficavam fora da conta
    pe.forEach(function (l) { var w = l.p[0], z = l.p[1], d = l.p[2]; if (!z || w.nota || z.nota || !/^\d{1,3}$/.test(w.t)) return; if (/^\s+\S/.test(z.t)) z.t = z.t.trim(); else if (d && !d.nota && /^[—–\-_.·]$/.test(z.t) && (z.c < 60 || pg.chama[+w.t]) && d.b.x0 - w.b.x1 < l.hx * 4) l.p.splice(1, 1); else if (pg.chama[+w.t] && /^[—–-][“"‘(]?[A-ZÀ-Þ]/.test(z.t)) { z.t = z.t.slice(1); z.dv = ''; } });
    // ANTES: "8 SAUSSURE, F. de" (número lido como palavra) e "³ 3 De fato" (o 33 partido em dois) ficavam fora da conta
    pe.forEach(function (l, i) { var w = l.p[0], z = l.p[1], u = pe[i - 1]; if (l.p.length < 3) return;
      if (w.nota && w.comeco && String(w.num).length === 1 && z && !z.nota && /^\d$/.test(z.t) && z.b.x0 - w.b.x1 < l.hx * 0.6) { w.num = +(w.num + z.t); w.lido = String(w.num); w.c = 60; w.b = { x0: w.b.x0, y0: w.b.y0, x1: z.b.x1, y1: w.b.y1 }; l.p.splice(1, 1); return; }
      if (w.nota || !livroNumerado || !/^\d{1,3}$/.test(w.t) || !z || z.nota || !/^[“"‘'(\[]?[A-ZÀ-Þ]/.test(z.t) || u && !/[.!?:;)\]”"’»>]$/.test(u.p[u.p.length - 1].t)) return;
      w.antes = w.lido = w.t; w.num = +w.t; w.nota = w.comeco = true; });
    // ANTES: o "1" de algarismo antigo, desenhado como um "I" pequeno, ficava como letra ("I W. L. Schurz, The Manila Galleon"), e a nota 1 entrava no meio do texto. AGORA: se logo depois vem a nota 2 e a página não tem outra 1, é ela
    if (livroNumerado && !pe.some(function (l) { return l.p[0].nota && l.p[0].num === 1; })) pe.forEach(function (l, i) { var w = l.p[0], z = l.p[1], u = pe[i - 1]; if (w.nota || !/^[Il|!]$/.test(w.t) || !z || z.nota || l.p.length < 3 || !/^[“"‘'(\[]?[A-ZÀ-Þ]/.test(z.t) || u && !/[.!?)”"’»]$/.test(u.p[u.p.length - 1].t)) return;
      var d = pe.slice(i + 1).filter(function (o) { return o.p[0].nota && o.p[0].comeco; })[0]; if (!d || d.p[0].num !== 2) return; w.antes = w.lido = '1'; w.t = '1'; w.num = 1; w.c = 70; w.nota = w.comeco = true; });
    var estrela = L.some(function (l) { return l.p.some(function (w, i) { return i && (w.nota ? /^\*{1,3}$/.test(w.antes || '') && w.num == null : /[A-Za-zÀ-ÿ.,;:)”"]\*+$/.test(w.t)); }); });
    if (livroNumerado && !estrela && Object.keys(pg.chama).length) pe.forEach(function (l) { var w = l.p[0]; if (w.nota && w.num == null && !w.lido && /^\*{1,3}$/.test(w.antes || '')) w.borrao = true; });
    if (!livroNumerado) return;
    // número no alto da linha, na abertura de uma linha de letra menor: é nota, falta saber qual
    pe.forEach(function (l) { var w = l.p[0]; if (w.nota && w.comeco && l.p.length > 2 && l.hx < co * 0.9 && (l.base[1] - w.b.y1) / l.hx > 0.45 && (w.num != null || w.lido || w.borrao)) w.firme = true; });
    var N = pe.filter(function (l) { var w = l.p[0]; return w.nota && w.comeco && l.p[1]; }); if (!N.length) return;
    var x0 = med(N.map(function (l) { return l.p[0].b.x0; })), xt = med(N.map(function (l) { return l.p[1].b.x0; })), xd = Math.max.apply(null, pe.map(function (l) { return l.b.x1; })), junto = pe.filter(function (l) { return N.indexOf(l) < 0 && Math.abs(l.b.x0 - xt) < l.hx * 0.6; }).length > pe.filter(function (l) { return N.indexOf(l) < 0 && Math.abs(l.b.x0 - x0) < l.hx * 0.6; }).length;
    if (xt - x0 < co * 0.4) return;
    pe.forEach(function (l, i) { var w = l.p[0], u = pe[i - 1], t = u && u.p[u.p.length - 1].t; if (w.nota || Math.abs(l.b.x0 - xt) > l.hx * 0.7 || !/^[“"‘'(\[*]?[A-ZÀ-Þ\d]/.test(w.t) || l.p.length < 2 || /^\*/.test(w.t) && CREDITO.test(w.t.slice(1))) return;
      var emenda = u && !/[.!?:;)\]”"’»]$/.test(t) && !(xd - u.b.x1 > l.hx * 5); if (emenda && junto) return; if (junto && u && !/[.!?)”"]$/.test(t)) return;
      l.p.unshift({ t: '', nota: true, comeco: true, fraca: emenda ? 2 : 1, num: null, lido: '', antes: '', c: 50, b: { x0: Math.min(x0, l.b.x0 - l.hx), y0: l.b.y0, x1: l.b.x0 - l.hx * 0.4, y1: l.b.y0 + l.hx } }); }); });
}
// A chamada que foi lida e ficou no lugar errado. ANTES: o número colado na pontuação ("deficiências."98"), ou lido à parte, por cima da linha, saía como número comum ou virava um parágrafo de
// um número só, e a nota do pé ficava sem chamada. AGORA: número que tem nota no pé da mesma página, ainda sem chamada, e um lugar só onde caiba, é a chamada. Repetido, sai
function chamadasSoltas(pgs, porPg, noPe, tx) {
  var b = function (l) { return (l.base[0] + l.base[1]) / 2; }, so = function (t) { return t.replace(/[^A-Za-zÀ-ÿ]/g, ''); };
  pgs.forEach(function (pg, pi) { var N = porPg[pi], ha = {}; if (!N || !noPe[pi]) return; tx.forEach(function (e) { if (e.pg === pi && e.w.val) ha[e.w.val] = 1; });
    var y0 = Math.min.apply(null, noPe[pi].map(function (l) { return l.b.y0; })), L = linhasEmOrdem(pg).filter(function (l) { return l.base && !(l.b.y0 >= y0 && l.hx < pg.co * 0.93); });
    function nova(n, w, x0) { ha[n] = 1; return { t: String(n), nota: true, num: n, val: n, lido: String(n), antes: '', c: w.c, s: [], b: { x0: x0, y0: w.b.y0, x1: w.b.x1, y1: w.b.y1 } }; }
    // os pedaços lidos por cima de outra linha: o número, sozinho ou com o fim da palavra de antes ("tivo 144")
    var P = []; L.forEach(function (l) { var w = l.p[l.p.length - 1], m = l.p.length < 3 && !w.nota && /^[^\dA-Za-zÀ-ÿ]?(\d{1,3})$/.exec(w.t); if (!m || !N[+m[1]] || l.p.some(function (q) { return q.nota; })) return; var n = +m[1], c = (w.b.y0 + w.b.y1) / 2;
      var d = L.filter(function (o) { return o !== l && o.p.length > 2 && b(o) - c > o.hx * 0.3 && b(o) - c < o.hx * 1.9 && w.b.x0 > o.b.x0 && w.b.x0 < o.b.x1 + o.hx * 2.5; })[0]
        || L.concat(noPe[pi]).filter(function (o) { return o !== l && Math.abs(b(o) - c) < o.hx * 2.2 && o.p.some(function (q) { return q.nota && q.val === n && Math.abs((q.b.x0 + q.b.x1 - w.b.x0 - w.b.x1) / 2) < o.hx * 3; }); })[0]   // a chamada (ou a nota) já está lá: é repetido
        || L.filter(function (o) { return o !== l && o.p.length > 2 && Math.abs(b(o) - c) < o.hx * 0.35 && w.b.x0 > (o.p[o.p.length - 1].b.x0 + o.p[o.p.length - 1].b.x1) / 2 && w.b.x0 < o.b.x1 + o.hx * 2.5; })[0]; if (!d) return;
      var r = so(l.p.slice(0, -1).map(function (q) { return q.t; }).join('')); if (r && !d.p.some(function (q) { var k = so(q.t); return k.length >= r.length && k.slice(-r.length) === r; })) return; P.push({ l: l, d: d, w: w, n: n }); });
    Object.keys(N).forEach(function (n) { n = +n; if (ha[n]) return; var solto = P.filter(function (o) { return o.n === n; })[0], C = [];
      L.forEach(function (l) { if (P.some(function (o) { return o.l === l; })) return; l.p.forEach(function (w, i) { if (w.nota) return; var m = new RegExp('^(.*?)' + n + '([^A-Za-zÀ-ÿ0-9]{0,4})$').exec(w.t), a = l.p[i - 1], z = l.p[i + 1]; if (!m || /\d$/.test(m[1])) return; var pre = m[1];
        if (z && !z.nota && !/^[“"‘'(\[]?[A-ZÀ-Þ]/.test(z.t) || /^[,:]/.test(m[2])) return;
        if (/[A-Za-zÀ-ÿ\d]/.test(pre)) { if (!/[.!?)\]”"’][%*º°!?”"“'’]*$/.test(pre)) return; if (/\d\.$/.test(pre) && !/(?:^|[^\d.,])(?:1[5-9]|20)\d\d\.$/.test(pre) && !(solto && solto.d === l)) return; }
        else if (!a || a.nota || !/[.!?)\]”"’%][%*º°!?]*$/.test(a.t) || /^\(?\d{1,3}\)?[.)]$/.test(a.t) || /^\W*[,;:(\[]/.test(pre)) return;
        C.push({ l: l, i: i, pre: pre, pos: m[2] }); }); });
      if (C.length === 1) { var c = C[0], w = c.l.p[c.i], x = w.b.x1 - (w.b.x1 - w.b.x0) * (String(n).length + c.pos.length) / Math.max(1, w.t.length), k = nova(n, w, x);
        if (/[A-Za-zÀ-ÿ\d]/.test(c.pre)) { w.t = c.pre; w.b = Object.assign({}, w.b, { x1: x - 1 }); c.l.p.splice(c.i + 1, 0, k); } else c.l.p[c.i] = k; }
      else if (!C.length && solto) { var j = solto.d.p.length; while (j > 0 && (solto.d.p[j - 1].b.x0 + solto.d.p[j - 1].b.x1) / 2 > solto.w.b.x0) j--; if (j && !solto.d.p[j - 1].nota) solto.d.p.splice(j, 0, nova(n, solto.w, Math.max(solto.w.b.x0, solto.d.p[j - 1].b.x1 + 1))); } });
    P.forEach(function (o) { if (ha[o.n]) o.l.p = []; }); pg.l = pg.l.filter(function (l) { return l.p.length; });
    // ANTES: o que o primeiro leitor tinha visto no lugar do número sobrava antes da chamada: "período.º8⁶⁸", "decisões.2º²⁰". AGORA: sai
    L.forEach(function (l) { l.p = l.p.filter(function (w, i) { var z = l.p[i + 1]; return !(i && z && z.nota && z.val && !w.nota && /^[”"’'*º°%?!]+$/.test(w.t) && /[*º°%]/.test(w.t)); });
      l.p.forEach(function (w, i) { var a = l.p[i - 1]; if (!w.nota || !w.val || !a || a.nota) return; var m = /^(.*?[A-Za-zÀ-ÿ\d].*?[.,;:!?)\]”"’])([\d%*º°!?'’"”“.]+)$/.exec(a.t); if (!m || !/[%*º°\d]/.test(m[2])) return;
      var d = m[2].replace(/\D/g, ''); if (d && (/\d.$/.test(m[1]) || d.split('').some(function (c) { return String(w.val).indexOf(c) < 0; }))) return; a.t = m[1] + (/^\./.test(m[2]) && !/[.!?,;:]$/.test(m[1]) ? '.' : '') + (/[”"’]/.test(m[2]) && !/[”"’]/.test(m[1]) && /[“"]/.test(textoDa(l)) ? '”' : ''); }); }); });
}
// A lista de notas do fim do texto, debaixo do título dela. ANTES: o número pequeno que abre cada nota da lista entrava na conta das chamadas do texto (ou na do pé), não cabia nela e sumia, e a lista ficava sem link. AGORA: a lista tem a conta dela.
// A primeira nota, se o número não foi lido, é a 1 quando a seguinte é a 2
// ANTES: o número pendurado à esquerda da nota ("10.   Rae (1967) developed…") saía como linha própria, e a nota ficava sem ele. AGORA: volta para a linha ao lado, se na folha há outros na mesma coluna e em ordem
function numerosPendurados(pgs) {
  pgs.forEach(function (pg) { var hx = pg.hx * pg.esc, meio = function (l) { return l.base ? (l.base[0] + l.base[1]) / 2 : (l.b.y0 + l.b.y1) / 2; };
    var S = pg.l.filter(function (l) { return l.p.length === 1 && !l.p[0].nota && !l.tab && /^\d{1,3}[.)]?$/.test(l.p[0].t); }).sort(function (a, b) { return a.b.y0 - b.b.y0; }); if (S.length < 2) return;
    var P = S.map(function (l) { var T = pg.l.filter(function (o) { return o !== l && !o.tab && o.p.length > 2 && o.b.x0 > l.b.x1 && o.b.x0 - l.b.x1 < hx * 5 && Math.abs(meio(o) - meio(l)) < hx * 0.6; }); return T.length === 1 ? { l: l, o: T[0], n: +/\d+/.exec(l.p[0].t)[0], ponto: /[.)]$/.test(l.p[0].t) } : null; }).filter(Boolean);
    var bons = P.filter(function (a) { return P.some(function (b) { return b !== a && (a.ponto || b.ponto) && Math.abs(b.n - a.n) < 3 && b.n !== a.n && b.n > a.n === b.l.b.y0 > a.l.b.y0 && Math.abs(b.l.b.x0 - a.l.b.x0) < hx * 1.5 && Math.abs(b.o.b.x0 - a.o.b.x0) < hx; }); });
    bons.forEach(function (a) { var w = a.l.p[0]; if (!a.ponto) w.t += '.'; if (!w.n) w.n = a.o.p[0].n; a.o.p.unshift(w); a.o.b = Object.assign({}, a.o.b, { x0: a.l.b.x0 }); pg.l.splice(pg.l.indexOf(a.l), 1); }); });
}
function numerosDaLista(pgs) {
  var cur = 0, num = function (l) { var w = l.p[0]; return w && w.nota && w.comeco && w.num != null && l.p.length > 1 ? w.num : 0; };
  pgs.forEach(function (pg) { var col = colunaDe(pg), T = linhasEmOrdem(pg).filter(function (l) { return l.base; }), L = []; for (var c = 0; c < (col ? col.n : 1); c++) L = L.concat(T.filter(function (l) { return !col || col(l) === c; }));
    var i = 0; if (!cur) { var h = -1; L.some(function (l, k) { if (l.p.length < 6 && TITULO_NOTAS.test(textoDa(l))) { h = k; return true; } return false; }); var f = L[h + 1]; if (h < 0 || !f) return; i = h + 1;
      if (!num(f)) { var s = L.slice(h + 2, h + 30).filter(num)[0]; if (!s || num(s) !== 2 || f.p.length < 3 || f.p[0].nota || !/^[“"‘'(\[]{0,2}[A-ZÀ-Þ]/.test(f.p[0].t)) return; var b = f.p[0].b, x = Math.min(s.p[0].b.x0, b.x0 - f.hx * 0.5); f.p.unshift({ t: '1', nota: true, comeco: true, num: 1, lido: '', antes: '', c: 60, s: [], b: { x0: x, x1: b.x0 - 1, y0: b.y0, y1: b.y1 } }); f.b = Object.assign({}, f.b, { x0: x }); }
      else if (num(f) !== 1) return; }
    else { var pr = L.filter(function (l) { return num(l) || l.p.length > 1 && /^\(?\d{1,3}[.)]$/.test(l.p[0].t); })[0], np = pr ? num(pr) : 0; if (!(np > cur && np < cur + 4)) { cur = 0; return; } }
    for (; i < L.length; i++) { var n = num(L[i]); if (n > cur && n < cur + 4) { cur = n; L[i].p[0].lista = true; } } });
}
function numerarNotas(pgs, dic) {
  pedacosRepetidos(pgs);
  function custo(q, v) { if (q.fraca) return q.fraca === 2 ? 0.42 : 0.3; var t = q.lido || '', n = 0, s = String(v); if (q.num === v) return q.alts && q.alts[v] || 0; if (q.alts && q.alts[v] != null) return q.alts[v]; if (certo(q)) return 1.6; if (q.num != null) { var u = String(q.num), dif = 0; if (u.length !== s.length) return s.length === u.length + 1 && (s[0] === u || s.slice(1) === u || s.slice(0, -1) === u) ? 1 : 1.6; for (var z = 0; z < s.length; z++) if (u[z] !== s[z]) dif++; return s.length > 1 && dif === 1 ? 0.95 : 1.6; } for (var i = 0; i < t.length; i++) if (s.indexOf(t[i]) >= 0) n++; return t.length ? 1.3 - n / t.length : 0.75; }
  function certo(q) { return q.num != null && q.c >= 85 && (q.antes || '').replace(/[.)\s]/g, '') === String(q.num); }   // os dois leitores leram o mesmo número
  function resolver(evs, permitido, pedido) {   // caminho mais barato; cada evento pode ser descartado
    var M = 1; evs.forEach(function (e) { if (e.w.num) M = Math.max(M, e.w.num); }); M = Math.min(999, M + evs.length + 2);
    var est = [{ v: 0, pg: -1, c: 0, ant: null, e: null }];
    evs.forEach(function (e) {
      // ANTES: um pulo na conta (folhas que faltam, capítulo novo) fazia trocar números bem lidos: "16" virava 19. AGORA: o mesmo número lido em cima e embaixo, na mesma página, é prova
      var nov = [], prova = e.w.num != null && (certo(e.w) || !!((permitido || pedido || function () {})(e, e.w.num)));
      est.forEach(function (s) { nov.push({ v: s.v, pg: s.pg, c: s.c + (prova ? 1.6 : e.w.fraca ? 0.15 : e.w.firme ? 1.6 : e.w.num != null ? 1.1 : 0.9), ant: s, e: null }); });
      for (var v = 1; v <= M; v++) {
        var cl = custo(e.w, v); if (cl > 1.5 || permitido && !permitido(e, v) && cl > 0.2) continue;
        if (permitido && permitido(e, v)) cl -= 0.5; else if (permitido && porPg[e.pg]) cl += 0.9;   // a página tem rodapé e esse número não está nele: só se for a sequência exata
        if (pedido && pedido(e, v)) cl -= pedido(e, v) > 1 ? 0.7 : 0.3;
        var b = null; est.forEach(function (s) { var tr = s.v === 0 ? (v === 1 ? 0 : 0.35) : v === s.v + 1 ? 0 : v === 1 && e.pg !== s.pg ? 0.6 : v > s.v && v <= s.v + 4 ? 0.35 * (v - s.v - 1) + 0.2 : 2.2; if (prova && v === e.w.num && v !== s.v) tr = Math.min(tr, v > s.v ? 0.6 : e.pg !== s.pg ? 0.8 : 2.2); if (!b || s.c + tr < b.c) b = { v: v, pg: e.pg, c: s.c + tr, ant: s }; });
        nov.push({ v: v, pg: e.pg, c: b.c + cl, ant: b.ant, e: e });
      }
      nov.sort(function (a, b) { return a.c - b.c; }); est = nov.slice(0, 60);
    });
    for (var s = est[0]; s; s = s.ant) if (s.e) s.e.w.val = s.v;
  }
  // "4.ª ed.", "n.º 364": o ordinal no alto não é nota. ANTES: o ponto entrava sempre ("n.º 2004.42" onde o impresso tem "nº"). AGORA: só se foi lido
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p = l.p.filter(function (w, i) { var a = l.p[i - 1], z = l.p[i + 1]; var vi = /^(.*?\b\d{1,2})[.,]*,$/.exec(a && !a.nota ? a.t : ''); if (w.nota && !w.comeco && vi && /^\.?[º°ª]$/.test(w.antes || '') && z && /^[a-zà-ÿ]/.test(z.t)) { a.t = vi[1] + '.º,'; return false; }   // "livro 4.º, tít. 63": a vírgula ficou antes do "º", e ele virava a nota "90"
    if (!w.nota || w.comeco || !a || a.nota || !/^\.?[º°ª]$/.test(w.antes || '') || !/(?:\d|\b[nN])\.?$/.test(a.t)) return true;
    a.t = a.t.replace(/\.$/, '') + (/\.$/.test(a.t) || /^\./.test(w.antes) ? '.' : '') + (z && (/^ed\b/i.test(z.t) || FEMININO.test(z.t)) ? 'ª' : 'º'); return false; }); }); });
  // nota de asterisco não tem número: fica o "*", em cima e embaixo. ANTES sumia
  // (no meio do texto, só se a página não tem nota numerada embaixo: um "8" borrado também é lido como "*")
  // risco a lápis depois do hífen do fim da linha ("as- *" / "sim") não é chamada: ANTES saía "assim*"
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p = l.p.filter(function (w, i) { return !(w.nota && !w.comeco && i === l.p.length - 1 && i && w.num == null && /^\*{1,3}$/.test(w.antes || '') && /[A-Za-zÀ-ÿ]-$/.test(l.p[i - 1].t)); }); }); });
  notasDoPe(pgs, dic);
  function astro(w) { return w.nota && !w.borrao && !w.fraca && w.num == null && !w.lido && /^\*{1,3}$/.test(w.antes || ''); }
  pgs.forEach(function (pg) { var pes = []; pg.l.forEach(function (l) { var w = l.p[0]; if (w && w.nota && w.comeco && w.b.y0 > altoDoPe(pg)) pes.push(astro(w) && l.hx < pg.hx * pg.esc * 0.97); }); var numerada = pes.some(function (x) { return !x; });
    pg.l.forEach(function (l) { l.p.forEach(function (w, i) { if ((astro(w) || !w.comeco && w.nota && w.num == null && !numerada && pes.length && /^\*{1,3}$/.test(w.antes || '')) && (i === 0 && w.comeco ? l.hx < pg.hx * pg.esc * 0.97 : !numerada) && !(i && /\($/.test(l.p[i - 1].t))) { w.t = w.antes; w.nota = false; w.cola = !w.comeco; w.ok = true; w.par = pes.length > 0; } }); }); });
  // ANTES: a data que abre uma linha da nota ("was postponed until / 4 September") disputava o lugar da nota 4, logo acima. AGORA: o mesmo número duas vezes seguidas no pé, a segunda no meio de uma frase, é texto
  pgs.forEach(function (pg) { var d = null, L = linhasEmOrdem(pg).filter(function (l) { return l.b.y0 > altoDoPe(pg) && l.hx < pg.co * 0.97; }); L.forEach(function (l, i) { var w = l.p[0], u = L[i - 1]; if (!w.nota || !w.comeco || w.num == null) return; if (d && d.num === w.num && u && l.p[1] && !l.p[1].nota && /[A-Za-zÀ-ÿ,]$/.test(u.p[u.p.length - 1].t) && !w.paren) { w.nota = w.comeco = false; w.t = String(w.num); w.num = null; }
    // e o número de página que abre uma linha no meio da referência ("in THE FEDERALIST PAPERS 502, / 505 (Ian Shapiro ed., 2009)"): fora da conta e sem chamada no texto
    else if (u && l.p[1] && !l.p[1].nota && !w.paren && !(pg.chama || {})[w.num] && d && w.num !== 1 && w.num !== d.num + 1 && u.hx < pg.co * 0.93 && l.hx < pg.co * 0.93 && /[a-zà-ÿ,–-]$/.test(u.p[u.p.length - 1].t) && !/^[“"]?[A-ZÀ-Þ]/.test(l.p[1].t)) { w.nota = w.comeco = false; w.t = String(w.num); w.num = null; } else d = w; }); });
  numerosDaLista(pgs);
  var pe = [], tx = [];
  pgs.forEach(function (pg, i) { var col = colunaDe(pg), L = linhasEmOrdem(pg); if (col) { var V = L; L = []; for (var c = 0; c < col.n; c++) L = L.concat(V.filter(function (l) { return col(l) === c; })); } L.forEach(function (l) { l.p.forEach(function (w) { if (!w.nota) return; if (w.lista) { w.val = w.num; return; } w.val = null; (w.comeco && (w.paren || w.b.y0 > altoDoPe(pg)) ? pe : tx).push({ w: w, pg: i, l: l }); }); }); });
  // ANTES: o número da página no cabeçalho ("84 ROBERT E. STAKE"), lido como nota, entrava na conta das chamadas (12, 14, 16… 84), e as chamadas certas 1, 2, 3 ficavam fora da ordem e sumiam.
  // AGORA: número no alto da folha que anda junto com a folha é o da página, e não entra
  var anda = {}, noAlto = function (e) { return e.w.comeco && e.w.num != null && e.w === e.l.p[0] && e.w.b.y0 < pgs[e.pg].h * 0.16; }; tx.forEach(function (e) { if (noAlto(e)) { var d = e.w.num - pgs[e.pg].folha; anda[d] = (anda[d] || 0) + 1; } });
  tx = tx.filter(function (e) { if (!noAlto(e) || !(anda[e.w.num - pgs[e.pg].folha] > 2)) return true; e.w.val = e.w.num; return false; });
  // ANTES: o rodapé era numerado sem olhar o texto. AGORA: vale mais o número que o texto da mesma página chama
  var porPg = {}; resolver(pe, null, function (e, v) { return pgs[e.pg].chama[v]; });
  pe.forEach(function (e) { if (!e.w.fraca) return; e.l.p.shift(); if (!e.w.val) return; e.l.p[0].t = e.l.p[0].t.replace(/^\*(?=[A-ZÀ-Þ])/, ''); e.l.p.unshift(e.w); e.l.b = Object.assign({}, e.l.b, { x0: Math.min(e.l.b.x0, e.w.b.x0) }); });
  pe.forEach(function (e) { if (e.w.val) (porPg[e.pg] = porPg[e.pg] || {})[e.w.val] = 1; });
  notasSemNumero(pgs, pe, porPg);
  // ANTES: sujeira lida como número dentro da própria nota ("(1960).¹") gastava um lugar da conta, e a chamada certa do texto ficava com o número da vizinha ("31" virava 30). O mesmo com o
  // algarismo de "Figure 5.3" e com a vírgula manchada, que ninguém leu como número. AGORA: nada disso é chamada
  var noPe = {}; pe.forEach(function (e) { if (e.w.val && e.l.hx < pgs[e.pg].co * 0.93) (noPe[e.pg] = noPe[e.pg] || []).push(e.l); });
  // a nota que vem da folha de trás ocupa as primeiras linhas do pé, acima da primeira numerada: ciscos dela ("1975)⁹") também não são chamadas
  Object.keys(noPe).forEach(function (k) { var pg = pgs[k], F = noPe[k].slice().sort(function (a, b) { return a.b.y0 - b.b.y0; })[0], q = F, L = linhasEmOrdem(pg).filter(function (l) { return l.b.y0 < F.b.y0 && l.b.x0 < F.b.x1 && l.b.x1 > F.b.x0; }).sort(function (a, b) { return b.b.y0 - a.b.y0; });
    L.some(function (l) { if (l.b.y0 < altoDoPe(pg) || Math.min(q.b.y0 - l.b.y0, q.b.y1 - l.b.y1) > F.hx * 3.2 || l.hx > F.hx * 1.06 && l.p.length > 2 || l.p[0].nota && l.p[0].comeco) return true; noPe[k].push(l); q = l; }); });
  tx = tx.filter(function (e) { var i = e.l.p.indexOf(e.w), a = e.l.p[i - 1], g = pgs[e.pg]; if (i < 0) return false;
    if (e.l.hx < g.co * 0.93 && (noPe[e.pg] || []).some(function (l) { return l === e.l || l.b.y0 <= e.l.b.y0 && l.b.x0 < e.l.b.x1 && l.b.x1 > e.l.b.x0; })) return false;
    if (a && !a.nota && e.w.num != null && /^\(?n\.?[º°o]\.?$/i.test(a.t)) { e.w.nota = false; e.w.t = String(e.w.num); return false; }   // "nº 2": é do texto
    if (a && !a.nota && /^\d/.test(e.w.antes || '') && /^\(?(?:figures?|figs?|figuras?|tab(?:le|ela|s)?|tables|tabelas|quadros?|gr[áa]ficos?|chapters?|cap[íi]tulos?|caps?|anexos?|p|pp)\.?$/i.test(a.t)) return false;
    if (a && dic && !(porPg[e.pg] || {})[e.w.num] && /^[a-zà-ÿ]{2,}$/.test(a.t) && (/^[a-zà-ÿ]$/.test(e.w.antes || '') ? (a.t === 'qu' || !dic.conhece(a.t)) && dic.conhece(a.t + e.w.antes) : !e.w.antes && e.w.num != null && e.w.c < 70 && e.l.p[i + 1] && /^[a-zà-ÿ]/.test(e.l.p[i + 1].t))) return false;   // "principalment" + "e"; mancha entre duas palavras
    if (a && /^\)[.,;:]*$/.test(e.w.antes || '') && e.w.c < 70 && /\([^)]*$/.test(a.t)) return false; if (e.w.comeco || e.w.num != null) return true; if (!e.w.lido) return !/^[.,;:]*$/.test(e.w.antes || '');
    return e.w.c >= 50 || e.w.antes || Object.keys(porPg[e.pg] || {}).some(function (n) { return n.length > 1 ? e.w.lido.indexOf(n) >= 0 : e.w.lido.split(n).length - 1 > e.w.lido.length / 2; }); });
  resolver(tx, function (e, v) { return !!(porPg[e.pg] && porPg[e.pg][v]); });
  // sem o número da página na conta, um cisco lido como "1" ou "27" no meio do texto virava chamada ("W¹ already have", era "We"). AGORA: número que só um leitor viu, sem nota no pé da página nem na lista de
  // notas que vem depois, só vale com vizinho firme na conta
  (function () { var R = []; pgs.forEach(function (pg, i) { var L = linhasEmOrdem(pg), k = -1; L.forEach(function (l, j) { if (TITULO_NOTAS.test(textoDa(l))) k = j; }); if (k < 0) return; var N = {}, n = 0; L = L.slice(k + 1);
      for (var q = i + 1; q < pgs.length && q < i + 40; q++) L = L.concat(linhasEmOrdem(pgs[q])); L.forEach(function (l) { var m = /^[(\[]?(\d{1,3})(?:[.)\]]|\s)/.exec((l.p[0].nota && l.p[0].num != null ? l.p[0].num + ' ' : '') + textoDa(l)); if (m && +m[1] > n && +m[1] < n + 6) { n = +m[1]; N[n] = 1; } }); R.push({ i: i, N: N }); });
    function naLista(e) { var r = R.filter(function (o) { return o.i >= e.pg; })[0]; return !!(r && r.N[e.w.val]); }
    var V = tx.filter(function (e) { return e.w.val; }); V.forEach(function (e) { e.firme_ = !!(porPg[e.pg] || {})[e.w.val] || certo(e.w) || naLista(e); });
    V.filter(function (e, k) { if (e.firme_) return false; var v = e.w.val, a = V[k - 1], z = V[k + 1], da = a && v - a.w.val, dz = z && z.w.val - v; a = da > 0 && da < 4 && a; z = dz > 0 && dz < 4 && z; return !(a && z || a && a.firme_ || z && z.firme_); }).forEach(function (e) { e.w.val = null; }); })();
  // ANTES: de um "1" borrado, com as notas 12 e 13 no pé, a conta escolhia uma delas, às vezes a errada. AGORA: se a leitura serve igualmente para outra nota da página ainda sem chamada, não liga
  tx.forEach(function (e, i) { var w = e.w, v = w.val, N = porPg[e.pg]; if (!v || !N || w.num === v) return; var c = custo(w, v), de = 0, ate = 1e4; for (var k = i - 1; k >= 0 && tx[k].pg === e.pg; k--) if (tx[k].w.val) { de = tx[k].w.val; break; } for (k = i + 1; k < tx.length && tx[k].pg === e.pg; k++) if (tx[k].w.val) { ate = tx[k].w.val; break; }
    if (Object.keys(N).some(function (r) { r = +r; return r !== v && r > de && r < ate && custo(w, r) <= c; })) w.val = null; });
  // ANTES: depois de várias chamadas perdidas, a conta do livro largava uma bem lida ("9", com a nota 9 no pé). AGORA: se a leitura só serve para uma nota da página ainda sem chamada, e está entre as vizinhas dela, liga
  pgs.forEach(function (pg, pi) { var N = porPg[pi]; if (!N) return; var T = tx.filter(function (e) { return e.pg === pi; }), falta = Object.keys(N).filter(function (n) { return !T.some(function (e) { return e.w.val === +n; }); });
    var cabe = function (e, k, n) { return !e.w.val && e.w.c >= 85 && e.w.lido && !(/^[69]+$/.test(e.w.lido) && /[“”"]/.test(e.w.antes || '')) && !/[A-Za-zÀ-ÿ]/.test(e.w.antes || '') && e.w.lido.split('').every(function (c) { return n.indexOf(c) >= 0; }) && T.every(function (o, j) { return !o.w.val || (j < k ? o.w.val < +n : o.w.val > +n); }); };
    falta.forEach(function (n) { var C = T.filter(function (e, k) { return cabe(e, k, n); }); if (C.length === 1 && !falta.some(function (r) { return r !== n && cabe(C[0], T.indexOf(C[0]), r); })) C[0].w.acha = +n; }); T.forEach(function (e) { if (e.w.acha) e.w.val = e.w.acha; }); });
  chamadasSoltas(pgs, porPg, noPe, tx);
  pgs.notas = { pe: pe, porPg: porPg, noPe: noPe };   // para a segunda olhada (ver faltam)
  // artigo que cita a bibliografia por número: os números vão e voltam ("…autor⁸", "…específicos³"). ANTES: só ficava a chamada que seguia a conta.
  // AGORA: se várias lidas com firmeza estão fora da ordem, é esse o costume do livro, e ficam todas
  var solta = tx.filter(function (e) { return e.w.firme && !e.w.val; }); if (solta.length > 2 && solta.length > tx.length * 0.2) tx.forEach(function (e) { if (e.w.firme) e.w.val = e.w.varias || e.w.num; });
  // ANTES: o "*" do rodapé que a conta não pôde numerar sumia, e a nota virava parágrafo. AGORA: é nota de asterisco, e a chamada ilegível da mesma página é a dela
  pgs.forEach(function (pg) { var S = [], T = []; pg.l.forEach(function (l) { l.p.forEach(function (w, i) { if (!w.nota || w.val || w.fraca || !/^\*{1,3}$/.test(w.antes || '')) return; if (!i && w.comeco) { if (l.b.y0 > pg.h * 0.5 && l.hx < pg.co * 0.96) S.push(w); } else if (i) T.push(w); }); });
    if (!S.length) return; T.sort(function (a, b) { return (a.lido ? 1 : 0) - (b.lido ? 1 : 0); }); S.concat(T.slice(0, S.length)).forEach(function (w) { w.t = w.antes; w.nota = false; w.cola = !w.comeco; w.ok = true; w.par = T.length > 0; }); });
  // "(*)" lido em dois pedaços, "()" e "*", saía "()*"
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { for (var i = l.p.length - 1; i >= 0; i--) { var w = l.p[i], o = [l.p[i - 1], l.p[i + 1]].filter(function (q) { return q && !q.nota && /\(\)$/.test(q.t); })[0]; if (w.nota || !/^\*{1,3}$/.test(w.t) || !o) continue; o.t = o.t.replace(/\(\)$/, '(' + w.t + ')'); o.ok = true; l.p.splice(i, 1); } }); });
  // o que sobrou sem número não era chamada: volta o que o reconhecedor tinha lido
  // ANTES: chamada ilegível depois do ponto voltava como aspa: "that spring..”". AGORA: a aspa só volta se havia uma aberta; senão sai
  pgs.forEach(function (pg) { var ult = ''; linhasEmOrdem(pg).forEach(function (l) { l.p.forEach(function (w, i) { if (w.nota && !w.val && i && w.antes && !/[A-Za-zÀ-ÿ0-9]/.test(w.antes) && /[.,;:!?]$/.test(l.p[i - 1].t)) w.antes = ult === '“' && /[”"»]/.test(w.antes) ? '”' : ''; else if (!w.nota) { var q = w.t.match(/[“”"]|^[(\[]?[‘«]|»$/g); if (q) q = q.map(function (c) { return /[‘«]/.test(c) ? '“' : c === '»' ? '”' : c; }); if (q) ult = q[q.length - 1] === '"' ? (/^["(]/.test(w.t) ? '“' : '”') : q[q.length - 1]; } }); }); });
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { for (var i = l.p.length - 1; i >= 0; i--) { var w = l.p[i]; if (w.nota && !w.val && /["”]/.test(w.antes || '') && SO_ASPA.test(w.antes) && (i || !w.comeco)) colarAspa(l, i); } }); });
  // ANTES: quando a caixa da primeira palavra pegava também o número da nota, ele ia parar no fim da linha. AGORA: a palavra começa depois do número
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p = l.p.filter(function (w) { if (!w.nota) return true; if (w.val) { w.t = String(w.val); var z = l.p[1]; if (w === l.p[0] && z && z.b.x0 <= w.b.x1) z.b = Object.assign({}, z.b, { x0: Math.min(w.b.x1 + 1, z.b.x1 - 1) }); return true; } if (w.antes && /[A-Za-zÀ-ÿ0-9)\]”"»]/.test(w.antes)) { var vz = l.p[l.p.indexOf(w) - 1]; w.t = vz && !vz.nota && /['’‘]$/.test(vz.t) ? w.antes.replace(/^['’‘](?=[a-z])/, '') : w.antes; w.nota = false; w.cola = true; return true; } return false; }); }); });
}

// ANTES: a chamada "*" lida como aspa ("fim de semestre”)") deixava a nota "*N. de T." do pé sem dono. AGORA: página com nota de asterisco embaixo, nenhum asterisco no texto
// e uma única aspa que fecha sem ter aberto (nem na página anterior): era o asterisco
function asteriscoComoAspa(pgs) {
  var resta = 0; pgs.forEach(function (pg) {
    var L = linhasEmOrdem(pg), pe = L.filter(function (l) { var w = l.p[0]; return w && /^\*{1,3}(?:[^*]|$)/.test(w.t) && l.b.y0 > pg.h * 0.5 && l.hx < pg.hx * pg.esc * 0.97; }), y0 = pe.length ? Math.min.apply(null, pe.map(function (l) { return l.b.y0; })) : pg.h, sobra = [], ab = 0, ha = false, antes = resta;
    L.filter(function (l) { return l.b.y1 < y0 + l.hx * 0.5; }).forEach(function (l) { l.p.forEach(function (w, i) { if (/\*/.test(w.t)) ha = true; (w.t.match(/[“”]/g) || []).forEach(function (c) { if (c === '“') ab++; else if (ab) ab--; else sobra.push(w); }); }); });
    resta = ab; if (pe.length !== 1) return; var w = pe[0].p[0]; if (!pe[0].p.some(function (q) { return /”/.test(q.t); })) w.t = w.t.replace(/^(\*+)[“"'‘]+(?=[A-ZÀ-Þ])/, '$1');
    if (!ha && !antes && sobra.length === 1 && /[A-Za-zÀ-ÿ]”/.test(sobra[0].t)) sobra[0].t = sobra[0].t.replace('”', '*'); });
}

// ── Português ───────────────────────────────────────────────────────────────
// O que só o tamanho da letra distingue (o/O, s/S) e o ordinal (º/ª): onde a frase não deixa dúvida, vale a frase.
var MIUDAS = /^(?:O|Os|Ou|Onde|Se|Ser|Sem|Seu|Sua|Seus|Suas|São|Sob|Sobre|Só|Com|Como|Contra|Cada|Um|Uma|Uns|Umas)$/;
var FEMININO = /^(?:séries?|ediç(?:ão|ões)|partes?|turmas?|reuni(?:ão|ões)|(?:re)?impress(?:ão|ões)|semanas?|fases?|etapas?|sess(?:ão|ões)|seç(?:ão|ões)|conferências?|repúblicas?|guerras?|regi(?:ão|ões)|vez|jornadas?|unidades?|câmaras?|varas?|classes?|geraç(?:ão|ões)|década|metade|tiragem|versão|leitura|aula|pessoa)\b/i;
// Trecho em outra língua dentro do livro em português (título citado, epígrafe, referência): pelas palavrinhas que só ela tem
var MARCA = { en: /^(?:the|of|and|in|to|by|with|on|from|is|are|that|this|which|was|an|at|or|its|their|his|has|were|be|it)$/, fr: /^(?:les|des|et|du|dans|est|une|pour|par|qui|sur|au|aux|avec|le|ne|pas|ce|cette|ces|il|elle|nous|sont|leur)$/, es: /^(?:el|los|las|del|y|en|una|su|sus|es|lo|con|más|como|la)$/,
  pt: /^(?:os?|as|do|da|dos|das|em|no|na|nos|nas|e|uma?|ao|aos|à|às|pelo|pela|que|com|não|é|são|seu|sua|se|mais)$/ };
// base: a língua do livro (sem ela, português)
function lingua(l, ant, prox, base) {
  base = MARCA[base] ? base : 'pt'; function conta(v) { var n = { en: {}, fr: {}, es: {}, pt: {} }; v.forEach(function (o) { if (o) o.p.forEach(function (w) { if (w.nota) return; var t = w.t.replace(/^[“"(‘'«]+|[”").,;:?!’'»]+$/g, ''); if (t !== t.toLowerCase()) return; for (var k in n) if (MARCA[k].test(t)) n[k][t] = 1; }); }); for (var k in n) n[k] = Object.keys(n[k]).length; return n; }
  var a = conta([l]), b = conta([ant, l, prox]), m = ['en', 'fr', 'es', 'pt'].filter(function (x) { return x !== base; }).sort(function (x, y) { return a[y] - a[x] || b[y] - b[x]; })[0];
  return a[m] >= 2 && a[m] > a[base] * 1.5 || a[m] >= 1 && !a[base] && b[m] >= 4 && b[m] > b[base] * 1.5 ? m : '';
}
// em linha misturada ("grande significação, como o Representation of the People Act") vale a palavrinha mais próxima
function daLingua(l, i, m, base) {
  base = MARCA[base] ? base : 'pt';
  function marca(q) { var w = l.p[q]; if (!w || w.nota) return ''; var t = w.t.replace(/^[“"(‘'«]+|[”").,;:?!’'»]+$/g, ''); return t !== t.toLowerCase() ? '' : MARCA[base].test(t) && !MARCA[m].test(t) ? base : MARCA[m].test(t) ? m : ''; }
  if (base === 'pt' && /(?:ção|ções|ão|ões)[.,;:)”"]*$/.test(l.p[i].t)) return false;
  for (var d = 0; d < 7; d++) { var a = marca(i - d), b = marca(i + d); if (a === base || b === base) return false; if (a || b) return true; } return true;
}
function acertarGramatica(l, ant, prox, dic) {
  l.p.forEach(function (w, i) {
    if (w.nota) return; var a = i ? l.p[i - 1] : ant && ant.p[ant.p.length - 1], z = i < l.p.length - 1 ? l.p[i + 1] : prox && prox.p[0];
    if (/^[oO]{2}$/.test(w.t)) w.t = 'o';
    // ano com uma letra no lugar do algarismo: "(Kohn, 1g71)", "189o"
    var ano = /^([“"(\[]*)1(?:[gq](\d\d)|([5-9]\d)[oO])([a-z]?[).,;:\]”"]*)$/.exec(w.t); if (ano) w.t = ano[1] + '1' + (ano[2] ? '9' + ano[2] : ano[3] + '0') + ano[4];
    if (/êê|ôô/.test(w.t)) w.t = w.t.replace('êê', 'êe').replace('ôô', 'ôo');   // "vêem", "vôo" lidos "vêêm", "vôô"
    if (/^[A-HJ-UWY-ZÀ-Þ],$/.test(w.t) && a && !a.nota && /^[“"(]?[A-ZÀ-Þ][a-zà-ÿ.]/.test(a.t) && z && !z.nota && /^[A-ZÀ-Þ][a-zà-ÿ]/.test(z.t)) w.t = w.t[0] + '.';   // "Albert O, Hirschman"
    // "portanto, E o homem": depois de vírgula, alto como quem tem acento e estreito demais para um "E"
    if (w.t === 'E' && a && /[a-zà-ÿ],$/.test(a.t) && z && /^[a-zà-ÿ]/.test(z.t) && w.b.x1 - w.b.x0 < l.hx * 1.05 && w.b.y1 - w.b.y0 > l.hx * 1.2) w.t = 'é';
    if (w.t === 'são' && z && /^(?:Paulo|Francisco|Luís|Luiz|João|José|Pedro|Bernardo|Carlos|Vicente|Gonçalo|Salvador|Leopoldo|Caetano|Sebastião)\b/.test(z.t || '') && !(a && /^(?:que|como|quem|não|eles|elas)$/i.test(a.t))) w.t = 'São';
    if (z && !z.nota && /^(?:[Pp]rofa?|[DdSs]ra?|[Cc]f)$/.test(w.t) && /^[A-ZÀ-Þ]/.test(z.t)) w.t += '.';   // o ponto some debaixo do "f"
    // "àn", "àt": em português a crase só abre "à", "às", "àquele", "àquilo"
    if (/^[“"(]?à[a-zà-ÿ]/.test(w.t) && !/^[“"(]?à(?:s(?![a-zà-ÿ])|que|qui)/.test(w.t)) w.t = w.t.replace('à', 'a');
    // cisco entre as letras lido como apóstrofo: "possibilidade’s", "contage’m"
    var ap = dic && dic.lg === 'pt' && /^([“"(]?)([A-Za-zÀ-ÿ]{4,})[’'‘]([a-zà-ÿ]{1,2})([.,;:)”"]*)$/.exec(w.t); if (ap && !(ap[3] === 's' && /^[A-ZÀ-Þ]/.test(ap[2])) && dic.conhece(ap[2] + ap[3])) w.t = ap[1] + ap[2] + ap[3] + ap[4];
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
      // (nem o resto de uma palavra partida no fim da linha: "cul- / tivar" virava "cultiver")
      if (mf && !dic.conhece(mf[2]) && !w.sep && !w.resto && !(!i && /[A-Za-zÀ-ÿ]-$/.test(a)) && viz.length && viz.every(function (v) { return dic.conhece(v.toLowerCase()); })) { var lf = dic.corrigir(mf[2], w.c, null).t === mf[2] && dic.letraFalhada(mf[2]);   // o que a correção comum resolve fica com ela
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
    // hífen falhado lido como ponto ("determi. / nação"): só quando o pedaço não é palavra nem abreviatura e a emenda é palavra comum
    if (dic && l.p.length > 3 && (r = /^([a-zà-ÿ]{4,})[.,]$/.exec(u.t)) && /^[a-zà-ÿ]{2,}[,.;:)]?$/.test(z.t) && dic.f(r[1]) === dic.MIN && !dic.conhece(r[1]) && dic.f(r[1] + z.t.replace(/[,.;:)]$/, '')) > -5.8) u.t = r[1] + '-';
    // ANTES: "experiên / cias" ficava em duas palavras quando o hífen sumia na dobra do livro. AGORA: pedaço que não é palavra e, emendado com a linha de baixo, vira palavra comum
    if (dic && /^[a-zà-ÿ]{3,}$/.test(u.t) && dic.f(u.t) === dic.MIN && !dic.conhece(u.t) && /^[a-zà-ÿ]{2,}[,.;:]?$/.test(z.t) && l.p.length > 3 && dic.f(u.t + z.t.replace(/[,.;:]$/, '')) > -5.8) u.t += '-';
    // ANTES: 'falan”- / do', 'as-*” / sim', 'verdadei!-] / ros' saíam assim. AGORA: o cisco em volta do hífen sai quando a palavra emendada existe
    if (dic && /[-–—]/.test(u.t) && !/[A-Za-zÀ-ÿ]-$/.test(u.t) && (r = /^(.*?)([A-Za-zÀ-ÿ]{2,})([^A-Za-zÀ-ÿ\d]*[-–—][^A-Za-zÀ-ÿ\d]*)[ÍÌIl]?$/.exec(u.t)) && !/^[—–]$|\)/.test(r[3]) && /^[a-zà-ÿ]/.test(z.t) && dic.conhece((r[2] + PONTA.exec(z.t)[2].split('-')[0]).toLowerCase())) u.t = r[1] + r[2] + '-';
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
  if (!a || !b) return; if (dic.conhece(a + b)) { if (dic.f(a + b) > -9) u.em = b; return; } var real = false;
  if (dic.lg === 'pt' && PRONOME.test(b)) real = /^l[oa]s?$/.test(b) && /[áâêéíô]$/.test(a) || a.length >= 3 && dic.conhece(a);
  else if (esq.length > 1 || dir.length > 1) real = (a.length < 3 || dic.conhece(a)) && (b.length < 3 || dic.conhece(b) && (dic.lg === 'pt' || dic.f(b) > -5.7));   // "Pan-Maya- / nist"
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
      // ANTES: valia para a linha inteira, e "VERBA, 1994, p. 81)", "MAIA, R. G. Análise de" e "GONÇALVES DA SILVA e ROBERTO, organizando" saíam todos em maiúsculas.
      // AGORA: só a palavra misturada por dentro ("SeLLTiz", "STRAUss"); a linha toda, só quando não há nela palavra minúscula inteira
      if (lt.length >= 6 && mai / lt.length > 0.6 && mai < lt.length) {
        var mista = function (w) { if (/^[^A-Za-zÀ-ÿ]*[a-z]{1,3}\./.test(w.t)) return false; var z = w.t.replace(/[^A-Za-zÀ-ÿ]/g, ''), M2 = z.replace(/[^A-ZÀ-Þ]/g, '').length; return !w.nota && M2 < z.length && (/^[^A-Za-zÀ-ÿ]*(?:[a-zà-ÿ][A-ZÀ-Þ]+|[A-ZÀ-Þ]+[a-zà-ÿ][A-ZÀ-Þ]+)[^A-Za-zÀ-ÿ]*$/.test(w.t) || z.length > 3 && M2 >= z.length * 0.5 && !/[a-zà-ÿ]{4}/.test(z)) && !/^[A-ZÀ-Þ]{2,5}s$/.test(z) && !/^(?:Mc|Mac|D[aeo])[A-ZÀ-Þ]+$/.test(z); };
        var AgR = function (w) { return /^[^A-Za-zÀ-ÿ]*[A-ZÀ-Þ][a-zà-ÿ][A-ZÀ-Þ][^A-Za-zÀ-ÿ]*$/.test(w.t); }, alguma = l.p.some(mista), solta = 0, limpa = l.p.some(function (w) { if (w.nota) return false; if (/^[^A-Za-zÀ-ÿ]*[A-ZÀ-Þ][a-zà-ÿ]{2,}[^A-Za-zÀ-ÿ]*$/.test(w.t) && ++solta < 2) return false; return /^[^A-Za-zÀ-ÿ]*[A-ZÀ-Þ]?[a-zà-ÿ]{2,}[^A-Za-zÀ-ÿ]*$|^[a-z]\.$|\d/.test(w.t); }) || /[A-Za-zÀ-ÿ]{3,}, [A-ZÀ-Þ]\./.test(textoDa(l));
        l.p.forEach(function (w) { if (!w.nota && (mista(w) && !AgR(w) || alguma && !limpa)) w.t = w.t.toUpperCase(); }); }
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
      var li2 = dic ? lingua(l, V.an[li], V.de[li], dic.lg) : '', pt = dic && dic.lg === 'pt'; if (pt && li2 === 'en') l.p.forEach(function (w, i) { if (!w.nota && daLingua(l, i, li2) && /^[“"(‘']*[a-zà-ÿ]/.test(w.t) && !/^\W*(?:caf|clich|prot[ée]g|expos|r[ée]sum|na[ïi]v|vis-)/.test(w.t)) w.t = w.t.replace(/[áàâã]/g, 'a').replace(/[éèê]/g, 'e').replace(/í/g, 'i').replace(/[óôõ]/g, 'o').replace(/ú/g, 'u'); });
      if (pt && !li2) acertarMiudas(l, V.an[li], V.de[li], dic, ruim);
      if (dic) pontoFinal(l, V.an[li], V.de[li]);
      acertarReferencias(l); acertarAutores(l, V.an[li]);
      acertarGramatica(l, V.an[li], V.de[li], dic);
      for (var i = 0; i < l.p.length; i++) {
        var w = l.p[i]; if (w.nota) continue;
        w.t = w.t.replace(/^([("“']?)l(?=[bcdfgjkmnpqrstvxz][a-zà-ÿ]{2})/, '$1I').replace(/^\(Euvre/, 'Œuvre').replace(/^(\(?)esegs\b/, '$1e segs').replace(/^(TABELA|QUADRO|GRÁFICO|FIGURA|MAPA)([IVXLC]+|\d+)$/, '$1 $2').replace(/[—–-]{2,}/g, '—').replace(/^\.\.$/, '...').replace(/''/g, '"');
        // palavra partida no fim da linha: decide olhando a palavra inteira
        var prox = i === l.p.length - 1 && /[A-Za-zÀ-ÿ]-$/.test(w.t) && V.de[li] && V.de[li].p[0];
        // outras línguas: antes de corrigir por semelhança, o que o outro leitor leu
        if (dic && dic.outroLeitor && w.dv) { var ante = !i && V.an[li] && V.an[li].p[V.an[li].p.length - 1]; dic.outroLeitor(w, ante && !ante.nota && /[A-Za-zÀ-ÿ]-$/.test(ante.t) ? miolo(ante.t) : '', prox && !prox.nota ? miolo(prox.t) : '', (i ? !l.p[i - 1].nota && /[a-zà-ÿ],?$/.test(l.p[i - 1].t) : !!ante && !ante.nota && /[a-zà-ÿ],?$/.test(ante.t)), livro); }
        if (prox && !prox.nota && /^[a-zà-ÿ]/.test(prox.t)) {
          var a = PONTA.exec(w.t.slice(0, -1)), b = PONTA.exec(prox.t);
          if (LETRAS.test(a[2]) && LETRAS.test(b[2])) {
            var r = !dic ? { t: a[2] + b[2], ok: true } : dic.corrigir(a[2] + b[2], Math.min(w.c, prox.c), livro);
            if (r.t !== a[2] + b[2] && r.t.length === (a[2] + b[2]).length && !r.sep) { w.t = a[1] + r.t.slice(0, a[2].length) + '-'; prox.t = b[1] + r.t.slice(a[2].length) + b[3]; feitas++; }
            // ANTES: "inte- / mational" (rn lido como m, que muda o tamanho) ficava. AGORA: muda só a metade errada
            else if (r.t !== a[2] + b[2] && r.troca && !r.sep && r.t.length > (a[2] + b[2]).length) {
              if (r.t.slice(0, a[2].length) === a[2]) { prox.t = b[1] + r.t.slice(a[2].length) + b[3]; feitas++; } else if (r.t.slice(-b[2].length) === b[2]) { w.t = a[1] + r.t.slice(0, -b[2].length) + '-'; feitas++; } }
            w.ok = prox.ok = r.ok; prox.meia = true; continue;
          }
        }
        if (w.meia) continue;
        var solta = i && i === l.p.length - 1 && /[A-Za-zÀ-ÿ]{2}-$/.test(w.t) && !/[A-Za-zÀ-ÿ]-[A-Za-zÀ-ÿ]/.test(w.t);   // metade de palavra cuja continuação não apareceu: dela o dicionário não diz nada ("plaus-" virava "plans-", "polí-", "poli-")
        var partes = w.t.split(/([-—–\/](?=[A-Za-zÀ-ÿ]))/), mudou = false, ok = true;
        if (/^\S+[,;:.)][A-Za-zÀ-ÿ]{2,}$/.test(w.t) && !/^\([A-Za-zÀ-ÿ]{1,4}\)/.test(w.t) && !/[@\d]|www|http|\..*\./.test(w.t)) { // "correlativamente,de"
          w.t = w.t.replace(/([a-zà-ÿ)][,;:)])([A-Za-zÀ-ÿ]{2,})$/, '$1 $2').replace(/([a-zà-ÿ]{3,}\.)([A-ZÀ-Þ][a-zà-ÿ]+)$/, '$1 $2'); partes = w.t.split(/([\s\-—–\/])/); }
        for (var k = 0; k < partes.length; k += 2) {
          var m = PONTA.exec(partes[k]); if (!m || !m[2] || !LETRAS.test(m[2])) { if (m && m[2] && /[A-Za-zÀ-ÿ]/.test(m[2]) && /\d/.test(m[2])) ok = false; continue; }
          if (m[2] === 'eo' && !li2 && pt) { partes[k] = m[1] + 'e o' + m[3]; mudou = true; continue; }
          if (m[2].length < 3) continue;
          // sigla e nome próprio no meio da frase: não mexe
          var sigla = m[2].length > 1 && m[2] === m[2].toUpperCase(), nome = !sigla && /^[A-ZÀ-Þ]/.test(m[2]) && i > 0 && !/[.!?:]["”»]?$/.test(l.p[i - 1].t);
          if (/^-/.test(partes[k + 1] || '') && /^(?:l[oa]s?|n[oa]s?|se|lhes?|me|te|vos)\b/.test(partes[k + 2] || '') && /[áêéíô]$/.test(m[2])) continue;   // continuá-lo
          if (!dic) continue;
          if (li2 && w.c >= 85 && daLingua(l, i, li2, dic.lg)) continue;
          var gru = !li2 && !sigla && !nome && !w.nota && !(livro.get(m[2].toLowerCase()) >= 3) && dic.colada(m[2]); if (gru) { partes[k] = m[1] + gru.join(' ') + m[3]; mudou = true; continue; }
          var x = dic.corrigir(m[2], w.c, livro);
          if (solta && m[2].normalize('NFD').replace(/[\u0300-\u036f]/g, '') !== x.t) continue;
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
  L.forEach(function (l, i) { var a = cima[i]; if (!a || l.ca || a.ca || !regular(l, a)) return; var u = a.p[a.p.length - 1], p = l.p[0]; if (u.nota || p.nota || !/[a-zà-ÿ],?$|[a-zà-ÿ]-$/.test(u.t) || !/^[a-zà-ÿ]/.test(p.t) && !(l.n > 40 && a.n > 40 && Math.abs(l.b.x0 - a.b.x0) < hx && Math.abs(l.b.x1 - a.b.x1) < hx * 1.5)) return;   // duas linhas cheias, a de cima sem ponto: mesma frase, ainda que a de baixo comece por nome próprio
    var k = L.indexOf(a), aa = cima[k], recuo = a.b.x0 - l.b.x0; if (recuo < -hx || recuo > hx * 6 || recuo > hx && aa && Math.abs(aa.b.x0 - a.b.x0) < hx) return;   // só a 1ª linha do parágrafo pode estar recuada; citação recuada tem letra própria
    de[raiz_(i)] = raiz_(k); });
  var C = {}; L.forEach(function (l, i) { var r = raiz_(i); (C[r] = C[r] || []).push(l); });
  Object.keys(C).forEach(function (r) { var c = C[r], n = 0, peso = {}, m = 0, f = 0; if (c.length < 2 || !c.some(function (l) { return l.fs !== c[0].fs; })) return;
    c.forEach(function (l) { if (l.fs === corpo) n++; peso[l.fs] = (peso[l.fs] || 0) + l.n; }); Object.keys(peso).forEach(function (q) { if (peso[q] > m) { m = peso[q]; f = +q; } });
    if (n >= 2 || n >= c.length * 0.25) f = corpo;
    c.forEach(function (l) { if (l.fs === f) return; var era = l.fs, T = l.turma; l.fs = f; l.p.forEach(function (w) { if (w.n) w.n *= f / era; });   // o traço continua medido na letra que foi lida: senão a linha acertada parecia negrito
      if (f !== corpo || era >= corpo || era < corpo * 0.8 || !T || T.length < 3) return;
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
    // ANTES: a primeira nota de uma coluna deixava na letra de nota tudo o que ficava abaixo dela na folha, até o texto da outra coluna. AGORA: cada coluna tem a sua
    var col = colunaDe(pg); (col ? [0, 1, 2].slice(0, col.n) : [0]).forEach(function (cc) { var L = pg.l.filter(function (l) { return !col || col(l) === cc; }).sort(function (a, b) { return a.b.y1 - b.b.y1; }), ini = -1;
    L.forEach(function (l, i) { if (ini < 0 && l.p[0] && l.p[0].nota && l.p[0].comeco && l.b.y0 > altoDoPe(pg)) ini = i; });
    if (ini < 0) return; var N = L.slice(ini).filter(function (l) { return !(l.p.length === 1 && /^\d{1,4}$/.test(l.p[0].t)); }), v = [];
    N.forEach(function (l) { for (var z = 0; z < l.n; z += 8) v.push(l.fs); }); var f = med(v);
    // ANTES: nota na letra do texto (revista antiga) saía partida, uma linha em cada parágrafo. AGORA: entrelinha mais apertada que a do texto também diz que é nota
    var lado = 0; for (var q = 1; q < L.length; q++) if (L[q].b.x0 > L[q - 1].b.x1 || L[q].b.x1 < L[q - 1].b.x0) lado++;   // duas colunas: a entrelinha não se mede assim
    if (f >= corpo * 0.96 && lado < L.length * 0.2) { var pas = function (S) { var d = []; for (var i = 1; i < S.length; i++) { var g = (S[i].base[0] + S[i].base[1] - S[i - 1].base[0] - S[i - 1].base[1]) / 2; if (g > pg.hx * pg.esc) d.push(g); } return d.length ? med(d) : 0; }, cima = L.slice(0, ini).filter(function (l) { return l.n > 25; }), pc = pas(cima), pn = pas(N), vao = ini ? (L[ini].base[0] + L[ini].base[1] - L[ini - 1].base[0] - L[ini - 1].base[1]) / 2 : 0;
      if (cima.length >= 5 && pc && L[ini].b.y0 > pg.h * 0.45 && (N.length > 1 && pn < pc * 0.88 || N.length === 1 && vao > pc * 1.35 && L[ini].b.y0 > pg.h * 0.7)) f = Math.round(corpo * 0.85 * 2) / 2; }
    if (f && f < corpo) N.forEach(function (l) { l.fs = f; }); });
  });
  // ANTES: citação datilografada saía uma linha em cada bloco, porque a altura medida varia de linha para linha. AGORA: máquina de escrever tem um tamanho só; e linha entre duas
  // iguais, na mesma margem e entrelinha, tem a letra delas
  if (torto) pgs.forEach(function (pg) { pg.l.forEach(function (l) { if (l.fs > corpo * 0.75 && l.fs < corpo * 1.4) l.fs = corpo; }); });
  if (!torto) pgs.forEach(function (pg) { umaLetraPorFrase(pg, corpo); });
  pgs.forEach(function (pg) { var L = pg.l.filter(function (l) { return l.n > 25; }).sort(function (a, b) { return a.base[0] - b.base[0]; }), y = function (l) { return (l.base[0] + l.base[1]) / 2; }, hx = pg.hx * pg.esc;
    for (var i = 1; i < L.length - 1; i++) { var a = L[i - 1], l = L[i], z = L[i + 1], g = y(l) - y(a), h = y(z) - y(l); if (l.fs !== a.fs && a.fs === z.fs && l.fs / a.fs > 0.84 && l.fs / a.fs < 1.22 && !l.ca && Math.abs(l.b.x0 - z.b.x0) < hx && Math.abs(l.b.x1 - a.b.x1) < hx * 3 && g > hx && Math.abs(g - h) < g * 0.2) l.fs = a.fs;
      // linha riscada a lápis no meio do parágrafo mede bem mais alta ("it por- / trays the hegemony"): ANTES saía do parágrafo. AGORA: mesma largura das vizinhas e frase que continua = mesma letra
      else if (l.fs !== a.fs && a.fs === z.fs && l.fs / a.fs > 0.7 && l.fs / a.fs < 1.6 && !l.ca && !l.tit && l.n > 35 && a.n > 35 && Math.abs(l.b.x0 - z.b.x0) < hx * 1.2 && Math.abs(l.b.x1 - a.b.x1) < hx * 1.2 && Math.abs(l.b.x1 - z.b.x1) < hx * 3 && /^[a-zà-ÿ]/.test(l.p[0].t) && (/^[a-zà-ÿ]/.test(z.p[0].t) || /[A-Za-zÀ-ÿ]-$/.test(a.p[a.p.length - 1].t))) l.fs = a.fs; } });
  // ANTES: a última linha da página, medida menor por causa da sombra ("recombina- / tion by local communities"), não tem linha embaixo para comparar: virava nota de rodapé e o parágrafo saía partido. AGORA: mesma largura e entrelinha
  // da de cima e frase que continua = mesma letra
  pgs.forEach(function (pg) { var L = linhasEmOrdem(pg), hx = pg.hx * pg.esc, y = function (l) { return (l.base[0] + l.base[1]) / 2; };
    L.forEach(function (l) { var w = l.p[0]; if (l.n < 35 || l.ca || l.tit || w.nota || !/^[a-zà-ÿ]/.test(w.t)) return; var em = L.filter(function (o) { return o !== l && Math.min(o.b.x1, l.b.x1) - Math.max(o.b.x0, l.b.x0) > hx * 4; });
      if (em.some(function (o) { return y(o) > y(l); })) return; em.sort(function (p, q) { return y(q) - y(p); }); var a = em[0], c = em[1], u = a && a.p[a.p.length - 1]; if (!c || a.n < 35 || c.n < 35 || l.fs === a.fs || a.fs !== c.fs || l.fs / a.fs < 0.7 || l.fs / a.fs > 1.6 || u.nota || !/[a-zà-ÿ,;-]$/.test(u.t)) return;
      var g = y(l) - y(a), h = y(a) - y(c); if (g > hx && Math.abs(g - h) < h * 0.2 && Math.abs(l.b.x0 - a.b.x0) < hx * 2 && Math.abs(l.b.x1 - a.b.x1) < hx * 1.2) l.fs = a.fs; }); });
  // ANTES: a última linha do parágrafo, com uma palavra só ("turais."), media maior e abria outro parágrafo. AGORA: continua a frase de cima, na mesma entrelinha, tem a letra dela
  pgs.forEach(function (pg) { var L = linhasEmOrdem(pg), b = function (l) { return (l.base[0] + l.base[1]) / 2; }, d = []; for (var i = 1; i < L.length; i++) if (L[i].n > 25 && L[i - 1].n > 25) d.push(b(L[i]) - b(L[i - 1])); var pc = med(d); if (!pc) return;
    for (var k = 1; k < L.length; k++) { var l = L[k], a = null; if (l.n > 25) continue; L.forEach(function (o) { if (b(o) < b(l) - pc * 0.5 && o.b.x0 < l.b.x1 && o.b.x1 > l.b.x0 && (!a || b(o) > b(a))) a = o; }); if (!a) continue; var g = b(l) - b(a), u = a.p[a.p.length - 1], hx = pg.hx * pg.esc; if (l.n > 25 || l.fs === a.fs || a.n < 25 || g <= 0 || g > pc * 1.25 || l.fs / a.fs > 1.4 || l.fs / a.fs < 0.7 || !u || u.nota || !/[a-zà-ÿ,-]$/.test(u.t) || a.b.x1 - a.b.x0 < l.b.x1 - l.b.x0 + hx * 3 || l.b.x0 > a.b.x0 + hx || l.p[0].nota) continue; l.fs = a.fs; } });
  return { corpo: corpo };
}
// Itálico. ANTES: cada palavra precisava passar sozinha por um corte alto e metade dos trechos se perdia ("best-seller", "Street Corner Society",
// "People"), porque em letra pequena ou borrada o ganho da inclinação sai baixo. AGORA: cada palavra dá um voto pela inclinação medida e o trecho é
// decidido inteiro, em ordem de leitura: entrar e sair do itálico custa, a palavra que mede pouco no meio não quebra, a solta precisa de prova forte
function votoItalico(w, ruido) {
  var n = w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length, i = w.i, g = w.g || 1; if (!n || i == null) return 0; if (n === 1) return i >= 0.15 && i < 0.35 && g > 1.1 ? 1 : 0;
  if (i > 0.34) return n > 2 && g > 1.12 ? 1 : 0;   // inclinação que letra nenhuma tem: é a palavra que confundiu a medida
  // "A", "V", "W", "y" e a barra já são inclinados: palavra que só tem mais uma ou duas letras retas vale metade ("Ven", "War", "e/ou")
  var k = /\//.test(w.t) && n < 5 ? 0.3 : n === 2 || w.t.replace(/[^A-Za-zÀ-ÿ]|[AÀÁÂÃVWMYXKvwyxkz]/g, '').length < 3 && !(g >= 1.18 && n > 2) ? 0.42 : n < 5 ? ruido * 0.88 : ruido;
  if (i >= 0.15) return (g >= 1.12 ? 6.5 : g >= 1.06 ? 5.6 : g >= 1.03 ? 4.6 : 3) * k;
  if (i >= 0.11) return (g >= 1.05 ? 3 : 1.8) * k;
  if (i >= 0.07) return 0.3; if (i >= 0.03) return n >= 5 ? -1.6 : -0.7;
  return n === 2 ? -0.8 : i < 0 ? -2 : n >= 5 ? -4 : -2.6;
}
function italicos(pg) {
  var L = pg.l.filter(function (l) { return l.p.length; }), prox = L.map(function (l, i) { return linhaDeBaixo(L, i); }), tem = new Map(), cad = [];
  prox.forEach(function (q, i) { if (!q || tem.has(q)) prox[i] = null; else tem.set(q, i); });
  // folha em que muita palavra solta mede inclinada (xerox torta, letra falhada): o voto vale menos
  var tot = 0, solta = 0; L.forEach(function (l) { var ns = l.p.filter(function (w) { return !w.nota && w.t.length > 4 && w.i != null; }); ns.forEach(function (w, i) { tot++; if (Math.abs(w.i) >= 0.11 && w.g < 1.12 && (!ns[i - 1] || ns[i - 1].i < 0.03) && (!ns[i + 1] || ns[i + 1].i < 0.03)) solta++; }); });
  var ruido = tot > 40 && solta > Math.max(5, tot * 0.04) ? 0.75 : 1;
  L.forEach(function (l, i) { if (tem.has(l)) return; var c = [], k = i; while (k >= 0 && !L[k]._v) { L[k]._v = 1; c.push(L[k]); k = prox[k] ? L.indexOf(prox[k]) : -1; } cad.push(c); });
  L.forEach(function (l) { if (!l._v) cad.push([l]); delete l._v; });
  cad.forEach(function (c) {
    var S = []; c.forEach(function (l) { l.p.forEach(function (w, i) { if (!w.nota) S.push({ w: w, v: votoItalico(w, ruido), ini: !i }); }); });
    // dois caminhos (reto, itálico): fica o de maior soma; trocar de letra custa menos onde a pontuação ou a linha já separa
    var a = 0, b = -3, de = []; S.forEach(function (x, k) { var t = k ? S[k - 1].w.t : '.', sol = /[.,;:!?)\]”"»’]$/.test(t) || /^[(\[“"«‘]/.test(x.w.t), e = k ? 3 - (sol ? 1 : 0) - (x.ini ? 0.5 : 0) : 2, s = 2 - (sol ? 1 : 0) - (x.ini ? 0.5 : 0);
      var na = Math.max(a, b - s), nb = Math.max(b, a - e) + x.v; de.push([b - s > a, a - e >= b]); a = na; b = nb; });
    var it = b - 1 > a; for (var k = S.length - 1; k >= 0; k--) { S[k].w.it = it; it = it ? !de[k][1] : de[k][0]; }
    // o que sobra nas pontas sem medida própria (artigo, "e", número) não entra
    S.forEach(function (x, k) { if (x.w.it && !(S[k - 1] && S[k - 1].w.it) && x.v <= 0) x.w.it = false; }); for (k = S.length - 1; k >= 0; k--) if (S[k].w.it && !(S[k + 1] && S[k + 1].w.it) && S[k].v <= 0 && !/[A-Za-zÀ-ÿ]{3}/.test(S[k].w.t)) S[k].w.it = false;
  });
  // página batida toda em letra inclinada: o pedaço de linha que não se decidiu sozinho segue a página
  var li = 0, lt = 0, soma = function (l) { var v = 0; l.p.forEach(function (w) { if (!w.nota) v += votoItalico(w, ruido); }); return v; };
  L.forEach(function (l) { l.p.forEach(function (w) { if (!w.nota && w.i != null) { lt += w.t.length; if (w.it) li += w.t.length; } }); });
  if (lt > 200 && li > lt * 0.7) L.forEach(function (l) { if (!l.p.some(function (w) { return w.it; }) && soma(l) > -3) l.p.forEach(function (w) { if (!w.nota) w.it = true; }); });
}
function estilos(pg, M) {
  italicos(pg);
  pg.l.forEach(function (l) {
    var ns = l.p.filter(function (w) { return !w.nota; });
    ns.forEach(function (w) { w.ng = w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length >= 3 && w.n * l.hx / l.fs > pg.traco; });
    // negrito só quando é a linha toda (título): no meio da frase, palavra mais escura quase sempre é toner
    var nl = ns.filter(function (w) { return w.t.length > 3; }), nb = nl.filter(function (w) { return w.ng; }).length, tudo = nl.length && nb >= nl.length * 0.6;
    if (tudo && !l.ca && nb < nl.length * 0.9 && nl.length > 3 && /[a-zà-ÿ]{3}/.test(nl[0].t + nl[nl.length - 1].t) && (!nl[0].ng && !nl[1].ng || !nl[nl.length - 1].ng && !nl[nl.length - 2].ng)) tudo = false;   // linha do meio do parágrafo com um borrão de tinta: metade escura, metade clara não é título
    ns.forEach(function (w) { w.ng = !!tudo; });
    if (ns.length > 1 && /^[•●▪]$/.test(ns[0].t)) ns[0].it = !!ns[1].it;   // a bolinha da lista vai com o item: separada do itálico, a 2ª linha do item virava outro parágrafo
  });
  function letras(w) { return w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length; }
  var L = pg.l.filter(function (l) { return l.p.length; });
  // ANTES: palavra partida no fim da linha saía metade em itálico e metade reta, e não voltava a juntar ("com- _binazione_"). AGORA: as duas metades têm o estilo da maior
  L.forEach(function (l, i) { var w = l.p[l.p.length - 1], z, q; if (w.nota || !/[A-Za-zÀ-ÿ]-$/.test(w.t) || !(z = linhaDeBaixo(L, i))) return;
    L.forEach(function (o) { if (Math.abs(o.b.y0 - z.b.y0) < l.hx && o.b.x0 < z.b.x0 && o.b.x1 > l.b.x0) z = o; });   // a linha de baixo veio em dois pedaços: a outra metade da palavra está no da esquerda
    q = z.p[0]; if (!q.nota && z.p.length === 1 && /^[a-zà-ÿ]/.test(q.t) && letras(q) < letras(w)) q.ng = !!w.ng;   // o resto sozinho na linha ("realida- / des.") não vira negrito por três letras escuras
    if (q.nota || !/^[a-zà-ÿ]/.test(q.t) || !q.it === !w.it) return; if (letras(q) > letras(w)) w.it = !!q.it; else q.it = !!w.it; });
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
    if (!f) filas.push(f = { y: y, p: [], q: [], ls: [] }); f.p = f.p.concat(l.p.filter(function (w) { return !w.nota; })); f.q = f.q.concat(l.p); f.ls.push(l);
  });
  filas.sort(function (a, b) { return a.y - b.y; });
  filas.forEach(function (f) {
    // ANTES: o vão era medido pulando o sinal lido como nota ("n º 2004.42.00.001122-1" ficava com um buraco no meio), e o acórdão cheio de números de processo virava imagem. AGORA: o sinal conta no vão
    [f.p, f.q].forEach(function (v) { v.sort(function (a, b) { return a.b.x0 - b.b.x0; }); }); var segs = [];
    f.p.forEach(function (w, i) { var a = f.q[f.q.indexOf(w) - 1]; if (i && a && w.b.x0 - a.b.x1 < hx * 2.4) segs[segs.length - 1] += ' ' + w.t; else segs.push(w.t); });
    f.n = segs.length; f.num = segs.filter(function (s) { return /^[\d.,()%*+\-—–\s]*\d[\d.,()%*+\-—–\s]*$|^[—–-]$/.test(s); }).length;
    // máquina de escrever justificada: palavras afastadas, mas todas pela mesma distância. Na tabela, o vão entre colunas é maior que o de dentro da coluna
    var vaos = []; f.q.forEach(function (w, i) { var v = i ? w.b.x0 - f.q[i - 1].b.x1 : 0; if (v > hx * 0.3) vaos.push(v / hx); }); var mn = Math.min.apply(null, vaos), mx = Math.max.apply(null, vaos);
    var esticada = vaos.length > 2 && mn > 1.2 && mx < mn * 1.5 + 0.3 && f.p.filter(function (w) { return /[A-Za-zÀ-ÿ]{2}/.test(w.t); }).length >= 3;
    f.tab = !esticada && (f.num >= 2 || f.num >= 1 && f.n >= 3); f.x0 = f.p.length ? f.p[0].b.x0 : 0; f.x1 = f.p.length ? f.p[f.p.length - 1].b.x1 : 0;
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
    // 3b. mapa ou desenho com a legenda embaixo ("FIGURE TWO. …"). ANTES: os nomes escritos dentro dele cortavam a imagem em pedaços, ou ela sumia e cada nome virava título.
    // AGORA: entre a legenda e o último texto acima dela, se só há nomes soltos e há traço em quase toda a altura, sai uma imagem só
    pg.l.slice().forEach(function (c) { if (!/^[^A-Za-z]{0,2}(?:figura|mapa|gr[áa]fico|figure|fig\.|map|chart)\s+(?:\d|[IVX]+\b|one\b|two\b|three\b|four\b|five\b|six\b|seven\b|eight\b|nine\b|ten\b)/i.test(dizer(c)) || pg.l.indexOf(c) < 0) return;
      var cx = function (l) { return Math.min(l.b.x1, c.b.x1) - Math.max(l.b.x0, c.b.x0) > hx; }, alto = c.b.y0, A = pg.l.filter(function (l) { return l !== c && l.b.y1 < c.b.y0 + hx * 0.3; }).sort(function (a, b) { return b.b.y0 - a.b.y0; }), G = [], teto = 0;
      for (var i = 0; i < A.length; i++) { var l = A[i], t0 = dizer(l); if (i < 2 && /^[^A-Za-z]{0,2}(?:fonte|source|fuente)s?\s*:/i.test(t0)) { alto = l.b.y0; continue; } if (pals(l) >= 4 || t0.length > 34) { teto = l.b.y1;
        while (G.length && G[G.length - 1].b.y0 - teto < hx * 1.2 && Math.abs(G[G.length - 1].b.x0 - l.b.x0) < hx * 3) teto = G.pop().b.y1;   // última linha do parágrafo de cima
        break; } G.push(l); }
      while (G.length && G[G.length - 1].b.y0 < pg.h * 0.13 && (!G[G.length - 2] || G[G.length - 2].b.y0 - G[G.length - 1].b.y1 > hx * 2.5 || G[G.length - 2].b.y0 < pg.h * 0.13)) teto = G.pop().b.y1;   // cabeçalho da página
      if (!G.length || alto - teto < pg.h * 0.2 || G.length > (alto - teto) / hx * 0.8 || G.some(function (l) { return !l.p.some(function (w) { return /[A-Za-zÀ-ÿ0-9]/.test(w.t); }); }) && G.length < 2) return;
      var y0 = Math.ceil((teto + hx * 0.3) * k / s), y1 = Math.floor((alto - hx * 0.4) * k / s), li = 0, X0 = 1e9, X1 = -1, Y0 = 1e9, col = {};
      for (var y = y0; y < y1; y++) { var tem = 0; for (var x = cx0; x <= cx1; x++) if (!fora[y * m.w + x] && t(x, y) >= 1) { tem++; col[x] = (col[x] || 0) + 1; } if (tem) { li++; if (y < Y0) Y0 = y; } }
      if (li < (y1 - y0) * 0.75) return; // a faixa com mais tinta (sombra da lombada, separada por um vão, fica de fora)
      var fx = null, melhor = null; for (x = cx0; x <= cx1; x++) { if ((col[x] || 0) < 2) continue; if (!fx || x - fx.b > 5) fx = { a: x, b: x, n: 0 }; fx.b = x; fx.n += col[x]; if (!melhor || fx.n > melhor.n) melhor = fx; } if (!melhor) return; X0 = melhor.a; X1 = melhor.b; if (X1 - X0 < (cx1 - cx0) * 0.35) return;
      G.forEach(function (l) { X0 = Math.min(X0, Math.floor((pg.x0 + l.b.x0 * k) / s)); X1 = Math.max(X1, Math.ceil((pg.x0 + l.b.x1 * k) / s)); });
      var r = { x0: Math.max(pg.x0, X0 * s - 4), x1: Math.min(pg.x1, (X1 + 1) * s + 4), y0: Y0 * s - 2, y1: y1 * s, tipo: 'figura' };
      if (regs.some(function (g) { return g.tipo === 'tabela' && Math.min(g.y1, r.y1) - Math.max(g.y0, r.y0) > (r.y1 - r.y0) * 0.85 && Math.min(g.x1, r.x1) - Math.max(g.x0, r.x0) > (r.x1 - r.x0) * 0.85; })) return;   // já é tabela com moldura
      regs = regs.filter(function (g) { return !(g.x0 < r.x1 && g.x1 > r.x0 && g.y0 < r.y1 && g.y1 > r.y0); }); regs.push(r); pg.l = pg.l.filter(function (l) { return G.indexOf(l) < 0; }); for (var yo = Y0; yo <= y1; yo++) oc[yo] = 1; });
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

// ANTES: o mesmo título saía certo numa folha e torto em outra ("SUPREMO TRIRUNAL FEDERAL", "TRIBUNAL PHENO", "Sufremo Tribunal Pederal"). AGORA: em linha de título, a palavra que não existe
// e ficou com leitura fraca é trocada pela que o próprio livro traz, bem lida, ao lado da mesma vizinha. A leitura antiga continua na conferência
function melhorLeitura(pgs, dic, livro, corpo) {
  var alvo = {}, n = function (w) { return w && !w.nota ? w.t.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase() : ''; }, forte = function (w) { return w.sim && w.c >= 90 && !w.dv; }, tem = false;
  pgs.forEach(function (pg) { pg.l.forEach(function (l) {
    var tx = l.p.map(function (w) { return w.t; }).join(''), L = tx.replace(/[^A-Za-zÀ-ÿ]/g, ''), cx = L.replace(/[^A-ZÀ-Þ]/g, '').length; if (l.p.length > 12 || L.length < 5 || !(l.tit || cx > L.length * 0.8 || (l.fs || 0) > corpo * 1.3 && l.p.length < 9)) return;
    l.p.forEach(function (w, i) { var k = n(w); if (w.nota || k.length < 5 || /\d|[A-Za-zÀ-ÿ]-/.test(w.t) || !i && /^[a-zà-ÿ]/.test(w.t) || dic && dic.conhece(miolo(w.t).toLowerCase()) || !dic && (w.sim || w.c >= 80) || livro.get(miolo(w.t)) > 1) return;
      var a = l.p[i - 1], z = l.p[i + 1]; [a && forte(a) && n(a).length > 3 ? n(a) + '|' : '', z && forte(z) && n(z).length > 3 ? '|' + n(z) : ''].forEach(function (c) { if (c) { (alvo[c] = alvo[c] || []).push({ w: w, k: k, v: {} }); tem = true; } }); }); }); });
  if (!tem) return 0;
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p.forEach(function (w, i) { var b = n(w); if (b.length < 5 || /-$/.test(w.t) || !(dic ? w.c >= 75 && !w.dv && dic.conhece(miolo(w.t).toLowerCase()) : forte(w))) return; var a = l.p[i - 1], z = l.p[i + 1];
    [a && alvo[n(a) + '|'], z && alvo['|' + n(z)]].forEach(function (A) { if (A) A.forEach(function (o) { var lim = Math.floor(Math.min(o.k.length, b.length) * 0.2); if (o.k !== b && distancia(o.k, b, lim) <= lim) { var m = miolo(w.t).toLowerCase(); o.v[m] = (o.v[m] || 0) + 1; } }); }); }); }); });
  var feitas = 0; Object.keys(alvo).forEach(function (c) { alvo[c].forEach(function (o) { var q = Object.keys(o.v), w = o.w; if (q.length !== 1 || w.igualada) return; var m = PONTA.exec(w.t), mi = m[2], t = mi === mi.toUpperCase() ? q[0].toUpperCase() : /^[A-ZÀ-Þ]/.test(mi) ? q[0][0].toUpperCase() + q[0].slice(1) : q[0];
    w.igualada = w.t; w.dv = w.t; w.t = m[1] + t + m[3]; w.sim = 0; w.ok = true; feitas++; }); });
  return feitas;
}
// Quanto da linha foi bem lido, de 0 a 100, com todas as provas juntas: os dois leitores leram igual, a certeza, a palavra existe no dicionário ou aparece bem lida em outro lugar do livro.
// A certeza sozinha não serve: título bom em letra grande vem com 75, e a textura de uma foto vira "TEMA E". Sem dicionário (alemão, italiano, latim) valem só a concordância e a certeza.
// index.html usa para não deixar que linha ilegível vire título nem entre no sumário
function nitidez(l, dic, livro) {
  var tot = 0, bom = 0, ws = l.p.filter(function (w) { return !w.nota && w.t; }), soLetras = function (t) { return t.normalize('NFD').replace(/[^A-Za-zÀ-ÿ\d]/g, '').toLowerCase(); };
  var existe = function (t, pal) { return dic && dic.conhece(t) || (livro.get(pal) || 0) > 1; };
  var quase = function (p) { var z = p.slice(0, -1); return dic.vizinho(p) || dic.conhece(p.slice(1)) || ['', 'a', 'o', 'e', 's', 'r', 'm'].some(function (c) { return dic.conhece(z + c); }); };
  ws.forEach(function (w) {
    var t = w.t.replace(/ /g, ''), m = miolo(t), n = t.replace(/[^A-Za-zÀ-ÿ\d]/g, '').length, q; if (!n) return;
    if (w.certo || w.sim && w.c >= 85 && n > 3) { tot += n; bom += n; return; }
    // número romano sozinho na linha ("III", que o outro leitor viu "IM") é número de seção: em três letras não há outra prova
    if (ws.length === 1 && w.c >= 60 && /^(?=[IVXLC])(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})[.)]?$/.test(t)) { tot += n; bom += n; return; }
    var dif = w.dv ? distancia(soLetras(w.t), soLetras(w.dv), 99) / Math.max(soLetras(w.t).length, soLetras(w.dv).length, 1) : 0;
    if (/\d/.test(t) || n < 3 && !/^[AEO]$/i.test(m)) q = w.sim || w.c >= 85 && !w.dv ? 1 : w.c >= 60 && dif <= 0.5 ? 0.6 : 0;
    else if (existe(m.toLowerCase(), m)) q = w.sim || w.c >= 85 && !w.dv ? 1 : w.c < 50 ? (n > 5 ? 0.6 : 0.2) : !w.dv || dif <= 0.5 ? 0.9 : n > 5 ? 0.7 : 0.3;
    else q = w.sim ? 0.9 : w.c >= 85 && !w.dv ? (dic ? 0.6 : 0.9) : w.c < 50 ? 0 : w.dv && dif <= 0.35 ? 0.7 : w.dv ? 0.2 : 0.5;
    if (q < 0.5 && dic && n > 5 && /^[A-Za-zÀ-ÿ]+$/.test(m) && quase(m.toLowerCase())) q = 0.5;   // uma letra errada ("INDIGENR", "vinvenção"): ainda se entende
    tot += n; bom += n * q;
  });
  if (!tot) return 100;
  // letras espaçadas ("V OT O", "REL A T O RIO", "A co Ó R DÃO"): junta tudo e vê se é uma palavra
  var j = ws.map(function (w) { return w.t; }).join('').replace(/[^A-Za-zÀ-ÿ]/g, ''); if (bom < tot && ws.filter(function (w) { return /[A-Za-zÀ-ÿ]/.test(w.t); }).length + / /.test(ws[0].t) > 1 && j.length > 3 && j.length < 20 && existe(j.toLowerCase(), j)) return 100;
  return Math.round(bom / tot * 100);
}
// ── Itens com posição, como os de um PDF digital ────────────────────────────
function itensDaPagina(pg, folha, M) {
  var k = pg.pt / pg.esc, desl = margem(pg), out = [], alt = folha.hPt;
  linhasEmOrdem(pg).forEach(function (l, il) {
    var y = alt - (l.base[0] + l.base[1]) / 2 * k, run = null, d = desl((l.b.y0 + l.b.y1) / 2), h = l.hx;
    var X = function (x) { return Math.max(0.5, pg.x0 * pg.pt + (x - d) * k); };
    function fecha() { if (run) { run.linha = il; run.tit = l.tit; run.leg = l.leg; run.np = l.np; run.qt = l.qt; run.ab = l.ab; run.ql = l.ql; run.rc = l.rc; run.em = run._w[run._w.length - 1].em; out.push(run); run = null; } }   // linha: groupIntoLines não junta pedaços de colunas vizinhas
    l.p.forEach(function (w, i) {
      var x0 = X(w.b.x0), x1 = X(w.b.x1);
      if (w.nota) {
        fecha(); var fs = l.fs * 0.62;
        out.push({ str: w.t, transform: [fs, 0, 0, fs, x0, y + l.fs * 0.36], width: Math.max(1, x1 - x0), height: fs, fontName: 'ocr', hasEOL: false, linha: il, np: l.np, qt: l.qt, ab: l.ab, nt: 1 }); return;
      }
      var ant = l.p[i - 1], vao = ant ? w.b.x0 - ant.b.x1 : 0, nome = w.ng ? 'ocr-Bold' : 'ocr';
      if (run && run.fontName === nome && run._it === w.it && (vao < h * 3 || l.corrida) && !(ant && ant.nota)) { run.str += (w.cola ? '' : ' ') + w.t; run.width = x1 - run.transform[4]; run._w.push(w); return; }
      if (run && !w.cola && (vao < h * 3 || l.corrida)) run.str += ' ';   // muda o estilo, o espaço fica: pela distância, "sustentado, _em_" saía "sustentado,em"
      fecha();
      // ANTES: quando a caixa do número encostava na palavra, a nota saía "1Para o período", sem endereço, e a chamada não ligava. AGORA: depois do número da nota há sempre um espaço
      run = { str: (i === 1 && ant.nota && l.np === 1 ? ' ' : '') + w.t, transform: [l.fs, 0, w.it ? l.fs * 0.21 : 0, l.fs, x0, y], width: x1 - x0, height: l.fs, fontName: nome, hasEOL: false, _it: w.it, _w: [w] };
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
// ANTES: na folha com foto, o rodapé corrente ("186 A VIDA DA FLORESTA"), inteiro ou meio coberto ("MELO NO FIM DO MUNDO"), não era reconhecido e virava título. AGORA: linha curta, em letra
// miúda, na altura em que o rodapé do livro se repete, com nada embaixo, leva a marca e não vira título; o texto fica
// (1: só não é título; 2: nem abre capítulo). Letra menor que metade da do texto (dentro de foto ou mapa: "1. Apa") também não é título
function rodapeCorrente(pgs, M) {
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { if (l.fs < M.corpo * 0.45 && l.n <= 45) l.rc = 2; }); });
  // ANTES: o cabeçalho corrente que escapava em algumas folhas (tabela logo embaixo) virava título ou capítulo ("114 S EXECUTIVO E LEGISLATIVO…"). AGORA: mesmo texto e mesma altura
  // do cabeçalho já tirado de outras folhas (3 ou mais), em letra que não é maior que a do texto: leva a marca
  var K = {}; (M.cabs || []).forEach(function (c) { (K[c.k] = K[c.k] || []).push(c.y); });
  var cabs = Object.keys(K).filter(function (k) { return k.length >= 9 && K[k].length >= 3; }); if (cabs.length) pgs.forEach(function (pg) { var y = function (l) { return (l.base[0] + l.base[1]) / 2 / pg.h; };
    var achou = pg.l.filter(function (l) { if (!l.p.length || !l.base || l.fs > M.corpo * 1.05 || y(l) > 0.2) return false; var t = textoDa(l).toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '');
      return t.length >= 9 && cabs.some(function (k) { var lim = Math.max(1, Math.floor(k.length * 0.12)); return Math.abs(t.length - k.length) <= lim && K[k].some(function (v) { return Math.abs(v - y(l)) < 0.015; }) && distancia(t, k, lim) <= lim; }); });
    achou.forEach(function (a) { pg.l.forEach(function (l) { if (l === a || l.base && l.p.length === 1 && /^\d{1,4}$/.test(l.p[0].t) && Math.abs(y(l) - y(a)) < 0.008) l.rc = 2; }); }); });
  var P = M.pes || []; if (P.length < 4) return; var yn = med(P); if (P.filter(function (y) { return Math.abs(y - yn) < 0.01; }).length < P.length * 0.6) return;
  pgs.forEach(function (pg) { var y = function (l) { return (l.base[0] + l.base[1]) / 2 / pg.h; }; pg.l.forEach(function (l) {
    if (l.p.length && l.base && l.n <= 45 && (l.fs < M.corpo * 1.1 || /^\d{1,3}$/.test(l.p[0].t) && l.p.length === 1) && !l.np && !l.p[0].nota && Math.abs(y(l) - yn) < 0.012 && !pg.l.some(function (q) { return q.base && q.n > 20 && y(q) > yn + 0.015; })) l.rc = l.fs < M.corpo * 0.9 || l.n < 4 ? 2 : 1; }); });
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
// ANTES: a última linha da página sumia quando lembrava a de outra página: "homens nem leis naturais, os sistemas…" (Latour, 54), "*N. de T. Term paper, no original." (Yin, 167), e o título
// "N. 50 — EM 30 DE JULHO DE 1914" por causa do "N. 48 — EM 8 DE JULHO DE 1914". AGORA: números do meio diferentes, marca de nota, fonte ou legenda, e linha dentro da área do texto dizem que é conteúdo
function numerosDoMeio(t) { var v = t.split(/\s+/).filter(function (w) { return /[A-Za-zÀ-ÿ\d]/.test(w); }); if (/^\W*\d{1,4}\W*$/.test(v[0] || '')) v.shift(); if (/^\W*\d{1,4}\W*$/.test(v[v.length - 1] || '')) v.pop(); return v.join(' ').match(/\d+/g) || []; }
function outrosNumeros(A, B) { var m = A.length < B.length ? A : B, o = m === A ? B : A; return m.length > 0 && m.filter(function (n) { return o.indexOf(n) >= 0; }).length < m.length * 0.5; }
function notaDaLinha(l) { return l.p.reduce(function (s, w) { return s + (w.c || 0); }, 0) / Math.max(1, l.p.length); }
var PE_DE_VERDADE = /^\W*(?:n\.? ?(?:de|do|da|dos) ?[tearo]\b|\(?(?:fonte|source|fuente|notas?|notes?)\b\W|(?:figura|figure|fig|tabela|table|quadro|gr[áa]fico|mapa|box)\.? ?\d)/i;
function tirarBordas(pgs, M, dic) {
  var vistos = {}, lista = [], tp = [], bs = [];
  // folha com margem enorme (livro pequeno no meio da página): "em cima" é onde o texto costuma começar
  pgs.forEach(function (pg) { var L = linhasEmOrdem(pg); if (L.length < 4) return; tp.push(Math.min.apply(null, L.map(function (l) { return l.base[0]; })) / pg.h); bs.push(Math.max.apply(null, L.map(function (l) { return l.base[0]; })) / pg.h); });
  var lt = Math.max(0.2, med(tp) + 0.03), lb = Math.min(0.85, med(bs) - 0.03);
  pgs.forEach(function (pg) {
    var L = linhasEmOrdem(pg).slice().sort(function (a, b) { return a.b.y1 - b.b.y1; }); if (L.length < (pg.comFigura ? 2 : 4)) return;   // página só de mapa e legenda também tem cabeçalho
    var meio = L.filter(function (l) { return l.n > 25; }), d = []; for (var i = 1; i < meio.length; i++) d.push((meio[i].base[0] + meio[i].base[1] - meio[i - 1].base[0] - meio[i - 1].base[1]) / 2);
    var passo = med(d) || pg.hx * pg.esc * 3, b = function (l) { return (l.base[0] + l.base[1]) / 2; };
    [0, 1].forEach(function (pe) {
      var l = pe ? L[L.length - 1] : L[0], ls = L.filter(function (q) { return Math.abs(b(q) - b(l)) < passo * 0.45; }).sort(function (a, c) { return a.b.x0 - c.b.x0; }), resto = L.filter(function (q) { return ls.indexOf(q) < 0; });
      // ANTES: "1034 | THE AMERICAN REVIEW | VOL. 64", lido em três pedaços na mesma altura, não era visto como cabeçalho. AGORA: vale a fileira inteira
      // ANTES: "147 DCN, 17-3-1989. (Sessão Conjunta, p. 766.)" no pé de várias folhas parecia rodapé fixo, e a nota sumia do livro. AGORA: a que segue a conta das notas de cima, ou que o texto da folha chama, fica
      // (o número da página com o nome do autor, "348 Florestan Fernandes", é igual em todas as folhas, e sai; "Ibid." também se repete, mas é nota)
      var soTexto = function (q) { return q.p.slice(q.p[0].nota || /^\d{1,4}$/.test(q.p[0].t) ? 1 : 0).map(function (w) { return w.t; }).join('').toLowerCase().replace(/[^a-zà-ÿ\d]/g, ''); };
      if (pe && ls.some(function (q) { var w = q.p[0]; if (!w.nota || !w.comeco || !w.val || q.p.length < 2) return false; var r = soTexto(q); if (!/^(?:ibid|idem|id\b|opcit)/.test(r) && pgs.some(function (o) { return o !== pg && o.l.some(function (b) { return b.p.length && b.b.y0 > o.h * 0.75 && soTexto(b) === r; }); })) return false; return pg.l.some(function (o) { return o.p.some(function (v, i) { return v !== w && v.nota && v.val && (v.comeco && !i ? v.val === w.val - 1 && o.b.y0 > altoDoPe(pg) : v.val === w.val); }); }); })) return;
      if (!resto.length) return; var viz = pe ? resto[resto.length - 1] : resto[0], t = ls.map(function (q) { return q.p.map(function (w) { return w.nota ? '' : w.t; }).join(' '); }).join(' '); if (ls.length > 1) l = ls.slice().sort(function (a, c) { return c.n - a.n; })[0];
      if (pe ? b(l) < pg.h * lb : b(l) > pg.h * lt) return;
      var k = pe + t.toUpperCase().normalize('NFD').replace(/[^A-Z]/g, ''), o = { pg: pg, l: l, ls: ls, k: k, t: t, viz: viz, longe: Math.abs(b(viz) - b(l)) > passo * 1.35, pe: pe, y: b(l) / pg.h, x0: l.b.x0 / pg.w, x1: l.b.x1 / pg.w, c: med(ls.map(notaDaLinha)), nm: numerosDoMeio(t) };
      if (k.length >= 7) (vistos[k] = vistos[k] || []).push(o); lista.push(o);
    });
    // borda (4% de cima e de baixo): fica a linha comprida e legível, ou a que continua o texto na distância normal
    var fora = []; [L, L.slice().reverse()].forEach(function (S, baixo) {
      var perto = null; S.slice().reverse().forEach(function (l) {
        var y = b(l) / pg.h; if (baixo ? y <= 0.96 : y >= 0.04) { perto = l; return; }
        var mesma = perto && Math.abs(b(perto) - b(l)) < passo * 0.5;
        var texto = l.n >= 30 && l.p.length >= 4 && !lixo(l, dic) || baixo && l.p.length >= 4 && notaDaLinha(l) > 75 && PE_DE_VERDADE.test(l.p.map(function (w) { return w.t; }).join(' '));   // nota de rodapé longe do corpo; "*N. de T. Term paper…" (palavras de outra língua) parecia lixo
        if (!texto && (!perto || Math.abs(b(perto) - b(l)) > passo * 1.9 || !mesma && (lixo(l, dic) || l.n < 3))) fora.push(l); else perto = l; }); });
    if (fora.length) pg.l = pg.l.filter(function (l) { return fora.indexOf(l) < 0; });
  });
  // a área do texto no livro: onde costumam ficar a primeira e a última linha comprida da página
  var ini = [], fim = []; pgs.forEach(function (pg) { var b = function (l) { return (l.base[0] + l.base[1]) / 2 / pg.h; }, L = linhasEmOrdem(pg).filter(function (l) { return l.n > 25 && Math.abs(l.fs / M.corpo - 1) < 0.12 && !lista.some(function (o) { return o.ls.indexOf(l) >= 0 && (vistos[o.k] || []).length > 2; }); }); if (L.length < 6) return; ini.push(Math.min.apply(null, L.map(b))); fim.push(Math.max.apply(null, L.map(b))); });
  var ord = function (v) { return v.sort(function (a, b) { return a - b; }); }; ini = ini.length > 3 ? ord(ini)[ini.length >> 2] : 2; fim = fim.length > 3 ? ord(fim)[Math.floor(fim.length * 0.75)] : -1;
  // ANTES: cabeçalho só contava como repetido se lido igualzinho; "Peoples’ History" / "Peoples History" ficavam no texto.
  // AGORA: valem as páginas vizinhas com texto quase igual, ou parecido e no mesmo lugar da folha
  var grandes = {}; pgs.forEach(function (pg) { pg.l.forEach(function (l) { if (l.fs < M.corpo * 1.25 || l.p.length > 14) return; var t = l.p.map(function (w) { return w.nota ? '' : w.t; }).join(' ').toUpperCase().normalize('NFD').replace(/[^A-Z]/g, ''); if (t.length > 3) grandes[t] = 1; }); });
  lista.forEach(function (o, i) {
    var n = (vistos[o.k] || []).filter(function (q) { return !outrosNumeros(q.nm, o.nm); }).length; if (n < 4 && o.k.length >= 9 && !/^\W*(?:cap[íi]t|parte|livro|anexo|ap[êe]nd|quadro|tabela|gr[áa]f|fig|mapa)/i.test(o.t)) {   // "TABELA XXIV" não é repetição de "TABELA XXIII"
      var v = 1; for (var j = Math.max(0, i - 24); j < Math.min(lista.length, i + 25); j++) { var q = lista[j]; if (q === o || q.pe !== o.pe || q.k.length < 9) continue;
      var tam = Math.max(q.k.length, o.k.length), lugar = Math.abs(q.y - o.y) < 0.008 && (Math.abs(q.x0 - o.x0) < 0.015 || Math.abs(q.x1 - o.x1) < 0.015), lim = Math.floor(tam * (!lugar ? 0.12 : q.c > 88 && o.c > 88 ? 0.2 : 0.35)); if ((q.k === o.k || distancia(q.k, o.k, lim) <= lim) && !outrosNumeros(q.nm, o.nm)) v++; } n = Math.max(n, v); }
    // ANTES: "ADI Nº 1512-5/RR 4797" e "MS n. 20.615-0 233 05", quase só algarismos, ficavam no meio do texto. AGORA: fileira afastada do texto, no mesmo lugar
    // da folha em boa parte das páginas, é cabeçalho mesmo quando a leitura sai diferente em cada uma
    var alg = function (q) { var t = q.t.replace(/[^A-Za-zÀ-ÿ\d]/g, ''); return t.length > 2 && t.replace(/\D/g, '').length >= t.length * 0.5; };
    if (!o.pe && o.longe && n < 5 && o.t.length < 60) { var ig = lista.filter(function (q) { return !q.pe && q.longe && Math.abs(q.y - o.y) < 0.013 && (alg(o) ? alg(q) : !alg(q) && q.t.length < 60 && (Math.abs(q.x0 - o.x0) < 0.015 || Math.abs(q.x1 - o.x1) < 0.015)); }).length;
      if (ig >= 5 && ig >= pgs.length * 0.4) { n = 5; o.fixo = true; } }
    // ANTES: carimbo da biblioteca por cima do rodapé ("Jamais Fomos Mibtiveca Serorial! de Cipcias") virava parágrafo e partia a frase da virada. AGORA: na altura do rodapé
    // e com o mesmo começo dele, é rodapé; o risco solto entre ele e o texto sai junto
    if (n < 4 && o.pe && o.k.length > 9) { var ro = lista.filter(function (q) { return q !== o && q.pe && (vistos[q.k] || []).length >= 4 && q.k.length >= 9 && Math.abs(q.y - o.y) < 0.02 && o.k.slice(0, Math.max(9, Math.ceil(q.k.length * 0.6))) === q.k.slice(0, Math.max(9, Math.ceil(q.k.length * 0.6))); })[0];
      if (ro) { n = 5; o.fixo = o.longe = true; if (o.viz.n < 12 && !/[a-zà-ÿ]{4}/i.test(o.viz.p.map(function (w) { return w.t; }).join(' '))) o.ls = o.ls.concat([o.viz]); } }
    // ANTES: o nome curto do capítulo no rodapé ("ACASO", "RUÍNA") não contava como repetido, por ter menos de 8 letras, e virava título no sumário em toda página.
    // AGORA: vale quando sai igualzinho, na mesma altura da folha, em 3 páginas ou mais (2, se o número da página está ao lado), longe do texto; ou quando é o título impresso em letra grande noutra folha
    if (n < 4 && o.longe && o.k.length >= 5 && o.k.length < 9 && !/[.,;:]/.test(o.t) && !/^\W*(?:cap|parte?\b|livro|book|anexo|quadro|tabela|table|fig|mapa|se[cç]|t[ií]tulo|total|notas?\b|notes?\b|fontes?\b)/i.test(o.t) && lista.filter(function (q) { return q.k === o.k && q.longe && Math.abs(q.y - o.y) < 0.008; }).length >= (/^\d{1,4}\s|\s\d{1,4}$/.test(o.t) ? 2 : 3)) { n = 5; o.fixo = true; }
    if (n < 4 && o.pe && o.longe && o.k.length >= 5 && grandes[o.k.slice(o.k.indexOf('1') + 1)] && o.l.fs < M.corpo * 1.1) { n = 5; o.fixo = true; }
    o.vez = n; });
  lista.forEach(function (o) {
    var l = o.l, repete = o.fixo || o.vez >= 2 && o.k.length >= 9 && l.fs <= M.corpo * (o.vez >= 4 ? 1.2 : o.vez >= pgs.length * 0.35 && o.longe && o.y < 0.08 ? 1.25 : 1.08);   // artigo de poucas folhas: o cabeçalho aparece duas ou três vezes
    var sozinho = !o.pe && o.k.length >= 7 && o.longe && l.fs < M.corpo * 0.93 && o.t.length < 60 && o.viz.n > 25 && Math.abs(o.viz.fs / M.corpo - 1) < 0.08 && !/[.:;]$/.test(o.t) && !/^\W*(?:cap|parte|livro|se[cç]|t[ií]tulo|anexo|ap[eê]ndice|quadro|tabela|fig)/i.test(o.t);
    // cabeçalho de duas linhas miúdas ("CAPÍTULO 2 / TEORIAS DEMOCRÁTICAS"): a de cima se repete e a de baixo está longe do texto
    if (!o.longe && !o.pe && repete && o.vez >= 3 && l.fs < M.corpo * 0.8 && o.viz.fs < M.corpo * 0.8 && o.viz.n < 60) {
      var yv = (o.viz.base[0] + o.viz.base[1]) / 2, abaixo = o.pg.l.filter(function (q) { return (q.base[0] + q.base[1]) / 2 > yv + 4; }).map(function (q) { return (q.base[0] + q.base[1]) / 2; });
      if (abaixo.length && Math.min.apply(null, abaixo) - yv > o.pg.hx * o.pg.esc * 3.5) { o.ls = o.ls.concat([o.viz]); o.longe = true; } }
    // ANTES: "Capítulo 9", "Capítulo 10"… no alto da folha de abertura contavam como o mesmo cabeçalho repetido, e o rótulo sumia do livro. AGORA: com o título em letra maior logo embaixo, fica
    if (!o.pe && o.viz.fs > M.corpo * 1.2 && o.viz.fs > l.fs * 1.1 && /^\W*(?:cap[íi]tulo|chapter|parte|part|livro|book)\b\W*(?:\d{1,3}|[IVXLC]{1,7})?\W*$/i.test(o.t)) return;
    // ANTES: nota de uma linha com as mesmas palavras em duas páginas ("5. Idem, ibidem, p. 12" e "8. Idem, ibidem, p. 15") era tomada por rodapé repetido e sumia. AGORA: fica
    // ANTES: nota de uma linha no fim de várias páginas ("¹⁶⁰ DCN, 6-4-1990. (Sessão Conjunta, p. 1.897.)") era tomada por rodapé repetido: a nota sumia do livro e a chamada ficava sem link.
    // AGORA: linha que começa por número de nota e acaba em ponto fica, a não ser que o número ande junto com o da folha (aí é o da página)
    var nt = o.pe && /[.!?)\]”"’»]$/.test(o.t) && o.ls.map(function (q) { return q.p[0]; }).filter(function (w) { return w && w.nota && w.comeco && w.val; })[0]; if (nt) { var dn = nt.val - o.pg.folha;
      if (lista.filter(function (q) { return q !== o && q.pe && q.ls.some(function (r) { var w = r.p[0]; return w && w.nota && w.comeco && w.val && w.val - q.pg.folha === dn; }); }).length < 2) return; }
    if (o.pe && o.vez < 4 && !o.fixo) { var nn = /^(\d{1,3})[.)]\s/.exec(o.t); if (/\b(?:ibid(?:em)?|idem|op\.? ?cit|apud)\b/i.test(o.t) || nn && !lista.some(function (q) { return q !== o && q.pg !== o.pg && q.k === o.k && q.t.indexOf(nn[0]) === 0; })) return; }
    if (o.pe && o.vez < 4 && !o.fixo && (PE_DE_VERDADE.test(o.t) || o.ls.some(function (q) { return q.p[0] && (q.p[0].nota && /^[*†‡]/.test(q.p[0].antes || '') || /^[*†‡]/.test(q.p[0].t)); }))) return;
    if (!o.fixo && o.vez < 4 && (o.pe ? o.y < fim + 0.004 && !/^\d{1,4}\s|\s\d{1,4}$/.test(o.t) || linhasEmOrdem(o.pg).length < 13 : o.y > ini + 0.02)) return;
    if (o.longe && repete || sozinho) { if (o.vez >= 4) { if (o.pe) (M.pes = M.pes || []).push(o.y); else (M.cabs = M.cabs || []).push({ k: o.k.slice(1), y: o.y }); } var dono = null, num = null; o.ls.forEach(function (q) { q.p.forEach(function (w, i) { if (!num && !w.nota && /^\d{1,4}$/.test(w.t) && (i === 0 || i === q.p.length - 1)) { num = w; dono = q; } }); });
      o.pg.l = o.pg.l.filter(function (q) { return o.ls.indexOf(q) < 0; });
      if (num) o.pg.l.push(Object.assign({}, dono, { p: [num], b: num.b, n: num.t.length }));   // o número da página fica: o motor usa
    }
  });
}
// O que sobra na fileira do número da página, no pé: logotipo lido de um jeito em cada folha ("E ACAÇÕ OE", "EM LIVRE"), "[sumário]" de livro digital. ANTES: virava título no fim da página
// e partia a frase da virada. AGORA: se o número fica sempre na mesma altura, o que é curto, está ali ou abaixo e longe do texto sai; o número fica
function restosDoPe(pgs) {
  var y = function (l) { return (l.base[0] + l.base[1]) / 2; }, N = [], P = [];
  pgs.forEach(function (pg) { var L = linhasEmOrdem(pg).filter(function (l) { return l.base; }).sort(function (a, b) { return y(a) - y(b); }); if (L.length < 6) return; var T = L.filter(function (l) { return l.n > 30; }), d = []; if (T.length < 3) return; for (var i = 1; i < T.length; i++) d.push(y(T[i]) - y(T[i - 1])); var passo = med(d), ult = y(T[T.length - 1]);
    var o = { pg: pg, S: L.filter(function (l) { return y(l) > ult + passo * 1.8 && l.n <= 28 && y(l) > pg.h * 0.8; }) }; P.push(o); o.S.forEach(function (l) { if (l.p.some(function (w, i) { return !w.nota && /^\d{1,4}$/.test(w.t) && (!i || i === l.p.length - 1); })) N.push({ y: y(l) / pg.h, o: o }); }); });
  if (N.length < 4 || N.length < pgs.length * 0.35) return; var yn = med(N.map(function (q) { return q.y; })), certos = N.filter(function (q) { return Math.abs(q.y - yn) < 0.008; }); if (certos.length < 4 || certos.length < P.length * 0.4) return;
  P.forEach(function (o) { var fora = o.S.filter(function (l) { return y(l) / o.pg.h > yn - 0.01 && !(l.p.length === 1 && /^\d{1,4}$/.test(l.p[0].t)) && !(l.p[0].nota && l.p.length > 2) && !PE_DE_VERDADE.test(textoDa(l)); }); if (!fora.length) return; var temNum = o.S.some(function (l) { return fora.indexOf(l) < 0 && l.p.length === 1; });
    o.pg.l = o.pg.l.filter(function (l) { return fora.indexOf(l) < 0; }); if (temNum) return;
    fora.some(function (l) { var w = l.p.filter(function (w, i) { return !w.nota && /^\d{1,4}$/.test(w.t) && (!i || i === l.p.length - 1); })[0]; if (!w || Math.abs(y(l) / o.pg.h - yn) > 0.01) return false; o.pg.l.push(Object.assign({}, l, { p: [w], b: w.b, n: w.t.length })); return true; }); });
}
// Carimbo de biblioteca ("Biblioteca / de") e cisco no branco do pé da página. ANTES: entrava no meio da frase que vira a página ("repu- | Biblioteca de | blicanas"). AGORA: o que é curto, sem número, separado do
// texto e de outro tamanho (letra bem maior, ou uma letra só e bem menor) sai, só quando a frase continua na página seguinte
function sobraNoPe(pgs) {
  var y = function (l) { return (l.b.y0 + l.b.y1) / 2; }, ordem = function (p) { return linhasEmOrdem(p).slice().sort(function (a, b) { return y(a) - y(b); }); };
  pgs.forEach(function (p, i) { var L = ordem(p), T = L.filter(function (l) { return l.n > 30; }); if (T.length < 6 || !pgs[i + 1]) return;
    var d = []; for (var k = 1; k < T.length; k++) d.push(y(T[k]) - y(T[k - 1])); var passo = med(d), u = T[T.length - 1], S = L.filter(function (l) { return y(l) > y(u) + passo * 0.5; }); if (!S.length || S.length > 3) return;
    while (S.length && y(S[0]) - y(u) < passo * 1.35 && Math.abs(S[0].hx / u.hx - 1) < 0.3) u = S.shift(); if (!S.length) return;   // a última linha do parágrafo, curta
    if (!S.every(function (l) { var t = textoDa(l).replace(/[^A-Za-zÀ-ÿ\d]/g, ''); return l.b.y0 > p.h * 0.8 && !/\d/.test(t) && t.length <= 12 && (l.hx > u.hx * 1.5 || t.length < 2 && l.hx < u.hx * 0.75); })) return;
    var prox = ordem(pgs[i + 1]).filter(function (l) { return l.n > 30 && l.b.y0 > pgs[i + 1].h * 0.09 && l.p[0].t !== l.p[0].t.toUpperCase(); })[0]; if (!prox || !/^[a-zà-ÿ]/.test(prox.p[0].t)) return;
    p.l = p.l.filter(function (l) { return S.indexOf(l) < 0; }); });
}
// ANTES: número da página ao lado da última linha, na mesma altura ("158 | ficado que para os jovens representa vestir «desta»…"), fazia do par um rodapé, e a linha sumia do livro.
// AGORA: o número, já anotado à parte (folios), sai quando está fora da coluna do texto e as páginas vizinhas confirmam a contagem; número de nota ("36 Tipo de teatro popular") e ano no fim da linha ficam
function numeroAoLado(pgs) {
  pgs.forEach(function (pg, i) { var y = function (l) { return (l.base[0] + l.base[1]) / 2; }, F = (pg.fol || []).filter(function (f) { return f.pe && f.so && !pg.fol.some(function (g) { return g.y > f.y + 0.01; }); });
    F = F.filter(function (f) { for (var j = Math.max(0, i - 4); j < Math.min(pgs.length, i + 5); j++) if (j !== i && (pgs[j].fol || []).some(function (g) { return g.v === f.v + j - i; })) return true; return false; }); if (!F.length) return;
    pg.l = pg.l.filter(function (l) { if (l.p.length !== 1 || !F.some(function (f) { return String(f.v) === l.p[0].t; }) || y(l) < pg.h * 0.75) return true;
      return !(pg.l.some(function (q) { return q !== l && Math.abs(y(q) - y(l)) < pg.hx * pg.esc * 0.8 && q.p.length > 2 && /[a-zà-ÿ]{3}/.test(textoDa(q)); }) && !pg.l.some(function (q) { return q !== l && q.n > 25 && q.b.x0 < l.b.x1 && q.b.x1 > l.b.x0; })); }); });
}
// Timbre manuscrito das decisões do STF ("Supremo Tribunal Federal" em letra de mão), que a leitura escreve de um jeito em cada folha ("Supremo FTrtunal Federal", "Tribunal Jezoral").
// ANTES: o que escapava da conta de cabeçalho repetido virava título ou parágrafo no meio da frase. AGORA: linha curta no alto da folha, mal lida e quase igual a ele, sai; o número da folha fica
function tirarTimbre(pgs) {
  var y = function (l) { return (l.base[0] + l.base[1]) / 2; }, so = function (w) { return w.t.toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''); };
  pgs.forEach(function (pg, ip) { var l = linhasEmOrdem(pg).slice().sort(function (a, b) { return y(a) - y(b); })[0]; if (!ip || !l || y(l) > pg.h * 0.09 || l.p.length > 6 || pg.l.length < 4 || Math.min.apply(null, l.p.map(function (w) { return w.c; })) > 80) return;
    var t = l.p.map(so).join(''); if (t.length < 9 || Math.min(distancia(t, 'supremotribunalfederal', 7), distancia(t, 'tribunalfederal', 5) + 2) > 7) return;
    var num = l.p.filter(function (w) { return !w.nota && /^\d{1,4}$/.test(w.t) && w.c > 80; }).pop(); pg.l = pg.l.filter(function (q) { return q !== l; }); if (num) pg.l.push(Object.assign({}, l, { p: [num], b: num.b, n: num.t.length })); });
}
// Cabeçalho tão mal lido que sai diferente em cada folha ("Discussão 3 Enero Dasenvolvimenuste… históricas e competir"). ANTES: não contava como repetido e entrava no texto.
// AGORA: linha miúda, longe do texto, com palavra comprida que está no alto de outras três folhas, na mesma distância do texto
function tirarCabecoGasto(pgs, M) {
  var T = [], y = function (l) { return (l.base[0] + l.base[1]) / 2; };
  pgs.forEach(function (pg) { var L = linhasEmOrdem(pg).slice().sort(function (a, b) { return y(a) - y(b); }), hx = pg.hx * pg.esc, k = 0; if (L.length < 12) return;
    while (k < 2 && y(L[k + 1]) - y(L[k]) < hx * 4) k++; var g = L.slice(0, k + 1), l = g[k], vao = (y(L[k + 1]) - y(l)) / hx, t = g.map(textoDa).join(' ');   // até três fileiras, e depois um vão grande
    if (vao < 4.5 || l.fs > M.corpo * 0.88 || g.some(function (q) { return q.tit || q !== l && q.n > 25; }) || y(l) > pg.h * 0.25 || /^\W*(?:quadro|tabela|figura|gr[aá]f|mapa|table|figure|fonte|source)/i.test(t)) return;
    T.push({ pg: pg, g: g, vao: vao, ps: t.toLowerCase().split(/[^a-zà-ÿ]+/).filter(function (w) { return w.length > 7; }) }); });
  if (T.length < 4) return; var fora = T.filter(function (o) { return o.ps.some(function (w) { return T.filter(function (q) { return q !== o && Math.abs(q.vao - o.vao) < 2 && q.ps.indexOf(w) >= 0; }).length >= 3; }); });
  fora.forEach(function (o) { o.pg.l = o.pg.l.filter(function (l) { return o.g.indexOf(l) < 0; }); });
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
      if (l.np || !viz || l.fs < M.corpo * 1.1 || l.fs >= alvo || l.n < 5 || t.length > 90 || /[.,;:-]$/.test(t) || !/^["“‘«(]?[A-ZÀ-Þ\d]/.test(t)) return;
      if (Math.abs((l.b.x0 + l.b.x1) / 2 - (x0 + x1) / 2) > larg * 0.07 || l.b.x1 - l.b.x0 > larg * 0.92 || l.b.x0 < x0 + larg * 0.02) return;
      if (ant && b(l) - b(ant) < passo * 1.45 || b(viz) - b(l) < passo * 1.25) return;
      l.fs = alvo;
    });
  });
}
// ANTES: só "Notas" ou "Notes", e a lista debaixo de "ENDNOTES" ou "Notas finais" ficava sem link. AGORA: também esses nomes
var TITULO_NOTAS = /^\W*(?:notas?(?: (?:finais|de fim|explicativas|bibliogr[áa]ficas))?|(?:end|foot)?notes?)(?: (?:do|ao|to the) (?:cap[íi]tulo|chapter|texto|text))?\W*$/i;
// ANTES: a lista do fim do capítulo, debaixo do título "Notas", era tomada por rodapé da folha onde caía, ou por parágrafo corrido, ou o "6 Uma oposição…" virava título: as chamadas do capítulo ficavam sem link.
// AGORA: a lista é seguida do título até onde a conta (1, 2, 3…) acaba, mesmo virando a folha, e cada linha sai marcada: ln 1 = começa uma nota, 2 = continua a de cima. O index.html liga a lista ao capítulo
function listasDeNotas(pgs) {
  var num = function (l) { var w = l.p[0], m; if (!w) return 0; if (l.p.length < 2) return (m = /^\((\d{1,3})\)$/.exec(w.t)) ? +m[1] : 0; if (w.nota) return w.comeco ? +w.val || w.num || 0 : 0; return (m = /^\(?(\d{1,3})[.)]?$/.exec(w.t)) && /^[“"«(\[]?[A-ZÀ-Þ“"«]/.test(l.p[1].t) ? +m[1] : 0; };
  var cur = 0, hx = 0, xs = 0, achou = 0;
  pgs.forEach(function (pg) { var col = colunaDe(pg), T = linhasEmOrdem(pg).filter(function (l) { return l.base; }), L = []; if (!T.length) return; for (var c = 0; c < (col ? col.n : 1); c++) L = L.concat(T.filter(function (l) { return !col || col(l) === c; }).sort(function (a, b) { return a.b.y0 - b.b.y0; }));
    var i = 0, ant = null, A = [];
    if (!cur) { var h = -1; L.some(function (l, k) { if (l.p.length < 6 && TITULO_NOTAS.test(textoDa(l)) && L[k + 1] && num(L[k + 1]) === 1) { h = k; return true; } return false; }); if (h < 0) return; i = h + 1; hx = L[i].hx; }
    // números que a leitura perdeu na lista: se entre a nota 6 e a 10 há três parágrafos que começam, são a 7, a 8 e a 9
    (function () { var n0 = cur, de = i, dir = Math.max.apply(null, L.map(function (l) { return l.b.x1; })), T = L.filter(function (l) { return l.p.length > 1; }), x = T.length ? Math.min.apply(null, T.map(function (l) { return l.b.x0; })) : 0;
      for (var k = i; k < L.length; k++) { var v = num(L[k]), g = v - n0 - 1; if (!v) continue; if (v <= n0) { if (n0) return; n0 = v; de = k; continue; } if (g > 0 && g < 9 && (n0 || i) && Math.abs(L[k].hx / hx - 1) < 0.16) { var A = L.slice(de, k).filter(function (l, j, V) { var u = V[j - 1]; return u && l.p.length > 2 && (u.p.length > 1 || /[A-Za-zÀ-ÿ]{3}/.test(u.p[0].t)) && !num(l) && l.b.y0 > pg.h * 0.08 && /^[“"‘'(\[]{0,2}[A-ZÀ-Þ]/.test(l.p[0].t) && /[.!?)\]”"’»]$/.test(u.p[u.p.length - 1].t) && u.b.x1 < dir - hx * 2; });
          if (A.length === g) A.forEach(function (l, j) { var b = l.p[0].b; l.p.unshift({ t: (n0 + j + 1) + '.', c: 60, s: [], b: { x0: x, x1: Math.max(x + 1, b.x0 - 1), y0: b.y0, y1: b.y1 } }); l.b = Object.assign({}, l.b, { x0: Math.min(x, l.b.x0) }); }); } n0 = v; de = k; } })();
    // a folha seguinte só é da lista se a nota seguinte está nela, ou se ela acaba no meio da frase
    if (cur) { var pr = L.filter(num)[0], np = pr ? num(pr) : 0; if (!(np > cur && np < cur + 4 && Math.abs(pr.hx / hx - 1) < 0.16) || L.slice(0, L.indexOf(pr)).some(function (l) { return l.hx > hx * 1.3; })) { cur = 0; return; } }
    for (; i < L.length; i++) { var l = L[i], n = num(l); var segue = n === cur + 1 || n > cur && n < cur + 4 && L.slice(i + 1).every(function (o) { return num(o) !== cur + 1; });   // um número perdido na leitura não acaba a lista
      if (!segue && l.p.length === 1 && l.b.y0 < pg.h * 0.08) continue;   // o número da página no alto da folha
      if (!segue && l.hx > hx * 1.3 && l.p.length < 9 || l.leg || ant && ant.b.y0 > pg.h * 0.08 && l.b.y0 > ant.b.y0 && l.b.y0 - ant.b.y1 > hx * 4.5) { cur = 0; break; } if (segue) { cur = n; A.push([l, 1]); } else A.push([l, 2]); ant = l; }
    // depois da última nota da folha que não acaba a lista, o que não tem número fica com ela; lista de uma folha só que não passa do 1 também vale
    A.forEach(function (o) { o[0].ln = o[1]; achou++; }); });
  return achou;
}
function arrumarListas(pgs) { pgs.forEach(function (pg) { pg.l.forEach(function (l) { if (!l.ln) return; l.tit = 0; l.qt = 0; l.ab = l.ln === 1 ? 4 : 3; }); }); }   // como item de lista: cada nota é um parágrafo, e as linhas dela não se separam
// O rodapé de cada página. ANTES: quem lia o PDF tinha de adivinhar o que era nota pela letra e pela altura: duas notas seguidas saíam coladas, a nota que continua na outra folha entrava
// no meio da frase. AGORA: cada linha do rodapé sai marcada: 1 = começa uma nota, 2 = continua a de cima (ou a da folha anterior)
// ANTES: "* N. de R.T.: Seria mais adequado…", com o asterisco mal lido, só era do pé se a folha anterior tivesse nota parecida. AGORA: nota do tradutor, do revisor ou do editor em letra menor abre o pé
var DO_TRADUTOR = /^[^A-Za-zÀ-ÿ0-9(\[]{0,3}(?:N\. ?(?:(?:d[aeo]s? )?(?:T|E|R|Trad|Ed|Rev|Org)\.|T\.)|Nota d[aeo]s? (?:trad|ed|rev|org)|Translator[’']s note)/i;
function rodape(pgs, M) {
  var y = function (l) { return (l.base[0] + l.base[1]) / 2; }, fimDeFrase = function (l) { return /[.!?:)\]”"’»>]$/.test(l.p[l.p.length - 1].t); }, minuscula = function (l) { return /^[“"(]?[a-zà-ÿ]/.test(l.p[0].t); }, aberta = null, modelo = null;
  pgs.forEach(function (pg) { var hx = pg.hx * pg.esc, L = linhasEmOrdem(pg).filter(function (l, i, T) { return l.base && !l.ln && !(l.p.length === 1 && /^[\W_]*\d{1,4}[\W_]*$/.test(l.p[0].t) && !(/^\(?(?:1[5-9]|20)\d\d\)[.,;:]?$/.test(l.p[0].t)) && !(i && /^\d{1,4}\.$/.test(l.p[0].t) && /\d[-–]$/.test(T[i - 1].p[T[i - 1].p.length - 1].t))); }); if (L.length < 3) { aberta = null; return; }
    var col = colunaDe(pg), duas = !!col, ultima = null, cham = {}; L.forEach(function (l) { l.p.forEach(function (w, i) { if (w.nota && (i || !w.comeco)) cham[w.t] = 1; }); });
    var miudo = function (l) { return l.fs < M.corpo * 0.96 || l.hm < pg.co * 0.925 && (l.hm < l.ha * 0.925 || seguidas > 2); }, seguidas = 0, vAnt = 0;   // ha: a letra do que está acima na coluna
    L.forEach(function (l) { var w = l.p[0]; if (!w.nota || !w.comeco) return; if (seguidas < 3) seguidas = +w.t === vAnt + 1 ? seguidas + 1 : 1; vAnt = +w.t; });
    (duas ? [0, 1, 2].slice(0, col.n) : [0]).forEach(function (c) { if (ultima) aberta = ultima; var C = L.filter(function (l) { return !duas || col(l) === c; }).sort(function (a, b) { return y(a) - y(b); }), g = []; C.forEach(function (l, i) { l.hm = med([C[i - 1], l, C[i + 1]].filter(Boolean).map(function (o) { return o.hx; })); var A = C.slice(0, i).filter(function (o) { return o.n > 15; }).slice(-25); var u = C[i - 1]; l.ha = u && u.hm < Math.min(pg.co, u.ha) * 0.925 ? u.ha : A.length > 2 ? med(A.map(function (o) { return o.hx; })) : pg.co; }); for (var i = 1; i < C.length; i++) if (C[i].n > 20 && C[i - 1].n > 20 && !miudo(C[i])) g.push(y(C[i]) - y(C[i - 1])); var passo = med(g) || hx * 2;
      // depois de um vão, e daí até o fim da coluna a letra é um pouco menor
      C.forEach(function (l, i) { l.solta = i > 5 && l.p[0].nota && y(l) - y(C[i - 1]) > passo * 1.3 && med(C.slice(i).map(function (o) { return o.hx; })) < l.ha * 0.965; });
      // nota na mesma letra do texto (revista antiga): vale se o texto da página chama esse número
      var nota = function (l) { var w = l.p[0]; return l.p.length > 1 && (w.nota && w.comeco || (/^(?:\([*†‡]{1,3}\)|[*†‡]{1,3})(?:[“"(]?[A-ZÀ-Þ]|$)/.test(w.t) || DO_TRADUTOR.test(textoDa(l))) && l.b.y0 > pg.h * 0.5 && miudo(l)) && (miudo(l) && (l.fs < M.corpo * 0.96 || l.p.length > 3) ? l.b.y0 > altoDoPe(pg) : l.b.y0 > pg.h * (w.ponto ? 0.35 : 0.5) && l.p.length > 3 && (w.num != null && cham[w.t] || l.solta)); }, ini = -1; C.forEach(function (l, i) { if (ini < 0 && nota(l)) ini = i; });
      var grande = function (v) { return v.filter(function (l) { return !miudo(l) && l.n > 15; }).length; }, k, marca = function (de, ate) {   // o que sobra em cima da primeira nota numerada
        if (/^(?:Fontes?|Sources?|Nota|Notas|Obs|Note|Elabora)/i.test(C[de].p[0].t)) return; var seg = aberta && !fimDeFrase(aberta) || minuscula(C[de]); for (var q = de; q < ate; q++) C[q].np = q > de || seg ? 2 : 1; };
      if (ini < 0) {   // folha sem número de nota: só o que vem depois de um vão, em letra de nota
        // sem nota aberta na folha anterior, só se a letra é a das notas do livro, bem menor que a do texto, e o vão é largo
        var mod = aberta || modelo, cont = aberta && (ultima || !fimDeFrase(aberta)); if (!mod) return; for (i = C.length; i > 1 && miudo(C[i - 1]) && (Math.abs(C[i - 1].fs - mod.fs) < 0.8 || Math.abs(C[i - 1].hm / pg.co - mod.rel) < 0.06) && (i === C.length || y(C[i]) - y(C[i - 1]) < passo * 1.2); i--); if (i >= C.length || i < 2 || C[i].b.y0 < pg.h * 0.5 || y(C[i]) - y(C[i - 1]) < passo * (cont ? 1.25 : 1.4) || !cont && (C[i].hm > Math.min(pg.co, C[i].ha) * 0.9 || C[i].b.y0 < pg.h * 0.6 || /^(?:Fontes?|Sources?|Notas?|Obs|Note|Figur|Quadro|Tabel|Table|Gráf)/i.test(C[i].p[0].t)) || grande(C.slice(0, i)) < 3 || C[i].b.x0 > med(C.map(function (l) { return l.b.x0; })) + hx * 2.6) return;
        marca(i, C.length); ultima = C[C.length - 1]; return; }
      // ANTES: folha fotografada de mais longe, com a letra toda menor que a do livro, parecia só de notas, e as dela ficavam no texto. AGORA: se o texto de cima chama a primeira nota, é rodapé
      var longe = !grande(C.slice(0, ini)) && ini > 5 && C[ini].b.y0 > pg.h * 0.5 && C[ini].p[0].num != null && !!cham[C[ini].p[0].t] && /^[“"‘'(\[]?[A-ZÀ-Þ]/.test(C[ini].p[1].t) && fimDeFrase(C[ini - 1]);
      if (!longe && !grande(C.slice(0, ini)) || C[ini].b.y0 < pg.h * 0.6 && !C[ini].p[0].ponto && grande(C.slice(ini + 1)) > 2) return;   // página só de notas (fim do capítulo) fica com as regras antigas
      var par = 0; for (i = ini + 1; i < C.length; i++) if (y(C[i]) - y(C[i - 1]) < hx * 0.6) par++; if (par > (C.length - ini) * 0.2) return;   // células lado a lado: é tabela
      var doTrad = DO_TRADUTOR.test(textoDa(C[ini])), segue = false, ult = ini, vn = 0; C.forEach(function (l, i) { var w = l.p[0]; if (i < ini || !w.nota || !w.comeco) return; if (nota(l) || +w.t === vn + 1) ult = i; vn = +w.t; }); vAnt = 0; var f = C[ini].fs, igual = longe || !miudo(C[ini]), x0 = C[ini].p[0].b.x0, pn = []; for (i = ini + 1; i < C.length; i++) pn.push(y(C[i]) - y(C[i - 1])); var pm = Math.min(med(pn) || passo, passo);
      // (a última linha dela pode ser só "(2006).", curta demais para se medir a letra)
      for (i = ini; !igual && i > 1 && (Math.abs(C[i - 1].fs - f) < 0.8 || C[i - 1].n < 12 && i > 2 && Math.abs(C[i - 2].fs - f) < 0.8 && y(C[i - 1]) - y(C[i - 2]) < Math.max(pm, hx) * 1.45) && y(C[i]) - y(C[i - 1]) < Math.max(pm, hx) * 1.45 && C[i - 1].b.x0 < x0 + hx * 2.6; i--);
      if (i < ini && i > 0 && y(C[i]) - y(C[i - 1]) > Math.max(pm * 1.3, passo * 0.9) && (aberta && !fimDeFrase(aberta) || minuscula(C[i]) || y(C[i]) - y(C[i - 1]) > passo * 1.4)) marca(i, ini);
      for (k = ini; k < C.length; k++) { var l = C[k], a = C[k - 1]; if (l.p[0].nota && l.p[0].comeco) { segue = +l.p[0].t === vAnt + 1; vAnt = +l.p[0].t; } else segue = false;
        if (k > ini && (k > ult && !igual && !miudo(l) && !nota(l) && !segue && (l.n > 15 || k === C.length - 1 && !(l.n < 12 && y(l) - y(a) < pm * 1.3 && /^\(?\d{4}/.test(l.p[0].t))) && (l.hm > C[ini].hm * 1.08 || y(l) - y(a) > pm * 1.5) || y(l) - y(a) > passo * 3 || k > ult && l.n > 15 && l.fs > f * 1.04 && l.hm > C[ini].hm * 1.14 && C[k + 1] && C[k + 1].hm > C[ini].hm * 1.14)) {
          // ANTES: a nota da tabela ("1 A diferença entre…") abria o rodapé, ele acabava no texto seguinte, e as notas do pé de verdade ("36 Para uma discussão…") ficavam no texto. AGORA: recomeça nelas
          var r = k; while (r < C.length && !(nota(C[r]) && miudo(C[r]) && C[r].p[0].val && !grande(C.slice(r)))) r++; if (r >= C.length) break; k = ini = r; l = C[k]; a = C[k - 1]; f = l.fs; vAnt = +l.p[0].t; segue = false; }
        l.np = nota(l) || segue ? 1 : 2; if (k > ini && !igual) l.fs = f; ultima = l; if (!doTrad) modelo = l; l.rel = C[ini].hm / pg.co; } });
    aberta = ultima; if (aberta && !aberta.rel) aberta.rel = aberta.hm / pg.co; });
}
// A mesma tinta lida duas vezes: o leitor pegou "206" na linha e, à parte, "1,206" em cima dela; ou o número da nota sozinho, ao lado do texto dela ("186" e "Ibid.").
// ANTES: o pedaço repetido entrava no texto colado na chamada, e ela ficava sem ligação. AGORA: sai; e o número sozinho volta para a sua nota
function pedacosRepetidos(pgs) {
  var cx = function (w) { return (w.b.x0 + w.b.x1) / 2; }, cy = function (w) { return (w.b.y0 + w.b.y1) / 2; };
  pgs.forEach(function (pg) { var hx = pg.hx * pg.esc, fora = [];
    // "Wha" e "What", a mesma palavra lida duas vezes no mesmo lugar
    pg.l.forEach(function (l) { l.p = l.p.filter(function (w, i) { var z = l.p[i + 1]; return !(z && !w.nota && !z.nota && w.t.length > 1 && z.t.length > w.t.length && /^[A-Za-zÀ-ÿ]+$/.test(w.t) && z.t.indexOf(w.t) === 0 && Math.min(w.b.x1, z.b.x1) - Math.max(w.b.x0, z.b.x0) > (w.b.x1 - w.b.x0) * 0.7); }); });
    // "semi-presidential.¹¹ ¹": um pedaço do número lido de novo, encostado nele
    pg.l.forEach(function (l) { l.p = l.p.filter(function (w) { if (!w.nota || w.comeco || w.num == null || !w.b) return true; var n = String(w.num); return !l.p.some(function (o) { return o !== w && o.nota && !o.comeco && o.num != null && o.b && String(o.num).length > n.length && String(o.num).indexOf(n) >= 0 && Math.max(w.b.x0, o.b.x0) - Math.min(w.b.x1, o.b.x1) < hx * 0.7 && Math.abs(cy(w) - cy(o)) < hx * 0.5; }); }); });
    pg.l.forEach(function (l) { if (fora.indexOf(l) >= 0) return; l.p.forEach(function (w) { var n = w.nota && (w.val || w.c >= 85 && w.num); if (!n) return; n = String(n);
      pg.l.forEach(function (o) { if (o === l || fora.indexOf(o) >= 0 || o.p.length > 4 || (o.p.length > l.p.length || o.p.length === l.p.length && o.p.some(function (q) { return q.nota && (q.val || q.num); })) || Math.abs(cy(o) - cy(l)) > hx * 1.3) return;
        var x = o.p.filter(function (q) { return q.b && cx(q) > w.b.x0 - hx * 0.5 && cx(q) < Math.max(w.b.x1, w.b.x0 + n.length * hx * 0.45) + hx * 0.5 && cy(q) > w.b.y0 - hx * 0.5 && cy(q) < w.b.y1 + hx * 0.5; })[0], t = x ? (x.nota ? String(x.val || x.num || x.lido || '') : x.t).replace(/\D/g, '') : ''; if (!t || t.indexOf(n) < 0 && n.indexOf(t) < 0) return;
        var u = o.p[o.p.length - 1], f = l.p[l.p.length - 1]; if (!o.p.every(function (q) { return q === x || !q.nota && !/[A-Za-zÀ-ÿ\d]/.test(q.t) || q === u && !q.nota && !f.nota && q.t.indexOf(f.t) === 0 || l.p.some(function (r) { return r.b.x0 - hx * 0.6 < cx(q) && r.b.x1 + hx * 0.6 > cx(q); }); })) return;
        if (u !== x && !u.nota && !f.nota && u.t.length > f.t.length && u.t.indexOf(f.t) === 0) f.t = u.t;   // "160)." completa o "160" do fim da linha
        fora.push(o); }); }); });
    if (fora.length) pg.l = pg.l.filter(function (l) { return fora.indexOf(l) < 0; });
    var P = pg.l.filter(function (l) { var w = l.p[0]; return w && w.nota && w.comeco && w.val && l.b.y0 > altoDoPe(pg) && l.hx < pg.co * 0.93; }); if (!P.length) return; fora = [];
    pg.l.forEach(function (o) { var m = o.p.length === 1 && /^\d{1,3}$/.test(o.p[0].t) && +o.p[0].t, w = o.p[0]; if (!m || w.nota && w.val || o.b.y0 < altoDoPe(pg) || !P.some(function (l) { return Math.abs(l.p[0].val - m) === 1 && Math.abs(l.p[0].b.x0 - w.b.x0) < hx * 1.5; }) || P.some(function (l) { return l.p[0].val === m; })) return;
      var d = pg.l.filter(function (l) { return l !== o && l.p.length && !l.p[0].nota && l.hx < pg.co * 0.93 && Math.abs(cy(l) - cy(o)) < hx * 0.8 && l.b.x0 > w.b.x1 - hx * 0.3 && l.b.x0 - w.b.x1 < hx * 3; }); if (d.length !== 1) return;
      d[0].p.unshift({ t: String(m), nota: true, comeco: true, num: m, val: m, lido: String(m), antes: '', c: w.c, s: [], b: w.b }); d[0].b = Object.assign({}, d[0].b, { x0: w.b.x0 }); fora.push(o); });
    if (fora.length) pg.l = pg.l.filter(function (l) { return fora.indexOf(l) < 0; }); });
}
// O outro lado da segunda olhada: a chamada está no texto, bem lida, e a nota dela está no pé sem o número, com ele trocado por letra ("TA rigor", "1 00º DCN"), ou na mesma linha de outra nota ("² ASCMB, f. 15v. ³ ASCMB, f. 6.").
// ANTES: a nota saía emendada na de cima e a chamada ficava sem ligação. AGORA: entre a nota de antes e a de depois, se há um lugar só em que ela pode começar, é ali.
// E a nota do pé cuja chamada ficou colada na palavra ("62.107") ou com um sinal antes ("»32"): o número sai da palavra
var PARECE = { T: '7', I: '1', l: '1', '|': '1', i: '1', '!': '1', J: '1', O: '0', o: '0', 'º': '0', '°': '0', S: '5', s: '5', B: '8', Z: '2', z: '2', g: '9', q: '9', G: '6' };
function notasPerdidas(pgs, dic) {
  function algs(t) { var r = '', i; for (i = 0; i < t.length; i++) { var c = /\d/.test(t[i]) ? t[i] : PARECE[t[i]]; if (c == null) { if (/[.,]/.test(t[i]) && i === t.length - 1) break; return null; } r += c; } return r; }
  function marca(l, n, x0, x1) { l.p.unshift({ t: String(n), nota: true, comeco: true, num: n, val: n, lido: '', antes: '', c: 60, s: [], b: { x0: x0, x1: x1, y0: l.p[0].b.y0, y1: l.p[0].b.y1 } }); l.b = Object.assign({}, l.b, { x0: Math.min(l.b.x0, x0) }); l.np = 1; }
  // duas notas na mesma linha impressa: a segunda vira linha própria
  function parte(pg, L, o, k, n, N) { var m = Object.assign({}, o, { p: o.p.slice(k + 1), np: 1 }), b0 = o.p[k].b; m.b = Object.assign({}, o.b, { x0: b0.x0 }); marca(m, n, b0.x0, b0.x1); m.n = textoDa(m).length; o.p = o.p.slice(0, k); o.b = Object.assign({}, o.b, { x1: o.p[k - 1].b.x1 }); o.n = textoDa(o).length; pg.l.splice(pg.l.indexOf(o) + 1, 0, m); L.splice(L.indexOf(o) + 1, 0, m); N[n] = m; }
  var ABREV = /^(?:pp?|n|nos?|v|vols?|ff?|fls?|cap|caps|art|arts|fig|tab|doc|docs|ed|no|livro|§)\.$/i;
  function nums(pg) { var N = {}; if (pg) pg.l.forEach(function (l) { var w = l.p[0]; if (l.np === 1 && w && w.nota && w.val) N[w.val] = l; }); return N; }
  function chamadas(pg) { var C = {}; if (pg) linhasEmOrdem(pg).forEach(function (l) { if (!l.np) l.p.forEach(function (w, i) { if (w.nota && w.val && !w.comeco) C[w.val] = w; }); }); return C; }
  // ANTES: o número do pé, miúdo demais, não era lido em nenhuma nota da página, e as chamadas ficavam sem link. AGORA: tantas notas sem número quantas chamadas na folha, ficam na ordem
  var inteira = true; pgs.forEach(function (pg) { var L = linhasEmOrdem(pg).filter(function (l) { return l.np && l.base; }), C = chamadas(pg), T = Object.keys(C).map(Number).sort(function (a, b) { return a - b; }), cont = !inteira; if (!L.length) { inteira = true; return; } inteira = /[.!?)\]”"’»]$/.test(L[L.length - 1].p[L[L.length - 1].p.length - 1].t);
    if (!T.length || T[T.length - 1] - T[0] !== T.length - 1 || !T.every(function (n) { var w = C[n]; return w.num === n && w.c >= 60 || w.firme; }) || L.some(function (l) { var w = l.p[0]; return w.nota && w.val && w.lido || /^[*†‡]|^\(?\d{1,3}[.)]?$/.test(w.t) && !w.nota; })) return;
    var dir = Math.max.apply(null, L.map(function (l) { return l.b.x1; })), esq = med(L.map(function (l) { return l.b.x0; })), ini = L.filter(function (l, i) { var w = l.p[0].nota ? l.p[1] : l.p[0], u = L[i - 1]; if (!w || !/^[“"‘'(]{0,2}[A-ZÀ-Þ]/.test(w.t)) return false; if (!u) return !cont; return /[.!?)\]”"’»]$/.test(u.p[u.p.length - 1].t) && (u.b.x1 < dir - l.hx * 2.5 || l.b.x0 > esq + l.hx * 0.8); });
    if (ini.length !== T.length) return; L.forEach(function (l) { if (l.p[0].nota && !l.p[0].lido) l.p.shift(); }); ini.forEach(function (l, i) { var x = l.p[0].b.x0; marca(l, T[i], x - l.hx * 0.5, x - 1); }); });
  pgs.forEach(function (pg, pi) { var hx = pg.hx * pg.esc, L = linhasEmOrdem(pg).filter(function (l) { return l.np; }), N = nums(pg), C = chamadas(pg), prox = nums(pgs[pi + 1]), antes = chamadas(pgs[pi - 1]); if (!L.length || !Object.keys(N).length) return;
    // "⁴ Pedro Calmon, 1950, pág. 187. ⁵ Idem, ibidem.": a conta continua dentro da linha
    for (var li = 0, ult = 0; li < L.length; li++) { var ln = L[li]; if (ln.np === 1 && ln.p[0].nota && ln.p[0].val) ult = +ln.p[0].val; for (var k = 1; ult && k < ln.p.length - 1; k++) { var v = ln.p[k], e = ln.p[k - 1], d = ln.p[k + 1]; if (v.nota && v.num === ult + 1 && v.c >= 60 && !N[v.num] && !e.nota && !d.nota && /[.)\]”"’»]$/.test(e.t) && !ABREV.test(e.t) && /^[“"‘'(]?[A-ZÀ-Þ]/.test(d.t)) { parte(pg, L, ln, k, v.num, N); break; } } }
    Object.keys(C).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) { var w = C[n]; if (N[n] || prox[n] || !(w.num === n && w.c >= 60 || w.firme)) return;
      var K = L.map(function (l, i) { return { i: i, n: l.np === 1 && l.p[0].nota && l.p[0].val ? +l.p[0].val : 0 }; }).filter(function (k) { return k.n; }), a = K.filter(function (k) { return k.n < n; }).pop(), z = K.filter(function (k) { return k.n > n && (!a || k.i > a.i); })[0];
      if (!(a && a.n === n - 1) && !(z && z.n === n + 1) || K.some(function (k) { return a && k.i < a.i && k.n > n; })) return;
      var de = a ? a.i : 0, ate = z ? z.i : L.length, s = String(n), dir = Math.max.apply(null, L.map(function (l) { return l.b.x1; })), forte = [], fraco = [];
      for (var i = de; i < ate; i++) { var l = L[i], p = l.p, t = p[0].t, u = L[i - 1], fim = !u || /[.!?)\]”"’»]$/.test(u.p[u.p.length - 1].t);
        if (i > de || !a) { var q = p[1] && !p[1].nota ? p[1].t : '', mai = /^[“"‘'(]?[A-ZÀ-Þ\d]/;
          if (p[0].nota && p[0].val) continue;
          // "²²² Disponível em" logo antes da 23: o mesmo algarismo lido uma vez a mais
          var rep = p[0].nota ? p[0].lido || '' : t; if (p.length > 2 && /^(\d)\1+$/.test(rep) && rep.length === s.length + 1 && rep.slice(1) === s) { forte.push({ l: l, tira: 1 }); continue; }
          if (p.length > 1 && algs(t) === s && mai.test(q)) forte.push({ l: l, tira: 1 });   // "3 C. Abreu", "l2 Idem"
          else if (p.length > 2 && !p[2].nota && /\d/.test(t) && (algs(t + q) === s || algs((t + q).replace(/[º°]$/, '')) === s) && mai.test(p[2].t)) forte.push({ l: l, tira: 2 });   // "1 00º DCN"
          else if (p.length > 1 && l.np === 1 && /^\d{1,3}$/.test(t) && !N[+t] && mai.test(q) && fim) forte.push({ l: l, tira: 1 });   // "8 Irineu Pinheiro" entre a 2 e a 4
          else if (fim && p.length > 1 && /^[^\d][A-ZÀ-Þ](?![A-ZÀ-Þ])/.test(t) && PARECE[t[0]] === s[0] && !(dic && t.length > 2 && dic.conhece(t.toLowerCase()))) forte.push({ l: l, corta: 1 });   // "TA rigor" com a 74
          else if (fim && /^1$/.test(t) && /1$/.test(s) && /^bid\b/.test(q)) forte.push({ l: l, ibid: 1 });
          else if (fim && mai.test(t) && !/^\d+$/.test(t) && u && (u.b.x1 < dir - hx * 2.5 || ate - de === 2)) fraco.push({ l: l }); }
        for (var k = 1; k < p.length - 1; k++) { var v = p[k], e = p[k - 1], d = p[k + 1]; if (e.nota || d.nota || v.nota && v.val || (v.nota ? String(v.num) : v.t) !== s || !/[.)\]”"’»]$/.test(e.t) || ABREV.test(e.t) || !/^[“"‘'(]?[A-ZÀ-Þ]/.test(d.t)) continue; forte.push({ l: l, k: k }); } }
      var c = forte.length === 1 ? forte[0] : !forte.length && fraco.length === 1 ? fraco[0] : null; if (!c) return; var o = c.l, x = o.p[0].b;
      if (c.k && !o.p.slice(0, c.k).some(function (w) { return w.nota || /[A-Za-zÀ-ÿ\d]/.test(w.t); })) { c.tira = c.k + 1; c.k = 0; }   // "() 3 C. Abreu": o que veio antes é só o parêntese do número
      if (c.k) { parte(pg, L, o, c.k, n, N); return; }
      if (c.tira) { var f = o.p[c.tira - 1].b; o.p = o.p.slice(c.tira); marca(o, n, x.x0, f.x1); }
      else if (c.ibid) { o.p = o.p.slice(1); o.p[0].t = 'I' + o.p[0].t; marca(o, n, x.x0, x.x1); }
      else { if (c.corta) o.p[0].t = o.p[0].t.slice(1); marca(o, n, x.x0 - (c.corta ? 0 : o.hx * 0.5), x.x0 + 1); }
      N[n] = o; });
    // a chamada que falta está escrita no texto da folha, colada ou solta
    Object.keys(N).map(Number).forEach(function (n) { if (C[n] || antes[n]) return; var s = String(n), K = [], todas = [];
      linhasEmOrdem(pg).forEach(function (l, li) { if (l.np || l.tab || l.p.length > 1 && l.hx < pg.co * 0.8) return; l.p.forEach(function (w, i) { if (w.nota) { if (w.val && !w.comeco) todas.push([w.val, li, i]); return; } var a = l.p[i - 1], d = l.p[i + 1], m; if (!i && l.p.length === 1) { var cima = linhasEmOrdem(pg)[li - 1]; a = cima && !cima.np && cima.p[cima.p.length - 1]; }
        if ((m = /^(.*?[A-Za-zÀ-ÿ)\]”"’»\d][.,;:!?)\]”"’»]+|[»«>])>?(\d{1,3})([.,;:)]*)$/.exec(w.t)) && m[2] === s && (/[A-Za-zÀ-ÿ]/.test(m[1]) || /^\D$/.test(m[1]) && a && !a.nota && /[.,;:!?)\]”"’]$/.test(a.t) || /^\d{1,4}[.”"’)]+$/.test(m[1]) && !d)) K.push([l, i, li, m]);
        // "própria!!." com a nota 11 sem chamada na folha
        else if (s === '11' && (m = /^(.*[A-Za-zÀ-ÿ]{3})!!([.,;:]?)$/.exec(w.t))) K.push([l, i, li, [w.t, m[1], s, m[2]]]);
        else if (w.t === s && a && !a.nota && /[.!?”"’]$/.test(a.t) && !/^(?:\(?pp?|n|nos?|v|vols?|ff?|fls?|cap|caps|art|arts|fig|figs|tab|doc|docs|ed|no|livro|§)\.$/i.test(a.t) && (!d || d.nota || /^[“"‘(]?[A-ZÀ-Þ]/.test(d.t))) K.push([l, i, li, null]); }); });
      if (K.length !== 1) return; var c = K[0]; if (todas.some(function (t) { return t[1] < c[2] || t[1] === c[2] && t[2] < c[1] ? t[0] > n : t[0] < n; })) return;
      var l = c[0], w = l.p[c[1]], m = c[3], nova = { t: s, nota: true, comeco: false, num: n, val: n, lido: s, antes: '', c: 90, firme: true, s: [], b: w.b };
      if (!m) l.p[c[1]] = nova; else { var resto = m[1] + m[3].replace(/^[.,;:]$/, function (q) { return /[.,;:!?]/.test(m[1].slice(-2)) ? '' : q; }), larg = (w.b.x1 - w.b.x0) / w.t.length, x = w.b.x1 - larg * (s.length + m[3].length); nova.b = Object.assign({}, w.b, { x0: x }); if (/^[»«>]$/.test(m[1])) { nova.b = w.b; l.p[c[1]] = nova; } else { w.t = resto; w.b = Object.assign({}, w.b, { x1: x - 1 }); w.dv = ''; l.p.splice(c[1] + 1, 0, nova); } }
      C[n] = nova; }); });
  // "questãoº⁸⁵": o sinal que sobrou do número, colado na palavra
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { l.p.forEach(function (w, i) { var a = l.p[i - 1]; if (!w.nota || !w.val || !a || a.nota) return; if (/[a-zà-ÿ]{3}[º°]$|[A-Za-zÀ-ÿ)\]][.,;:!?”"’]+>$/.test(a.t)) a.t = a.t.slice(0, -1);   // e "claims.>⁸²"
    else if (/[a-zà-ÿ]{3}['’"”]?[º°][.,;:]$/.test(a.t)) a.t = a.t.replace(/['’"”]?[º°](?=[.,;:]$)/, '');   // "definida'º.¹⁸"
    // "2016-2019.13.¹³": o número lido também como texto
    var dois = /^(.*\d{4}[)\]”"’»]?[.,;:])(\d{1,3})[.,;:]?$/.exec(a.t); if (dois && dois[2] === String(w.val)) { a.t = dois[1]; a.dv = ''; return; }
    // "techniques)0);¹⁰" -> "techniques);¹⁰"
    var m = /^(.*[A-Za-zÀ-ÿ][.,;:!?]?[)\]”"’»][.,;:]?)(\d{1,2})([.,;:)\]”"’]*)$/.exec(a.t), k; if (!m || m[2].split('').some(function (c) { return String(w.val).indexOf(c) < 0; })) return; if (/[”"’»]$/.test(m[1])) m[3] = m[3].replace(/[”"’»]/g, ''); for (k = m[3].length; k && m[1].slice(-k) !== m[3].slice(0, k); k--); a.t = m[1] + m[3].slice(k); a.dv = ''; }); }); });
}
// Citação recuada e começo de parágrafo, medidos na folha: o index.html só segue (l.qt: 1 começa, 2 continua; l.ab: 1 abre parágrafo).
// ANTES: citação com a letra quase do tamanho do texto, a que ocupa a página inteira ou a que vem logo depois de "Para Fulano (1981)," virava parágrafo comum;
// artigo de lei, parágrafo numerado e o que vem depois de linha curta com ponto saíam colados no de cima
function medirColuna(pg, C) {
  var d = margem(pg), y = function (l) { return (l.base[0] + l.base[1]) / 2; }, X = function (l) { return l.b.x0 - d(y(l)); }, X1 = function (l) { return l.b.x1 - d(y(l)); }, hx = pg.co || pg.hx * pg.esc, G = C.filter(function (l) { return l.n > 25; }); if (G.length < 3) return null;
  var g = []; for (var i = 1; i < C.length; i++) if (C[i].n > 25 && C[i - 1].n > 25) g.push(y(C[i]) - y(C[i - 1])); var passo = med(g); if (!(passo > hx * 0.9)) return null;
  // margem do texto: a primeira que duas linhas compridas dividem (risco e pedaço de quadro à esquerda não contam); sem isso, a de linha mais curta
  var xm = null; [25, 12].forEach(function (nm) { var xs = C.filter(function (l) { return l.n > nm; }).map(X).sort(function (a, b) { return a - b; }); for (var q = 0; xm == null && q < xs.length - 1; q++) if (xs[q + 1] - xs[q] < hx * 0.7) xm = med(xs.filter(function (x) { return x >= xs[q] && x < xs[q] + hx * 0.7; })); });
  if (xm == null) xm = Math.min.apply(null, G.map(X));
  var dir = G.map(X1).sort(function (a, b) { return a - b; }), xr = dir[Math.floor(dir.length * 0.88)]; var pb = []; for (i = 1; i < C.length; i++) if (Math.abs(X(C[i]) - xm) < hx * 0.7 && Math.abs(X(C[i - 1]) - xm) < hx * 4 && C[i - 1].n > 12) pb.push(y(C[i]) - y(C[i - 1])); pb = pb.length > 2 ? med(pb) : passo;
  // bibliografia: a primeira linha na margem e as outras recuadas (o contrário do parágrafo comum)
  var pend = 0, par = 0; for (i = 1; i < C.length; i++) { var u = C[i - 1], v = X(C[i]) - X(u), cheia = X1(u) > xr - hx * 2.5, perto = y(C[i]) - y(u) < pb * 1.3; if (!cheia || !perto) continue; if (v > hx * 0.8 && v < hx * 9 && Math.abs(X(u) - xm) < hx * 0.7) pend++; else if (v < -hx * 0.8 && v > -hx * 9 && Math.abs(X(C[i]) - xm) < hx * 0.7) par++; }
  var xc = med(C.filter(function (l, q) { return q && l.n > 12 && X(l) > xm + hx * 0.8; }).map(X)) || xm;
  return { xc: xc, pend: pend > 2 && pend > par * 1.5, X: X, X1: X1, y: y, hx: hx, passo: passo, pb: pb, xm: xm, xr: xr, justo: G.filter(function (l) { return X1(l) > xr - hx * 1.3; }).length > G.length * 0.6 };
}
var FIM_FRASE = /[.!?:;…][”"’»)\]]*$/, ABRE_ITEM = /^(?:Art(?:igo)?s?\.?|§+|Parágrafo|\(?[a-z]\)|\(?\d{1,3}[.)]|[IVXLC]{1,6}|_{3,}\S*|[•●■▪]|Hypothesis|Hipótese)$/;
function fimDe(t) { return FIM_FRASE.test(t) && !/^\(?(?:p|pp|n|nº|v|vol|art|arts|fls?|cf|ed|op|cit|inc|no|nos|Dr|Dra|Sr|Sra|Prof|Exmo?|cap|caps|org|orgs|trad|séc)\.$/i.test(t.split(' ').pop()); }
// número ou letra que abre item; algarismo e romano podem cair no começo da linha por acaso: a linha de cima tem que ter acabado antes da margem
function abreItem(l, folga) { var w = l.p[0], z = l.p[1]; return !!z && !w.nota && ABRE_ITEM.test(w.t) && (folga || /^(?:Art|§|Parág|_|[•●■▪])/.test(w.t)) && !(/^[IVXLC]+$/.test(w.t) && !/^[-–—A-ZÀ-Þ]/.test(z.t)); }
function textoDa(l) { var v = l.p.filter(function (w) { return !w.nota; }); return v.map(function (w) { return w.t; }).join(' '); }
function citacoes(pgs, M) {
  var lados = [], aberta = false; pgs.forEach(function (pg) { var col = colunaDe(pg), L = linhasEmOrdem(pg).filter(function (l) { return l.base && !l.np && !(l.ca && l.p.length < 2 && /^\d{1,4}$/.test(l.p[0].t)); }), k = pg.pt / pg.esc; pg.cols = [];
    for (var c = 0; c < (col ? col.n : 1); c++) { var C = L.filter(function (l) { return !col || col(l) === c; }).sort(function (a, b) { return a.base[0] + a.base[1] - b.base[0] - b.base[1]; }), m = medirColuna(pg, C); pg.cols.push({ C: C, m: m }); if (m && C.length > 12) lados.push({ n: col ? col.n : 1, l: (m.xr - m.xm) * k }); } });
  var larguras = {}; [1, 2, 3].forEach(function (n) { var v = lados.filter(function (o) { return o.n === n; }).map(function (o) { return o.l; }).sort(function (a, b) { return a - b; }); if (v.length > 3) larguras[n] = v[Math.floor(v.length * 0.7)]; });
  pgs.forEach(function (pg) { var k = pg.pt / pg.esc; pg.cols.forEach(function (o, ic) { var C = o.C, m = o.m; if (!m) { if (C.length) aberta = false; return; } var X = m.X, y = m.y, hx = m.hx, xm = m.xm, LW = larguras[pg.cols.length];
      var alta = C.some(function (l) { return l.fs > M.corpo * 1.3; });
      // a página inteira é citação: a coluna é mais estreita que a do livro e a citação já vinha aberta (ou a letra é menor)
      if (LW && (LW / k - (m.xr - xm)) > hx * 1.3 && (aberta || med(C.map(function (l) { return l.fs; })) < M.corpo * 0.96) && C.filter(function (l) { return Math.abs(X(l) - xm) < hx * 0.6; }).length > C.length * 0.5) xm = m.xr - LW / k;
      for (var i = 0; i < C.length; i++) { if (X(C[i]) < xm + hx * 1.2) { aberta = false; continue; } var j = i + 1; while (j < C.length && X(C[j]) >= xm + hx * 1.2) j++;
        var R = C.slice(i, j), de = i, ate = j; i = j - 1;
        // a primeira linha do parágrafo que vem depois não é da citação
        var ult = R[R.length - 1], prox = C[ate]; if (R.length > 1 && prox && y(prox) - y(ult) < Math.max(m.passo, m.pb) * 1.25 && !FIM_FRASE.test(textoDa(ult)) && m.X1(ult) > m.xr - hx * 3) { R.pop(); ate--; }
        // e linha mais à esquerda que a margem da citação separa duas
        var qx = R.map(X).sort(function (a, b) { return a - b; }), xq = qx[0], mais = 0; qx.forEach(function (x) { var n = qx.filter(function (z) { return z >= x - 1 && z < x + hx * 0.7; }).length; if (n > mais) { mais = n; xq = med(qx.filter(function (z) { return z >= x - 1 && z < x + hx * 0.7; })); } });
        while (R.length && X(R[0]) < xq - hx * 0.7) { R.shift(); de++; } while (R.length && X(R[R.length - 1]) < xq - hx * 0.7) { R.pop(); ate--; }
        // título curto em cima ("Referências") não é da citação
        while (R.length > 2 && R[0].n < 40 && !/[.,;:!?…”"’)]$/.test(textoDa(R[0])) && m.X1(R[0]) < m.xr - hx * 8 && y(R[1]) - y(R[0]) > m.passo * 1.3) { R.shift(); de++; }
        var letras = R.reduce(function (s, l) { return s + l.n; }, 0); var fora = R.filter(function (l) { return X(l) < xq - hx * 0.7; }); if (fora.length === 1 && R.length > 10 && X(fora[0]) > xq - hx * 1.1) fora = [];   // uma linha torta em trinta (máquina de escrever)
        if (R.length < 2 || letras < 60 || fora.length || R.some(function (l) { return l.tit || l.leg; })) { aberta = false; continue; }
        var dq = R.map(m.X1).sort(function (a, b) { return a - b; }), xd = dq[Math.floor((dq.length - 1) * 0.85)], ini = R.map(function (l, q) { if (!q) return true; var a = R[q - 1], t = textoDa(a); return X(l) > xq + hx * 0.7 && !/[a-zà-ÿ,-]$/.test(t) || m.X1(a) < xd - hx * 3 && /[.!?…][”"’»)\]]*$/.test(t) && !/^[a-zà-ÿ]/.test(textoDa(l)) || y(l) - y(a) > m.passo * 1.45 || fimDe(t) && abreItem(l, X(l) > xq + hx * 0.5 || m.X1(a) < xd - hx); });
        var cheias = 0, meio = 0; R.forEach(function (l, q) { if (q === R.length - 1 || ini[q + 1]) return; meio++; if (m.X1(l) > xd - hx * 2.6) cheias++; });
        var alin = R.filter(function (l, q) { return Math.abs(X(l) - xq) < hx * 0.7 || ini[q]; }).length, itens = R.filter(function (l, q) { return ini[q] && ABRE_ITEM.test(l.p[0].t) && !/^Art|^§/.test(l.p[0].t); }).length, nIni = ini.filter(Boolean).length;
        var miuda = med(R.map(function (l) { return l.hx; })) < hx * 0.955 || med(R.map(function (l) { return l.fs; })) < M.corpo * 0.96, ant = C[de - 1], dep = C[ate], vA = ant ? y(R[0]) - y(ant) : 0, vD = dep ? y(dep) - y(R[R.length - 1]) : 0, rec = (xq - xm) / hx;
        var cont = !ant && aberta, acaba = !ant || FIM_FRASE.test(textoDa(ant)) || m.X1(ant) < m.xr - hx * 3 || vA > m.passo * 1.22, solta = (!ant || vA > m.passo * 1.2) && (!dep || vD > m.passo * 1.2);
        var ok = !(m.pend && rec < 9 && !solta) && meio > 0 && cheias >= meio * 0.6 && alin >= R.length * 0.8 && !(itens >= nIni * 0.5 && !(miuda && rec > 3)) && acaba && (cont || (ant || !alta) && (miuda && (rec > 2.2 || solta || vA > m.passo * 1.2 || vD > m.passo * 1.2) || rec > 2.2 && (solta || ant && /[:,]$/.test(textoDa(ant))) || solta && ant && dep && rec > 1.5));
        if (itens && !miuda && ABRE_ITEM.test(R[0].p[0].t) && !/^Art|^§/.test(R[0].p[0].t)) ok = false;   // lista "(a) …" com parágrafos dentro
        if (rec < 2.2 && !miuda && (alin < R.length * 0.9 || cheias < meio * 0.8)) ok = false;
        // lista de obras recuada não é citação: cada obra na sua linha
        var obras = R.filter(function (l, q) { return ini[q] && /^(?:[A-ZÀ-Þ'’-]{3,}[,.;]?|_{3,}\S*)$/.test(l.p[0].t); }).length; if (nIni > 2 && obras >= nIni * 0.6) { ok = false; R.forEach(function (l, q) { var a = q ? R[q - 1] : ant;
          if (ini[q] && !(a && Math.abs(a.fs / l.fs - 1) < 0.15 && l.fs > M.corpo * 1.15 && a.b.x1 - a.b.x0 > (m.xr - m.xm) * 0.7 && !/[a-zà-ÿ]|[.!?]$/.test(textoDa(a)))) l.ab = 1; }); }   // título de duas linhas ("BETTER STORIES…: THE / CASE FOR RIGOR") é um só
        if (!ant && !aberta && rec > 8 && /^[a-zà-ÿ]/.test(textoDa(R[0]))) ok = false;   // alto da coluna vizinha que a página não separou
        if (!ok) { aberta = false; continue; }
        R.forEach(function (l, q) { l.qt = ini[q] ? 1 : 2; }); aberta = ate >= C.length && !(FIM_FRASE.test(textoDa(R[R.length - 1])) && m.X1(R[R.length - 1]) < xd - hx * 3); }
      // ANTES: em folha com muita citação a letra do texto media "maior" que a do livro e parágrafo comum virava título ou citação. AGORA: letra do texto é a das linhas na margem
      if (!C.some(function (l) { return l.qt; })) return; var N = C.filter(function (l) { return l.n > 25 && !l.qt && Math.abs(X(l) - m.xm) < hx * 0.7; }), ref = N.length > 3 ? med(N.map(function (l) { return l.hx; })) : 0;
      // ANTES: a última linha do parágrafo, curta ("no / Capítulo 6."), ficava com a letra da folha, e a frase era partida ali. AGORA: acompanha a linha de cima
      C.forEach(function (l, i) { var u = C[i - 1]; if (l.qt || ref && l.n > 25 && Math.abs(l.hx / ref - 1) < 0.08 || ref && u && u.fsTexto && !u.qt && l.fs === u.fs && m.X1(u) > m.xr - hx * 2 && /[a-zà-ÿ,-]$/.test(textoDa(u)) && Math.abs(l.hx / ref - 1) < 0.12 && y(l) - y(u) < m.passo * 1.2 && Math.abs(X(l) - m.xm) < hx * 0.7) l.fsTexto = M.corpo; }); }); });   // só vale depois de estilos(): a espessura do traço é medida com a letra original
}
function aberturas(pgs) {
  pgs.forEach(function (pg) { (pg.cols || []).forEach(function (o) { var C = o.C, m = o.m; if (!m) return; C.forEach(function (l, i) { var a = C[i - 1]; if (l.qt || l.p[0].nota) return;
      // primeira linha recuada, cheia, com a de baixo na margem do texto: é parágrafo comum, mesmo logo depois de uma citação
      var q = C[i + 1], rx = m.X(l) - m.xm; if (q && !q.qt && rx > m.hx * 0.7 && rx < m.hx * 16 && Math.abs(m.X(q) - m.xm) < m.hx * 0.6 && m.X1(l) > m.xr - m.hx * 2.5 && m.y(q) - m.y(l) < m.pb * 1.3 && l.n > 20 && (rx < m.hx * 6 || rx < m.hx * 9 && (!a || a.qt) || !a || (a.qt || FIM_FRASE.test(textoDa(a)) || /^\d{2}\/\d{2}\/\d{4}|^(?:RECURSO|TRIBUNAL|MANDADO|A[CÇ][AÃ]O)/.test(textoDa(a))) && Math.abs(m.X(a) - m.X(l)) > m.hx)) {   // no processo datilografado o parágrafo começa muito para dentro
        l.ab = 2; return; }
      if (!a) return; if (a.qt) { l.ab = 1; return; }
      var t = textoDa(a), z = textoDa(l), fim = fimDe(t), v = m.y(l) - m.y(a); if (v < m.passo * 0.6) return;
      if (m.pend && m.X(l) > m.xm + m.hx * 0.7) {
        // ANTES: "________. 2014. A terra(r)": o traço que repete o autor não é letra, sumia na limpeza da folha, e a obra entrava no fim da anterior. AGORA: volta o traço e abre item
        if (m.X(l) > m.xc + m.hx * 1.5 && /^\d{4}[a-z]?[.,:]?$/.test(l.p[0].t) && l.p.length > 2 && (fim || m.X1(a) < m.xr - m.hx * 3 || /[\d\/]$/.test(t))) { l.ab = 1; l.p.unshift({ t: '______.', c: 100, sim: 1, i: 0, n: 0, b: { x0: l.b.x0 - m.X(l) + m.xm, y0: l.p[0].b.y0, x1: l.b.x0 - m.hx * 0.4, y1: l.p[0].b.y1 } }); l.b = Object.assign({}, l.b, { x0: l.p[0].b.x0 }); }
        return; }
      if (fim && abreItem(l, m.X(l) > m.X(a) + m.hx * 0.5 || m.X1(a) < m.xr - m.hx || v > m.pb * 1.25)) { l.ab = 1; return; }
      if (m.justo && fim && /[.!?…][”"’»)\]]*$/.test(t) && m.X1(a) < m.xr - m.hx * 5 && /^[“"(«]?[A-ZÀ-Þ\d]/.test(z) && Math.abs(m.X(a) - m.xm) < m.hx * 6) l.ab = 1; }); }); });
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
      // ANTES: "I. — A SITUAÇÃO LIBERAL. ELEIÇÃO DE CHICHORRO", em versalete, encostado na direita, saía como citação. AGORA: numerado e todo em maiúsculas é título também quando a letra é menor que a do texto
      var t = diz(l), vers = l.fs < M.corpo * 0.9 && l.fs > M.corpo * 0.55 && !/[a-zà-ÿ]/.test(t) && /^(?:[IVXLC]{1,6}|\d{1,2})\.? ?[-–—]/.test(t); if (l.np || l.ca && !vers || Math.abs(l.fs / M.corpo - 1) > 0.12 && !vers || !/^["“«(]?[A-ZÀ-Þ\d]/.test(t) || cima[i] && y(l) - y(cima[i]) < passo * 1.5) return;
      var num = vers || /^(?:[IVXLC]{1,6}|\d{1,2}(?:\.\d{1,2})*) ?[-–—] ?["“]?[A-ZÀ-Þ]/.test(t), g = [l], u = l;
      for (var k = 0; k < 2; k++) { var z = L.filter(function (o, j) { return cima[j] === u; }).sort(function (a, b) { return y(a) - y(b); })[0]; if (!z || y(z) - y(u) > passo * 1.3 || z.ca) break; g.push(z); u = z; }
      var fim = L.filter(function (o, j) { return cima[j] === u; }).sort(function (a, b) { return y(a) - y(b); })[0], tudo = g.map(diz).join(' '); if (!fim || y(fim) - y(u) < passo * 1.4 || tudo.length > 110 || /[.,;:]$/.test(tudo) || g.some(function (q) { return q.p.some(function (w) { return w.nota; }); })) return;
      if (!num) { var col = L.filter(function (o) { return o.n > 15 && Math.min(o.b.x1, l.b.x1) - Math.max(o.b.x0, l.b.x0) > hx * 2; }); if (col.length < 6 || tudo.replace(/[^A-Za-zÀ-ÿ]/g, '').length < 5) return; var x0 = med(col.map(function (o) { return o.b.x0; })), x1 = med(col.map(function (o) { return o.b.x1; })), larg = x1 - x0;
        if (!g.every(function (q) { return forte(q) && Math.abs((q.b.x0 + q.b.x1) / 2 - (x0 + x1) / 2) < larg * 0.07 && q.b.x1 - q.b.x0 < larg * 0.92; })) return; }
      g.forEach(function (q, z) { q.tit = z ? 2 : 1; });   // o index.html já tem a marca de subtítulo na letra do texto (_subHead)
    });
  });
}
// Subtítulo na letra do texto: em negrito, em itálico, no meio da coluna em maiúsculas, ou só isolado por uma linha em branco em cima e outra embaixo.
// ANTES: "Recursos privados", "Process-tracing" e "N. 10 — EM 7 DE AGOSTO DE 1912" saíam como parágrafo ou citação. AGORA: títulos (depois de estilos(): usa o negrito e o itálico já decididos)
function subtitulos(pgs, M) {
  var LEG = /^(?:quadro|tabela|figura|fonte|gr[aá]fico|mapa|foto|table|figure|source|chart|box|cuadro|nota|obs)\b/i;
  var DATA = /^\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}\b/, CARGO = /\b(?:PRESIDENTE|RELATORA?|SECRET[ÁA]RI[OA]|REVISORA?|MINISTR[OA])$/i;
  // assinatura do autor na abertura ("Ronnie LaCourse Korosec and Timothy D. Mead") não é subtítulo
  var nome = function (t) { return /(?:\b[A-ZÀ-Þ]\.|\b(?:and|e|y|et)\b)/.test(t) && t.split(' ').every(function (w) { return /^[“"(]?[A-ZÀ-Þ]/.test(w) || /^(?:and|e|y|et|&|d[aeo]s?|von|van|of|la)$/.test(w); }); };
  var inicial = function (l) { var v = l.p.filter(function (w) { return !w.nota && w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length > 3; }); return v.length > 0 && l.p.length < 9 && v.filter(function (w) { return /^[“"(]?[A-ZÀ-Þ][a-zà-ÿ]/.test(w.t); }).length === v.length && !/\d|[.;:]$/.test(textoDa(l)); };
  pgs.forEach(function (pg, ip) { (pg.cols || []).forEach(function (o) {
    var C = o.C.filter(function (l) { return l.p.length && pg.l.indexOf(l) >= 0; }), m = o.m; if (!m || C.length < 6) return; var y = m.y, passo = m.passo, larg = m.xr - m.xm, hx = m.hx; if (!(larg > 0)) return;
    var pal = function (l) { return l.p.filter(function (w) { return !w.nota && /[A-Za-zÀ-ÿ]{3}/.test(w.t); }); }, quase = function (l, k) { var v = pal(l); return v.length > 0 && v.filter(function (w) { return w[k]; }).length >= v.length * 0.8; };
    for (var i = 0; i < C.length - 1; i++) {
      // ANTES: intertítulo sem negrito nem letra maior ("Seeking the Particular / More Than the Ordinary") saía como parágrafo. AGORA: é título, se todas as palavras
      // de conteúdo têm maiúscula e há um vão grande em cima (duas linhas ou mais) e outro embaixo
      var l = C[i], a = C[i - 1], va = a ? (y(l) - y(a)) / passo : 9; if (a && DATA.test(textoDa(a)) && i < 4) va = Math.max(va, 1.4); if (l.tit || l.leg || l.np || va < 1.35 || l.fs < M.corpo * 0.85 || a && a.tit && va < 2) continue;
      var g = [l], j = i + 1; while (g.length < 3 && C[j] && (y(C[j]) - y(C[j - 1])) / passo < 1.25 && (quase(l, 'ng') && quase(C[j], 'ng') || quase(l, 'it') && quase(C[j], 'it') || g.length < 2 && va >= 2 && inicial(l) && inicial(C[j]) && C[j + 1] && (y(C[j + 1]) - y(C[j])) / passo >= 1.4)) g.push(C[j++]);
      var d = C[j], u = g[g.length - 1]; if (!d || g.some(function (q) { return q.tit || q.leg || q.np || q.p.length > 14; })) continue; var vd = (y(d) - y(u)) / passo, t = g.map(textoDa).join(' '), L = t.replace(/[^A-Za-zÀ-ÿ]/g, '');
      if (vd < 1.12 || L.length < 4 || t.length > 120 || /[.,;:…-]$/.test(t) || !/^[“"«(]?[A-ZÀ-Þ\d]/.test(t) || LEG.test(t) || /\bp\. ?\d|https?:|www\./.test(t) || DATA.test(t) || CARGO.test(t) || !ip && nome(t)) continue;
      var ng = g.every(function (q) { return quase(q, 'ng'); }), it = g.every(function (q) { return quase(q, 'it'); }), cheia = m.X1(u) > m.xr - hx * 1.2 && g.length < 2, cx = Math.abs((l.b.x0 + l.b.x1) / 2 - (m.X(l) - l.b.x0) * -1 - (m.xm + m.xr) / 2) / larg, lg = (l.b.x1 - l.b.x0) / larg;
      var caps = L.replace(/[^A-ZÀ-Þ]/g, '').length > L.length * 0.72, topo = !a, num = /\d/.test(t.replace(/^\d+(?:\.\d+)*[.)]? /, '')), pr = d.n > 20 && /^[“"«(]?[A-ZÀ-Þ\d—–•]/.test(d.p[0].t), por = 0;
      if (ng && !cheia && (topo ? vd < 2.8 : va >= 1.35)) por = 1;
      else if (it && !cheia && lg < 0.88 && pr && (topo ? vd < 1.65 && !num : va >= 1.6)) por = 2;
      else if (g.length === 1 && caps && lg < 0.8 && cx < 0.05 && vd >= 1.4 && vd < 3.5 && va >= 1.5 && L.length > 7 && (pr || C[j + 1] && C[j + 1].n > 20)) por = 3;
      else if (g.length === 1 && !topo && va >= 1.7 && vd >= 1.7 && vd < 3.2 && m.pb < passo * 1.4 && lg < 0.6 && !num && pr && !caps && FIM_FRASE.test(textoDa(a)) && pal(l).slice(1).some(function (w) { return /^[a-zà-ÿ]/.test(w.t); }) + (pal(l).length < 2)) por = 4;
      else if (!topo && va >= 2 && vd >= 1.4 && vd < 3.2 && m.pb < passo * 1.25 && (lg < 0.88 || va >= 2.4 && lg < 1.02) && !num && pr && !caps && FIM_FRASE.test(textoDa(a)) && L.length > 6 && g.every(inicial)) por = 5;
      else if (g.length === 1 && caps && !topo && va >= 2.4 && vd >= 1.7 && vd < 3.5 && m.pb < passo * 1.25 && lg < 0.7 && !num && pr && L.length > 7 && FIM_FRASE.test(textoDa(a))) por = 6;
      if (!por) continue;
      // o quadradinho cheio impresso antes do título ("■ THE STUDY") era lido como letra ("BE THE STUDY"): leitura insegura, tão largo quanto alto e tinta muito mais grossa que a vizinha
      var w0 = l.p[0], w1 = l.p[1], prop = w0 && (w0.b.x1 - w0.b.x0) / (w0.b.y1 - w0.b.y0); if (por === 6 && l.p.length > 2 && w0.t.length < 3 && w0.c < 75 && prop > 0.8 && prop < 1.25 && w1.n > 0 && w0.n > w1.n * 1.5) { l.p = l.p.slice(1); l.b = { x0: w1.b.x0, y0: l.b.y0, x1: l.b.x1, y1: l.b.y1 }; }
      g.forEach(function (q, z) { q.tit = z ? 2 : 1; q.qt = 0; q.ab = 0; }); i = j - 1; } }); });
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
      var nova = Object.assign({}, g[0], { p: ps, base: [y, y], b: { x0: ps[0].b.x0, y0: y - h, x1: ps[ps.length - 1].b.x1, y1: y }, n: ps.reduce(function (s, w) { return s + w.t.length; }, 0), fs: grande ? alvo : g[0].fs, tit: grande ? 1 : 0, daMargem: true });
      pg.l = pg.l.filter(function (l) { return g.indexOf(l) < 0; }); pg.l.push(nova); pg.l.sort(function (a, c) { return b(a) - b(c); });
    });
  });
}
// Item de lista com a continuação recuada: "a) assumir um papel…" numa linha e o resto mais para dentro. O motor lia o recuo como citação e
// quebrava a frase no meio. Aqui o item passa a ter a forma de um parágrafo comum: primeira linha recuada, as outras na margem.
// ANTES: só valia em página de uma coluna, item curto grudava no vizinho, e "•" ou número que a leitura perdeu juntava dois itens. AGORA: medido em cada coluna, pela posição do texto do item
function itensDeLista(pgs) {
  var marca = /^(?:\(?[a-zA-Z]\)|\(?[ivxIVX]{1,4}\)|\(?\d{1,2}\)|\d{1,2}\.|\d{1,2}[ºª°]|\d{1,2}(?:\.\d{1,2}){1,3}\.?|[l|I]\.|[•●■▪])$/, bola = /^[•●■▪]$/;
  function mover(l, x) { l.p[0].b = Object.assign({}, l.p[0].b, { x0: Math.min(x, l.p[0].b.x1 - 2) }); l.b = Object.assign({}, l.b, { x0: x }); }
  var segue = null;   // item cortado no fim da coluna ou da página: a continuação vem no alto da outra, na mesma posição
  pgs.forEach(function (pg) { (pg.cols || []).forEach(function (o) {
    var C = o.C.filter(function (l) { return l.p.length && pg.l.indexOf(l) >= 0; }), m = o.m; if (!m || C.length < 6) { if (C.length) segue = null; return; } var X = m.X, y = m.y, hx = m.hx, IT = [];
    if (segue != null) for (var s0 = 0; s0 < C.length && s0 < 12; s0++) { var sl = C[s0]; if (sl.qt || sl.np || sl.tit || sl.ab || Math.abs(X(sl) - m.xm - segue) > hx * 0.7 || s0 && y(sl) - y(C[s0 - 1]) > m.passo * 1.4 || marca.test(sl.p[0].t) && sl.p.length > 1 || !s0 && !/^[a-zà-ÿ(“"\d]/.test(sl.p[0].t)) break; sl.ab = 3; sl._mv = sl.b.x0 - X(sl) + m.xm; }
    segue = null;
    var numero = function (l) { return parseInt(l.p[0].t.replace(/^[l|I]\./, '1').replace(/\D/g, '') || '0', 10); };
    var tipo = function (w) { return bola.test(w.t) ? 0 : /\)$/.test(w.t) ? 1 : 2; }, perto = function (a, b) { return Math.abs(a - b) < hx * 0.6; }, livre = function (l) { return !l.qt && !l.np && !l.tit && !l.leg; };
    for (var i = 0; i < C.length; i++) { var l = C[i]; if (!livre(l) || l.p.length < 2 || l.p[0].nota || !marca.test(l.p[0].t) || X(l) > m.xm + (m.xr - m.xm) * 0.4) continue;
      var tr = l.p.length > 2 && /^[—–-]$/.test(l.p[1].t) ? 2 : 1, h = X(l) + l.p[tr].b.x0 - l.p[0].b.x0, c = [];   // "1º — Toda tribo"
      for (var j = i + 1; j < C.length && c.length < 25; j++) { var q = C[j], r = X(q) - X(l); if (!livre(q) || y(q) - y(C[j - 1]) > m.passo * 1.4 || r < hx * 0.7 || r > hx * 7 || marca.test(q.p[0].t) && q.p.length > 1 || c.length && !perto(X(q), X(c[0])) || !c.length && Math.abs(X(q) - h) > hx * 1.6) break; c.push(q); }
      IT.push({ l: l, i: i, c: c, h: c.length ? X(c[0]) : h, k: tipo(l.p[0]), x: X(l) }); }
    // item de uma linha só vale ao lado de outro com o texto na mesma posição
    var bons = IT.filter(function (t) { return t.c.length && (t.l.n >= 20 || t.k === 0) || IT.some(function (z) { return z !== t && z.k === t.k && perto(z.x, t.x) && perto(z.h, t.h) && (z.c.length || t.k < 2) && Math.abs(z.i - t.i) < 14; }); }); if (!bons.length) { C.forEach(function (l) { if (l._mv != null) { mover(l, l._mv); delete l._mv; } }); return; }
    // marca lida como linha à parte, na mesma altura ("2" longe de "permite a análise"), ou perdida: a linha de cima acabou e esta começa onde começa o texto dos itens
    var novos = []; C.forEach(function (l) { if (livre(l) && l.p.length > 1 && !l.p[0].nota && /^[^\wÀ-ÿ“"‘'(\[]{1,2}$/.test(l.p[0].t) && !bola.test(l.p[0].t) && bons.some(function (t) { return t.k === 0 && perto(t.x, X(l)) && perto(t.h, X(l) + l.p[1].b.x0 - l.p[0].b.x0); })) { l.p[0].t = '•'; novos.push(l); } });
    C.forEach(function (l, i) { if (novos.indexOf(l) >= 0) return; var t = bons.filter(function (z) { return perto(z.h, X(l)) && Math.abs(z.i - i) < 16; })[0], a = C[i - 1]; if (!t || !livre(l) || l.p[0].nota || bons.some(function (z) { return z.l === l; })) return;
      var so = linhasEmOrdem(pg).filter(function (z) { return z !== l && z.p.length === 1 && !z.p[0].nota && Math.abs(y(z) - y(l)) < m.passo * 0.45 && perto(X(z), t.x) && (t.k === 2 ? /^\d{1,2}[.,]?$/ : t.k === 1 ? /^\(?\w{1,2}\)$/ : /^[^\wÀ-ÿ]$/).test(z.p[0].t); })[0];
      if (so) { if (t.k === 2) so.p[0].t = so.p[0].t.replace(/[.,]?$/, '.'); else if (!t.k) so.p[0].t = '•'; l.p.unshift(so.p[0]); l.b = Object.assign({}, l.b, { x0: so.b.x0 }); so.p = []; novos.push(l); return; }
      if (t.k !== 0 || !a || !a.p.length) return; var pr = C[i + 1]; if (pr && pr.p.length && y(pr) - y(l) < m.passo * 1.4 && !perto(X(pr), t.h) && !bons.some(function (z) { return z.l === pr; }) && novos.indexOf(pr) < 0) return;   // a de baixo volta à margem: é parágrafo comum
      var ta = textoDa(a), dentro = perto(X(a), t.h) || bons.some(function (z) { return z.l === a; });
      if (dentro ? /[;.!?]$/.test(ta) && fimDe(ta) && (/;$/.test(ta) || m.X1(a) < m.xr - hx * 2) : /:$/.test(ta)) { l.p.unshift({ t: '•', c: 90, sim: 1, i: 0, n: 0, b: { x0: l.b.x0 - (t.h - t.x), y0: l.p[0].b.y0, x1: l.b.x0 - hx * 0.4, y1: l.p[0].b.y1 } }); l.b = Object.assign({}, l.b, { x0: l.p[0].b.x0 }); novos.push(l); } });
    var ult = null; C.filter(function (l) { return l.p.length; }).forEach(function (l, i, L) {
      var t = bons.filter(function (z) { return z.l === l; })[0]; if (t || novos.indexOf(l) >= 0) { ult = { h: t ? t.h : X(l) + l.p[1].b.x0 - l.p[0].b.x0, l: l, um: !t || t.c.length }; l.ab = 1;
        // item de verdade (há outro do mesmo tipo por perto, não é título em maiúsculas): nunca é nota de rodapé, mesmo em letra miúda no pé da folha
        if (/[a-zà-ÿ]{3}/.test(textoDa(l)) && (!t || t.k === 0 || bons.some(function (b) { return b !== t && b.k === t.k && perto(b.x, t.x) && Math.abs(b.i - t.i) < 14 && !/^\d+(?:\.\d+)+/.test(b.l.p[0].t) && Math.abs(numero(b.l) - numero(t.l)) < 2; }))) l.ab = 4;
        var w = l.p[0], z = L.slice(i + 1).filter(function (q) { return bons.some(function (b) { return b.l === q; }) || novos.indexOf(q) >= 0; })[0]; if (/^[l|I]\.$/.test(w.t) && z && /^2\.?$/.test(z.p[0].t)) w.t = '1.';
        if (ult.um && X(l) - m.xm < hx) mover(l, l.b.x0 - X(l) + m.xm + Math.min(hx * 1.5, Math.max(hx * 0.8, (w.b.x1 - w.b.x0) * 0.6))); return; }
      if (ult && livre(l) && !l.ab && perto(X(l), ult.h) && y(l) - y(L[i - 1]) < m.passo * 1.4 && (L[i - 1] === ult.l || ult.c)) { ult.c = 1; ult.mv = (ult.mv || []); ult.mv.push(l); l._mv = l.b.x0 - X(l) + m.xm; if (ult.l.ab === 4) l.ab = 3; return; }
      ult = null; });
    if (ult && ult.l.ab === 4 && !fimDe(textoDa(C.filter(function (l) { return l.p.length; }).pop()))) segue = ult.h - m.xm;
    C.forEach(function (l) { if (l._mv != null) { mover(l, l._mv); delete l._mv; } }); }); });
}
// "pareceu-" no fim da linha e "-me" no começo da outra: o hífen repetido é regra de quebra, não faz parte da palavra
// ANTES: quando "-me" era a linha inteira, ela ficava vazia e a volta seguinte parava a conversão. AGORA: linha vazia é pulada (!a)
// ANTES: título em maiúsculas partido pelo hífen no fim da linha ("… À SUA DIVERSI- / DADE", "AS CULTU- / RAS JUVENIS", "AUTORIDADE COA- / TORA") saía com o hífen no meio, e o resto da palavra
// virava outro título. AGORA: a metade volta quando a palavra inteira existe; se só as duas metades existem ("NÃO- / HUMANOS"), o hífen é da palavra
function juntarMaiusculas(pgs, duv, dic, livro) {
  var pend = duv.map(function (d) { return d.w; });
  pgs.forEach(function (pg) { var L = linhasEmOrdem(pg), tira = false; L.forEach(function (l, i) {
    var q = linhaDeBaixo(L, i), a = l.p[l.p.length - 1], z = q && q.p[0], x = a && !a.nota && /([A-ZÀ-Þ]{2,})-$/.exec(a.t), y = z && !z.nota && /^([A-ZÀ-Þ]{2,})[^A-Za-zÀ-ÿ\d]*$/.exec(z.t); if (!x || !y || /[a-zà-ÿ]/.test(a.t) || pend.indexOf(a) >= 0 || pend.indexOf(z) >= 0) return;
    var sabe = function (t) { return dic && dic.conhece(t.toLowerCase()) || livro.get(t) > 0 || livro.get(t.toLowerCase()) > 0; }, inteira = sabe(x[1] + y[1]); if (!inteira && !(sabe(x[1]) && sabe(y[1]))) return;
    var v = q.p[1] && q.p[1].b.x0 - z.b.x1 < (q.hx || 20) * 3 ? z : a; v.t = (inteira ? a.t.slice(0, -1) : a.t) + z.t; v.c = Math.min(a.c, z.c); v.sim = a.sim && z.sim ? 1 : 0; v.dv = null;
    if (v === z) l.p.pop(); else q.p.shift(); tira = true; });   // desce para a linha de baixo ("CULTURAS JUVENIS"); se lá só havia o resto ("DADE"), sobe
    if (tira) pg.l = pg.l.filter(function (l) { return l.p.length; }); });
}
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
  // ANTES: bastavam três palavras compridas em comum, repetidas ou não: a última linha da página de um livro sobre "global Indigenous politics" era tomada por carimbo e sumia
  // (também "homens nem leis naturais, … forças naturais", "Figura 2.3 Táticas do estudo de caso…"). AGORA: palavras diferentes entre si, a maior parte das compridas das duas linhas,
  // e nunca a linha que continua o texto (mesma margem, letra e entrelinha)
  function doTexto(pg, l) { var hx = pg.hx * pg.esc, y = function (q) { return (q.base[0] + q.base[1]) / 2; }, L = linhasEmOrdem(pg).filter(function (q) { return q.base; }), t = function (q) { return q.p.reduce(function (s, w) { return s + w.t.length; }, 0); }, d = [], a = null; if (!l.base) return false;
    L.forEach(function (q) { if (q !== l && y(q) < y(l) - hx * 0.8 && Math.min(q.b.x1, l.b.x1) - Math.max(q.b.x0, l.b.x0) > hx * 4 && (!a || y(q) > y(a))) a = q; }); if (!a || t(a) < 25) return false;
    L.forEach(function (q) { var c = null; if (t(q) < 25) return; L.forEach(function (o) { if (y(o) < y(q) - hx * 0.8 && Math.min(q.b.x1, o.b.x1) - Math.max(q.b.x0, o.b.x0) > hx * 4 && (!c || y(o) > y(c))) c = o; }); if (c) d.push(y(q) - y(c)); });
    return d.length > 4 && y(l) - y(a) < med(d) * 1.2 && Math.abs(l.hx / a.hx - 1) < 0.2 && l.b.x0 - a.b.x0 < hx * 1.5 && a.b.x0 - l.b.x0 < hx * 5 && notaDaLinha(l) >= 80; }
  var C = []; pgs.forEach(function (pg, n) { pg.l.forEach(function (l) { var y = (l.b.y0 + l.b.y1) / 2 / pg.h; if (y <= 0.87 || l.p.length > 14) return;   // só no pé: o alto é do cabeçalho corrente, que tem regra própria
    var ps = []; l.p.forEach(function (w) { var t = w.t.toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''); if (t.length >= 6 && ps.indexOf(t) < 0) ps.push(t); }); if (ps.length >= 3 && !doTexto(pg, l)) C.push({ pg: pg, n: n, l: l, ps: ps }); }); });
  function comuns(a, b) { return a.ps.filter(function (p) { return b.ps.some(function (q) { var lim = Math.floor(p.length * 0.25); return distancia(p, q, lim) <= lim; }); }).length; }
  C.forEach(function (a) { var vistas = {}; C.forEach(function (b) { if (b.n === a.n) return; var k = comuns(a, b); if (k >= 3 && k >= a.ps.length * 0.6 && k >= b.ps.length * 0.6) vistas[b.n] = 1; });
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
  // "1epresentações" contra "representações", "l995" não: um algarismo no meio de uma palavra que o outro leitor leu inteira
  if (dic && /^[a-zà-ÿ]*\d[a-zà-ÿ]{3,}$/.test(m) && /^[a-zà-ÿ]{5,}$/.test(d) && dic.conhece(d) && distancia(m, d, 9) <= 2) return fica(q[1] + d + q[3], true);
  if (/\d/.test(m + d) || / /.test(d) || Math.abs(m.length - d.length) > 3 || d.length < 3) return;
  // metade de palavra partida no fim da linha ("trabalha- / dor"): vale a palavra inteira
  function sabe(t) { return existe(t) || depoisDe && existe(t.replace(/-$/, '') + depoisDe) || antesDe && existe(antesDe + t); }
  var cm = sabe(m), cd = sabe(d), lon = distancia(n(m), n(d), 99) / Math.max(m.length, d.length);
  if (/^[A-ZÀ-Þ]/.test(m) && w.c >= 60 && m.length > 5 && m.length - d.length > 2) return;   // nome próprio não vira uma palavra bem mais curta: "Dettmar" / "Dear"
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
// ANTES: na letra miúda da nota a tinta mais cheia de uma linha passava por negrito ("3ª ed, **págs. VII e ss.**"). AGORA: em nota, negrito é um trecho de duas palavras ou mais,
// todas bem mais grossas que as outras da mesma nota; página, edição e ano não contam
function negritoDeNota(pg) {
  var W = []; linhasEmOrdem(pg).forEach(function (l) { if (l.np) l.p.forEach(function (w) { if (!w.nota) W.push(w); }); }); if (!W.some(function (w) { return w.ng; })) return;
  var mede = function (w) { return w.n && w.t.replace(/[^A-Za-zÀ-ÿ]/g, '').length > 3; }, ns = W.filter(mede).map(function (w) { return w.n; }), m = ns.length ? med(ns) : 0, run = [];
  var fecha = function () { var G = run.filter(mede), ref = run.filter(function (w) { return /\d|^(?:p[áa]gs?|ed|vol|ss|cit|op)[.,]*$/i.test(w.t); }).length; var ok = m && G.length > 1 && med(G.map(function (w) { return w.n / m; })) >= 1.25 && ref < run.length * 0.3; var fina = function (w) { return !mede(w) && w.n && w.n < m * 1.2; }; while (ok && run.length && (fina(run[0]) || run.slice(0, 4).some(fina) && !mede(run[0]))) run.shift().ng = false; while (ok && run.length && !mede(run[run.length - 1])) run.pop().ng = false; if (!ok) run.forEach(function (w) { w.ng = false; }); run = []; };
  W.forEach(function (w) { if (!w.ng) return fecha(); if (mede(w) && w.n < m * 1.2) { w.ng = false; return fecha(); } run.push(w); }); fecha();
}
// ANTES: a ementa das decisões ("Declara como se deve proceder para a organização das mesas eleitoraes, quando / não se tenha reunido…"), com a primeira linha na margem e as outras
// recuadas, saía com a primeira linha em parágrafo e o resto em citação, a frase partida. AGORA: bloco solto, pendurado assim, é um bloco só
function ementas(pgs) {
  pgs.forEach(function (pg) { (pg.cols || []).forEach(function (o) { var m = o.m, C = o.C.filter(function (l) { return l.p.length && pg.l.indexOf(l) >= 0; }); if (!m || m.pend || C.length < 6) return; var hx = m.hx, X = m.X, y = m.y;
    for (var i = 0; i < C.length - 1; i++) { var l = C[i], a = C[i - 1]; if (l.qt || l.np || l.tit || l.leg || l.n < 30 || l.p[0].nota || abreItem(l, true) || /^(?:\d{1,3}[ºª°.)]?|[•●■▪—–-]|[B-DF-NP-Z])$/.test(l.p[0].t) || m.X1(l) < m.xr - hx * 3 || fimDe(textoDa(l))) continue;
      if (a && !a.tit && (y(l) - y(a) < m.passo * 1.35 || !fimDe(textoDa(a)) && y(l) - y(a) < m.passo * 1.7) || /^[^A-Za-zÀ-ÿ]{0,2}(?:[a-zà-ÿ]|\d)/.test(l.p[0].t)) continue;
      var c = []; for (var j = i + 1; j < C.length && c.length < 9; j++) { var q = C[j], v = X(q) - X(l); if (q.np || q.tit || q.leg || y(q) - y(C[j - 1]) > m.passo * 1.3 || v < hx * 0.9 || v > hx * 8 || c.length && Math.abs(X(q) - X(c[0])) > hx * 0.8 || Math.abs(q.fs - l.fs) > 1.1) break; c.push(q); }
      var z = C[j]; if (!c.length || c.length > 8 || y(c[0]) - y(l) < m.passo * 0.75 || !/^["“(]?[a-zà-ÿ\d]/.test(c[0].p[0].t) || /^(?:de )?(?:[a-zç]{4,9} )?de \d{4}\b/.test(textoDa(c[0])) || z && y(z) - y(C[j - 1]) < m.passo * 1.25 || c.slice(0, -1).some(function (q) { return m.X1(q) < m.xr - hx * 3; })) continue;
      l.qt = 1; c.forEach(function (q) { q.qt = 2; q.ab = 0; }); l.ab = 0; i = j - 1; } }); });
}
// ANTES: datilografia alinhada à direita com um vão só antes da última palavra ("do título que lhe deu origem, devendo      a") era tomada por tabela: cada linha virava uma
// linha de tabela e o parágrafo saía picado. AGORA: linha de margem a margem, no meio de texto corrido, com o fim preso à margem direita, é prosa
function linhasCorridas(pgs) {
  pgs.forEach(function (pg) { (pg.cols || []).forEach(function (o) { var m = o.m, C = o.C.filter(function (l) { return l.p.length && pg.l.indexOf(l) >= 0; }); if (!m || C.length < 6) return;
    var hx = m.hx, vao = function (l) { var v = 0; for (var i = 1; i < l.p.length; i++) { var g = l.p[i].b.x0 - l.p[i - 1].b.x1; if (g >= l.hx * 3) { if (v) return -1; v = i; } } return v; };
    var prosa = function (l) { return l && l.n >= 20 && m.X1(l) > m.xr - hx * 3; }, min = /^[a-zà-ÿ(“"\d§]/, V = C.map(vao);
    C.forEach(function (l, i) { var v = V[i]; if (v <= 0 || l.p.length - v > 2 || !prosa(l) || Math.abs(m.X1(l) - m.xr) > hx * 1.6 || m.X(l) > m.xm + hx * 9) return;
      var esq = l.p.slice(0, v).reduce(function (t, w) { return t + w.t.length + 1; }, 0); if (esq < 22 || l.p[v].b.x0 - l.p[v - 1].b.x1 > hx * 14) return;
      var a = C[i - 1], z = C[i + 1], pa = a && m.y(l) - m.y(a) < m.passo * 1.5, pz = z && m.y(z) - m.y(l) < m.passo * 1.5;
      if (!(pz && min.test(z.p[0].t) || pa && min.test(l.p[0].t) && !/[.:;]$/.test(a.p[a.p.length - 1].t))) return;
      // três linhas seguidas com o último pedaço começando na mesma posição são coluna de tabela
      var fila = 0, x = l.p[v].b.x0; [-1, 1].forEach(function (d) { for (var q = i + d; C[q] && V[q] > 0 && Math.abs(C[q].p[V[q]].b.x0 - x) < hx * 0.8; q += d) fila++; }); if (fila > 1 || C.filter(prosa).length < C.length * 0.5) return;
      l.corrida = true; }); }); });
}
// ANTES: em livro inglês o "I" de haste cheia era lido "[" e grudava na palavra seguinte ("[was struck by a headline", "when [ know deep inside"). AGORA: colchete que não fecha na página,
// antes de palavra que pode vir depois de "I", volta a ser "I". "[also called the dueño…]" fecha, e "[the", "[sic", "[emphasis" não são começo de oração
var NAO_EU = /^(?:the|an?|about|after|before|because|when|while|between|through|over|under|during|without|within|not|no|all|some|any|of|in|on|at|to|for|by|with|from|into|and|or|nor|but|it|its|he|she|they|we|you|his|her|their|our|my|this|that|these|those|which|who|whom|whose|what|where|sic|emphasis|italics|see|cf|e|i|ed|eds|trans|etc|as|is|are|has|does|if|than|per|vol|no|pp?|op|ibid|note|notes|editor|author|authors)$/;
function euComoColchete(pgs, dic) {
  if (!dic || dic.lg !== 'en') return;
  pgs.forEach(function (pg) { var W = []; linhasEmOrdem(pg).forEach(function (l) { l.p.forEach(function (w) { if (!w.nota && w.t) W.push(w); }); });
    W.forEach(function (w, i) { var m = /^([“"‘'(—–-]{0,2})\[([a-z][a-z’'-]*[,.;:]?)?$/.exec(w.t), pr = m && (m[2] || (W[i + 1] || {}).t || ''); if (!m || !/^[a-z]/.test(pr) || NAO_EU.test(pr.replace(/[^a-z].*$/, ''))) return;
      for (var j = i + 1; j < W.length && j < i + 120; j++) { if (/\]/.test(W[j].t)) return; if (/\[/.test(W[j].t)) break; }
      w.t1 = w.t1 || w.t; w.t = m[1] + 'I' + (m[2] ? ' ' + m[2] : ''); }); });
}
// da leitura guardada até as notas numeradas. ANTES: era o começo de montar. AGORA: à parte, porque a segunda olhada precisa saber quais notas faltam antes de montar o livro
// O pedaço da chamada que o reconhecedor leu colado na palavra como aspa: "causal mechanisms.”28".
// ANTES: com a chamada já achada, a aspa ficava. AGORA: aspa que fecha antes da chamada só fica se havia uma aberta (procura para trás, até 400 palavras)
function aspaDaChamada(pgs) {
  var V = [], O = []; pgs.forEach(function (pg) { linhasEmOrdem(pg).forEach(function (l) { l.p.forEach(function (w) { V.push(w); O.push([pg, l]); }); }); });
  // só a chamada que a segunda olhada tirou de dentro da palavra, sem nada lido ali pelo reconhecedor; com leitura própria ("sociedade” *4"), a aspa é de verdade
  V.forEach(function (w, i) {
    var a = V[i - 1]; if (!w.nota || !w.val || w.antes || !a || a.nota || O[i][1] !== O[i - 1][1]) return; var m = /^(.*[A-Za-zÀ-ÿ\d)\]][.,;:!?]{0,2})(["”]['’]?|['’]["”]?)$/.exec(a.t); if (!m || /^['’]$/.test(m[2]) && !/[.,;:!?]$/.test(m[1])) return;
    var um = /^['’]$/.test(m[2]), abre = um ? /^[(\[]?[‘'’]/ : /^[(\[]?["“„«]|[“„«]/, fecha = um ? /[.,;:!?a-z]['’]$/ : /["”»]\W*$/; if (abre.test(a.t)) return;
    for (var k = i - 2; k >= 0 && k > i - 400; k--) { var t = V[k].t; if (O[k][0] !== O[i][0] && i - k < 60) return; if (V[k].nota) continue; if (abre.test(t) && !(fecha.test(t) && t.length > 1)) return; if (fecha.test(t)) break; }
    a.t = m[1]; });
  // e o contrário: a citação ficou aberta (abriu antes, a próxima aspa já abre outra) e a chamada vem depois do ponto, num lugar em que o reconhecedor não tinha lido nada: a aspa de fechar sumiu junto com o número
  function dir(w, fim) { var q = w.nota ? null : w.t.match(/["“”„«»]/g); if (!q) return 0; q = q[fim ? q.length - 1 : 0]; return q === '"' ? (/^["(]/.test(w.t) ? 1 : -1) : /[“„«]/.test(q) ? 1 : -1; }
  V.forEach(function (w, i) {
    var a = V[i - 1], k, d = 0; if (!w.nota || !w.val || w.antes || !a || a.nota || O[i][1] !== O[i - 1][1] || !/[A-Za-zÀ-ÿ\d][.!?]$/.test(a.t) && !(/[”"]/.test(a.t1 || '') && /[A-Za-zÀ-ÿ\d][,;:]?$/.test(a.t))) return;
    for (k = i - 1; k >= 0 && k > i - 400 && !d; k--) d = dir(V[k], 1); if (d !== 1) return;
    for (k = i + 1, d = 0; k < V.length && k < i + 400 && !d; k++) d = dir(V[k], 0); if (d === 1) a.t += '”'; });
}
function ateAsNotas(folhas, dic) {
  var pgs = [];
  soAsteriscos(folhas); tirarDePe([].concat.apply([], folhas.map(function (f) { f.paginas.forEach(function (p) { p.l = p.l || []; }); return f.paginas; })));
  bolinhas([].concat.apply([], folhas.map(function (f) { return f.paginas; })));
  numeroDeNotaPerdido([].concat.apply([], folhas.map(function (f) { return f.paginas; })));
  folhas.forEach(function (f) { f.paginas.forEach(function (p) { p.pt = f.wPt / f.W; p.folha = f.n; p.l = p.l || []; p.fol = p.l.length ? folios(p) : []; if (p.l.length) { semRepetidas(p); encaixar(p); pontasSoltas(p, dic); partirNaRua(p); travessaoNoFim(p, dic); limparRuido(p); aspasComoNumero(p); tirarCiscos(p); tirarBeirada(p, dic); riscoNaMargem(p); pontaEsticada(p); ciscoNaPonta(p); caixas(p); pgs.push(p); } }); });
  carimboDeTombo(folhas, dic);
  folhas.forEach(function (f) { f.regioes = []; f.paginas.forEach(function (p) { var rg = acharRegioes(p, f, dic); p.comFigura = rg.some(function (g) { return g.tipo === 'figura' && g.y1 - g.y0 > f.H * 0.2; }); f.regioes = f.regioes.concat(rg); p.l.forEach(function (l) { l.p = l.p.filter(function (w) { return w.t; }); }); }); });
  // o recorte do carimbo tirado (ver carimboDeTombo) sai junto; figura de verdade é maior
  folhas.forEach(function (f) { f.paginas.forEach(function (p) { if (p.tombo) f.regioes = f.regioes.filter(function (g) { var k = 1 / p.esc, y0 = p.tombo[0] * k, y1 = p.tombo[1] * k; return !(g.x0 < p.x0 + p.w * k && g.x1 > p.x0 && Math.min(g.y1, y1) - Math.max(g.y0, y0) > (g.y1 - g.y0) * 0.5 && g.y1 - g.y0 < p.h * k * 0.4); }); }); });
  // número de nota lido como "?" ou "»" no começo da linha: só quando o livro tem outras notas numeradas, que dizem qual é
  if (pgs.some(function (pg) { return pg.l.some(function (l) { return l.p.some(function (w) { return w.nota && w.num; }); }); })) pgs.forEach(function (pg) { pg.l.forEach(function (l) {
    var w = l.p[0]; if (l.p.length > 2 && !w.nota && /^[?»º°*®©¥¢]$/.test(w.t) && /^["“(]?[A-ZÀ-Þ]/.test(l.p[1].t) && l.b.y0 > altoDoPe(pg) && (w.t !== '*' || l.hx < pg.hx * pg.esc * 0.95)) { w.nota = true; w.comeco = true; w.num = null; w.lido = ''; w.antes = w.t; } }); });
  numerosPendurados(pgs); numerosDeParagrafo(pgs); numeroNaMargem(pgs); notasDoProprioNumero(pgs); notasEntreParenteses(pgs); notasComPonto(pgs); aspasDeNota(pgs);
  // ANTES: "When" lido duas vezes, inteiro e em pedaços ("When 1 hen"), ganhava uma nota falsa no meio. AGORA: número e sobra que cabem dentro da palavra anterior, e repetem o fim dela, saem
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { for (var i = l.p.length - 2; i > 0; i--) { var a = l.p[i - 1], w = l.p[i], z = l.p[i + 1]; if (w.nota && !a.nota && !z.nota && a.t !== z.t && z.t.length > 1 && a.t.slice(-z.t.length) === z.t && z.b.x0 > a.b.x0 && w.b.x1 < a.b.x1 && z.b.x1 < a.b.x1 + l.hx * 0.3) l.p.splice(i, 2); } for (i = l.p.length - 1; i > 0; i--) { a = l.p[i - 1]; w = l.p[i]; if (w.nota && !a.nota && /^[A-ZÀ-Þ]$/.test(a.t) && /^[a-zà-ÿ]{1,2}$/.test(w.antes || '') && w.b.x0 - a.b.x1 < l.hx * 0.15 && dic && dic.conhece(a.t + w.antes)) { a.t += w.antes; a.b = Object.assign({}, a.b, { x1: w.b.x1 }); l.p.splice(i, 1); continue; } if (w.nota && !a.nota && !w.antes && /^[A-Za-zÀ-ÿ]{3,}$/.test(a.t) && a.c > 85 && w.b.x0 > a.b.x0 && w.b.x1 < a.b.x1 - l.hx) l.p.splice(i, 1); } }); });   // ("What" com um "1" achado no meio da palavra)
  numerarNotas(pgs, dic); aspaDaChamada(pgs);
  // o número lido como palavra ("MP 115") e achado de novo pela segunda olhada no mesmo lugar: fica só a chamada
  pgs.forEach(function (pg) { pg.l.forEach(function (l) { for (var i = l.p.length - 1; i > 1; i--) { var a = l.p[i - 1], w = l.p[i]; if (w.nota && w.val && !a.nota && a.t === String(w.val) && w.b.x0 < a.b.x1 + l.hx * 0.5) { w.b = a.b; l.p.splice(i - 1, 1); } } }); });
  return pgs;
}
// ── Segunda olhada ──────────────────────────────────────────────────────────
// Com o livro inteiro lido, a conta das notas mostra o que falta: a nota 23 está no pé da página e ninguém viu o 23 no texto, ou as chamadas pulam do 22 para o 24.
// Devolve cada número que falta e o trecho em que ele tem de estar: [{ n, pe, de: [página, linha, x], ate: [página, linha, x] }]. Trabalha numa cópia: a leitura guardada não muda
function faltam(folhas, dic) {
  if (dic && dic.daEpoca) dic = dic.daEpoca(folhas);
  var F = folhas.map(function (f) { return Object.assign({}, f, { paginas: f.paginas.map(function (p) { return Object.assign({}, p, { origem: p.l || [], l: (p.l || []).map(function (l) { return Object.assign({}, l, { b: Object.assign({}, l.b), de: l, p: l.p.map(function (w) { return Object.assign({}, w, { b: Object.assign({}, w.b) }); }) }); }) }); }) }); });
  var pgs = ateAsNotas(F, dic), R = [], conta = pgs.notas; if (!conta) return { faltas: [], paginas: pgs, chamadas: [] };
  // o texto do livro em ordem, sem o pé das páginas: as chamadas achadas e onde cada uma está
  var T = [], FIM = [];
  pgs.forEach(function (pg, pi) { var col = colunaDe(pg), L = linhasEmOrdem(pg).filter(function (l) { return l.base; }), pe = conta.noPe[pi] || []; if (col) { var V = L; L = []; for (var c = 0; c < col.n; c++) L = L.concat(V.filter(function (l) { return col(l) === c; })); }
    L = L.filter(function (l) { return !(l.hx < pg.co * 0.93 && pe.some(function (o) { return o === l || o.b.y0 <= l.b.y0 && o.b.x0 < l.b.x1 && o.b.x1 > l.b.x0; })); }); pg.corpoL = L; FIM.push(L.length);
    L.forEach(function (l, li) { l.p.forEach(function (w, i) { if (w.nota && w.val && !(w.comeco && !i)) T.push({ n: +w.val, pg: pi, li: li, x0: w.b.x0, x1: w.b.x1 }); }); }); });
  pgs.forEach(function (pg, pi) { var N = conta.porPg[pi]; if (!N) return; var M = T.filter(function (t) { return t.pg === pi; });
    Object.keys(N).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) { if (M.some(function (t) { return t.n === n; }) || !conta.pe.some(function (e, k) { if (e.pg !== pi || e.w.val !== n) return false; var q = e.l.p.filter(function (w) { return /[A-Za-zÀ-ÿ]{2}/.test(w.t); }).length, a = conta.pe[k - 1], z = conta.pe[k + 1];
      // ANTES: nota de uma palavra só ("32 Lane (1962).", "34 Ibid.") não era procurada no texto. AGORA: é, se segue a conta das notas vizinhas
      return q > 1 || q === 1 && !!(a && a.w.val === n - 1 || z && z.w.val === n + 1); })) return; var de = [pi, 0, -1], ate = [pi, FIM[pi], 0];
      M.forEach(function (t) { if (t.n < n && (t.li > de[1] || t.li === de[1] && t.x1 > de[2])) de = [pi, t.li, t.x1]; }); M.forEach(function (t) { if (t.n > n && (t.li > de[1] || t.li === de[1] && t.x0 > de[2]) && (t.li < ate[1] || t.li === ate[1] && t.x0 < ate[2])) ate = [pi, t.li, t.x0]; });
      R.push({ n: n, pe: 1, de: de, ate: ate }); }); });
  // notas juntas no fim do capítulo, debaixo do título "Notas": a chamada está em alguma página do capítulo, depois da lista anterior, e não nesta
  var ant = -1; pgs.forEach(function (pg, pi) { var H = pg.l.filter(function (l) { return l.p.length < 4 && TITULO_NOTAS.test(l.p.map(function (w) { return w.t; }).join(' ')); })[0]; if (!H) return;
    var N = pg.l.filter(function (l) { var w = l.p[0]; return l.b.y0 > H.b.y0 && w.nota && w.comeco && w.val && l.p.length > 2; }).map(function (l) { return +l.p[0].val; }); if (!N.length) return;
    R = R.filter(function (r) { return !(r.pe === 1 && r.de[0] === pi && N.indexOf(r.n) >= 0); }); var ini = Math.max(ant + 1, pi - 60); ant = pi; var fim = pg.corpoL.filter(function (l) { return l.b.y1 < H.b.y0; }).length;
    N.forEach(function (n) { var M = T.filter(function (t) { return t.pg >= ini && t.pg <= pi; }); if (M.some(function (t) { return t.n === n; })) return; var de = [ini, 0, -1], ate = [pi, fim, 0];
      M.forEach(function (t) { if (t.n < n && t.n > n - 9) de = [t.pg, t.li, t.x1]; }); M.some(function (t) { if (t.n > n && t.n < n + 9 && (t.pg > de[0] || t.pg === de[0] && t.li >= de[1])) { ate = [t.pg, t.li, t.x0]; return true; } });
      R.push({ n: n, pe: 2, de: de, ate: ate }); }); });
  // "84 JAMAIS FOMOS MODERNOS" no pé é o número da página, que anda junto com ela; item de tabela e legenda também começam com número, mas fora da conta do livro
  // ANTES: capítulo com uma nota por página (1, 2, 3… em folhas seguidas) parecia o número da página andando, e as chamadas não eram procuradas. AGORA: só linha curta, como a de um rodapé fixo
  var curta = function (r) { return r.pe === 1 && conta.pe.some(function (e) { return e.pg === r.de[0] && e.w.val === r.n && e.l.p.length < 9; }); };
  var anda = {}; R.forEach(function (r) { var d = r.n - r.de[0]; if (curta(r)) anda[d] = (anda[d] || 0) + 1; });
  R = R.filter(function (r) { if (r.pe === 2) return true; if (anda[r.n - r.de[0]] > 3 && curta(r)) return false; var a = null, z = null, n = r.n; T.forEach(function (t) { if (t.pg < r.de[0] || t.pg === r.de[0] && t.li <= r.de[1]) a = t; else if (!z) z = t; });
    return a && a.n < n && n <= a.n + 8 || z && z.n > n && n >= z.n - 8 || n < 4 && (!z || z.n <= n + 6); });
  return { faltas: lacunas(T, R), paginas: pgs, chamadas: T };
}
// livro com as notas no fim: a chamada que falta está entre a anterior e a seguinte. T: chamadas na ordem do livro; R: as que já se sabe que faltam
function lacunas(T, R) {
  for (var i = 1; i < T.length; i++) { var a = T[i - 1], z = T[i], k = z.n - a.n - 1; if (k < 1 || k > 5 || z.pg - a.pg > (k < 3 ? 12 : 6)) continue; for (var q = 1; q <= k; q++) { var n = a.n + q; if (!R.some(function (r) { return r.n === n && r.de[0] >= a.pg && r.de[0] <= z.pg; })) R.push({ n: n, pe: 0, de: [a.pg, a.li, a.x1], ate: [z.pg, z.li, z.x0] }); } }
  return R;
}
function montar(folhas, dic) {
  if (dic && dic.daEpoca) dic = dic.daEpoca(folhas);   // livro de grafia antiga: ver dicionario.js
  var usaDic = !!dic, olhou = null;
  // só quando a leitura guardou marcas (ver olhada.js); erro aqui não pode parar o livro
  if (Olhada && folhas.some(function (f) { return f.paginas.some(function (p) { return (p.l || []).some(function (l) { return l.mk; }); }); })) try { var fa = faltam(folhas, dic); if (fa.faltas.length) olhou = Olhada.olhar(fa, lacunas); } catch (x) { console.warn('[Epubly] segunda olhada pulada:', x); }
  folhas.forEach(function (f) { f.paginas.forEach(function (p) { (p.l || []).forEach(function (l) { delete l.mk; }); }); });
  // "CAPÍTULO |": o risco ali é o número um, romano ou arábico como nos outros capítulos
  (function () { var R = [], ar = 0; folhas.forEach(function (f) { f.paginas.forEach(function (p) { (p.l || []).forEach(function (l) { if (l.p.length !== 2 || !/^(?:cap[íi]tulo|chapter)$/i.test(l.p[0].t)) return; var t = l.p[1].t; if (/^[|l!\/]$/.test(t)) R.push(l.p[1]); else if (/^\d+$/.test(t)) ar++; }); }); }); R.forEach(function (w) { w.t = ar ? '1' : 'I'; w.c = 90; }); })();
  var pgs = ateAsNotas(folhas, dic);
  letraGrande(pgs, dic, lingua);
  asteriscoComoAspa(pgs); fecharParenteses(pgs); marcadores(pgs);
  igualarCabecalhos(pgs);
  // ANTES: máquina de escrever com letra inclinada deixava o livro inteiro em itálico, aos pedaços. AGORA: inclinação que é do livro todo não é itálico
  var incl = []; pgs.forEach(function (p) { p.l.forEach(function (l) { l.p.forEach(function (w) { if (!w.nota && w.i != null && w.t.length > 4) incl.push(w.i); }); }); });
  incl.sort(function (a, b) { return a - b; }); var torto = incl.length > 50 && incl[incl.length >> 2] >= 0.15; if (torto) pgs.forEach(function (p) { p.l.forEach(function (l) { l.p.forEach(function (w) { w.i = 0; }); }); });
  if (torto && dic) letraTorta(pgs, dic);
  euComoColchete(pgs, dic);
  tirarCarimbo(pgs); var fix = corrigirTexto(pgs, dic), M = medidas(pgs, torto), duv = [];
  tirarTimbre(pgs); tirarBordas(pgs, M, dic); tirarBordas(pgs, M, dic); restosDoPe(pgs); sobraNoPe(pgs); numeroAoLado(pgs); tirarCabecoGasto(pgs, M);   // cabeçalho de duas linhas
  trazerDaMargem(pgs, M);
  listasDeNotas(pgs); pedacosRepetidos(pgs); rodape(pgs, M); notasPerdidas(pgs, dic); pedacosRepetidos(pgs); citacoes(pgs, M); aberturas(pgs); itensDeLista(pgs); ementas(pgs); linhasCorridas(pgs);
  realcarTitulos(pgs, M); titulosIsolados(pgs, M);
  pgs.forEach(function (p) { estilos(p, M); negritoDeNota(p); p.l.forEach(function (l) { if (l.fsTexto && !l.tit) l.fs = l.fsTexto; }); }); subtitulos(pgs, M); arrumarListas(pgs);
  // linha reconhecida como título depois de ter sido medida como citação é título; a citação que segue começa na linha de baixo
  pgs.forEach(function (p) { (p.cols || []).forEach(function (o) { var a = null; o.C.forEach(function (l) { if (l.tit && l.qt) l.qt = 0; else if (l.qt === 2 && a && a.tit) l.qt = 1; a = l; }); }); });
  var livro = vocabulario(pgs); if (dic) pgs.forEach(function (p) { pontaComida(p, dic, livro); }); pgs.forEach(function (p) { var L = linhasEmOrdem(p); L.forEach(function (l, k) { l.p.forEach(function (w, i) { if (!w.dv) return;
    var fim = i === l.p.length - 1 && /[A-Za-zÀ-ÿ]-$/.test(w.t) && linhaDeBaixo(L, k), ini = !i && L.filter(function (o, j) { return j !== k && /[A-Za-zÀ-ÿ]-$/.test(o.p[o.p.length - 1].t) && Math.abs(o.b.y0 - l.b.y0) < l.hx * 5 && linhaDeBaixo(L, j) === l; })[0];
    preferirOutra(w, l.p[i - 1], l.p[i + 1], dic, livro, ini ? miolo(ini.p[ini.p.length - 1].t.slice(0, -1)) : '', fim ? miolo(fim.p[0].t) : ''); }); }); });
  // revisão final, com o livro inteiro à vista (revisao.js)
  // ANTES: um erro aqui parava a conversão inteira, com todas as folhas já lidas. AGORA: o livro sai assim mesmo, só sem o resto da revisão
  var rev = { feitas: 0 }; try { if (Revisao) rev = Revisao.revisar(pgs, dic, { linhas: linhasEmOrdem, vizinhas: vizinhas, lingua: lingua, distancia: distancia, tirarPrimeira: tirarPrimeira }); } catch (e) { console.error('revisão final interrompida', e); }
  pgs.forEach(function (p) { p.l.forEach(function (l) { l.p.forEach(function (w) { if (/^\(?\*{1,3}\)?$/.test(w.t)) w.it = false; }); }); });   // o asterisco não tem itálico, e dentro dele confunde a marca do próprio itálico
  fix += rev.feitas + melhorLeitura(pgs, dic, livro, M.corpo); pgs.forEach(caixas); rodapeCorrente(pgs, M);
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
  suspeitas(pgs, duv);
  // com dicionário, a lista é a da revisão: poucas, as de maior chance de erro (revisao.js)
  if (dic && Revisao && Revisao.duvidas) try { juntarHifen(pgs, []); duv = Revisao.duvidas(pgs, dic, { linhas: linhasEmOrdem, vizinhas: vizinhas, distancia: distancia }); } catch (e) { console.error('lista de dúvidas', e); }
  juntarHifen(pgs, duv);
  juntarMaiusculas(pgs, duv, dic, livro);
  // linhas que existem na imagem e ficaram sem leitura: só dentro da caixa do texto e fora de tabela e figura (essas ficam como imagem)
  var faltas = []; pgs.forEach(function (p) { if (!p.falta || !p.falta.length) return; var L = linhasEmOrdem(p).filter(function (l) { return l.n > 25; }); if (L.length < 4) return; var hx = p.hx * p.esc, k = 1 / p.esc;
    var x0 = Math.min.apply(null, L.map(function (l) { return l.b.x0; })), x1 = Math.max.apply(null, L.map(function (l) { return l.b.x1; })), y0 = Math.min.apply(null, L.map(function (l) { return l.b.y0; })), y1 = Math.max.apply(null, L.map(function (l) { return l.b.y1; })), f = folhas.filter(function (q) { return q.n === p.folha; })[0];
    p.falta.forEach(function (r) { var x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2; if (r[2] - r[0] < hx * 5 || x < x0 || x > x1 || y < y0 - hx * 6 || y > y1 + hx * 6) return;
      if (f && f.regioes.some(function (g) { var X = p.x0 + x * k, Y = y * k; return X > g.x0 && X < g.x1 && Y > g.y0 && Y < g.y1; })) return; faltas.push({ folha: p.folha, lado: p.lado }); }); });
  return { folhas: folhas, M: M, dic: dic, rev: rev, corrigidas: fix, duvidas: duv, paginas: pgs, faltas: faltas };
}
// Junta a letra grande de abertura, lida à parte (olhada.js, grandes), à palavra que ela começa: "C" + "ostuma-se", "V" + "AMOS"; ou a põe sozinha, quando é palavra ("A" + "pesquisa", "O" + "LONGO").
// As linhas que recuaram para dar lugar a ela voltam à margem. ANTES: o capítulo começava sem a primeira letra, e as linhas recuadas podiam virar citação
function letraGrande(pgs, dic, lingua) {
  var S = { pt: 'AOEÀÉÓ', es: 'AOEYU', en: 'AIO', fr: 'AÀOY', it: 'AEOIÈ', de: 'O' }[lingua] || 'AOEIÀÉ';
  pgs.forEach(function (p) { p.l.forEach(function (l) { var c = l.cap; if (!c) return; delete l.cap;
    var meio = function (w) { return (w.b.x0 + w.b.x1) / 2; }, b = function (o) { return o.base ? (o.base[0] + o.base[1]) / 2 : o.b.y1; }, hx = l.hx;
    var L = p.l.filter(function (o) { return o.b.x1 > c.x1 && o.hx > hx * 0.7 && o.hx < hx * 1.5 && b(o) > c.y0 + hx * 0.6 && b(o) < c.y1 + hx; }); if (L.indexOf(l) < 0) return;
    L.forEach(function (o) { o.p = o.p.filter(function (w) { return !w.b || meio(w) > c.x1 || w.nota || o === l && w.b.x1 > c.x1 + hx * 0.5 && /[A-Za-zÀ-ÿ]/.test(w.t); }); });   // o que o leitor pôs no lugar dela: 'M"', "|", "*—="
    var w = l.p.filter(function (w) { return !w.nota; })[0]; if (!w) return; w.t = w.t.replace(/^["“”'‘’«*|]+(?=[A-Za-zÀ-ÿ])/, ''); if (w.b.x0 < c.x1) w.t = w.t.replace(/["*|'’]+$/, ''); var t = w.t, m = miolo(t), j = c.t + m.toLowerCase(), caixa = m.length > 1 && m === m.toUpperCase() && m !== m.toLowerCase();
    var k = l.p.indexOf(w), z = l.p[k + 1], e = function (x) { return !!dic && dic.conhece(x.toLowerCase()); }, junto = e(j.replace(/-.*/, '')), so = m.length > 1 && e(m.replace(/-.*/, '')), palavra = S.indexOf(c.t) >= 0;
    // só separa quando a letra é palavra e o que vem depois também é, e as duas juntas não são; na dúvida vale o vão: letra que é palavra fica mais longe
    if (w.b.x0 < c.x1 && m.charAt(0).toUpperCase() === c.t && so && !junto) return;   // o leitor já tinha lido a palavra inteira
    var separa = !/[A-Za-zÀ-ÿ]/.test(m) || palavra && so && (!junto || dic && dic.f && dic.f(m.toLowerCase()) > dic.f(j.toLowerCase()) + 1.5);
    if (separa) l.p.splice(k, 0, { t: c.t, c: c.c, b: { x0: c.x0, x1: c.x1, y0: l.b.y0, y1: l.b.y1 }, ok: true });
    else if (caixa && e(c.t + m.slice(1)) && (!junto || w.b.x0 < c.x0 + (c.x1 - c.x0) * 0.4 && dic.f && dic.f((c.t + m.slice(1)).toLowerCase()) > dic.f(j.toLowerCase()) + 1.5)) { w.t = t.replace(m, c.t + m.slice(1)); w.b = Object.assign({}, w.b, { x0: c.x0 }); w.dv = ''; w.ok = true; }   // "THEN" debaixo do "W": era "WHEN" (e "TN", que começa em cima do "I", era "IN")
    else { w.t = c.t + (caixa || /^[A-ZÀ-Þ]$/.test(m) ? t : t.charAt(0).toLowerCase() + t.slice(1)); w.b = Object.assign({}, w.b, { x0: c.x0 }); w.dv = ''; w.ok = true; }
    // as linhas ao lado começam na margem em que a letra está
    L.forEach(function (o) { o.b = Object.assign({}, o.b, { x0: c.x0 }); if (o.p[0]) o.p[0].b = Object.assign({}, o.p[0].b, { x0: c.x0 }); }); }); });
}
// Em que chamada cada nota de pé foi pedida, na mesma folha: o texto que vem antes da chamada e o começo da nota. ANTES: o index.html só tinha os números; em livro que recomeça do 1 em cada página,
// uma chamada perdida fazia a nota pegar a chamada da página seguinte, e daí em diante todas trocavam. AGORA: o par vai junto, e ele liga primeiro os que a leitura viu (ver ligarPares)
function paresDeNotas(pgs) {
  var R = [], frase = function (v) { return v.filter(function (w) { return !w.nota; }).map(function (w) { return w.t; }).join(' '); };
  pgs.forEach(function (p) { var L = linhasEmOrdem(p), C = {}; L.forEach(function (l, k) { l.p.forEach(function (w, i) { if (!w.nota || !w.val || l.np && !i) return; if (!C[w.val]) C[w.val] = (L[k - 1] && i < 5 ? frase(L[k - 1].p) + ' ' : '').replace(/-\s$/, '') + frase(l.p.slice(0, i)); }); });
    L.forEach(function (l, k) { var w = l.p[0]; if (l.np === 1 && w && w.nota && w.val) R.push({ n: +w.val, a: (C[w.val] || '').slice(-60), z: (frase(l.p) + ' ' + (L[k + 1] && L[k + 1].np === 2 ? frase(L[k + 1].p) : '')).slice(0, 60) }); }); });
  return R;
}
function resumo(st) {
  var out = {}, livro = vocabulario(st.paginas);
  st.paginas.forEach(function (p) { p.l.forEach(function (l) { var q = nitidez(l, st.dic, livro); l.ql = q < 75 ? q : undefined; }); });   // só a linha mal lida leva a nota: o resto do livro não gasta memória
  st.folhas.forEach(function (f) {
    var its = []; f.paginas.forEach(function (p, ip) { its = its.concat(itensDaPagina(p, f, st.M).map(function (t) { t.lado_ = ip; return t; })); });
    out[f.n] = { itens: its.map(function (t) { return { str: t.str, dir: 'ltr', transform: [t.transform[0], 0, t.transform[2], t.transform[3], t.transform[4] + (f.ox || 0), t.transform[5] + (f.oy || 0)], width: t.width, height: t.height, fontName: t.fontName, hasEOL: false, linha: (f.paginas.length > 1 ? (t.lado_ || 0) * 1000 : 0) + t.linha, tit: t.tit, leg: t.leg, np: t.np, qt: t.qt, ab: t.ab, ql: t.ql, rc: t.rc, em: t.em, nt: t.nt }; }),
      regioes: (f.regioes || []).map(function (r) { var k = f.wPt / f.W; return { left: r.x0 * k, right: r.x1 * k, top: r.y0 * k, bottom: r.y1 * k, tipo: r.tipo }; }),
      folios: f.paginas.map(function (p) { return p.fol || []; }),
      lombada: f.paginas.length > 1 ? f.paginas[1].x0 * f.wPt / f.W : null };
  });
  return { folhas: out, corpo: st.M.corpo, corrigidas: st.corrigidas, faltas: st.faltas, notas: paresDeNotas(st.paginas),
    duvidas: st.duvidas.map(function (d, i) { return { i: i, t: d.w.t, c: d.w.c, peso: d.peso, folha: d.folha, lado: d.lado, caixa: d.caixa, antes: d.antes, depois: d.depois, ou: d.ou, mais: d.mais || 0, mudo: d.mudo || 0 }; }) };
}
// respostas da pessoa na conferência: [{ i: número da dúvida, t: texto certo ('' apaga) }]
function corrigir(st, trocas) {
  trocas.forEach(function (x) { var d = st.duvidas[x.i]; if (!d) return; (d.iguais || []).forEach(function (w) { if (w.t === d.w.t) { w.t = x.t; w.certo = 1; } }); d.w.t = x.t; d.w.certo = 1; });
  st.paginas.forEach(function (p) { p.l.forEach(function (l) { l.p = l.p.filter(function (w) { return w.t; }); }); });
}
var api = { montar: montar, faltam: faltam, lacunas: lacunas, resumo: resumo, corrigir: corrigir, nitidez: nitidez, vocabulario: vocabulario };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EpublyMontagem = api;
})(typeof self !== 'undefined' ? self : this);
