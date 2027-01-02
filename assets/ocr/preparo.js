/* Epubly · OCR no aparelho · preparo da página.
   Recebe a folha escaneada em tons de cinza e devolve a(s) página(s) prontas para leitura: fundo branco, sem borda
   preta nem sujeira, folha dupla separada, texto na horizontal. Só contas sobre vetores: roda em Web Worker e em Node. */
(function (raiz) {
'use strict';

// Tira a sombra: divide cada ponto pelo tom do papel em volta. O tom do papel é o percentil alto de blocos de 8×8,
// alargado para passar por cima das letras e suavizado. Onde não há papel (borda preta da copiadora) o fundo vira branco.
function limparFundo(g, W, H) {
  var B = 8, w = Math.ceil(W / B), h = Math.ceil(H / B), p = new Float32Array(w * h), hist = new Uint16Array(256), x, y;
  for (var by = 0; by < h; by++) for (var bx = 0; bx < w; bx++) {
    var ya = by * B, yb = Math.min(H, ya + B), xa = bx * B, xb = Math.min(W, xa + B), n = (yb - ya) * (xb - xa), mx = 0, c;
    for (y = ya; y < yb; y++) for (var o = y * W + xa, fo = y * W + xb; o < fo; o++) { c = g[o]; hist[c]++; if (c > mx) mx = c; }
    var q = n * 0.12, v = mx; while (v > 0 && (q -= hist[v]) > 0) v--;
    for (y = ya; y < yb; y++) for (o = y * W + xa, fo = y * W + xb; o < fo; o++) hist[g[o]] = 0;
    p[by * w + bx] = v;
  }
  var m = filtro(filtro(p, w, h, 3, true, Math.max, 0), w, h, 3, false, Math.max, 0);
  m = media(media(m, w, h, 4, true), w, h, 4, false);
  // ANTES: tudo recalculado em cada ponto da folha. AGORA: a mesma conta, com o que só depende da coluna (ou do par de linhas) feito uma vez: sai igual, em menos tempo
  var out = new Uint8Array(W * H), cx0 = new Int32Array(W), cx1 = new Int32Array(W), ctx = new Float64Array(W), ctn = new Float64Array(W), hA = new Float64Array(W), hB = new Float64Array(W), linA = -1, linB = -1;
  for (x = 0; x < W; x++) {
    var fx = (x - B / 2 + 0.5) / B; if (fx < 0) fx = 0; else if (fx > w - 1) fx = w - 1;
    var x0 = fx | 0; cx0[x] = x0; cx1[x] = x0 + 1 < w ? x0 + 1 : x0; ctx[x] = fx - x0; ctn[x] = 1 - ctx[x];
  }
  function deLado(r, d) { for (var x = 0, l = r * w; x < W; x++) d[x] = m[l + cx0[x]] * ctn[x] + m[l + cx1[x]] * ctx[x]; }
  for (y = 0; y < H; y++) {
    var fy = Math.min(h - 1, Math.max(0, (y - B / 2 + 0.5) / B)), y0 = fy | 0, y1 = Math.min(h - 1, y0 + 1), ty = fy - y0, tn = 1 - ty, i = y * W;
    if (linA !== y0) { if (linB === y0) { var tr = hA; hA = hB; hB = tr; linA = y0; linB = -1; } else { deLado(y0, hA); linA = y0; } }
    if (linB !== y1) { deLado(y1, hB); linB = y1; }
    for (x = 0; x < W; x++, i++) {
      var bg = hA[x] * tn + hB[x] * ty, u = g[i];
      if (bg < 60 || u > bg * 0.8801) { out[i] = 255; continue; }   // sem papel em volta, ou papel limpo
      var r = u / bg;                                  // 1 = papel
      r = (r - 0.18) / 0.70;                           // tinta a 18% do papel vira preto; 88% já é branco
      out[i] = r <= 0 ? 0 : r >= 1 ? 255 : (r * 255) | 0;
    }
  }
  reforcarTinta(out, W, H);
  out.papel = { t: p, w: w, h: h, B: B };   // o tom do papel, bloco a bloco: diz se a "palavra" lida está no papel ou na borda escura da foto
  return out;
}
// ANTES: a conta da tinta era uma só para a folha: preto perto de 18% do papel. Nota de rodapé impressa em tinta clara (60% do papel) ficava quase branca, um terço das letras sumia como sujeira
// e a nota saía ilegível ou virava figura ("O cogumelo no fim do mundo"). AGORA: onde só há tinta clara em volta, ela é escurecida até o preto; texto já escuro e sombra do verso
// da folha ficam como estão, e também a sombra da dobra do livro, que pinta o bloco quase todo (letra cobre menos de um quarto dele)
function reforcarTinta(g, W, H) {
  var B = 16, N = 32, w = Math.ceil(W / B), h = Math.ceil(H / B), q = new Float32Array(w * h * N), k, x, y, i;
  for (y = 0, i = 0; y < H; y++) { var l = (y / B | 0) * w; for (x = 0; x < W; x++, i++) if (g[i] < 232) q[(l + (x / B | 0)) * N + (g[i] >> 3)]++; }
  function soma(a, passo, lim, n, r) {   // soma corrida dos vizinhos, por faixa de tom
    var o = new Float32Array(a.length);
    for (var u = 0; u < n; u++) for (var k = 0; k < N; k++) { var b = lim(u), s = 0, j; for (j = 0; j < Math.min(r, b.n); j++) s += a[(b.i + j * passo) * N + k];
      for (j = 0; j < b.n; j++) { if (j + r < b.n) s += a[(b.i + (j + r) * passo) * N + k]; if (j - r - 1 >= 0) s -= a[(b.i + (j - r - 1) * passo) * N + k]; o[(b.i + j * passo) * N + k] = s; } }
    return o;
  }
  q = soma(q, 1, function (u) { return { i: u * w, n: w }; }, h, 5); q = soma(q, w, function (u) { return { i: u, n: h }; }, w, 1);
  var m = new Float32Array(w * h), cheio = new Uint8Array(w * h), area = 11 * 3 * B * B, algum = false, d, t;
  for (i = 0; i < w * h; i++) { t = 0; for (k = 0; k < N; k++) t += q[i * N + k]; if (t > area * 0.28) for (x = i % w, d = Math.max(0, x - 6); d <= Math.min(w - 1, x + 6); d++) cheio[i - x + d] = 1; }
  for (i = 0; i < w * h; i++) {
    t = 0; for (k = 0; k < N; k++) t += q[i * N + k];
    m[i] = 1; if (t < area * 0.02 || cheio[i] || i < w * h * 0.04 || i > w * h * 0.96 || i % w < w * 0.03 || i % w > w * 0.97) continue;
    var c = t * 0.08; for (k = 0; k < N && (c -= q[i * N + k]) > 0; k++);
    var tom = k * 8 + 4; if (tom < 120 || tom > 180) continue;   // já é escura, ou é clara demais: sombra do verso
    m[i] = Math.min(3, 235 / (255 - tom)); algum = true;
  }
  if (!algum) return;
  // só vale faixa deitada, de várias palavras seguidas em tinta clara: a dobra e a beirada são faixas em pé, e escurecê-las mudava o lugar do corte entre as duas páginas
  var m0 = m.slice(); algum = false; for (i = 0; i < w * h; i++) if (m0[i] > 1) { var li = i - i % w, lg = 0; for (d = Math.max(li, i - 16); d <= Math.min(li + w - 1, i + 16); d++) if (m0[d] > 1) lg++; if (lg < 17) m[i] = 1; else algum = true; }
  if (!algum) return;
  var m1 = m.slice(); for (i = 0; i < w * h; i++) if (m0[i] > 1 && m1[i] === 1) for (d = -5; d < 6; d++) if (m1[i + d * w] > 1) { m[i] = m0[i]; break; }   // a última linha da nota, curta, encostada na faixa
  m = media(media(m, w, h, 1, true), w, h, 1, false);
  for (y = 0, i = 0; y < H; y++) { l = (y / B | 0) * w; for (x = 0; x < W; x++, i++) if (g[i] < 255) { var f = m[l + (x / B | 0)]; if (f > 1) { var v = 255 - (255 - g[i]) * f; g[i] = v < 0 ? 0 : v; } } }
}
function filtro(a, w, h, r, horiz, f, ini) {
  var o = new Float32Array(a.length);
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var v = ini;
    for (var k = -r; k <= r; k++) { var X = horiz ? x + k : x, Y = horiz ? y : y + k; if (X >= 0 && X < w && Y >= 0 && Y < h) v = f(v, a[Y * w + X]); }
    o[y * w + x] = v;
  }
  return o;
}
function media(a, w, h, r, horiz) {
  var o = new Float32Array(a.length);
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var s = 0, n = 0;
    for (var k = -r; k <= r; k++) { var X = horiz ? x + k : x, Y = horiz ? y : y + k; if (X >= 0 && X < w && Y >= 0 && Y < h) { s += a[Y * w + X]; n++; } }
    o[y * w + x] = s / n;
  }
  return o;
}

