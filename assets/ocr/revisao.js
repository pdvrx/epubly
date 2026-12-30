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
var ARTIGO = /^(?:o|a|os|as|do|da|dos|das|no|na|nos|nas|ao|aos|pelo|pela|pelos|pelas|de|em|por|com|para)$/i;
var MINUSCULA = /^(?:muit[oa]s?|tant[oa]s?|quant[oa]s?|algu[mn]s?|algumas?|nenhuma?|qualquer|quaisquer|apenas|ainda|também|sempre|nunca|talvez|depois|antes|agora|então|aqui|onde|quando|porque|pois|mais|menos|para|pelos?|pelas?|entre|desde|durante|através|segundo|conforme|enquanto|embora|esses?|essas?|estes?|estas?|aqueles?|aquelas?|del[ea]s?|nel[ea]s?|seus?|suas?|noss[oa]s?|[a-zà-ÿ]{4,}mente)$/;
// instituição, lugar e título que muita gente escreve com maiúscula no meio da frase
var ORGAO = /^(?:governo|estado|carta|guerra|banco|hotel|interior|capital|relatora?|ministr[oa]|ministério|presidente|presidência|índi[oa]s?|indígenas?|igreja|câmara|senado|congresso|constituição|direito|república|império|norte|sul|leste|oeste|nordeste|sudeste|marinha|exército|porto|justiça|judiciário|executivo|legislativo|corte|tribunal|união|nação|pátria|deus|sociedade|país|museu|escola|universidade|faculdade|departamento|instituto|fundação|secretaria|comissão|conselho|partido|assembleia|assembléia|prefeitura|município|província|bispo|padre|papa|rei|rainha|príncipe|conde|barão|santo|santa|são|avenida|rua|praça|direita|esquerda|leis?|código|decreto|artigo|capítulo|tabela|figura|quadro|gráfico|anexo|livro|parte|história|filosofia|sociologia|antropologia|ciências?|psicologia|medicina|economia|política|geografia|outros?|outras?|mesmo|homem|mulher|bahia|minas|peru|chile|rio|brasil|época|relatório|imóvel)s?$/;
var CONFUNDE = 'np nu uv hb ce co íi ée áa úu óo êe ôo âa ãa tl ti li ft rt rn do oi iá cs ue ob lí mn sa ea çc'.split(' ');
var PAR_ACENTO = /^(?:analise|publica|publico|pratica|critica|critico|duvida|influencia|media|medico|medica|continua|secretaria|evidencia|diferencia|referencia|denuncia|pronuncia|silencia|negocia|vivencia|copia|sabia|fabrica|musica|numero|valido|intimo|ultimo|modulo|titulo|rotulo|calculo|circulo|articulo|veiculo|vinculo|contem|pratico|pratica|esta|e|ate|para|pelo|pela|pais|por|pode|bebe|coco|sede|maio|alias|amem|baba|cara|cera|dela|doido|fala|ja|la|mas|nos|nas|pas|so|sos|tem|ve|franca|roca|caca|maca|louca|forca|peca|peco|comeco|avo|ai|ca|da|de|do|as|a|os|o|que|porque|aquel[ea]|aquilo|pode|pera|pelo|polo|sai|cai|doi|roi|eles?|nele|dele|tenho|fora|for)s?$/;
// autores citados em português com acento que o leitor troca
var NOMES = {}; 'Courtès Desrosières Désveaux Lévinas Méliès Genève Molière Hélène Thévenot Châtelet Barthélemy Jérôme Stéphane Frédéric Lefèvre Poincaré Clémence Guérin Piège Barrès Mérimée Denoël Pléiade Archimède Genèse Métailié Grèce Hölderlin Löwy Löwith Tönnies Gödel Göttingen Böhm Köln Köhler Schrödinger Schönberg Björn Wölfflin Österreich Böhme Götter Lübbe Schütz'.split(' ').forEach(function (n) { NOMES[sem(n)] = n; });

