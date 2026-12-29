/* Epubly · OCR no aparelho · o segundo leitor, num Web Worker próprio: recebe recortes de 48 pontos de altura e devolve as letras.
   Modelo: PaddleOCR (PP-OCRv6 pequeno), reduzido às letras latinas; roda com o ONNX Runtime em WebAssembly. */
importScripts('segunda.js');
var S = self.EpublySegunda, sessao = null, tab = null;
async function pegar(url) {
  var r = await fetch(url); if (!r.ok) throw new Error('segundo leitor ' + r.status); var b = await r.arrayBuffer(), u = new Uint8Array(b);
  if (u[0] !== 31 || u[1] !== 139) return b;   // o servidor já descompactou
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
var OPS = {
  abrir: async function (m) {
    importScripts(m.base + 'ort.wasm.min.js'); ort.env.logLevel = 'error'; ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: m.base + 'ort-wasm-simd-threaded.mjs' };
    var a = await Promise.all([pegar(m.base + 'ort-wasm-simd-threaded.wasm.gz'), pegar(m.base + 'latino.onnx.gz'), fetch(m.base + 'letras.txt').then(function (r) { if (!r.ok) throw new Error('segundo leitor ' + r.status); return r.text(); })]);
    ort.env.wasm.wasmBinary = a[0]; tab = a[2].split('\n'); sessao = await ort.InferenceSession.create(a[1], { executionProviders: ['wasm'] }); return true;
  },
  ler: async function (m) {
    var out = [];
    for (var k = 0; k < m.recortes.length; k++) {
      var r = m.recortes[k], n = r.w * S.ALT, x = new Float32Array(3 * n); for (var i = 0; i < n; i++) x[i] = x[i + n] = x[i + 2 * n] = r.px[i] / 127.5 - 1;
      var ent = {}; ent[sessao.inputNames[0]] = new ort.Tensor('float32', x, [1, 3, S.ALT, r.w]);
      var y = (await sessao.run(ent))[sessao.outputNames[0]]; out.push(S.decifrar(y.data, y.dims[1], y.dims[2], tab)); if (y.dispose) y.dispose();
    }
    return out;
  }
};
var vez = Promise.resolve();   // um pedido por vez
self.onmessage = function (e) { var m = e.data; vez = vez.then(function () { return OPS[m.op](m); }).then(function (r) { self.postMessage({ k: m.k, r: r }); }, function (x) { self.postMessage({ k: m.k, erro: String(x && x.message || x) }); }); };