// Componentes ligados (manchas de tinta) na metade da resolução. Devolve caixas em pontos da imagem cheia.
function manchas(g, W, H, lim) {
  var w = W >> 1, h = H >> 1, rot = new Int32Array(w * h), pai = [0];
  function raizDe(a) { while (pai[a] !== a) { pai[a] = pai[pai[a]]; a = pai[a]; } return a; }
  for (var y = 0; y < h; y++) for (var x = 0, i = (y * 2) * W; x < w; x++, i += 2) {
    if (g[i] >= lim && g[i + 1] >= lim && g[i + W] >= lim && g[i + W + 1] >= lim) continue;
    var k = y * w + x, a = x ? rot[k - 1] : 0, best = a;
    if (y) for (var d = -1; d <= 1; d++) {
      if (x + d < 0 || x + d >= w) continue;
      var b = rot[k - w + d]; if (!b) continue;
      if (!best) best = b; else { var ra = raizDe(best), rb = raizDe(b); if (ra !== rb) { if (ra < rb) pai[rb] = ra; else pai[ra] = rb; } }
    }
    if (!best) { best = pai.length; pai.push(best); }
    rot[k] = best;
  }
  var ids = new Int32Array(pai.length), cs = [];
  for (y = 0, k = -1; y < h; y++) for (x = 0; x < w; x++) {
    if (!rot[++k]) continue;
    var r = raizDe(rot[k]), id = ids[r];
    if (!id) { id = ids[r] = cs.length + 1; cs.push({ x0: x, y0: y, x1: x, y1: y, n: 0 }); }
    var c = cs[id - 1]; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y > c.y1) c.y1 = y; c.n++;
    rot[k] = id;
  }
  cs.forEach(function (c) { c.x0 *= 2; c.y0 *= 2; c.x1 = c.x1 * 2 + 2; c.y1 = c.y1 * 2 + 2; c.n *= 4; c.w = c.x1 - c.x0; c.h = c.y1 - c.y0; });
  return { cs: cs, rot: rot, w: w, h: h };
}

// Altura típica das letras (a moda, pesada, das alturas das manchas entre 10 e 90 px em 300 dpi).
function alturaLetra(cs) {
  var hst = new Float32Array(100);
  cs.forEach(function (c) { if (c.h >= 10 && c.h < 90 && c.w >= 4 && c.w < c.h * 6 && c.n > c.h * 2) hst[c.h]++; });
  var best = 0, bh = 24;
  for (var i = 10; i < 98; i++) { var s = hst[i - 2] + hst[i - 1] + hst[i] + hst[i + 1] + (hst[i + 2] || 0); if (s > best) { best = s; bh = i; } }
  // Página de referências: tanta maiúscula e algarismo que o grupo mais cheio é o deles, não o do "x" (24 em vez de 16), e a letra miúda
  // ia para o leitor sem ampliar. Acima do "x" há sempre o grupo das letras altas; se em cima não há nada e embaixo há um grupo forte, é ele
  function soma(i) { return hst[i - 2] + hst[i - 1] + hst[i] + hst[i + 1] + (hst[i + 2] || 0); }
  var baixo = 0, bx = 0, alto = 0, k;
  for (k = Math.max(10, Math.ceil(bh * 0.56)); k <= Math.min(bh - 4, bh * 0.78); k++) if (soma(k) > baixo) { baixo = soma(k); bx = k; }
  for (k = Math.ceil(bh * 1.28); k <= Math.min(97, bh * 1.6); k++) alto = Math.max(alto, soma(k));
  if (best >= 60 && baixo >= best * 0.45 && alto < best * 0.12) return bx;
  return bh;   // ≈ altura do "x"
}