// quanto a mancha passa do que as letras da palavra pedem (em alturas de "x"): risco ou sujeira encostada
function alturaEsperada(t) { var c = 1, b = 0; if (/[A-ZÀ-Þ0-9bdfhklt“”‘’"'!?áàâãéêíóôõúüi]/.test(t)) c = 1.6; if (/[ÁÀÂÃÉÊÍÓÔÕÚ]/.test(t)) c = 2.1; if (/[gjpqyçQ,;()]/.test(t)) b = 0.5; return c + b; }

function revisar(pgs, dic, u) {
  var feitas = 0, conta = {}, LL = [], porLinha = new Map();
  if (!dic) return { feitas: 0, conta: conta };
  function f(w) { return dic.f(w); }
  pgs.forEach(function (pg) {
    var L = u.linhas(pg), V = u.vizinhas(L), hxp = pg.hx * pg.esc;
    L.forEach(function (l, i) { var o = { l: l, pg: pg, de: V.de[i], an: V.an[i], corpo: Math.abs(l.hx / hxp - 1) < 0.12, li: u.lingua(l, V.an[i], V.de[i]) }; LL.push(o); porLinha.set(l, o); });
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
  // "Demarca ão", "a ão": o "ç" que falta entre os dois pedaços
  LL.forEach(function (o) { var P = o.l.p; for (var i = P.length - 1; i > 0; i--) { var a = P[i - 1], w = P[i], n = /^(ão|ões)([.,;:)”"]*)$/.exec(w.t); if (!n || a.nota || w.nota || !/^[“"(]?[A-Za-zÀ-ÿ]+$/.test(a.t)) continue; var j = miolo(a.t).toLowerCase() + 'ç' + n[1]; if (f(j) > -6 && w.b.x0 - a.b.x1 < o.l.hx * 1.6) { por(a, a.t + 'ç' + n[1] + n[2], 'emenda'); a.b = Object.assign({}, a.b, { x1: w.b.x1 }); P.splice(i, 1); } } });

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
    if (k === s) { var d = dic.acentuar(k); if (d && !fimVerbo(d) && d.length === k.length && f(d) > -5.6 && f(d) - f(k) >= 1.7 && aqui < 4) return d; }
    return null;
  }
  LL.forEach(function (o) { if (o.li) return; o.l.p.forEach(function (w, i) {
    if (w.nota || w.meiaR) return; var z = partida(o, i), q = PONTA.exec(z ? w.t.slice(0, -1) : w.t), b = z && PONTA.exec(z.t), t = q[2] + (z ? b[2] : ''), k = t.toLowerCase(), a = i ? o.l.p[i - 1] : o.al && o.al.p[o.al.p.length - 1], d = o.l.p[i + 1] || !z && o.dl && o.dl.p[0], n;
    if (/^[ÀÁÂÃàáâã]o(?:s?)$/.test(t)) return a && !a.nota && /[A-Za-zÀ-ÿ]$/.test(a.t) && !dic.conhece(miolo(a.t)) ? null : por(w, q[1] + (t[0] === t[0].toLowerCase() ? 'a' : 'A') + t.slice(1) + q[3], 'acento');   // "Ào", "Ão"
    if (NOMES[sem(t)] && NOMES[sem(t)] !== t && t !== sem(t) && t[0] !== k[0] && t !== t.toUpperCase()) return por(w, q[1] + NOMES[sem(t)] + q[3], 'nome');
    if ((n = /^([A-Za-zÀ-ÿ]+)([áêíô])-(l[oa]s?)$/.exec(t)) && !dic.conhece(n[1] + { 'á': 'ar', 'ê': 'er', 'í': 'ir', 'ô': 'or' }[n[2]])) {   // "matérializá-lo"
      var s1 = sem(n[1]), v1 = [s1].concat(n[1] !== s1 ? [] : []), r1 = f(s1.toLowerCase() + { 'á': 'ar', 'ê': 'er', 'í': 'ir', 'ô': 'or' }[n[2]]); if (r1 > MIN && !z) return por(w, q[1] + v1[0] + n[2] + '-' + n[3] + q[3], 'acento');
      if (r1 > MIN && z && q[2].length <= n[1].length) return por(w, q[1] + s1.slice(0, q[2].length) + '-', 'acento'); }
    if (!/^[A-Za-zÀ-ÿ]{3,}$/.test(t) || t === t.toUpperCase() || t[0] !== k[0] && w.sim) return; var nome = t[0] !== k[0] && a && !a.nota && !/[.!?:]["”»)]*$/.test(a.t); if (nome) return;
    n = acento(k); if (!n) return; if (d && !d.nota && a && !a.nota) { var va = miolo(a.t).toLowerCase(), vd = miolo(d.t).toLowerCase(); if (va.length > 3 && /^[a-zà-ÿ]+$/.test(va) && !dic.conhece(va) && vd.length > 3 && !dic.conhece(vd)) return; }
    n = comoEra(t, n); if (!z) return por(w, q[1] + n + q[3], 'acento'); por(w, q[1] + n.slice(0, q[2].length) + '-', 'acento'); por(z, b[1] + n.slice(q[2].length) + b[3], 'acento');
  }); });

  // ── 2. Emendas ─────────────────────────────────────────────────────────────
  LL.forEach(function (o) { for (var i = 0; i < o.l.p.length; i++) {
    var P = o.l.p, w = P[i], z = P[i + 1], hx = o.l.hx, n; if (w.nota) continue;
    // "“pós” -moderna": o hífen encostado puxa a palavra de volta
    if (z && !z.nota && /^-[a-zà-ÿ]{2,}/.test(z.t) && /^[“"(‘]?[A-Za-zÀ-ÿ-]+[”’"]?$/.test(w.t) && z.b.x0 - w.b.x1 < hx * 0.6) { por(w, w.t + z.t, 'emenda'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); P.splice(i + 1, 1); }
    if (z && !z.nota && /^[“"‘][A-Za-zÀ-ÿ]+[”’"]-$/.test(w.t) && /^[a-zà-ÿ]{3,}/.test(z.t)) { por(w, w.t + z.t, 'emenda'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); P.splice(i + 1, 1); }
    // "basta — como.tantas outras"
    if ((n = /^([a-zà-ÿ]{2,})\.([a-zà-ÿ]{3,}[.,;:)”]*)$/.exec(w.t)) && LIGA.test(n[1]) && dic.conhece(miolo(n[2]))) por(w, n[1] + ' ' + n[2], 'emenda');
    // "às’nossas", "carne.e calor": ponto ou aspa de sujeira no lugar do espaço
    if ((n = /^([“"(]?(?:às?|a?os?|as|d[aeo]s?|n[ao]s?|em|que|e|com|por|se))[’'‘]([a-zà-ÿ]{3,}[.,;:)”]*)$/.exec(w.t)) && !/^d$/i.test(n[1]) && dic.conhece(miolo(n[2]))) por(w, n[1] + ' ' + n[2], 'emenda');
    if ((n = /^([a-zà-ÿ]{3,})[.](e|ou|que|de|do|da|em|no|na|os?|as?)$/.exec(w.t)) && z && /^[a-zà-ÿ]/.test(z.t) && dic.conhece(n[1])) por(w, n[1] + ' ' + n[2], 'emenda');
  } });
  LL.forEach(function (o) { var P = o.l.p, w = P[P.length - 1], z = w && !w.nota && o.dl && o.dl.p[0]; if (!z || z.nota) return; var n;
    // "“macro”- / argumentos": o hífen é da palavra composta
    if (/[A-Za-zÀ-ÿ][”’"]-$/.test(w.t) && /^[a-zà-ÿ]{3,}/.test(z.t)) { por(w, w.t + z.t, 'emenda'); u.tirarPrimeira(o.dl); return; }
    if (!/[A-Za-zÀ-ÿ]-$/.test(w.t) || /^-/.test(z.t) || /-/.test(miolo(w.t.slice(0, -1)))) return; var a = PONTA.exec(w.t.slice(0, -1)), b = PONTA.exec(z.t), j = a[2] + b[2]; if (!/^[A-Za-zÀ-ÿ]+$/.test(a[2]) || !/^[A-Za-zÀ-ÿ]+$/.test(b[2])) return;
    // "Mac- / Kenzie": em outra página o livro escreve "MacKenzie"
    if (/^[A-ZÀ-Þ]/.test(b[2]) && /^[A-ZÀ-Þ][a-zà-ÿ]/.test(a[2]) && b[2] !== b[2].toUpperCase()) { if (!/^(?:Mac|Mc|De|Di|La|Le|Du|Von|Van|Fitz)$/.test(a[2]) && dic.conhece(j) && f(j.toLowerCase()) > -5.5) { por(z, b[1] + b[2].toLowerCase() + b[3], 'maiuscula'); return; } if ((livro.get(j.toLowerCase()) || 0) > 0 && !(livro.get((a[2] + '-' + b[2]).toLowerCase()) > (livro.get(j.toLowerCase()) || 0))) { por(w, a[1] + j + b[3], 'emenda'); u.tirarPrimeira(o.dl); } return; }
    if (!/^[a-zà-ÿ]/.test(b[2]) || o.li || dic.conhece(j) || (livro.get(j.toLowerCase()) || 0) > 1) return; var x = a[2].toLowerCase(), y = b[2].toLowerCase(), cc = (livro.get(x + '-' + y) || 0);
    // "tradução- / traição": as duas metades são palavras comuns e a emenda não existe: o hífen é de verdade
    if (cc || x.length >= 5 && y.length >= 5 && f(x) > -5.2 && f(y) > -5.2 && !/^(?:mente|mento|mentos|dade|dades|ções|ção|ismo|istas?|idade)$/.test(y) && !dic.corrigir(j, 80, livro).troca) { if (!/^(?:contra|sobre|entre|inter|super|ultra|extra|infra|supra|trans|micro|macro|multi|socio|psico|retro|neuro|foto|tele|auto|anti|hiper|hipo|para)$/.test(x)) { por(w, a[1] + a[2] + '-' + z.t, 'emenda'); u.tirarPrimeira(o.dl); } }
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
    if (beira && /^[bcfghijklmnpqrtvxzíìı]$/.test(w.t) && !x.o.li && /^[a-zà-ÿ]/.test(zt) && /^[a-zà-ÿ]/.test(at_) && !/^(?:de|a|o|e|ou|item|letra|variável|valor|grupo|ponto|n)$/i.test(at_) && w.c < 97) { tirar(x, 'sujeira'); W.splice(k--, 1); continue; }
    // "que q’” a": pedaço ilegível com aspas
    if (w.c < 60 && /^[A-Za-zÀ-ÿ]?[’'‘”“"`´*^~<>|\\.,]{1,4}$/.test(w.t) && /^[a-zà-ÿ]/.test(zt) && /[a-zà-ÿ]$/.test(at_)) { tirar(x, 'sujeira'); W.splice(k--, 1); continue; }
    // "que s próprias coisas"
    if (w.t === 's' && !x.o.li && miolo(at_).length > 4 && !dic.conhece(miolo(at_)) && dic.conhece(miolo(at_) + 's') && a.o === x.o) { por(a.w, at_ + 's', 'emenda'); tirar(x, 'emenda'); W.splice(k--, 1); continue; }
    if (w.t === 's' && !x.o.li && dic.conhece(miolo(at_)) && /^[a-zà-ÿ]+$/.test(at_) && /^[a-zà-ÿ]+[ao]s[.,;:]?$/.test(zt)) { por(w, /as[.,;:]?$/.test(zt) ? 'as' : 'os', 'letra'); continue; }
    // "fundamenta! entre", "social! das": o "l" lido como "!" ou duas vezes
    var n = /^([“"(‘]?)([A-Za-zÀ-ÿ]{3,})!$/.exec(w.t); if (n && (/^[a-zà-ÿ]/.test(zt) || /l$/.test(n[2]) && /^\([A-ZÀ-Þ]/.test(zt)) && !x.o.li) { var m = n[2].toLowerCase(); if (/l$/.test(m) && dic.conhece(m)) { por(w, n[1] + n[2], 'pontuacao'); } else if (/[aeiou]$/.test(m) && f(m + 'l') > -5.5 && (f(m) < f(m + 'l') - 1 || !dic.conhece(m))) por(w, n[1] + n[2] + 'l', 'pontuacao'); }
    // "por, acidente percebem", "como. tantas": palavra de ligação não leva sinal ali
    n = /^([a-zà-ÿ]+)([.,;])$/.exec(w.t); if (n && !x.o.li && /^[a-zà-ÿ]{2,}/.test(zt) && ARTIGO.test(n[1])) { var vir = W.slice(k + 1, k + 8).some(function (q) { return !q.w.nota && /[,)]/.test(q.w.t); }); if (n[2] === '.' || !vir && !LIGA.test(zt) && !/^(?:após|através|segundo|além|depois|antes|assim|pois|portanto|ainda|também|talvez|pelo|sempre|já|ali|aqui)$/.test(zt)) { por(w, n[1], 'pontuacao'); continue; } }
    if (n && n[2] === '.' && !x.o.li && /^(?:como|que|e|ou|se|nem|cada|cujo|cuja)$/.test(n[1]) && /^[a-zà-ÿ]{2,}/.test(zt)) { por(w, n[1], 'pontuacao'); continue; }
    // "encarregado; / de": a vírgula é o pé de um risco, e a mancha passa do tamanho da palavra
    if (/^[a-zà-ÿ]{3,};$/.test(w.t) && x.fim && /^d[eoa]s?$/.test(zt) && w.b.y1 - w.b.y0 > hx * (alturaEsperada(w.t) + 0.35)) { por(w, w.t.slice(0, -1), 'pontuacao'); continue; }
  } });

  function inicio(W, k) { var a = W[k - 1]; return !a || a.w.nota || /[.!?:]["”»)]*$/.test(a.w.t); }

  // ── 5. Maiúscula no meio da frase ───────────────────────────────────────────
  // letra sem haste que mede mais que a altura do "x": há um risco por cima dela, e as vizinhas ficam sob suspeita
  function riscada(x) { if (!x || x.w.nota || !BAIXAS.test(x.w.t) || x.w.b.y1 - x.w.b.y0 <= x.o.l.hx * 1.35) return false;
    var v = x.o.l.p.filter(function (w) { return !w.nota && w !== x.w && BAIXAS.test(w.t); }).map(function (w) { return (w.b.y1 - w.b.y0) / x.o.l.hx; }).sort(function (a, b) { return a - b; }); return !v.length || v[v.length >> 1] < 1.2; }
  par.forEach(function (g) { if (g.ls[0].l.ca) return; var W = g.w; W.forEach(function (x, k) {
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
    if (/mente$/.test(k_) && k_.length > 7 && dic.conhece(k_) && !/^(?:semente|clemente)$/.test(k_) && !/[.!?]$/.test(at_)) return por(w, q[1] + t[0].toLowerCase() + t.slice(1) + q[3], 'maiuscula', !LIGA.test(at_));
    // sem haste em letra nenhuma, a maiúscula passaria da altura do "t"
    var baixa = /^[acegimnopqrstuvxz]+$/.test(k_) && !/[ijgpqç]/.test(k_); if (baixa && alt < (/t/.test(k_) ? 1.38 : 1.2) && (baixa_.get(k_) || 0) > 1 && w.c < 95) return por(w, q[1] + t[0].toLowerCase() + t.slice(1) + q[3], 'maiuscula');
    if ((LIGA.test(k_) || MINUSCULA.test(k_)) && !LIGA.test(at_)) return;   // aí é o ponto que falta, não a maiúscula que sobra
    if (na <= 1 && !ORGAO.test(k_) && (w.c < 93 && (baixa_.get(k_) || 0) >= 3 || risco && fw > -4.6)) return por(w, q[1] + t[0].toLowerCase() + t.slice(1) + q[3], 'maiuscula', true);
  }); });

  // ── 6. Aspas ───────────────────────────────────────────────────────────────
  var pf = 0, fp = 0; LL.forEach(function (o) { o.l.p.forEach(function (w) { if (/[A-Za-zÀ-ÿ]”[.,]$/.test(w.t)) pf++; else if (/[A-Za-zÀ-ÿ][.,]”$/.test(w.t)) fp++; }); });
  var dup = 0, simp = 0; LL.forEach(function (o) { o.l.p.forEach(function (w) { if (/^[(]?“/.test(w.t)) dup++; else if (/^[(]?‘/.test(w.t)) simp++; }); });
  function eventos(W) { var E = []; W.forEach(function (x, k) { if (x.w.nota) { if (/^[”"’']$/.test(x.w.antes || '') && !x.w.comeco) E.push({ k: k, c: 'n' }); return; } var t = x.w.t; for (var i = 0; i < t.length; i++) { var c = t[i], a = t[i - 1] || '', z = t[i + 1] || ''; if (c === '“' || c === '”') E.push({ k: k, i: i, c: c }); else if (c === '‘' && /[A-Za-zÀ-ÿ0-9(\[—]/.test(z)) E.push({ k: k, i: i, c: c }); else if (c === '’' && !(/[A-Za-zÀ-ÿ]/.test(a) && /[A-Za-zÀ-ÿ]/.test(z)) && !/(?:^|[^A-Za-zÀ-ÿ])[A-Za-z]’/.test(t)) E.push({ k: k, i: i, c: c }); } }); return E; }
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
            if (abs && e.i >= t.replace(/[.,;:)]+$/, '').length - 1) { var ap = E.slice(0, j).filter(function (q) { return q.c === '‘'; }).pop(), jl = e.k - ap.k; if (dup > simp * 3 && !E.slice(0, j).some(function (q) { return q.c === '“'; })) { trocar(W, ap, '“'); mud = 1; continue; } if (simp > dup || jl < 12) { trocar(W, e, '’'); mud = 1; continue; } }   // abriu com ‘
          } else ab--;
        } else if (e.c === '‘') { abs++; if (!(E.slice(j + 1).some(function (q) { return q.c === '’'; })) && !E.slice(j + 1).some(function (q) { return q.c === '”'; }) && (W[e.k].ini || e.i)) { trocar(W, e, ''); mud = 1; } }
        else if (e.c === '’') {
          if (abs) { abs--; continue; }
          if (e.i === 0 && /^’[a-zà-ÿ]{3,}/.test(t) && dic.conhece(miolo(t))) { trocar(W, e, ''); mud = 1; continue; }   // "sua ’morte"
          var fim = e.i > 0 && /^[.,;:)]*$/.test(t.slice(e.i + 1)); if (!fim || /[‘'’]/.test(t.slice(0, e.i))) continue;
          if (ab === 1 && (!pzDepois(D, e.k) || pzDepois(D, e.k).c === '“')) { trocar(W, e, '”'); mud = 1; continue; }   // abriu com “
          if (!ab && !W[e.k].o.li && (ARTIGO.test(miolo(t)) || /^[a-zà-ÿ]{3,}’$/.test(t) && !/s’$/.test(t) && W[e.k].fim)) { trocar(W, e, ''); mud = 1; continue; }   // "o fio de’ Ariadne"
        } else if (e.c === 'n' && ab === 1 && (!pzDepois(D, e.k) || pzDepois(D, e.k).c === '“')) {
          // a aspa de fechar tomada por chamada de nota, num lugar em que não há nota no pé
          var x = W[e.k], pv = W[e.k - 1]; if (!pv || pv.w.nota || !/[A-Za-zÀ-ÿ0-9][.,;:!?]?$/.test(pv.w.t) || x.o.pg.l.some(function (l) { return l.p[0] && l.p[0].nota && l.p[0].comeco && l.p[0].num === x.w.num; })) continue;
          var r = /^(.*[A-Za-zÀ-ÿ])([.,])$/.exec(pv.w.t); por(pv.w, r && pf > fp ? r[1] + '”' + r[2] : pv.w.t + '”', 'aspas'); tirar(x, 'aspas'); W.splice(e.k, 1); mud = 1; }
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
    if (!dic.conhece(k_) && (n = /^(.{3,}(?:am|em|[aei]r|ou|eu|iu|ava|ia))(se|lhes?)$/.exec(k_)) && dic.conhece(miolo(at_ || 'de')) && dic.conhece(miolo(zt || 'de'))) { var vb = dic.conhece(n[1]) ? n[1] : /^f/.test(n[1]) && f('t' + n[1].slice(1)) > -5.5 ? 't' + n[1].slice(1) : ''; if (vb && vb.length > 4 && f(vb) > -5.6) { por(w, q[1] + comoEra(t, vb) + '-' + n[2] + q[3], 'letra', vb !== n[1]); continue; } }
    // "Serta o mesmo", no começo da frase: palavra rara a uma letra de uma muito comum
    if (comeca && t[0] !== k_[0] && f(k_) < -6.3 && w.c < 94) { n = umaLetra(k_); if (n && f(n) > -4.2 && f(n) - f(k_) > 2.4) { por(w, q[1] + comoEra(t, n) + q[3], 'letra', true); continue; } }
    // "upiversais" / "vaiversais": os dois leitores erram em volta da mesma palavra
    if (w.dv && !dic.conhece(k_) && k_.length > 6) { n = perto(k_, miolo(w.dv).toLowerCase()); if (n) { por(w, q[1] + comoEra(t, n) + q[3], 'letra', true); continue; } }
    // "efei- / toslocais": duas palavras comuns sem espaço
    if (!dic.conhece(k_) && k_.length > 9 && !w.sim) { n = dic.separar(k_); if (n && f(n[0]) > -4.7 && f(n[1]) > -4.7 && n[0].length > 3 && n[1].length > 3 && !/^(?:mente|mento|mentos|mental|mentais|dade|dades|idade|listas?|istas?|ismos?|logia|grafia|ções|ação|ações)$/.test(n[1]) && n.join('') === k_) por(w, q[1] + comoEra(t, n[0]) + ' ' + n[1] + q[3], 'emenda', true); }
  } });
  function buraco(a, b) { var ABC = 'aeiourstnlmcdpvbgfhjzqxçãõáéíóúâêô'.split(''), best = null, bf = -4.6, seg = -99; function v(c) { var y = f(c); if (y > bf) { seg = best ? bf : seg; bf = y; best = c; } else if (y > seg) seg = y; } ABC.forEach(function (c) { v(a + c + b); ABC.forEach(function (d) { v(a + c + d + b); }); }); return best && bf - seg > 0.8 ? best : null; }
  function umaLetra(w) { var best = null, bf = -9, seg = -99; CONFUNDE.forEach(function (c) { [c, c[1] + c[0]].forEach(function (p) { for (var i = c === 'cs' ? 0 : -1; (i = w.indexOf(p[0], i + 1)) >= 0;) { var q = w.slice(0, i) + p[1] + w.slice(i + 1), y = f(q); if (q === best) continue; if (y > bf) { seg = bf; bf = y; best = q; } else if (y > seg) seg = y; } }); }); return best && bf - seg > 0.6 ? best : null; }
  function perto(w, d) { var ABC = 'aeiourstnlmcdpvbgfhjzqxçãõáéíóúâêô'.split(''), best = null, bf = -6.2, seg = -99; function v(c) { if (u.distancia(sem(c), sem(d), 9) > 3) return; var y = f(c); if (y > bf) { seg = best ? bf : seg; bf = y; best = c; } else if (y > seg) seg = y; } for (var i = 0; i < w.length; i++) { ABC.forEach(function (c) { if (c !== w[i] && (CONFUNDE.indexOf(w[i] + c) >= 0 || CONFUNDE.indexOf(c + w[i]) >= 0)) v(w.slice(0, i) + c + w.slice(i + 1)); }); } return best && bf - seg > 0.8 ? best : null; }

  // ── 8. Ponto final que sumiu ───────────────────────────────────────────────
  par.forEach(function (g, gi) { if (g.ls.length < 3 || g.ls.slice(0, -1).some(function (q) { return q.l.n < 35; }) || g.ls[g.ls.length - 1].l.p.length < 2 && !(g.ls.length > 3 && /^[a-zà-ÿ]{5,}$/.test(g.ls[g.ls.length - 1].l.p[0].t) && dic.conhece(g.ls[g.ls.length - 1].l.p[0].t)) || g.ls[0].l.ca || g.ls[0].l.tit || !g.ls[0].corpo) return; var d = par[gi + 1], x = g.w[g.w.length - 1], o = g.ls[g.ls.length - 1]; if (!d || x.w.nota || !/^[a-zà-ÿ]{3,}[”’"]?$/.test(x.w.t) || LIGA.test(x.w.t)) return; var y = d.ls[0]; if (y.pg !== o.pg || !y.corpo || y.l.ca || y.l.tit || y.l.b.y0 - o.l.b.y0 > o.l.hx * 4.5) return;
    if ((o.dirCol - o.l.b.x1 > o.l.hx * 3 || y.l.b.x0 - o.l.b.x0 > o.l.hx * 2.5 && y.l.b.x0 - o.l.b.x0 < o.l.hx * 7 && y.pg === o.pg && y.l.b.y0 - o.l.b.y0 < o.l.hx * 3.5 && g.ls.slice(1).every(function (q) { return Math.abs(q.l.b.x0 - o.l.b.x0) < o.l.hx; })) && /^[“"‘]?[A-ZÀ-Þ][a-zà-ÿ]*$/.test(y.l.p[0].t) && y.l.b.x1 > o.dirCol - o.l.hx * 2) por(x.w, x.w.t + '.', 'pontuacao'); });

  // "…deixamos de ser modernos / Damos o nome": a linha de baixo tem recuo de parágrafo e a seguinte volta à margem; o ponto do fim se perdeu
  LL.forEach(function (o) { var P = o.l.p, w = P[P.length - 1], y = o.de && porLinha.get(o.de), z = y && y.de && porLinha.get(y.de), a = o.an && porLinha.get(o.an), hx = o.l.hx; if (!y || !z || !a || w.nota || !/^[a-zà-ÿ]{4,}[”’]?$/.test(w.t) || LIGA.test(w.t) || !dic.conhece(miolo(w.t))) return;
    if (![a, o, y, z].every(function (q) { return q.corpo && !q.l.ca && !q.l.tit && !q.li && q.l.p.length > 5; })) return; var x = o.l.b.x0, rec = y.l.b.x0 - x;
    if (rec > hx * 2.5 && rec < hx * 7 && Math.abs(z.l.b.x0 - x) < hx * 0.6 && Math.abs(a.l.b.x0 - x) < hx * 0.6 && /^[A-ZÀ-Þ][a-zà-ÿ]+$/.test(y.l.p[0].t) && /^[a-zà-ÿ]/.test((y.l.p[1] || {}).t || '') && z.l.b.y0 - y.l.b.y0 < hx * 4 && y.l.b.y0 - o.l.b.y0 < hx * 4) por(w, w.t + '.', 'pontuacao'); });

  // "ao Deus Íntimo": o "í" com acento alto lido como maiúsculo no meio da frase; "Le Mon de": nome partido
  LL.forEach(function (o) { if (o.l.ca || o.l.tit) return; o.l.p.forEach(function (w, i) { if (w.nota) return; var a = i ? o.l.p[i - 1] : o.al && o.al.p[o.al.p.length - 1], z = o.l.p[i + 1];
    if (a && !a.nota && /[a-zà-ÿ,;]$/.test(a.t) && /^Í[a-zà-ÿ]{3,}[.,;:)”]*$/.test(w.t) && !/^Í(?:ndi|ndo|tac|ris|tal|car|on|ber|sis)/.test(w.t) && dic.conhece(miolo(w.t).toLowerCase())) por(w, 'í' + w.t.slice(1), 'maiuscula', true);
    if (w.t === 'Mon' && a && a.t === 'Le' && z && /^de[.,;:”"]*$/.test(z.t)) { por(w, 'Monde' + z.t.slice(2), 'emenda'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); o.l.p.splice(i + 1, 1); }
    else if (w.t === 'Mon' && a && a.t === 'Le' && !z && o.dl && /^de[.,;:”"]*$/.test(o.dl.p[0].t) && o.dl.p.length > 1) { por(w, 'Mon-', 'emenda'); }
    if (w.t === '(' && z && !z.nota && /^\d{4}[a-z]?\)/.test(z.t)) { por(w, '(' + z.t, 'emenda'); w.b = Object.assign({}, w.b, { x1: z.b.x1 }); o.l.p.splice(i + 1, 1); } }); });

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
var api = { revisar: revisar, alturaEsperada: alturaEsperada };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EpublyRevisao = api;
})(typeof self !== 'undefined' ? self : this);
