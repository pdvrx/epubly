/* Epubly · OCR no aparelho · revisão final do texto.
   Última passada, com o livro inteiro já montado. ANTES cada linha era corrigida olhando só para ela e para as vizinhas da mesma
   página: "cien- / cias" na virada da folha ficava sem acento, "sao" passava por repetir no livro, o risco da margem virava
   maiúscula, vírgula ou aspa. AGORA: olha a palavra inteira, o que o resto do livro diz e o tamanho da mancha na imagem.
   Só mexe onde uma das três coisas prova o erro; o que é só suspeito vai para a conferência (w.sus). */
(function (raiz) {
'use strict';
var PONTA = /^([^A-Za-zÀ-ÿ0-9\/]*)([\s\S]*?)([^A-Za-zÀ-ÿ0-9]*)$/;
var BAIXAS = /^[acemnorsuvwxz]+$/;
function miolo(t) { return PONTA.exec(t)[2]; }
function sem(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
var MIN = -9;
// palavras de ligação: não fecham frase, não levam vírgula solta depois nem maiúscula no meio da frase
var LIGA = /^(?:o|a|os|as|um|uma|uns|umas|de|do|da|dos|das|em|no|na|nos|nas|ao|aos|à|às|e|ou|que|se|por|pelo|pela|pelos|pelas|com|para|como|sem|sob|sobre|entre|seu|sua|seus|suas|este|esta|estes|estas|esse|essa|esses|essas|deste|desta|desse|dessa|neste|nesta|nesse|nessa|num|numa|nem|cujo|cuja|cujos|cujas|cada|são|é|foi|era|mais|tão|muito|não)$/i;
var LIGA_DE = { en: /^(?:the|an?|of|to|in|for|with|and|or|by|from|at|on|as|that|which|who|whose|is|are|was|were|be|been|this|these|those|their|its|his|her|our|my|your|than|into|upon|between|among|through|if|when|while|because|whether|very|more|most|not|has|have|had|can|could|may|might|will|would|should|must|do|does|did|we|they|he|she|it)$/i,
  es: /^(?:el|la|los|las|un|una|unos|unas|de|del|al|a|en|y|e|o|u|que|se|por|con|para|como|sin|sobre|entre|su|sus|este|esta|estos|estas|ese|esa|esos|esas|cada|son|es|fue|era|más|muy|no|cuyo|cuya)$/i,
  fr: /^(?:le|la|les|un|une|des|du|de|au|aux|à|en|et|ou|que|qui|se|par|pour|avec|dans|sur|sous|sans|entre|comme|son|sa|ses|leur|leurs|ce|cet|cette|ces|chaque|est|sont|plus|très|ne|dont)$/i };
// palavra que nunca leva ponto ou vírgula antes de outra em minúscula
var SO_ANTES = { en: /^(?:the|an?|of|and|or|its|their|his|our|into|from|with)$/, es: /^(?:el|los|las|un|una|del|al|de|y|en|con|su|sus|por|para)$/, fr: /^(?:le|les|un|une|des|du|de|au|aux|et|son|ses|leurs?|par|pour|avec|dans)$/ };
var ARTIGO = /^(?:o|a|os|as|do|da|dos|das|no|na|nos|nas|ao|aos|pelo|pela|pelos|pelas|de|em|por|com|para)$/i;
var MINUSCULA = /^(?:muit[oa]s?|tant[oa]s?|quant[oa]s?|algu[mn]s?|algumas?|nenhuma?|qualquer|quaisquer|apenas|ainda|também|sempre|nunca|talvez|depois|antes|agora|então|aqui|onde|quando|porque|pois|mais|menos|para|pelos?|pelas?|entre|desde|durante|através|segundo|conforme|enquanto|embora|esses?|essas?|estes?|estas?|aqueles?|aquelas?|del[ea]s?|nel[ea]s?|seus?|suas?|noss[oa]s?|[a-zà-ÿ]{4,}mente)$/;
// instituição, lugar e título que muita gente escreve com maiúscula no meio da frase
var ORGAO = /^(?:governo|estado|carta|guerra|banco|hotel|interior|capital|relatora?|ministr[oa]|ministério|presidente|presidência|índi[oa]s?|indígenas?|igreja|câmara|senado|congresso|constituição|direito|república|império|norte|sul|leste|oeste|nordeste|sudeste|marinha|exército|porto|justiça|judiciário|executivo|legislativo|corte|tribunal|união|nação|pátria|deus|sociedade|país|museu|escola|universidade|faculdade|departamento|instituto|fundação|secretaria|comissão|conselho|partido|assembleia|assembléia|prefeitura|município|província|bispo|padre|papa|rei|rainha|príncipe|conde|barão|santo|santa|são|avenida|rua|praça|direita|esquerda|leis?|código|decreto|artigo|capítulo|tabela|figura|quadro|gráfico|anexo|livro|parte|história|filosofia|sociologia|antropologia|ciências?|psicologia|medicina|economia|política|geografia|outros?|outras?|mesmo|homem|mulher|bahia|minas|peru|chile|rio|brasil|época|relatório|imóvel)s?$/;
var SEMELHANTE = ' ao ae ac oe oc ec eo so sa se sc ad od cd dl dt cl bh hb hk kh un nu nr rn mn nm mr rv ry vy vr rs rf rt ti il it lt lf ft fi ij jl jt ue uo ua ou au gy gq pq py pn vu xk xr xs zs zx Fp Pf Fr Rp Be Eb Fe Ef Ei If Dp Pd Do Od Dl Ld Tl Lt Ti It Fi Vp Pv Gc Cg Go Og Oc Co Bg Gb Rb Br Hn Nh Mn Nm Mh Kh Hk Un Nu Hu Uh Vy Yv Sb Bs Sg Gs Jl Lj Ji Ij Zs Zt tr fs kx gs cr em tf lh gd ' + ' ir ri dá éu ué rnm iiü cld lih inm nim vvw uii mrn üii dcl hli min mni ';
var IGUAIS = [['m', 'rn'], ['rn', 'm'], ['c', 'o'], ['l', 'f'], ['d', 'cl'], ['cl', 'd'], ['in', 'm'], ['ni', 'm'], ['u', 'n'], ['li', 'h'], ['h', 'li'], ['ii', 'u'], ['vv', 'w'], ['h', 'b'], ['b', 'h']];
var CONFUNDE = 'np nu uv hb ce co íi ée áa úu óo êe ôo âa ãa tl ti li ft rt rn do oi iá cs ue ob lí mn sa ea çc'.split(' ');
var PAR_ACENTO = /^(?:analise|publica|publico|pratica|critica|critico|duvida|influencia|media|medico|medica|continua|secretaria|evidencia|diferencia|referencia|denuncia|pronuncia|silencia|negocia|vivencia|copia|sabia|fabrica|musica|numero|valido|intimo|ultimo|modulo|titulo|rotulo|calculo|circulo|articulo|veiculo|vinculo|contem|pratico|pratica|esta|e|ate|para|pelo|pela|pais|por|pode|bebe|coco|sede|maio|alias|amem|baba|cara|cera|dela|doido|fala|ja|la|mas|nos|nas|pas|so|sos|tem|ve|franca|roca|caca|maca|louca|forca|peca|peco|comeco|avo|ai|ca|da|de|do|as|a|os|o|que|porque|aquel[ea]|aquilo|pode|pera|pelo|polo|sai|cai|doi|roi|eles?|nele|dele|tenho|fora|for)s?$/;
// onde o português escrevia trema até 2009 (o "ü" se pronuncia): só estas; "equidade", "antiguidade" e "líquido" podiam ir sem ele
var TREMA = /(?:seq(?=.{1,2}(?:(?:ên|en(?:$|t$|t[aeioá]|ci?$|ci))|estr|el[ao]))|(?:fre|elo|delin|lo)q(?=.{1,2}(?:ên|en(?:$|t$|t[aeioá]|ci?$|ci)))|delinq(?=.{1,2}i[ru])|tranq(?=.{1,2}il)|^cinq(?=.{1,2}ent)|(?:ubi|ini|obli|propin)q(?=.{1,2}id)|exeq(?=.{1,2}ív)|ling(?=.{1,2}(?:ís|is(?:$|t[ao]|tic[ao])|iç))|ilíng(?=.{1,2}es?$)|(?:amb|ex|cont)ig(?=.{1,2}id)|^ag(?=.{1,2}[eê]nt)|^(?:red)?arg(?=.{1,2}(?:i(?:r|d|ç|u|am?$|nd|$)|em$))|^ung(?=.{1,2}ent)|ping(?=.{1,2}(?:im|ins)$))(?:u|ii)/;
// autores citados em português com acento que o leitor troca
var NOMES = {}; 'Courtès Desrosières Désveaux Lévinas Méliès Genève Molière Hélène Thévenot Châtelet Barthélemy Jérôme Stéphane Frédéric Lefèvre Poincaré Clémence Guérin Piège Barrès Mérimée Denoël Pléiade Archimède Genèse Métailié Grèce Hölderlin Löwy Löwith Tönnies Gödel Göttingen Böhm Köln Köhler Schrödinger Schönberg Björn Wölfflin Österreich Böhme Götter Lübbe Schütz'.split(' ').forEach(function (n) { NOMES[sem(n)] = n; });

// quanto a mancha passa do que as letras da palavra pedem (em alturas de "x"): risco ou sujeira encostada
function alturaEsperada(t) { var c = 1, b = 0; if (/[A-ZÀ-Þ0-9bdfhklt“”‘’"'!?áàâãéêíóôõúüi]/.test(t)) c = 1.6; if (/[ÁÀÂÃÉÊÍÓÔÕÚ]/.test(t)) c = 2.1; if (/[gjpqyçQ,;()]/.test(t)) b = 0.5; return c + b; }

function revisar(pgs, dic, u) {
  var feitas = 0, conta = {}, LL = [], porLinha = new Map();
  if (!dic) return { feitas: 0, conta: conta };
  function f(w) { return dic.f(w); }
  // as regras de acento, crase, maiúscula e pronome são do português: em livro de outra língua não rodam
  var PT = dic.lg === 'pt', LIGA_ = LIGA_DE[dic.lg] || LIGA, SO_ = SO_ANTES[dic.lg] || null;
  pgs.forEach(function (pg) {
    var L = u.linhas(pg), V = u.vizinhas(L), hxp = pg.hx * pg.esc;
    L.forEach(function (l, i) { var o = { l: l, pg: pg, de: V.de[i], an: V.an[i], corpo: Math.abs(l.hx / hxp - 1) < 0.12, li: u.lingua(l, V.an[i], V.de[i], dic.lg) }; LL.push(o); porLinha.set(l, o); });
  });
  // a última linha do texto de uma página continua na primeira da seguinte
  LL.forEach(function (o, i) { if (o.de) { o.dl = o.de; return; } var z = o.l.p[o.l.p.length - 1]; for (var k = i + 1; k < LL.length && k < i + 60; k++) { var q = LL[k]; if (q.pg === o.pg) continue; if (q.an || !q.corpo || q.l.p.length < 2) continue; if (z && /[A-Za-zÀ-ÿ]-$/.test(z.t) ? /^[a-zà-ÿ]/.test(q.l.p[0].t) : true) { o.dl = q.l; if (!q.al) q.al = o.l; } break; } });
  LL.forEach(function (o) { o.al = o.an || o.al || null; });
  // ANTES: a emenda "nacional- / desenvolvimentismo." deixava vazia a linha de baixo, e a regra seguinte que olhasse para ela parava a conversão
  // inteira. AGORA: antes de cada regra as linhas vazias saem da lista, e as vizinhas passam a apontar para a próxima que tem texto
  LL.forEach = function (fn) {
    var n = LL.length, i; for (i = n - 1; i >= 0; i--) if (!LL[i].l.p.length) LL.splice(i, 1);
    if (LL.length < n) for (i = 0; i < LL.length; i++) ['de', 'an', 'dl', 'al'].forEach(function (k) { var o = LL[i], q; for (var g = 0; g < 5 && o[k] && !o[k].p.length; g++) o[k] = (q = porLinha.get(o[k])) && q[k] || null; });
    Array.prototype.forEach.call(LL, fn);
  };

  function por(w, t, regra, duv) { if (w.t === t) return; if (w.antesRev == null) w.antesRev = w.t; w.t = t; feitas++; (conta[regra] = conta[regra] || []).push(w.antesRev + ' → ' + (t || '∅')); if (duv) w.sus = regra; else { w.dv = null; w.c = Math.max(w.c, 85); } w.ok = true; }
  // máquina de escrever: "especia - / lizados". ANTES o hífen solto ficava no texto; AGORA volta para a palavra
  LL.forEach(function (o) { var P = o.l.p, w = P[P.length - 1], a = P[P.length - 2], z = o.dl && o.dl.p[0]; if (!a || a.nota || w.nota || !/^[-–]$/.test(w.t) || !/[a-zà-ÿ]{2,}$/.test(a.t) || !z || z.nota || !/^[a-zà-ÿ]{2,}/.test(z.t)) return; var j = miolo(a.t) + miolo(z.t); if (!dic.conhece(j) && dic.conhece(miolo(a.t)) && dic.conhece(miolo(z.t))) return; a.t += '-'; a.b = Object.assign({}, a.b, { x1: w.b.x1 }); P.pop(); feitas++; });
  // máquina de escrever sem lugar para o hífen: a última letra da linha é sublinhada ("Supremo Tri / bunal", "o que im / plica"). ANTES saía "Tri bunal". AGORA: no fim da linha
  // cheia, um pedaço que não é palavra mais o começo da linha de baixo, que juntos são palavra comum, voltam a ser uma
  LL.forEach(function (o) { var P = o.l.p, w = P[P.length - 1], z = o.de && o.de.p[0], a, b, j; if (P.length < 3 || !z || o.li || o.l.ca || w.nota || z.nota || !(a = /^[“"(]?([A-Za-zÀ-ÿ]{2,})$/.exec(w.t)) || !(b = /^([a-zà-ÿ]{2,})[.,;:!?)”"]*$/.exec(z.t))) return;
    a = a[1].toLowerCase(); j = a + b[1]; var sabe2 = dic.conhece(a) && dic.conhece(b[1]); var solto = f(a) < (a.length < 4 ? -5.2 : -6.2), sos = solto && f(b[1]) < (b[1].length < 4 ? -5.2 : -6.2), ac = dic.acentuar && dic.acentuar(j);
    // "sor / te", "indus / trializada" em linha que acaba um pouco antes da margem: pedaço que não é palavra não termina linha
    if (o.de.p.length < 2 && (!solto || a.length < 2 || z.b.x0 > o.l.b.x0 + o.l.hx * 2) || w.b.x1 < o.de.p[o.de.p.length - 1].b.x1 - o.l.hx * (sos ? 14 : solto ? 9 : 4) && o.de.p.length > 5) return; if (ac && f(ac) > f(j)) j = ac; if (!dic.conhece(j)) return;
    if (sabe2 && !sos ? f(j) - f(a) - f(b[1]) > (solto ? 3.8 : 4.5) : f(j) > (sos ? f(b[1]) <= -9 ? -7.6 : -6.9 : -6.5)) { if (!o.de.p[1] || o.de.p[1].nota) return por(w, w.t + '-', 'quebra'); var q = PONTA.exec(w.t + z.t); por(w, f(q[2].toLowerCase()) < f(j) ? q[1] + dic.comoEra(q[2], j) + q[3] : w.t + z.t, 'quebra'); u.tirarPrimeira(o.de); } });
  // "Demarca ão", "a ão": o "ç" que falta entre os dois pedaços
  if (PT) LL.forEach(function (o) { var P = o.l.p; for (var i = P.length - 1; i > 0; i--) { var a = P[i - 1], w = P[i], n = /^(ão|ões)([.,;:)”"]*)$/.exec(w.t); if (!n || a.nota || w.nota || !/^[“"(]?[A-Za-zÀ-ÿ]+$/.test(a.t)) continue; var j = miolo(a.t).toLowerCase() + 'ç' + n[1]; if (f(j) > -6 && w.b.x0 - a.b.x1 < o.l.hx * 1.6) { por(a, a.t + 'ç' + n[1] + n[2], 'emenda'); a.b = Object.assign({}, a.b, { x1: w.b.x1 }); P.splice(i, 1); } } });

  // o que o livro diz: palavras, palavras com maiúscula no meio da frase, formas da mesma palavra sem acento
  var livro = new Map(), alta = new Map(), baixa_ = new Map(), forma = new Map();
  function somar(m, k) { m.set(k, (m.get(k) || 0) + 1); }
  function partida(o, i) { var w = o.l.p[i], z = o.dl && o.dl.p[0]; return i === o.l.p.length - 1 && /[A-Za-zÀ-ÿ]-$/.test(w.t) && z && !z.nota && /^[“"‘’'”]*[a-zà-ÿ]/.test(z.t) ? z : null; }
  LL.forEach(function (o) { o.l.p.forEach(function (w, i) {
    if (w.nota) return; var z = partida(o, i), t = z ? miolo(w.t.slice(0, -1)) + miolo(z.t) : miolo(w.t); if (z) z.meiaR = w; if (!z && w.meiaR) return; if (!/^[A-Za-zÀ-ÿ]{2,}$/.test(t)) { if (/^[A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)+$/.test(t)) somar(livro, t.toLowerCase()); return; }
    var k = t.toLowerCase(); somar(livro, k); if (t[0] === k[0]) somar(baixa_, k); var a = i ? o.l.p[i - 1] : o.al && o.al.p[o.al.p.length - 1];
    if (t[0] !== k[0] && t.slice(1) === k.slice(1) && a && !a.nota && /[a-zà-ÿ,]$/.test(a.t) && !w.it) somar(alta, k);
    if (k.length > 2) { var s = sem(k), v = forma.get(s); if (!v) forma.set(s, v = {}); v[k] = (v[k] || 0) + 1; }
  }); });

  function comoEra(p, n) { return dic.comoEra(p, n); }

  // ── 1. Acento ──────────────────────────────────────────────────────────────
  // forma acentuada que o livro ou a língua usam muito mais que a lida
  function acento(k) {
    var s = sem(k); if (PAR_ACENTO.test(s) || /ü/.test(k) || k !== s && f(k) > MIN && f(k) > -7) return null; var v = forma.get(s) || {}, aqui = v[k] || 0, a = null, na = 0; Object.keys(v).forEach(function (x) { if (x !== k && x.length === k.length && sem(x) === s && v[x] > na) { na = v[x]; a = x; } });
    function fimVerbo(x) { return /[áéíóêô]s?$/.test(x) && sem(x) === s && f(k) > -6.5; }   // ira / irá, sera / será
    if (a && fimVerbo(a)) return null; if (a && na >= 2 && na >= aqui * 5 && f(a) - f(k) >= (k === s ? 0.8 : 1.2) && f(a) > -6.5) return a;
    if (k === s) { var d = dic.acentuar(k); if (d && !fimVerbo(d) && d.length === k.length && (f(d) > -5.6 || f(k) <= -9 && f(d) > -6.8 && !dic.antiga) && f(d) - f(k) >= 1.7 && aqui < 4) return d; }   // "unitaria", que não existe sem o acento, basta que a acentuada seja palavra de verdade
    return null;
  }
  LL.forEach(function (o) { if (o.li) return; o.l.p.forEach(function (w, i) {
    if (w.nota || w.meiaR) return; var z = partida(o, i), q = PONTA.exec(z ? w.t.slice(0, -1) : w.t), b = z && PONTA.exec(z.t), t = q[2] + (z ? b[2] : ''), k = t.toLowerCase(), a = i ? o.l.p[i - 1] : o.al && o.al.p[o.al.p.length - 1], d = o.l.p[i + 1] || !z && o.dl && o.dl.p[0], n;
    if (PT && /^[ÀÁÂÃàáâã]o(?:s?)$/.test(t)) return a && !a.nota && /[A-Za-zÀ-ÿ]$/.test(a.t) && !dic.conhece(miolo(a.t)) ? null : por(w, q[1] + (t[0] === t[0].toLowerCase() ? 'a' : 'A') + t.slice(1) + q[3], 'acento');   // "Ào", "Ão"
    if (NOMES[sem(t)] && NOMES[sem(t)] !== t && t !== sem(t) && t[0] !== k[0] && t !== t.toUpperCase()) return por(w, q[1] + NOMES[sem(t)] + q[3], 'nome');
    if (!PT) return; if ((n = /^([A-Za-zÀ-ÿ]+)([áêíô])-(l[oa]s?)$/.exec(t)) && !dic.conhece(n[1] + { 'á': 'ar', 'ê': 'er', 'í': 'ir', 'ô': 'or' }[n[2]])) {   // "matérializá-lo"
      var s1 = sem(n[1]), v1 = [s1].concat(n[1] !== s1 ? [] : []), r1 = f(s1.toLowerCase() + { 'á': 'ar', 'ê': 'er', 'í': 'ir', 'ô': 'or' }[n[2]]); if (r1 > MIN && !z) return por(w, q[1] + v1[0] + n[2] + '-' + n[3] + q[3], 'acento');
      if (r1 > MIN && z && q[2].length <= n[1].length) return por(w, q[1] + s1.slice(0, q[2].length) + '-', 'acento'); }
    if (!/^[A-Za-zÀ-ÿ]{3,}$/.test(t) || t === t.toUpperCase() || t[0] !== k[0] && w.sim) return; var nome = t[0] !== k[0] && a && !a.nota && !/[.!?:]["”»)]*$/.test(a.t); if (nome) return;
    n = acento(k); if (!n) return; if (d && !d.nota && a && !a.nota) { var va = miolo(a.t).toLowerCase(), vd = miolo(d.t).toLowerCase(); if (va.length > 3 && /^[a-zà-ÿ]+$/.test(va) && !dic.conhece(va) && vd.length > 3 && !dic.conhece(vd)) return; }
    n = comoEra(t, n); if (!z) return por(w, q[1] + n + q[3], 'acento'); por(w, q[1] + n.slice(0, q[2].length) + '-', 'acento'); por(z, b[1] + n.slice(q[2].length) + b[3], 'acento');
  }); });

  var UMA = { pt: 'aeoéàóáAEOÉÀÓ', en: 'aiAI', es: 'aeouyóAEOUYÓ', fr: 'aàyôAÀYÔ' }[dic.lg] || 'aeiou';
  function pedaco(t) { return t.length < 2 ? UMA.indexOf(t) >= 0 : dic.conhece(t) || (livro.get(t) || 0) > 2; }   // palavra inteira, não pedaço
  function vaoMedio(P) { var g = []; for (var i = 1; i < P.length; i++) g.push(P[i].b.x0 - P[i - 1].b.x1); g.sort(function (a, b) { return a - b; }); return g[g.length >> 1] || 0; }
  // ── 2. Emendas ─────────────────────────────────────────────────────────────
  LL.forEach(function (o) { for (var i = 0; i < o.l.p.length; i++) {
    var P = o.l.p, w = P[i], z = P[i + 1], hx = o.l.hx, n; if (w.nota) continue;
    // "archies -but also", "such -as": pontinho de sujeira lido como hífen (o travessão de verdade é comprido e o leitor acerta)
    if (!PT && dic.lg !== 'fr' && z && !z.nota && /^-[a-zà-ÿ]{2,}[,;:]?$/.test(z.t) && LIGA_.test(miolo(z.t.slice(1)))) por(z, z.t.slice(1), 'sujeira');
    if (!PT && dic.lg !== 'fr' && !i && /^-[a-zà-ÿ]{2,}[,;:]?$/.test(w.t) && LIGA_.test(miolo(w.t.slice(1)))) por(w, w.t.slice(1), 'sujeira');
    // "single- and multiple-case", "micro- e macro": o hífen fica com a primeira, e o "and" é palavra à parte
    if ((n = /^([“"(]?[A-Za-zÀ-ÿ]{3,}-)(and|or|e|ou|y|o|et)$/.exec(w.t)) && (/^(?:and|or)$/.test(n[2]) ? dic.lg === 'en' : /^(?:e|ou)$/.test(n[2]) ? PT && n[2] === 'ou' || PT && dic.conhece(miolo(n[1].slice(0, -1))) : dic.lg === (n[2] === 'et' ? 'fr' : 'es')) && !/^\W?(?:either|neither)-/i.test(w.t)) por(w, n[1] + ' ' + n[2], 'emenda');
    // "o bjetivo", "Co nstituição", "neighb oring": a palavra partida por um espaço. Junta quando um dos pedaços não existe e a palavra inteira é comum
    if (z && !z.nota && !o.l.ca && !w.meiaR && (i || !o.al || inteira(o.al.p[o.al.p.length - 1])) && (n = /^[“"‘'(]?([A-Za-zÀ-ÿ]+)$/.exec(w.t))) { var y = /^([a-zà-ÿ]+)[.,;:!?)”"’]*$/.exec(z.t), x = n[1].toLowerCase(), v = z.b.x0 - w.b.x1; if (y && (x.length + y[1].length > 4 || x.length < 2 && !pedaco(x) && f(x + y[1]) > -3.2 && (n[1] === x && i && !P[i - 1].nota && /[A-Za-zÀ-ÿ]{2}[,”]?$/.test(P[i - 1].t) || v < hx * 0.3)) && (!pedaco(x) || !pedaco(y[1])) && f(x + y[1]) > (x.length > 1 || y[1].length < 5 ? -6.35 : -6.8) && v > -hx * 0.5 && v < hx * 2.4 && v < vaoMedio(P) * 1.3 && !(x.length < 2 && f(y[1]) > -4) && !(y[1].length < 2 && UMA.indexOf(y[1]) >= 0 && v > hx * 0.3 && 'aeiours'.split('').some(function (c) { return c !== y[1] && dic.conhece(x + c); }))) { por(w, w.t + z.t, 'junta'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); if (w.f && z.f) w.f = [w.f[0], Math.min(w.f[1], z.f[1]), z.f[2], Math.max(w.f[3], z.f[3])]; P.splice(i + 1, 1); } }
    // "“pós” -moderna": o hífen encostado puxa a palavra de volta
    // ANTES: "the international -system" (pontinho de sujeira no meio do espaço) virava "international-system". AGORA: com vão entre as duas, sem aspas, o hífen é sujeira
    if (!PT && dic.lg !== 'fr' && z && !z.nota && /^-[a-zà-ÿ]{3,}(?:[.,;:]?$| )/.test(z.t) && /[A-Za-zÀ-ÿ]$/.test(w.t) && z.b.x0 - w.b.x1 > hx * 0.2 && dic.conhece(miolo(z.t.slice(1).split(' ')[0]))) por(z, z.t.slice(1), 'sujeira');
    if (z && !z.nota && /^-[a-zà-ÿ]{2,}/.test(z.t) && /^[“"(‘]?[A-Za-zÀ-ÿ-]+[”’"]?$/.test(w.t) && z.b.x0 - w.b.x1 < hx * 0.6) { if (w.t.slice(-z.t.length) !== z.t) por(w, w.t + z.t, 'emenda'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); P.splice(i + 1, 1); }
    if (z && !z.nota && /^[“"‘][A-Za-zÀ-ÿ]+[”’"]-$/.test(w.t) && /^[a-zà-ÿ]{3,}/.test(z.t)) { por(w, w.t + z.t, 'emenda'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); P.splice(i + 1, 1); }
    // "basta — como.tantas outras"
    if ((n = /^([a-zà-ÿ]{2,})\.([a-zà-ÿ]{3,}[.,;:)”]*)$/.exec(w.t)) && LIGA_.test(n[1]) && dic.conhece(miolo(n[2]))) por(w, n[1] + ' ' + n[2], 'emenda');
    // "administração.indireta", "current.movement": pontinho entre duas palavras conhecidas, a segunda em minúscula. "sobre-as": preposição não leva hífen
    if ((n = /^([“"(]?[a-zà-ÿ]{4,})\.([a-zà-ÿ]{4,}[.,;:)”"]*)$/.exec(w.t)) && f(miolo(n[1])) > -5.6 && f(miolo(n[2])) > -5.6 && !/^(?:html?|https?|aspx?|site|blog|mail|jpeg|info)$/.test(miolo(n[2]))) por(w, n[1] + ' ' + n[2], 'emenda');
    if (PT && (n = /^(sobre|entre|com|por|até|desde|sem|sob|após|perante|durante|mediante)-(os?|as?|uma?|seus?|suas?)$/i.exec(w.t))) por(w, n[1] + ' ' + n[2], 'emenda');
    // "às’nossas", "carne.e calor": ponto ou aspa de sujeira no lugar do espaço
    if (PT && (n = /^([“"(]?(?:às?|a?os?|as|d[aeo]s?|n[ao]s?|em|que|e|com|por|se))[’'‘]([a-zà-ÿ]{3,}[.,;:)”]*)$/.exec(w.t)) && !/^d$/i.test(n[1]) && dic.conhece(miolo(n[2]))) por(w, n[1] + ' ' + n[2], 'emenda');
    if (PT && (n = /^([a-zà-ÿ]{3,})[.](e|ou|que|de|do|da|em|no|na|os?|as?)$/.exec(w.t)) && z && /^[a-zà-ÿ\d]/.test(z.t) && dic.conhece(n[1])) por(w, n[1] + ' ' + n[2], 'emenda');
  } });
  LL.forEach(function (o) { var P = o.l.p, w = P[P.length - 1], z = w && !w.nota && o.dl && o.dl.p[0]; if (!z || z.nota) return; var n;
    // "“macro”- / argumentos": o hífen é da palavra composta
    if (/[A-Za-zÀ-ÿ][”’"]-$/.test(w.t) && /^[a-zà-ÿ]{3,}/.test(z.t)) { por(w, w.t + z.t, 'emenda'); u.tirarPrimeira(o.dl); return; }
    if (!/[A-Za-zÀ-ÿ]-$/.test(w.t) || /^-/.test(z.t) || /-/.test(miolo(w.t.slice(0, -1)))) return; var a = PONTA.exec(w.t.slice(0, -1)), b = PONTA.exec(z.t), j = a[2] + b[2]; if (!/^[A-Za-zÀ-ÿ]+$/.test(a[2]) || !/^[A-Za-zÀ-ÿ]+$/.test(b[2])) return;
    // "Mac- / Kenzie": em outra página o livro escreve "MacKenzie"
    if (/^[A-ZÀ-Þ]/.test(b[2]) && /^[A-ZÀ-Þ][a-zà-ÿ]/.test(a[2]) && b[2] !== b[2].toUpperCase()) { if (!/^(?:Mac|Mc|De|Di|La|Le|Du|Von|Van|Fitz)$/.test(a[2]) && dic.conhece(j) && f(j.toLowerCase()) > -5.5) { por(z, b[1] + b[2].toLowerCase() + b[3], 'maiuscula'); return; } if ((livro.get(j.toLowerCase()) || 0) > 0 && !(livro.get((a[2] + '-' + b[2]).toLowerCase()) > (livro.get(j.toLowerCase()) || 0))) { por(w, a[1] + j + b[3], 'emenda'); u.tirarPrimeira(o.dl); } return; }
    if (!/^[a-zà-ÿ]/.test(b[2]) || o.li || dic.conhece(j) || (livro.get(j.toLowerCase()) || 0) > 1) return; var x = a[2].toLowerCase(), y = b[2].toLowerCase(), cc = (livro.get(x + '-' + y) || 0);
    // "tradução- / traição": as duas metades são palavras comuns e a emenda não existe: o hífen é de verdade
    if (/^(?:and|or|et|ou|e|y|o|u)$/.test(y)) return;   // "single- / and multiple-case"
    if (cc || x.length >= 5 && y.length >= 5 && f(x) > -5.2 && f(y) > -5.2 && !/^(?:mente|mento|mentos|dade|dades|ções|ção|ismo|istas?|idade)$/.test(y) && !(dic.lg === 'en' && /^(?:keepers?|holders?|wom[ae]n|persons?|wards?)$/.test(y)) && !dic.corrigir(j, 80, livro).troca) { if (!/^(?:contra|sobre|entre|inter|super|ultra|extra|infra|supra|trans|micro|macro|multi|socio|psico|retro|neuro|foto|tele|auto|anti|hiper|hipo|para)$/.test(x)) { por(w, a[1] + a[2] + '-' + z.t, 'emenda'); u.tirarPrimeira(o.dl); } }
  });

  // ── 3. Parágrafos: servem para as aspas e para a sujeira do fim ─────────────
  var par = [], at = null;
  LL.forEach(function (o, i) {
    if (!o.l.p.length) return; var a = o.al && porLinha.get(o.al), l = o.l, hx = l.hx, novo = !a || a.corpo !== o.corpo || !!l.tit !== !!a.l.tit; var ua = a && a.l.p.filter(function (w) { return !w.nota; }).pop();
    if (a && !novo && ua) { var fecha = /[.!?:…]["”’»)\]]*$/.test(ua.t), rec = l.b.x0 - a.l.b.x0; if (a.pg === o.pg) { if (rec > hx * 1.1 && rec < hx * 9 && fecha || l.b.y0 - a.l.b.y0 > hx * 5) novo = true; else if (fecha && a.dirCol - a.l.b.x1 > hx * 3) novo = true; } else if (fecha && /^[“"‘(]?[A-ZÀ-Þ—]/.test(l.p[0].t) && a.dirCol - a.l.b.x1 > hx * 3) novo = true; }
    var larg = LL.slice(Math.max(0, i - 12), i + 13).filter(function (q) { return q.pg === o.pg && Math.min(q.l.b.x1, l.b.x1) > Math.max(q.l.b.x0, l.b.x0); }).map(function (q) { return q.l.b.x1; }).sort(function (x, y) { return x - y; }); o.dirCol = larg[Math.floor(larg.length * 0.8)] || l.b.x1;
    if (novo || !a || !a.par) { o.par = { ls: [] }; par.push(o.par); } else o.par = a.par; o.par.ls.push(o);
  });
  par.forEach = function (fn) {   // a mesma proteção: a sujeira tirada pode ter sido a linha inteira
    for (var i = par.length - 1; i >= 0; i--) { var ls = par[i].ls; if (ls.some(function (o) { return !o.l.p.length; })) { par[i].ls = ls.filter(function (o) { return o.l.p.length; }); if (!par[i].ls.length) par.splice(i, 1); } }
    Array.prototype.forEach.call(par, fn);
  };
  par.forEach(function (g) { g.w = []; g.ls.forEach(function (o) { o.l.p.forEach(function (w, i) { g.w.push({ w: w, o: o, i: i, ini: !i, fim: i === o.l.p.length - 1 }); }); }); });
  function tirar(x, regra) { var P = x.o.l.p, k = P.indexOf(x.w), c = x.o.l.p; if (k < 0) return; c = c.slice(Math.max(0, k - 4), k).map(function (w) { return w.t; }).join(' ') + ' ⟦' + x.w.t + '⟧ ' + c.slice(k + 1, k + 4).map(function (w) { return w.t; }).join(' '); P.splice(k, 1); (conta[regra] = conta[regra] || []).push(c + ' → ∅'); feitas++; }

  // ── 4. Sujeira lida como sinal ou letra ─────────────────────────────────────
  par.forEach(function (g) { if (g.ls[0].l.ca) return; var W = g.w; for (var k = 0; k < W.length; k++) {
    var x = W[k], w = x.w, a = W[k - 1], z = W[k + 1], hx = x.o.l.hx, L = x.o.l; if (w.nota) continue; var at_ = a && !a.w.nota ? a.w.t : '', zt = z && !z.w.nota ? z.w.t : '', beira = x.ini || x.fim; if (w.meiaR || a && a.o.dl === x.o.l && a.fim && /-$/.test(at_)) continue;
    if (!/[A-Za-zÀ-ÿ0-9]/.test(at_ + zt)) continue;
    // risco de pé no lugar de travessão; travessão, letra ou acento solto depois do ponto final do parágrafo
    if (w.par && /^\*{1,3}$/.test(w.t)) continue;
    // aspa simples de fechar lida como asterisco: "‘a prática das cortes de justiça na Inglaterra* para"
    if (/^[A-Za-zÀ-ÿ]{2,}\*[.,;:]?$/.test(w.t) && !w.par) { for (var qa = k - 1, ab = 0; qa >= 0 && qa > k - 40 && !ab; qa--) { var qt = W[qa].w.t; if (/[’'][.,;:)]*$/.test(qt)) break; if (/^[“"(]?[‘'][A-Za-zÀ-ÿ]/.test(qt)) ab = 1; } if (ab) por(w, w.t.replace('*', '’'), 'aspas'); }   // chamada de nota de asterisco, já conferida com a do pé da página
    if (beira && /^[—–|\/\\]$/.test(w.t) && w.b.y1 - w.b.y0 > hx * 1.7 && w.b.x1 - w.b.x0 < hx * 0.9) { tirar(x, 'sujeira'); W.splice(k--, 1); continue; }
    if (!z && k > 6 && /[.!?]["”’)]*$/.test(at_) && !/^[A-Z]\.$/.test(at_) && (/^[—–\-|\/\\~·•*^_=]+$/.test(w.t) || /^[A-Za-zÀ-ÿ]$/.test(w.t) && !x.o.li && (x.o.de || !/^[AOEÀÉ]$/.test(w.t)) && !(x.o.de && Math.abs(x.o.de.b.x0 - L.b.x0) < hx * 0.8 && x.o.dirCol - L.b.x1 < hx * 2))) { tirar(x, 'sujeira'); W.splice(k--, 1); continue; }
    if (!a || !z) continue;
    // barra ou tracinho na beira da linha, no meio da frase
    if (beira && /^[\/\\|\-~^_*]$/.test(w.t) && /^[a-zà-ÿ]/.test(zt) && /[a-zà-ÿ,]$/.test(at_)) { tirar(x, 'sujeira'); W.splice(k--, 1); continue; }
    // "dos / i não-humanos": letra que não é palavra, na beira
    if (beira && /^[bcfghijklmnpqrtvxzíìı]$/.test(w.t) && !x.o.li && /^[a-zà-ÿ]/.test(zt) && /^[a-zà-ÿ]/.test(at_) && !/^(?:de|a|o|e|ou|item|letra|variável|valor|grupo|ponto|n)$/i.test(at_) && w.c < (PT ? 97 : 70)) { tirar(x, 'sujeira'); W.splice(k--, 1); continue; }
    // "que q’” a": pedaço ilegível com aspas
    if (w.c < 60 && /^[A-Za-zÀ-ÿ]?[’'‘”“"`´*^~<>|\\.,]{1,4}$/.test(w.t) && /^[a-zà-ÿ]/.test(zt) && /[a-zà-ÿ]$/.test(at_)) { tirar(x, 'sujeira'); W.splice(k--, 1); continue; }
    // "que s próprias coisas"
    if (PT && w.t === 's' && !x.o.li && miolo(at_).length > 4 && !dic.conhece(miolo(at_)) && dic.conhece(miolo(at_) + 's') && a.o === x.o) { por(a.w, at_ + 's', 'emenda'); tirar(x, 'emenda'); W.splice(k--, 1); continue; }
    if (PT && w.t === 's' && !x.o.li && dic.conhece(miolo(at_)) && /^[a-zà-ÿ]+$/.test(at_) && /^[a-zà-ÿ]+[ao]s[.,;:]?$/.test(zt)) { por(w, /as[.,;:]?$/.test(zt) ? 'as' : 'os', 'letra'); continue; }
    // "fundamenta! entre", "social! das": o "l" lido como "!" ou duas vezes
    var n = /^([“"(‘]?)([A-Za-zÀ-ÿ]{3,})!$/.exec(w.t); if (n && (/^[a-zà-ÿ]/.test(zt) || /l$/.test(n[2]) && /^\([A-ZÀ-Þ]/.test(zt)) && !x.o.li) { var m = n[2].toLowerCase(); if (/l$/.test(m) && dic.conhece(m)) { por(w, n[1] + n[2], 'pontuacao'); } else if (/[aeiou]$/.test(m) && f(m + 'l') > -5.5 && (f(m) < f(m + 'l') - 1 || !dic.conhece(m))) por(w, n[1] + n[2] + 'l', 'pontuacao'); }
    // "por, acidente percebem", "como. tantas": palavra de ligação não leva sinal ali
    n = /^([a-zà-ÿ]+)([.,;])$/.exec(w.t); if (n && SO_ && !x.o.li && n[2] !== ';' && SO_.test(n[1]) && /^[a-zà-ÿ]{2,}/.test(zt) && (n[2] === '.' || !/^(?:of|and|or|into|from|with|de|en|y|et|par|pour|avec|dans|con|por|para)$/.test(n[1]) && !W.slice(k + 1, k + 8).some(function (q) { return !q.w.nota && /[,)]/.test(q.w.t); }))) { por(w, n[1], 'pontuacao'); continue; } if (n && PT && !x.o.li && /^[a-zà-ÿ]{2,}/.test(zt) && ARTIGO.test(n[1]) && !/^(?:(?:op|loc|ibid|id|idem|orgs?|eds?|trad|vol|cit|pp?)\.|apud$)/.test(zt)) { var vir = W.slice(k + 1, k + 8).some(function (q) { return !q.w.nota && /[,)]/.test(q.w.t); }); if (n[2] === '.' || !vir && !LIGA.test(zt) && !/^(?:após|através|segundo|além|depois|antes|assim|pois|portanto|ainda|também|talvez|pelo|sempre|já|ali|aqui)$/.test(zt)) { por(w, n[1], 'pontuacao'); continue; } }
    if (n && PT && n[2] === '.' && !x.o.li && /^(?:como|que|e|ou|se|nem|cada|cujo|cuja)$/.test(n[1]) && /^[a-zà-ÿ]{2,}/.test(zt)) { por(w, n[1], 'pontuacao'); continue; }
    // "encarregado; / de": a vírgula é o pé de um risco, e a mancha passa do tamanho da palavra
    if (PT && /^[a-zà-ÿ]{3,};$/.test(w.t) && x.fim && /^d[eoa]s?$/.test(zt) && w.b.y1 - w.b.y0 > hx * (alturaEsperada(w.t) + 0.35)) { por(w, w.t.slice(0, -1), 'pontuacao'); continue; }
  } });

  function inicio(W, k) { var a = W[k - 1]; return !a || a.w.nota || /[.!?:]["”»)]*$/.test(a.w.t); }

  // ── 5. Maiúscula no meio da frase ───────────────────────────────────────────
  // letra sem haste que mede mais que a altura do "x": há um risco por cima dela, e as vizinhas ficam sob suspeita
  function riscada(x) { if (!x || x.w.nota || !BAIXAS.test(x.w.t) || x.w.b.y1 - x.w.b.y0 <= x.o.l.hx * 1.35) return false;
    var v = x.o.l.p.filter(function (w) { return !w.nota && w !== x.w && BAIXAS.test(w.t); }).map(function (w) { return (w.b.y1 - w.b.y0) / x.o.l.hx; }).sort(function (a, b) { return a - b; }); return !v.length || v[v.length >> 1] < 1.2; }
  if (PT) par.forEach(function (g) { if (g.ls[0].l.ca) return; var W = g.w; W.forEach(function (x, k) {
    var w = x.w, a = W[k - 1], z = W[k + 1], o = x.o; if (w.nota || w.meiaR || o.li || o.l.tit || !a || a.w.nota || /-$/.test(a.w.t)) return; var at_ = a.w.t, zt = z && !z.w.nota ? z.w.t : '', q = PONTA.exec(w.t), t = q[2], k_ = t.toLowerCase(), alt = (w.b.y1 - w.b.y0) / o.l.hx, risco = riscada(a) || riscada(z);
    // "nos fornecem OS / recursos"
    if (/^(?:OS|AS|DE|DOS|DAS|EM|NO|NA|QUE|SE|UM|UMA|POR|AO|É)$/.test(w.t) && t.length > 1 && /^[a-zà-ÿ]{2,}$/.test(at_) && /^[a-zà-ÿ]{2,}/.test(zt)) return por(w, k_, 'maiuscula');
    // crase e "é" com risco por cima
    if (w.t === 'é' && /[a-zà-ÿ],$/.test(at_) && /^[A-ZÀ-Þ][a-zà-ÿ]+,$/.test(zt)) return por(w, 'e', 'risco', true);
    if (risco || alt > 2.4) { if (risco && w.t === 'à' && !/^(?:graças|devido|quanto|relação|respeito|frente|referente|semelhante|igual|contrário|junto|dedicada?o?s?|rumo)$/i.test(at_) && !/^(?:medida|luz|margem|parte|vista|noite|tarde|época|procura|busca|frente|volta|custa|beira|mercê|proporção|semelhança|disposição|distância|esquerda|direita)\b/.test(zt)) return por(w, 'a', 'risco', true); if (w.t === 'À' && (/^[A-ZÀ-Þ][a-zà-ÿ]/.test(zt) || alt > 2.4)) return por(w, 'A', 'risco', true); }
    if (!/^[A-ZÀ-Þ][a-zà-ÿ]{2,}$/.test(t) || !/^[“"(]?[a-zà-ÿ][a-zà-ÿ-]*$/.test(at_) || !/^$|^\($/.test(q[1])) return; if (w.it && !a.w.it) return;
    if (z && !/^[a-zà-ÿ—–(]/.test(zt) && !/[.,;:!?)”]$/.test(w.t)) return;
    if (z && /^[A-ZÀ-Þ]/.test(zt) && /[,(]/.test(q[3])) return;
    var pt = partida(o, x.i); if (pt) { k_ = (t + miolo(pt.t)).toLowerCase(); z = W[k + 2]; zt = z && !z.w.nota ? z.w.t : ''; if (z && /^[A-ZÀ-Þ]/.test(zt)) return; }
    // nome de obra, de lei, de órgão: outra maiúscula por perto
    if (W.slice(Math.max(0, k - 4), k).concat(W.slice(k + 1, k + 4)).some(function (v, n) { return !v.w.nota && v.w.t !== 'Deus' && /^[“"(‘]?[A-ZÀ-Þ][A-Za-zÀ-ÿ]/.test(v.w.t) && !inicio(W, W.indexOf(v)); })) return;
    var fw = f(k_), nl = livro.get(k_) || 0, na = alta.get(k_) || 0; if (fw < -5.2) return;
    if (LIGA.test(at_) && MINUSCULA.test(k_) && w.c < 95) return por(w, q[1] + t[0].toLowerCase() + t.slice(1) + q[3], 'maiuscula');
    if (/mente$/.test(k_) && k_.length > 7 && dic.conhece(k_) && !/^(?:semente|clemente)$/.test(k_) && !/[.!?]$|^\(?\d+\S?[º°ª)]/.test(at_)) return por(w, q[1] + t[0].toLowerCase() + t.slice(1) + q[3], 'maiuscula', !LIGA.test(at_));
    // sem haste em letra nenhuma, a maiúscula passaria da altura do "t"
    var baixa = /^[acegimnopqrstuvxz]+$/.test(k_) && !/[ijgpqç]/.test(k_); if (baixa && alt < (/t/.test(k_) ? 1.38 : 1.2) && (baixa_.get(k_) || 0) > 1 && w.c < 95) return por(w, q[1] + t[0].toLowerCase() + t.slice(1) + q[3], 'maiuscula');
    if ((LIGA.test(k_) || MINUSCULA.test(k_)) && !LIGA.test(at_)) return;   // aí é o ponto que falta, não a maiúscula que sobra
    if (na <= 1 && !ORGAO.test(k_) && (w.c < 93 && (baixa_.get(k_) || 0) >= 3 || risco && fw > -4.6)) return por(w, q[1] + t[0].toLowerCase() + t.slice(1) + q[3], 'maiuscula', true);
  }); });

  // outras línguas: "if He Had replicated", "it Is important": palavra de ligação com maiúscula entre duas minúsculas ("in The New York Times" fica)
  if (LIGA_DE[dic.lg]) LL.forEach(function (o) { if (o.li || o.l.ca || o.l.tit) return; var P = o.l.p; P.forEach(function (w, i) { var a = P[i - 1], n = i + 1, z; if (w.nota || w.it || !a || a.nota || w.c >= 93 || w.t === 'May' || !/^[A-ZÀ-Þ][a-zà-ÿ]+[,;:]?$/.test(w.t) || !(LIGA_.test(miolo(w.t)) || dic.lg === 'en' && /^(?:some|any|each|other|such|only|also|both|many|much|then|there|here|how|what|where|about|after|before|under|over|within|without|against|so|but|if|us|them|him|me|all|no|one|two|had|did|does|were)$/i.test(miolo(w.t))) || dic.lg !== 'en' && /^(?:el|la|los|las|le|les|un|une|una)$/i.test(miolo(w.t))) return;
    if (!/^[“"(]?[a-zà-ÿ]{2,}$/.test(a.t) || a.it) return; do z = P[n] || n === P.length && o.dl && o.dl.p[0]; while (z && !z.nota && LIGA_.test(z.t) && /^[A-Z]/.test(z.t) && ++n < i + 4); if (!z || z.nota || z.it || !/^[a-zà-ÿ]{2,}/.test(z.t)) return; por(w, w.t[0].toLowerCase() + w.t.slice(1), 'maiuscula'); }); });

  // ── 6. Aspas ───────────────────────────────────────────────────────────────
  var pf = 0, fp = 0; LL.forEach(function (o) { o.l.p.forEach(function (w) { if (/[A-Za-zÀ-ÿ]”[.,]$/.test(w.t)) pf++; else if (/[A-Za-zÀ-ÿ][.,]”$/.test(w.t)) fp++; }); });
  var dup = 0, simp = 0; LL.forEach(function (o) { o.l.p.forEach(function (w) { if (/^[(]?“/.test(w.t)) dup++; else if (/^[(]?‘/.test(w.t)) simp++; }); });
  function eventos(W) { var E = []; W.forEach(function (x, k) { if (x.w.nota) { if (/^[”"’']$/.test(x.w.antes || '') && !x.w.comeco) E.push({ k: k, c: 'n' }); return; } var t = x.w.t; for (var i = 0; i < t.length; i++) { var c = t[i], a = t[i - 1] || '', z = t[i + 1] || ''; if (c === '“' || c === '”') E.push({ k: k, i: i, c: c }); else if (c === '‘' && /[A-Za-zÀ-ÿ0-9(\[—]/.test(z)) E.push({ k: k, i: i, c: c }); else if (c === '’' && !(/[A-Za-zÀ-ÿ]/.test(a) && /[A-Za-zÀ-ÿ]/.test(z)) && !/(?:^|[^A-Za-zÀ-ÿ])[A-Za-z]’/.test(t) && !(dic.lg === 'en' && (a === 's' && !/[.,;:!?)]/.test(z) || /^\W?’(?:\d\ds?|em|tis|twas|til)\b/.test(t)))) E.push({ k: k, i: i, c: c }); } }); return E; }
  function trocar(W, e, novo, duv) { var w = W[e.k].w; por(w, w.t.slice(0, e.i) + novo + w.t.slice(e.i + 1), 'aspas', duv); }
  par.forEach(function (g, gi) {
    var W = g.w, antes = par[gi - 1], dep = par[gi + 1], E, mud = 0; if (g.ls[0].li === 'fr') return;
    do { mud = 0; E = eventos(W); var ab = 0, abs = 0, D = E.filter(function (e) { return e.c === '“' || e.c === '”'; });
      for (var j = 0; j < E.length && !mud; j++) { var e = E[j], w = W[e.k].w, t = w.t, z = E[j + 1], pz = D[D.indexOf(e) + 1], pa = D[D.indexOf(e) - 1];
        if (e.c === '“') {
          // "políticas?” “Eis aí": a aspa de fechar lida duas vezes
          if (e.i === 0 && pa && pa.c === '”' && pa.k === e.k - 1 && pa.i === W[pa.k].w.t.length - 1 && ab === 0 && (!pz || pz.c === '“') && !(dep && /^[“]/.test(dep.w[0] && dep.w[0].w.t || ''))) { trocar(W, e, ''); mud = 1; continue; }
          ab++;
        } else if (e.c === '”') {
          if (!ab) {
            if (pz && pz.c === '“' && pz.k === e.k + 1 && pz.i === 0 && e.i === t.length - 1 && (pa || /^[a-zà-ÿ]+”$/.test(t))) { trocar(W, e, ''); mud = 1; continue; }   // "estas” “-izações”"
            if (abs && e.i >= t.replace(/[.,;:)]+$/, '').length - 1) { var ap = E.slice(0, j).filter(function (q) { return q.c === '‘'; }).pop(), jl = ap ? e.k - ap.k : 99; if (dup >= simp && E.indexOf(ap) === j - 1 && !/“/.test(W[ap.k].w.t)) {   /* ANTES só mudava no primeiro par do parágrafo; AGORA vale o jeito que o livro usa: "‘por que”" */ trocar(W, ap, '“'); mud = 1; continue; } if (ap && (simp > dup || jl < 12)) { trocar(W, e, '’'); mud = 1; continue; } }   // abriu com ‘
          } else ab--;
        } else if (e.c === '‘') { abs++; if (!(E.slice(j + 1).some(function (q) { return q.c === '’'; })) && !E.slice(j + 1).some(function (q) { return q.c === '”'; }) && (W[e.k].ini || e.i)) { trocar(W, e, !PT && /[a-zà-ÿ]{2}‘[a-zà-ÿ]{2}/.test(t) && !dic.conhece(miolo(t).replace('‘', '')) ? ' ' : ''); mud = 1; } }   // "minds in‘exchange for"
        else if (e.c === '’') {
          if (abs) { abs--; continue; }
          if (e.i === 0 && /^’[a-zà-ÿ]{3,}/.test(t) && dic.conhece(miolo(t))) { trocar(W, e, ''); mud = 1; continue; }   // "sua ’morte"
          var fim = e.i > 0 && /^[.,;:)]*$/.test(t.slice(e.i + 1)); if (!fim || /[‘'’]/.test(t.slice(0, e.i))) continue;
          if (ab === 1 && (!pzDepois(D, e.k) || pzDepois(D, e.k).c === '“')) { trocar(W, e, '”'); mud = 1; continue; }   // abriu com “
          if (!ab && !W[e.k].o.li && (ARTIGO.test(miolo(t)) || /^[a-zà-ÿ]{3,}’$/.test(t) && !/s’$/.test(t) && W[e.k].fim)) { trocar(W, e, ''); mud = 1; continue; }   // "o fio de’ Ariadne"
        } else if (e.c === 'n' && ab === 1 && (!pzDepois(D, e.k) || pzDepois(D, e.k).c === '“')) {
          // a aspa de fechar tomada por chamada de nota, num lugar em que não há nota no pé
          var x = W[e.k], pv = W[e.k - 1]; if (!pv || pv.w.nota || !/[A-Za-zÀ-ÿ0-9][.,;:!?]?$/.test(pv.w.t) || x.o.pg.l.some(function (l) { return l.p[0] && l.p[0].nota && l.p[0].comeco && l.p[0].num === x.w.num; })) continue;
          // ANTES: "converged in land.”³" perdia o 3 e "ence and trade.¹¹" virava aspa. AGORA: o que é largo demais para ser só o número é aspa + chamada (ficam os dois); número de dois algarismos da largura certa é chamada mesmo
          var r = /^(.*[A-Za-zÀ-ÿ])([.,])$/.exec(pv.w.t), nd = String(x.w.num || 1).length, lar = x.w.b ? (x.w.b.x1 - x.w.b.x0) / x.o.l.hx : 0, junto_ = lar > (x.w.t === '?' ? 1.4 : nd * 0.65 + 0.4); if (!junto_ && nd > 1 && x.w.t !== '?' && lar > 0.85) continue;
          por(pv.w, r && pf > fp ? r[1] + '”' + r[2] : pv.w.t + '”', 'aspas'); if (!junto_) { tirar(x, 'aspas'); W.splice(e.k, 1); } mud = 1; }
      } } while (mud);
  });
  function pzDepois(D, k) { for (var i = 0; i < D.length; i++) if (D[i].k > k) return D[i]; return null; }

  // "sua 'morte": aspa solta de sujeira
  par.forEach(function (g) { var W = g.w; W.forEach(function (x, k) { var w = x.w, a = W[k - 1]; if (w.nota || x.o.li || !/^['`´][a-zà-ÿ]{3,}[.,;:]?$/.test(w.t) || !a || !/[a-zà-ÿ]$/.test(a.w.t) || !dic.conhece(miolo(w.t)) || W.slice(k, k + 12).some(function (q) { return /[A-Za-zÀ-ÿ.,]['’´]$/.test(q.w.t); })) return; por(w, w.t.slice(1), 'aspas'); }); });

  // ── 7. Letra trocada ───────────────────────────────────────────────────────
  par.forEach(function (g) { if (g.ls[0].l.ca) return; var W = g.w; for (var k = 0; k < W.length; k++) { var x = W[k], w = x.w, a = W[k - 1], z = W[k + 1], hx = x.o.l.hx, n; if (w.nota || w.meiaR || x.o.li) continue; var at_ = a && !a.w.nota ? a.w.t : '', zt = z && !z.w.nota ? z.w.t : '', q = PONTA.exec(w.t), t = q[2], k_ = t.toLowerCase();
    // "este aco o e esta": risco de pé por cima de uma ou duas letras no meio da palavra
    if (z && z.o === x.o && !x.ini && /^[a-zà-ÿ]{3,}$/.test(w.t) && f(w.t) < -5.9 && /^[a-zà-ÿ]{1,3}[.,;:]?$/.test(zt) && z.w.b.x0 - w.b.x1 > hx * 1.1 && z.w.b.x0 - w.b.x1 < hx * 3) { var bur = buraco(w.t, miolo(zt)); if (bur) { por(w, bur + PONTA.exec(zt)[3], 'letra', true); w.b = Object.assign({}, w.b, { x1: z.w.b.x1 }); tirar(z, 'letra'); W.splice(k + 1, 1); continue; } }
    if (!/^[A-Za-zÀ-ÿ]{4,}$/.test(t) || x.fim && /-$/.test(w.t) || w.meiaR || (livro.get(k_) || 0) > 1) continue; var ul = !a && x.o.al ? x.o.al.p[x.o.al.p.length - 1] : null, comeca = !a ? !ul || !!ul.nota || /[.!?:]["”»)]*$/.test(ul.t) : /[.!?]["”»)]*$/.test(at_), nome = t[0] !== k_[0] && !comeca; if (nome || t === t.toUpperCase() && t.length > 1) continue;
    // "Fornaramse": o hífen do pronome sumiu na virada da linha
    if (PT && !dic.conhece(k_) && (n = /^(.{3,}(?:am|em|[aei]r|ou|eu|iu|ava|ia))(se|lhes?)$/.exec(k_)) && dic.conhece(miolo(at_ || 'de')) && dic.conhece(miolo(zt || 'de'))) { var vb = dic.conhece(n[1]) ? n[1] : /^f/.test(n[1]) && f('t' + n[1].slice(1)) > -5.5 ? 't' + n[1].slice(1) : ''; if (vb && vb.length > 4 && f(vb) > -5.6) { por(w, q[1] + comoEra(t, vb) + '-' + n[2] + q[3], 'letra', vb !== n[1]); continue; } }
    // "Serta o mesmo", no começo da frase: palavra rara a uma letra de uma muito comum
    if (comeca && t[0] !== k_[0] && f(k_) < -6.3 && w.c < 94 && PT) { n = umaLetra(k_); if (n && f(n) > -4.2 && f(n) - f(k_) > 2.4) { por(w, q[1] + comoEra(t, n) + q[3], 'letra', true); continue; } }
    // "upiversais" / "vaiversais": os dois leitores erram em volta da mesma palavra
    if (w.dv && !dic.conhece(k_) && k_.length > 6) { n = perto(k_, miolo(w.dv).toLowerCase()); if (n) { por(w, q[1] + comoEra(t, n) + q[3], 'letra', true); continue; } }
    // "efei- / toslocais": duas palavras comuns sem espaço
    if (PT && !dic.conhece(k_) && k_.length > 9 && !w.sim) { n = dic.separar(k_); if (n && f(n[0]) > -4.7 && f(n[1]) > -4.7 && n[0].length > 3 && n[1].length > 3 && !/^(?:mente|mento|mentos|mental|mentais|dade|dades|idade|listas?|istas?|ismos?|logia|grafia|ções|ação|ações)$/.test(n[1]) && n.join('') === k_) por(w, q[1] + comoEra(t, n[0]) + ' ' + n[1] + q[3], 'emenda', true); }
  } });
  // livro de antes de 2009: o trema some na leitura ("frequentemente" onde está impresso "freqüentemente"). Se o livro o usa, volta em todas as palavras que o levavam. Conferido na imagem em 24 de 24
  if (PT) { var comT = 0, semT = 0; var trema = []; LL.forEach(function (o) { if (o.li) return; o.l.p.forEach(function (w, i) { var q, k, a, ini, m; if (w.nota || w.it && w.c < 80 || !(q = PONTA.exec(w.t)) || !/[gq](?:ü|u|ii)[eiêéí]/i.test(k = q[2])) return; if (/[gq]ü/i.test(k)) { comT++; return; }
    a = !i && o.al && o.al.p[o.al.p.length - 1]; ini = a && /[a-zà-ÿ]-$/.test(a.t) ? miolo(a.t.slice(0, -1)) : ''; m = TREMA.exec((ini + k).toLowerCase()); if (!m || m.index + m[0].length <= ini.length) return; semT++; var fim = m.index + m[0].length - ini.length, le = /ii$/.test(m[0]) ? 2 : 1; if (fim - le < 1) return; trema.push([w, q[1] + k.slice(0, fim - le) + (k[fim - 1] === 'U' ? 'Ü' : 'ü') + k.slice(fim) + q[3]]); }); });
    if (comT > 1 && semT <= 2 * comT) trema.forEach(function (x) { por(x[0], x[1], 'trema'); }); }
  // "LÑA" num livro que escreve "LNA" em toda parte
  LL.forEach(function (o) { o.l.p.forEach(function (w) { var q, t, s1; if (w.nota || !(q = PONTA.exec(w.t)) || !/^[A-ZÀ-Þ]{2,6}$/.test(t = q[2]) || t === (s1 = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) || dic.conhece(t.toLowerCase()) || (livro.get(t.toLowerCase()) || 0) > 1 || (livro.get(s1.toLowerCase()) || 0) < 3) return; por(w, q[1] + s1 + q[3], 'livro'); }); });
  // "Kechane" num livro que diz "Keohane" quatro vezes, "tervas" / "terras", "socidl" / "social": palavra que não existe, vista uma vez só, e a uma troca de letra de uma que o livro
  // repete. O próprio livro é o gabarito. Fica como está quando os dois leitores leram igual (pode ser o impresso), em citação de outra língua e perto de pedaço de palavra partida. Com
  // a leitura segura (90 ou mais), só entre letras parecidas: "jural" e "infolding" existem, e não são "rural" e "unfolding"
  var REP = []; livro.forEach(function (n, k) { if (n > 2 && k.length > 4 && /^[a-zà-ÿ]+$/.test(k)) REP.push([k, n]); });
  LL.forEach(function (o) { if (o.l.ca) return; var P = o.l.p; P.forEach(function (w, i) { if (w.nota || w.sim || w.c >= 96 || w.meiaR || /-$/.test(w.t)) return; var q = PONTA.exec(w.t), t = q[2], k = t.toLowerCase(), n, a = i ? P[i - 1] : o.al && o.al.p[o.al.p.length - 1], z = P[i + 1] || o.dl && o.dl.p[0], p = 0, r = 0;
    if (!/^[A-Za-zÀ-ÿ]{5,}$/.test(t) || dic.conhece(k) || !inteira(a) || !inteira(z)) return;
    // "Wajâpi" / "Wajãpi", "Xacriabãs" / "Xacriabás": a mesma palavra com outro acento, que nenhum dicionário conhece. Vale o acento que o livro usa quatro vezes mais
    n = vizinhaDoLivro(k, REP); var ac = n && n.length === k.length && sem(k) === sem(n) && !dic.conhece(n) && Array.prototype.every.call(k, function (c, g) { return c === n[g] || sem(c) !== c && sem(n[g]) !== n[g]; }); if ((livro.get(k) || 0) > (ac ? livro.get(n) / 4 : 1)) return; if (!n || n.length < 5 || o.li && dic.conhece(n) || k.replace(/ü/g, 'u') === n || k.slice(1) === n || !dic.conhece(n) && !alta.get(n)) return;
    while (k[p] === n[p]) p++; while (r < k.length - p && r < n.length - p && k[k.length - 1 - r] === n[n.length - 1 - r]) r++; var x = k.slice(p, k.length - r), y = n.slice(p, n.length - r);
    if (!i && !p && k.length < 7 || x.length > y.length && !y && !/[iltjf]/.test(x) || !ac && sem(x) === sem(y) && w.c >= 80 || !ac && w.c >= 90 && x && y && !parecidas(t.slice(p, t.length - r), y)) return;
    var A = i && a && !a.nota && /[A-Za-zÀ-ÿ,;]$/.test(a.t), nome = t[0] !== k[0] && t !== t.toUpperCase(); if (nome && A && !alta.get(n)) return;
    por(w, q[1] + (t === t.toUpperCase() ? n.toUpperCase() : nome || !baixa_.get(n) ? n[0].toUpperCase() + n.slice(1) : n) + q[3], 'livro'); }); });
  // "leriados" / "feriados", "couselho" / "conselho", "honorárics" / "honorários", "dedara" / "declara": os dois leitores erram igual, porque as letras se parecem mesmo. Só palavra
  // que não existe, vista uma vez, com uma única troca dessas que dá palavra conhecida
  LL.forEach(function (o) { if (o.li || o.l.ca) return; var P = o.l.p; P.forEach(function (w, i) { var q, k, r = null, n = 0, a = i ? P[i - 1] : o.al && o.al.p[o.al.p.length - 1], z = P[i + 1] || o.dl && o.dl.p[0]; if (w.nota || w.it || w.meiaR || !(q = PONTA.exec(w.t)) || !/^[a-zà-ÿ]{5,}$/.test(k = q[2]) || (livro.get(k) || 0) > 1 || dic.conhece(k) || i === P.length - 1 && /-$/.test(w.t) || !a || !z || !inteira(a) || !inteira(z) || !i && !(o.l.b.y0 > o.al.b.y0 && o.l.b.y0 - o.al.b.y1 < o.l.hx * 2 && !/-$/.test(a.t))) return;   // primeira palavra da coluna ou da página pode ser a metade de "cida-dania"
    IGUAIS.forEach(function (p) { for (var j = 0; (j = k.indexOf(p[0], j)) >= 0; j++) { var c = k.slice(0, j) + p[1] + k.slice(j + p[0].length); if (c !== r && dic.conhece(c) && f(c) > -5.8) { r = c; n++; } } }); if (n === 1) por(w, q[1] + r + q[3], 'letra', true); }); });
  // "New zealand", "Thousand oaks", "Armand colin": minúscula onde o livro, no mesmo nome, escreve maiúscula. Só letra que é igual nos dois tamanhos (c, o, s, u, v, w, x, z)
  var duplas = new Map(); LL.forEach(function (o) { var a = null; o.l.p.forEach(function (w) { var t = w.nota ? '' : miolo(w.t); if (a && /^[A-ZÀ-Þ][a-zà-ÿ]+$/.test(a) && /^[A-Za-zÀ-ÿ][a-zà-ÿ]{2,}$/.test(t)) somar(duplas, a + ' ' + t); a = w.nota || /[.,;:!?)”"]$/.test(w.t) ? null : t; }); });
  LL.forEach(function (o) { o.l.p.forEach(function (w, i) { var a = i ? o.l.p[i - 1] : o.al && o.al.p[o.al.p.length - 1], q, g; if (!a || a.nota || w.nota || w.c >= 97 || !/[A-Za-zÀ-ÿ]$/.test(a.t) || !(q = PONTA.exec(w.t)) || q[1] || !/^[cosuvwxz][a-zà-ÿ]{3,}$/.test(q[2]) || (baixa_.get(q[2]) || 0) > Math.max(1, (alta.get(q[2]) || 0) / 6)) return; g = q[2][0].toUpperCase() + q[2].slice(1); if ((duplas.get(miolo(a.t) + ' ' + g) || 0) >= Math.max(2, 4 * ((duplas.get(miolo(a.t) + ' ' + q[2]) || 0) - (i ? 1 : 0)))) por(w, g + q[3], 'nome'); }); });
  // os dois leitores discordam e a leitura do segundo é a que faz sentido: "(Lijpharr," / "(Lijphart," que o livro escreve em outra parte; "163)," / "1(3),"; "18000." / "1$000.";
  // "p. 5759-53" / "p. 575-593"
  var certa = new Map(); LL.forEach(function (o) { o.l.p.forEach(function (w) { if (!w.nota && !w.dv && w.c >= 88 && !/-$/.test(w.t) && !w.meiaR) somar(certa, miolo(w.t).toLowerCase()); }); });   // lidas igual pelos dois
  // quantas vezes cada palavra aparece no livro, na leitura de um ou do outro: "Ahiquist" só aqui, "Ahlquist" também na bibliografia
  var apoio = new Map(); LL.forEach(function (o) { o.l.p.forEach(function (w) { if (w.nota) return; var x = miolo(w.t).toLowerCase(), y = w.dv && miolo(w.dv).toLowerCase(); if (x) somar(apoio, x); if (y && y !== x) somar(apoio, y); }); });
  LL.forEach(function (o) { if (o.l.ca) return; var P = o.l.p; P.forEach(function (w, i) { if (!w.dv || w.nota || w.meiaR || /[a-zà-ÿ]-$/.test(w.t)) return; var q = PONTA.exec(w.t), t = q[2], d = miolo(w.dv), k = t.toLowerCase(), dk = d.toLowerCase(), a = P[i - 1], z = P[i + 1], n;
    if (k !== dk && /^[A-Za-zÀ-ÿ'’-]{5,}$/.test(t) && /^[A-Za-zÀ-ÿ'’-]{5,}$/.test(d) && !dic.conhece(k) && apoio.get(k) === 1 && apoio.get(dk) > 1 && sem(k) !== sem(dk) && u.distancia(k, dk, 9) <= 1 && (dic.conhece(dk) || apoio.get(dk) > 2 || !((n = dic.vizinho(dk)) && n !== k))) { por(w, q[1] + (t === t.toUpperCase() ? d.toUpperCase() : /[a-zà-ÿ][A-ZÀ-Þ]/.test(d) ? dic.comoEra(t, dk) : d) + q[3], 'livro'); return; }
    if (/^[A-Za-zÀ-ÿ]{4,}$/.test(t) && /^[A-Za-zÀ-ÿ]{4,}$/.test(d)) { if (k !== dk && !dic.conhece(k) && (livro.get(k) || 0) < 2 && (certa.get(dk) || 0) > 0 && sem(k) !== sem(dk) && !dic.conhece(dk) && u.distancia(k, dk, 9) <= 2) por(w, q[1] + d + q[3], 'livro'); return; }
    if (!/\d/.test(w.dv)) { if (/^6$/.test(t) && d === 'é' && a && !a.nota && /^[a-zà-ÿ]{2,}$/.test(a.t) && z && /^[a-zà-ÿ]/.test(z.t)) por(w, 'é' + q[3], 'numero'); return; }
    if ((n = /^(\d{1,4}\(\d{1,3}\))[.,:;]*$/.exec(w.dv)) && (/^\d{2,6}\)[.,:;]*$/.test(w.t) && u.distancia(w.t.replace(/[^\d)]/g, ''), n[1], 9) <= 1)) { por(w, n[1] + /[.,:;]*$/.exec(w.t)[0], 'numero'); return; }
    if ((n = /^\W?(\d{1,3})\$(\d{3})\W*$/.exec(w.dv)) && new RegExp('^' + n[1] + '[85S3]' + n[2] + '$').test(t)) { por(w, q[1] + n[1] + '$' + n[2] + q[3], 'numero'); return; }
    if (/^\$\d{4}/.test(w.t) && w.dv === 'S' + w.t.slice(1)) { por(w, w.dv, 'numero'); return; }
    // páginas de artigo: "p. 5759-53" / "575-593"; "63-976" / "963-97" são 963-976. Vale a combinação dos dois que dá uma faixa possível, sem perder algarismo
    if (faixa(t) && t.split(/[-–]/)[0].length === t.split(/[-–]/)[1].length || !(/^\d{1,4}[-–]\d{0,4}$/.test(t) || a && /^\(?(?:pp?|págs?|fls?)\.?$/i.test(a.t) && /^\d{5,7}$/.test(t)) || !/^\d{1,4}[-–]\d{0,4}$/.test(d)) return;
    var A = t.split(/[-–]/), B = d.split(/[-–]/), m = ''; [A[0], B[0]].forEach(function (x) { if (A[0].length < 4 && x.length < A[0].length) return; [A[1] || '', B[1]].forEach(function (y) { var c = x + '-' + y; if (x.length === y.length && c.length > 4 && faixa(c) && c.length > m.length && u.distancia(t, c, 9) <= 2 && u.distancia(d.replace('–', '-'), c, 9) <= 2) m = c; }); });
    if (m && m.length >= t.length) por(w, q[1].replace(A[0].length < m.indexOf('-') ? /[-§]/ : '-', '') + m + q[3].replace(/^[-–]/, ''), 'numero'); }); });
  function faixa(t) { var m = /^(\d{1,4})[-–](\d{1,4})$/.exec(t), b; if (!m) return false; b = m[2].length < m[1].length ? m[1].slice(0, m[1].length - m[2].length) + m[2] : m[2]; return +b > +m[1] && b - m[1] < 300; }   // "575-593", "160-85"
  function parecidas(x, y) { return [x + y, y + x, x.toLowerCase() + y, y + x.toLowerCase()].some(function (p) { return SEMELHANTE.indexOf(' ' + p + ' ') >= 0; }); }
  function inteira(w) { if (!w || w.nota) return true; var m = miolo(w.t); return !/-$/.test(w.t) && (!/^[a-zà-ÿ]{2,}$/.test(m) || dic.conhece(m) || (livro.get(m) || 0) > 1); }
  function buraco(a, b) { var ABC = 'aeiourstnlmcdpvbgfhjzqxçãõáéíóúâêô'.split(''), best = null, bf = -4.6, seg = -99; function v(c) { var y = f(c); if (y > bf) { seg = best ? bf : seg; bf = y; best = c; } else if (y > seg) seg = y; } ABC.forEach(function (c) { v(a + c + b); ABC.forEach(function (d) { v(a + c + d + b); }); }); return best && bf - seg > 0.8 ? best : null; }
  function umaLetra(w) { var best = null, bf = -9, seg = -99; CONFUNDE.forEach(function (c) { [c, c[1] + c[0]].forEach(function (p) { for (var i = c === 'cs' ? 0 : -1; (i = w.indexOf(p[0], i + 1)) >= 0;) { var q = w.slice(0, i) + p[1] + w.slice(i + 1), y = f(q); if (q === best) continue; if (y > bf) { seg = bf; bf = y; best = q; } else if (y > seg) seg = y; } }); }); return best && bf - seg > 0.6 ? best : null; }
  function perto(w, d) { var ABC = 'aeiourstnlmcdpvbgfhjzqxçãõáéíóúâêô'.split(''), best = null, bf = -6.2, seg = -99; function v(c) { if (u.distancia(sem(c), sem(d), 9) > 3) return; var y = f(c); if (y > bf) { seg = best ? bf : seg; bf = y; best = c; } else if (y > seg) seg = y; } for (var i = 0; i < w.length; i++) { ABC.forEach(function (c) { if (c !== w[i] && (CONFUNDE.indexOf(w[i] + c) >= 0 || CONFUNDE.indexOf(c + w[i]) >= 0)) v(w.slice(0, i) + c + w.slice(i + 1)); }); } return best && bf - seg > 0.8 ? best : null; }

  // ── 8. Ponto final que sumiu ───────────────────────────────────────────────
  par.forEach(function (g, gi) { if (g.ls.length < 3 || g.ls.slice(0, -1).some(function (q) { return q.l.n < 35; }) || g.ls[g.ls.length - 1].l.p.length < 2 && !(g.ls.length > 3 && /^[a-zà-ÿ]{5,}$/.test(g.ls[g.ls.length - 1].l.p[0].t) && dic.conhece(g.ls[g.ls.length - 1].l.p[0].t)) || g.ls[0].l.ca || g.ls[0].l.tit || !g.ls[0].corpo) return; var d = par[gi + 1], x = g.w[g.w.length - 1], o = g.ls[g.ls.length - 1]; if (!d || x.w.nota || !/^[a-zà-ÿ]{3,}[”’"]?$/.test(x.w.t) || LIGA_.test(x.w.t)) return; var y = d.ls[0]; if (y.pg !== o.pg || !y.corpo || y.l.ca || y.l.tit || y.l.b.y0 - o.l.b.y0 > o.l.hx * 4.5) return;
    if ((o.dirCol - o.l.b.x1 > o.l.hx * 3 || y.l.b.x0 - o.l.b.x0 > o.l.hx * 2.5 && y.l.b.x0 - o.l.b.x0 < o.l.hx * 7 && y.pg === o.pg && y.l.b.y0 - o.l.b.y0 < o.l.hx * 3.5 && g.ls.slice(1).every(function (q) { return Math.abs(q.l.b.x0 - o.l.b.x0) < o.l.hx; })) && /^[“"‘]?[A-ZÀ-Þ][a-zà-ÿ]*$/.test(y.l.p[0].t) && y.l.b.x1 > o.dirCol - o.l.hx * 2) por(x.w, x.w.t + '.', 'pontuacao'); });

  // "…deixamos de ser modernos / Damos o nome": a linha de baixo tem recuo de parágrafo e a seguinte volta à margem; o ponto do fim se perdeu
  LL.forEach(function (o) { var P = o.l.p, w = P[P.length - 1], y = o.de && porLinha.get(o.de), z = y && y.de && porLinha.get(y.de), a = o.an && porLinha.get(o.an), hx = o.l.hx; if (!y || !z || !a || w.nota || !/^[a-zà-ÿ]{4,}[”’]?$/.test(w.t) || LIGA_.test(w.t) || !dic.conhece(miolo(w.t))) return;
    if (![a, o, y, z].every(function (q) { return q.corpo && !q.l.ca && !q.l.tit && !q.li && q.l.p.length > 5; })) return; var x = o.l.b.x0, rec = y.l.b.x0 - x;
    if (rec > hx * 2.5 && rec < hx * 7 && Math.abs(z.l.b.x0 - x) < hx * 0.6 && Math.abs(a.l.b.x0 - x) < hx * 0.6 && /^[A-ZÀ-Þ][a-zà-ÿ]+$/.test(y.l.p[0].t) && /^[a-zà-ÿ]/.test((y.l.p[1] || {}).t || '') && z.l.b.y0 - y.l.b.y0 < hx * 4 && y.l.b.y0 - o.l.b.y0 < hx * 4) por(w, w.t + '.', 'pontuacao'); });

  // "ao Deus Íntimo": o "í" com acento alto lido como maiúsculo no meio da frase; "Le Mon de": nome partido
  LL.forEach(function (o) { if (o.l.ca || o.l.tit) return; o.l.p.forEach(function (w, i) { if (w.nota) return; var a = i ? o.l.p[i - 1] : o.al && o.al.p[o.al.p.length - 1], z = o.l.p[i + 1];
    if (a && !a.nota && /[a-zà-ÿ,;]$/.test(a.t) && /^Í[a-zà-ÿ]{3,}[.,;:)”]*$/.test(w.t) && !/^Í(?:ndi|ndo|tac|ris|tal|car|on|ber|sis)/.test(w.t) && dic.conhece(miolo(w.t).toLowerCase())) por(w, 'í' + w.t.slice(1), 'maiuscula', true);
    if (w.t === 'Mon' && a && a.t === 'Le' && z && /^de[.,;:”"]*$/.test(z.t)) { por(w, 'Monde' + z.t.slice(2), 'emenda'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); o.l.p.splice(i + 1, 1); }
    else if (w.t === 'Mon' && a && a.t === 'Le' && !z && o.dl && /^de[.,;:”"]*$/.test(o.dl.p[0].t) && o.dl.p.length > 1) { por(w, 'Mon-', 'emenda'); }
    if (w.t === '(' && z && !z.nota && /^\d{4}[a-z]?\)/.test(z.t)) { por(w, '(' + z.t, 'emenda'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); o.l.p.splice(i + 1, 1); } }); });

  // ── 8c. Letra solta, endereço de internet, "et al.", palavra partida ─────────
  // A altura da mancha diz o que a letra de uma só palavra é. ANTES: "e" por "é", "à" por "a", "o" por "O" no começo da frase ficavam. AGORA: compara com a altura das outras letras da mesma página
  // (0 = altura do "x"; 1 = altura do "l" e da maiúscula)
  var medida = new Map();
  pgs.forEach(function (pg) { var B = [], C = []; pg.l.forEach(function (l) { if (l.hx && Math.abs(l.hx / (pg.hx * pg.esc) - 1) < 0.12) l.p.forEach(function (w) { if (w.nota || !w.b) return; var h = (w.b.y1 - w.b.y0) / l.hx; if (h > 3) return; if (/^[acemnorsuvwxz]+$/.test(w.t)) B.push(h); else if (/^[A-ZÇ]?[acemnorsuvwxzbdfhklt]*[bdfhkl][acemnorsuvwxzbdfhklt]*$|^[AEOMNDCBFHLRSTUV]$/.test(w.t)) C.push(h); }); });
    function meio(v) { return v.sort(function (a, b) { return a - b; })[v.length >> 1]; } if (B.length >= 20 && C.length >= 20) { var b = meio(B), c = meio(C); if (c - b > 0.2) medida.set(pg, [b, c - b]); } });
  function alto(o, w) { var m = medida.get(o.pg); return m && o.corpo && w.b ? ((w.b.y1 - w.b.y0) / o.l.hx - m[0]) / m[1] : null; }
  function abreFrase(a) { return a && !a.nota && /[a-zà-ÿ0-9)”"’][.!?]["”’)]*$/.test(a.t) && !/^(?:p|pp|n|v|vol|art|arts|ed|cf|op|cit|al|etc|sr|sra|dr|dra|prof|fl|fls|cap|séc|sec|inc|par|min|rel|ex|id|ibid|obs|fig|tab|trad|org|coord|jr|st|ss|mr|mrs|vs|no|nos|i\.e|e\.g)\.$/i.test(miolo(a.t) + '.'); }
  // só vale onde a caixa da letra leva o acento junto. Na máquina de escrever ele fica solto, longe da letra ("pertence à pessoa" virava "a pessoa"): texto em que o "i" ocupa o mesmo que o "m" não entra (medido na folha; se ela tem pouco texto, no documento)
  var FI = [], LA = [], maq = new Map(); if (PT) LL.forEach(function (o) { o.l.p.forEach(function (w) { if (w.nota || !w.b || !/^[a-zà-ÿ]{5,}$/.test(w.t)) return; var e = w.t.replace(/[^iltfjrí]/g, '').length / w.t.length, v = (w.b.x1 - w.b.x0) / w.t.length / o.l.hx; if (!maq.has(o.pg)) maq.set(o.pg, [[], []]); if (e >= 0.45) { FI.push(v); maq.get(o.pg)[0].push(v); } else if (e <= 0.2 && /m/.test(w.t)) { LA.push(v); maq.get(o.pg)[1].push(v); } }); });
  function metade(v) { return v.sort(function (a, b) { return a - b; })[v.length >> 1]; } function estreita(a, n) { return a[0].length > n && a[1].length > n && metade(a[0]) / metade(a[1]) < 0.88; }
  var tudoImpresso = estreita([FI, LA], 5); function impresso(pg) { var a = maq.get(pg); return a && a[0].length > 2 && a[1].length > 2 ? estreita(a, 2) : tudoImpresso; }
  var comAc = 0, semAc = 0; if (PT) LL.forEach(function (o) { o.l.p.forEach(function (w) { if (w.nota || !/^[éà]$/.test(w.t)) return; var r = alto(o, w); if (r != null) { if (r > 0.45) comAc++; else semAc++; } }); });
  if (PT) LL.forEach(function (o) { if (o.li || o.l.ca || o.l.tit) return; o.l.p.forEach(function (w, i) { if (w.nota || w.meiaR || !/^[aeoàéE]$/.test(w.t)) return; var r = alto(o, w), a = i ? o.l.p[i - 1] : o.al && o.al.p[o.al.p.length - 1], z = o.l.p[i + 1] || o.dl && o.dl.p[0]; if (r == null || !a || a.nota || !z || z.nota || !/^[A-Za-zÀ-ÿ“"]/.test(z.t)) return;
    if (/^[éà]$/.test(w.t) && r <= 0.1 && w.c <= 92 && !w.sim && !w.t1 && impresso(o.pg) && comAc >= semAc * 3) return por(w, w.t === 'é' ? 'e' : 'a', 'altura');
    if (/^[oa]$/.test(w.t) && r > 0.5 && r < 1.5 && abreFrase(a) && /^[a-zà-ÿ]/.test(z.t)) return por(w, w.t.toUpperCase(), 'altura');
    if (w.t === 'E' && r > 1.5 && r < 2.6 && abreFrase(a) && w.b.x1 - w.b.x0 < o.l.hx * 1.8) return por(w, 'É', 'altura');
    if (/^[ea]$/.test(w.t) && r > 0.6 && r < 1.45 && !abreFrase(a)) marca(w, 'altura', w.t === 'e' ? 'é' : 'à'); }); });

  // endereço: "hups://", "doi. org/10.", "uploads/2017 cervi mq_vol1.pdf>": dentro dele não há espaço nem palavra do dicionário
  function endereco(t) { return /:\/\/|^[<(\["“]*(?:www\.|(?:dx\.)?doi\.org|doi:?10\.)/i.test(t); }
  LL.forEach(function (o) { var P = o.l.p; for (var i = 0; i < P.length; i++) { var w = P[i], z, m; if (w.nota) continue;
    if (w.antesDic && w.t !== w.antesDic && endereco(w.antesDic) && !/^\W*h[a-z]*:\/\/$/i.test(w.antesDic)) por(w, w.antesDic, 'endereco');   // ANTES: "https://emergenciaindigena." virava "https://emergência indígena."
    if ((m = /^([<(\[“"]*)(h[a-z]{2,6})(?:[:;.]{1,2}\/\/|:\/)(?=[a-z0-9])/i.exec(w.t)) && !/^https?:\/\/[a-z0-9]/i.test(w.t.slice(m[1].length))) por(w, m[1] + (/s$/i.test(m[2]) ? 'https' : 'http') + '://' + w.t.slice(m[0].length), 'endereco');
    if (!endereco(w.t)) continue; var aberto = /^[(\[“"]*</.test(w.t);
    for (var g = 0; g < 8 && (z = P[i + 1]) && !/[>),;]$/.test(w.t); g++) {
      // o último número do endereço, encostado e um pouco acima, tomado por chamada de nota: "…/S1049096511001429" perdia o 9
      if (z.nota) { if (z.comeco || z.t !== '?' || !/^\d{1,2}$/.test(z.antes || '') || !/\d$/.test(w.t) || z.b.x0 - w.b.x1 > o.l.hx * 0.3) break; por(w, w.t + z.antes, 'endereco'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); P.splice(i + 1, 1); continue; }
      var vao = (z.b.x0 - w.b.x1) / o.l.hx, sim = /[\/_=&?]|[a-z0-9]\.[a-z0-9]|\d{5,}/i.test(z.t) && !/^https?:|^www\./i.test(z.t), fecha = aberto && P.slice(i + 1, i + 7).some(function (q) { return />[.,;)]*$/.test(q.t); }), cola = '';
      if (!/^[a-z0-9_\/=&?%~.-]/i.test(z.t) || /^(?:1[5-9]|20)\d\d[.,;)]*$/.test(z.t) && !fecha) break;
      if (/\bwww$/i.test(w.t) || /[a-z]$/i.test(w.t) && /^(?:org|com|gov|edu|net|html?|pdf|php)\b/.test(z.t)) cola = '.'; else if (fecha) cola = /[a-z0-9]$/i.test(w.t) && /^[a-z0-9]/i.test(z.t) && !(/\d$/.test(w.t) && /^\d/.test(z.t)) ? '_' : '';
      if (cola !== '.' && !fecha && !(sim && /^[a-z0-9_\/=&?]/.test(z.t) && vao < 1.6 || /[a-z0-9][.\/_=-]$/i.test(w.t) && /^(?:org|com|gov|edu|net|php|html?|pdf|br|asp|aspx)\b/.test(z.t) && vao < 1.6 || /\d$/.test(w.t) && /doi|10\.\d{4}/.test(w.t) && /^\d[\d.\/-]*[>.,;)]*$/.test(z.t) && vao < 0.9)) break;
      por(w, w.t + cola + z.t, 'endereco'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); if (w.f && z.f) w.f = [w.f[0], Math.min(w.f[1], z.f[1]), z.f[2], Math.max(w.f[3], z.f[3])]; P.splice(i + 1, 1); }
    // o endereço que continua na linha de baixo
    z = o.dl && o.dl.p[0]; if (i === P.length - 1 && z && !z.nota && o.dl.p.length > 1 && !/[>),;]$/.test(w.t) && /^[a-z0-9]/.test(z.t) && !/^(?:1[5-9]|20)\d\d[.,;)]*$/.test(z.t) && !/^https?:|^www\./.test(z.t) && (/[a-z0-9][\/_=&?][a-z0-9]|^[a-z0-9-]+\.[a-z0-9]|^\d{5,}/.test(z.t) || /[\/_=]$/.test(w.t) && !dic.conhece(miolo(z.t)))) { por(w, w.t + z.t, 'endereco'); u.tirarPrimeira(o.dl); }
  } });

  // "(lowa", "lthaca": I maiúsculo lido como l. "er al.", "et a/.": et al. "off=shore". "40'%". "pré- Constituinte"
  LL.forEach(function (o) { var P = o.l.p; for (var i = 0; i < P.length; i++) { var w = P[i], a = i ? P[i - 1] : o.al && o.al.p[o.al.p.length - 1], z = P[i + 1] || o.dl && o.dl.p[0], m; if (w.nota || endereco(w.t)) continue;
    if ((m = /^([“"‘(\[]?)l([a-zà-ÿ]{3,})([.,;:)”"’\]]*)$/.exec(w.t)) && !(i === 0 && a && /-$/.test(a.t)) && !(i === P.length - 1 && /-$/.test(w.t)) && !dic.conhece('l' + m[2]) && dic.conhece('i' + m[2])) por(w, m[1] + 'I' + m[2] + m[3], 'letra');
    if (a && !a.nota && z && !z.nota && /^(?:er|es|ct|el|ef|cr|eb|er,|et,)$/.test(w.t) && /^(?:al\/?[.,]|4[\/l1]\.|a[\/|!1]\.)[.,;:)]*$/.test(z.t) && /^[“"(]?[A-ZÀ-Þ]/.test(a.t)) por(w, 'et', 'letra');
    if (a && a.t === 'et' && (m = /^(?:a[\/|!1Iifí]|4[\/l1]|aí|a1|ul|ol|e[l1]|a[l1I][!|\/1])\.?([,;:)]*[.,;:]?)$/.exec(w.t))) por(w, 'al.' + (m[1] === '.' ? '' : m[1]), 'letra');
    if (/^[“"(]?[A-Za-zÀ-ÿ]{2,}=[A-Za-zÀ-ÿ]{2,}[.,;:)”"]*$/.test(w.t) && dic.conhece(miolo(w.t).split('=')[0].toLowerCase())) por(w, w.t.replace('=', '-'), 'letra');
    if (/^[(“"]?\d+(?:,\d+)?[’'‘"”°*]%[.,;:)”"]*$/.test(w.t)) por(w, w.t.replace(/[’'‘"”°*]%/, '%'), 'letra');
    if (/^[“"(‘]?(?:pré|pós|pró|anti|contra|auto|ex|não|sub|vice|recém|bem|mal|semi|neo|inter|intra|infra|ultra|sócio|socio|pan|co|re|pre|post|non|self|co|cross)-$/i.test(w.t) && P[i + 1] && !z.nota && /^[A-Za-zÀ-ÿ]{3,}/.test(z.t) && !/^(?:e|ou|and|or|y|et)$/.test(z.t)) { por(w, w.t + z.t, 'emenda'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); P.splice(i + 1, 1); }
    // português: "c" sozinho no meio da frase é "e"
    if (PT && !o.li && w.t === 'c' && a && !a.nota && z && !z.nota && (/^e/.test(w.dv || '') || /^[“"‘’(]?[A-Za-zÀ-ÿ]{2,}[,”"’)]*$|[a-z\d]\)$/.test(a.t)) && /^[“"(]?[A-Za-zÀ-ÿ]{2,}/.test(z.t) && !/^(?:item|itens|letra|letras|alínea|inciso|classe|tipo|grupo|vitamina|turma|nota|hepatite|linguagem|plano|categoria|variável|valor|ponto|nível|parte|fase|caso|opção|curva|quadro|figura|ou)$/i.test(miolo(a.t)) && !P.some(function (q) { return /^[a-d]\)|^[abd][,;]?$/.test(q.t) && q.t !== 'a'; })) por(w, 'e', 'letra');
  } });
  // "AQUISI ÃO": o "ç" que falta, em maiúsculas
  if (PT) LL.forEach(function (o) { var P = o.l.p; for (var i = P.length - 1; i > 0; i--) { var a = P[i - 1], w = P[i], n = /^(ÃO|ÕES)([.,;:)”"]*)$/.exec(w.t); if (n && !a.nota && !w.nota && /^[“"(]?[A-ZÀ-Þ]{2,}$/.test(a.t) && f((miolo(a.t) + 'Ç' + n[1]).toLowerCase()) > -6.2) { por(a, a.t + 'Ç' + n[1] + n[2], 'emenda'); a.b = Object.assign({}, a.b, { x1: w.b.x1 }); P.splice(i, 1); } } });
  // "prino / meiro": o hífen do fim da linha lido como letra. A linha de baixo começa com um pedaço que não existe, e os dois juntos formam palavra conhecida
  LL.forEach(function (o) { var P = o.l.p, w = P[P.length - 1], z = o.dl && o.dl.p[0], q = w && PONTA.exec(w.t), b = z && PONTA.exec(z.t); if (!b || w.nota || z.nota || b[1] || q[3] || !/^[a-zà-ÿ]{3,}$/.test(b[2]) || !/^[A-Za-zÀ-ÿ]{3,}$/.test(q[2]) || dic.conhece(b[2]) || dic.conhece(q[2].toLowerCase()) && f(q[2].toLowerCase()) > -6 || (livro.get(b[2]) || 0) > 1) return;
    for (var c = 1; c < 3 && q[2].length - c >= 2; c++) { var p1 = q[2].slice(0, -c), j = (p1 + b[2]).toLowerCase(); if (f(j) > -6.2) { por(w, q[1] + p1 + '-', 'emenda'); return; } } });
  // "políticas⁵ Grosseiramente": o ponto que a chamada de nota engoliu
  LL.forEach(function (o) { if (o.l.ca || o.l.tit || !o.corpo) return; var P = o.l.p; for (var i = 0; i < P.length - 2; i++) { var w = P[i], n = P[i + 1], z = P[i + 2], k; if (w.nota || !n.nota || n.comeco || !z || z.nota || !/^[a-zà-ÿ]{4,}$/.test(w.t) || LIGA_.test(w.t) || !/^[A-ZÀ-Þ][a-zà-ÿ]*$/.test(z.t)) continue; k = z.t.toLowerCase(); if (f(k) > -5.3 && ((baixa_.get(k) || 0) >= (alta.get(k) || 0) || LIGA_.test(k)) && !ORGAO.test(k)) por(w, w.t + '.', 'pontuacao'); } });

  // ── 8d. Lei e número: "$ 1º", "8 3º", "$$ 19" (o "º" da máquina de escrever parece um 9), "n” 2", "Lei n2 6.001", "3º Secção" ──
  if (PT) LL.forEach(function (o) { if (o.li) return; var P = o.l.p; for (var i = 0; i < P.length; i++) { var w = P[i], a = i ? P[i - 1] : o.al && o.al.p[o.al.p.length - 1], z = P[i + 1], m, n; if (w.nota) continue; var at_ = a && !a.nota ? a.t : '', zt = z && !z.nota ? z.t : '';
    if ((m = /^([“"(]?)[S5]S$/.exec(w.t)) && /^\d{1,2}[º°]?[.,;:)”"]*$/.test(zt) && /\d,?$|^(?:e|os?|dos)$/.test(at_)) { por(w, m[1] + '§§', 'lei'); w.sus = null; }   // "art. 231, SS 1º e 6º"
    if ((m = /^([“"(]?)(\$\$?|[8Ss5]|&)$/.exec(w.t)) && (n = /^(\d{1,2})([º°]?)[.,;:)”"]*$/.exec(zt))) { var lei = /^(?:n?[oa]s?|d[oa]s?|aos?|e|pelos?|seus?|c\/c|arts?\.?|inciso|caput,?)$/i.test(at_) || /\d[ºª°)]?,$/.test(at_);
      if (m[2][0] === '$' ? n[2] || lei || !at_ : lei && (n[2] || /^\d9/.test(zt))) { por(w, m[1] + (m[2].length > 1 ? '§§' : '§'), 'lei'); w.sus = null; } }
    if (/§$/.test(at_) && (m = /^([1-9])9([º°]?)([.,;:)”"]*)$/.exec(w.t)) && (m[2] || !impresso(o.pg)) || /^\(?arts?\.?$/i.test(at_) && (m = /^([1-9])9([º°])([.,;:)”"]*)$/.exec(w.t))) por(w, m[1] + 'º' + m[3], 'lei');
    if (w.t === 'quo' && !/^(?:statu|status|sine|quid|a)$/i.test(miolo(at_))) por(w, 'que', 'letra');
    if ((m = /^([“"(]?[nN])[”"“’'*?&92]$/.exec(w.t)) && /^\d[\d.,;)-]*$/.test(zt)) por(w, m[1] + 'º', 'lei');
    if ((m = /^([“"(]?\d{1,3})[º°]([)”"]*)$/.exec(w.t)) && !/^\(.*\)$/.test(w.t) && !/^(?:§+|arts?\.?|n\.?)$/i.test(at_) && /^(?:[a-zà-ÿ]{2,}(?:[çs][ãa]o|[çs](?:ões|oes)|dades?)|secç\S+|seç\S+|sess\S+|varas?|turmas?|classes?|séries?|series?|partes?|etapas?|fases?|garantias?|directorias?|diretorias?|câmaras?|camaras?|promotorias?|procuradorias?|curadorias?|zonas?|delegacias?|companhias?|instâncias?|instancias?|vias?|feiras?|páginas?|folhas?|linhas?|colunas?|categorias?|entrâncias?|circunscriç\S+|eds?|aulas?|guerras?|repúblicas?|semanas?|jornadas?|vez)\b/i.test(zt) && !/^(?:cora|escriv|cart|quinh|cida|ma[çc]|cap)/i.test(zt)) por(w, m[1] + 'ª' + m[2], 'lei');
  } });

  // ── 8b. Aspa que só pode ser sujeira ───────────────────────────────────────
  // ANTES: "jun. ‘2020.", "Littlefield, ’2010", "LAZARSFELD, P’.", "et al/." iam para o texto. AGORA: ano de quatro números não leva aspa simples, inicial de nome também não
  var soltas = new Map();
  LL.forEach(function (o) { var P = o.l.p; P.forEach(function (w, i) { if (w.nota) return; var a = i ? P[i - 1] : o.al && o.al.p[o.al.p.length - 1], m;
    if (!i && a && !a.nota && /[a-zà-ÿ]-$/.test(a.t) && /^[“”"‘’']$/.test(w.t) && P[1] && /^[a-zà-ÿ]/.test(P[1].t)) { por(w, '', 'aspas'); P.splice(0, 1); w = P[0]; }   // "proli- / “ feração"
    if (w.dv && /^\(\d{1,3}[a-z]?\)[.,;:]?$/.test(w.t) && /^\((?:1[5-9]|20)\d\d[a-z]?\)[.,;:]?$/.test(w.dv) && a && /[A-Za-zÀ-ÿ][.,)]*$/.test(a.t)) { por(w, w.dv, 'letra', true); return; }   // "SERRES M. (199)", e o outro leitor leu "(1989a)"
    if ((m = /^[‘’'"](\d{4}[a-z]?[.,;:]?)$/.exec(w.t)) && (/^(?:1[5-9]|20)/.test(m[1])) && !P.slice(i).concat(o.dl ? o.dl.p : []).some(function (q) { return /[’'"”][.,;:]?$/.test(q.t); })) { por(w, m[1], 'aspas'); soltas.set(o.pg, (soltas.get(o.pg) || 0) + 1); }
    else if (a && (m = /^([A-ZÀ-Þ])[’'‘](\.[;,]?|[.,;])$/.exec(w.t)) && /^[“"(]?[A-ZÀ-Þ][A-ZÀ-Þ'’-]{2,},$|^[A-ZÀ-Þ]\.$/.test(a.t)) por(w, m[1] + (m[2][0] === '.' ? m[2] : '.' + (m[2] === ',' ? '' : m[2])), 'aspas');
    else if (a && /^\(?et$/.test(a.t) && (m = /^a[l1I!][\/!|l1I]?\.*([,;:)]?[)]?[.,;:]?)$/.exec(w.t)) && !/^al\.?[,;:)]*$/.test(w.t)) por(w, 'al.' + m[1].replace(/^\./, ''), 'letra'); }); });

  // página suja, com três anos assim ou mais: "em: ‘20 jun.", "‘p. ‘24", "Press’, 2000" são a mesma sujeira
  LL.forEach(function (o) { if ((soltas.get(o.pg) || 0) < 3) return; var P = o.l.p; P.forEach(function (w, i) { if (w.nota) return; var m, prox = P.slice(i, i + 12).concat(o.dl ? o.dl.p.slice(0, 6) : []), ant = (o.al ? o.al.p.slice(-6) : []).concat(P.slice(Math.max(0, i - 12), i + 1));
    if ((m = /^(\(?)[‘’'](\d{1,3}[.,;:)]?|[a-z]\.|[A-Za-zÀ-ÿ]{3,}[.,;:]?)$/.exec(w.t)) && !prox.some(function (q) { return /[A-Za-zÀ-ÿ\d.,!?][’'][.,;:)]?$/.test(q.t); })) por(w, m[1] + m[2], 'aspas');
    else if ((m = /^([A-Za-zÀ-ÿ]{3,})[’'‘]([.,;:]?)$/.exec(w.t)) && !/s$/.test(m[1]) && !ant.some(function (q) { return /^\(?[‘’'“]/.test(q.t); })) por(w, m[1] + m[2], 'aspas'); }); });

  // ── 9. Lista de referências e página de créditos ───────────────────────────
  // ANTES: "MAYER À. (1983)", "LYNCH M, (1985)", "PAvEL T.", "TuzIn D. F.", "STENGERS [. (1983)": o versalete e a inicial saíam errados, e risco ao lado do ano virava nota.
  // AGORA: na lista (vários itens na mesma margem, com autor e ano), vale o jeito que quase todos seguem
  var ANO = /^\(?(?:1[5-9]|20)\d\d[a-z]?\)?[.,;:]?$/, PG = new Map(); LL.forEach(function (o) { if (!PG.has(o.pg)) PG.set(o.pg, []); PG.get(o.pg).push(o); });
  PG.forEach(function (L, pg) {
    var hx = pg.hx * pg.esc, A = L.filter(function (o) { var P = o.l.p; if (P.length < 3 || !/^[A-ZÀ-Þ]/.test(P[0].t)) return false; var pa = P.slice(1, 9).findIndex(function (w) { return /^\(/.test(w.t); }); return pa >= 0 && P.slice(1, pa + 1).some(function (w) { return /^(?:[A-ZÀ-Þ]|\[|[A-Z]\.-?[A-Z])[.,]{1,2}$/.test(w.t); }) || /^[A-ZÀ-Þ'’-]{3,},$/.test(P[0].t); });
    if (A.length < 4) return; var x0 = A.map(function (o) { return o.l.b.x0; }).sort(function (a, b) { return a - b; })[A.length >> 1]; A = A.filter(function (o) { return Math.abs(o.l.b.x0 - x0) < hx * 1.5; });
    if (A.filter(function (o) { return o.l.p.concat(o.dl ? o.dl.p : []).some(function (w) { return ANO.test(w.t) || /(?:1[5-9]|20)\d\d/.test(w.t); }); }).length < Math.max(4, A.length * 0.6)) return;
    var caps = A.filter(function (o) { return /^[A-ZÀ-Þ][A-ZÀ-Þ'’.,-]+$/.test(o.l.p[0].t); }).length >= A.length * 0.6, y0 = Math.min.apply(null, A.map(function (o) { return o.l.b.y0; })) - hx, y1 = Math.max.apply(null, A.map(function (o) { return o.l.b.y1; })) + hx * 8, pe = {};
    L.forEach(function (o) { var w = o.l.p[0]; if (w.nota && w.comeco) pe[w.t] = 1; });
    A.forEach(function (o) { var P = o.l.p, k = P.slice(0, 14).findIndex(function (w) { return /^\((?:1[5-9]|20|orgs?|eds?|a$|coord|no$)/i.test(w.t); }), fim = k > 0 ? k : 1;
      for (var i = 0; i < fim; i++) { var w = P[i], m; if (w.nota) continue;
        if (i && (m = /^([ÀÁÂ]|\[|\]|[A-ZÀ-Þ])([.,]{1,2})$/.exec(w.t)) && k > 0) { var ini = /[ÀÁÂ]/.test(m[1]) ? 'A' : /[\[\]]/.test(m[1]) ? 'I' : m[1], pt = i === fim - 1 || m[2] === '..' ? '.' : m[2]; if (ini + pt !== w.t) por(w, ini + pt, 'autor'); continue; }
        if (caps && /^[A-ZÀ-Þa-z][A-Za-zÀ-ÿ'’-]+,?$/.test(w.t) && /[a-zà-ÿ]/.test(w.t) && !/^(?:e|et|de|da|do|dos|das|van|von|der|di|del|la|y|and|und)$/i.test(w.t) && (!i || k > 0 && P[i + 1] && /^[A-ZÀ-Þ\[][.,]/.test(P[i + 1].t)) && (i || k > 0 || /[a-zà-ÿ][A-ZÀ-Þ]/.test(w.t))) por(w, w.t.toUpperCase(), 'autor'); } });
    L.forEach(function (o) { if (o.l.b.y0 < y0 || o.l.b.y0 > y1) return; var P = o.l.p;
      for (var i = P.length - 1; i > 0; i--) if (P[i].nota && !P[i].comeco && !pe[P[i].t] && /\)[.,]?$/.test(P[i - 1].t)) { por(P[i], '', 'sujeira'); P.splice(i, 1); }
      P.forEach(function (w) { var q = /^(.*[a-zà-ÿ]?)ê((?:[sdrc]|gn|qu)es?)([.,;:”"’]*)$/.exec(w.t); if (q && !/r$/.test(q[1]) && !dic.conhece(miolo(w.t).toLowerCase())) por(w, q[1] + 'è' + q[2] + q[3], 'nome'); if (/\d\.\.$/.test(w.t)) por(w, w.t.slice(0, -1), 'pontuacao'); }); });
    // ANTES: "The_ Voice _of the Tambaran", "Statues" em letra normal no meio dos títulos em itálico. AGORA: se na lista o título depois do ano vai em itálico, vai inteiro, até a vírgula
    var tits = []; A.forEach(function (o) { var W = [], q = o; for (var n = 0; q && n < 5; n++) { W = W.concat(q.l.p.filter(function (w) { return !w.nota && w.t; })); q = q.dl ? porLinha.get(q.dl) : null; if (q && (A.indexOf(q) >= 0 || q.pg !== pg)) break; }
      var k = W.slice(0, 16).findIndex(function (w) { return ANO.test(w.t) && /\)/.test(w.t); }); if (k < 1 || !W[k + 1] || /^[“"‘(]/.test(W[k + 1].t)) return; W.forEach(function (w, i) { if (i > k + 1 && !w.it && W[i - 1].it && !/[“”"]/.test(w.t + W[i - 1].t) && (W[i + 1] && W[i + 1].it || W[i + 2] && W[i + 2].it && !/[,.;:“"]/.test(w.t + W[i + 1].t))) w.it = true; }); var f1 = W.slice(k + 1).findIndex(function (w) { return /[,][”"]?$/.test(w.t); }); if (f1 < 0 || f1 > 24) return; f1 += k + 1;
      var j = f1; while (j + 1 < W.length && j < f1 + 12 && W[j + 1].it) j++; tits.push({ w: W.slice(k + 1, j + 1), it: W.slice(k + 1, j + 1).filter(function (w) { return w.it; }).length }); });
    if (tits.length >= 5 && tits.filter(function (t) { return t.it > t.w.length * 0.5; }).length >= tits.length * 0.6) tits.forEach(function (t) { t.w.forEach(function (w) { if (w.t !== '—') w.it = true; }); });
    L.forEach(function (o) { var P = o.l.p, w = P[P.length - 1], a = P[P.length - 2]; if (a && !w.nota && /^[b-df-zç]$/.test(w.t) && !a.nota && /\.$/.test(a.t) && w.b.x0 - a.b.x1 > hx * 3) { por(w, '', 'sujeira'); P.pop(); } });
    pg.l = pg.l.filter(function (l) { return !(l.p.length === 1 && /^[A-Za-zÀ-ÿ]$/.test(l.p[0].t) && l.b.y0 > y0 && l.b.y0 < y1); });
  });
  // "Copyright & 1994", "modernes O 1991 Editions": o © lido como outra coisa
  PG.forEach(function (L) { if (!L.some(function (o) { return o.l.p.some(function (w) { return /^copyright/i.test(w.t); }); })) return;
    L.forEach(function (o) { var P = o.l.p; for (var i = 1; i < P.length - 1; i++) if (/^(?:&|O|0|Ó|Q|@|\(c\)|\(C\)|€|e|G)$/.test(P[i].t) && /^(?:19|20)\d\d\b/.test(P[i + 1].t) && (/^copyright/i.test(P[i - 1].t) || /^[O0Q@&]$/.test(P[i].t) && P[i + 2] && /^[A-ZÀ-Þ]/.test(P[i + 2].t))) por(P[i], '©', 'letra'); }); });
  // "editora13 4" (quadradinho impresso no meio) e, no resto do livro, "EDITORA 34": vale o número que o livro usa
  var NUMDE = new Map(); LL.forEach(function (o) { o.l.p.forEach(function (w, i) { var z = o.l.p[i + 1]; if (z && /^[A-Za-zÀ-ÿ]{5,}$/.test(w.t) && /^\d{2,3}$/.test(z.t)) NUMDE.set(w.t.toLowerCase(), z.t); }); });
  LL.forEach(function (o) { o.l.p.forEach(function (w, i) { var m = /^([A-Za-zÀ-ÿ]{5,})(\d{1,3})$/.exec(w.t), z = o.l.p[i + 1], n = m && NUMDE.get(m[1].toLowerCase()); if (n && z && /^\d{1,3}$/.test(z.t) && (m[2] + z.t).slice(-n.length) === n) { por(w, m[1], 'emenda'); por(z, n, 'emenda'); } }); });

  LL.forEach(function (o) { o.l.p.forEach(function (w) { delete w.meiaR; }); });

  // ANTES: "_as redes são_ ao mes- / _mo tempo reais_": o itálico falhava na ponta da linha e a palavra não voltava a juntar. AGORA: se há itálico dos dois lados, a ponta também é
  LL.forEach(function (o) { var P = o.l.p, w = P[P.length - 1], n = o.dl && o.dl.p, z = n && n[0]; if (!z || w.nota || z.nota || w.it && z.it || !/[A-Za-zÀ-ÿ]-$/.test(w.t) || !/^[a-zà-ÿ]/.test(z.t)) return;
    var a = P.slice(-4, -1).filter(function (q) { return q.it; }).length, b = n.slice(1, 4).filter(function (q) { return q.it; }).length;
    if (a && b) { w.it = z.it = true; for (var i = P.length - 2; i >= P.length - 4 && i >= 0 && !P[i].it; i--) if (P.slice(0, i).slice(-3).some(function (q) { return q.it; })) P[i].it = true; for (var j = 1; j < 4 && j < n.length && !n[j].it; j++) n[j].it = true; }
    else if (!w.it !== !z.it) w.it = z.it = z.it ? b > 0 : a > 0; });

  // ── 10. O que vai para a conferência ───────────────────────────────────────
  // ANTES: a lista de dúvidas só tinha as palavras em que os dois leitores discordaram. No Latour mostrou 4 dos 71 erros. AGORA: entram também as que o livro inteiro denuncia:
  // palavra que não existe e é uma conhecida sem uma letra ("legimitidade", "pespectiva"), ano com três números, aspas que abrem e não fecham, letra com número no meio
  // cada marca: w.sus = motivo, w.sug = sugestão
  function marca(w, motivo, sug) { if (w.sus || w.nota || w.dv) return; w.sus = motivo; w.sug = sug || ''; }
  LL.forEach(function (o) { if (o.li) return; var P = o.l.p; P.forEach(function (w, i) { if (w.nota || !w.t) return; var a = P[i - 1], z = P[i + 1], q = PONTA.exec(w.t), t = q[2], k = t.toLowerCase(), n;
    if (/^\(?(?:1\d\d|20\d|9\d\d)[a-z]?\)[.,;:]?$/.test(w.t) && a && /^[A-ZÀ-Þ][A-Za-zÀ-ÿ.’-]*[.,)]?$/.test(a.t)) return marca(w, 'ano');
    if (/^[A-Za-zÀ-ÿ]+\d+[A-Za-zÀ-ÿ]+$|^\d+[A-Za-zÀ-ÿ]{1,2}\d+$/.test(t) && !/\d(?:x|X|ª|º|a|o|h|m)\d|^\d+h\d+/.test(t) && (livro.get(k) || 0) < 2) return marca(w, 'estranha');
    if (i === P.length - 1 && /-$/.test(w.t) || !i && o.al && /-$/.test(o.al.p[o.al.p.length - 1].t)) return;
    if (/^[a-zà-ÿ]{7,}$/.test(t) && !w.it && (livro.get(k) || 0) < 4 && !dic.conhece(k) && (n = faltaLetra(k))) return marca(w, 'letra', q[1] + n + q[3]); }); });
  function faltaLetra(w) { var ABC = 'aeiourstnlmcdpvbgfhjzqxçãõáéíóúâêô'.split(''), best = null, bf = -6.05; function v(c) { var y = f(c); if (y > bf && dic.conhece(c)) { bf = y; best = c; } }
    for (var i = 1; i < w.length - 2; i++) { ABC.forEach(function (c) { v(w.slice(0, i) + c + w.slice(i)); }); for (var j = i + 1; j < Math.min(w.length - 1, i + 3); j++) if (w[i] !== w[j]) v(w.slice(0, i) + w[j] + w.slice(i + 1, j) + w[i] + w.slice(j + 1)); } return best; }
  par.forEach(function (g) { if (g.w.length < 6 || g.ls[0].o_li || g.ls[0].li) return; var ab = null, extra = null; g.w.forEach(function (x) { var t = x.w.t; if (x.w.nota) return; for (var i = 0; i < t.length; i++) { if (t[i] === '“') { if (ab && !extra) extra = ab; ab = x.w; } else if (t[i] === '”') ab = null; } });
    // "políticas?” “Eis aí o segundo": aspa repetida logo depois da que fechou, e que nunca fecha
    var k = ab ? g.w.findIndex(function (x) { return x.w === ab; }) : -1; if (k > 0 && !extra && /^“[A-ZÀ-Þa-zà-ÿ]/.test(ab.t) && !g.w[k - 1].w.nota && /[?!.,]”$/.test(g.w[k - 1].w.t)) return por(ab, ab.t.slice(1), 'aspas', true);
    if (ab || extra) marca(extra || ab, 'aspas'); });

  return { feitas: feitas, conta: conta };
}

// ── A lista de dúvidas ──────────────────────────────────────────────────────
// ANTES: entravam as palavras em que os dois leitores discordaram e algumas marcas soltas: 60 por livro, quase todas certas ("He" / "he", "Pfeffer" / "Pteffer"), e os erros ficavam
// de fora. AGORA: cada palavra ganha uma chance de estar errada, somando o que pesa contra e a favor dela, e só vão as mais prováveis. Os pesos (logaritmo da chance) foram
// medidos comparando a leitura com o texto certo em 75 mil palavras: impressos em português e inglês, cópias de 1912 e autos datilografados
// AGORA (segundo leitor na página toda): pesos refeitos com as leituras novas (média com os de antes, que tinham mais exemplos); linha em caixa alta e número estranho em linha curta também entram
var CHANCE = { base: -0.8,
  c0: 1.55, c40: 1.45, c60: 0.15, c78: 0.85, c88: -1.5, c94: -2.5,                                                 // nota do leitor (até 40, 60, 78, 88, 94, 100)
  minK: -0.25, minL: -0.8, minn: 1.25, nomeK: -0.1, nomeL: -0.7, nomen: 0.35, maiK: 1.25, maiL: -0.45, main: -0.3,   // K existe no dicionário, L o livro repete, n nenhum dos dois
  letraK: -0.15, letraL: -0.5, letran: 0.2, numL: 0.1, numn: 0.1, miston: 0.35, mistoL: -0.4,
  soK: -1.3, soL: -0.8, son: 0.05, soN: 0.5, torto: 0.6,                                                         // sem outra leitura; a outra é de outro pedaço da linha
  longe: 0.85, dvKK: 0.7, dvKL: -0.6, dvKn: -0.3, do2: -0.85,                                                     // a outra leitura: muito diferente, existe; a palavra já é a do segundo leitor
  nSem: 1.2, nLonga: 0.5, nOutra: 0.6, nCurta: -0.2, nAno: -1.2, nSem2: 0.1, nLonga2: -1.15, nOutra2: -0.15, nCurta2: -0.55, nAno2: -1.2,   // número contra letra, contra número maior, outro, menor (o segundo leitor come algarismo)
  sim: -0.65, comum: -0.55, viz: 2.2, sinal: 0.8, conf: 1.65, risco: 1.6 };                                       // viz: vista uma vez e parecida com uma que o livro repete ("Kechane" / "Keohane")
var CORTE = -0.85;   // chance de 30%
var CONFUSA = /ii|[a-zà-ÿ]\d|\d[a-zà-ÿ]{2}|[A-ZÀ-Þ]{2,}[a-zà-ÿ]{2,}|[a-zà-ÿ][A-ZÀ-Þ]|[a-zà-ÿ][.,;:!?][A-Za-zÀ-ÿ]|[bcdfghjklmnpqrstvwxz]{5}/;
function soLetras(t) { return t.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ0-9]/g, ''); }
function semAc(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function contido(a, b) { for (var i = 0, k = 0; i < b.length; i++) if (b[i] === a[k]) k++; return k === a.length; }
function classe(t) {
  if (/:\/\/|www\.|doi\.|\.(?:com|org|br)\b|\/[A-Za-z0-9_]+\//.test(t)) return 'url'; if (/\d/.test(t)) return /[A-Za-zÀ-ÿ]/.test(t) ? 'misto' : 'num';
  var m = soLetras(t); return m.length <= 1 ? 'letra' : m === m.toUpperCase() ? 'mai' : m[0] !== m[0].toLowerCase() ? 'nome' : 'min'; }
// a palavra que o livro repete a uma letra desta; singular, plural e gênero não contam
var PARES = { 'rn|m': 1, 'm|rn': 1, 'ii|ü': 1, 'ü|ii': 1, 'cl|d': 1, 'd|cl': 1, 'li|h': 1, 'h|li': 1, 'in|m': 1, 'm|in': 1, 'ni|m': 1, 'm|ni': 1 }, FLEXAO = /^[aoesrm]?$/;
// ANTES: cada palavra era comparada com o vocabulário todo (metade do tempo da conferência numa cópia ruim). AGORA: só com as que começam ou terminam com as mesmas 2 letras, que é o que sobra igual
function vizinhaDoLivro(a, rep) { var best = null, n = 0, ib = 0; if (a.length < 5) return null;
  if (!rep.pontas) { rep.pontas = new Map(); rep.forEach(function (r, i) { ['<' + r[0].slice(0, 2), '>' + r[0].slice(-2)].forEach(function (k) { var g = rep.pontas.get(k); if (!g) rep.pontas.set(k, g = []); g.push([r[0], r[1], i]); }); }); }
  [rep.pontas.get('<' + a.slice(0, 2)), rep.pontas.get('>' + a.slice(-2))].forEach(function (g) { if (g) g.forEach(function (r) { var b = r[0], dl = a.length - b.length; if (r[1] < n || r[1] === n && r[2] >= ib || dl > 1 || dl < -1 || a === b) return; var m = Math.min(a.length, b.length), i = 0, j = 0; while (i < m && a[i] === b[i]) i++; while (j < m - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    var x = a.slice(i, a.length - j), y = b.slice(i, b.length - j); if (!(x.length <= 1 && y.length <= 1 || PARES[x + '|' + y]) || j <= 1 && FLEXAO.test(x) && FLEXAO.test(y)) return; n = r[1]; ib = r[2]; best = b; }); });
  return best; }
// palavra curta e rara que está a uma letra de uma muito comum ("ot" / "of", "sé" / "se", "hel" / "her"): existe no dicionário, por isso ninguém estranhava, e a frase perdia o sentido
var CURTAS = /^(?:von|van|der|del|des|dei|les|que|qui|quo|hoc|vol|vols|op|art|eds?|cit|cf|pp|al|et|ie|ff|fls?|fis|inc|séc|caps?|págs?|orgs?|trad|ibid|id|est|une|aux|sur|par|ist|und|das|dos|dem|den|per|via|pro|vis|sus|ser|hão|hei|ata|dum|ll|ss|soa|jaz|nó|vãs|pára|voa|foz|vôo|gaz|ria|elo|dew|vow|lid|nay|ton|few|sin|tel|ant|ad|lo)$/;
function curta(t, dic) {
  var m = /^[“"‘'(«]*([a-zà-ÿ]{2,4})[.,;:!?)”"’'»]*$/.exec(t), a = m && m[1], b = null, g = -3.4; if (!a || !dic || !dic.f || CURTAS.test(a) || dic.f(a) > -4.9) return null;
  var ABC = 'abcdefghijklmnopqrstuvwxyzáàâãéêíóôõúç'; for (var i = 0; i < a.length; i++) for (var j = 0; j < ABC.length; j++) { if (ABC[j] === a[i]) continue; var v = a.slice(0, i) + ABC[j] + a.slice(i + 1); if (a.length > 3 && semAc(v) !== semAc(a)) continue; var f = dic.f(v); if (f > g) { g = f; b = v; } }
  return b; }
function duvidas(pgs, dic, u) {
  var livro = new Map(), T = [], miolo = function (t) { return PONTA.exec(t)[2]; };
  pgs.forEach(function (pg) { var L = u.linhas(pg), V = u.vizinhas(L), pula = new Set(); L.forEach(function (l, k) { l.p.forEach(function (w, i) { if (w.nota || !w.t || pula.has(w)) return; var t = miolo(w.t), z = null, an = i ? 0 : V.an[k] && V.an[k].p[V.an[k].p.length - 1];
    if (i === l.p.length - 1 && /[A-Za-zÀ-ÿ]-$/.test(w.t)) { z = V.de[k] && V.de[k].p[0]; if (!z || z.nota || !/^\W?[a-zà-ÿ]/.test(z.t)) return; pula.add(z); t = miolo(w.t.slice(0, -1)) + miolo(z.t); }   // metade de palavra sem a outra metade: não dá para julgar
    var q = t.toLowerCase(); livro.set(q, (livro.get(q) || 0) + 1); T.push({ w: w, z: z, solta: !i && (!an || /-$/.test(an.t || '')), parte: !i && an && /-$/.test(an.t || '') && /^[a-zà-ÿ]/.test(t), t: t, k: q, l: l, i: i, pg: pg }); }); }); });
  var rep = []; livro.forEach(function (n, k) { if (n > 2 && k.length > 3) rep.push([k, n]); });
  function sabe(t) { return t.replace(/[\[\]]/g, '').split(/[^A-Za-zÀ-ÿ0-9'’]+/).every(function (x) { return x.length < 2 || dic.conhece(x = x.toLowerCase()) || /ü/.test(x) && dic.conhece(x.replace(/ü/g, 'u')) || /[lrz]es$/.test(x) && dic.conhece(x.slice(0, -2)) || /[áêô]$/.test(x) && dic.conhece(x.slice(0, -1) + { 'á': 'ar', 'ê': 'er', 'ô': 'or' }[x.slice(-1)]); }) && /[A-Za-zÀ-ÿ]{2}/.test(t); }
  // O que oferecer ao lado da leitura. ANTES: sempre a do outro leitor, mesmo quando era tão ruim quanto a primeira ("isialo" ou "Esredo"): escolher entre duas opções sem resposta.
  // AGORA: vale a outra leitura só se for palavra (ou quase igual à primeira: nome, língua estrangeira); senão, a palavra que existe entre as duas; e se nem isso, nenhuma: a pessoa digita ou apaga
  // mudo: 1, sem opção, com o botão de apagar; 2, e a leitura também não vale nada (o campo vem vazio)
  if (dic.aprender) dic.aprender(livro);
  function opcao(x, w, z, ou, num, cl, k, firme) {
    var dv = w.dv || '', m = miolo(ou), A = semAc(soLetras(x.t).toLowerCase()), ruim = w.c < 60, p = null;
    if (!ou && !ruim && !dv || firme) return { ou: ou, mudo: 0 }; if (num && ruim && !/\d/.test(ou)) ou = ''; if (num || z || cl === 'letra' || A.length < 3) return { ou: ou, mudo: !ou && ruim ? 1 : 0 };
    if (/\s/.test(w.t) && A.length > 3 && dic.conhece(A)) return { ou: w.t.replace(x.t, x.t.replace(/\s+/g, '')), mudo: 0 };   // "V OT O"
    if (ou && (/[üñ]/.test(m) && !/[üñ]/.test(x.t) || sabe(m) || (livro.get(m.toLowerCase()) || 0) > 1)) return { ou: ou, mudo: 0 };
    var B = semAc(soLetras(dv).toLowerCase()), d = B ? u.distancia(A, B, 99) / Math.max(A.length, B.length) : 1, n = k === 'n';
    if (n && ou && A === B) return { ou: ou, mudo: 0 };   // só o acento muda ("systême" / "Système")
    if (!n && ruim && dic.acentuar && (p = dic.acentuar(x.t.toLowerCase())) && p !== x.t.toLowerCase()) return { ou: w.t.replace(x.t, dic.comoEra(x.t, p)), mudo: 0 }; p = null;
    var letras = !/[^A-Za-zÀ-ÿ]/.test(x.t), j = n && letras && B && dic.juntas && d <= 0.5 && !/[^A-Za-zÀ-ÿ]/.test(miolo(dv)) ? dic.juntas(x.t, miolo(dv), livro) : null, lim = x.t.toLowerCase();
    if (j && j.certa) { p = !((livro.get(j.t) || 0) > 1) && dic.entre && dic.entre(w.t, dv, livro); if (!p || !((livro.get(p) || 0) > 1)) p = j.t; } else if (x.parte) j = null;   // começo de linha que é o fim da palavra partida ("de-" / "claratória"): não se completa
    else if (dic.entre) { p = n ? dic.entre(w.t, d <= 0.6 ? dv : '', livro) || (ruim && B ? dic.entre(dv, '', livro) || d <= 0.6 && dic.entre(w.t, '', livro) || null : null) : B ? dic.entre(dv, '', livro) : null;
      if (p && !n && (dic.troca(B, p) > 0.25 * p.length || dic.troca(B, p) >= dic.troca(B, A))) p = null;   // a lida existe: a outra leitura tem de apontar bem claro para outra palavra
      if (p && n && !B && semAc(p).replace(/[aeos]{0,2}$/, '') === A.replace(/[aeos]{0,2}$/, '')) p = null;   // uma leitura só, e muda só o fim: é outra forma da mesma palavra ("caducará", "silvícola")
      if (p && n && !B && /^[A-ZÀ-Þ][a-zà-ÿ]/.test(x.t) && !((livro.get(p) || 0) > 1)) p = null;   // nome próprio não se adivinha pelo dicionário ("Shils")
      if (!p && j && j.min >= 6 && j.t !== lim && j.t !== miolo(dv).toLowerCase() && d <= 0.34 && dic.cara(lim) < 2) p = j.t;
      if (!p && n && !B && letras && dic.cara(lim) < 1 && dic.cara(semAc(lim)) >= 5) p = semAc(lim); }   // "residí"
    if (p && p !== lim) return { ou: w.t.replace(x.t, dic.comoEra(ruim && /^[A-ZÀ-Þ][a-zà-ÿ]+$/.test(miolo(dv)) ? miolo(dv) : x.t, p)), mudo: 0 };
    if (n && ou && B && d <= 0.25) return j && j.t === lim ? { ou: '', mudo: 0 } : !j || j.t === miolo(dv).toLowerCase() || x.parte ? { ou: ou, mudo: 0 } : { ou: '', mudo: 1 };
    return { ou: '', mudo: n && w.c < 30 && !/[’'-]/.test(x.t) && dic.cara && dic.cara(A) < 1 ? 2 : n ? 1 : 0 }; }
  var S = []; T.forEach(function (x) { var w = x.w, z = x.z; if (z && (z.dv && !w.dv || !z.dv === !w.dv && z.c < w.c)) w = z; if (!w.f) return;
    var t = z ? x.t : w.t, cl = classe(t), num = cl === 'num' || cl === 'misto', c = w.c, C = CHANCE; if (cl === 'url' || !soLetras(t) || /\.{4}/.test(t) || num && x.l.p.length < 3 && !(c < 50 || c < 77 && x.l.p.length > 1 && /\d/.test(w.dv || ''))) return;   // número de página não; número que os leitores não entenderam, sim
    // "(2002)" / "(2o02)", "100" / "1oo": o segundo leitor escreveu a letra parecida, e o número está certo
    if (cl === 'num' && w.dv && /\d/.test(w.dv) && soLetras(w.dv).replace(/[oO]/g, '0').replace(/[lI]/g, '1') === soLetras(t)) return;
    var a = x.l.p[x.i - 1], d = x.l.p[x.i + 1]; if (/^\(?et$/.test(t) && d && /^al\b/.test(d.t) || /^al\./.test(t) && a && /et$/.test(a.t)) return;
    var ex = !num && sabe(x.t), n = livro.get(x.k) || 0, k = ex ? 'K' : n > 2 ? 'L' : 'n', v = C.base + (C[cl + k] || 0) + (c < 40 ? C.c0 : c < 60 ? C.c40 : c <= 78 ? C.c60 : c < 88 ? C.c78 : c < 94 ? C.c88 : C.c94), ou = w.dv || '', viz;
    if (!w.dv) v += C['so' + (num ? 'N' : k)];
    else { var A = semAc(soLetras(x.t).toLowerCase()), B = semAc(soLetras(w.dv).toLowerCase()), n1, n2, tp;
      if (/\S\s+\S/.test(w.dv) && !(num && /\d/.test(B)) || Math.abs(A.length - B.length) > 3 || num && !/\d/.test(B) && B.length > 3) { v += C['so' + (num ? 'N' : k)] + C.torto; if (u.distancia(A, B, 99) > 0.4 * A.length) ou = ''; }
      else if (A === B || A === B.replace(/ii/g, 'u')) v += C['so' + (num ? 'N' : k)];
      else if (num) { n1 = A.replace(/\D/g, ''); n2 = B.replace(/\D/g, ''); tp = !n2 ? 'nSem' : n2.length < n1.length && contido(n2, n1) ? /^(?:1[5-9]|20)\d\d$/.test(n1) ? 'nAno' : 'nCurta' : n2.length > n1.length && contido(n1, n2) ? 'nLonga' : 'nOutra'; v += C[tp + (w.t1 ? '2' : '')]; }
      else if (u.distancia(A, B, 99) > 0.5 * Math.max(A.length, B.length, 1)) v += C.longe; else if (sabe(miolo(w.dv))) v += C['dvK' + k];
      if (w.t1 && !num) v += C.do2; }
    if (w.sim) v += C.sim; if (ex && dic.f(x.k) > -3.5) v += C.comum;
    if (k === 'n' && (cl === 'min' || cl === 'nome') && (viz = vizinhaDoLivro(x.k, rep))) { v += C.viz; }
    if (/[^\wÀ-ÿ\s.,;:!?()“”‘’'"%º°ª§\/–—-]/.test(w.t.replace(/^\W?[A-Za-z]=\d+\W*$/, ''))) v += C.sinal; if (k !== 'K' && CONFUSA.test(t.replace(/\b(?:e\.g|i\.e|a\.C|d\.C|p\.ex)\b|^\W*[A-Za-z]\d{1,2}\W*$/g, ''))) v += C.conf; if (w.sus === 'risco') v += C.risco;
    // sem outra leitura para oferecer: a palavra parecida que o livro repete ou, se não há, a do dicionário
    if (!ou && !z && k === 'n' && (cl === 'min' || cl === 'nome') && x.t.length > 4) { viz = viz || dic.vizinho && dic.vizinho(x.k); if (viz) ou = w.t.replace(x.t, cl === 'nome' ? viz[0].toUpperCase() + viz.slice(1) : viz); }
    var cr = (livro.get(x.k) || 0) < 2 && !w.it && !z && !x.solta && !(a && /-$/.test(a.t)) && curta(w.t, dic);   // solta: começo de linha que pode ser o fim da palavra cortada na outra página ("espa-" / "ço")
    if (cr) { v = Math.max(v, 0) + (c < 92 ? 0.4 : 0); if (!ou) ou = w.t.replace(x.t, cr); }
    if (w.sus === 'ano') v = Math.max(v, 0.6); else if (w.sus === 'aspas' || w.sus === 'altura') v = Math.max(v, -0.8);
    if (v < CORTE) return;
    var op = opcao(x, w, z, ou || w.sug || '', num, cl, k, cr || w.sug); ou = op.ou;
    // leve: o que não muda a leitura (sinal colado numa palavra que existe, iniciais, só o acento de diferença). Vai para o fim, para o que estraga a frase vir primeiro
    var leve = /^\W*(?:[A-Za-zÀ-ÿ]\.){1,4}\W*$/.test(w.t) || cl === 'letra' && !w.dv || !num && !cr && ex && cl !== 'mai' && (!w.dv || semAc(soLetras(w.dv).toLowerCase()) === semAc(soLetras(x.t).toLowerCase()));
    S.push({ w: w, leve: leve ? 1 : 0, v: v, ou: ou, mudo: op.mudo, x: x, so: k !== 'K' && !num && x.t.length > 3 }); });
  // poucas e bem escolhidas: as mais prováveis primeiro, 15 num livro comum, mais nos longos, e a palavra errada que se repete aparece uma vez só (a correção vale para todas)
  // ANTES: o que passava do limite sumia: num livro de 300 páginas ficavam de fora 2 de cada 3, e com elas a maior parte dos erros que a lista sabia apontar. AGORA: vêm marcadas (mais), e a conferência mostra no fim, no botão "ver mais"
  S.sort(function (a, b) { return a.leve - b.leve || b.v - a.v; }); var vistas = {}, sai = [], max = Math.min(40, Math.max(15, Math.round(pgs.length / 8)));   // folha muito ruim: até 40, se a chance passa de 70%
  S.forEach(function (d) { var x = d.x, w = d.w, ch = d.so && w.t + '|' + (x.z ? x.t : ''); if (ch && vistas[ch]) { if (!x.z) vistas[ch].iguais.push(w); return; } if (sai.length >= 600) return; var mais = sai.length >= (d.v > 0.85 ? 40 : max) ? 1 : 0;
    var P = x.l, i = P.p.indexOf(w), a = i > 0 ? P.p[i - 1] : null, z = i >= 0 ? P.p[i + 1] : null, o = { w: w, peso: Math.round(100 / (1 + Math.exp(d.v))), ou: d.ou === w.t ? '' : d.ou, folha: x.pg.folha, lado: x.pg.lado, caixa: w.f, antes: a && !a.nota ? a.t : '', depois: z && !z.nota ? z.t : '', iguais: [], leve: d.leve, mais: mais, mudo: d.mudo };
    if (ch) vistas[ch] = o; sai.push(o); });
  return sai; }
var api = { revisar: revisar, duvidas: duvidas, curta: curta, vizinhaDoLivro: vizinhaDoLivro, alturaEsperada: alturaEsperada };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EpublyRevisao = api;
})(typeof self !== 'undefined' ? self : this);