// Moldura de quadro com letras encostadas: separa o que é fio (corrida longa na horizontal ou na vertical) do que sobra. Sobra do tamanho de letra, com outras
// letras por perto, vira mancha própria; as pontas do fio não. Só vale quando quase tudo é fio (desenho e gráfico ficam como estavam)
function soltarLetras(M, id, hx, viz, gw, cel) {
  var c = M.cs[id - 1], w = M.w, rot = M.rot, X0 = c.x0 >> 1, Y0 = c.y0 >> 1, X1 = Math.min(w - 1, (c.x1 - 2) >> 1), Y1 = Math.min(M.h - 1, (c.y1 - 2) >> 1), W = X1 - X0 + 1, H = Y1 - Y0 + 1, V = new Uint8Array(W * H), col = new Uint8Array(W), n = 0, fio = 0, x, y, k, q, novas = [];
  for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (rot[(Y0 + y) * w + X0 + x] === id) { V[y * W + x] = 1; n++; }
  function corridas(A, B, passoA, passoB, min) {
    for (var a = 0; a < A; a++) for (var b = 0, i = a * passoA, ini = -1; b <= B; b++, i += passoB) { if (b < B && V[i]) { if (ini < 0) ini = b; continue; }
      if (ini >= 0 && b - ini >= min) for (var r = ini; r < b; r++) V[a * passoA + r * passoB] |= 2; ini = -1; }
  }
  corridas(H, W, W, 1, hx * 1.6); for (k = 0; k < V.length; k++) if (V[k] & 2) col[k % W] = 1;
  // moldura mesmo: fios deitados de lado a lado. A sombra da dobra, de alto a baixo, não tem
  if (col.reduce(function (p, v) { return p + v; }, 0) < W * 0.8) return novas;
  corridas(W, H, 1, W, hx * 1.5);   // na metade da resolução: 3,2 e 3 alturas de letra
  for (k = 0; k < V.length; k++) if (V[k] & 2) fio++; if (fio < n * 0.82) return novas;
  var fila = [];
  for (k = 0; k < V.length; k++) { if (V[k] !== 1) continue; var m = { x0: W, x1: 0, y0: H, y1: 0, n: 0 }, pts = []; fila.push(k); V[k] = 4;
    while (fila.length) { q = fila.pop(); pts.push(q); x = q % W; y = (q - x) / W; m.n++; if (x < m.x0) m.x0 = x; if (x > m.x1) m.x1 = x; if (y < m.y0) m.y0 = y; if (y > m.y1) m.y1 = y;
      for (var dy = -1; dy < 2; dy++) for (var dx = -1; dx < 2; dx++) { var a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < W && b < H && V[b * W + a] === 1) { V[b * W + a] = 4; fila.push(b * W + a); } } }
    var lw = (m.x1 - m.x0 + 1) * 2, lh = (m.y1 - m.y0 + 1) * 2, cx = (X0 + (m.x0 + m.x1) / 2) * 2, cy = (Y0 + (m.y0 + m.y1) / 2) * 2;
    if (lh < hx * 0.6 || lh > hx * 3.2 || lw < hx * 0.1 || lw > hx * 5 || m.n * 4 < hx * hx * 0.1 || (viz[(cy / cel | 0) * gw + (cx / cel | 0)] || 0) < 3) continue;
    novas.push({ x0: (X0 + m.x0) * 2, y0: (Y0 + m.y0) * 2, x1: (X0 + m.x1) * 2 + 2, y1: (Y0 + m.y1) * 2 + 2, n: m.n * 4, w: lw, h: lh, fio: false, mancha: false, letra: true, solta: true });
    pts.forEach(function (p) { x = p % W; rot[(Y0 + (p - x) / W) * w + X0 + x] = M.cs.length + novas.length; }); }
  return novas;
}

// O pedaço em pé faz parte de um fio? Segue a tinta para cima e para baixo: fio continua reto, com branco dos dois lados
function fioReto(B, w, h, m, hx) {
  var total = 0, limpo = 0, lado = m.x1 - m.x0 + 4;
  [-1, 1].forEach(function (d) {
    var x = (m.x0 + m.x1) >> 1, y = d < 0 ? m.y0 : m.y1;
    for (var n = 0; n < hx * 6; n++) { y += d; if (y < 0 || y >= h) break; var v = [0, -1, 1].find(function (e) { return x + e >= 0 && x + e < w && B[y * w + x + e]; }); if (v === undefined) break; x += v; total++;
      if (!(x - lado >= 0 && B[y * w + x - lado]) && !(x + lado < w && B[y * w + x + lado])) limpo++; }
  });
  return total > hx * 1.2 && limpo > total * 0.7;
}

// Sombra da dobra do livro (pontinhos) encostada no texto: a primeira letra da linha gruda nela e saía junto ("university" virava "ity", "prolific" virava "fic").
// O traço da letra é grosso e o pontinho não: tirando o que é fino, sobra a letra. Ela só volta se estiver em fila com letra já aceita, na mesma linha, sem vão grande.
// Devolve os pontos da folha a repor e as letras achadas
function letrasNaSombra(g, W, H, M, id, hx, letras) {
  var c = M.cs[id - 1], X0 = Math.max(1, c.x0), Y0 = Math.max(1, c.y0), X1 = Math.min(W - 1, c.x1), Y1 = Math.min(H - 1, c.y1), w = X1 - X0, h = Y1 - Y0, k, x, y, r = hx >= 18 ? 1 : 0;
  if (w < hx || h < hx * 2 || w * h > 12e6) return null;
  var perto = letras.filter(function (l) { return l.x1 > c.x0 - hx * 2 && l.x0 < c.x1 + hx * 2 && l.y1 > c.y0 && l.y0 < c.y1; }); if (perto.length < 4) return null;
  // só puxa letra quem está mesmo numa linha de texto: três vizinhas no mesmo pé (desenho, retícula e carimbo redondo não têm)
  perto = perto.filter(function (l) { var v = 0; for (var i = 0; i < letras.length && v < 3; i++) { var o = letras[i]; if (o !== l && (Math.abs(o.y1 - l.y1) < hx * 0.2 || Math.abs(o.y0 - l.y0) < hx * 0.15 && Math.abs(o.y1 - l.y1) < hx * 0.7) && Math.abs(o.x0 - l.x0) < hx * 9 && o.h < hx * 2.2 && o.n > o.w * o.h * 0.15) v++; } return v > 2; }); if (perto.length < 4) return null;
  var B = new Uint8Array(w * h), F = new Uint8Array(w * h);
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (g[(Y0 + y) * W + X0 + x] < 140 && M.rot[((Y0 + y) >> 1) * M.w + ((X0 + x) >> 1)] === id) B[y * w + x] = 1;
  var ps = [], fila = [];
  // duas vezes: com toda a tinta, e só com a mais preta (o círculo de caneta marca-texto que encosta na letra é mais claro do que ela)
  [140, 80].forEach(function (lim) {
    var T = lim > 100 ? B : B.map(function (v, k) { var x = k % w; return v && g[(Y0 + (k - x) / w) * W + X0 + x] < lim ? 1 : 0; }); F.fill(0);
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { k = y * w + x; if (T[k] && T[k + 1] && T[k + w] && T[k + w + 1] && (!r || T[k - 1] && T[k - w] && T[k - w - 1] && T[k - w + 1] && T[k + w - 1])) F[k] = 1; }
    for (k = 0; k < F.length; k++) { if (F[k] !== 1) continue; var m = { x0: w, x1: 0, y0: h, y1: 0, n: 0, p: [] }; fila.push(k); F[k] = 2;
      while (fila.length) { var q = fila.pop(); m.p.push(q); x = q % w; y = (q - x) / w; m.n++; if (x < m.x0) m.x0 = x; if (x > m.x1) m.x1 = x; if (y < m.y0) m.y0 = y; if (y > m.y1) m.y1 = y;
        for (var dy = -1; dy < 2; dy++) for (var dx = -1; dx < 2; dx++) { var a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < w && b < h && F[b * w + a] === 1) { F[b * w + a] = 2; fila.push(b * w + a); } } }
      var lh = m.y1 - m.y0 + 3, lw = m.x1 - m.x0 + 3; if (lh < hx * 0.5 || lh > hx * 2.4 || lw > hx * 5 || m.n < hx * hx * 0.04 || lw > hx * 1.4 && m.n > (lw - 2) * (lh - 2) * 0.7) continue;   // barra cheia não é letra
      if (lw < hx * 0.5 && fioReto(B, w, h, m, hx)) continue;   // pedaço de moldura ou de fio de tabela: parece "l", mas segue reto
      ps.push({ x0: X0 + m.x0 - 1, x1: X0 + m.x1 + 2, y0: Y0 + m.y0 - 1, y1: Y0 + m.y1 + 2, w: lw, h: lh, n: m.n, p: m.p }); }
  });
  if (!ps.length) return null;
  // do texto para dentro da sombra, letra a letra: mesmo pé (ou mesmo topo), e perto
  ps.forEach(function (p) { var v = 0; ps.forEach(function (o) { if (o !== p && Math.abs(o.y1 - p.y1) < hx * 0.15 && Math.abs(o.x0 - p.x0) > hx * 0.4 && Math.abs(o.x0 - p.x0) < hx * 3) v++; }); p.vao = hx * (v > 3 ? 2.8 : 1.3); });   // palavra inteira na sombra: várias letras no mesmo pé aguentam vão maior
  var aceitas = [], vez = perto.slice(), faixas = [];
  while (vez.length) { var l = vez.pop(); ps.forEach(function (p) { if (p.ok) return; var vao = Math.max(p.x0 - l.x1, l.x0 - p.x1), pe = Math.abs(p.y1 - l.y1), topo = Math.abs(p.y0 - l.y0); if (vao > p.vao || Math.min(p.y1, l.y1) - Math.max(p.y0, l.y0) < Math.min(p.h, l.h) * 0.6 || Math.min(pe, topo) > hx * 0.22) return; p.ok = true; aceitas.push(p); vez.push(p); faixas.push([Math.max(Math.min(p.x0, l.x0), p.x0 - hx * 1.3), Math.min(Math.max(p.x1, l.x1), p.x1 + hx * 1.3), Math.min(p.y0, Math.max(l.y0, p.y0 - hx * 0.6)) - 1, Math.max(p.y1, Math.min(l.y1, p.y1 + hx * 0.5)) + 1].map(Math.round)); }); }
  if (!aceitas.length) return null;
  // a letra inteira de volta: o traço grosso e o que é fino encostado nele
  var volta = [], S = new Uint8Array(w * h), borda = []; aceitas.forEach(function (p) { p.p.forEach(function (q) { S[q] = 1; borda.push(q); }); delete p.p; });
  // entre uma letra e a outra, também a parte fina ("e", "r", "s"): dois pontos por dois já bastam ali
  faixas.forEach(function (f) { var tinta = 0, area = 0, xa = Math.max(0, f[0] - X0), xb = Math.min(w - 1, f[1] - X0), ya = Math.max(0, f[2] - Y0), yb = Math.min(h - 1, f[3] - Y0); for (y = ya; y < yb; y++) for (x = xa; x < xb; x++) { area++; tinta += B[y * w + x]; } if (tinta > area * 0.55) return;   // sombra cheia não é vão entre letras
    for (var y = Math.max(0, f[2] - Y0); y < Math.min(h - 1, f[3] - Y0); y++) for (var x = Math.max(0, f[0] - X0); x < Math.min(w - 1, f[1] - X0); x++) { var k = y * w + x; if (B[k] && B[k + 1] && B[k + w] && B[k + w + 1]) [k, k + 1, k + w, k + w + 1].forEach(function (q) { if (!S[q]) { S[q] = 1; borda.push(q); } }); } });
  for (var passo = 0; passo < 2 + r; passo++) { var nova = []; borda.forEach(function (q) { var x = q % w, y = (q - x) / w; for (var dy = -1; dy < 2; dy++) for (var dx = -1; dx < 2; dx++) { var a = x + dx, b = y + dy, k = b * w + a; if (a >= 0 && b >= 0 && a < w && b < h && B[k] && !S[k]) { S[k] = 1; nova.push(k); } } }); borda = nova; }
  for (k = 0; k < S.length; k++) if (S[k]) { x = k % w; var i = (Y0 + (k - x) / w) * W + X0 + x; volta.push(i, g[i]); }
  return { pontos: volta, letras: aceitas.map(function (p) { return { x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1, n: p.n, w: p.w, h: p.h, fio: false, mancha: false, letra: true, solta: true }; }) };
}

