// Epubly · OCR no aparelho · contas do segundo leitor (PP-OCRv6 pequeno, letras latinas), escritas só para este modelo.
// Faz as mesmas contas do ONNX Runtime, em ordem melhor para o processador. Imagens em linhas de canais (altura, largura, canal).
// Compila duas vezes: -msimd128 (todos) e -mrelaxed-simd (multiplica e soma numa instrução só: Chrome e Edge).
#include <wasm_simd128.h>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <vector>
#define EXPORTA(n) __attribute__((export_name(n)))
typedef v128_t V;
static inline V le(const float *p) { return wasm_v128_load(p); }
static inline void poe(float *p, V v) { wasm_v128_store(p, v); }
static inline V n1(float x) { return wasm_f32x4_splat(x); }
#ifdef __wasm_relaxed_simd__
static inline V ms(V a, V b, V c) { return wasm_f32x4_relaxed_madd(a, b, c); }   // a*b + c
#else
static inline V ms(V a, V b, V c) { return wasm_f32x4_add(wasm_f32x4_mul(a, b), c); }
#endif
static inline V soma(V a, V b) { return wasm_f32x4_add(a, b); }
static inline V vezes(V a, V b) { return wasm_f32x4_mul(a, b); }
static const int NR = 8, KC = 384, LMAX = 4;
// a conta principal anda de 4 em 4 pontos. No celular (32 registradores) faz 16 saídas por vez, com cada valor já repetido 4 vezes na memória, para a
// unidade de contas só multiplicar; no computador (16 registradores), 8 saídas por vez. O NaN de uma conta inválida nasce negativo só no x86.
static const int L = 4; static bool largo = true;
#ifdef TESTE
static int PB = 24;
#else
static const int PB = 24;
#endif
static void escolhe() { volatile float f = INFINITY; largo = !std::signbit(f - f); }
#ifdef TESTE
extern "C" __attribute__((export_name("largura"))) void largura(int v, int b) { largo = v; PB = b; }
#endif

// memória que só cresce: cada pedaço é reaproveitado de um recorte para o outro
struct Area { float *p = nullptr; size_t n = 0; float *pede(size_t q) { q += 16; if (q > n) { free(p); p = (float *)aligned_alloc(16, ((q + q / 4) * 4 + 15) & ~(size_t)15); n = q + q / 4; } return p; } };

struct Densa { int ce, cs; std::vector<float> w, b; };          // convolução (ou matriz) já arrumada em faixas de 8 saídas
struct Fundo { int c, k; std::vector<float> w, b; };            // convolução canal a canal: k pesos por canal
struct Norma { std::vector<float> e, b; };
static std::vector<Densa> D; static std::vector<Fundo> F; static std::vector<Norma> N;

