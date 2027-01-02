/* Epubly · leitura de PDF escaneado no próprio aparelho.
   Desenha cada folha, prepara, reconhece com o Tesseract (WebAssembly) e devolve os textos com posição e estilo. Nada sai
   do navegador: os arquivos vêm todos deste site (vendor/ocr). */
(function (raiz) {
'use strict';
var BASE = (function () { var s = document.currentScript && document.currentScript.src || location.href; return s.replace(/assets\/ocr\/[^\/]*$/, ''); })();
var LINGUA = { pt: 'por', en: 'eng', es: 'spa', fr: 'fra', de: 'deu', it: 'ita', la: 'lat' };
var DICIONARIO = { por: 'pt', eng: 'en', spa: 'es', fra: 'fr' };   // vendor/ocr/idiomas/dic-*.txt: só baixa o da língua do livro
var VERSAO = 'local14';   // suba quando a leitura guardada mudar de formato ou de resultado

function suporta() {
  try { return typeof WebAssembly === 'object' && typeof Worker === 'function' && typeof MessageChannel === 'function' && WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])); } catch (e) { return false; }
}
// quantas páginas ler ao mesmo tempo: cada leitor ocupa ~150 MB de memória
function vias() {
  var n = navigator.hardwareConcurrency || 2, mem = navigator.deviceMemory || 4;
  // ANTES: celular de 8 GB abria 4 leitores e passava de 2 GB numa aba só, risco de o Android fechar a página. AGORA: no celular, 2 no máximo
  // (medido: um 3º leitor custa uns 120 MB a mais e rende de 4 a 14%; os núcleos que sobram rendem mais com os segundos leitores, de 35 MB)
  var cel = vias.cel = navigator.userAgentData ? navigator.userAgentData.mobile : /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
  // ANTES: computador abria 3 ou 4. AGORA: 2 com 4 núcleos, 3 com mais; quem faz esperar é o segundo leitor, que lê a página toda
  return Math.max(1, Math.min(n - 1, mem <= 2 ? 1 : mem <= 4 || cel || n < 6 ? 2 : 3));
}
// quantos segundos leitores. ANTES: só os núcleos que sobravam dos outros, e com 4 núcleos ficava um só: três núcleos parados esperando por ele. AGORA: ele faz dois terços
// do trabalho e leva mais gente (4 núcleos: 66 -> 33 s e 75 -> 34 s, mesma leitura em 7 divisões diferentes). Com 2 GB nada muda
function ajudantes(nv) {
  var n = navigator.hardwareConcurrency || 2, mem = navigator.deviceMemory || 4, cel = vias.cel;
  return Math.max(1, mem <= 2 ? Math.min(2, n - nv - 2) : Math.min(mem <= 4 ? 2 : cel ? 3 : 4, n - 1));
}
// segundos por página, no aparelho de referência, para a tela dizer quanto deve demorar: manda quem for mais lento, os primeiros leitores (4,2 s por página) ou os segundos (8 s, que agora leem a página toda)
function porFolha(n) { var nv = Math.min(vias(), (n || 9) * 2); return Math.max(4.2 / nv, 8 / ajudantes(nv), 13 / (navigator.hardwareConcurrency || 2)) + 0.6; }
function carregarScript(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error('não carregou ' + src)); }; document.head.appendChild(s); }); }

