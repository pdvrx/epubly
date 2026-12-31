/* Epubly · OCR no aparelho · o segundo leitor, num Web Worker próprio: recebe recortes de 48 pontos de altura e devolve as letras.
   Modelo: PaddleOCR (PP-OCRv6 pequeno), reduzido às letras latinas. ANTES: rodava no ONNX Runtime (3,8 MB, feito para qualquer
   modelo). AGORA: em contas escritas só para ele (vendor/ocr/fonte/leitor2.cpp), 40 KB: mesmas letras, menos tempo e memória. */
importScripts('segunda.js');
var S = self.EpublySegunda, w = null, tab = null, passos = 0;
async function pegar(url) {
  var r = await fetch(url); if (!r.ok) throw new Error('segundo leitor ' + r.status); var b = await r.arrayBuffer(), u = new Uint8Array(b);
  if (u[0] !== 31 || u[1] !== 139) return u;   // o servidor já descompactou
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
// o navegador multiplica e soma numa instrução só? (Chrome e Edge sim; Safari ainda não)
function junto() { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 15, 1, 13, 0, 65, 1, 253, 15, 65, 2, 253, 15, 253, 128, 2, 11])); } catch (e) { return false; } }
var OPS = {
  abrir: async function (m) {
    var a = await Promise.all([pegar(m.base + (junto() ? 'leitor2-r.wasm' : 'leitor2.wasm')), pegar(m.base + 'latino.bin.gz'), fetch(m.base + 'letras.txt').then(function (r) { if (!r.ok) throw new Error('segundo leitor ' + r.status); return r.text(); })]);
    var nada = function () { return 0; };
    w = (await WebAssembly.instantiate(a[0], { env: { emscripten_notify_memory_growth: nada }, wasi_snapshot_preview1: { fd_write: nada, fd_close: nada, fd_seek: nada, proc_exit: nada } })).instance.exports; w._initialize();
    tab = a[2].split('\n'); var p = w.pede(a[1].length); new Uint8Array(w.memory.buffer, p, a[1].length).set(a[1]); var n = w.abre(p, a[1].length); w.solta(p); passos = w.pede(4);
    if (n !== tab.length) throw new Error('segundo leitor: arquivo de letras não combina'); return true;
  },
  ler: function (m) {
    return m.recortes.map(function (r) {
      var q = w.pede(r.px.length); new Uint8Array(w.memory.buffer, q, r.px.length).set(r.px); var y = w.le(q, r.w, passos), t = new Int32Array(w.memory.buffer, passos, 1)[0], d = new Float32Array(w.memory.buffer, y, t * tab.length);
      w.solta(q); return S.decifrar(d, t, tab.length, tab);
    });
  }
};
var vez = Promise.resolve();   // um pedido por vez
self.onmessage = function (e) { var m = e.data; vez = vez.then(function () { return OPS[m.op](m); }).then(function (r) { self.postMessage({ k: m.k, r: r }); }, function (x) { self.postMessage({ k: m.k, erro: String(x && x.message || x) }); }); };