// ---- a conta principal: y[pontos][cs] = x[pontos][ce] * w + b
template <int M> static void nucleo(const float *P, const float *w, int k, const float *ini, int pini, float *y, int py) {
  V a[M][2];
#pragma clang loop unroll(full)
  for (int r = 0; r < M; r++) { a[r][0] = le(ini + r * pini); a[r][1] = le(ini + r * pini + 4); }
  for (; k > 0; k--, P += M, w += NR) {
    const V w0 = le(w), w1 = le(w + 4);
#pragma clang loop unroll(full)
    for (int r = 0; r < M; r++) { const V x = wasm_v128_load32_splat(P + r); a[r][0] = ms(x, w0, a[r][0]); a[r][1] = ms(x, w1, a[r][1]); }
  }
#pragma clang loop unroll(full)
  for (int r = 0; r < M; r++) { poe(y + r * py, a[r][0]); poe(y + r * py + 4, a[r][1]); }
}
typedef void (*Nuc)(const float *, const float *, int, const float *, int, float *, int);
// o mesmo, em G grupos de 8 saídas (cada grupo está pk floats adiante nos pesos) e com P já repetido
template <int M, int G> static void nucleoL(const float *P, const float *w, int pk, int k, const float *ini, int pini, float *y, int py) {
  V a[M][2 * G]; const float *z = w + (G - 1) * (size_t)pk;
#pragma clang loop unroll(full)
  for (int r = 0; r < M; r++)
#pragma clang loop unroll(full)
    for (int c = 0; c < 2 * G; c++) a[r][c] = le(ini + r * pini + c * 4);
  for (; k > 0; k--, P += M * 4, w += NR, z += NR) {
    const V w0 = le(w), w1 = le(w + 4), w2 = G > 1 ? le(z) : w0, w3 = G > 1 ? le(z + 4) : w1;
#pragma clang loop unroll(full)
    for (int r = 0; r < M; r++) { const V x = le(P + r * 4); a[r][0] = ms(x, w0, a[r][0]); a[r][1] = ms(x, w1, a[r][1]); if (G > 1) { a[r][2 * G - 2] = ms(x, w2, a[r][2 * G - 2]); a[r][2 * G - 1] = ms(x, w3, a[r][2 * G - 1]); } }
  }
#pragma clang loop unroll(full)
  for (int r = 0; r < M; r++)
#pragma clang loop unroll(full)
    for (int c = 0; c < 2 * G; c++) poe(y + r * py + c * 4, a[r][c]);
}
typedef void (*NucL)(const float *, const float *, int, int, const float *, int, float *, int);
static NucL nucL[2][LMAX + 1];
template <int M> struct Tab { static void enche(Nuc *t) { t[M] = nucleo<M>; nucL[0][M] = nucleoL<M, 1>; nucL[1][M] = nucleoL<M, 2>; Tab<M - 1>::enche(t); } };
template <> struct Tab<0> { static void enche(Nuc *) {} };
static Nuc nuc[LMAX + 1];