// Apaga o que não é letra: borda, manchas grandes, riscos e fios; e ciscos longe de qualquer letra.
function apagarSujeira(g, W, H, M, hx) {
  var cs = M.cs, cel = Math.max(16, hx * 2), gw = Math.ceil(W / cel), gh = Math.ceil(H / cel), viz = new Uint8Array(gw * gh);
  cs.forEach(function (c) {
    var borda = c.x0 <= 4 || c.y0 <= 4 || c.x1 >= W - 6 || c.y1 >= H - 6;
    c.fio = (c.w > hx * 9 && c.h < hx * 0.8) || (c.h > hx * 7 && c.w < hx * 0.8);
    c.mancha = c.h > hx * 9 || c.w > hx * 22 && c.h > hx * 2.6 || (borda && (c.h > hx * 2.5 || c.w > hx * 2.5));
    c.letra = !c.fio && !c.mancha && c.h >= hx * 0.55 && c.h <= hx * 6 && c.n >= hx * hx * 0.12;
    if (c.letra) for (var y = Math.max(0, (c.y0 / cel | 0) - 1); y <= Math.min(gh - 1, (c.y1 / cel | 0) + 1); y++)
      for (var x = Math.max(0, (c.x0 / cel | 0) - 1); x <= Math.min(gw - 1, (c.x1 / cel | 0) + 1); x++) if (viz[y * gw + x] < 250) viz[y * gw + x]++;
  });
  // ANTES: a letra que encosta na moldura do quadro ("hipótese" na legenda logo acima do fio, "parcimoniosa" dentro da célula) fazia uma mancha só com ela e sumia junto. AGORA: sai o fio, a letra fica
  cs.slice().forEach(function (c, i) { if (c.mancha && !c.fio && c.w > hx * 30 && c.n < c.w * c.h * 0.15 && c.x0 > W * 0.03 && c.y0 > H * 0.02 && c.x1 < W * 0.97 && c.y1 < H * 0.98) soltarLetras(M, i + 1, hx, viz, gw, cel).forEach(function (n) { cs.push(n); }); });
  var fora = new Uint8Array(cs.length + 1), apagou = 0;
  cs.forEach(function (c, i) {
    if (c.solta) return;
    var cx = ((c.x0 + c.x1) / 2 / cel) | 0, cy = ((c.y0 + c.y1) / 2 / cel) | 0, v = viz[Math.min(gh - 1, cy) * gw + Math.min(gw - 1, cx)];
    // ANTES: na folha de rosto os pontinhos da dobra fazem a letra parecer miúda, e o "A" e o "O" do título, grandes demais para ela, saíam ("OS BESTIALIZADOS" virava "BESTI LIZAD"). AGORA: letra grande em fila com outras da mesma altura fica
    if (!c.letra && !c.fio && c.h > hx * 6 && c.h < hx * 16 && c.w < c.h * 1.8 && c.n > c.h * c.h * 0.08 && c.x0 > 4 && c.y0 > 4 && c.x1 < W - 6 && c.y1 < H - 6 && cs.filter(function (o) { return o !== c && Math.abs(o.h - c.h) < c.h * 0.12 && Math.abs(o.y0 + o.y1 - c.y0 - c.y1) < c.h * 0.8 && Math.abs(o.x0 + o.x1 - c.x0 - c.x1) < c.h * 14 && o.w < o.h * 8 && o.n > o.h * o.h * 0.08; }).length > 2) return;
    if (c.fio || c.mancha || (!c.letra && v < 2) || (c.letra && v < 2 && c.h < hx * 0.8)) { fora[i + 1] = 1; c.fora = true; apagou++; }
  });
  var repor = [], achadas = [], boas = cs.filter(function (c) { return c.letra && !c.fora; });
  M.cs.forEach(function (c, i) { if (!c.mancha || c.fio || !c.fora) return; var r = letrasNaSombra(g, W, H, M, i + 1, hx, boas); if (r) { repor.push(r.pontos); achadas = achadas.concat(r.letras); } });
  // ANTES: a letra grande que abre o capítulo, longe das vizinhas pelo próprio tamanho, era tomada por sujeira e apagada, e ninguém mais sabia dela. AGORA: sai da imagem do mesmo jeito (o leitor tropeça nela), mas
  // vai recortada à parte, para ser lida sozinha (olhada.js, grandes)
  M.soltas = []; cs.forEach(function (c) { if (!c.fora || c.fio || c.h < hx * 2.3 || c.h > hx * 14 || c.w > c.h * 1.5 || c.w < c.h * 0.12 || c.n < c.w * c.h * 0.1 || c.x0 < 6 || c.y0 < 6 || c.x1 > W - 7 || c.y1 > H - 7 || M.soltas.length > 11) return;
    var q = { x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, w: c.x1 - c.x0 + 9, h: c.y1 - c.y0 + 9 }; q.px = new Uint8Array(q.w * q.h); for (var y = 0; y < q.h; y++) q.px.set(g.subarray((c.y0 - 4 + y) * W + c.x0 - 4, (c.y0 - 4 + y) * W + c.x0 - 4 + q.w), y * q.w); M.soltas.push(q); });
  if (apagou) for (var y = 0; y < M.h; y++) for (var x = 0; x < M.w; x++) if (fora[M.rot[y * M.w + x]]) {
    for (var dy = -1; dy < 3; dy++) for (var dx = -1; dx < 3; dx++) {
      var X = x * 2 + dx, Y = y * 2 + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      var viz2 = M.rot[Math.min(M.h - 1, Y >> 1) * M.w + Math.min(M.w - 1, X >> 1)];
      if (!viz2 || fora[viz2]) g[Y * W + X] = 255;
    }
  }
  repor.forEach(function (v) { for (var i = 0; i < v.length; i += 2) g[v[i]] = v[i + 1]; });
  return cs.filter(function (c) { return !c.fora; }).concat(achadas);
}

