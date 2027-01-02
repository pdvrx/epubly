/* Epubly · OCR no aparelho · segunda olhada nas notas.
   ANTES: a chamada miúda, de tinta clara ou colada nas aspas ("occur.”23") que o leitor não reconhecia sumia, ou virava aspas, e a nota ficava sem ligação.
   AGORA: na leitura de cada página, toda marca que flutua acima da linha é ampliada, lida e guardada (procurar). Com o livro inteiro lido, a montagem sabe quais números
   faltam e em que trecho cada um tem de estar (montagem.js, faltam), e volta às marcas guardadas daquele trecho: em vez de "o que é isto?", pergunta "isto pode ser 23?" (olhar).
   Só liga quando há um lugar possível, e um só. */
(function (raiz) {
'use strict';
var ALT = 48, VAZIO = '\u0000';
function med(v) { v = v.slice().sort(function (a, b) { return a - b; }); return v[v.length >> 1]; }

// Marcas que flutuam na linha l, entre x0 e x1, com a tinta clara também. Cada uma: caixa, as aspas que vêm coladas antes dela (asp) e onde é o chão (pe)
// claro: até que tom de cinza é tinta. Número de traço fino perde um pedaço no tom de sempre (o "7" ficava sem a perna)
function marcas(g, W, H, l, x0, x1, claro) {
  claro = claro || 212;
  var hx = l.hx, f = (l.base[1] - l.base[0]) / Math.max(1, l.b.x1 - l.b.x0), x, y, out = [];
  x0 = Math.max(0, Math.round(x0)); x1 = Math.min(W, Math.round(x1)); var w = x1 - x0; if (w < 4) return out;
  function reta(x) { return l.base[0] + (x - l.b.x0) * f; }
  var topo = Math.max(0, Math.round(Math.min(reta(x0), reta(x1)) - hx * 2.7)), h = Math.min(H, Math.round(Math.max(reta(x0), reta(x1)) + hx * 1)) - topo; if (h < 4) return out;
  var V = new Uint8Array(w * h), fila = [], M = [];
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (g[(topo + y) * W + x0 + x] < claro) V[y * w + x] = 1;
  for (var k = 0; k < V.length; k++) { if (V[k] !== 1) continue; var m = { x0: w, x1: 0, y0: h, y1: 0, n: 0, t: 255 }; fila.push(k); V[k] = 2;
    while (fila.length) { var q = fila.pop(), a = q % w, b = (q - a) / w, tom = g[(topo + b) * W + x0 + a]; m.n++; if (tom < m.t) m.t = tom; if (a < m.x0) m.x0 = a; if (a > m.x1) m.x1 = a; if (b < m.y0) m.y0 = b; if (b > m.y1) m.y1 = b;
      for (var dy = -1; dy < 2; dy++) for (var dx = -1; dx < 2; dx++) { var c = a + dx, d = b + dy; if (c < 0 || d < 0 || c >= w || d >= h) continue; var r = d * w + c; if (V[r] === 1) { V[r] = 2; fila.push(r); } } }
    if (m.n > 3 && m.t < 190) { m.h = m.y1 - m.y0 + 1; m.w = m.x1 - m.x0 + 1; M.push(m); } }
  // o chão, perto de cada mancha, são as letras inteiras em volta
  M.forEach(function (m) { m.b = reta(x0 + (m.x0 + m.x1) / 2) - topo; });
  var F = M.filter(function (m) { m.c = (m.x0 + m.x1) / 2; m.d = m.y1 - m.b; return m.y0 > 0 && m.y1 < h - 1 && m.h > hx * 0.8 && m.h < hx * 1.9 && m.w > hx * 0.3 && Math.abs(m.d) < hx * 1.15; });
  if (F.length > 3) M.forEach(function (m) { var v = F.slice().sort(function (a, b) { return Math.abs(a.c - m.c) - Math.abs(b.c - m.c); }).slice(0, 9).map(function (q) { return q.d; }).sort(function (a, b) { return a - b; }), z = v[Math.floor(v.length * 0.75)];
    z = med(v.filter(function (q) { return q > z - hx * 0.5; })); if (Math.abs(z) > hx * 0.12) m.b += z; });
  var A = M.filter(function (m) { return m.y0 > 0 && m.y1 < m.b - hx * 0.24 && m.y1 > m.b - hx * 1.75 && m.y0 > m.b - hx * 2.5 && m.w < hx * 2.2 && m.h < hx * 1.45; });
  // algarismo de traço fino sai em pedaços, um por cima do outro: junta
  for (var mudou = true; mudou;) { mudou = false; for (var i = 0; i < A.length && !mudou; i++) for (var j = i + 1; j < A.length && !mudou; j++) { var u = A[i], v = A[j], co = Math.min(u.x1, v.x1) - Math.max(u.x0, v.x0) + 1, hh = Math.max(u.y1, v.y1) - Math.min(u.y0, v.y0) + 1;
    if (co > Math.min(u.w, v.w) * 0.5 && hh < hx * 1.3) { A[i] = { x0: Math.min(u.x0, v.x0), x1: Math.max(u.x1, v.x1), y0: Math.min(u.y0, v.y0), y1: Math.max(u.y1, v.y1), n: u.n + v.n, t: Math.min(u.t, v.t), b: u.b, h: hh, w: Math.max(u.x1, v.x1) - Math.min(u.x0, v.x0) + 1 }; A.splice(j, 1); mudou = true; } } }
  A.sort(function (a, b) { return a.x0 - b.x0; });
  var D = A.filter(function (m) { return m.h >= hx * 0.52; }), P = A.filter(function (m) { return m.h < hx * 0.52 && m.h > hx * 0.2 && m.n > 5; }), G = [];
  D = D.filter(function (u) {
    // alto de letra partida, e o "?" e o "!", que têm o ponto debaixo do traço
    return !M.some(function (m) { return m !== u && m.y0 > u.y0 + 2 && m.y1 > u.b - hx * 0.2 && m.y1 < u.b + hx * 0.6 && m.h > hx * 0.12 && Math.min(m.x1, u.x1) - Math.max(m.x0, u.x0) > Math.min(m.w, u.w) * 0.5
      // (ANTES: a vírgula debaixo do fim do número, "reses”³,", fazia dele um "?". AGORA: o ponto do "?" fica no meio, a vírgula fica para o lado)
      && (m.h > hx * 0.6 || Math.abs(m.x0 + m.x1 - u.x0 - u.x1) / 2 < u.w * 0.35); }); });
  D.forEach(function (m) { var u = G[G.length - 1]; if (u && m.x0 - u.x1 < hx * 0.66 && Math.min(u.y1, m.y1) - Math.max(u.y0, m.y0) > Math.min(u.y1 - u.y0, m.h) * 0.4) { u.p.push(m); u.x1 = Math.max(u.x1, m.x1); u.y0 = Math.min(u.y0, m.y0); u.y1 = Math.max(u.y1, m.y1); } else G.push({ p: [m], x0: m.x0, x1: m.x1, y0: m.y0, y1: m.y1, b: m.b }); });
  // aspas coladas no número ('occur.”23'): são mais baixas do que ele e acabam mais alto. Saem do bloco, dos dois lados. Quando a diferença é pequena pode ser
  // também algarismo antigo, de altura desigual: o bloco vai das duas formas
  G = [].concat.apply([], G.map(function (u) { var alto = u.p.reduce(function (a, b) { return b.h > a.h ? b : a; }), v = [];
    [0.78, 0.93].forEach(function (k) { var p = u.p.slice(), asp = 0, iv; function miuda(m) { return m !== alto && m.h < alto.h * k && m.y1 < alto.y1 - hx * 0.08; }
      while (p.length > 1 && miuda(p[0])) { iv = iv == null ? p[0].x0 : iv; p.shift(); asp++; } while (p.length > 1 && miuda(p[p.length - 1])) p.pop();
      if (!v.length || v[0].p.length !== p.length) v.push({ p: p, asp: asp, iv: iv, b: u.b }); }); return v; }));
  // ANTES: o número encostado nas aspas ("reses”³") era uma mancha só, larga demais para ser lida. AGORA: a mancha larga também vai cortada onde a tinta é mais rala, só com a parte da direita
  G.slice().forEach(function (u) { var m = u.p[0]; if (u.p.length > 2 || m.w < m.h * 0.8 || m.w > m.h * 2 || m.h < hx * 0.5) return; var mn = 1e9, mx = 0, cl = -1, c, j, de = Math.round(m.w * 0.3), ate = Math.round(m.w * 0.72);
    for (c = 0; c < m.w; c++) { var s = 0; for (j = m.y0; j <= m.y1; j++) s += Math.max(0, 200 - g[(topo + j) * W + x0 + m.x0 + c]); if (s > mx) mx = s; if (c >= de && c <= ate && s < mn) { mn = s; cl = c; } }
    if (cl < 0 || mn > mx * 0.4) return; var y0 = m.y1, y1 = m.y0; for (c = cl + 1; c < m.w; c++) for (j = m.y0; j <= m.y1; j++) if (g[(topo + j) * W + x0 + m.x0 + c] < 200) { if (j < y0) y0 = j; if (j > y1) y1 = j; } if (y1 - y0 + 1 < hx * 0.5) return;
    var n = { x0: m.x0 + cl + 1, x1: m.x1, y0: y0, y1: y1, n: m.n, t: m.t, b: m.b }; n.w = n.x1 - n.x0 + 1; n.h = y1 - y0 + 1; G.push({ p: [n].concat(u.p.slice(1)), asp: 1, iv: m.x0, b: u.b }); });
  G.forEach(function (u) { var p = u.p, asp = u.asp, iv = u.iv;
    u.x0 = p[0].x0; u.x1 = Math.max.apply(null, p.map(function (m) { return m.x1; })); u.y0 = Math.min.apply(null, p.map(function (m) { return m.y0; })); u.y1 = Math.max.apply(null, p.map(function (m) { return m.y1; }));
    if (u.x1 - u.x0 < hx * 0.1 || u.x1 - u.x0 > hx * 2.6) return; var alt = u.y1 - u.y0 + 1;
    P.forEach(function (m) { if (m.x1 <= (iv == null ? u.x0 : iv) + 1 && u.x0 - m.x1 < hx * 1 && m.y0 < u.y0 + alt * 0.6) { asp++; iv = iv == null ? m.x0 : Math.min(iv, m.x0); } });
    // quanto falta até a letra seguinte e a anterior, das que pisam na linha: o apóstrofo de "Play's" tem letra colada dos dois lados, a chamada não
    var dep = 99, ant = 99, xe = iv == null ? u.x0 : iv; M.forEach(function (m) { if (m.y1 < u.b - hx * 0.3) return; if (m.x0 > u.x1 - 1 && m.h > hx * 0.6 && m.y0 < u.b - hx * 0.5) dep = Math.min(dep, (m.x0 - u.x1) / hx); if (m.x1 < xe + hx * 0.25) ant = Math.min(ant, (xe - m.x1) / hx); });
    out.push({ x0: x0 + u.x0, x1: x0 + u.x1, y0: topo + u.y0, y1: topo + u.y1, pe: topo + u.b, hx: hx, q: p.length, asp: asp, alt: alt / hx, sob: (u.b - u.y1) / hx, dep: dep, ant: ant }); });
  return out;
}
// A marca sozinha, ampliada ao tamanho de texto e com a tinta clara escurecida
function recorte(g, W, H, q) {
  var h = q.y1 - q.y0 + 1, e = h / 28, m = h * 0.3, x0 = q.x0 - m, w = Math.max(16, Math.round((q.x1 - q.x0 + 1 + 2 * m) / e)), topo = (q.y0 + q.y1 + 1) / 2 - 24 * e, out = new Uint8Array(w * ALT).fill(255), i, j, v = [];
  for (j = q.y0; j <= q.y1; j++) for (i = q.x0; i <= q.x1; i++) v.push(g[j * W + i]); v.sort(function (a, b) { return a - b; });
  var esc = v[Math.floor(v.length * 0.06)], k = 225 / Math.max(40, 250 - esc);
  for (j = 0; j < ALT; j++) for (i = 0; i < w; i++) {
    var x = x0 + (i + 0.5) * e - 0.5, y = topo + (j + 0.5) * e - 0.5, a = Math.floor(x), b = Math.floor(y); if (a < 0 || b < 0 || a >= W - 1 || b >= H - 1 || y < q.y0 - 2 || y > q.y1 + 2 || x < q.x0 - 2 || x > q.x1 + 2) continue;
    var u = x - a, z = y - b, p = b * W + a, t = (g[p] * (1 - u) + g[p + 1] * u) * (1 - z) + (g[p + W] * (1 - u) + g[p + W + 1] * u) * z; out[j * w + i] = Math.max(0, Math.min(255, 255 - (250 - t) * k));
  }
  return { px: out, w: w };
}
// Que chance o segundo leitor dá a este texto, no recorte inteiro (logaritmo)
function chance(lido, s) {
  var n = s.length, q = [1], i, t, k, lg = 0; for (i = 1; i < 2 * n + 1; i++) q[i] = 0;
  for (t = 0; t < lido.p; t++) {
    var r = 1, vz = 0, g = [], soma = 0; for (k = 0; k < 4; k++) r -= lido.v[t * 4 + k]; r = Math.max(r, 0) / 170 + 1e-5; for (k = 0; k < 4; k++) if (lido.alt[t * 4 + k] === VAZIO) vz = lido.v[t * 4 + k];
    for (i = 0; i < 2 * n + 1; i++) { var p; if (i % 2 === 0) p = Math.max(vz, r); else { p = r; for (k = 0; k < 4; k++) if (lido.alt[t * 4 + k] === s[(i - 1) / 2]) p += lido.v[t * 4 + k]; }
      g[i] = (q[i] + (i ? q[i - 1] : 0) + (i > 1 && i % 2 && s[(i - 1) / 2] !== s[(i - 3) / 2] ? q[i - 2] : 0)) * p; soma += g[i]; }
    if (!(soma > 0)) return -99; for (i = 0; i < g.length; i++) g[i] /= soma; lg += Math.log(soma); q = g;
  }
  return lg + Math.log(Math.max(1e-30, q[2 * n] + (n ? q[2 * n - 1] : 0)));
}
// A marca tem o tamanho e o lugar de uma chamada com este número? regua: altura das chamadas já achadas no livro e quanto elas flutuam, em alturas de letra; c: quanto o leitor concorda.
// Aspas e apóstrofo parecem "1" e "11", mas são bem mais baixos e acabam mais alto: nos livros medidos as chamadas variam 10% na altura, e as aspas ficam 35% abaixo dela
function cabe(q, n, regua, c) {
  n = String(n); var k = n.length, r = (q.x1 - q.x0 + 1) / (q.y1 - q.y0 + 1), lim = k === 1 ? [0.12, 0.95] : k === 2 ? [0.55, 2] : [1.1, 3], um = /^1+$/.test(n), m = regua || { alt: 0.95, sob: 0.68 };
  if (r < lim[0] || r > lim[1] || q.q > k + 1 || q.dep < 0.22 || q.ant > 1.3) return false;
  if (k > 1 && !um && c > -0.5) return q.alt > m.alt * 0.7 && q.alt < 1.6 && q.sob > 0.2 && q.sob < 1.2;   // dois algarismos lidos iguais ao que falta: nem aspas nem acento fazem isso
  if (regua) return q.alt > m.alt * (um ? 0.84 : 0.8) && q.alt < m.alt * 1.25 && Math.abs(q.sob - m.sob) < 0.2;
  return q.alt > (um ? 0.78 : 0.7) && q.alt < 1.25 && q.sob > 0.3 && q.sob < 0.88;
}
function texto(lido) { return lido.t != null ? lido.t : lido.l.map(function (x) { return x.t; }).join(''); }
// A régua do livro: as chamadas já achadas, medidas do mesmo jeito que as outras marcas
function medir(T, vistas) {
  var A = [], S = []; T.forEach(function (t) { vistas.forEach(function (v) { if (v.pi !== t.pg || v.li !== t.li || v.q.x0 > t.x1 || v.q.x1 < t.x0) return; var s = texto(v.r); if (chance(v.r, String(t.n)) - (s ? chance(v.r, s) : 0) > -1) { A.push(v.q.alt); S.push(v.q.sob); } }); });
  return A.length > 3 ? { alt: med(A), sob: med(S) } : null;
}
function noTrecho(x, pi, li, q) { return !(pi < x.de[0] || pi > x.ate[0] || pi === x.de[0] && (li < x.de[1] || li === x.de[1] && q.x0 < x.de[2]) || pi === x.ate[0] && (li > x.ate[1] || li === x.ate[1] && q.x0 > x.ate[2])); }
// vistas: [{ pi, li, q: marca, r: o que o segundo leitor achou }]. Devolve as chamadas achadas: [{ n, pi, li, q }]
// ANTES: livro de algarismo antigo, em que o "1" é desenhado como um "I" pequeno: o leitor dizia "I", e a chamada não era achada. AGORA: se as outras chamadas 1 do livro também são lidas assim, vale
function umComoI(T, vistas) { var i = 0, t = 0; T.forEach(function (c) { if (c.n !== 1) return; vistas.forEach(function (v) { if (v.pi !== c.pg || v.li !== c.li || v.q.x0 > c.x1 || v.q.x1 < c.x0) return; t++; if (/^[Il|]$/.test(texto(v.r))) i++; }); }); return i > 2 && i > t * 0.3; }
function decidir(r, faltas, vistas, regua, comoI) {
  var C = [], usadas = [];
  faltas.forEach(function (x) { var n = String(x.n), K = [];
    vistas.forEach(function (v) { var P = r.paginas[v.pi].corpoL[v.li].p;
      // chamada vem depois de uma palavra, numa linha de texto: o "1" do número da página "291" e o número no começo da linha não são chamadas
      if (!P.some(function (w) { return !w.nota && /[A-Za-zÀ-ÿ]{2}/.test(w.t); }) || !P.some(function (w) { return !w.nota && (w.b.x0 + w.b.x1) / 2 < v.q.x0; })) return;
      if (!noTrecho(x, v.pi, v.li, v.q)) return; var t = texto(v.r), c = chance(v.r, n) - (t ? chance(v.r, t) : 0); if (comoI && n === '1' && /^[Il|]$/.test(t)) c = Math.max(c, -0.5); // chamada entre parênteses: "cega. (1)"
      if (t === '(' + n + ')' && v.q.alt > 0.7 && v.q.alt < 1.7 && v.q.sob > 0.15) { K.push({ x: x, v: v, c: 0, t: t }); return; } if (cabe(v.q, x.n, regua, c)) K.push({ x: x, v: v, c: c, t: t }); });
    // a mesma marca vista a partir de duas linhas (o leitor partiu uma em pedaços: "view." e "vie 1]") é um lugar só: fica com a linha em que a palavra de antes foi bem lida
    var firme = function (o) { var P = r.paginas[o.v.pi].corpoL[o.v.li].p.filter(function (w) { return !w.nota && (w.b.x0 + w.b.x1) / 2 < o.v.q.x0; }); return P.length ? P[P.length - 1].c || 0 : 0; }, mesma = function (o, k) { var a = o.v.q, b = k.v.q; return o.v.pi === k.v.pi && a.x0 <= b.x1 && a.x1 >= b.x0 && a.y0 <= b.y1 && a.y1 >= b.y0; };
    K.sort(function (a, b) { return mesma(a, b) && a.v.li !== b.v.li && Math.abs(a.c - b.c) < 2 ? firme(b) - firme(a) || b.c - a.c : b.c - a.c; }); var k = K[0]; if (!k || k.c < (n.length > 1 && n !== '11' ? -2.5 : regua ? -1.2 : -0.5) || K.some(function (o) { return o.c > Math.max(k.c - 4, -4) && !mesma(o, k); })) return;   // dois lugares possíveis: fica como estava
    C.push(k); });
  C.sort(function (a, b) { return b.c - a.c; }); var out = [];
  C.forEach(function (k) { if (usadas.indexOf(k.v) >= 0) return; usadas.push(k.v); out.push({ n: k.x.n, x: k.x, pi: k.v.pi, li: k.v.li, q: k.v.q, c: k.c }); });
  return out;
}
// O fim da palavra sem o que o leitor pôs no lugar da chamada: '(QCA)."”' -> '(QCA).'; asp: aspas que existem mesmo ali, antes do número
function semResto(t, n, asp) {
  var o = t, s = String(n), dupla = /["“”]/, pc = /^(.*[A-Za-zÀ-ÿ.,;:!?]['’"“”])%([.,;:]?)$/.exec(t); if (pc) return pc[1] + pc[2];   // 'reses”³,' lido 'reses”%,'
  for (;;) { var c = t.slice(-1), a = t.slice(-2, -1); if (t.length < 2) return o;
    if (/["“”'’‘*°º^~`´§]/.test(c) || /\d/.test(c) && s.indexOf(c) >= 0 && /[^\dA-Za-zÀ-ÿ]/.test(a) || /[!?]/.test(c) && /[.,;:)\]”"][!?]*$/.test(t.slice(0, -1)) || /[.,;:]/.test(c) && /[\d"“”'’*°º]/.test(a) && /[.,;:!?)]["“”'’*°º]*\d*$/.test(t.slice(0, -1)) && /\d|["“”'’*°º]/.test(a) && !/[A-Za-zÀ-ÿ]\d*$/.test(t.slice(0, -1)) && !/\d\d$/.test(t.slice(0, -1))) { t = t.slice(0, -1); continue; } break; }
  if (!/[A-Za-zÀ-ÿ0-9]/.test(t)) return o;
  var f = /^(.*[A-Za-zÀ-ÿ)\]][.,;:!?…]+["“”’])[^"“”’]{1,3}[.,]?["“”’]?$/.exec(o); if (asp && f && /\d/.test(o.slice(f[1].length))) t = f[1].slice(0, -1);   // 'truth."s9.”' com a nota 59
  var m = /^(.*[A-Za-zÀ-ÿ]{3})(\d{1,2})([.,;:)]+)$/.exec(t); if (m && m[2].split('').every(function (c) { return s.indexOf(c) >= 0; })) t = m[1] + m[3];   // "mechanisms6;" com a nota 16
  return t + (asp ? asp > 1 || dupla.test(o.slice(t.length)) ? '”' : '’' : '');
}
// Põe a chamada na linha da leitura guardada, no lugar do sinal errado que estivesse ali. L: as linhas da página
function anotar(L, l, q, n) {
  var hx = l.hx, t = String(n), P = l.p, nova = { t: t, c: 99, b: { x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1 }, nota: true, comeco: false, num: n, lido: t, antes: '', firme: true, olhada: 1 };
  // o número foi lido, mas caiu solto em outra linha ("MP. 115" com a linha partida): ele mesmo vira a chamada
  for (var k = 0; k < L.length; k++) for (var j = 1; j < L[k].p.length; j++) { var o = L[k].p[j], xm = (o.b.x0 + o.b.x1) / 2, ym = (o.b.y0 + o.b.y1) / 2; if (L[k] !== l && !o.nota && o.t.replace(/\D/g, '') === t && !/[A-Za-zÀ-ÿ]/.test(o.t) && xm > q.x0 - hx * 0.3 && xm < q.x1 + hx * 0.3 && ym > q.y0 - hx * 0.5 && ym < q.y1 + hx * 0.5) { L[k].p[j] = nova; return true; } }
  P = P.filter(function (w) { if (w.nota && w.comeco && w === P[0]) return true; var m = (w.b.x0 + w.b.x1) / 2, dentro = m > q.x0 - hx * 0.3 && m < q.x1 + hx * 0.3; return !(dentro && (w.nota || w.b.x1 - w.b.x0 < q.x1 - q.x0 + hx * 1.2 && !/[A-Za-zÀ-ÿ]{2}/.test(w.t) && !/^[a-zA-Z]$/.test(w.t))); });
  var i = -1; P.forEach(function (w, k) { if (!w.nota && (w.b.x0 + w.b.x1) / 2 < q.x0) i = k; }); if (i < 0) return false;
  var a = P[i], fim = a.b.x1 > q.x0 + hx * 0.1 || /["“”'’‘*°º^]$/.test(a.t) && !q.asp;
  if (fim || q.asp && !/["”’']$/.test(a.t)) { var nt = semResto(a.t, n, q.asp); if (nt !== a.t) { a.t1 = a.t1 || a.t; a.t = nt; } }
  if (a.b.x1 > q.x0) a.b = { x0: a.b.x0, y0: a.b.y0, x1: Math.max(a.b.x0 + 2, q.x0 - 1), y1: a.b.y1 };
  while (P[i + 1] && P[i + 1].nota && P[i + 1].b.x0 < q.x0) i++;
  P.splice(i + 1, 0, nova); l.p = P; return true;
}
// As marcas que vale guardar, na página que está sendo lida: [{ l: linha, q: marca }]. Aspas, acento solto e apóstrofo no meio da palavra ficam de fora
function procurar(g, W, H, linhas) {
  // ANTES: numa linha de uma palavra só ("things.³⁴") a altura da letra sai errada, e o número parecia grande demais para ser chamada. AGORA: ali vale a altura das linhas vizinhas
  var T = linhas.filter(function (l) { return l.base && l.p.length > 3; });
  function vizinha(l) { if (l.p.length > 2 || T.length < 4) return l.hx; var y = l.base[0], V = T.slice().sort(function (a, b) { return Math.abs(a.base[0] - y) - Math.abs(b.base[0] - y); }).slice(0, 3).map(function (o) { return o.hx; }), m = med(V); return Math.max.apply(null, V) < Math.min.apply(null, V) * 1.15 && Math.abs(l.hx / m - 1) > 0.15 && Math.abs(l.hx / m - 1) < 0.5 ? m : l.hx; }
  var out = []; linhas.forEach(function (lo) { var l = lo; if (!l.base || !(l.hx > 4) || !l.p.some(function (w) { return !w.nota && /[A-Za-zÀ-ÿ]{2}/.test(w.t); })) return;
    var hv = vizinha(l); if (hv !== l.hx) l = { b: l.b, base: l.base, p: l.p, hx: hv };
    var V = marcas(g, W, H, l, l.b.x0 - l.hx, l.b.x1 + l.hx * 3.6);
    // de novo, com a tinta mais clara: só o que muda de tamanho
    marcas(g, W, H, l, l.b.x0 - l.hx, l.b.x1 + l.hx * 3.6, 234).forEach(function (q) { var d = l.hx * 0.12; if (!V.some(function (o) { return Math.abs(o.x0 - q.x0) < d && Math.abs(o.x1 - q.x1) < d && Math.abs(o.y0 - q.y0) < d && Math.abs(o.y1 - q.y1) < d; })) V.push(q); });
    V.forEach(function (q) { var r = (q.x1 - q.x0 + 1) / (q.y1 - q.y0 + 1);
      if (q.alt < 0.66 || q.alt > 1.6 || q.sob < 0.2 || q.sob > 1.2 || q.dep < 0.22 || q.ant > 1.3 || r < 0.12 || r > 3 || q.q > 4 || !l.p.some(function (w) { return !w.nota && (w.b.x0 + w.b.x1) / 2 < q.x0; })) return; if (!out.some(function (o) { return o.l === lo && o.q.x0 === q.x0 && o.q.x1 === q.x1 && o.q.y0 === q.y0 && o.q.y1 === q.y1; })) out.push({ l: lo, q: q }); }); });
  return out;
}
// Guarda a leitura da marca junto da linha, em pouco espaço: para cada passo do leitor, as quatro letras mais prováveis e quanto
function guardar(l, q, lido) {
  function c(v) { return Math.round(v * 100) / 100; }
  (l.mk = l.mk || []).push({ x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1, q: q.q, asp: q.asp, alt: c(q.alt), sob: c(q.sob), dep: c(Math.min(q.dep, 99)), ant: c(Math.min(q.ant, 99)), t: texto(lido), p: lido.p, a: lido.alt.split(VAZIO).join('\t'), v: [].map.call(lido.v, function (x) { return Math.round(x * 1000); }) });
}
function abrir(m) { return { p: m.p, alt: m.a.split('\t').join(VAZIO), v: m.v.map(function (x) { return x / 1000; }), t: m.t }; }
// A letra grande que abre o capítulo, da altura de duas a cinco linhas. ANTES: o leitor não sabia o que fazer com ela e a deixava de fora: o capítulo começava em "ostuma-se dizer", "STE livro reúne".
// AGORA: mancha do tamanho certo, na margem da coluna, com o alto na primeira linha e o pé na última das que recuaram para lhe dar lugar; ela é lida sozinha, e a montagem a junta à palavra (letraGrande)
function grandes(g, W, H, linhas, soltas) {
  var T = linhas.filter(function (l) { return l.base && l.p.length > 2 && l.p.reduce(function (t, w) { return t + w.t.length; }, 0) > 20; }); if (T.length < 6) return [];
  var hx = med(T.map(function (l) { return l.hx; })), e = 3, w = Math.floor(W / e), h = Math.floor(H / e), V = new Uint8Array(w * h), C = [], fila = [], x, y, k, dx, dy; if (!(hx > 6)) return [];
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var i = y * e * W + x * e, t = 255; for (dy = 0; dy < e; dy++) for (dx = 0; dx < e; dx++) if (g[i + dy * W + dx] < t) t = g[i + dy * W + dx]; if (t < 185) V[y * w + x] = 1; }
  for (k = 0; k < V.length; k++) { if (V[k] !== 1) continue; var c = { x0: w, x1: 0, y0: h, y1: 0, n: 0 }; fila.push(k); V[k] = 2;
    while (fila.length) { var q = fila.pop(), a = q % w, b = (q - a) / w; c.n++; if (a < c.x0) c.x0 = a; if (a > c.x1) c.x1 = a; if (b < c.y0) c.y0 = b; if (b > c.y1) c.y1 = b;
      for (dy = -1; dy < 2; dy++) for (dx = -1; dx < 2; dx++) { var u = a + dx, v = b + dy; if (u >= 0 && v >= 0 && u < w && v < h && V[v * w + u] === 1) { V[v * w + u] = 2; fila.push(v * w + u); } } }
    c.w = (c.x1 - c.x0 + 1) * e; c.h = (c.y1 - c.y0 + 1) * e; if (c.h < hx * 2.3 || c.h > hx * 14 || c.w > c.h * 1.5 || c.w < c.h * 0.12 || c.n * e * e < c.w * c.h * 0.1) continue;
    c.x0 *= e; c.y0 *= e; c.x1 = c.x0 + c.w - 1; c.y1 = c.y0 + c.h - 1; if (c.x0 > 4 && c.x1 < W - 5) C.push(c); }
  function base(l, x) { return l.base[0] + (l.base[1] - l.base[0]) * (x - l.b.x0) / Math.max(1, l.b.x1 - l.b.x0); }
  (soltas || []).forEach(function (s) { C.push({ x0: s.x0, x1: s.x1, y0: s.y0, y1: s.y1, w: s.x1 - s.x0 + 1, h: s.y1 - s.y0 + 1, px: s }); });   // as que a limpeza da folha tinha apagado
  return C.map(function (c) {
    var L = []; linhas.forEach(function (l) { if (!l.base || l.hx < hx * 0.7 || l.hx > hx * 1.6) return; var bs = base(l, c.x1); if (bs < c.y0 + hx * 0.6 || bs > c.y1 + hx) return; var P = l.p.filter(function (w) { return w.b && (w.b.x0 + w.b.x1) / 2 > c.x1 && w.b.x1 - c.x1 > hx * 0.5; });
      if (P.length < l.p.length) bs = l.base[1];   // o que foi lido no lugar da letra entorta a linha de base naquela ponta
      if (P.reduce(function (t, w) { return t + w.t.length; }, 0) < 12 || P[0].b.x0 - c.x1 > hx * 4 || P[0].b.x0 < c.x1 - hx * 2.5) return; L.push({ l: l, bs: bs, fora: l.p.filter(function (w) { return P.indexOf(w) < 0; }) }); });
    L.sort(function (a, b) { return a.bs - b.bs; }); if (L.length < 2 || L.length > 6) return null; var A = L[0], Z = L[L.length - 1];
    if (c.y0 < A.bs - hx * 3.2 || c.y0 > A.bs - hx || c.y1 < Z.bs - hx || c.y1 > Z.bs + hx * 1) return null;
    if (L.some(function (o) { return o.fora.some(function (w) { return w.nota || w.c > 85 && /[A-Za-zÀ-ÿ\d]{2}/.test(w.t) && !/^[A-Z]{2}$/.test(w.t); }); })) return null;   // palavra de verdade naquele lugar: não é letra de abertura
    // as linhas de baixo voltam à margem em que a letra está
    var D = T.filter(function (l) { return base(l, c.x0) > Z.bs + hx && base(l, c.x0) < Z.bs + hx * 14 && l.b.x0 < c.x1; }).map(function (l) { return l.b.x0; }); if (D.length < 2) return null;
    if (c.x0 - Math.min.apply(null, D) > hx * 3.5 || Math.min.apply(null, D) - c.x0 > hx * 3) return null;
    return { l: A.l, L: L, q: { x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1 }, px: c.px, hx: hx, n: L.length, m: Math.min.apply(null, D) };
  }).filter(Boolean);
}
function recorteGrande(g, W, H, x) { var s = x.px; return s ? recorte(s.px, s.w, s.h, { x0: 4, y0: 4, x1: s.w - 5, y1: s.h - 5 }) : recorte(g, W, H, x.q); }
// Guarda a letra na primeira linha; tira o que o primeiro leitor pôs no lugar dela ('M"', "|", "*—="); e as linhas ao lado passam a começar na margem, como as de baixo
function guardarGrande(x, lido) {
  var NUM = { '0': 'O', '1': 'I', '|': 'I', '5': 'S', '8': 'B' }, t = texto(lido).replace(/[01|58]/g, function (s) { return NUM[s]; }).replace(/[^A-Za-zÀ-ÿ]/g, ''), M = {}, c = 0, i, k;   // sozinho, o "O" redondo é lido como zero
  for (i = 0; i < lido.p; i++) for (k = 0; k < 4; k++) { var s = lido.alt[i * 4 + k]; if (s !== VAZIO && s) { s = NUM[s] || s; M[s] = Math.max(M[s] || 0, lido.v[i * 4 + k]); } }
  var o = Object.keys(M).sort(function (a, b) { return M[b] - M[a]; }).slice(0, 4); if (t.length !== 1) t = (o.filter(function (s) { return /[A-Za-zÀ-ÿ]/.test(s); })[0] || ''); if (!t) return false; c = Math.max(M[t] || 0, M[t.toUpperCase()] || 0);
  if (c < 0.5 || t !== t.toUpperCase() && !/[cosuvwxzpkçóôúéí]/.test(t)) return false; t = t.toUpperCase();   // letra de abertura é sempre maiúscula; nestas a forma é a mesma
  x.l.cap = { t: t, c: Math.round(c * 100), ou: o.join(''), x0: x.q.x0, x1: x.q.x1, y0: x.q.y0, y1: x.q.y1, n: x.n }; return true;
}
// A segunda olhada. r: o que faltam() devolveu; lacunas: a conta das chamadas (montagem.js). Anota na própria leitura as chamadas achadas.
// Mais de uma volta: achado o 9 e o 12, a conta mostra que faltam também o 10 e o 11, e em que trecho
function olhar(r, lacunas) {
  var faltas = r.faltas, vistas = [], T = r.chamadas.slice(), achadas = [];
  r.paginas.forEach(function (pg, pi) { pg.corpoL.forEach(function (l, li) { ((l.de || l).mk || []).forEach(function (m) { vistas.push({ pi: pi, li: li, q: m, r: abrir(m) }); }); }); });
  var regua = medir(T, vistas), comoI = umComoI(T, vistas);
  for (var volta = 0; volta < 4 && faltas.length; volta++) {
    var A = decidir(r, faltas, vistas, regua, comoI).filter(function (x) { var pg = r.paginas[x.pi]; return anotar(pg.origem || pg.l.map(function (l) { return l.de || l; }), pg.corpoL[x.li].de, x.q, x.n); }); if (!A.length) break;
    A.forEach(function (x) { vistas = vistas.filter(function (v) { return !(v.pi === x.pi && v.li === x.li && v.q.x0 <= x.q.x1 && v.q.x1 >= x.q.x0); }); faltas = faltas.filter(function (f) { return f !== x.x; }); T.push({ n: x.n, pg: x.pi, li: x.li, x0: x.q.x0, x1: x.q.x1 }); achadas.push(x); });
    T.sort(function (a, b) { return a.pg - b.pg || a.li - b.li || a.x0 - b.x0; }); if (!regua) regua = medir(T, vistas);
    // o trecho de cada número que ainda falta encolhe: fica entre a chamada de antes e a de depois
    faltas.forEach(function (f) { T.forEach(function (t) { if (!noTrecho(f, t.pg, t.li, t)) return; if (t.n < f.n) f.de = [t.pg, t.li, t.x1]; else if (t.n > f.n) f.ate = [t.pg, t.li, t.x0]; }); });
    faltas = lacunas(T, faltas);
  }
  return { achadas: achadas, regua: regua, vistas: vistas, faltas: faltas };
}
var api = { procurar: procurar, recorte: recorte, guardar: guardar, grandes: grandes, recorteGrande: recorteGrande, guardarGrande: guardarGrande, olhar: olhar, umComoI: umComoI, chance: chance, cabe: cabe, noTrecho: noTrecho, abrir: abrir, semResto: semResto };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EpublyOlhada = api;
})(typeof self !== 'undefined' ? self : this);