static Area aPac, aRep;
// Pega(p, k0, k1, destino, passo): copia os canais k0..k1 do ponto p, um a cada 'passo' floats
template <class Pega> static void densa(const Densa &d, int n, Pega pega, float *y) {
  const int cs = (d.cs + NR - 1) / NR * NR, ce = d.ce; static float sobra[LMAX * 8];
  // um bloco de PB pontos por vez: o bloco cabe na memória rápida do processador enquanto passa por todas as saídas
  for (int b0 = 0; b0 < n; b0 += PB) for (int k0 = 0; k0 < ce; k0 += KC) {
    const int b1 = b0 + PB < n ? b0 + PB : n, k1 = k0 + KC < ce ? k0 + KC : ce, kc = k1 - k0; float *P = aPac.pede((size_t)PB * kc), *R = nullptr;
    for (int i = b0; i < b1; i += L) { const int m = b1 - i < L ? b1 - i : L; for (int r = 0; r < m; r++) pega(i + r, k0, k1, P + (size_t)(i - b0) * kc + r, m); }
    if (largo) { const size_t t = (size_t)(b1 - b0) * kc; R = aRep.pede((size_t)PB * kc * 4); for (size_t i = 0; i < t; i++) poe(R + i * 4, wasm_v128_load32_splat(P + i)); }
    for (int j = 0, g; j < cs; j += NR * g) {
      const float *w = &d.w[(size_t)j * ce + (size_t)k0 * NR]; const bool cabe = j + NR <= d.cs; g = largo && j + 2 * NR <= d.cs ? 2 : 1;
      for (int i = b0; i < b1; i += L) {
        const int m = b1 - i < L ? b1 - i : L; const size_t o = (size_t)(i - b0) * kc; float *s = y + (size_t)i * d.cs + j;
        if (largo && cabe) nucL[g - 1][m](R + o * 4, w, ce * NR, kc, k0 ? s : &d.b[j], k0 ? d.cs : 0, s, d.cs);
        else if (cabe) nuc[m](P + o, w, kc, k0 ? s : &d.b[j], k0 ? d.cs : 0, s, d.cs);
        else {
          if (k0) for (int r = 0; r < m; r++) for (int c = 0; c < d.cs - j; c++) sobra[r * NR + c] = s[(size_t)r * d.cs + c];
          nuc[m](P + o, w, kc, k0 ? sobra : &d.b[j], k0 ? NR : 0, sobra, NR);
          for (int r = 0; r < m; r++) for (int c = 0; c < d.cs - j; c++) s[(size_t)r * d.cs + c] = sobra[r * NR + c];
        }
      }
    }
  }
}
static void ponto(const Densa &d, const float *x, int n, float *y) {   // convolução 1x1 / matriz
  const int ce = d.ce; densa(d, n, [=](int p, int k0, int k1, float *o, int m) { const float *q = x + (size_t)p * ce; for (int k = k0; k < k1; k++, o += m) *o = q[k]; }, y);
}
// convolução comum de janela kh x kw; fora da imagem vale zero
static void janela(const Densa &d, const float *x, int h, int l, int c, int kh, int kw, int passo, int pt, int hs, int ls, float *y) {
  static std::vector<float> zero; if ((int)zero.size() < c) zero.assign(c, 0);
  const float *z = zero.data();
  densa(d, hs * ls, [=](int p, int k0, int k1, float *o, int m) {
    const int y0 = p / ls * passo - pt, x0 = p % ls * passo - pt;
    for (int k = k0; k < k1;) { const int t = k / c, i = t / kw + y0, j = t % kw + x0; const float *q = i < 0 || j < 0 || i >= h || j >= l ? z : x + ((size_t)i * l + j) * c; const int f = (t + 1) * c < k1 ? (t + 1) * c : k1; for (int u = k - t * c; k < f; k++, u++, o += m) *o = q[u]; }
  }, y);
}
// canal a canal, janela kh x kw
static void fundo(const Fundo &f, const float *x, int h, int l, int kh, int kw, int passo, int ph, int pw, int hs, float *y) {
  static std::vector<float> zero; const int c = f.c, K = kh * kw; if ((int)zero.size() < c) zero.assign(c, 0);
  const float *w = f.w.data(), *b = f.b.data();
  for (int i = 0; i < hs; i++) for (int j = 0; j < l; j++) {
    const float *q[9]; for (int t = 0; t < K; t++) { const int a = i * passo - ph + t / kw, e = j - pw + t % kw; q[t] = a < 0 || e < 0 || a >= h || e >= l ? zero.data() : x + ((size_t)a * l + e) * c; }
    float *s = y + ((size_t)i * l + j) * c;
    if (K == 9) for (int k = 0; k < c; k += 8) { V a = le(b + k), e = le(b + k + 4);
#pragma clang loop unroll(full)
      for (int t = 0; t < 9; t++) { const float *v = w + t * c + k; a = ms(le(q[t] + k), le(v), a); e = ms(le(q[t] + k + 4), le(v + 4), e); }
      poe(s + k, a); poe(s + k + 4, e); }
    else for (int k = 0; k < c; k += 4) { V a = le(b + k); for (int t = 0; t < K; t++) a = ms(le(q[t] + k), le(w + t * c + k), a); poe(s + k, a); }
  }
}