// Folha dupla: a faixa vertical do miolo por onde quase nenhuma letra passa. null = página única.
function acharLombada(cs, W, H, hx) {
  // ANTES: só folha deitada podia ser dupla. AGORA: a folha dupla colada numa página em pé também, quando o texto é deitado e o vão do meio é de duas margens
  var empe = W / H < 1.12, x0 = 0, x1 = W;
  if (empe) { var ls = cs.filter(function (c) { return c.letra; }); if (ls.length < 600) return null;
    var xs = ls.map(function (c) { return (c.x0 + c.x1) / 2; }).sort(function (p, q) { return p - q; }), ys = ls.map(function (c) { return (c.y0 + c.y1) / 2; }).sort(function (p, q) { return p - q; }), q = function (v, f) { return v[Math.floor(v.length * f)]; };
    x0 = q(xs, 0.01); x1 = q(xs, 0.99); var alt = q(ys, 0.99) - q(ys, 0.01); if (x1 - x0 < W * 0.55 || (x1 - x0) / alt < 1.12 || alt < H * 0.25) return null; }
  var a = Math.round(x0 + (x1 - x0) * 0.36), b = Math.round(x0 + (x1 - x0) * 0.64), cob = new Float32Array(b - a), tot = 0, meia = (x0 + x1) / 2;
  cs.forEach(function (c) { if (!c.letra) return; tot++; for (var x = Math.max(a, c.x0); x < Math.min(b, c.x1); x++) cob[x - a]++; });
  if (tot < 60) return W / 2;
  var tol = Math.max(1, tot * 0.0012), best = null, ini = -1;
  for (var i = 0; i <= cob.length; i++) {
    if (i < cob.length && cob[i] <= tol) { if (ini < 0) ini = i; continue; }
    if (ini >= 0) { var larg = i - ini, meio = a + (ini + i) / 2, nota = larg - Math.abs(meio - meia) * 0.15; if (!best || nota > best.nota) best = { nota: nota, larg: larg, meio: meio }; }
    ini = -1;
  }
  return best && best.larg >= hx * (empe ? 5 : 1.6) ? best.meio : null;
}

// Inclinação do texto: o ângulo em que as bases das letras mais se empilham.
function inclinacao(cs, hx) {
  var ps = cs.filter(function (c) { return c.letra && c.h < hx * 2.4; }); if (ps.length < 25) return 0;
  function nota(ang) {
    var t = Math.tan(ang * Math.PI / 180), bin = Math.max(2, hx * 0.12), hs = new Map(), s = 0;
    ps.forEach(function (c) { var k = Math.round((c.y1 - (c.x0 + c.x1) / 2 * t) / bin); hs.set(k, (hs.get(k) || 0) + 1); });
    hs.forEach(function (v, k) { s += v * v + v * (hs.get(k + 1) || 0); });
    return s;
  }
  var ba = 0, bn = -1, a;
  for (a = -6; a <= 6.01; a += 0.25) { var n = nota(a); if (n > bn) { bn = n; ba = a; } }
  var c0 = ba; for (a = c0 - 0.25; a <= c0 + 0.251; a += 0.05) { n = nota(a); if (n > bn) { bn = n; ba = a; } }
  return ba;
}

// Curva da página: liga as letras vizinhas em linhas e mede, em cada ponto da folha, quanto a linha sobe ou desce em
// relação à própria média. Devolve uma grade de desvios (px), usada para endireitar.
function campoDeCurva(cs, W, H, ang, hx) {
  var t = Math.tan(ang * Math.PI / 180), ps = cs.filter(function (c) { return c.letra && c.h >= hx * 0.8 && c.h < hx * 1.35; })
    .map(function (c) { var x = (c.x0 + c.x1) / 2; return { x: x, y: c.y1 - x * t, w: c.w }; }).sort(function (a, b) { return a.x - b.x; });
  if (ps.length < 150) return null;
  var linhas = [];
  ps.forEach(function (p) {
    var m = null, md = hx * 0.45;
    for (var i = 0; i < linhas.length; i++) {
      var l = linhas[i], u = l[l.length - 1]; if (p.x - u.x > hx * 9) continue;
      var k = l.slice(-4), yb = k.reduce(function (s, q) { return s + q.y; }, 0) / k.length, d = Math.abs(p.y - yb);
      if (d < md) { md = d; m = l; }
    }
    if (m) m.push(p); else linhas.push([p]);
  });
  linhas = linhas.filter(function (l) { return l.length >= 14 && l[l.length - 1].x - l[0].x > hx * 18; });
  if (linhas.length < 6) return null;
  var NX = 12, NY = 10, S = new Float64Array(NX * NY), N = new Float64Array(NX * NY), mx = 0;
  linhas.forEach(function (l) {
    // base da linha por mediana móvel: ignora "g", "p", vírgulas
    var ys = l.map(function (p, i) { var v = l.slice(Math.max(0, i - 4), i + 5).map(function (q) { return q.y; }).sort(function (a, b) { return a - b; }); return v[v.length >> 1]; });
    var med = ys.slice().sort(function (a, b) { return a - b; })[ys.length >> 1];
    l.forEach(function (p, i) {
      var d = ys[i] - med, fx = p.x / W * (NX - 1), fy = p.y / H * (NY - 1);
      for (var yy = 0; yy < NY; yy++) for (var xx = 0; xx < NX; xx++) {
        var q = (xx - fx) * (xx - fx) * 1.6 + (yy - fy) * (yy - fy) * 0.35; if (q > 12) continue;
        var g = Math.exp(-q); S[yy * NX + xx] += g * d; N[yy * NX + xx] += g;
      }
    });
  });
  var f = new Float32Array(NX * NY);
  for (var i = 0; i < f.length; i++) { f[i] = N[i] > 1e-6 ? S[i] / N[i] : 0; mx = Math.max(mx, Math.abs(f[i])); }
  return mx < hx * 0.12 ? null : { f: f, nx: NX, ny: NY, max: mx };
}

