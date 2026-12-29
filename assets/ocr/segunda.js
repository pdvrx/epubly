/* Epubly · OCR no aparelho · segunda leitura.
   O Tesseract lê a página inteira; as palavras de que ele não tem certeza, as que não existem no dicionário e todas as que têm
   número são recortadas e lidas de novo por outro reconhecedor (PaddleOCR). Os dois erram em lugares diferentes: onde concordam,
   a palavra está confirmada; onde discordam, vale a regra de fundir() e a palavra vai para a conferência da pessoa. */
(function (raiz) {
'use strict';
var ALT = 48, PONTA = /^([^A-Za-zÀ-ÿ\d]*)([\s\S]*?)([^A-Za-zÀ-ÿ\d]*)$/;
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
  return ls.filter(function (a) { return nota(a) >= 50 || !ls.some(function (b) {
    return b !== a && nota(b) > 80 && letras(b) > letras(a) && Math.min(a.b.y1, b.b.y1) - Math.max(a.b.y0, b.b.y0) > (a.b.y1 - a.b.y0) * 0.6 && Math.min(a.b.x1, b.b.x1) - Math.max(a.b.x0, b.b.x0) > (a.b.x1 - a.b.x0) * 0.7; }); });
}
// trechos de linha a reler: a palavra com uma vizinha de cada lado (o reconhecedor lê melhor com contexto). lim: teto, em alturas de linha
function escolher(linhas, conhece, lim) {
  var trs = [];
  linhas.forEach(function (l, li) {
    var u = null, n = l.p.length, h = l.hx * 2.9; if (!(l.hx > 4)) return;
    l.p.forEach(function (w, i) {
      var viz = l.p[i ? i - 1 : 0], dep = l.p[i + 1], q = motivo(w, i === n - 1, conhece) || (!w.nota && (dep && dep.nota && dep.num == null || i === 1 && viz.nota && viz.num == null) ? 'chamada' : ''); if (!q) return;
      var a = Math.max(0, i - 1), z = Math.min(n - 1, i + 1);
      if (a < i && l.p[i].b.x0 - l.p[a].b.x1 > h * 2) a = i; if (z > i && l.p[z].b.x0 - l.p[i].b.x1 > h * 2) z = i;   // coluna ao lado
      var peso = q === 'numero' ? /^\D*1\d\d\D*$/.test(w.t) ? 20 : 40 + w.c * 0.5 : q === 'nota baixa' ? w.c : 85;
      if (u && a <= u.z) { u.z = Math.max(u.z, z); u.alvo.push(i); u.peso = Math.min(u.peso, peso); return; }
      u = { li: li, a: a, z: z, alvo: [i], peso: peso }; trs.push(u);
    });
  });
  trs.forEach(function (t) { var p = linhas[t.li].p; t.larg = (p[t.z].b.x1 - p[t.a].b.x0) / (linhas[t.li].hx * 2.9); });
  if (lim) { var soma = 0; trs.sort(function (a, b) { return a.peso - b.peso; }); trs = trs.filter(function (t) { soma += t.larg; return soma <= lim; }); }
  return trs;
}
// recorta o trecho e leva à altura que o reconhecedor espera (48 pontos), em cinza
function recortar(g, W, H, l, t) {
  var hx = l.hx, f = (l.base[1] - l.base[0]) / Math.max(1, l.b.x1 - l.b.x0), alt = hx * 2.9, e = alt / ALT;
  // a caixa da palavra às vezes corta uma letra ("24.69|4"): segue a tinta até o branco entre palavras
  function tinta(x) { var b = l.base[0] + (x - l.b.x0) * f, n = 0; for (var y = Math.max(0, Math.round(b - hx * 1.3)); y < Math.min(H, b + hx * 0.15); y++) if (g[y * W + x] < 128) n++; return n >= 2; }
  function borda(x, d, viz) { var vao = 0, fim = x; for (var k = 0; k < hx * 5 && x > 0 && x < W - 1 && (viz == null || (viz - x) * d > 0); k++) { x += d; if (tinta(x)) { fim = x; vao = 0; } else if (++vao > (viz == null ? hx * 0.5 : hx * 3)) break; } return fim; }
  // com vizinha dos dois lados, o limite é ela; sem vizinha, o primeiro branco largo
  var va = l.p[t.a - 1], vz = l.p[t.z + 1], x0 = Math.round(l.p[t.a].b.x0), x1 = Math.min(W - 1, Math.round(l.p[t.z].b.x1));
  x0 = Math.max(0, Math.round(borda(x0, -1, va && va.b.x1 < x0 ? va.b.x1 + hx * 0.15 : null) - hx * 0.3)); x1 = Math.min(W, Math.round(borda(x1, 1, vz && vz.b.x0 > x1 ? vz.b.x0 - hx * 0.15 : null) + hx * 0.3));
  var w = Math.max(16, Math.round((x1 - x0) / e)), out = new Uint8Array(w * ALT);
  for (var i = 0; i < w; i++) {
    var xa = x0 + i * e, xb = xa + e, topo = l.base[0] + (xa - l.b.x0) * f - hx * 2.1;
    for (var j = 0; j < ALT; j++) {
      // média da área: a letra chega menor do que está na folha
      var ya = topo + j * e, yb = ya + e, s = 0, n = 0;
      for (var y = Math.floor(ya); y < Math.max(yb, Math.floor(ya) + 1); y++) for (var x = Math.floor(xa); x < Math.max(xb, Math.floor(xa) + 1); x++) { s += y >= 0 && y < H && x >= 0 && x < W ? g[y * W + x] : 255; n++; }
      out[j * w + i] = s / n;
    }
  }
  return { px: out, w: w };
}
// saída do reconhecedor -> letras com a certeza de cada uma
function decifrar(d, passos, n, tab) {
  var out = [], ant = 0;
  for (var t = 0; t < passos; t++) { var m = 0, v = -1; for (var c = 0; c < n; c++) { var q = d[t * n + c]; if (q > v) { v = q; m = c; } } if (m && m !== ant) out.push({ t: tab[m], c: v }); else if (m && out.length && v > out[out.length - 1].c) out[out.length - 1].c = v; ant = m; }
  return out;
}
function comum(s) { return s.replace(/[“”„«»]/g, '"').replace(/[‘’´`]/g, "'").replace(/[—–]/g, '-').replace(/ª|°/g, 'º'); }
// separa o que foi relido pelas palavras do trecho: alinha letra a letra com a primeira leitura
function repartir(pals, letras) {
  var A = [], B = letras.map(function (x) { return comum(x.t); }); pals.forEach(function (p, k) { if (k) A.push({ c: ' ', k: -1 }); comum(p.t).split('').forEach(function (c) { A.push({ c: c, k: k }); }); });
  var n = A.length, m = B.length, D = [], i, j; for (i = 0; i <= n; i++) { D[i] = new Float32Array(m + 1); D[i][0] = i; } for (j = 0; j <= m; j++) D[0][j] = j;
  function troca(a, b) { return a === b ? 0 : a === ' ' || b === ' ' ? 1.6 : a.toLowerCase() === b.toLowerCase() || sem(a) === sem(b) ? 0.4 : 1.1; }
  for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + troca(A[i - 1].c, B[j - 1]));
  var dono = new Array(m).fill(-1); i = n; j = m;
  while (i > 0 || j > 0) {
    if (i && j && Math.abs(D[i][j] - D[i - 1][j - 1] - troca(A[i - 1].c, B[j - 1])) < 1e-4) { dono[j - 1] = A[i - 1].k; i--; j--; }
    else if (j && Math.abs(D[i][j] - D[i][j - 1] - 1) < 1e-4) { dono[j - 1] = i && A[i - 1].k >= 0 ? A[i - 1].k : i < n ? A[i].k : -1; j--; }   // letra a mais: fica com a palavra ao lado
    else i--;
  }
  return pals.map(function (p, k) { var a = dono.indexOf(k), z = dono.lastIndexOf(k); if (a < 0) return { t: '', c: 0 };
    var ls = letras.slice(a, z + 1); while (ls.length && ls[0].t === ' ') ls.shift(); while (ls.length && ls[ls.length - 1].t === ' ') ls.pop();
    return { t: ls.map(function (x) { return x.t; }).join(''), c: ls.length ? Math.min.apply(null, ls.map(function (x) { return x.c; })) * 100 : 0 }; });
}
var ANO = /^(?:1[5-9]|20)\d\d$/, SOBE = { '¹': '1', '²': '2', '³': '3', '⁰': '0' };
// algarismo romano lido como número ("111." por "III."): os dois leitores juntos dizem quantos traços há
function romano(T, P) {
  var RE = /^([(“"]*)([1IlL!|\]\[H]+)((?:\.\d{1,2})?)([.,;:)”"]*)$/, a = RE.exec(T.replace(/ /g, '')), b = RE.exec(P.replace(/ /g, '')); if (!a || !b || b[2].indexOf('I') < 0 && !/^[1Il]*[\]\[|!]+$/.test(a[2])) return null;
  function n(s) { return s.replace(/H/g, '11').length; } var k = Math.max(n(a[2]), n(b[2])); return k > 3 ? null : a[1] + 'III'.slice(0, k) + (b[3] || a[3]) + a[4];
}
function diferenca(a, b) { var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j; for (i = 1; i <= a.length; i++) { var c = [i]; for (j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length] / Math.max(a.length, b.length, 1); }
function sem(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

/* Decide entre as duas leituras. Devolve { t: texto, c: nota, dv: a outra leitura, quando só a pessoa pode dizer }.
   O segundo reconhecedor perde o acento do "í" e a pontuação; o primeiro troca algarismos e letras parecidas. */
function fundir(w, r, dic) {
  var T = w.t, P = r.t, mt = miolo(T), mp = miolo(P); if (!mp) return /\d/.test(mt) ? { t: T, c: w.c } : null;
  var es = estranho(T); if (es && r.c > 60 && !estranho(P) && diferenca(sem(mt).toLowerCase(), sem(mp).toLowerCase()) <= 0.5) {   // o outro leitor viu uma palavra limpa
    var qs = PONTA.exec(T), RUIM = /[¢¥®£©§{}|\\\[\]]/g; return { t: (/^\(/.test(P) ? qs[1].replace(/[{\[]/g, '(') : qs[1]).replace(RUIM, '') + mp + (/\)[.,;:]*$/.test(P) ? qs[3].replace(/[}\]]/g, ')') : qs[3]).replace(RUIM, ''), c: 92 }; }
  if (comum(mt) === comum(mp)) return { t: T, c: Math.max(w.c, r.c > 60 ? 98 : w.c), sim: 1 };
  if (!mt) return w.c < 90 && r.c > 60 && /^[aeoéà]$/i.test(P) ? { t: P, c: 80 } : { t: T, c: w.c };   // só sinais numa leitura ("€"), letra na outra ("e")
  var q = PONTA.exec(T); if (/[\/\\|]/.test(q[1]) && w.c < 80) q[1] = q[1].replace(/[\/\\|]/g, '');   // itálico lido com barra na frente: "/aru"
  function com(m, c, dv) { return { t: q[1] + m + q[3], c: c, dv: dv }; }
  if (/\d/.test(mt) || /\d/.test(mp)) {
    var ro = romano(T, P); if (ro) return ro === T ? { t: T, c: Math.max(w.c, 92) } : { t: ro, c: 92 };
    if (/^[oO]+$/.test(mt) && mp === '0') return com('o', 85);
    if (!/\d/.test(mt) && dic && conhecida(mt, dic.conhece) && mp.replace(/1/g, 'l').replace(/0/g, 'o').replace(/5/g, 's').toLowerCase() === mt.toLowerCase().replace(/i/g, function (x, k) { return mp[k] === '1' ? 'l' : x; })) return { t: T, c: Math.max(w.c, 92) };   // "BRASI1"
    if (/^\d+[ºª]$/.test(mt) && /^\d+$/.test(mp) && mp.length === mt.length) return { t: T, c: w.c };   // "4º" / "49"
    if (/ /.test(mp) || Math.abs(mp.length - mt.length) > (/-/.test(mt) ? 4 : 2)) return { t: T, c: Math.min(w.c, 70), dv: P };
    // letra no meio de número ("l3", "O4") de um lado só: vale o número limpo
    var lt = /^[\d.,:\/ºª-]+$/.test(mt), lp = /^[\d.,:\/ºª-]+$/.test(mp);
    if (mt.replace(/\D/g, '') === mp.replace(/\D/g, '') && lt && lp) return { t: T, c: w.c };   // só a pontuação muda
    if (lt !== lp) return lp ? com(mp, 75, T) : { t: T, c: Math.min(w.c, 75), dv: P };
    var dt = mt.replace(/\D/g, ''), dp = mp.replace(/\D/g, ''), k = 0; dp.split('').forEach(function (x) { if (x === dt[k]) k++; });
    if (dp.length > dt.length && k === dt.length) {   // a primeira pulou um algarismo: "134" por "1934"
      q[1] = q[1].replace(/\//g, ''); q[3] = q[3].replace(/\//g, '');
      if (r.c > 50 && dp.length === 4 && ANO.test(dp)) return com(mp, r.c > 80 ? 90 : 60, r.c > 80 ? '' : T); if (r.c > 70) return com(mp, 60, T); }
    return r.c > 85 && w.c < 93 ? com(mp, 60, T) : { t: T, c: Math.min(w.c, 60), dv: P };
  }
  if (mt.replace(/[^A-Za-zÀ-ÿ]/g, '') === mp.replace(/[^A-Za-zÀ-ÿ]/g, '')) return { t: T, c: Math.max(w.c, 88) };   // só um sinal no meio (";", "'") que o segundo perdeu
  if (mt.length >= 4 && diferenca(sem(mt).toLowerCase(), sem(mp).toLowerCase()) > 0.5) return w.c < 50 && r.c > 85 && dic && conhecida(mp, dic.conhece) && !conhecida(mt, dic.conhece) ? com(mp, 70, T) : { t: T, c: Math.min(w.c, 78), dv: w.c < 80 && !(dic && conhecida(mt, dic.conhece)) ? P : '' };   // palavras diferentes demais: o recorte pegou outra coisa
  if (!dic) return r.c > 90 && w.c < 80 ? com(mp, 75, T) : { t: T, c: Math.min(w.c, 75), dv: P };
  var kt = conhecida(mt, dic.conhece), kp = conhecida(mp, dic.conhece);
  if (mt.toLowerCase() === mp.toLowerCase()) return { t: T, c: Math.max(w.c, 90) };   // maiúscula: a medida da letra decide melhor
  if (mt.length === 1 && sem(mt) === sem(mp)) return { t: T, c: Math.max(w.c, 88) };   // a / à: já conferido pela tinta acima da letra
  if (sem(mt) === sem(mp)) { // só acento: o segundo leitor perde acentos, quase nunca inventa
    var nt = (mt.normalize('NFD').match(/[\u0300-\u036f]/g) || []).length, np = (mp.normalize('NFD').match(/[\u0300-\u036f]/g) || []).length;
    if (/ü/i.test(mp) && !/ü/i.test(mt) && r.c > 60) return com(mp, 95);   // grafia antiga: conseqüência
    // acento a mais: só se a forma acentuada for tão comum quanto a outra (um cisco faz "de" virar "dé")
    if (np > nt && kp && r.c > 60 && dic.f(mp.toLowerCase()) > dic.f(mt.toLowerCase()) - 0.5) return com(mp, 95); return np === nt && kp && !kt ? com(mp, 92) : { t: T, c: w.c };
  }
  if (/ /.test(mp) && comum(mp.replace(/ /g, '')) === comum(mt)) return !kt && mp.split(' ').every(function (x) { return dic.conhece(x); }) ? com(mp, 92) : { t: T, c: w.c };
  if (kt && Math.abs(mt.length - mp.length) > 2) return { t: T, c: Math.max(w.c, 85) };   // o recorte perdeu parte da palavra
  if (kp && !kt) return r.c > 50 ? com(mp, 92) : { t: T, c: Math.min(w.c, 70), dv: P };
  if (kt && !kp) return { t: T, c: Math.max(w.c, 85) };
  if (kt && kp && dic.f(mp.toLowerCase()) - dic.f(mt.toLowerCase()) > 1.5 && w.c < 93 && r.c > 60) return com(mp, 90);   // "ecra" / "era"
  if (kt && kp) return r.c > 90 && w.c < 88 ? com(mp, 78, T) : { t: T, c: Math.min(w.c, 78), dv: P };
  return r.c > 88 && w.c < 85 ? com(mp, 72, T) : { t: T, c: Math.min(w.c, 72), dv: P };   // nome próprio, língua estrangeira
}
function dentro(a, b) { var k = 0; b.split('').forEach(function (x) { if (x === a[k]) k++; }); return a.length > 1 && k === a.length; }
// O segundo leitor lê a chamada de nota colada na palavra ("coletiva21,", "19202"): separa. Devolve o número da nota, se houver.
function separarNota(w, r) {
  r.t = r.t.replace(/[¹²³⁰]/g, function (x) { return SOBE[x]; });
  if (/^(?:cap[íi]tulo|parte|tabela|quadro|figura|gr[áa]fico|anexo|livro|volume|tomo)\s?[\dIVX]+[.:]?$/i.test(r.t)) return '';   // "CAPÍTULO 1": é número, não nota
  var mt = miolo(w.t), m = /^(\D*[A-Za-zÀ-ÿ]{2,}[^\s\dA-Za-zÀ-ÿ]{0,2})(\d{1,3})([^\dA-Za-zÀ-ÿ]*)$/.exec(r.t);
  if (m && !/\d/.test(mt)) { r.t = m[1] + m[3]; return m[2]; }
  m = /^(\D*)(\d{4})(\d{1,2})(\D*)$/.exec(r.t); if (m && ANO.test(m[2]) && (mt.replace(/\D/g, '').slice(0, 4) === m[2] || mt.replace(/\D/g, '').length < 4 && dentro(mt.replace(/\D/g, ''), m[2]))) { r.t = m[1] + m[2] + m[4]; return m[3]; }
  return '';
}
// aplica a segunda leitura a uma linha; devolve quantas palavras mudaram. pequena: linha de letra menor que a do texto (rodapé)
function aplicar(l, t, letras, dic, pequena) {
  var pals = l.p.slice(t.a, t.z + 1), rs = repartir(pals.map(function (w) { return { t: w.nota ? '' : w.t }; }), letras), mud = 0;
  t.alvo.forEach(function (i) {
    var w = l.p[i], r = rs[i - t.a], ant = l.p[i - 1], dep = l.p[i + 1], m; if (w.nota) return;
    // começo de nota de rodapé: "*" ou "2º" onde está "21 Cf."
    if (i === 0 && pequena && dep && !dep.nota && /^["“(]?[A-ZÀ-Þ]/.test(dep.t) && /^[^A-Za-zÀ-ÿ]{1,4}$/.test(w.t) && (m = /^(\d{1,3})[º°.]?$/.exec(r.t.trim())) && r.c > 50) { w.t1 = w.t; w.nota = w.comeco = true; w.num = +m[1]; w.lido = m[1]; w.antes = /\d/.test(w.t) ? w.t : ''; w.t = m[1]; mud++; return; }
    if (ant && ant.nota && (m = /^(\d{1,3})\s?([^\d\s].*)$/.exec(r.t))) { if (ant.num == null && r.c > 50) { ant.num = +m[1]; ant.lido = m[1]; } r.t = m[2]; }
    if (/^[^A-Za-zÀ-ÿ0-9]*\([*'"º°”“]+\)[.,;:]*$/.test(w.t) && (m = /\(\s?(\d{1,3})\s?\)?/.exec(r.t)) && r.c > 50) { w.t1 = w.t; w.t = w.t.replace(/\([^()]*\)/, '()'); w.nn = { t: m[1], c: Math.round(r.c), b: { x0: w.b.x0, x1: w.b.x1, y0: w.b.y0, y1: w.b.y1 }, nota: true, comeco: false, num: +m[1], lido: m[1], antes: '*' }; mud++; return; }
    var gr = /^(\D*[A-Za-zÀ-ÿ]{3,}[.,;:)]?)['’"”*]{1,2}(\d{1,3})$/.exec(w.t), gp = gr && /^\D*[A-Za-zÀ-ÿ]{3,}[^A-Za-zÀ-ÿ\d]{0,3}(\d{1,3})$/.exec(r.t);
    if (gp && gp[1] === gr[2]) { w.t1 = w.t; w.t = gr[1] + (/["”]\d/.test(w.t) && /["”]/.test(r.t) ? '”' : ''); }   // "Arizona.’21": a nota lida junto com a palavra
    var nn = separarNota(w, r);
    if (nn && r.c > 50) {
      if (dep && dep.nota) { if (dep.num == null) { dep.num = +nn; dep.lido = nn; } }
      else { var lx = /["”“?º°*!»'’]+(?=[.,;:]?$)/.exec(w.t), sobra = lx && !/["”?!»]/.test(r.t) ? lx[0] : ''; if (sobra) { w.t1 = w.t; w.t = w.t.slice(0, lx.index) + w.t.slice(lx.index + sobra.length); }
        w.nn = { t: nn, c: Math.round(r.c), b: { x0: w.b.x1 - l.hx * 0.3, x1: w.b.x1 + l.hx * 0.5 * nn.length, y0: w.b.y0, y1: w.b.y1 }, nota: true, comeco: false, num: +nn, lido: nn, antes: sobra }; mud++; }
    }
    if (/^(?:cap[íi]tulo|parte|tabela|quadro|figura|gr[áa]fico|anexo|livro|volume|tomo) [\dIVX]+[.:]?$/i.test(r.t) && /[!|\]Il1]$/.test(w.t) && r.c > 60) { w.t1 = w.t; w.t = r.t; w.c = Math.round(r.c); w.dv = w.t1; mud++; return; }   // "CAPÍTULO!" por "CAPÍTULO 1"
    var f = fundir(w, r, dic); if (!f) return;
    if (i === l.p.length - 1 && /[a-zà-ÿ]-$/.test(r.t) && /[a-zà-ÿ]$/.test(f.t)) f.t += '-';   // hífen de fim de linha que o primeiro não viu
    if (f.t !== w.t) { w.t1 = w.t1 || w.t; w.t = f.t; mud++; } w.c = Math.round(f.c); if (f.sim) w.sim = 1; if (f.dv && f.dv !== w.t) w.dv = f.dv;
  });
  return mud;
}
// depois de todos os trechos: as chamadas achadas entram na linha (antes disso mudariam as posições)
function porNotas(l) { if (!l.p.some(function (w) { return w.nn; })) return; var o = []; l.p.forEach(function (w) { o.push(w); if (w.nn) { o.push(w.nn); delete w.nn; } }); l.p = o; }
var api = { ALT: ALT, semFantasmas: semFantasmas, escolher: escolher, recortar: recortar, decifrar: decifrar, repartir: repartir, fundir: fundir, aplicar: aplicar, porNotas: porNotas };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EpublySegunda = api;
})(typeof self !== 'undefined' ? self : this);