// ---- funções
static inline V expo(V x) {   // e^x, precisão de float
  x = wasm_f32x4_max(wasm_f32x4_min(x, n1(88.3762626647949f)), n1(-87.3365478515625f));
  V n = wasm_f32x4_nearest(vezes(x, n1(1.44269504088896341f))); x = ms(n, n1(-0.693359375f), x); x = ms(n, n1(2.12194440e-4f), x);
  V z = vezes(x, x), y = n1(1.9875691500e-4f);
  y = ms(y, x, n1(1.3981999507e-3f)); y = ms(y, x, n1(8.3334519073e-3f)); y = ms(y, x, n1(4.1665795894e-2f)); y = ms(y, x, n1(1.6666665459e-1f)); y = ms(y, x, n1(5.0000001201e-1f));
  y = ms(y, z, soma(x, n1(1)));
  return vezes(y, wasm_i32x4_shl(wasm_i32x4_add(wasm_i32x4_trunc_sat_f32x4(n), wasm_i32x4_splat(127)), 23));
}
static inline V erro(V x) {   // função erro (a mesma aproximação do ONNX Runtime)
  const V a = wasm_f32x4_min(wasm_f32x4_abs(x), n1(3.925f)), gr = wasm_f32x4_gt(a, n1(0.921875f)), q = vezes(x, x);
  V r = n1(-5.99104969e-4f); r = ms(r, q, n1(4.99339588e-3f)); r = ms(r, q, n1(-2.67667342e-2f)); r = ms(r, q, n1(1.12818025e-1f)); r = ms(r, q, n1(-3.76124859e-1f)); r = ms(r, q, n1(1.28379151e-1f)); r = ms(r, x, x);
  if (!wasm_v128_any_true(gr)) return r;
  V s = n1(1.72948930e-5f); s = ms(s, a, n1(-3.83208680e-4f)); s = ms(s, a, n1(3.88393435e-3f)); s = ms(s, a, n1(-2.42545605e-2f)); s = ms(s, a, n1(1.06777847e-1f)); s = ms(s, a, n1(6.34846687e-1f)); s = ms(s, a, n1(1.28717512e-1f)); s = ms(s, a, a);
  s = wasm_f32x4_sub(n1(1), expo(wasm_f32x4_neg(s))); s = wasm_v128_or(s, wasm_v128_and(x, wasm_i32x4_splat((int)0x80000000)));
  return wasm_v128_bitselect(s, r, gr);
}
static void gelu(float *x, size_t n) { const V u = n1(0.70710678118654752f), m = n1(0.5f), um = n1(1); for (size_t i = 0; i < n; i += 4) { const V a = le(x + i); poe(x + i, vezes(vezes(a, m), soma(erro(vezes(a, u)), um))); } }
static void swish(float *x, size_t n) { const V um = n1(1); for (size_t i = 0; i < n; i += 4) { const V a = le(x + i); poe(x + i, wasm_f32x4_div(a, soma(um, expo(wasm_f32x4_neg(a))))); } }
static void relu(float *x, size_t n) { const V z = n1(0); for (size_t i = 0; i < n; i += 4) poe(x + i, wasm_f32x4_max(le(x + i), z)); }
static void junta(float *y, const float *x, size_t n) { for (size_t i = 0; i < n; i += 4) poe(y + i, soma(le(y + i), le(x + i))); }
static void maciez(float *x, int n) {   // softmax
  float m = x[0]; for (int i = 1; i < n; i++) if (x[i] > m) m = x[i];
  double s = 0; int i = 0; const V vm = n1(m); V t = n1(0); for (; i + 4 <= n; i += 4) { const V e = expo(wasm_f32x4_sub(le(x + i), vm)); poe(x + i, e); t = soma(t, e); }
  s = wasm_f32x4_extract_lane(t, 0) + wasm_f32x4_extract_lane(t, 1) + wasm_f32x4_extract_lane(t, 2) + wasm_f32x4_extract_lane(t, 3);
  if (i < n) { float q[4] = {0, 0, 0, 0}; for (int k = i; k < n; k++) q[k - i] = x[k] - m; poe(q, expo(le(q))); for (int k = i; k < n; k++) { x[k] = q[k - i]; s += x[k]; } }
  const float inv = (float)(1 / s); for (i = 0; i < n; i++) x[i] *= inv;
}
static void norma(const Norma &m, const float *x, int n, int c, float eps, float *y) {
  for (int p = 0; p < n; p++, x += c, y += c) {
    V s = n1(0), q = n1(0); for (int i = 0; i < c; i += 4) s = soma(s, le(x + i));
    const float md = (wasm_f32x4_extract_lane(s, 0) + wasm_f32x4_extract_lane(s, 1) + wasm_f32x4_extract_lane(s, 2) + wasm_f32x4_extract_lane(s, 3)) / c; const V vm = n1(md);
    for (int i = 0; i < c; i += 4) { const V d = wasm_f32x4_sub(le(x + i), vm); q = ms(d, d, q); }
    const V k = n1(1 / std::sqrt((wasm_f32x4_extract_lane(q, 0) + wasm_f32x4_extract_lane(q, 1) + wasm_f32x4_extract_lane(q, 2) + wasm_f32x4_extract_lane(q, 3)) / c + eps));
    for (int i = 0; i < c; i += 4) poe(y + i, ms(vezes(wasm_f32x4_sub(le(x + i), vm), k), le(&m.e[i]), le(&m.b[i])));
  }
}