// Endireita (rotação + curva) lendo a imagem uma vez só, com interpolação. devolve também a conta de volta para a folha.
function endireitar(g, W, H, cx0, cx1, ang, campo, esc) {
  var w = Math.round((cx1 - cx0) * esc), h = Math.round(H * esc), o = new Uint8Array(w * h), t = Math.tan(ang * Math.PI / 180), xm = (cx0 + cx1) / 2;
  var pw = cx1 - cx0;
  function desvio(x, y) {   // x na meia folha, y já sem a inclinação
    if (!campo) return 0;
    var fx = Math.min(campo.nx - 1.001, Math.max(0, x / pw * (campo.nx - 1))), fy = Math.min(campo.ny - 1.001, Math.max(0, y / H * (campo.ny - 1)));
    var a = fx | 0, b = fy | 0, u = fx - a, v = fy - b, n = campo.nx, f = campo.f;
    return (f[b * n + a] * (1 - u) + f[b * n + a + 1] * u) * (1 - v) + (f[(b + 1) * n + a] * (1 - u) + f[(b + 1) * n + a + 1] * u) * v;
  }
  function paraFolha(x, y) {   // ponto da página pronta -> ponto da folha original
    var X = cx0 + x / esc, Y = y / esc, d = desvio(X - cx0, Y - (cx0 - xm) * 0);
    return [X - (Y - H / 2) * t, Y + (X - xm) * t + d];
  }
  // ANTES: tudo recalculado em cada ponto. AGORA: o que só depende da coluna é calculado uma vez (mesmas contas, na mesma ordem: a imagem sai igual)
  var cX = new Float64Array(w), cT = new Float64Array(w), cA = campo && new Int32Array(w), cU = campo && new Float64Array(w), dA = campo && new Float64Array(w), dB = campo && new Float64Array(w), lb = -1, x, n = campo && campo.nx, f = campo && campo.f;
  for (x = 0; x < w; x++) { var X = cx0 + x / esc; cX[x] = X; cT[x] = (X - xm) * t; if (campo) { var fx = Math.min(n - 1.001, Math.max(0, (X - cx0) / pw * (n - 1))); cA[x] = fx | 0; cU[x] = fx - cA[x]; } }
  var minX = Math.max(cx0 - 2, 0), maxX = cx1 + 2, W1 = W - 1, H1 = H - 1;
  for (var y = 0, k = 0; y < h; y++) {
    var Y = y / esc, desl = (Y - H / 2) * t, v2 = 0, v1 = 1;
    if (campo) { var fy = Math.min(campo.ny - 1.001, Math.max(0, Y / H * (campo.ny - 1))), bb = fy | 0; v2 = fy - bb; v1 = 1 - v2;
      if (bb !== lb) { lb = bb; for (x = 0; x < w; x++) { var q = bb * n + cA[x], uu = cU[x]; dA[x] = f[q] * (1 - uu) + f[q + 1] * uu; q += n; dB[x] = f[q] * (1 - uu) + f[q + 1] * uu; } } }
    for (x = 0; x < w; x++, k++) {
      var sx = cX[x] - desl, sy = campo ? Y + cT[x] + (dA[x] * v1 + dB[x] * v2) : Y + cT[x];
      if (sx < minX || sx > maxX || sy < 0 || sy >= H1 || sx >= W1) { o[k] = 255; continue; }
      var a = sx | 0, b = sy | 0, i = b * W + a, g0 = g[i], g1 = g[i + 1], g2 = g[i + W], g3 = g[i + W + 1];
      var u = sx - a, v = sy - b;
      o[k] = (g0 * (1 - u) + g1 * u) * (1 - v) + (g2 * (1 - u) + g3 * u) * v;
    }
  }
  return { g: o, w: w, h: h, paraFolha: paraFolha };
}

