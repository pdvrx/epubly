/* Epubly · OCR no aparelho · preparo da página.
   Recebe a folha escaneada em tons de cinza e devolve a(s) página(s) prontas para leitura: fundo branco, sem borda
   preta nem sujeira, folha dupla separada, texto na horizontal. Só contas sobre vetores: roda em Web Worker e em Node. */
(function (raiz) {
'use strict';

// Tira a sombra: divide cada ponto pelo tom do papel em volta. O tom do papel é o percentil alto de blocos de 8×8,
// alargado para passar por cima das letras e suavizado. Onde não há papel (borda preta da copiadora) o fundo vira branco.
function limparFundo(g, W, H) {
  var B = 8, w = Math.ceil(W / B), h = Math.ceil(H / B), p = new Float32Array(w * h), hist = new Uint16Array(256);
  for (var by = 0; by < h; by++) for (var bx = 0; bx < w; bx++) {
    hist.fill(0); var n = 0;
    for (var y = by * B; y < Math.min(H, by * B + B); y++) for (var x = bx * B; x < Math.min(W, bx * B + B); x++) { hist[g[y * W + x]]++; n++; }
    var q = n * 0.12, v = 255; while (v > 0 && (q -= hist[v]) > 0) v--;
    p[by * w + bx] = v;
  }
  var m = filtro(filtro(p, w, h, 3, true, Math.max, 0), w, h, 3, false, Math.max, 0);
  m = media(media(m, w, h, 4, true), w, h, 4, false);
  var out = new Uint8Array(W * H);
  for (y = 0; y < H; y++) {
    var fy = Math.min(h - 1, Math.max(0, (y - B / 2 + 0.5) / B)), y0 = fy | 0, y1 = Math.min(h - 1, y0 + 1), ty = fy - y0;
    for (x = 0; x < W; x++) {
      var fx = (x - B / 2 + 0.5) / B; if (fx < 0) fx = 0; else if (fx > w - 1) fx = w - 1;
      var x0 = fx | 0, x1 = x0 + 1 < w ? x0 + 1 : x0, tx = fx - x0;
      var bg = (m[y0 * w + x0] * (1 - tx) + m[y0 * w + x1] * tx) * (1 - ty) + (m[y1 * w + x0] * (1 - tx) + m[y1 * w + x1] * tx) * ty;
      if (bg < 60) { out[y * W + x] = 255; continue; }
      var r = g[y * W + x] / bg;                       // 1 = papel
      r = (r - 0.18) / 0.70;                           // tinta a 18% do papel vira preto; 88% já é branco
      out[y * W + x] = r <= 0 ? 0 : r >= 1 ? 255 : (r * 255) | 0;
    }
  }
  return out;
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
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var i = (y * 2) * W + x * 2;
    var m = Math.min(g[i], g[i + 1], g[i + W], g[i + W + 1]);
    if (m >= lim) continue;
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
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    k = y * w + x; if (!rot[k]) continue;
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
  var fora = new Uint8Array(cs.length + 1), apagou = 0;
  cs.forEach(function (c, i) {
    var cx = ((c.x0 + c.x1) / 2 / cel) | 0, cy = ((c.y0 + c.y1) / 2 / cel) | 0, v = viz[Math.min(gh - 1, cy) * gw + Math.min(gw - 1, cx)];
    if (c.fio || c.mancha || (!c.letra && v < 2) || (c.letra && v < 2 && c.h < hx * 0.8)) { fora[i + 1] = 1; c.fora = true; apagou++; }
  });
  if (apagou) for (var y = 0; y < M.h; y++) for (var x = 0; x < M.w; x++) if (fora[M.rot[y * M.w + x]]) {
    for (var dy = -1; dy < 3; dy++) for (var dx = -1; dx < 3; dx++) {
      var X = x * 2 + dx, Y = y * 2 + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      var viz2 = M.rot[Math.min(M.h - 1, Y >> 1) * M.w + Math.min(M.w - 1, X >> 1)];
      if (!viz2 || fora[viz2]) g[Y * W + X] = 255;
    }
  }
  return cs.filter(function (c) { return !c.fora; });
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
  for (var y = 0; y < h; y++) {
    var Y = y / esc;
    for (var x = 0; x < w; x++) {
      var X = cx0 + x / esc, sx = X - (Y - H / 2) * t, sy = Y + (X - xm) * t + (campo ? desvio(X - cx0, Y) : 0);
      if (sx < cx0 - 2 || sx > cx1 + 2 || sy < 0 || sy >= H - 1 || sx < 0 || sx >= W - 1) { o[y * w + x] = 255; continue; }
      var a = sx | 0, b = sy | 0, u = sx - a, v = sy - b, i = b * W + a;
      o[y * w + x] = (g[i] * (1 - u) + g[i + 1] * u) * (1 - v) + (g[i + W] * (1 - u) + g[i + W + 1] * u) * v;
    }
  }
  return { g: o, w: w, h: h, paraFolha: paraFolha };
}

// Quanto de tinta há em cada quadrado de 16×16 pontos, de 0 (branco) a f.
var LADO = 16;
function mapaDeTinta(g, W, H) {
  var w = Math.ceil(W / LADO), h = Math.ceil(H / LADO), c = new Uint16Array(w * h);
  for (var y = 0; y < H; y++) { var l = (y / LADO | 0) * w; for (var x = 0, i = y * W; x < W; x++, i++) if (g[i] < 150) c[l + (x / LADO | 0)]++; }
  var s = []; for (y = 0; y < h; y++) { var t = ''; for (x = 0; x < w; x++) t += Math.min(15, Math.ceil(c[y * w + x] / 17)).toString(16); s.push(t); }
  return { lado: LADO, w: w, h: h, l: s };
}
// Sombra pontilhada de fotocópia em preto e branco (a beirada do livro aberto): os pontinhos grudam no começo das linhas.
// ANTES "public services" virava "blic services". AGORA: onde há pontilhado, fica só a tinta que forma traço; ponto solto sai.
function limparPontilhado(g, W, H, hx) {
  var LAD = 24, nx = Math.ceil(W / LAD), ny = Math.ceil(H / LAD), cont = new Float32Array(nx * ny), hz = new Uint8Array(W * H), vt = new Uint8Array(W * H), lim = Math.max(2, Math.round(hx * 0.15)), x, y, k, i;
  for (y = 0; y < H; y++) for (x = 0; x < W; x++) { if (g[y * W + x] >= 128) continue; k = x; while (k < W && g[y * W + k] < 128) k++; var c = Math.min(255, k - x); for (; x < k; x++) hz[y * W + x] = c; }
  for (x = 0; x < W; x++) for (y = 0; y < H; y++) { if (g[y * W + x] >= 128) continue; k = y; while (k < H && g[k * W + x] < 128) k++; var d = Math.min(255, k - y); for (; y < k; y++) vt[y * W + x] = d; }
  // na sombra os pontinhos têm vizinho logo ali, para o lado e para baixo; o traço fino da letra miúda não tem
  function vizinho(i, passo, fim) { var j = i, v = 0; while (j < fim && hz[j]) j += passo; while (j < fim && !hz[j] && v <= lim + 1) { j += passo; v++; } return j < fim && v <= lim + 1 && hz[j] > 0; }
  var solto = new Float32Array(nx * ny);
  for (y = 0; y < H; y++) for (x = 0; x < W; x++) { i = y * W + x; if (!hz[i] || hz[i] > lim || vt[i] > lim) continue; k = (y / LAD | 0) * nx + (x / LAD | 0); solto[k]++; if (vizinho(i, 1, (y + 1) * W) && vizinho(i, W, W * H)) cont[k]++; }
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
  for (y = 0; y < H; y++) for (x = 0; x < W; x++) { i = y * W + x; if (hz[i] && na(x, y) && (vt[i] > lim && hz[i] >= 2 || hz[i] > lim * 1.5 && vt[i] >= 3)) { fica[i] = 1; fila.push(i); } }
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
  for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (na(x, y)) { i = y * W + x; if (fica[i]) continue;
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
  var hx = alturaLetra(M.cs), pont = limparPontilhado(g, W, H, hx);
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
    return { lado: f[2], g: e.g, w: e.w, h: e.h, x0: f[0], x1: f[1], ang: ang, curva: curva ? curva.max : 0, hx: hp, esc: esc, paraFolha: e.paraFolha, letras: meus.filter(function (c) { return c.letra; }).length };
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