// ---- leitura dos pesos
static const uint8_t *cur;
static float meia(uint16_t h) { uint32_t s = (uint32_t)(h & 0x8000) << 16, e = h >> 10 & 31, m = h & 1023; if (!e) { float f = m * 5.9604644775390625e-8f; return s ? -f : f; } uint32_t u = s | (e == 31 ? 255u << 23 : (e + 112) << 23) | m << 13; float f; memcpy(&f, &u, 4); return f; }
static std::vector<float> bloco() {
  uint32_t t, n; memcpy(&t, cur, 4); memcpy(&n, cur + 4, 4); cur += 8; std::vector<float> v(n);
  if (t) { for (uint32_t i = 0; i < n; i++) { uint16_t h; memcpy(&h, cur + 2 * i, 2); v[i] = meia(h); } cur += (2 * n + 3) & ~3u; } else { memcpy(v.data(), cur, 4 * n); cur += 4 * n; }
  return v;
}
static std::vector<float> completa(std::vector<float> b) { b.resize((b.size() + NR - 1) / NR * NR, 0); return b; }
// w: [saída][entrada] (ou [entrada][saída] quando matriz). 'janelas': a convolução vem [saída][canal][janela] e aqui a entrada é [janela][canal]
static void novaDensa(bool matriz, int janelas, bool cinza) {
  std::vector<float> w = bloco(), b = bloco(); Densa d; d.cs = (int)b.size(); d.ce = (int)(w.size() / d.cs); const int c = d.ce / janelas; int ce = cinza ? janelas : d.ce;
  const int cs = (d.cs + NR - 1) / NR * NR; d.w.assign((size_t)cs * ce, 0);
  for (int s = 0; s < d.cs; s++) for (int e = 0; e < d.ce; e++) { const float v = matriz ? w[(size_t)e * d.cs + s] : w[(size_t)s * d.ce + e]; const int t = e % janelas, k = cinza ? t : t * c + e / janelas; d.w[(size_t)(s / NR * NR) * ce + (size_t)k * NR + s % NR] += v; }
  d.ce = ce; d.b = completa(b); D.push_back(d);
}
static void novoFundo(int k) { std::vector<float> w = bloco(), b = bloco(); Fundo f; f.c = (int)b.size(); f.k = k; f.w.resize(w.size()); for (int c = 0; c < f.c; c++) for (int t = 0; t < k; t++) f.w[(size_t)t * f.c + c] = w[(size_t)c * k + t]; f.b = b; F.push_back(f); }
static void novaNorma() { Norma n; n.e = bloco(); n.b = bloco(); N.push_back(n); }