// Quanto de tinta há em cada quadrado de 16×16 pontos, de 0 (branco) a f.
var LADO = 16;
function mapaDeTinta(g, W, H) {
  var w = Math.ceil(W / LADO), h = Math.ceil(H / LADO), c = new Uint16Array(w * h);
  for (var y = 0; y < H; y++) { var l = (y / LADO | 0) * w; for (var x = 0, i = y * W; x < W; x++, i++) if (g[i] < 150) c[l + (x >> 4)]++; }
  var s = []; for (y = 0; y < h; y++) { var t = ''; for (x = 0; x < w; x++) t += Math.min(15, Math.ceil(c[y * w + x] / 17)).toString(16); s.push(t); }
  return { lado: LADO, w: w, h: h, l: s };
}
// Sombra pontilhada de fotocópia em preto e branco (a beirada do livro aberto): os pontinhos grudam no começo das linhas.
// ANTES "public services" virava "blic services". AGORA: onde há pontilhado, fica só a tinta que forma traço; ponto solto sai.
function limparPontilhado(g, W, H, hx) {
  var LAD = 24, nx = Math.ceil(W / LAD), ny = Math.ceil(H / LAD), cont = new Float32Array(nx * ny), hz = new Uint8Array(W * H), vt = new Uint8Array(W * H), lim = Math.max(2, Math.round(hx * 0.15)), x, y, k, i;
  for (y = 0, i = 0; y < H; y++) for (x = 0; x < W; x++, i++) { if (g[i] >= 128) continue; k = i; var fim = i - x + W; while (k < fim && g[k] < 128) k++; hz.fill(Math.min(255, k - i), i, k); x += k - i - 1; i = k - 1; }
  // traços na vertical, lendo a folha linha por linha (de coluna em coluna o processador espera a memória a cada ponto)
  var topo = new Int32Array(W).fill(-1);
  for (y = 0, i = 0; y <= H; y++) for (x = 0; x < W; x++, i++) {
    if (y < H && g[i] < 128) { if (topo[x] < 0) topo[x] = y; continue; }
    if (topo[x] >= 0) { var d = Math.min(255, y - topo[x]); for (k = topo[x] * W + x; k < i; k += W) vt[k] = d; topo[x] = -1; }
  }
  // na sombra os pontinhos têm vizinho logo ali, para o lado e para baixo; o traço fino da letra miúda não tem
  function vizinho(i, passo, fim) { var j = i, v = 0; while (j < fim && hz[j]) j += passo; while (j < fim && !hz[j] && v <= lim + 1) { j += passo; v++; } return j < fim && v <= lim + 1 && hz[j] > 0; }
  var solto = new Float32Array(nx * ny);
  for (y = 0, i = 0; y < H; y++) for (x = 0; x < W; x++, i++) { if (!hz[i] || hz[i] > lim || vt[i] > lim) continue; k = (y / LAD | 0) * nx + (x / LAD | 0); solto[k]++; if (vizinho(i, 1, (y + 1) * W) && vizinho(i, W, W * H)) cont[k]++; }
  // zona: quadrados vizinhos cheios de pontinhos (um cisco sozinho não conta), e grande o bastante para ser sombra
  var zona = new Uint8Array(nx * ny), n = 0, X, Y;
  for (Y = 0; Y < ny; Y++) for (X = 0; X < nx; X++) { var s = 0, q = 0; for (var b = -1; b < 2; b++) for (var a = -1; a < 2; a++) { var u = X + a, v = Y + b; if (u < 0 || v < 0 || u >= nx || v >= ny) continue; s += cont[v * nx + u]; q++; } if (s / q > LAD * LAD * 0.035) { zona[Y * nx + X] = 1; n++; } }
  if (n < 40) return 0;
  // a sombra cresce a partir daí, por quadrados que têm pontinhos soltos e ao menos alguns colados
  var pilha = []; for (i = 0; i < nx * ny; i++) if (zona[i]) pilha.push(i);
  while (pilha.length) { var q0 = pilha.pop(), qx = q0 % nx, qy = q0 / nx | 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var u = qx + d[0], v = qy + d[1], j = v * nx + u; if (u < 0 || v < 0 || u >= nx || v >= ny || zona[j] || solto[j] < LAD * LAD * 0.03 || cont[j] < LAD * LAD * 0.005) return; zona[j] = 1; pilha.push(j); }); }
  // a franja da sombra tem menos pontinhos: entra também o quadrado vizinho que tem algum
  for (var v2 = 0; v2 < 2; v2++) { var z0 = zona.slice(); for (Y = 0; Y < ny; Y++) for (X = 0; X < nx; X++) if (!z0[Y * nx + X] && solto[Y * nx + X] > LAD * LAD * 0.008 && (X && z0[Y * nx + X - 1] || X < nx - 1 && z0[Y * nx + X + 1] || Y && z0[(Y - 1) * nx + X] || Y < ny - 1 && z0[(Y + 1) * nx + X])) zona[Y * nx + X] = 1; }
  var fica = new Uint8Array(W * H), fila = [];
  function na(x, y) { return zona[(y / LAD | 0) * nx + (x / LAD | 0)]; }
  for (y = 0, i = 0; y < H; y++) for (x = 0; x < W; x++, i++) { if (hz[i] && na(x, y) && (vt[i] > lim && hz[i] >= 2 || hz[i] > lim * 1.5 && vt[i] >= 3)) { fica[i] = 1; fila.push(i); } }
  // devolve o traço fino ligado ao grosso, só até perto dele
  for (var passo = 0; passo < Math.round(hx * 0.2); passo++) { var nova = []; fila.forEach(function (i) { [i - 1, i + 1, i - W, i + W].forEach(function (j) { if (j >= 0 && j < W * H && hz[j] && !fica[j]) { fica[j] = 1; nova.push(j); } }); }); fila = nova; }
  // o que sobrou precisa ter corpo de letra
  var visto = new Uint8Array(W * H);
  for (i = 0; i < W * H; i++) { if (!fica[i] || visto[i]) continue; var pil = [i], comp = [], x0 = W, x1 = 0, y0 = H, y1 = 0; visto[i] = 1; while (pil.length) { var o = pil.pop(); comp.push(o); var ox = o % W, oy = o / W | 0; if (ox < x0) x0 = ox; if (ox > x1) x1 = ox; if (oy < y0) y0 = oy; if (oy > y1) y1 = oy;
      for (var dy = -1; dy < 2; dy++) for (var dx = -1; dx < 2; dx++) { var j = o + dy * W + dx; if (j >= 0 && j < W * H && fica[j] && !visto[j] && Math.abs(j % W - ox) < 2) { visto[j] = 1; pil.push(j); } } }
    // letra tem haste (tinta seguida na vertical); ponto e pingo do i são cheios; hífen é deitado. Corrente de pontinhos não tem nada disso
    var haste = 0, cheio = 0; comp.forEach(function (o) { if (vt[o] >= hx * 0.32) haste++; if (vt[o] > lim && hz[o] > lim) cheio++; });
    var hifen = x1 - x0 > hx * 0.35 && x1 - x0 < hx * 0.9 && y1 - y0 >= 2 && y1 - y0 < hx * 0.3 && comp.length > (x1 - x0) * (y1 - y0) * 0.7;
    if (!(haste >= Math.max(hx * 0.4, comp.length * 0.2) || cheio >= comp.length * 0.25 && cheio >= (lim + 1) * (lim + 1) * 0.7 || hifen)) comp.forEach(function (o) { fica[o] = 0; }); }
  for (y = 0, i = 0; y < H; y++) for (x = 0; x < W; x++, i++) if (na(x, y)) { if (fica[i]) continue;
      // beirada cinza da letra que ficou: guarda
      var perto = x > 0 && fica[i - 1] || x < W - 1 && fica[i + 1] || y > 0 && fica[i - W] || y < H - 1 && fica[i + W]; g[i] = perto ? Math.max(g[i], 150) : 255; }
  return zona.reduce(function (s, v) { return s + v; }, 0);
}
// Folha escaneada de lado ou de cabeça para baixo: quantos graus girar (sentido horário) para o texto ficar em pé.
// Deitada: a letra vizinha mais próxima está em cima ou embaixo, não ao lado. De ponta-cabeça: em português, inglês ou espanhol as letras que
// sobem (b d f h l t, maiúsculas) são o triplo das que descem (g j p q y); se a conta sai ao contrário, a folha está invertida.
function sentido(cs, W, H) {
  var ls = cs.filter(function (c) { var a = Math.min(c.w, c.h), b = Math.max(c.w, c.h); return b >= 12 && b < 90 && a >= 4 && c.n > b * 2 && c.x0 > 4 && c.y0 > 4 && c.x1 < W - 6 && c.y1 < H - 6; }); if (ls.length < 150) return { giro: 0, certo: false };
  function grade(v) { var m = new Map(); v.forEach(function (c) { var k = (((c.y0 + c.y1) / 2 / 100) | 0) * 1000 + (((c.x0 + c.x1) / 2 / 100) | 0), t = m.get(k); if (t) t.push(c); else m.set(k, [c]); });
    return function (c, f) { var y = ((c.y0 + c.y1) / 2 / 100) | 0, x = ((c.x0 + c.x1) / 2 / 100) | 0; for (var j = y - 1; j <= y + 1; j++) for (var i = x - 1; i <= x + 1; i++) { var t = m.get(j * 1000 + i); if (t) for (var q = 0; q < t.length; q++) if (t[q] !== c) f(t[q]); } }; }
  var perto = grade(ls), ao = 0, em = 0, passo = Math.max(1, Math.floor(ls.length / 1500));
  for (var i = 0; i < ls.length; i += passo) { var c = ls[i], dx = 99, dy = 99; perto(c, function (o) {
    var sy = Math.min(c.y1, o.y1) - Math.max(c.y0, o.y0), sx = Math.min(c.x1, o.x1) - Math.max(c.x0, o.x0);
    if (sy > Math.min(c.h, o.h) * 0.5) dx = Math.min(dx, Math.max(0, Math.max(c.x0, o.x0) - Math.min(c.x1, o.x1)));
    if (sx > Math.min(c.w, o.w) * 0.5) dy = Math.min(dy, Math.max(0, Math.max(c.y0, o.y0) - Math.min(c.y1, o.y1))); });
    if (dx < dy - 1) ao++; else if (dy < dx - 1) em++; }
  var lado = em > ao * 1.8; if (!lado && ao < em * 1.8) return { giro: 0, certo: false };
  var v = !lado ? ls : ls.map(function (c) { return { x0: H - c.y1, x1: H - c.y0, y0: c.x0, y1: c.x1, w: c.h, h: c.w, n: c.n }; }), hx = alturaLetra(v), viz = grade(v), sobe = 0, desce = 0;
  v.forEach(function (c) { if (c.h < hx * 1.22 || c.h > hx * 1.9 || c.w > hx * 2.5) return; var s = 0, d = 0; viz(c, function (o) {
    if (o.h < hx * 0.8 || o.h > hx * 1.18 || Math.max(c.x0, o.x0) - Math.min(c.x1, o.x1) > hx * 2) return;
    var tp = Math.abs(o.y0 - c.y0) < hx * 0.17, bs = Math.abs(o.y1 - c.y1) < hx * 0.17; if (bs && !tp) s++; else if (tp && !bs) d++; });
    if (s > d) sobe++; else if (d > s) desce++; });
  // ANTES: 25 letras bastavam, e uma página de referências em pé (4 sobem, 22 descem, em 1.100 letras) foi virada de cabeça para baixo e lida como lixo.
  // AGORA: tem de ser também uma parte razoável das letras da folha
  var inv = desce > sobe * 1.4, certo = sobe + desce >= Math.max(25, (ao + em) * 0.07) && (inv || sobe > desce * 1.4);
  return { giro: ((lado ? 90 : 0) + (inv && certo ? 180 : 0)) % 360, certo: certo, sobe: sobe, desce: desce, ao: ao, em: em };
}
// Folha inteira -> páginas prontas.
function prepararFolha(cinza, W, H, op) {
  op = op || {};
  var g = limparFundo(cinza, W, H), M = manchas(g, W, H, 128);
  if (op.girar) { var sn = sentido(M.cs, W, H); if (!sn.certo && !sn.ao && op.girar.ant) sn.giro = op.girar.ant; if (sn.giro) return { sentido: sn }; }   // a folha é redesenhada em pé (quase em branco: segue a anterior)
  var hx = alturaLetra(M.cs), papel = g.papel, pont = limparPontilhado(g, W, H, hx);
  if (pont) { M = manchas(g, W, H, 128); hx = alturaLetra(M.cs); }
  var mapa = mapaDeTinta(g, W, H), cs = apagarSujeira(g, W, H, M, hx);
  var gx = op.dividir === false ? null : acharLombada(cs, W, H, hx);
  var faixas = gx == null ? [[0, W, null]] : [[0, Math.round(gx), 'esq'], [Math.round(gx), W, 'dir']];
  return { lombada: gx, pontilhado: pont, hx: hx, W: W, H: H, mapa: mapa, paginas: faixas.map(function (f) {
    var meus = cs.filter(function (c) { var m = (c.x0 + c.x1) / 2; return m >= f[0] && m < f[1]; }).map(function (c) { return Object.assign({}, c, { x0: c.x0 - f[0], x1: c.x1 - f[0] }); });
    var hp = alturaLetra(meus), ang = inclinacao(meus, hp), curva = campoDeCurva(meus.map(function (c) { return c; }), f[1] - f[0], H, ang, hp);
    // letra pequena demais para o leitor (altura do "x" < 20 px): amplia
    var esc = Math.min(2, Math.max(1, (op.alvo || 22) / hp));
    var e = endireitar(g, W, H, f[0], f[1], ang, curva && ajustaCurva(curva, ang, f[1] - f[0], H), esc);
    // da folha para a página pronta: o caminho de volta, por aproximação
    function paraPagina(X, Y) { var x = (X - f[0]) * esc, y = Y * esc, k, p; for (k = 0; k < 4; k++) { p = e.paraFolha(x, y); x += (X - p[0]) * esc; y += (Y - p[1]) * esc; } return [x, y]; }
    var soltas = (M.soltas || []).filter(function (c) { var m = (c.x0 + c.x1) / 2; return m >= f[0] && m < f[1]; }).map(function (c) { var a = paraPagina(c.x0, c.y0), z = paraPagina(c.x1, c.y1); return { x0: Math.round(a[0]), y0: Math.round(a[1]), x1: Math.round(z[0]), y1: Math.round(z[1]), px: c.px, w: c.w, h: c.h }; });
    return { soltas: soltas, lado: f[2], g: e.g, w: e.w, h: e.h, x0: f[0], x1: f[1], ang: ang, curva: curva ? curva.max : 0, hx: hp, esc: esc, papel: papel, paraFolha: e.paraFolha, letras: meus.filter(function (c) { return c.letra; }).length };
  }) };
}
// o campo foi medido com y = base − x·tan(ang), contado da borda da meia folha; a rotação gira em torno do meio
function ajustaCurva(c, ang, pw, H) {
  var t = Math.tan(ang * Math.PI / 180), desl = pw / 2 * t, n = { f: new Float32Array(c.f.length), nx: c.nx, ny: c.ny, max: c.max };
  for (var y = 0; y < c.ny; y++) for (var x = 0; x < c.nx; x++) {
    var fy = Math.min(c.ny - 1, Math.max(0, y - desl / H * (c.ny - 1))), a = Math.min(c.ny - 2, fy | 0), v = fy - a;
    n.f[y * c.nx + x] = c.f[a * c.nx + x] * (1 - v) + c.f[(a + 1) * c.nx + x] * v;
  }
  return n;
}
function paraPGM(g, w, h) {
  var c = 'P5\n' + w + ' ' + h + '\n255\n', o = new Uint8Array(c.length + g.length);
  for (var i = 0; i < c.length; i++) o[i] = c.charCodeAt(i);
  o.set(g, c.length); return o;
}
var api = { prepararFolha: prepararFolha, paraPGM: paraPGM, limparFundo: limparFundo, manchas: manchas, alturaLetra: alturaLetra, sentido: sentido };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EpublyPreparo = api;
})(typeof self !== 'undefined' ? self : this);