function abrirOficina(arq) {
  var w = new Worker(BASE + 'assets/ocr/' + (arq || 'oficina.js')), k = 0, esp = {};
  w.onmessage = function (e) { var p = esp[e.data.k]; delete esp[e.data.k]; if (!p) return; if (e.data.erro) p[1](new Error(e.data.erro)); else p[0](e.data.r); };
  w.onerror = function (e) { Object.keys(esp).forEach(function (i) { esp[i][1](new Error(e.message || 'oficina parou')); }); esp = {}; };
  return { pedir: function (op, m, t) { return new Promise(function (ok, no) { m = m || {}; m.op = op; m.k = ++k; esp[m.k] = [ok, no]; w.postMessage(m, t || []); }); }, fechar: function () { w.terminate(); } };
}
// O segundo leitor é um reforço: sem ele (aparelho antigo, arquivo que não baixou) a leitura continua só com o primeiro.
async function abrirSegundo() {
  if (typeof DecompressionStream !== 'function' || (navigator.deviceMemory || 4) < 2) return null;
  var w = abrirOficina('leitor2.js'), lim;
  try { await Promise.race([w.pedir('abrir', { base: BASE + 'vendor/ocr/segunda/' }), new Promise(function (_, no) { lim = setTimeout(function () { no(new Error('demorou demais')); }, 120000); })]); return w; }
  catch (e) { console.warn('[Epubly] segundo leitor:', e); w.fechar(); return null; } finally { clearTimeout(lim); }
}
// O Tesseract não avisa quando um arquivo não baixa: a promessa fica pendurada. Aqui a falha vira erro, e a tela pode dizer o que houve.
function abrirLeitor(lingua) {
  var w = null, parado = false, cru = null, Trab = raiz.Worker;
  // guarda o trabalhador por trás do Tesseract: se ele não abrir (sem memória, sem rede), é fechado de verdade e devolve a memória. ANTES ficava aberto à toa
  raiz.Worker = function (u, o) { return cru = o ? new Trab(u, o) : new Trab(u); };
  try { return new Promise(function (ok, no) {
    var falha = function (e) { var x = new Error('arquivos da leitura não baixaram: ' + (e && e.message || e)); x.codigo = 'baixar'; if (cru) try { cru.terminate(); } catch (y) {} no(x); };
    var limite = setTimeout(function () { parado = true; falha('demorou demais'); }, 180000);
    raiz.Tesseract.createWorker(lingua, 1, { workerPath: BASE + 'vendor/ocr/worker.min.js', corePath: BASE + 'vendor/ocr', langPath: BASE + 'vendor/ocr/idiomas', workerBlobURL: false, gzip: true, errorHandler: function (e) { if (!w) { clearTimeout(limite); falha(e); } } })
      .then(function (x) { clearTimeout(limite); w = x; if (parado) return x.terminate(); ok({ ler: ler1, fechar: function () { return w.terminate(); } }); }, function (e) { clearTimeout(limite); falha(e); });
  }); } finally { raiz.Worker = Trab; }
  async function ler1(pgm, psm, so) {
    await w.setParameters({ tessedit_pageseg_mode: psm, user_defined_dpi: '300', tessedit_char_whitelist: so || '' });
    var lim, res = await Promise.race([w.recognize(pgm, {}, { text: false, blocks: true }), new Promise(function (_, no) { lim = setTimeout(function () { var e = new Error('a página demorou demais'); e.codigo = 'travou'; no(e); }, 240000); })]).finally(function () { clearTimeout(lim); });
    return res.data.blocks;
  }
}
// Folha escaneada de lado: gira a página dentro do próprio pdf.js; dali em diante tudo (texto, figuras, conferência, capa) já sai em pé
function girar(pg, giro) {
  try { if (pg._pageInfo && typeof pg._pageInfo.rotate === 'number') { if (pg._deFabrica == null) pg._deFabrica = pg._pageInfo.rotate; pg._pageInfo.rotate = (pg._deFabrica + (giro || 0)) % 360; return true; } } catch (e) {} return false;
}
async function desenhar(doc, n, giro, ver) {
  var pg = await doc.getPage(n); if (!girar(pg, giro)) giro = 0; var v1 = pg.getViewport({ scale: 1 }), e = 300 / 72, MAX = 15e6;   // iPhone não abre canvas acima de 16,7 MP
  // página gigante ou minúscula (PDF com medida errada): mira a altura de uma folha a 300 dpi
  var alt = v1.height * e; if (alt > 4200 || alt < 1700) e = Math.min(4200, Math.max(2400, alt)) / v1.height;
  if (v1.width * v1.height * e * e > MAX) e = Math.sqrt(MAX / (v1.width * v1.height));
  var vp = pg.getViewport({ scale: e }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  var g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  // ANTES: o pdf.js suavizava ou não a imagem conforme a densidade da tela, e a mesma folha saía diferente (e pior) no celular.
  // AGORA: sempre suave e na melhor qualidade, igual em qualquer aparelho
  try { Object.defineProperty(g, 'imageSmoothingEnabled', { configurable: true, get: function () { return true; }, set: function () {} }); } catch (x) {}
  await pg.render({ canvasContext: g, viewport: vp }).promise;
  var d = g.getImageData(0, 0, c.width, c.height), r = { n: n, giro: giro || 0, W: c.width, H: c.height, wPt: v1.width, hPt: v1.height, ox: v1.viewBox[0] || 0, oy: v1.viewBox[1] || 0, rgba: d.data.buffer };
  if (ver) try { ver(n, c); } catch (x) {}   // quem chamou pode mostrar a página que está sendo lida
  c.width = c.height = 0; if (pg.cleanup) try { pg.cleanup(); } catch (x) {} return r;
}

// op: { lingua: 'pt', dividir: false | undefined, guardado: {get, put}, aoAndar(feitas, total, fase), aoVer(folha, canvas) }
async function ler(doc, folhas, op) {
  op = op || {}; var fila = [], espera = [], acabou = false, vagas = [], giroAnt = 0, relendo = 0, livres = [], pendentes = [], refazer = [], lotes = [], semLote = [], pedidos = [], parados = [];
  var acorda = function (l) { while (l.length) l.shift()(); };
  var andar = op.aoAndar || function () {}, lg = LINGUA[op.lingua] || 'por', total = folhas.length, prontas = {}, feitas = 0, erros = [];
  var pre = op.chave || '', reforco = true, temDic = false, chave = function (n) { return [VERSAO + (reforco ? '' : '-1') + (DICIONARIO[lg] && !temDic ? '-sd' : ''), lg, op.dividir === false ? 1 : 2, n].join('|'); };   // '-1': lida sem o segundo leitor; '-sd': sem o dicionário
  andar(0, total, 'abrir');
  var ofi = abrirOficina(), leitores = [], segundos = [], nv = 1, fim = false, turma = [], pronto = null, quebrou, quebra = new Promise(function (_, no) { quebrou = no; }); quebra.catch(function () {});
  try {
    // ANTES: dicionário, leitores e segundo leitor abriam um depois do outro, e só então a primeira folha era desenhada. AGORA: tudo ao mesmo tempo; a primeira
    // folha já se prepara enquanto os leitores abrem, e cada leitor entra no trabalho assim que fica pronto
    // ANTES: só o português tinha dicionário. AGORA: inglês, espanhol e francês também; nestas, se o arquivo não baixar, segue sem ele
    var dic = !DICIONARIO[lg] ? Promise.resolve(false) : ofi.pedir('dicionario', { url: BASE + 'vendor/ocr/idiomas/dic-' + DICIONARIO[lg] + '.txt', lg: DICIONARIO[lg] }).catch(function (x) { if (lg === 'por') throw x; console.warn('[Epubly] dicionário:', x); return false; });
    dic.catch(function () {}); temDic = !!DICIONARIO[lg];
    var salvas = {}, faltam = [], ver = async function () {
      faltam = []; feitas = 0; prontas = {}; salvas = op.guardado ? await op.guardado.get(folhas.map(function (n) { return pre + chave(n); })) : {};
      folhas.forEach(function (n) { var s = salvas[pre + chave(n)]; if (s) { try { var g = JSON.parse(s); if (g.giro === undefined && g.paginas.reduce(function (q, p) { return q + (p.l || []).length; }, 0) < 12) throw 0;   // lida antes de a folha deitada ser virada
        prontas[n] = g; feitas++; return; } catch (e) {} } faltam.push(n); });
    };
    await ver(); if (faltam.length) abrirTodos();
    var tem = await dic; if (tem !== temDic) { temDic = tem; await ver(); if (faltam.length && !pronto) abrirTodos(); }
    // uma folha desenhada e preparada por vez, com pouca folga na fila (memória do celular)
    async function produzir(faltam, emPe) {
      var adiante = null;   // ANTES: a folha seguinte só começava a ser desenhada depois de esta estar preparada. AGORA: uma coisa anda enquanto a outra anda
      for (var i = 0; i < faltam.length; i++) {
        while (fila.length >= Math.max(1, leitores.length)) await new Promise(function (r) { vagas.push(r); });
        var n = faltam[i], d = null, b;
        try {
          d = await (adiante || desenhar(doc, n, 0, op.aoVer)), b = d.rgba; delete d.rgba; adiante = null;
          var pf = ofi.pedir('preparar', { n: n, rgba: b, W: d.W, H: d.H, dividir: op.dividir, girar: emPe ? undefined : { ant: giroAnt } }, [b]);
          if (nv > 1 && i + 1 < faltam.length) { adiante = desenhar(doc, faltam[i + 1], 0, op.aoVer); adiante.catch(function () {}); }
          var f = await pf;
          if (f.sentido) {   // ANTES: capítulo xerocado de lado saía como "JO UWI OY OU". AGORA: a folha é virada e lida
            // sem certeza de qual é o lado de cima (só maiúsculas, tabela), vale o da folha anterior
            var gr = f.sentido.certo || !giroAnt ? f.sentido.giro : giroAnt; if (f.sentido.certo) giroAnt = gr;
            d = await desenhar(doc, n, gr, op.aoVer); b = d.rgba; delete d.rgba;
            f = await ofi.pedir('preparar', { n: n, rgba: b, W: d.W, H: d.H, dividir: op.dividir }, [b]);
          }
          var folha = Object.assign(d, { mapa: f.mapa, paginas: f.paginas.map(function (p) { return p.vazia ? { id: p.id, lado: p.lado, x0: p.x0, x1: p.x1, w: p.w, h: p.h, esc: p.esc, hx: p.hx, l: [] } : null; }), falta: 0 });
          f.paginas.forEach(function (p, k) { if (!p.vazia) { folha.falta++; fila.push({ folha: folha, k: k, id: p.id, pgm: p.pgm }); } });
          if (!folha.falta) concluir(folha);
        } catch (x) { if (!d) adiante = null; erros.push(n); console.warn('[Epubly] folha ' + n + ':', x); feitas++; andar(feitas, total, 'ler'); }
        acorda(espera);
      }
      acabou = true; acorda(espera);
    }
    function certeza(folha) { var s = 0, n = 0; folha.paginas.forEach(function (p) { p.l.forEach(function (l) { l.p.forEach(function (w) { s += w.c; n++; }); }); }); return n ? s / n : 0; }
    function concluir(folha) {
      delete folha.falta; var outra = prontas[folha.n]; if (outra) { if (certeza(outra) >= certeza(folha)) return; feitas--; }
      else if (folha.giro === 180 && certeza(folha) < 60) refazer.push(folha.n);   // virada de ponta-cabeça e mal lida: a folha devia estar em pé. Lê de novo e fica a melhor
      prontas[folha.n] = folha; feitas++; andar(feitas, total, 'ler');
      if (op.guardado && !folha.erro) op.guardado.put([{ k: chave(folha.n), text: JSON.stringify(folha) }]);
    }
    function terminou(t) { if (--t.folha.falta === 0) { t.folha.paginas = t.folha.paginas.filter(Boolean); concluir(t.folha); } }
    // ANTES: a página inteira ia para um segundo leitor só. AGORA: vai em lotes, e cada segundo leitor livre pega o próximo (num celular os núcleos têm velocidades bem diferentes)
    function relerTudo(recortes) {
      var ps = [];
      for (var i = 0, a = 0, w = 0; i < recortes.length; i++) { w += recortes[i].w; if (w >= 1200 || i === recortes.length - 1) { ps.push(new Promise(function (ok, no) { lotes.push({ r: recortes.slice(a, i + 1), ok: ok, no: no }); })); a = i + 1; w = 0; } }
      acorda(semLote); return Promise.all(ps).then(function (v) { return [].concat.apply([], v); });
    }
    async function ajudar(s) {
      for (;;) {
        var q = lotes.shift(); if (!q) { if (fim) return; await new Promise(function (r) { semLote.push(r); }); continue; }
        try { q.ok(await s.pedir('ler', { recortes: q.r })); }
        catch (x) { if (q.vez) { q.no(x); continue; } q.vez = 1; lotes.unshift(q); if (segundos.length > 1) { segundos.splice(segundos.indexOf(s), 1); s.fechar(); acorda(semLote); return; } }   // falhou: outro tenta, e segue-se com um a menos
      }
    }
    function reler(t, recortes) {
      pendentes.push(relerTudo(recortes).catch(function (x) { console.warn('[Epubly] segundo leitor, página ' + t.id + ':', x); return null; })
        .then(function (lidos) { return ofi.pedir('segunda', { id: t.id, lidos: lidos }); })
        .then(function (pg) { t.folha.paginas[t.k] = pg; }, function (x) { console.warn(x); t.folha.erro = true; if (erros.indexOf(t.folha.n) < 0) erros.push(t.folha.n); })
        .then(function () { relendo--; acorda(livres); terminou(t); }));
    }
    // ANTES: cada leitor ficava parado enquanto a oficina conferia a página dele. AGORA: os pedidos entram numa fila, quem está livre pega o próximo, e há
    // uma página a mais em andamento do que leitores (menos no aparelho de pouca memória, que tem um leitor só). Releitura passa na frente de página nova.
    function lerCom(img, psm, so) { return new Promise(function (ok, no) { var q = { img: img, psm: psm, so: so, ok: ok, no: no }; if (psm === '3') pedidos.push(q); else pedidos.unshift(q); acorda(parados); }); }
    async function trabalhar(leitor) {
      for (;;) {
        var q = pedidos.shift(); if (!q) { if (fim) return; await new Promise(function (r) { parados.push(r); }); continue; }
        try { q.ok(magro(await leitor.ler(q.img, q.psm, q.so))); }
        catch (x) {
          if (fim) return q.no(x);   // a leitura inteira já parou: não abre outro
          // ANTES: um leitor sem memória continuava na roda e estragava todas as páginas seguintes. AGORA: é trocado por um novo e a página é lida de novo
          // (a que travou, não); se o novo não abre, segue-se com um leitor a menos
          if (x.codigo === 'travou' || q.vez) q.no(x); else { console.warn('[Epubly] leitor trocado:', x); q.vez = 1; pedidos.unshift(q); acorda(parados); }
          try { leitor.fechar(); } catch (y) {}
          try { var nl = await abrirLeitor(lg); if (fim) { nl.fechar(); return; } leitores[leitores.indexOf(leitor)] = nl; leitor = nl; } catch (y) { if (fim) return; if (leitores.length < 2) { quebrou(y); return; } leitores.splice(leitores.indexOf(leitor), 1); return; }
        }
        q = null;
      }
    }
    // o primeiro leitor baixa e guarda o modelo; os outros reaproveitam. Quem abre depois de tudo pronto só fecha
    function abrirTodos() {
      nv = Math.min(vias(), faltam.length * 2);
      var entrar = function (l) { if (fim) return l.fechar(); leitores.push(l); turma.push(trabalhar(l)); acorda(vagas); }, junta = function (s) { if (!s) return; if (fim) return s.fechar(); segundos.push(s); turma.push(ajudar(s)); };
      pronto = abrirSegundo().then(function (s) { reforco = !!s; junta(s); if (s) for (var i = ajudantes(nv); i > 1; i--) abrirSegundo().then(junta); });   // ANTES: um só no celular (cada um pesava ~100 MB). AGORA: até três, de ~35 MB cada
      (raiz.Tesseract ? Promise.resolve() : carregarScript(BASE + 'vendor/ocr/tesseract.min.js')).then(function () { return abrirLeitor(lg); }).then(function (l) {
        entrar(l); if (!fim) andar(feitas, total, 'ler');
        for (var i = 1; i < nv && !fim; i++) abrirLeitor(lg).then(entrar, function (x) { console.warn('[Epubly] segue com menos leitores:', x); });   // falta de memória não para a leitura
      }).catch(quebrou);
    }
    async function rodada(lista, emPe) {
      acabou = false; var pgs = []; for (var i = nv > 1 ? nv + 1 : 1; i > 0; i--) pgs.push(consumir());
      await Promise.race([quebra, Promise.all([produzir(lista, emPe)].concat(pgs)).then(function () { return Promise.all(pendentes); })]); pendentes = [];
    }
    async function consumir() {
      for (;;) {
        var t = fila.shift(); if (!t) { if (acabou) return; await new Promise(function (r) { espera.push(r); }); continue; }
        acorda(vagas);
        try {
          var re = await ofi.pedir('conferir', { id: t.id, blocos: await lerCom(t.pgm, '3') }); t.pgm = null;
          var ch = await ofi.pedir('chamadas', { id: t.id, blocos: re ? await lerCom(re, '6') : null });
          await pronto;   // o segundo leitor já abriu (ou desistiu)?
          var pg = await ofi.pedir('fechar', { id: t.id, blocos: ch ? await lerCom(ch, '6', '0123456789') : null, segunda: segundos.length > 0 });
          if (pg.recortes) {   // o segundo leitor trabalha enquanto este começa a página seguinte
            while (relendo > segundos.length) await new Promise(function (r) { livres.push(r); });
            relendo++; reler(t, pg.recortes); continue;
          }
          t.folha.paginas[t.k] = pg;
        } catch (x) {
          console.warn('[Epubly] página ' + t.id + ':', x); t.folha.erro = true; if (erros.indexOf(t.folha.n) < 0) erros.push(t.folha.n); }
        terminou(t);
      }
    }
    if (faltam.length) await rodada(faltam);
    if (refazer.length) await rodada(refazer.slice(), true);
    fim = true; acorda(parados); acorda(semLote); await Promise.race([quebra, Promise.all(turma)]);
    segundos.forEach(function (s) { s.fechar(); }); segundos = [];
    await Promise.all(leitores.map(function (l) { return l.fechar(); })); leitores = [];
    andar(total, total, 'montar');
    var lista = folhas.filter(function (n) { return prontas[n]; }).map(function (n) { return prontas[n]; });
    var r = await ofi.pedir('montar', { folhas: lista, usaDic: temDic });
    r.erros = erros.sort(function (a, b) { return a - b; }); r.reaproveitadas = folhas.length - faltam.length;
    r.segunda = { n: 0, mud: 0, dis: 0, falhou: faltam.length > 0 && !reforco }; lista.forEach(function (f) { f.paginas.forEach(function (p) { if (p.s2) ['n', 'mud', 'dis'].forEach(function (k) { r.segunda[k] += p.s2[k]; }); }); });
    r.escala = {}; r.giro = {}; lista.forEach(function (f) { r.escala[f.n] = f.W / f.wPt; r.giro[f.n] = f.giro || 0; });
    r.corrigir = async function (trocas) { var x = await ofi.pedir('corrigir', { trocas: trocas }); r.folhas = x.folhas; };
    r.fechar = function () { ofi.fechar(); };
    return r;
  } catch (e) { fim = true; pedidos.length = lotes.length = fila.length = 0; acabou = true; acorda(parados); acorda(semLote); leitores.concat(segundos).forEach(function (l) { l.fechar(); }); ofi.fechar(); throw e; }
}
// o resultado do Tesseract traz muita coisa que não é usada; só o necessário vai para o worker
function magro(bl) {
  return (bl || []).map(function (b) { return { paragraphs: b.paragraphs.map(function (p) { return { lines: p.lines.map(function (l) { return { bbox: l.bbox, baseline: l.baseline, rowAttributes: l.rowAttributes && { rowHeight: l.rowAttributes.rowHeight },
    words: l.words.map(function (w) { return { text: w.text, confidence: w.confidence, bbox: w.bbox, symbols: w.symbols.map(function (s) { return { text: s.text, bbox: s.bbox, confidence: s.confidence }; }) }; }) }; }) }; }) }; });
}

// Tabelas e figuras: recorte da página original, com o fundo da xerox clareado
async function recortar(pg, regs) {
  var out = [];
  for (var i = 0; i < regs.length; i++) {
    var r = regs[i], w = r.right - r.left, h = r.bottom - r.top, z = Math.min(300 / 72, 1500 / w, 2000 / h), cv = document.createElement('canvas'); cv.width = Math.round(w * z); cv.height = Math.round(h * z);
    if (cv.width < 30 || cv.height < 20) continue;
    var g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    await pg.render({ canvasContext: g, viewport: pg.getViewport({ scale: z }), transform: [1, 0, 0, 1, -r.left * z, -r.top * z] }).promise;
    var d = g.getImageData(0, 0, cv.width, cv.height), p = d.data, hist = new Uint32Array(256), n = p.length / 4, s = 0, br = 255;
    for (var j = 0; j < p.length; j += 4) hist[p[j + 1]]++;
    while (br > 120 && (s += hist[br]) < n * 0.35) br--;   // tom do papel
    var f = 255 / Math.max(150, br - 8); if (f > 1.01) { for (j = 0; j < p.length; j++) if ((j & 3) !== 3) p[j] = Math.min(255, p[j] * f); g.putImageData(d, 0, 0); }
    var foto = false, meio = 0; for (j = 60; j < 200; j++) meio += hist[j]; foto = meio > n * 0.15;
    out.push({ dataUrl: foto ? cv.toDataURL('image/jpeg', 0.85) : cv.toDataURL('image/png'), mime: foto ? 'image/jpeg' : 'image/png', original: true, top: r.top, bottom: r.bottom, left: r.left, right: r.right, isTable: r.tipo === 'tabela' });
  }
  if (regs.length) soltar(pg);
  return out;
}
// ANTES: a imagem inteira da folha (600 dpi = 90 MB) ficava guardada depois de cada recorte e a memória ia a 2 GB. AGORA: solta logo
function soltar(pg) { try { if (pg.cleanup) pg.cleanup(); } catch (e) {} }
// O PDF com a camada de texto trocada pela leitura feita aqui: quem lê PDF digital passa a ler o escaneado do mesmo jeito.
var FONTES = { 'ocr': { name: 'Leitura' }, 'ocr-Bold': { name: 'Leitura-Bold', bold: true } };
function documento(doc, lido) {
  function ligar(alvo, extra) { return new Proxy(alvo, { get: function (t, k) { if (k in extra) return extra[k]; var v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } }); }
  return ligar(doc, { getPage: async function (n) {
    var pg = await doc.getPage(n), f = lido.folhas[n]; if (lido.giro && lido.giro[n]) girar(pg, lido.giro[n]);
    return ligar(pg, { _ocr: { lombada: f ? f.lombada : null, folios: f ? f.folios : null, figuras: function () { return recortar(pg, f ? f.regioes : []); } },
      getTextContent: function () { return Promise.resolve({ items: (f ? f.itens : []).map(function (t) { return Object.assign({}, t, { transform: t.transform.slice() }); }), styles: {} }); },
      commonObjs: ligar(pg.commonObjs, { has: function (id) { return id in FONTES || pg.commonObjs.has(id); }, get: function (id, cb) { if (id in FONTES) { if (cb) cb(FONTES[id]); return FONTES[id]; } return cb ? pg.commonObjs.get(id, cb) : pg.commonObjs.get(id); } }) });
  } });
}
// Recorte da folha original em volta de uma palavra (para a conferência)
async function recorte(doc, lido, d, larg) {
  var pg = await doc.getPage(d.folha); if (lido.giro && lido.giro[d.folha]) girar(pg, lido.giro[d.folha]); var k = lido.escala[d.folha], c = d.caixa, h = Math.max(20, c[3] - c[1]), x0 = c[0] - h * 5, x1 = c[2] + h * 5, y0 = c[1] - h * 0.9, y1 = c[3] + h * 0.9;
  var z = Math.min(2.5, (larg || 640) / (x1 - x0)), vp = pg.getViewport({ scale: k * z }), cv = document.createElement('canvas'); cv.width = Math.round((x1 - x0) * z); cv.height = Math.round((y1 - y0) * z);
  var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  await pg.render({ canvasContext: g, viewport: vp, transform: [1, 0, 0, 1, -x0 * z, -y0 * z] }).promise;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255,214,92,.55)'; g.fillRect((c[0] - x0 - h * 0.12) * z, (c[1] - y0 - h * 0.12) * z, (c[2] - c[0] + h * 0.24) * z, (h * 1.24) * z);
  soltar(pg); return cv;
}
raiz.EpublyOCR = { suporta: suporta, vias: vias, porFolha: porFolha, ler: ler, documento: documento, recorte: recorte, linguas: LINGUA };
})(self);