extern "C" {
EXPORTA("pede") void *pede(size_t n) { return malloc(n); }
EXPORTA("solta") void solta(void *p) { free(p); }
EXPORTA("abre") int abre(const uint8_t *p, size_t n) {
  D.clear(); F.clear(); N.clear(); cur = p; Tab<LMAX>::enche(nuc); escolhe();
  auto d = [](int j = 1) { novaDensa(false, j, false); }; auto m = [] { novaDensa(true, 1, false); }; auto f = [](int k = 9) { novoFundo(k); };
  novaDensa(false, 9, true); d(4); d(4); d(9); d();                  // entrada
  f(); d(); d(); d(); d(); f(); d(); d(); f(); d(); d();             // altura 12
  f(); d(); d();                                                     // desce para 6
  for (int i = 0; i < 3; i++) { f(); d(); d(); d(); d(); f(); d(); d(); }
  f(); d(); d();                                                     // desce para 3
  f(); d(); d(); d(); d(); f(); d(); d();
  d(); d(); f(7);
  for (int i = 0; i < 2; i++) { novaNorma(); m(); m(); novaNorma(); m(); m(); }
  novaNorma(); m();
  return cur == p + n ? D.back().cs : 0;
}
static Area aX, aA, aB, aC, aD, aS;
static int id, ifu;
static void media(float *x, int n) {   // "atenção" por canal: média da imagem, duas matrizes, multiplica
  const Densa &a = D[id++], &b = D[id++]; const int c = a.ce; static std::vector<float> t, u; t.assign(c, 0); u.resize(a.cs + b.cs + 8);
  for (int p = 0; p < n; p++) for (int k = 0; k < c; k += 4) poe(&t[k], soma(le(&t[k]), le(x + (size_t)p * c + k)));
  for (int k = 0; k < c; k++) t[k] /= n;
  ponto(a, t.data(), 1, u.data()); relu(u.data(), a.cs); ponto(b, u.data(), 1, t.data());
  for (int k = 0; k < c; k++) { float v = t[k] * 0.16666670143604279f + 0.5f; t[k] = v < 0 ? 0 : v > 1 ? 1 : v; }
  for (int p = 0; p < n; p++) for (int k = 0; k < c; k += 4) { float *q = x + (size_t)p * c + k; poe(q, vezes(le(q), le(&t[k]))); }
}
// um bloco: canal a canal (passo na vertical), atenção, 1x1 que abre, gelu, 1x1 que fecha, soma. x entra e sai em aX
static int bloco1(int h, int l, int passo, bool at, bool somar) {
  const Fundo &f = F[ifu++]; const int hs = passo == 2 ? (h + 1) / 2 : h, n = hs * l; float *t = aA.pede((size_t)n * f.c); fundo(f, aX.p, h, l, 3, 3, passo, 1, 1, hs, t);
  if (at) media(t, n);
  const Densa &a = D[id++], &b = D[id++]; float *g = aB.pede((size_t)n * a.cs); ponto(a, t, n, g); gelu(g, (size_t)n * a.cs);
  float *x = aX.pede((size_t)n * b.cs); ponto(b, g, n, x); if (somar) junta(x, t, (size_t)n * b.cs); return hs;
}
static void atencao(float *x, int T) {
  static Area q1, q2; const int c = 120, H = 8, e = c / H; const Densa &a = D[id++], &b = D[id++]; float *q = q1.pede((size_t)T * 3 * c), *s = q2.pede((size_t)T * c + T), *y = aD.pede((size_t)T * c); ponto(a, x, T, q);
  // q: [T][consulta, chave, valor][8][15]
  float *p = s + (size_t)T * c; const float k = 0.25819888710975647f;
  for (int h = 0; h < H; h++) for (int i = 0; i < T; i++) {
    const float *qi = q + (size_t)i * 3 * c + h * e;
    const V a0 = le(qi), a1 = le(qi + 4), a2 = le(qi + 8), a3 = wasm_v128_load64_zero(qi + 12), a4 = wasm_f32x4_replace_lane(a3, 2, qi[14]);
    for (int j = 0; j < T; j++) { const float *kj = q + (size_t)j * 3 * c + c + h * e; V r = vezes(a0, le(kj)); r = ms(a1, le(kj + 4), r); r = ms(a2, le(kj + 8), r); r = ms(a4, le(kj + 12), r);   // a última posição de a4 é zero
      r = soma(r, wasm_i32x4_shuffle(r, r, 2, 3, 0, 1)); p[j] = (wasm_f32x4_extract_lane(r, 0) + wasm_f32x4_extract_lane(r, 1)) * k; }
    maciez(p, T); V o0 = n1(0), o1 = o0, o2 = o0, o3 = o0;
    for (int j = 0; j < T; j++) { const float *vj = q + (size_t)j * 3 * c + 2 * c + h * e; const V w = n1(p[j]); o0 = ms(w, le(vj), o0); o1 = ms(w, le(vj + 4), o1); o2 = ms(w, le(vj + 8), o2); o3 = ms(w, le(vj + 11), o3); }   // o último pedaço repete uma posição para caber em 4
    float *o = s + (size_t)i * c + h * e; 
    poe(o, o0); poe(o + 4, o1); poe(o + 8, o2); poe(o + 11, o3);
  }
  ponto(b, s, T, y);
}
// px: 48 x l pontos de 0 a 255. Devolve as probabilidades [T][classes]; T em *passos
EXPORTA("le") float *roda(const uint8_t *px, int l, int *passos) {
  id = ifu = 0; const int A = 48; float *x = aA.pede((size_t)A * l); for (int i = 0; i < A * l; i++) x[i] = px[i] / 127.5f - 1;
  int h = 24, w = (l + 1) / 2, n = h * w; float *c0 = aB.pede((size_t)n * 48); janela(D[0], x, A, l, 1, 3, 3, 2, 1, h, w, c0); relu(c0, (size_t)n * 48);
  float *c1 = aA.pede((size_t)n * 24); janela(D[1], c0, h, w, 48, 2, 2, 1, 0, h, w, c1); relu(c1, (size_t)n * 24);
  float *c2 = aC.pede((size_t)n * 48); janela(D[2], c1, h, w, 24, 2, 2, 1, 0, h, w, c2); relu(c2, (size_t)n * 48);
  float *j = aX.pede((size_t)n * 96);   // [maior de cada 2x2 de c0, c2]
  for (int i = 0; i < h; i++) for (int k = 0; k < w; k++) { const float *p = c0 + ((size_t)i * w + k) * 48; const int d = k + 1 < w ? 48 : 0, b = i + 1 < h ? w * 48 : 0; float *o = j + ((size_t)i * w + k) * 96; for (int c = 0; c < 48; c += 4) { poe(o + c, wasm_f32x4_max(wasm_f32x4_max(le(p + c), le(p + d + c)), wasm_f32x4_max(le(p + b + c), le(p + b + d + c)))); poe(o + 48 + c, le(c2 + ((size_t)i * w + k) * 48 + c)); } }
  int w2 = (w + 1) / 2, h2 = 12; n = h2 * w2; float *c3 = aB.pede((size_t)n * 48); janela(D[3], j, h, w, 96, 3, 3, 2, 1, h2, w2, c3); relu(c3, (size_t)n * 48);
  float *c4 = aX.pede((size_t)n * 96); ponto(D[4], c3, n, c4); relu(c4, (size_t)n * 96); id = 5; h = h2; l = w2;
  h = bloco1(h, l, 1, true, true); h = bloco1(h, l, 1, false, true); h = bloco1(h, l, 1, false, true); h = bloco1(h, l, 2, false, false);
  for (int i = 0; i < 3; i++) { h = bloco1(h, l, 1, true, true); h = bloco1(h, l, 1, false, true); }
  h = bloco1(h, l, 2, false, false); h = bloco1(h, l, 1, true, true); h = bloco1(h, l, 1, false, true);
  const int T = l / 2; *passos = T; if (T < 1) return nullptr; const int C = 384; float *v = aC.pede((size_t)T * C); x = aX.p;   // média de 3 x 2
  for (int i = 0; i < T; i++) for (int c = 0; c < C; c += 4) { V s = n1(0); for (int a = 0; a < 3; a++) s = soma(s, soma(le(x + ((size_t)a * l + 2 * i) * C + c), le(x + ((size_t)a * l + 2 * i + 1) * C + c))); poe(v + (size_t)i * C + c, wasm_f32x4_div(s, n1(6))); }
  const size_t q = (size_t)T * 120; float *s0 = aA.pede(q), *s1 = aB.pede(q), *s2 = aX.pede(q); ponto(D[id++], v, T, s0); swish(s0, q); ponto(D[id++], v, T, s1); swish(s1, q); fundo(F[ifu++], s1, 1, T, 1, 7, 1, 0, 3, 1, s2); swish(s2, q); junta(s2, s1, q);
  for (int i = 0; i < 2; i++) {
    float *t = aB.pede(q); norma(N[2 * i], s2, T, 120, 9.999999747378752e-06f, t); atencao(t, T); junta(s2, aD.p, q);
    t = aB.p; norma(N[2 * i + 1], s2, T, 120, 9.999999747378752e-06f, t); const Densa &a = D[id++], &b = D[id++]; float *u = aC.pede((size_t)T * a.cs); ponto(a, t, T, u); swish(u, (size_t)T * a.cs); float *z = aD.pede(q); ponto(b, u, T, z); junta(s2, z, q);
  }
  float *t = aB.p; norma(N[4], s2, T, 120, 9.999999974752427e-07f, t); junta(t, s0, q); const Densa &d = D[id++]; float *o = aS.pede((size_t)T * d.cs); ponto(d, t, T, o); for (int i = 0; i < T; i++) maciez(o + (size_t)i * d.cs, d.cs); return o;
}
}
