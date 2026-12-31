/* Epubly · OCR no aparelho · segunda leitura.
   O Tesseract lê a página inteira; as palavras de que ele não tem certeza, as que não existem no dicionário e todas as que têm
   número são recortadas e lidas de novo por outro reconhecedor (PaddleOCR). Os dois erram em lugares diferentes: onde concordam,
   a palavra está confirmada; onde discordam, vale a regra de fundir() e a palavra vai para a conferência da pessoa. */
(function (raiz) {
'use strict';
var ALT = 48, VAZIO = '\u0000', PONTA = /^([^A-Za-zÀ-ÿ\d]*)([\s\S]*?)([^A-Za-zÀ-ÿ\d]*)$/;
function miolo(t) { return PONTA.exec(t)[2]; }
function conhecida(m, conhece) { return m.split(/[-—–\/]/).every(function (x) { return x.length < 3 || conhece(x); }); }

// por que reler esta palavra ('' = não precisa)
// sinal que não existe em palavra ("smal]", "throug}", "stoc¢"): letra mal lida, também nas línguas sem dicionário
function estranho(t) { if (!/[A-Za-zÀ-ÿ]/.test(t)) return ''; var m = t.match(/[¢¥®£©§{}|\\]/g) || []; if (/\]/.test(t) !== /\[/.test(t)) m.push(/\]/.test(t) ? ']' : '['); return m.join(''); }
function motivo(w, ultima, conhece) {
  if (/^[^A-Za-zÀ-ÿ0-9]*\([*'"º°”“]+\)[.,;:]*$/.test(w.t)) return 'chamada';   // "(**)" é quase sempre "(15)" miúdo e no alto
  if (w.nota || !w.t) return ''; var m = miolo(w.t);
  if (estranho(w.t)) return 'sinal';
  if (/\d/.test(m)) return 'numero';
  if (w.c < 88) return 'nota baixa';
  if (conhece && m.length >= 4 && !(ultima && /-$/.test(w.t)) && !conhecida(m, conhece)) return 'desconhecida';
  return '';
}
// linha riscada que o primeiro leitor leu duas vezes, uma certa e outra aos pedaços: fica a certa. Sem isto, a releitura
// "conserta" os pedaços e a frase sai repetida.
function semFantasmas(ls) {
  function nota(l) { return l.p.length ? l.p.reduce(function (s, w) { return s + w.c; }, 0) / l.p.length : 0; }
  function letras(l) { return l.p.reduce(function (s, w) { return s + miolo(w.t).length; }, 0); }
  ls = ls.filter(function (a) { return nota(a) >= 50 || !ls.some(function (b) {
    return b !== a && nota(b) > 80 && letras(b) > letras(a) && Math.min(a.b.y1, b.b.y1) - Math.max(a.b.y0, b.b.y0) > (a.b.y1 - a.b.y0) * 0.6 && Math.min(a.b.x1, b.b.x1) - Math.max(a.b.x0, b.b.x0) > (a.b.x1 - a.b.x0) * 0.7; }); });
  // papel falhado: do alto das letras de uma linha saía outra, só de pontos ("« . . . 75 lies . ."), e ela levava o número da nota embora
  function cheia(l) { return l.p.reduce(function (n, w) { return n + (/[A-Za-zÀ-ÿ]{2}/.test(w.t) && w.c > 50 ? w.b.x1 - w.b.x0 : 0); }, 0) / Math.max(1, l.b.x1 - l.b.x0); }
  var ch = ls.map(cheia);
  return ls.filter(function (l, i) { return ch[i] > 0.3 || l.p.length < 4 || l.p.filter(function (w) { return !/[A-Za-zÀ-ÿ\d]/.test(w.t); }).length < l.p.length * 0.4 || !ls.some(function (m, k) {
    return k !== i && ch[k] > 0.6 && m.p.length > 3 && Math.min(l.b.y1, m.b.y1 + m.hx * 0.6) - Math.max(l.b.y0, m.b.y0 - m.hx * 0.6) > (l.b.y1 - l.b.y0) * 0.7 && Math.min(l.b.x1, m.b.x1) - Math.max(l.b.x0, m.b.x0) > (l.b.x1 - l.b.x0) * 0.8; }); });
}
// ANTES: a borda escura em volta da folha fotografada e o risco de caneta entre duas linhas eram "lidos" ("aenEAtcab", "ebbupiet_"): entravam no livro e ainda iam para a conferência,
// onde não havia resposta certa. AGORA: palavra mal lida sem papel atrás dela, ou espremida no vão entre duas linhas bem lidas, não é texto e sai
function soNoPapel(ls, papel, paraFolha, conhece) {
  function tom(b, d) { var a = paraFolha(b.x0 - d, b.y0 - d), z = paraFolha(b.x1 + d, b.y1 + d), B = papel.B, v = [], x0 = Math.max(0, Math.min(a[0], z[0]) / B | 0), x1 = Math.min(papel.w - 1, Math.max(a[0], z[0]) / B | 0), y0 = Math.max(0, Math.min(a[1], z[1]) / B | 0), y1 = Math.min(papel.h - 1, Math.max(a[1], z[1]) / B | 0);
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) v.push(papel.t[y * papel.w + x]); v.sort(function (p, q) { return p - q; }); return v.length ? v[v.length * 0.8 | 0] : 255; }
  function sabe(t) { return conhece && t.length > 2 && conhece(t.toLowerCase()); }
  var bons = []; ls.forEach(function (l) { l.p.forEach(function (w) { if (w.c >= 80 && miolo(w.t).length > 2) bons.push(w); }); }); if (bons.length < 10) return ls;
  var ts = bons.filter(function (w, i) { return i % Math.ceil(bons.length / 60) === 0; }).map(function (w) { return tom(w.b, 0); }).sort(function (p, q) { return p - q; }), folha = ts[ts.length >> 1];
  ls.forEach(function (l) { l.p = l.p.filter(function (w) {
    var m = miolo(w.t); if (w.nota || w.c >= (m.length < 3 ? 90 : 60)) return true; if (tom(w.b, 0) < folha * 0.55 && !(w.c >= 40 && sabe(m))) return false;
    if (w.c >= 45 || !m || sabe(m)) return true; var h = w.b.y1 - w.b.y0, lg = w.b.x1 - w.b.x0;
    if (l.p.some(function (o) { return o !== w && o.c >= 80 && miolo(o.t).length > 2 && Math.min(o.b.x1, w.b.x1) - Math.max(o.b.x0, w.b.x0) > lg * 0.6 && Math.min(o.b.y1, w.b.y1) - Math.max(o.b.y0, w.b.y0) > h * 0.2 && Math.abs(o.b.y0 + o.b.y1 - w.b.y0 - w.b.y1) > (o.b.y1 - o.b.y0) * 0.5; })) return false;   // em cima de uma palavra bem lida da linha, só que mais alto ou mais baixo que ela: risco de caneta
    if (l.p.some(function (o) { return o.c >= 60 && miolo(o.t).length > 1; })) return true;   // linha com palavra bem lida é linha de verdade ("histor-" / "ical")
    if (bons.some(function (o) { var oh = o.b.y1 - o.b.y0; return Math.abs(o.b.y0 + o.b.y1 - w.b.y0 - w.b.y1) < oh * 0.5 && Math.max(o.b.x0 - w.b.x1, w.b.x0 - o.b.x1) < oh * 2 && Math.min(o.b.x1, w.b.x1) - Math.max(o.b.x0, w.b.x0) < lg * 0.3; })) return true;   // vizinha, na mesma altura, de uma palavra bem lida que ficou em outra linha ("terras" / "ora")
    var em = 0, bx = 0; bons.forEach(function (o) { var x = Math.min(o.b.x1, w.b.x1) - Math.max(o.b.x0, w.b.x0); if (x <= 0) return; if (o.b.y0 < w.b.y0 && o.b.y1 > w.b.y0 + h * 0.15 && o.b.y1 < w.b.y1) em += x; else if (o.b.y1 > w.b.y1 && o.b.y0 < w.b.y1 - h * 0.15 && o.b.y0 > w.b.y0) bx += x; });
    if (em > lg * 0.5 && bx > lg * 0.5) return false; return true; }); });
  return ls.filter(function (l) { return l.p.length; });
}
// Trechos a reler. ANTES: só a palavra suspeita, com uma vizinha de cada lado; "the state ar society" e "o sistema" lido "e sistema" passavam, porque o
// primeiro leitor estava certo do erro. AGORA: a página toda, em pedaços de linha de até LARG alturas, os mais duvidosos primeiro. lim: teto, em alturas de linha
var LARG = 24;
function passo(l) { var c = 0, u = 0; l.p.forEach(function (w) { if (w.nota) return; c += w.t.length + 0.5; u += w.b.x1 - w.b.x0; }); return c > 8 ? u / c / (l.hx * 2.9) * ALT : 0; }
function escolher(linhas, conhece, lim) {
  if (conhece) { var no = 0, nv = 0; linhas.forEach(function (l) { l.p.forEach(function (w) { var m = miolo(w.t); if (m.length < 4 || !/^[A-Za-zÀ-ÿ]+$/.test(m)) return; no++; if (!conhece(m) && grafia(m) !== sem(m).toLowerCase() && conhece(grafia(m))) nv++; }); });
    if (nv > 4 && nv > no * 0.03) linhas.forEach(function (l) { l.velho = true; }); }   // "commissão", "Brazil": folha de grafia antiga
  // inclinação da página: a do meio entre as linhas compridas. Serve onde a linha não tem palavra boa que diga por onde ela passa
  var is = linhas.filter(function (l) { return l.p.length > 4 && l.base && l.b.x1 - l.b.x0 > l.hx * 15; }).map(function (l) { return (l.base[1] - l.base[0]) / (l.b.x1 - l.b.x0); }).sort(function (a, b) { return a - b; });
  if (is.length > 4) linhas.forEach(function (l) { l.fp = is[is.length >> 1]; });
  var trs = [], pp = linhas.filter(function (l) { return l.hx > 4; }).map(passo).filter(Boolean).sort(function (a, b) { return a - b; }), pag = pp.length ? pp[pp.length >> 1] : 14;
  linhas.forEach(function (l, li) {
    var n = l.p.length, h = l.hx * 2.9, a = 0; if (!(l.hx > 4) || !n || l.cortada) return;
    // letra estreita e apertada: o reconhecedor anda de 8 em 8 pontos e pula letra. O recorte é alargado até cada letra ter uns 14 pontos
    var ps = l.p.length > 3 ? passo(l) || pag : pag, lx = Math.max(1, Math.min(1.7, 13.5 / Math.max(ps, pag * 0.8)));
    function mede(i, j) { return (l.p[j].b.x1 - l.p[i].b.x0) / h * lx; }
    function por(i, j) { var t = { li: li, a: i, z: j, alvo: [], q: {}, peso: 999, lx: lx, larg: mede(i, j) };
      for (var k = i; k <= j; k++) { var w = l.p[k]; if (w.nota) continue; t.alvo.push(k); var viz = l.p[k - 1], dep = l.p[k + 1], q = motivo(w, k === n - 1, conhece) || (dep && dep.nota && dep.num == null || k === 1 && viz.nota && viz.num == null ? 'chamada' : ''); t.q[k] = q;
        t.peso = Math.min(t.peso, !q ? 100 + w.c : q === 'numero' ? /^\D*1\d\d\D*$/.test(w.t) ? 20 : 40 + w.c * 0.5 : q === 'nota baixa' ? w.c : 85); }
      if (!t.alvo.length) return; trs.push(t);
      t.alvo.forEach(function (k) { var w = l.p[k], m = miolo(w.t); if (m.length > 4 || !/^[A-Za-zÀ-ÿ]+$/.test(m)) return; var e = '', d = '';   // a outra metade da palavra, que ficou noutra linha
        linhas.forEach(function (o) { if (o !== l && o.b.y0 < w.b.y1 && o.b.y1 > w.b.y0) o.p.forEach(function (v) { if (v.nota || Math.min(v.b.y1, w.b.y1) - Math.max(v.b.y0, w.b.y0) < (w.b.y1 - w.b.y0) * 0.6) return; var a = w.b.x0 - v.b.x1, b = v.b.x0 - w.b.x1; if (Math.abs(a) < l.hx * 0.4) e = miolo(v.t); if (Math.abs(b) < l.hx * 0.4) d = miolo(v.t); }); });
        if (e || d) (t.cola = t.cola || {})[k] = [e, d]; });
      var ya = (l.b.y0 + l.b.y1) / 2, xa = l.p[i].b.x0, xz = l.p[j].b.x1; t.viz = [];   // o que há nas linhas de cima e de baixo, no mesmo lugar
      linhas.forEach(function (m) { if (m !== l && Math.abs((m.b.y0 + m.b.y1) / 2 - ya) < h * 1.3 && m.b.x0 < xz + l.hx * 5 && m.b.x1 > xa - l.hx * 5) m.p.forEach(function (w) { if (w.b.x1 > xa - l.hx * 5 && w.b.x0 < xz + l.hx * 5) t.viz.push(w.t); }); }); }
    for (var i = 1; i <= n; i++) if (i === n || l.p[i].b.x0 - l.p[i - 1].b.x1 > h * 2) {   // coluna ao lado: outro pedaço
      var tot = mede(a, i - 1), k = Math.ceil(tot / LARG), ini = a, f = 1;   // partes de tamanho parecido: pedaço de uma palavra só é mal lido
      for (var j = a; j < i; j++) if (j === i - 1 || f < k && (mede(a, j) + mede(a, j + 1)) / 2 > tot * f / k) { por(ini, j); ini = j + 1; f++; }
      a = i; }
  });
  if (lim) { var soma = 0; trs.sort(function (a, b) { return a.peso - b.peso; }); trs = trs.filter(function (t) { soma += t.larg; return soma <= lim; }); }
  return trs;
}
// Em linha torta ou curva a linha de base do primeiro leitor pode fugir e o recorte pega a linha vizinha. O pé das palavras do próprio trecho
// (as que não têm letra que desce) diz quanto é preciso subir ou descer em cada ponta
// pé das letras pela tinta: a faixa da altura do "x" mais cheia, com o mais vazio possível logo abaixo
function chaoDaTinta(g, W, H, w, hx) {
  var x0 = Math.max(0, Math.round(w.b.x0)), x1 = Math.min(W, Math.round(w.b.x1)), de = Math.max(0, Math.round(w.b.y0 - hx * 0.3)), ate = Math.min(H, Math.round(w.b.y1 + hx * 1.2)), s = [0], melhor = -1e9, b = null;
  for (var y = de; y < ate; y++) { var n = 0; for (var x = x0; x < x1; x++) if (g[y * W + x] < 128) n++; s.push(s[s.length - 1] + n); }
  function soma(a, z) { a = Math.max(0, Math.min(s.length - 1, a - de)); z = Math.max(0, Math.min(s.length - 1, z - de)); return s[z] - s[a]; }
  for (y = Math.round(w.b.y0 + hx * 0.7); y <= Math.min(ate, w.b.y1 + hx * 0.2); y++) { var v = soma(Math.round(y - hx), y) - 2 * soma(y, Math.round(y + hx * 0.3)); if (v > melhor) { melhor = v; b = y; } }
  return melhor > 0 ? b : null;
}
function acerto(l, t, f, g, W, H) {
  // ANTES: em folha torta a caixa da palavra descia até a linha de baixo, o recorte ia atrás, e palavra certa era trocada pela da outra linha ("Shawnee legal scholar Robert J." virava "rights that scholar Robert m.").
  // AGORA: caixa alta demais para uma linha só não serve de medida; o pé sai da tinta
  function pes(a, z) { var v = []; for (var i = a; i <= z; i++) { var w = l.p[i], desce = /[gjpqyçQJ,;()\[\]|\/_]/.test(w.t), alta = g && w.b.y1 - w.b.y0 > l.hx * (desce ? 2.6 : 2.15) ? chaoDaTinta(g, W, H, w, l.hx) : null; if (w.nota || w.c < 50 && alta == null || !/[a-zA-ZÀ-ÿ]{2}/.test(w.t) || desce && alta == null) continue; var x = (w.b.x0 + w.b.x1) / 2; v.push({ x: x, d: (alta == null ? w.b.y1 : alta) - (l.base[0] + (x - l.b.x0) * f) }); } return v; }
  var v = pes(t.a, t.z), torta = l.fp != null && Math.abs(f - l.fp) * (l.b.x1 - l.b.x0) > l.hx * 0.5 ? f - l.fp : 0;
  // ANTES: pinta depois do fim da linha ("clientelistas”.  o  O") era relida pela reta torta do primeiro leitor, já em cima da outra linha, e entrava palavra que não existe ("em por de inter"). AGORA: segue a palavra boa mais perto, na inclinação da página
  if (torta && !v.length) { var perto = pes(0, l.p.length - 1), xc = (l.p[t.a].b.x0 + l.p[t.z].b.x1) / 2, u = perto.sort(function (a, b) { return Math.abs(a.x - xc) - Math.abs(b.x - xc); })[0]; if (u) return function (x) { return u.d + (u.x - x) * torta; }; }
  var n = v.length, hx = l.hx;
  // linha de duas ou três palavras com número de nota no alto: a reta do primeiro leitor sai torta ("Ibid., p. 234."). Vale o pé da palavra que pisa na linha
  // ANTES: última linha do parágrafo com uma palavra só ("crises.", "demias."): a base do primeiro leitor era a da linha de cima, e o recorte lia a linha errada
  // ("crises." virava "superar."). AGORA: base fora da caixa da palavra não vale; o chão sai da tinta
  if (n < 2 && g) { var so = l.p.slice(t.a, t.z + 1).filter(function (w) { return !w.nota; }), lg = so.slice().sort(function (p, q) { return (q.b.x1 - q.b.x0) - (p.b.x1 - p.b.x0); })[0];
    if (lg && (!n && Math.abs(l.base[1] - l.base[0]) > hx * 0.35 && so.length < 3 || so.every(function (w) { var d = w.b.y1 - (l.base[0] + ((w.b.x0 + w.b.x1) / 2 - l.b.x0) * f); return d > hx * 0.8 || d < -hx * 0.5; }))) { var ch = chaoDaTinta(g, W, H, lg, hx), xm = (lg.b.x0 + lg.b.x1) / 2; if (ch != null) { var dd = ch - (l.base[0] + (xm - l.b.x0) * f); var fm = l.b.x1 - l.b.x0 < hx * 12 ? f : 0; return function (x) { return dd + (xm - x) * fm; }; } } }
  if (n < 2) { if (!n) l.p.forEach(function (w) { var x = (w.b.x0 + w.b.x1) / 2; if (!w.nota && w.c > 50 && /^\(?\d{2,}[.)]*$/.test(w.t)) v = [{ x: x, d: w.b.y1 - (l.base[0] + (x - l.b.x0) * f) }]; });
    return v.length && Math.abs(l.base[1] - l.base[0]) > hx * 0.35 ? function (x) { return v[0].d + (v[0].x - x) * f; } : function () { return 0; }; }
  // cada palavra fica com a medida do meio entre ela e as vizinhas: uma caixa errada não puxa o recorte; duas palavras seguidas mais baixas, sim
  var d = v.map(function (q, i) { if (n < 3) return q.d; var a = Math.max(0, Math.min(n - 3, i - 1)); return [v[a].d, v[a + 1].d, v[a + 2].d].sort(function (x, y) { return x - y; })[1]; });
  if (n < 3 && Math.abs(d[0] - d[1]) < hx * 0.3) d[0] = d[1] = (d[0] + d[1]) / 2;
  if (d.every(function (x) { return Math.abs(x) < hx * 0.12; })) return function () { return 0; };
  return function (x) { if (x <= v[0].x) return d[0] + (v[0].x - x) * torta; for (var i = 1; i < n; i++) if (x < v[i].x) return d[i - 1] + (d[i] - d[i - 1]) * (x - v[i - 1].x) / (v[i].x - v[i - 1].x); return d[n - 1] + (v[n - 1].x - x) * torta; };
}
// recorta o trecho e leva à altura que o reconhecedor espera (48 pontos), em cinza
function recortar(g, W, H, l, t) {
  var hx = l.hx, f = (l.base[1] - l.base[0]) / Math.max(1, l.b.x1 - l.b.x0), alt = hx * 2.9, e = alt / ALT, ex = e / (t.lx || 1), sobe = acerto(l, t, f, g, W, H);
  function pe(x) { return l.base[0] + (x - l.b.x0) * f + sobe(x); }
  // a caixa da palavra às vezes corta uma letra ("24.69|4"): segue a tinta até o branco entre palavras
  function tinta(x) { var b = pe(x), n = 0; for (var y = Math.max(0, Math.round(b - hx * 1.3)); y < Math.min(H, b + hx * 0.15); y++) if (g[y * W + x] < 128) n++; return n >= 2; }
  function borda(x, d, viz) { var vao = 0, fim = x; for (var k = 0; k < hx * 5 && x > 0 && x < W - 1 && (viz == null || (viz - x) * d > 0); k++) { x += d; if (tinta(x)) { fim = x; vao = 0; } else if (++vao > (viz == null ? hx * 0.5 : hx * 3)) break; } return fim; }
  // com vizinha dos dois lados, o limite é ela; sem vizinha, o primeiro branco largo
  var va = l.p[t.a - 1], vz = l.p[t.z + 1], x0 = Math.round(l.p[t.a].b.x0), x1 = Math.min(W - 1, Math.round(l.p[t.z].b.x1));
  x0 = Math.max(0, Math.round(borda(x0, -1, va && va.b.x1 < x0 ? va.b.x1 + hx * 0.15 : null) - hx * 0.3)); x1 = Math.min(W, Math.round(borda(x1, 1, vz && vz.b.x0 > x1 ? vz.b.x0 - hx * 0.15 : null) + hx * 0.3));
  var w = Math.max(16, Math.round((x1 - x0) / ex)), out = new Uint8Array(w * ALT), chao = new Uint8Array(w), LB = Math.round(ALT * 0.724) + 3;
  for (var i = 0; i < w; i++) {
    var xa = x0 + i * ex, xb = xa + ex, topo = pe(xa) - alt * 0.724;
    for (var j = 0; j < ALT; j++) {
      // média da área: a letra chega menor do que está na folha
      var ya = topo + j * e, yb = ya + e, s = 0, n = 0;
      for (var y = Math.floor(ya); y < Math.max(yb, Math.floor(ya) + 1); y++) for (var x = Math.floor(xa); x < Math.max(xb, Math.floor(xa) + 1); x++) { s += y >= 0 && y < H && x >= 0 && x < W ? g[y * W + x] : 255; n++; }
      s /= n; out[j * w + i] = s; if (s < 140 && j <= LB) chao[i] = j + 1;
    }
  }
  t.x0 = x0; t.e = ex; t.w = w; t.hx = hx; t.chao = chao;   // para saber onde cada letra lida está na folha, e até onde desce a tinta em cada coluna (chamada de nota não pisa na linha)
  return { px: out, w: w };
}
// Chamada de nota: algarismos miúdos, no alto da linha. ANTES: iam no recorte da linha, do tamanho em que estão, e "82" saía "8" ou nada.
// AGORA: cada marca que flutua acima da linha é achada pela tinta e relida sozinha, ampliada ao tamanho de texto. Devolve as marcas da linha
function marcasNoAlto(g, W, H, l, trs) {
  var hx = l.hx, f = (l.base[1] - l.base[0]) / Math.max(1, l.b.x1 - l.b.x0), out = [];
  trs.forEach(function (t) {
    // e um pouco além das pontas da linha: "não é. ⁸⁵"
    var sobe = acerto(l, t, f, g, W, H), x0 = Math.max(0, Math.round(t.x0 - (t.a ? 0 : hx * 3.6))), x1 = Math.min(W, Math.round(Math.max(t.x0 + t.w * t.e, t.z < l.p.length - 1 ? Math.min(l.p[t.z + 1].b.x0, l.p[t.z].b.x1 + hx * 3) : 0) + (t.z < l.p.length - 1 ? 0 : hx * 2.4))), w = x1 - x0; if (w < 4) return;
    var B = new Float32Array(w), topo = 1e9, pe = 0, x, y; for (x = 0; x < w; x++) { B[x] = l.base[0] + (x0 + x - l.b.x0) * f + sobe(x0 + x); topo = Math.min(topo, B[x]); pe = Math.max(pe, B[x]); }
    topo = Math.max(0, Math.round(topo - hx * 2.4)); pe = Math.min(H, Math.round(pe + hx * 0.9)); var h = pe - topo; if (h < 4) return;
    // cada mancha de tinta do trecho, com a sua caixa: a chamada flutua, as letras pisam na linha
    var V = new Uint8Array(w * h), fila = [], M = [];
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (g[(topo + y) * W + x0 + x] < 150) V[y * w + x] = 1;
    for (var k = 0; k < V.length; k++) { if (V[k] !== 1) continue; var m = { x0: w, x1: 0, y0: h, y1: 0, n: 0 }; fila.push(k); V[k] = 2;
      while (fila.length) { var q = fila.pop(), a = q % w, b = (q - a) / w; m.n++; if (a < m.x0) m.x0 = a; if (a > m.x1) m.x1 = a; if (b < m.y0) m.y0 = b; if (b > m.y1) m.y1 = b;
        for (var dy = -1; dy < 2; dy++) for (var dx = -1; dx < 2; dx++) { var c = a + dx, d = b + dy; if (c < 0 || d < 0 || c >= w || d >= h) continue; var r = d * w + c; if (V[r] === 1) { V[r] = 2; fila.push(r); } } }
      if (m.n > 2) M.push(m); }
    // em linha curta com chamada no fim, a base do primeiro leitor sobe com ela: quem diz onde é o chão são as letras inteiras em volta
    M.forEach(function (m) { m.b = B[(m.x0 + m.x1) >> 1] - topo; m.h = m.y1 - m.y0 + 1; });
    var F = M.filter(function (m) { return m.y0 > 0 && m.y1 < h - 1 && m.h > hx * 0.8 && m.h < hx * 1.8 && m.x1 - m.x0 > hx * 0.3; });
    F = F.filter(function (m) { m.d = m.y1 - m.b; m.c = (m.x0 + m.x1) / 2; return Math.abs(m.d) < hx * 1.15; });
    if (F.length > 3) M.forEach(function (m) { var c = (m.x0 + m.x1) / 2, d = F.slice().sort(function (a, b) { return Math.abs(a.c - c) - Math.abs(b.c - c); }).slice(0, 9).map(function (q) { return q.d; }).sort(function (a, b) { return a - b; }), z = d[Math.floor(d.length * 0.75)];
      d = d.filter(function (v) { return v > z - hx * 0.5; }); z = d[d.length >> 1]; m.s = Math.abs(z) > hx * 0.12 ? z : 0; });   // a linha de cima não conta: vale a mais baixa
    M.forEach(function (m) { m.b += m.s || 0; });
    var A = M.filter(function (m) { var b = m.b; return m.y0 > 0 && m.y1 < b - hx * 0.24 && m.y1 > b - hx * 1.7 && m.x1 - m.x0 < hx * 1.4 && m.y1 - m.y0 < hx * 1.4 && m.n > hx * 0.25; }).sort(function (a, b) { return a.x0 - b.x0; });
    var G = []; A.forEach(function (m) { var u = G[G.length - 1]; if (u && m.x0 - u.x1 < hx * (m.x1 - m.x0 < hx * 0.35 && u.x1 - u.x0 < hx * 0.35 && m.h > hx * 0.6 ? 0.65 : 0.45) && Math.min(u.y1, m.y1) - Math.max(u.y0, m.y0) > -hx * 0.3) { u.x1 = Math.max(u.x1, m.x1); u.y0 = Math.min(u.y0, m.y0); u.y1 = Math.max(u.y1, m.y1); u.n += m.n; u.q++; if (m.h > u.alt) { u.alt = m.h; u.m = m; } } else G.push({ x0: m.x0, x1: m.x1, y0: m.y0, y1: m.y1, b: m.b, n: m.n, alt: m.h, m: m, q: 1 }); });
    G.forEach(function (u) { var h = u.y1 - u.y0 + 1; if (h < hx * 0.5 || h > hx * 1.4 || u.alt < hx * 0.42 && !(u.q > 2 && h > hx * 0.7 && u.n > hx * hx * 0.2) || u.y1 > u.b - hx * 0.24) return;
      // alto de letra partida: a parte de baixo está logo ali
      if (M.some(function (m) { return m.y0 > u.y0 + 2 && m.y1 > u.b - hx * 0.2 && m.h > hx * 0.3 && Math.min(m.x1, u.x1) - Math.max(m.x0, u.x0) > (u.x1 - u.x0) * 0.5; })) return;
      // o "?" e o "!" têm o ponto bem debaixo do traço
      if (M.some(function (m) { var c = (m.x0 + m.x1) / 2, a = u.m, larg = a.x1 - a.x0; return m.y0 > a.y1 && m.y1 > u.b - hx * 0.2 && m.y1 < u.b + hx * 0.2 && m.n > hx * hx * 0.018 && m.y1 - m.y0 < hx * 0.4 && m.x1 - m.x0 < hx * 0.45 && c > a.x0 - larg * 0.12 && c < a.x1 - larg * 0.12; })) return;
      out.push({ x0: x0 + u.x0, x1: x0 + u.x1, y0: topo + u.y0, y1: topo + u.y1, hx: hx, n: u.n / hx / hx, alt: u.alt / hx }); });
  });
  // a divisa entre dois trechos pode cair no meio da chamada ("3" num, "9" no outro): junta
  var o = []; out.sort(function (a, b) { return a.x0 - b.x0; }).forEach(function (q) { var u = o[o.length - 1]; if (u && q.x0 - u.x1 < hx * 0.45) { u.x1 = Math.max(u.x1, q.x1); u.y0 = Math.min(u.y0, q.y0); u.y1 = Math.max(u.y1, q.y1); u.n = Math.max(u.n, q.n); u.alt = Math.max(u.alt, q.alt); } else o.push(q); });
  return o.filter(function (q) { return q.x1 - q.x0 > hx * 0.1 && q.x1 - q.x0 < hx * 2.2; });
}
function recortarNota(g, W, H, q) {
  var h = q.y1 - q.y0 + 1, e = h / 28, m = h * 0.3, x0 = q.x0 - m, w = Math.max(16, Math.round((q.x1 - q.x0 + 1 + 2 * m) / e)), topo = (q.y0 + q.y1 + 1) / 2 - 24 * e, out = new Uint8Array(w * ALT).fill(255);
  for (var j = 0; j < ALT; j++) for (var i = 0; i < w; i++) {
    var x = x0 + (i + 0.5) * e - 0.5, y = topo + (j + 0.5) * e - 0.5, a = Math.floor(x), b = Math.floor(y); if (a < 0 || b < 0 || a >= W - 1 || b >= H - 1 || y < q.y0 - 2 || y > q.y1 + 2 || x < q.x0 - 2 || x > q.x1 + 2) continue;   // em volta fica branco: a letra vizinha não entra
    var u = x - a, v = y - b, k = b * W + a; out[j * w + i] = (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + W] * (1 - u) + g[k + W + 1] * u) * v;
  }
  return { px: out, w: w };
}
function altas(g, W, H, linhas, trs) {
  var por = {}, out = []; trs.forEach(function (t) { (por[t.li] = por[t.li] || []).push(t); });
  linhas.forEach(function (l, li) { if (!por[li]) return; l.vista = 1; marcasNoAlto(g, W, H, l, por[li]).slice(0, 30).forEach(function (q) { q.li = li; out.push(q); }); });
  return out;
}
// O que cada marca do alto diz, antes de ler as palavras: número lido com firmeza vai para a chamada que o primeiro leitor já tinha achado, ou cria a que ele
// não viu; e essas letras saem da leitura da linha, para não grudarem na palavra ("coletiva21,")
function chamadas(linhas, qs, lidos) {
  var mud = 0, L = {};
  qs.forEach(function (q, k) {
    var r = lidos[k]; if (!r || !r.l) return; var c = 1, t = r.l.map(function (x) { if (/[\dlI|]/.test(x.t)) c = Math.min(c, x.c); return x.t; }).join(''); if (/^\W*[\dlI|]{2,3}\W*$/.test(t) && /\d/.test(t)) t = t.replace(/[lI|]/g, '1'); var m = /^[.,;:"'“”‘’*() ]{0,3}([1-9]\d{0,2})[^\dA-Za-zÀ-ÿ]{0,2}$/.exec(t), v = /^([1-9]\d?)(?:[,.;–-][1-9]\d?){1,4}$/.exec(t);   // "1,2" e "5,9,10": citação por número
    q.t = t; q.d = m && c > 0.6 ? m[1] : v && c > 0.9 ? v[1] : ''; q.c = c * 100; if (v && !m && q.d) q.v = t.replace(/[.;]/g, ','); (L[q.li] = L[q.li] || []).push(q);
  });
  // chamada nova só entra acompanhada: a mesma folha tem o rodapé com esse número, ou a chamada anterior ou a seguinte. Sozinha, quase sempre era aspa reta
  // ("alternative" lido "alternative11"), sujeira de xerox ou acento da linha de baixo
  var K = []; qs.forEach(function (q) { if (q.d && q.c > 99.5 && q.alt >= 0.66) K.push({ n: +q.d, q: q }); });
  linhas.forEach(function (l) { l.p.forEach(function (w) { if (w.nota && w.num != null && w.c >= 90) K.push({ n: +w.num }); }); });
  // ANTES: "qualitativas.21" perdia a nota se o "21" do rodapé tinha sido lido como número comum. AGORA: número que abre uma linha miúda no pé também serve de prova
  var hs = linhas.map(function (l) { return l.hx; }).sort(function (a, b) { return a - b; }), hm = hs[hs.length >> 1] || 0, pes = [];
  linhas.forEach(function (l) { var w = l.p[0], z = l.p[1], m = w && z && !w.nota && l.p.length > 3 && w.c >= 40 && l.hx < hm * 0.97 && /^(\d{1,3})[.,]?$/.exec(w.t); if (m && +m[1]) pes.push({ n: +m[1], ok: w.c >= 85 && l.hx < hm * 0.95 && /^["“(]?[A-ZÀ-Þ]/.test(z.t) }); });
  pes.forEach(function (p, k) { if (p.ok || pes.some(function (o, q) { return o.n - p.n === (q > k ? 1 : -1); })) K.push({ n: p.n, pe: 1 }); });   // "8." "9." "10,": em sequência, uma confirma a outra
  linhas.forEach(function (l) { l.K = K; });
  // aspa de máquina de escrever, ampliada, sai "10", "11" ou "12": uma não serve de prova para a outra
  function apoio(q, igual) { var dz = +q.d > 9 && +q.d < 13; return K.some(function (k) { return !(dz && k.q && k.n > 9 && k.n < 13) && !(dz && k.pe && (+q.d === 11 || k.n !== +q.d)) && k.q !== q && (Math.abs(k.n - q.d) === 1 || k.n === +q.d && +q.d !== 11 && (igual || !k.q || k.q.li !== q.li)); }); }
  linhas.forEach(function (l, li) {
    var A = L[li] || [], hx = l.hx, tira = [];
    // o "?" de verdade tem o ponto na linha: não flutua. ANTES: "avaliáveis? Os" perdia a interrogação, tomada por chamada de número ilegível
    if (l.vista) for (var i = l.p.length - 1; i > 0; i--) { var w = l.p[i], a = l.p[i - 1]; if (w.nota && !w.comeco && /^[?!]$/.test(w.antes || '') && !a.nota && /[A-Za-zÀ-ÿ\d)”"]$/.test(a.t) && !A.some(function (q) { return q.d && q.c > 95 && q.x0 < w.b.x1 + 2 && q.x1 > w.b.x0 - 2; })) { a.t += w.antes; a.b.x1 = Math.max(a.b.x1, w.b.x1); w.fora = 1; mud++; } }
    delete l.vista;
    A.forEach(function (q) { if (!q.d) return; var alvo = null, ant = null, dep = null;
      l.p.forEach(function (w) { if (w.nota && Math.min(w.b.x1, q.x1) - Math.max(w.b.x0, q.x0) > -hx * 0.25) alvo = alvo || w; else if (!w.nota && w.b.x0 < q.x0 - hx * 0.2) ant = w; else if (!w.nota && !dep) dep = w; });
      var lixo = l.p.filter(function (w) { return !w.nota && w.t.length < 5 && (w.b.x0 > q.x0 - hx * 0.35 && w.b.x1 < q.x1 + hx * 0.45 && (w.c < 85 || !/[A-Za-zÀ-ÿ]/.test(w.t)) || w.c < 70 && w.b.x0 < q.x1 && w.b.x1 > q.x0 && w.b.x1 - w.b.x0 < q.x1 - q.x0 + hx * 1.1); })[0], num = +q.d, feito = '';
      // "autóctones.*", "tradições”.“*": o asterisco e as aspas que abrem no fim da palavra eram a chamada
      function limpa(w) { if (!w || w.nota) return; var nu = w.t.replace(/([.,;:])[*°º?!“‘]{1,3}$/, '$1').replace(/([A-Za-zÀ-ÿ”"’)\]])[*°º“‘]{1,2}([.,;:]?)$/, '$1$2'); if (nu !== w.t && miolo(nu)) { w.t1 = w.t; w.t = nu; } }
      function vira(w, comeco) { w.t1 = w.antes = w.t; w.nota = true; w.comeco = comeco; w.num = num; w.t = w.lido = q.d; w.c = Math.round(q.c); mud++; }
      if (alvo && alvo.antes === '?' && q.c < 95) return;
      if (alvo && alvo.num == null && /^["“”]+$/.test(alvo.antes || '') && +q.d > 9 && +q.d < 13 && !apoio(q)) return;   // era aspa mesmo ("local.\"")
      if (alvo) { if (alvo.num !== num) { if (q.c > 85 || alvo.num == null) { alvo.num = num; alvo.t = alvo.lido = q.d; alvo.c = Math.max(alvo.c, Math.round(q.c)); mud++; } else numeroDaNota(alvo, q.d, q.c, hx, q.x1 - q.x0); } feito = 'alvo'; }
      else if (lixo && q.c > 80 && q.alt >= 0.5 && (q.alt < 1.15 || !/^\d+$/.test(lixo.t)) && apoio(q, true) && (ant === lixo || !ant || q.x0 - ant.b.x1 < hx)) { var k = l.p.indexOf(lixo), pt = /[.,;:)]$/.exec(lixo.t); if (k && pt && !l.p[k - 1].nota && !/[.,;:]$/.test(l.p[k - 1].t)) l.p[k - 1].t += pt[0]; vira(lixo, k === 0); feito = 'lixo'; }
      else if (dep && dep.b.x0 < q.x1) return;   // é o começo da palavra seguinte ("1997" de tinta falhada), não chamada
      else if (ant && q.c > 99.5 && q.alt >= 0.66 && q.alt < 1.25 && !/^[(\[].{1,2}[)\]]$/.test(ant.t) && apoio(q) && q.x0 - ant.b.x1 < hx * 0.8 && !ant.nn) {
        // número grudado na palavra pelo primeiro leitor também ("coletiva21,", "19202")
        var g1 = new RegExp('^(.*(?:[A-Za-zÀ-ÿ]{2}|[)\\]”"\'’.,;:!?]|(?:1[5-9]|20)\\d\\d))' + q.d + '([.,;:)]?)$').exec(ant.t), nu = g1 ? g1[1] + g1[2] : ant.t;
        if (!g1 && q.x0 < ant.b.x1 - hx * 0.4 && ant.t.replace(/\D/g, '').indexOf(q.d) >= 0) return;   // algarismo da própria palavra ("2002).")
        if (q.d === '1' && q.x1 < ant.b.x1 + 2 && /[A-Za-zÀ-ÿ]$/.test(ant.t)) return;   // o "I" falhado do fim de "LIMONGI"
        if (g1 || /[A-Za-zÀ-ÿ]{2}|^[éÉ]$|[A-Za-zÀ-ÿ)\]”"’\d][.,;:!?)”"’]/.test(nu)) { if (g1) { ant.t1 = ant.t; ant.t = nu; }
          else if (q.x0 < ant.b.x1 + hx * 0.2) limpa(ant);
          ant.nn = { t: q.d, c: Math.round(q.c), b: { x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1 }, nota: true, comeco: false, num: num, lido: q.d, antes: '' }; mud++; feito = 'nova'; } }
      else if (q.c > 90 && !ant && apoio(q) && dep && dep.b.x0 - q.x1 < hx * 3 && /^["“‘(]?[A-ZÀ-Þ]/.test(dep.t)
        // a chamada do fim da linha ao lado (coluna vizinha) não é número desta nota
        && !linhas.some(function (o) { return o !== l && o.p.length > 1 && o.b.x0 < q.x0 && o.b.x1 > q.x0 - hx * 1.5 && o.b.y0 - hx < q.y1 && o.b.y1 > q.y0; })) {
        linhas.forEach(function (o) { var b = o.p[0].b; if (o !== l && o.p.length === 1 && Math.abs(b.x0 - q.x0) < hx * 0.4 && b.x1 < q.x1 + hx * 0.6 && b.y0 < q.y1 && b.y1 > q.y0) o.p[0].fora = 1; });   // o número lido sozinho, numa linha à parte
        (dep.vemAntes = dep.vemAntes || []).push({ t: q.d, c: Math.round(q.c), b: { x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1 }, nota: true, comeco: true, num: num, lido: q.d, antes: '' }); mud++; feito = 'comeco'; }
      if (feito) { var no = feito === 'alvo' ? alvo : feito === 'lixo' ? lixo : feito === 'nova' ? ant.nn : null; if (no && !no.comeco && q.c > 95) { no.firme = 1; if (q.v) no.varias = q.v; } }
      // "²³" lido "*" + "3" ou "2" + "26": o pedaço que sobra ao lado é do mesmo número
      if (feito === 'alvo' && q.c > 90) l.p.forEach(function (w, k) { if (w.nota || w.fora || w.t.length > 2 || /[A-Za-zÀ-ÿ]/.test(w.t) || w.b.x0 < q.x0 - hx * 0.35 || w.b.x1 > q.x1 + hx * 0.35 || w.b.y1 > q.y1 + hx * 0.4) return; w.fora = 1; mud++; if (k === 0 && l.p[1] === alvo) alvo.comeco = true; });
      if (feito === 'alvo' && !alvo.comeco && q.c > 90) limpa(l.p[l.p.indexOf(alvo) - 1]);
      if (feito) (l.tira = l.tira || []).push([q.x0 - 1, q.x1 + 1]);
      // o "6" de um "16", lido sozinho numa linha à parte: já está na chamada
      if (feito) linhas.forEach(function (o) { if (o !== l && o.p.length < 4) o.p.forEach(function (w) { if (!w.nota && /^\D?\d{1,3}\D?$/.test(w.t) && q.d.indexOf(w.t.replace(/\D/g, '')) >= 0 && w.b.x0 > q.x0 - hx * 0.3 && w.b.x1 < q.x1 + hx * 0.4 && w.b.y0 < q.y1 && w.b.y1 > q.y0) w.fora = 1; }); });
    });
  });
  return mud;
}
// saída do reconhecedor -> letras com a certeza de cada uma. ANTES: só a letra e a nota. AGORA: também onde ela está no recorte (x, de 0 a 1), e o que o
// reconhecedor achou possível em cada passo (as 4 melhores): com isso dá para perguntar a ele "e se for a palavra do outro leitor?"
function decifrar(d, passos, n, tab) {
  var out = [], ant = 0, alt = '', u, v4 = new Float32Array(passos * 4);
  for (var t = 0; t < passos; t++) {
    var m = 0, v = -1, tm = [0, 0, 0, 0], tv = [-1, -1, -1, -1];
    for (var c = 0; c < n; c++) { var q = d[t * n + c]; if (q <= tv[3]) continue; for (var k = 3; k > 0 && q > tv[k - 1]; k--) { tv[k] = tv[k - 1]; tm[k] = tm[k - 1]; } tv[k] = q; tm[k] = c; }
    m = tm[0]; v = tv[0]; for (k = 0; k < 4; k++) { alt += tm[k] ? tab[tm[k]] || VAZIO : VAZIO; v4[t * 4 + k] = tm[k] && !tab[tm[k]] ? 0 : tv[k]; }
    if (m && m !== ant) out.push({ t: tab[m], c: v, x: (t + 0.5) / passos, p: t }); else if (m && out.length && v > out[out.length - 1].c) { u = out[out.length - 1]; u.c = v; u.x = (t + 0.5) / passos; u.p = t; } ant = m;
  }
  return { l: out, p: passos, alt: alt, v: v4 };
}
function comum(s) { return s.replace(/[“”„«»]/g, '"').replace(/[‘’´`]/g, "'").replace(/[—–]/g, '-').replace(/ª|°/g, 'º'); }
// Separa o que foi relido pelas palavras do trecho. ANTES: só pela semelhança das letras. AGORA: também pelo lugar de cada letra na folha, que não deixa
// a leitura de uma palavra ir parar na vizinha, e guarda onde o segundo leitor viu espaço (palavra colada ou partida pelo primeiro)
// devolve por palavra { t, c, a, z (letras), junta: o segundo leitor não viu espaço antes dela }
function alinhar(pals, lido, t) {
  var letras = lido.l, A = [], hx = t.hx || 1, B = letras.map(function (x) { return comum(x.t); }), X = letras.map(function (x) { return t.x0 + x.x * t.w * t.e; });
  pals.forEach(function (p, k) {
    var s = p.nota ? '' : comum(p.t), n = s.length; if (k) A.push({ c: ' ', k: -1, x: (pals[k - 1].b.x1 + p.b.x0) / 2 });
    for (var i = 0; i < n; i++) A.push({ c: s[i], k: k, x: p.b.x0 + (p.b.x1 - p.b.x0) * (i + 0.5) / n });
  });
  var n = A.length, m = B.length, D = [], i, j; for (i = 0; i <= n; i++) { D[i] = new Float32Array(m + 1); D[i][0] = i; } for (j = 0; j <= m; j++) D[0][j] = j;
  var sA = A.map(function (a) { return sem(a.c).toLowerCase(); }), sB = B.map(function (b) { return sem(b).toLowerCase(); });
  function troca(i, j) { var a = A[i].c, b = B[j], v = a === b ? 0 : a === ' ' || b === ' ' ? 1.6 : sA[i] === sB[j] ? 0.4 : 1.1, d = Math.abs(A[i].x - X[j]) / hx; return v + (d > 1.2 ? Math.min(1.5, (d - 1.2) * 0.5) : 0); }
  for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + troca(i - 1, j - 1));
  var dono = new Array(m).fill(-1), par = new Array(m).fill(-1); i = n; j = m;
  while (i > 0 || j > 0) {
    if (i && j && Math.abs(D[i][j] - D[i - 1][j - 1] - troca(i - 1, j - 1)) < 1e-3) { dono[j - 1] = A[i - 1].k; par[j - 1] = i - 1; i--; j--; }
    else if (j && Math.abs(D[i][j] - D[i][j - 1] - 1) < 1e-3) { dono[j - 1] = -2; j--; }
    else i--;
  }
  // letra que só o segundo viu: fica com a palavra em cuja caixa ela está; no branco, com a mais próxima
  // palavra inteira longe de todas as caixas: o primeiro leitor pulou essa palavra
  var mais = [];
  for (j = 0; j < m; j++) { if (dono[j] !== -2 || letras[j].t === ' ' || j && letras[j - 1].t !== ' ') continue; var f = j; while (f + 1 < m && letras[f + 1].t !== ' ' && dono[f + 1] === -2) f++;
    if (f + 1 < m && letras[f + 1].t !== ' ') { j = f; continue; } var meia = hx * 0.45, xa = X[j] - meia, xb = X[f] + meia, bate = 0, dep = -1; pals.forEach(function (p, k) { bate = Math.max(bate, Math.min(p.b.x1, xb) - Math.max(p.b.x0, xa)); if ((p.b.x0 + p.b.x1) / 2 < (xa + xb) / 2) dep = k; });
    if (bate < (xb - xa) * 0.35) { var s2 = '', c2 = 1; for (var g = j; g <= f; g++) { s2 += letras[g].t; c2 = Math.min(c2, letras[g].c); dono[g] = -3; } mais.push({ t: s2, c: c2 * 100, x0: xa, x1: xb, dep: dep, a: j, z: f }); }
    j = f; }
  for (j = 0; j < m; j++) if (dono[j] === -2 && letras[j].t !== ' ') { var bd = 1e9, bk = -1; pals.forEach(function (p, k) { if (p.nota) return; var d = Math.max(p.b.x0 - X[j], X[j] - p.b.x1, 0); if (d < bd - 0.01) { bd = d; bk = k; } }); dono[j] = bk; }
  // a ordem nunca volta atrás
  var u = -1; for (j = 0; j < m; j++) if (dono[j] >= 0) { if (dono[j] < u) dono[j] = u; u = dono[j]; }
  var R = pals.map(function (p, k) {
    var a = dono.indexOf(k), z = dono.lastIndexOf(k); if (a < 0) return { t: '', c: 0, a: -1, z: -1 };
    var s = '', c = 1; for (var q = a; q <= z; q++) { s += letras[q].t; c = Math.min(c, letras[q].c); }
    return { t: s, c: c * 100, a: a, z: z };
  });
  R.forEach(function (r, k) { if (r.a < 0 || !k) return; for (var q = k - 1; q >= 0 && R[q].a < 0; ) q--; if (q === k - 1) r.junta = R[q].a >= 0 && letras.slice(R[q].z + 1, r.a).every(function (x) { return x.t !== ' '; }); });
  R.mais = mais; return R;
}
// Quanto o segundo leitor aceita que as letras a..z sejam o texto s (logaritmo da probabilidade). Com isso se pergunta a ele pela palavra do primeiro:
// às vezes ele prefere outra só por um fio, às vezes a descarta de todo
function chance(lido, a, z, s) {
  var L = lido.l, ini = a ? L[a - 1].p + 1 : Math.max(0, L[a].p - 6), fim = z + 1 < L.length ? L[z + 1].p : Math.min(lido.p, L[z].p + 7), n = s.length, i, t, k;
  var cs = comum(s), q = []; for (i = 0; i < 2 * n + 1; i++) q[i] = i === 0 ? 1 : 0; var lg = 0;
  for (t = ini; t < fim; t++) {
    var o = [], r = 1, vz = 0; for (k = 0; k < 4; k++) { o.push(comum(lido.alt[t * 4 + k])); r -= lido.v[t * 4 + k]; } r = Math.max(r, 0) / 170 + 1e-6;
    for (k = 0; k < 4; k++) if (o[k] === VAZIO) vz = lido.v[t * 4 + k];
    var g = new Array(2 * n + 1), soma = 0;
    for (i = 0; i < 2 * n + 1; i++) {
      var p; if (i % 2 === 0) p = Math.max(vz, r); else { p = r; for (k = 0; k < 4; k++) if (o[k] === cs[(i - 1) / 2]) p += lido.v[t * 4 + k]; }
      var e = q[i] + (i ? q[i - 1] : 0) + (i > 1 && i % 2 && cs[(i - 1) / 2] !== cs[(i - 3) / 2] ? q[i - 2] : 0); g[i] = e * p; soma += g[i];
    }
    if (!(soma > 0)) return -99; for (i = 0; i < g.length; i++) g[i] /= soma; lg += Math.log(soma); q = g;
  }
  return lg + Math.log(Math.max(1e-30, q[2 * n] + (n ? q[2 * n - 1] : 0)));
}
var ANO = /^(?:1[5-9]|20)\d\d$/, SOBE = { '¹': '1', '²': '2', '³': '3', '⁰': '0' };
// algarismo romano lido como número ("111." por "III."): os dois leitores juntos dizem quantos traços há
function romano(T, P) {
  var RE = /^([(“"]*)([1IlL!|\]\[H]+)((?:\.\d{1,2})?)([.,;:)”"]*)$/, a = RE.exec(T.replace(/ /g, '')), b = RE.exec(P.replace(/ /g, '')); if (!a || !b || b[2].indexOf('I') < 0 && !/^[1Il]*[\]\[|!]+$/.test(a[2])) return null;
  function n(s) { return s.replace(/H/g, '11').length; } var k = Math.max(n(a[2]), n(b[2])); return k > 3 ? null : a[1] + 'III'.slice(0, k) + (b[3] || a[3]) + a[4];
}
// ANTES: "século XVIII" em versalete saía "século xvi": os traços do fim se encostam pelas serifas e os leitores contam de menos (o erro não dá para notar lendo). AGORA: depois de "século",
// os traços de pé são contados na imagem, no meio da altura da letra, e o número sai em maiúsculas; "século 11" em algarismos fica
var ROMANOS = 'I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI'.split(' ');
function seculos(ls, g, W, H) {
  var n = 0; ls.forEach(function (l, il) { l.p.forEach(function (w, i) {
    var a = /^([(“"]*)([xviXVI1lÍíìÌ|!]{1,6})([.,;:!?)”"’\]]*)$/.exec(w.t); if (!a || w.nota || /^\d+$/.test(a[2])) return; var q = l.p[i - 1] || (ls[il - 1] && !i ? ls[il - 1].p[ls[il - 1].p.length - 1] : null), z = q && /^(?:e|a|y|ou|and|ao?|até|o|al)$/.test(q.t) ? l.p[i - 2] : null;
    if (!q || !(/^[(“"]*(?:s[ée]c(?:ulos?|s?\.)|siglos?)$/i.test(q.t) || z && z.sec || q.sec && /,$/.test(q.t))) return;
    var t = a[2].toUpperCase().replace(/[1LÍÌ|!]/g, 'I'), pe = w.b.y1, h = 0, x0 = Math.max(0, Math.round(w.b.x0) - 1), x1 = Math.min(W, Math.round(w.b.x1) + 1), y, x, L = [], r = [];
    for (y = Math.max(0, Math.round(w.b.y0) - 1); y < Math.min(H, w.b.y1 + 1); y++) { var c = 0; for (x = x0; x < x1; x++) if (g[y * W + x] < 128) c++; L.push(c); }
    var mx = Math.max.apply(null, L), de = 0, ate = L.length - 1; while (de < ate && L[de] < mx * 0.3) de++; while (ate > de && L[ate] < mx * 0.3) ate--; h = ate - de + 1; de += Math.max(0, Math.round(w.b.y0) - 1); if (h < 8) return;
    // traço de pé: a mesma mancha estreita, na mesma coluna, do terço de cima ao de baixo da letra
    var faixas = [0.3, 0.4, 0.5, 0.6, 0.7].map(function (f) { y = Math.round(de + h * f); var o = [], ini = -1; for (x = x0; x <= x1; x++) { var tinta = x < x1 && g[y * W + x] < 128; if (tinta && ini < 0) ini = x; if (!tinta && ini >= 0) { o.push([(ini + x - 1) / 2, x - ini]); ini = -1; } } return o; });
    faixas[2].forEach(function (m) { if (m[1] > h * 0.4) { r.push(0); return; } var px = faixas.map(function (o) { var b = null; o.forEach(function (k) { if (Math.abs(k[0] - m[0]) < h * 0.13 && (!b || Math.abs(k[0] - m[0]) < Math.abs(b[0] - m[0]))) b = k; }); return b; }); r.push(px.every(Boolean) && Math.abs(px[4][0] - px[0][0]) < h * 0.1 ? 1 : 0); });
    var fim = 0; while (fim < r.length && r[r.length - 1 - fim]) fim++; var base = t.replace(/I+$/, ''), k = t.length - base.length; if (base && /[XV]$/.test(base) && fim > k && fim < 4 && ROMANOS.indexOf(base + 'III'.slice(0, fim)) >= 0) t = base + 'III'.slice(0, fim);
    if (ROMANOS.indexOf(t) < 0) return; w.sec = 1; if (a[1] + t + a[3] !== w.t) { w.t = a[1] + t + a[3]; n++; } w.c = Math.max(w.c, 92); delete w.dv; }); });
  ls.forEach(function (l) { l.p.forEach(function (w) { delete w.sec; }); }); return n;
}
function diferenca(a, b) { var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j; for (i = 1; i <= a.length; i++) { var c = [i]; for (j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length] / Math.max(a.length, b.length, 1); }
function sem(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

/* Quanto vale a palavra do segundo leitor contra a do primeiro, de 0 a 1. ANTES: uma escada de cortes escolhidos à mão. AGORA: cada sinal pesa o que valeu
   em milhares de desacordos com a resposta conhecida: o quanto o segundo descarta a palavra do primeiro (dif), a nota de cada um, se as palavras existem e o
   quanto são comuns, e se os dois vêm concordando no resto do trecho (agr) */
var PESOS = [-2.19, 1.11, 1.52, -1.34, -1.65, 0.97, 0.80, -0.91, -0.31, 0.65, 2.58, 0.00, 0.23, 0.00, 0.30, -1.36, 0.12, 1.35, -0.67, 0.14];
function sinais(w, r, mt, mp, dif, agr, dic, solta) {
  var kt = 0.5, kp = 0.5, df = 0, fr = dic && /-$/.test(w.t) || solta; if (dic) { df = fr ? 0 : (Math.max(-9, dic.f(mp.toLowerCase())) - Math.max(-9, dic.f(mt.toLowerCase()))) / 5; kt = fr ? 0.5 : +conhecida(mt, dic.conhece); kp = fr ? 0.5 : +conhecida(mp, dic.conhece); }
  var a = sem(mt), b = sem(mp), acento = mt !== mp && a === b, caixa = !acento && a.toLowerCase() === b.toLowerCase(), num = /\d/.test(mt + mp);
  return [1, Math.min(dif, 25) / 10, Math.min(1, dif / 3), w.c / 100, Math.max(0, w.c - 88) / 8, r.c / 100, +(r.c > 97), +(r.c < 60), kt, kp, df, +!dic, +acento, +caixa, +num, Math.abs(mt.length - mp.length) / 3, +(mt.length <= 2), agr, kt === 1 && kp === 0 ? 1 : 0, b.indexOf(a) >= 0 || a.indexOf(b) >= 0 ? 1 : 0];
}
function voto(x) { var s = 0; for (var i = 0; i < x.length; i++) s += x[i] * PESOS[i]; return 1 / (1 + Math.exp(-s)); }

/* Decide entre as duas leituras. Devolve { t: texto, c: nota, dv: a outra leitura, quando só a pessoa pode dizer }.
   q: { lido, a, z } onde a leitura está; agr: concordância no resto do trecho; solta: pode ser metade de palavra partida na linha */
// a palavra sem as marcas da escrita antiga ("funcção", "accordo", "Brazil"): se só elas mudam, é o livro que escreve assim, e não erro de leitura
function grafia(t) { return sem(t).toLowerCase().replace(/ph/g, 'f').replace(/([trc])h/g, '$1').replace(/y/g, 'i').replace(/z/g, 's').replace(/[cp]([tcç])/g, '$1').replace(/mn/g, 'n').replace(/(.)\1/g, '$1'); }
// versalete lido com maiúscula e minúscula de mesmo desenho: "STRAUss", "MARx"
function versal(m) { return m.replace(/[A-ZÀ-Þ][A-ZÀ-Þa-zà-ÿ]{3,}/g, function (p) { var M = p.replace(/[^A-ZÀ-Þ]/g, '').length; return M > 2 && !/^Mc|[A-Z]s$/.test(p) && M > p.length / 2 && !/[^A-ZÀ-Þcosuvwxz]/.test(p) ? p.toUpperCase() : p; }); }
function fundir(w, r, dic, x) {
  var T = w.t, P = r.t, mt = miolo(T), mp = miolo(P), sus = x.q;
  if (/\$/.test(T) && T.replace('$', '§') === P && r.c > 60 || P === '§' && r.c > 97 && /^[8$S&]$/.test(T) && /^\d/.test(x.dep || '') || P === '•' && T.length < 3 && r.c > 95) return { t: P, c: 95 };   // "$ 1º" por "§ 1º"; marca de lista lida como "e"
  if (/^\[[.,…·-]{0,4}\][.,;:]*$/.test(P) && r.c > 60) return { t: P.replace(/^[^\]]*\]/, '[...]'), c: 90 };   // corte de citação: "[...]" lido "[]" por um e "E]" pelo outro
  // iniciais de nome que o primeiro não leu ("RS;" sem certeza nenhuma, e o segundo "B. S.:")
  if (w.c < 35 && r.c > 80 && /^(?:[A-ZÀ-Þ]\. ?){1,4}[.,;:]?$/.test(P) && /^\W?[A-ZÀ-Þ]{1,3}\W*$/.test(T)) return { t: P.replace(/:$/, ';'), c: 80, dv: T };
  if (!mp) return !sus || /\d/.test(mt) ? { t: T, c: w.c } : null;
  var es = estranho(T); if (es && r.c > 60 && !estranho(P) && diferenca(sem(mt).toLowerCase(), sem(mp).toLowerCase()) <= 0.5) {   // o outro leitor viu uma palavra limpa
    var qs = PONTA.exec(T), RUIM = /[¢¥®£©§{}|\\\[\]]/g; return { t: (/^\(/.test(P) ? qs[1].replace(/[{\[]/g, '(') : qs[1]).replace(RUIM, '') + mp + (/\)[.,;:]*$/.test(P) ? qs[3].replace(/[}\]]/g, ')') : qs[3]).replace(RUIM, ''), c: 92 }; }
  var q = PONTA.exec(T), qp = PONTA.exec(P), igual = comum(mt) === comum(mp);
  function lk(t) { return r.dois ? 0 : chance(x.lido, r.a, r.z, t); }
  // letra falhada engana os dois ("altemativa", "leriados"). Palavra que não existe, e em que o primeiro já tinha dúvida, continua em dúvida quando a palavra certa também cabe
  // no que o segundo viu; se não cabe ("funcção", "accordo"), é a grafia do livro mesmo
  if (igual && /^n[o0]$/i.test(mt) && /\d/.test(x.dep || '')) return { t: T, c: w.c, sim: 1 };   // "NO 20.215": pode ser "Nº"
  if (igual) { var ce = '', dc = 0; if (dic && dic.corrigir && w.c < 90 && r.a >= 0 && !r.dois && /^[A-Za-zÀ-ÿ]{4,}(-[a-z]{1,4})?$/.test(mt) && !conhecida(mt, dic.conhece)) { var enc = mt.split('-'); ce = dic.corrigir(enc[0], Math.min(w.c, 79)).t; if (ce !== enc[0] && /^[A-Za-zÀ-ÿ]+$/.test(ce)) { if (enc[1]) ce += '-' + enc[1]; dc = lk(qp[1] + ce + qp[3]) - lk(P); } else ce = ''; }
    if (!ce && dic && dic.vizinho && w.c < 50 && /^[a-zà-ÿ]{8,}$/.test(mt) && !conhecida(mt, dic.conhece)) { ce = dic.vizinho(mt) || ''; if (ce && grafia(ce) !== grafia(mt)) return { t: qp[1] + ce + qp[3], c: w.c }; ce = ''; }   // "sciertific"
    if (ce && dc > (sem(ce) === sem(mt) ? -2.5 : grafia(ce) === grafia(mt) ? 0 : w.c < 35 ? -30 : w.c < 80 ? -10 : -6)) return { t: pontas(q, qp, mt, r, lk), c: Math.min(w.c, 79) };
    var tt = pontas(q, qp, mt, r, lk), mp_ = comum(q[1] + q[3]) === comum(qp[1] + qp[3]);   // só a letra concorda, a pontuação não: a certeza da vírgula continua a do primeiro
    return { t: tt, c: Math.max(w.c, r.c > 60 ? mp_ ? 98 : 92 : w.c), sim: 1 }; }
  if (!mt) return w.c < 90 && r.c > 60 && /^[aeoéà]$/i.test(P) ? { t: P, c: 80 } : { t: T, c: w.c };   // só sinais numa leitura ("€"), letra na outra ("e")
  if (/[\/\\|]/.test(q[1]) && w.c < 80) q[1] = q[1].replace(/[\/\\|]/g, '');   // itálico lido com barra na frente: "/aru"
  function com(m, c, dv) { if (dic && dic.lg === 'en' && /^[a-zñ]/.test(m) && sem(m) !== m && !/[äöü]/.test(m) && !conhecida(m, dic.conhece) && conhecida(sem(m), dic.conhece)) m = sem(m); return { t: q[1] + versal(m) + q[3], c: c, dv: dv }; }
  var dif = r.a < 0 ? 0 : lk(P) - lk(qp[1] + mt + qp[3]), v = voto(sinais(w, r, mt, mp, dif, x.agr, dic, x.solta)), k;
  // palavras que um viu coladas e o outro não
  if (comum(mp.replace(/ /g, '')) === comum(mt)) {
    if (/^\d{1,3} \d{1,2}$/.test(mp)) return dif > 3 && r.c > 80 ? com(mp.replace(' ', ','), 60, T) : { t: T, c: Math.min(w.c, 80), dv: mp.replace(' ', ',') };   // "801 6" / "8016": a vírgula miúda que nenhum dos dois leu
    var pt = mp.split(' '), todas = dic && pt.every(function (y) { return miolo(y).length < 2 ? /^[aeoéàyI]$/.test(miolo(y)) || !miolo(y) : conhecida(miolo(y), dic.conhece); });
    return !(dic && conhecida(mt, dic.conhece)) && (todas ? dif > 1.5 && r.c > 50 : dif > 5 && r.c > 90) ? com(mp, 92) : { t: T, c: w.c };
  }
  // endereço de internet. ANTES: o fim que o primeiro não viu ("…/uploads/2017" e o segundo "…/uploads/2017_cervi_mq_vol1.pdf>.") ficava de fora, e o que ele leu sem certeza nenhuma sumia
  // com a linha. AGORA: vale o do segundo quando continua o do primeiro, ou quando o primeiro não tem certeza
  if (/\S\/\S+\/\S|:\/\//.test(T) && /\S\/\S+\/\S|:\/\//.test(P) && !/ /.test(P)) { var ut = comum(T).toLowerCase().replace(/[^a-z\d]+/g, ''), up = comum(P).toLowerCase().replace(/[^a-z\d]+/g, '');
    if (r.c > 85 && up.length > ut.length + 3 && ut.length > 11 && up.indexOf(ut) === 0) return { t: P, c: 90 }; if (w.c < 35 && r.c > 40 && up.length > ut.length * 0.7) return { t: P, c: 60, dv: T }; }
  if (/\d/.test(mt) || /\d/.test(mp)) {
    if (/^\d+%/.test(T) && !/\d/.test(mp)) return { t: T, c: Math.max(w.c, 85) };   // "41%" / "Ali%"
    if (/^[A-Za-z]\d$/.test(mt) && !/\d/.test(mp)) return { t: T, c: w.c };   // "a2" / "ag": variável com índice
    if (/^[A-Za-zÀ-ÿ]{2}$/.test(mt) && w.c > 60 && mp.replace(/1/g, /l/.test(mt) ? 'l' : 'I') === mt) return { t: T, c: Math.max(w.c, 90) };   // "1n" por "In", "1f" por "If"
    var ro = romano(T, P); if (ro) return ro === T ? { t: T, c: Math.max(w.c, 92) } : { t: ro, c: 92 };
    if (/^[IVXLC]+$/.test(mt) && mp.replace(/1/g, 'I') === mt) return { t: T, c: Math.max(w.c, 90) };   // "XI" / "X1"
    if (/^[oO]+$/.test(mt) && mp === '0') return sus ? com('o', 85) : { t: T, c: w.c };
    if (/^[A-Za-z]\d$/.test(mp) && mp[0] === mt && r.c > 90 && dif > 2) return { t: qp[1] + mp + qp[3], c: 88 };   // variável com índice: "t1", "x2"
    if (!/\d/.test(mt) && mp.replace(/\d{1,3}$/, '') === mt) return { t: T, c: Math.max(w.c, 85) };   // número grudado que o primeiro não viu: não entra na palavra
    if (!/\d/.test(mt) && mt.length > 2 && dic && conhecida(mt, dic.conhece) && mp.replace(/1/g, 'l').replace(/0/g, 'o').replace(/5/g, 's').toLowerCase() === mt.toLowerCase().replace(/i/g, function (x, k) { return mp[k] === '1' ? 'l' : x; })) return { t: T, c: Math.max(w.c, 92) };   // "BRASI1"
    if (/^\d+[ºª]$/.test(mt) && /^\d+$/.test(mp) && mp.length === mt.length) return { t: T, c: w.c };   // "4º" / "49"
    if (/ /.test(mp) || Math.abs(mp.length - mt.length) > (/-/.test(mt) ? 4 : 2)) return { t: T, c: Math.min(w.c, 70), dv: P };
    // letra no meio de número ("l3", "O4") de um lado só: vale o número limpo
    var lt = /^[\d.,:\/ºª-]+$/.test(mt), lp = /^[\d.,:\/ºª-]+$/.test(mp);
    if (mt.replace(/\D/g, '') === mp.replace(/\D/g, '') && lt && lp) return dif > 5 || dif > 2.5 && r.c > 90 ? com(mp, 88) : { t: T, c: w.c };   // só a pontuação muda: "463" / "46,3"
    if (lt !== lp && !(lt && dic && conhecida(mp, dic.conhece) && v > 0.7)) return lp ? com(mp, 75, T) : { t: T, c: Math.min(w.c, 75), dv: P };
    var dt = mt.replace(/\D/g, ''), dp = mp.replace(/\D/g, ''); if (lt && lp && w.c >= 75 && dt.length > 2 && dp.length > 2 && diferenca(dt, dp) > 0.6) return { t: T, c: Math.min(w.c, 85) };   // número da linha de cima, na tabela
    if (lt && lp && w.c >= 75 && dp.length > 1 && dt.length > dp.length && dt.indexOf(dp) >= 0 && (/\d[-–]\d/.test(mt) || /^\d{4}$/.test(dt)) && !/\d{4}[-–]\d{5}/.test(mt)) return { t: T, c: Math.min(w.c, 88) };   // "359-366" / "359": o segundo parou no meio do número
    k = 0; dp.split('').forEach(function (x) { if (x === dt[k]) k++; });
    if (dt && lt && dp.length > dt.length && k === dt.length) {   // a primeira pulou um algarismo: "134" por "1934"
      q[1] = q[1].replace(/\//g, ''); q[3] = q[3].replace(/\//g, '');
      if (r.c > 50 && dp.length === 4 && ANO.test(dp)) return com(mp, r.c > 80 ? 90 : 60, r.c > 80 ? '' : T); if (r.c > 70) return com(mp, 60, T); }
    return v > 0.6 ? com(mp, v > 0.95 ? 88 : 60, v > 0.95 ? '' : T) : { t: T, c: Math.min(w.c, v > 0.2 ? 60 : 85), dv: v > 0.2 ? P : '' };
  }
  if (mt.replace(/[^A-Za-zÀ-ÿ]/g, '') === mp.replace(/[^A-Za-zÀ-ÿ]/g, '')) return dif > 5 && r.c > 90 ? com(mp, 90) : { t: T, c: Math.max(w.c, 88) };   // só um sinal no meio (";", "'")
  var kt = dic && conhecida(mt, dic.conhece), kp = dic && conhecida(mp, dic.conhece);
  if (mt.length > 2 && mt === mt.toUpperCase() && mp !== mp.toUpperCase() && mt === mp.toUpperCase() && /[a-zà-ÿ][A-ZÀ-Þ]|[A-ZÀ-Þ]{2}[a-zà-ÿ]/.test(mp)) return { t: T, c: Math.max(w.c, 92) };   // versalete: "STRAUSS" / "STRAUss"
  if (/^[IVXLC]{2,}$/.test(mt) && mp.toUpperCase() === mt) return { t: T, c: Math.max(w.c, 88) };   // "IV" / "Iv"
  // meio de frase, só a primeira letra muda de tamanho: vale a minúscula que o segundo viu ("if He Had replicated")
  if (mt.length > 1 && mt.toLowerCase() === mp && mt.slice(1) === mp.slice(1) && r.c > 60 && /[a-zà-ÿ],?$/.test(x.ant || '') && dif > -1) return com(mp, 92);
  if (mt.toLowerCase() === mp.toLowerCase()) return (dif > 3 || dif > 1.5 && w.c < 85) && (mt.length > 1 || w.c < 90) ? com(mp, 90) : { t: T, c: Math.max(w.c, 90) };   // maiúscula ("Índios" por "índios")
  if (mt.length === 1 && sem(mt) === sem(mp)) return r.c > 97 && dif > 6 ? com(mp, 90) : { t: T, c: Math.max(w.c, 88) };   // a / à: já conferido pela tinta acima da letra
  if (sem(mt) === sem(mp)) { // só acento: o segundo leitor perde acentos, quase nunca inventa
    var nt = (mt.normalize('NFD').match(/[\u0300-\u036f]/g) || []).length, np = (mp.normalize('NFD').match(/[\u0300-\u036f]/g) || []).length;
    if (dic && np > nt && mt.length < 3 && dic.conhece(mt) && !dic.conhece(mp)) return { t: T, c: Math.max(w.c, 88) };   // "Of" / "Ôf"
    // "título" / "titulo", "indígena" / "indigena": o segundo perde o acento da letra batida à máquina. Se a palavra quase só existe com ele, fica com ele; em texto de grafia antiga ("Policia"), não
    if (dic && dic.lg === 'pt' && np < nt && kt && mt.length > 3 && !x.velho && dic.f(mt.toLowerCase()) - dic.f(mp.toLowerCase()) > 1) return { t: T, c: Math.max(w.c, 88) };
    if (/[gq]ü[eéêií]/i.test(mp) && !/ü/i.test(mt) && r.c > 60) return com(mp, 95);   // grafia antiga: conseqüência
    if (kt && !kp && (np < nt || w.c > 50)) return { t: T, c: Math.max(w.c, 88) };   // "mandatäria": acento que a língua não tem
    if (dif > (np < nt && kt ? 6.5 : 5.5) && r.c > 50) return com(mp, 90);   // "Hedstróm" / "Hedström": sem dúvida nenhuma do segundo, nem o dicionário segura ("especifica")
    if (!dic) return { t: T, c: w.c };
    // acento a mais: só se a forma acentuada for tão comum quanto a outra (um cisco faz "de" virar "dé")
    if (np > nt && kp && r.c > 60 && dic.f(mp.toLowerCase()) > dic.f(mt.toLowerCase()) - 0.5) return com(mp, 95); return np <= nt && kp && !kt ? com(mp, 92) : { t: T, c: w.c };
  }
  if (/[gq]ü/i.test(mt) && mp.toLowerCase() === mt.toLowerCase().replace(/ü/, '') || mp === mt + mt.slice(-1) && !(w.c < 60 && r.c > 70)) return { t: T, c: Math.max(w.c, 80) };   // "Antigüidade" / "Antigidade"
  if (mt.length - mp.length > 1 && w.c > 80 && sem(mt).indexOf(sem(mp)) >= 0) return { t: T, c: w.c };   // o segundo só viu um pedaço
  // palavra que existe contra uma que não existe: o vício do segundo é pular letra ("apprent"); e leitura firme não é trocada por outra que não tem nada a ver com ela
  if (kt && mt.length > 2 && /^[A-Za-zÀ-ÿ -]+$/.test(mt + mp) && (!kp && mt.length > 4 && (w.c > 25 || diferenca(sem(mt).toLowerCase(), sem(mp).toLowerCase()) < 0.3) || w.c > 93 && diferenca(sem(mt).toLowerCase(), sem(mp).toLowerCase()) > 0.6)) return { t: T, c: Math.max(w.c, 80) };
  // nenhuma das duas existe e o segundo também gaguejou ("eriginatrio" / "originnzio"): fica a primeira, em dúvida, e o dicionário decide
  var pk = / /.test(mp) && dic ? mp.split(' ') : null; if (pk) pk = pk.filter(function (y) { return conhecida(miolo(y), dic.conhece); }).length / pk.length;
  if (dic && !kt && !kp && (pk == null ? r.c < 80 : pk < 0.6) && mt.length > 3) { var vz = dic.vizinho && w.c < 60 && /^[A-Za-zÀ-ÿ][a-zà-ÿ]{7,}$/.test(mt) && dic.vizinho(mt.toLowerCase()); if (vz && pk == null && grafia(vz) === grafia(mp)) return com(mp, 75);   // "eflectivo" / "effectivo"
    if (vz && grafia(vz) !== grafia(mt)) return com(mt[0] === mt[0].toUpperCase() ? vz[0].toUpperCase() + vz.slice(1) : vz, w.c);   // "Inviabilidcade", e o segundo "Invinirit ane"
    if (w.c < 60 && r.c > 70 && pk == null && mp.length === mt.length + 1 && dentro(mt.toLowerCase(), mp.toLowerCase())) return com(mp, 75, T);   // "EVERIT," / "EVERITT,": o segundo pula letra, quase nunca inventa
    // o primeiro não leu nada que preste ali ("Desalt," + "?") e o segundo viu a palavra inteira ("Desaluguei"): entra a dele, em dúvida
    if (w.c < 35 && r.c > 55 && pk == null && /^[A-Za-zÀ-ÿ-]{4,}$/.test(mp) && mp.length >= mt.length) return com(mp, 60, T);
    return { t: T, c: Math.min(w.c, 85), dv: / /.test(mp) ? '' : P }; }
  if (kt && !kp && / /.test(mp)) return { t: T, c: w.c };
  // zona estragada: o segundo leu outro pedaço ("articularidad" / "ciente e incon"). Palavra que não tem nada a ver com a primeira, nem existe, não entra no lugar de uma lida com alguma firmeza
  var longe = diferenca(sem(mt).toLowerCase(), sem(mp).toLowerCase());
  if (dic && mt.length > 3 && longe > 0.6 && (!kp && w.c >= 65 || w.c >= 85 && r.c < 90)) return { t: T, c: Math.min(w.c, 85) };
  // nenhuma das duas está no dicionário, mas a primeira é escrita antiga de uma que está ("Brazileiras" / "Grazileiras"), ou o segundo só trocou h por b ("imponho" / "imponbo")
  if (dic && !kt && !kp && w.c >= 80 && (dic.conhece(grafia(mt)) && !dic.conhece(grafia(mp)) || /b/.test(mp) && mt.length === mp.length && mt.split('').every(function (y, n) { return y === mp[n] || y === 'h' && mp[n] === 'b'; }))) return { t: T, c: Math.min(w.c, 85), dv: P };
  if (kp && !kt && mt.length > 4 && w.c < 80 && r.c > 60 && v > 0.5) return com(mp, 75);   // "bumilhando-se" / "humilhando-se"
  if (v > 0.6) return com(mp, v > 0.9 ? 92 : 75, v > 0.9 || kp && !kt ? '' : T);
  return { t: T, c: v < 0.12 ? Math.max(w.c, kt ? 85 : 0) : Math.min(w.c, 78), dv: v > 0.25 && !(kt && !kp) ? P : '' };
}
// Pontuação em volta da palavra. ANTES: sempre a do primeiro leitor (“‘via”, “matters” sem a vírgula, “uum’”). AGORA: a do segundo, quando ele descarta a do
// primeiro. Ele só tem um vício, ler vírgula como ponto: essa troca não passa
function pontas(q, qp, m, r, lk) {
  if (r.a < 0 || r.dois || r.c < 90 || comum(q[1] + ' ' + q[3]) === comum(qp[1] + ' ' + qp[3])) return q[1] + m + q[3];
  var base = lk(qp[1] + m + qp[3]);
  function vale(a, b, outra) { if (comum(a) === comum(b) || /[*†‡•~_^=+<>| ]/.test(b) || /-$/.test(a)) return false; var d = base - lk(outra);
    return d > (a.replace(/[.,]/g, '.') !== b.replace(/[.,]/g, '.') ? 5.5 : /\.$/.test(a) ? 8 : 15); }
  return (vale(q[1], qp[1], q[1] + m + qp[3]) ? qp[1].replace(/"/g, '“').replace(/'/g, '‘') : q[1]) + m + (vale(q[3], qp[3], qp[1] + m + q[3]) ? qp[3].replace(/"/g, '”').replace(/'/g, '’') : q[3]);   // o segundo só conhece aspa reta
}
function dentro(a, b) { var k = 0; b.split('').forEach(function (x) { if (x === a[k]) k++; }); return a.length > 1 && k === a.length; }
// as letras i..j da leitura estão no alto, sem pisar na linha de base? (chamada de nota) Devolve a largura da tinta delas, ou 0
function noAlto(t, lido, i, j) {
  var L = lido.l, passo = 8, x = function (k) { return (L[k].p + 0.5) * passo; }; if (!t.chao) return 1;
  // o ponto que vem logo depois da chamada pisa na linha: por isso conta a maioria das colunas, e não a mais baixa
  var a = Math.max(x(i) - 5, i ? (x(i - 1) + x(i)) / 2 : 0), b = Math.min(x(j) + 5, j + 1 < L.length ? (x(j) + x(j + 1)) / 2 : t.chao.length - 1), ok = 0, n = 0, lim = Math.round(ALT * 0.724) - 4;
  for (var c = Math.max(0, Math.round(a)); c <= b && c < t.chao.length; c++) if (t.chao[c]) { n++; if (t.chao[c] > 8 && t.chao[c] <= lim) ok++; }
  return n >= 3 && ok >= n * 0.7 ? ok * t.e : 0;
}
// O segundo leitor lê a chamada de nota colada na palavra ("coletiva21,", "19202"): separa. Devolve o número da nota, se houver.
function separarNota(w, r, t, lido) {
  r.t = r.t.replace(/[¹²³⁰]/g, function (x) { return SOBE[x]; }).replace(/(\d)§(?=\d{3})/g, '$1$$');   // "1§000" é dinheiro: "1$000"
  if (/^(?:cap[íi]tulo|parte|tabela|quadro|figura|gr[áa]fico|anexo|livro|volume|tomo)\s?[\dIVX]+[.:]?$/i.test(r.t)) return '';   // "CAPÍTULO 1": é número, não nota
  function alto(i, n) { r.cn = Math.min.apply(null, lido.l.slice(r.a + i, r.a + i + n).map(function (x) { return x.c; })) * 100; return r.lg = noAlto(t, lido, r.a + i, r.a + i + n - 1); }   // ANTES: bastava haver número colado na palavra. AGORA: ele tem de estar no alto da linha
  var mt = miolo(w.t), m = /^(\D*[A-Za-zÀ-ÿ]{2,}[^\s\dA-Za-zÀ-ÿ]{0,2} ?)(\d{1,3})([^\dA-Za-zÀ-ÿ]*)$/.exec(r.t);
  if (m && !/\d/.test(mt) && r.a >= 0 && alto(m[1].length, m[2].length)) { r.t = m[1].trim() + m[3]; if (!m[3]) r.z = r.a + m[1].trim().length - 1; else r.dois = 1; return m[2]; }
  // "autores;17": número colado depois do sinal não existe em texto corrido. Vale mesmo se a tinta não mostra que está no alto (folha torta); quem chama ainda exige a nota vizinha
  if (m && !/\d/.test(mt) && r.a >= 0 && r.cn > 85 && /[a-zà-ÿ]{3}[.,;:]$/.test(m[1]) && !m[3]) { r.t = m[1]; r.z = r.a + m[1].length - 1; r.fraca = 1; return m[2]; }
  m = /^(\D*)(\d{4})(\d{1,2})(\D*)$/.exec(r.t); if (m && ANO.test(m[2]) && (mt.replace(/\D/g, '').slice(0, 4) === m[2] || mt.replace(/\D/g, '').length < 4 && dentro(mt.replace(/\D/g, ''), m[2])) && r.a >= 0 && alto(m[1].length + 4, m[3].length)) { r.t = m[1] + m[2] + m[4]; if (!m[4]) r.z = r.a + m[1].length + 3; else r.dois = 1; return m[3]; }
  // "1988.65" onde o primeiro leu "1988."; "81)12." onde leu '81)"': a chamada depois do ponto ou do parêntese
  m = /^(\D*\d{2,4}[.,;:)”"]{1,2})(\d{1,3})(\D*)$/.exec(r.t); if (m && /\d[.,;:)]+[*'"“”‘’°º?]*$/.test(w.t) && mt.replace(/\D/g, '') === m[1].replace(/\D/g, '') && r.a >= 0 && alto(m[1].length, m[2].length)) { r.t = m[1] + (/[.,;:]$/.test(m[1]) ? '' : m[3]); r.dois = 1; return m[2]; }
  return '';
}
// Número da chamada, juntando os dois leitores. Miúdo como é, cada um costuma perder um dos algarismos ("12" lido 1 por um e 2 pelo outro): sem acordo,
// o número fica em aberto com os algarismos vistos, e a montagem decide pela ordem das notas (11, ?, 13)
function numeroDaNota(q, nn, c, hx, larg) {
  var v = q.num == null ? '' : String(q.num), dois = (larg || q.b.x1 - q.b.x0) > hx * 0.8; if (v === nn) return;
  function aberto(t) { q.num = null; q.lido = t; q.t = '?'; }
  if (!v) { if (c > 60 && !(dois && nn.length < 2)) { q.num = +nn; q.lido = nn; q.t = nn; } else aberto(nn + (q.lido || '').replace(/\D/g, '')); }
  else if (nn.length > v.length && dentro_(v, nn)) { q.num = +nn; q.lido = nn; q.t = nn; }
  else if (nn.length === 1 && v.length === 1) aberto(dois ? nn + v : c > 90 ? nn + v : v + nn);
}
function dentro_(a, b) { return b.indexOf(a) >= 0; }
// Trecho que o primeiro leitor não entendeu ("UFSCICNPg, e ' 1985. eo p. 25. Es ES Í CF") e o segundo leu limpo ("Por paradigma da integração, Helder
// Girão Barreto"). ANTES: a troca era palavra por palavra, e sobrava lixo no meio. AGORA: entra a leitura do segundo, inteira
function refeito(l, t, pals, lido, dic) {
  var N = [], u = null; lido.l.forEach(function (x) { if (x.t === ' ') { u = null; return; } var X = t.x0 + x.x * t.w * t.e; if (!u) N.push(u = { t: '', c: 0, n: 0, x0: X, x1: X }); u.t += x.t; u.c += x.c; u.n++; u.x1 = X; });
  function sabe(v) { var m = v.map(function (w) { return miolo(w.t); }).filter(function (x) { return /[A-Za-zÀ-ÿ]{3}/.test(x); }); return { n: m.length, k: m.filter(function (x) { return conhecida(x, dic.conhece); }).length }; }
  var V = pals.filter(function (w) { return !w.nota; }), p = sabe(N), q = sabe(V), c = 0, n = 0; N.forEach(function (w) { c += w.c; n += w.n; w.c /= w.n; });
  // ANTES: "ti is fo gs 6 0 pA anions co" barrava a linha limpa do segundo, porque "anions" existe. AGORA: uma palavra que existe por acaso não vale contra oito
  if (p.n < 2 || p.k < p.n * 0.75 || p.k < q.k + 2 && p.k < N.length * 0.5 || q.n && q.k > q.n * 0.5 && p.k < q.k * 3 + 3 || c < n * 0.85 || V.reduce(function (s, w) { return s + w.c; }, 0) > V.length * 80) return false;
  var f = (l.base[1] - l.base[0]) / Math.max(1, l.b.x1 - l.b.x0), hx = l.hx, de = V.slice().sort(function (a, b) { return b.c - a.c; })[0];
  pals[0].vemAntes = N.map(function (w) { var y = l.base[0] + (w.x0 - l.b.x0) * f, dv = conhecida(miolo(w.t), dic.conhece); return { t: w.t, c: Math.round(dv ? Math.max(82, w.c * 95) : w.c * 80), b: { x0: Math.round(w.x0 - hx * 0.4), x1: Math.round(w.x1 + hx * 0.4), y0: Math.round(y - hx * 1.4), y1: Math.round(y) }, n: de.n, i: de.i, g: de.g, novo: 1 }; });
  pals.forEach(function (w) { w.fora = 1; }); return true;
}
// Linha que o primeiro leitor pulou. ANTES: risco de caneta por baixo do texto une as letras numa mancha só, o primeiro leitor não vê linha ali, e "or quantitatively, analytically or
// hermeneutically, or by mixed" sumia do livro sem aviso. AGORA: tinta com altura de letra que ninguém leu, no lugar certo entre duas linhas lidas da mesma coluna, vai inteira para o segundo leitor
function perdidas(ls, A, g, W, H) {
  var hx = A.hx, out = [], pes = function (l, x) { return l.base[0] + (x - l.b.x0) * (l.base[1] - l.base[0]) / Math.max(1, l.b.x1 - l.b.x0); };
  var boas = ls.filter(function (l) { return l.base && l.hx > 4 && l.p.length > 3 && l.p.reduce(function (s, w) { return s + w.c; }, 0) > l.p.length * 75; }); if (boas.length < 4) return out;
  var cs = A.M.cs.filter(function (c) { var d = c.n / (c.w * c.h); return c.w > hx * 6 && c.h > hx * 0.95 && c.h < hx * 4.5 && d > 0.08 && d < 0.65 && c.x0 > 6 && c.x1 < W - 6; });
  cs = cs.filter(function (c) { var y0 = c.y0 - hx * 0.4, y1 = c.y1 + hx * 0.4, lido = 0; ls.forEach(function (l) { l.p.forEach(function (w) { var y = (w.b.y0 + w.b.y1) / 2; if (y > y0 && y < y1) lido += Math.max(0, Math.min(w.b.x1, c.x1) - Math.max(w.b.x0, c.x0)); }); }); return lido < c.w * 0.3; });
  cs.sort(function (a, b) { return a.x0 - b.x0; }).forEach(function (c) {
    var o = out.filter(function (o) { return Math.min(o.y1, c.y1) - Math.max(o.y0, c.y0) > Math.min(o.y1 - o.y0, c.h) * 0.6 && c.x0 - o.x1 < hx * 4 && c.x0 > o.x0; })[0];
    if (o) { o.x1 = Math.max(o.x1, c.x1); o.y0 = Math.min(o.y0, c.y0); o.y1 = Math.max(o.y1, c.y1); } else out.push({ x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1 }); });
  return out.map(function (o) {
    var xm = (o.x0 + o.x1) / 2, ym = (o.y0 + o.y1) / 2, em = boas.filter(function (l) { return Math.min(l.b.x1, o.x1) - Math.max(l.b.x0, o.x0) > (o.x1 - o.x0) * 0.6; }).map(function (l) { return { l: l, y: pes(l, xm) }; }).sort(function (a, b) { return a.y - b.y; });
    var ds = []; for (var i = 1; i < em.length; i++) ds.push(em[i].y - em[i - 1].y); ds.sort(function (a, b) { return a - b; }); var passo = ds[ds.length >> 1]; if (!(passo > hx * 1.5)) return null;
    var de = em.filter(function (e) { return e.y < ym; }).pop(), ate = em.filter(function (e) { return e.y >= ym; })[0]; if (!de || !ate || de.l.hx > ate.l.hx * 1.25 || ate.l.hx > de.l.hx * 1.25) return null;
    // entre as duas cabem uma, duas ou três linhas, no mesmo passo das outras
    var n = Math.round((ate.y - de.y) / passo) - 1; if (n < 1 || n > 3 || Math.abs((ate.y - de.y) / (n + 1) / passo - 1) > 0.16) return null;
    var v = null; for (var k = 1; k <= n; k++) { var y = de.y + (ate.y - de.y) * k / (n + 1), q = Math.abs(y - de.l.hx * 0.6 - ym); if (q < de.l.hx * 1.2 && (!v || q < v.q)) v = { y: y, q: q }; } if (!v) return null;
    var f = ((de.l.base[1] - de.l.base[0]) / Math.max(1, de.l.b.x1 - de.l.b.x0) + (ate.l.base[1] - ate.l.base[0]) / Math.max(1, ate.l.b.x1 - ate.l.b.x0)) / 2, h = de.l.hx, x0 = o.x0, x1 = o.x1, y = function (x) { return v.y + (x - xm) * f; };
    // a letra solta que ninguém leu, na ponta da mancha, vem junto, até a margem da coluna
    x0 = Math.max(Math.min(x0, de.l.b.x0, ate.l.b.x0), 0); x1 = Math.min(Math.max(x1, de.l.b.x1, ate.l.b.x1), W - 1);
    ls.forEach(function (l) { l.p.forEach(function (w) { var c = (w.b.y0 + w.b.y1) / 2, b = y((w.b.x0 + w.b.x1) / 2); if (c > b - h * 1.6 && c < b + h * 0.3) { if (w.b.x1 <= o.x0 + h) x0 = Math.max(x0, w.b.x1 + h * 0.2); else if (w.b.x0 >= o.x1 - h) x1 = Math.min(x1, w.b.x0 - h * 0.2); } }); }); if (x1 - x0 < h * 5) return null;
    var L = { b: { x0: Math.round(x0), x1: Math.round(x1), y0: 0, y1: 0 }, hx: h, ca: false, base: [y(x0), y(x1)], p: [] }; L.b.y0 = Math.round(Math.min(L.base[0], L.base[1]) - h * 1.5); L.b.y1 = Math.round(Math.max(L.base[0], L.base[1]));
    // pedaços do tamanho dos outros, cortados no branco mais limpo acima do risco
    var np = Math.ceil((x1 - x0) / (h * 2.9) / LARG), cortes = [x0]; for (k = 1; k < np; k++) { var c = x0 + (x1 - x0) * k / np, m = 1e9, mx = c; for (var x = Math.round(c - h * 8); x < c + h * 8; x++) { var t = 0; for (var d = -2; d < 3; d++) for (var r = Math.round(y(x) - h * 1.4); r < y(x) - h * 0.45; r++) if (g[r * W + x + d] < 128) t++; if (t < m) { m = t; mx = x; } } cortes.push(mx); } cortes.push(x1);
    for (k = 0; k < np; k++) L.p.push({ t: '', c: 0, b: { x0: Math.round(cortes[k]), x1: Math.round(cortes[k + 1]), y0: L.b.y0, y1: L.b.y1 } });
    L.ts = L.p.map(function (w, k) { return { a: k, z: k, lx: 1 }; }); L.viz = de.l; return L; }).filter(Boolean);
}
// só entra se for texto de verdade: quase tudo palavra que existe, lido com certeza, e nada que já esteja na linha de cima ou de baixo
function lerPerdida(l, lidos, ls, dic) {
  if (!dic || !lidos || !lidos.every(Boolean)) return false; var N = [], hx = l.hx;
  l.ts.forEach(function (t, k) { var u = null; lidos[k].l.forEach(function (x) { if (x.t === ' ') { u = null; return; } var X = t.x0 + x.x * t.w * t.e; if (!u) N.push(u = { t: '', c: 0, n: 0, x0: X, x1: X }); u.t += x.t; u.c += x.c; u.n++; u.x1 = X; }); });
  var a = N.filter(function (w) { return /[A-Za-zÀ-ÿ]{3}/.test(w.t); }), b = a.filter(function (w) { return conhecida(miolo(w.t).replace(/-$/, ''), dic.conhece); }), n = 0, c = 0; N.forEach(function (w) { n += w.n; c += w.c; w.c /= w.n; });
  if (a.length < 3 || b.length < Math.max(2, a.length * 0.7) || c < n * 0.85 || a.length < N.length * 0.4) return false;
  var v = l.viz, m = v.p.filter(function (w) { return !w.nota; }).sort(function (p, q) { return q.c - p.c; })[0] || {}, S = N.map(function (w) { return w.t; }).join(' '); if (ls.some(function (o) { return o.p.map(function (w) { return w.t; }).join(' ').indexOf(S) >= 0; })) return false;
  l.p = N.map(function (w) { var y = l.base[0] + (w.x0 - l.b.x0) * (l.base[1] - l.base[0]) / Math.max(1, l.b.x1 - l.b.x0), dv = conhecida(miolo(w.t), dic.conhece); return { t: w.t, c: Math.round(dv ? Math.max(82, w.c * 95) : w.c * 80), b: { x0: Math.round(w.x0 - hx * 0.4), x1: Math.round(w.x1 + hx * 0.4), y0: Math.round(y - hx * 1.4), y1: Math.round(y) }, n: m.n, i: m.i, g: m.g, novo: 1 }; });
  l.b.x0 = l.p[0].b.x0; l.b.x1 = l.p[l.p.length - 1].b.x1; delete l.ts; delete l.viz; return true;
}
// linha curta com a reta torta: o recorte pega a linha de baixo, e "UFSC/CNPq, 1985, p. 25." sumia, trocado pela frase seguinte repetida
function deOutraLinha(l, t, lido) {
  function sac(v) { return v.map(function (x) { return sem(miolo(x)).toLowerCase().replace(/(\d)[.,](?=\d)/g, '$1'); }).filter(function (x) { return x.length > 3; }); }
  var P = sac(lido.l.map(function (x) { return x.t; }).join('').split(' ')), m = sac(l.p.slice(t.a, t.z + 1).map(function (w) { return w.t; })); if (!P.length) return false;
  function ha(v) { return P.filter(function (x) { return v.indexOf(x) >= 0; }).length / P.length; }
  if (P.length < 3) return !ha(m) && ha(sac(t.viz)) === 1 && P.every(function (x) { return m.every(function (y) { return diferenca(x, y) > 0.5; }); });   // uma palavra só, igual à da linha de cima e nada parecida com a de cá
  return ha(m) < 0.4 && ha(sac(t.viz)) > 0.6;
}
// aplica a segunda leitura a uma linha; devolve quantas palavras mudaram. pequena: linha de letra menor que a do texto (rodapé)
function maiusculas(l, w) { var M = 0, m = 0; l.p.forEach(function (x) { if (x === w || x.nota) return; M += (x.t.match(/[A-ZÀ-Þ]/g) || []).length; m += (x.t.match(/[a-zà-ÿ]/g) || []).length; }); return M > 7 && m < M * 0.05; }
function aplicar(l, t, lido, dic, pequena) {
  function apoia(n) { return !l.K || l.K.some(function (k) { var d = Math.abs(k.n - n); return !(n > 9 && n < 13 && k.q && k.n > 9 && k.n < 13) && !(k.pe && n > 9 && n < 13 && (n === 11 || k.n !== n)) && (d === 1 || !d && n !== 11); }); }   // aspa de máquina de escrever sai "11": número de nota só com o vizinho por perto
  if (!lido || !lido.l) return 0;
  if (t.viz && deOutraLinha(l, t, lido)) return 0;
  if (l.tira) lido.l = lido.l.filter(function (x) { var X = t.x0 + x.x * t.w * t.e; var fg = /[\d¹²³]/.test(x.t) ? l.hx * 0.3 : 0; return !l.tira.some(function (v) { return X >= v[0] - fg && X <= v[1] + fg; }); });   // os algarismos da chamada já têm dono
  var pals = l.p.slice(t.a, t.z + 1), rs = alinhar(pals, lido, t), mud = 0, nn_ = 0, ig = 0;
  function mesma(k) { return comum(miolo(pals[k].t)) === comum(miolo(rs[k].t)); }
  pals.forEach(function (w, k) { if (!w.nota) { nn_++; if (mesma(k)) ig++; } });
  if (dic && nn_ > 2 && ig < nn_ * 0.35 && refeito(l, t, pals, lido, dic)) return pals.length;
  // palavra que o primeiro leitor partiu em duas ("integri dade", "con tra") e o segundo viu inteira
  for (var u = 1; u < pals.length; u++) { var e = rs[u - 1], d = rs[u], w1 = pals[u - 1], w2 = pals[u]; if (!dic || !d.junta || w1.nota || w2.nota || w1.une || w2.b.x0 - w1.b.x1 > l.hx * 1.3 || Math.min(e.c, d.c) < 75 || !/[A-Za-zÀ-ÿ]$/.test(w1.t) || /\d/.test(e.t + d.t)) continue;
    var tudo = e.t + d.t, mj = miolo(tudo), p1 = miolo(w1.t), p2 = miolo(w2.t); if (!p2 || mj.length < 4 || !/^[A-Za-zÀ-ÿ-]+$/.test(mj) || !dic.conhece(mj) || dic.conhece(p1) && dic.conhece(p2) && Math.min(p1.length, p2.length) > 3) continue;
    if (chance(lido, e.a, d.z, tudo) - chance(lido, e.a, d.z, e.t + ' ' + d.t) < 2) continue;
    w1.t1 = w1.t; w1.t = PONTA.exec(w1.t)[1] + mj + PONTA.exec(w2.t)[3]; w1.c = w2.c = 92; w2.une = true; mud++; }
  // palavra que o primeiro leitor pulou
  (rs.mais || []).forEach(function (e) { var m = miolo(e.t), k = e.dep, v = l.p[t.a + Math.max(0, k)], ponta = k < 0 && t.a === 0 || t.a + k === l.p.length - 1; if (!m || v.nota) return;
    if (e.c < (ponta ? 97 : 90) || ponta && m.length < 2 || !(/^\d{1,4}$/.test(m) || dic ? /^\d{1,4}$/.test(m) || conhecida(m, dic.conhece) && (m.length > 1 || /^[aeoéàAEOyI]$/.test(m)) : e.c > 98 && m.length > 1)) return;
    if (k < 0 ? v.b.x0 - e.x1 > l.hx * 3 : e.x0 - v.b.x1 > l.hx * 3) return;
    var nova = { t: e.t, c: Math.min(90, Math.round(e.c)), b: { x0: Math.round(e.x0), x1: Math.round(e.x1), y0: v.b.y0, y1: v.b.y1 }, n: v.n, i: v.i, g: v.g, novo: 1 }; if (k < 0) (v.vemAntes = v.vemAntes || []).push(nova); else (v.vemDepois = v.vemDepois || []).push(nova); mud++; });
  // linha só de número (carimbo na margem, "00000160"): os dois concordarem não faz dela texto do livro; a certeza fica a do primeiro, e a montagem decide como antes
  var soNumero = !l.p.some(function (w) { return /[A-Za-zÀ-ÿ]{2}/.test(w.t); });
  // duas ou mais palavras seguidas que não se parecem com as de cá e estão na linha de cima ou de baixo: o recorte leu a linha errada, e nenhuma delas entra
  var desvio = pals.map(function (w, k) { var x = sem(miolo(rs[k].t)).toLowerCase(), y = sem(miolo(w.t)).toLowerCase(); return !w.nota && t.viz && x.length > 1 && diferenca(x, y) > 0.6 && t.viz.some(function (z) { z = sem(miolo(z)).toLowerCase(); return z === x || x.length > 3 && z.length > 3 && (z.indexOf(x) === 0 || x.indexOf(z) === 0 || diferenca(x, z) < 0.25); }); });
  desvio = desvio.map(function (d, k) { return d && (desvio[k - 1] || desvio[k + 1]); });
  t.alvo.forEach(function (i) {
    var w = l.p[i], r = rs[i - t.a], dp_ = l.p[i + 1]; if (w.une || dp_ && dp_.une) return; var ant = l.p[i - 1], dep = l.p[i + 1], m; if (w.nota) return;
    // começo de nota de rodapé: "*" ou "2º" onde está "21 Cf."
    if (i === 0 && pequena && dep && !dep.nota && /^["“(]?[A-ZÀ-Þ]/.test(dep.t) && /^[^A-Za-zÀ-ÿ]{1,4}$/.test(w.t) && (m = /^(\d{1,3})[º°.]?$/.exec(r.t.trim())) && r.c > 50 && w.t !== m[1] + '.') { w.t1 = w.t; w.nota = w.comeco = true; w.num = +m[1]; w.lido = m[1]; w.antes = /\d/.test(w.t) ? w.t : ''; w.t = m[1]; mud++; return; }
    // a chamada lida como sinal solto: "outros *." é "outros.⁴"; "8" e "*" são "87"; "** Ibid." no rodapé é a nota 25
    if (/^[^A-Za-zÀ-ÿ\d]{1,4}$/.test(w.t) && !/[-–—=+<>/|•·%§$&#]/.test(w.t) && r.a >= 0 && (m = /^([^\dA-Za-zÀ-ÿ\s]{0,2})(\d{1,3})([^\dA-Za-zÀ-ÿ\s]{0,3})$/.exec(r.t)) && !/[([$]/.test(m[1]) && (ant && ant.nota || dep && dep.nota || apoia(+m[2]))) {
      var cn = Math.min.apply(null, lido.l.slice(r.a + m[1].length, r.a + m[1].length + m[2].length).map(function (x) { return x.c; })) * 100, lg = cn > 50 && noAlto(t, lido, r.a + m[1].length, r.a + m[1].length + m[2].length - 1), pt = w.t.replace(/[^.,;:)]/g, '').slice(-1), sinal = /[*'"“”‘’°º?!]/.test(w.t);
      if (lg && ant && !ant.nota && /[A-Za-zÀ-ÿ\d)”"’\]]$/.test(ant.t) && w.b.x0 - ant.b.x1 < l.hx * 1.2 && (sinal || cn > 85)) {
        if (dep && dep.nota) { w.t1 = w.t; w.fora = 1; if (!dep.comeco) numeroDaNota(dep, m[2], cn, l.hx); }
        else { w.t1 = w.antes = w.t; w.nota = true; w.comeco = false; w.num = null; w.lido = ''; w.t = '?'; numeroDaNota(w, m[2], cn, l.hx, lg); }
        if (pt && !/[.,;:]$/.test(ant.t)) ant.t += pt; mud++; return; }
      if (lg && ant && ant.nota && sinal && m[2].length === 1 && /^\d$/.test(ant.lido || '') && w.b.x0 - ant.b.x1 < l.hx * 0.5) { ant.num = +(ant.lido + m[2]); ant.t = ant.lido = String(ant.num); w.t1 = w.t; w.t = ''; w.fora = 1; if (pt && i > 1 && !/[.,;:]$/.test(l.p[i - 2].t)) l.p[i - 2].t += pt; mud++; return; }
      if (lg && i === 0 && sinal && dep && !dep.nota && /^["“(]?[A-ZÀ-Þ]/.test(dep.t)) { w.t1 = w.antes = w.t; w.nota = w.comeco = true; w.num = +m[2]; w.t = w.lido = m[2]; mud++; return; }
      if (lg && i === 0 && sinal && m[2].length === 1 && dep && dep.nota && /^\d$/.test(dep.lido || dep.t) && dep.b.x0 - w.b.x1 < l.hx * 0.5) { dep.num = +(m[2] + (dep.lido || dep.t)); dep.t = dep.lido = String(dep.num); dep.comeco = true; w.fora = 1; mud++; return; }
    }
    if (ant && ant.nota && !/^\D?\d/.test(w.t) && (m = /^(\d{1,3})\s?([^\d\s].*)$/.exec(r.t))) { if (r.c > 50) numeroDaNota(ant, m[1], r.c, l.hx); r.a += r.t.length - m[2].length; r.t = m[2]; }
    if (/^[^A-Za-zÀ-ÿ0-9]*\([*'"º°”“]+\)[.,;:]*$/.test(w.t) && (m = /\(\s?(\d{1,3})\s?\)?/.exec(r.t)) && r.c > 50) { w.t1 = w.t; w.t = w.t.replace(/\([^()]*\)/, '()'); w.nn = { t: m[1], c: Math.round(r.c), b: { x0: w.b.x0, x1: w.b.x1, y0: w.b.y0, y1: w.b.y1 }, nota: true, comeco: false, num: +m[1], lido: m[1], antes: '*' }; mud++; return; }
    var gr = /^(\D*[A-Za-zÀ-ÿ]{3,}[.,;:)]?)['’"”*]{1,2}(\d{1,3})$/.exec(w.t), gp = gr && /^\D*[A-Za-zÀ-ÿ]{3,}[^A-Za-zÀ-ÿ\d]{0,3}(\d{1,3})$/.exec(r.t);
    if (gp && gp[1] === gr[2]) { w.t1 = w.t; w.t = gr[1] + (/["”]\d/.test(w.t) && /["”]/.test(r.t) ? '”' : ''); }   // "Arizona.’21": a nota lida junto com a palavra
    // 'privatização."' com a chamada 10 já achada ali: a aspa era a própria chamada, mal vista pelo primeiro; o segundo não vê aspa nenhuma
    if ((w.nn || dep && dep.nota && !dep.comeco) && w.c < 60 && /[A-Za-zÀ-ÿ)][.,;:]?["”“'’]{1,2}$/.test(w.t) && r.t && !/["”“'’]/.test(r.t)) { w.t1 = w.t; w.t = w.t.replace(/["”“'’]{1,2}$/, ''); mud++; }
    var nn = separarNota(w, r, t, lido);
    if (nn && r.cn > 35 && !w.nn && !(dep && dep.nota && l.tira)) {
      if (dep && dep.nota) { if (!dep.comeco) numeroDaNota(dep, nn, r.cn, l.hx); }
      else if (!apoia(+nn) && !(r.cn > 85 && !r.fraca && !/^(?:[17]+|1[0-2])$/.test(nn) && /["”“’'*°º?]$/.test(w.t) && !/["”“’'*°º?]$/.test(r.t))) ; else if (r.cn > 50 || /["”“?º°*!»'’]$/.test(w.t.replace(/[.,;:]$/, ''))) { var lx = /["”“?!»*º°'’]+(?=[.,;:]?$)/.exec(w.t), sobra = lx && !/["”?!»'’]/.test(r.t) ? lx[0] : ''; if (sobra) { w.t1 = w.t; w.t = w.t.slice(0, lx.index) + w.t.slice(lx.index + sobra.length); }
        w.nn = { t: nn, c: Math.round(r.cn), b: { x0: w.b.x1 - l.hx * 0.3, x1: w.b.x1 + l.hx * 0.5 * nn.length, y0: w.b.y0, y1: w.b.y1 }, nota: true, comeco: false, num: null, lido: '', antes: sobra }; numeroDaNota(w.nn, nn, r.cn, l.hx, r.lg); mud++; }
    }
    if (/^(?:cap[íi]tulo|parte|tabela|quadro|figura|gr[áa]fico|anexo|livro|volume|tomo) [\dIVX]+[.:]?$/i.test(r.t) && /[!|\]Il1]$/.test(w.t) && r.c > 60) { w.t1 = w.t; w.t = r.t; w.c = Math.round(r.c); w.dv = w.t1; mud++; return; }   // "CAPÍTULO!" por "CAPÍTULO 1"
    // "P" numa linha e "or" noutra, de um "Por" que o primeiro leitor partiu: o segundo lê "Por" nas duas, e a palavra sairia dobrada
    if (t.cola && t.cola[i] && miolo(r.t).length > miolo(w.t).length && (comum(t.cola[i][0] + miolo(w.t)) === comum(miolo(r.t)) || comum(miolo(w.t) + t.cola[i][1]) === comum(miolo(r.t)))) return;
    // "jan," / "book," e "2020." / "down.": em folha torta o recorte escorrega para a linha de baixo ("<https://bookdown.org"). Pedaço de uma palavra vizinha, nada parecido com a de cá, não entra
    var ro_ = sem(miolo(r.t)).toLowerCase(); if (t.viz && ro_.length > 3 && diferenca(ro_, sem(miolo(w.t)).toLowerCase()) > 0.6 && t.viz.some(function (y) { y = sem(miolo(y)).toLowerCase(); return y.length > ro_.length + 3 && y.indexOf(ro_) >= 0; })) return;
    if (desvio[i - t.a]) return;
    if (/^_+[A-Za-zÀ-ÿ]/.test(w.t) && r.t && !/^_/.test(r.t)) { w.t1 = w.t1 || w.t; w.t = w.t.replace(/^_+/, ''); }   // sujeira da margem colada na palavra ("_paish,")
    // "2006," lido "200" e "6,": o segundo leu um número só e a divisão entre as duas palavras cortou no lugar errado
    var rp = rs[i - t.a + 1], ra = rs[i - t.a - 1], dw = w.t.replace(/\D/g, ''); if (r.partido) return;
    // "de Janeiro," dividido "de J" e "aneiro,": a letra volta para a palavra dela
    if (dic && rp && dep && !dep.nota && / [A-Za-zÀ-ÿ]$/.test(r.t) && comum(miolo(r.t.slice(0, -2))) === comum(miolo(w.t)) && /^[a-zà-ÿ]{3,}/.test(rp.t) && !dic.conhece(miolo(rp.t)) && dic.conhece(r.t.slice(-1) + miolo(rp.t))) { rp.t = r.t.slice(-1) + rp.t; r.t = r.t.slice(0, -2); }
    if (rp && rp.junta && /^\D?\d+$/.test(r.t) && /^\d+\D*$/.test(rp.t) && dw === (r.t + rp.t).replace(/\D/g, '') && dep && /\d/.test(dep.t)) { rp.partido = 1; if (r.c > 60 && w.c > 60) { w.c = Math.max(w.c, 92); w.sim = 1; } return; }
    var f = fundir(w, r, dic, { velho: l.velho, q: t.q[i], lido: lido, dep: dep && dep.t, ant: ant && !ant.nota && ant.t, agr: (ig - (mesma(i - t.a) ? 1 : 0) + 2) / (nn_ + 2), solta: i === 0 && /^[a-zà-ÿ]/.test(w.t) }); if (!f) return;
    if (i === l.p.length - 1 && /[a-zà-ÿ]-$/.test(r.t) && /[a-zà-ÿ]$/.test(f.t)) f.t += '-';   // hífen de fim de linha que o primeiro não viu
    // título em maiúsculas: "OS MODERNOS, VÍTIMAS" com o "OS" lido "Os" pelo segundo deixava de ser título. A linha toda maiúscula decide a caixa da letra
    if (f.t !== w.t && f.t.toLowerCase() === w.t.toLowerCase() && w.t === w.t.toUpperCase() && maiusculas(l, w)) f.t = w.t;
    if (f.t !== w.t) { w.t1 = w.t1 || w.t; w.t = f.t; mud++; } else if (soNumero) f.c = Math.min(f.c, w.c); w.c = Math.round(f.c); if (f.sim) w.sim = 1; if (f.dv && f.dv !== w.t) w.dv = f.dv;
  });
  return mud;
}
// depois de todos os trechos: as chamadas e as palavras achadas entram na linha, e as metades se juntam (antes disso mudariam as posições)
function porNotas(l) {
  delete l.tira; delete l.K; delete l.velho; var pr = l.p[0]; if (pr && pr.nota && !pr.comeco && l.p.length > 2 && l.p[1].b.x0 - pr.b.x1 < l.hx * 3 && /^["“‘(]?[A-ZÀ-Þ]/.test(l.p[1].t)) pr.comeco = true;   // no começo da linha, e antes de maiúscula, é o número da nota
  if (!l.p.some(function (w) { return w.nn || w.une || w.vemAntes || w.vemDepois || w.fora; })) return; var o = [];
  l.p.forEach(function (w) {
    if (w.une) { var u = o[o.length - 1]; delete w.une; if (u && !u.nota) { u.b = { x0: u.b.x0, y0: Math.min(u.b.y0, w.b.y0), x1: w.b.x1, y1: Math.max(u.b.y1, w.b.y1) }; if (w.nn) o.push(w.nn); return; } }
    (w.vemAntes || []).forEach(function (x) { o.push(x); }); if (w.fora) return; o.push(w);
    if (w.nn) { if (w.nn.b.x0 > w.b.x0 + l.hx * 0.3) w.b = { x0: w.b.x0, y0: w.b.y0, x1: Math.min(w.b.x1, w.nn.b.x0 - 1), y1: w.b.y1 }; o.push(w.nn); }   // a caixa da palavra ia até o fim da chamada, e uma encobria a outra
     (w.vemDepois || []).forEach(function (x) { o.push(x); }); delete w.nn; delete w.vemAntes; delete w.vemDepois;
  });
  l.p = o;
}
var api = { perdidas: perdidas, lerPerdida: lerPerdida, ALT: ALT, semFantasmas: semFantasmas, soNoPapel: soNoPapel, escolher: escolher, recortar: recortar, altas: altas, chamadas: chamadas, recortarNota: recortarNota, decifrar: decifrar, alinhar: alinhar, chance: chance, sinais: sinais, noAlto: noAlto, voto: voto, miolo: miolo, comum: comum, sem: sem, motivo: motivo, fundir: fundir, aplicar: aplicar, porNotas: porNotas, seculos: seculos };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EpublySegunda = api;
})(typeof self !== 'undefined' ? self : this);
