/* Epubly · OCR no aparelho · correção de português.
   Mexe só em palavra que não existe (ou quase não existe) e que vira palavra comum com UMA troca típica de OCR: acento
   perdido, "ii" por "ü", "c" por "e", "/" por "l", espaço engolido. Na dúvida deixa como está e marca para a pessoa conferir. */
(function (raiz) {
'use strict';
var BASE = { 'á': 'a', 'à': 'a', 'â': 'a', 'ã': 'a', 'é': 'e', 'ê': 'e', 'è': 'e', 'í': 'i', 'ì': 'i', 'î': 'i', 'ó': 'o', 'ô': 'o', 'õ': 'o', 'ò': 'o', 'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u', 'ç': 'c' };
function semAcento(w) { var o = ''; for (var i = 0; i < w.length; i++) o += BASE[w[i]] || w[i]; return o; }
function carregar(txt) {   // formato: [tamanho do prefixo comum][resto][frequência A-Z, em passos de 0,3 década]
  var F = new Map(), ac = new Map(), i = 0, ant = '', K = '0123456789abcdefghijklmnopqrstuvwxyz', Q = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var re = /([0-9a-z])([a-zà-ÿ]*)([A-Z])/g, m;
  while ((m = re.exec(txt))) { var w = ant.slice(0, K.indexOf(m[1])) + m[2]; F.set(w, -Q.indexOf(m[3]) * 0.3); ant = w; }
  F.forEach(function (f, w) { var b = semAcento(w); if (b === w) return; var v = ac.get(b); if (!v) ac.set(b, [w]); else v.push(w); });
  return { F: F, ac: ac };
}
var MIN = -9;
// pares em que as duas formas são português comum: o acento só entra se a leitura foi duvidosa
var PARES = new Set(('analise analises publica publicas publico publicos pratica praticas critica criticas critico duvida duvidas influencia influencias media medias medico medica continua continuas secretaria secretarias evidencia evidencias ' +
  'diferencia referencia referencias denuncia denuncias pronuncia silencia negocia vivencia vivencias copia copias sabia fabrica fabricas musica numeras valido intimo intima ultimo ultima modulo titulo rotulo calculo circulo articulo veiculo vinculo ' +
  'esta e ate para pelo pais por pode bebe coco sede maio alias amem baba bainha cara cera dela doido fala ja la mas nos nas pas so sos tem ve').split(' '));
// latim, francês e inglês que aparecem em texto acadêmico
var EXTRA = new Set('estamental estamentais estamento estamentos laissez faire lato latu sensu stricto strictu ibidem idem apud passim opus operatum habitus hexis doxa ethos membership status welfare state policy policies civic citizenship accountability know how ad hoc a priori posteriori et al loc cit segs infra supra vide'.split(' '));
var PREFIXO = /^(?:auto|inter|intra|sub|sobre|contra|micro|macro|neo|pos|pre|anti|multi|semi|super|ultra|socio|etno|geo|des|re|in|ex|bio|mono|poli|extra|infra|supra|trans|tele|foto|psico|eco|retro|pluri|co|meta|para|hiper|hipo|proto|pseudo|arqui|entre)$/;
// segunda metade que costuma ser terminação de palavra derivada (fisicalista, diferencialmente)
var SUFIXO = /^(?:mente|mental|mentais|listas?|istas?|ismos?|idades?|dade|dades|logos?|logia|logias|grafia|grafias|ções|ção|ação|ações|mento|mentos|dor|dores|doras?|vel|veis|rias?|rios?|ndo|ram|rem|mos|ria|riam|cional|cionais|ado|ada|ados|adas|ar|er|ir|es|os|as)$/;
function noLivro_(livro, w) { return livro ? (livro.get(w) || 0) >= 2 || livro.get(w + 's') || livro.get(w.replace(/s$/, '')) > 1 : false; }
function criar(D) {
  function f(w) { var v = D.F.get(w); return v == null ? MIN : v; }
  // forma acentuada muito mais comum que a lida
  function acentuar(w, conf) {
    var b = semAcento(w), v = D.ac.get(b), fw = f(w), best = null, bf = -99, seg = -99; if (!v) { if (b === w || f(b) === MIN) return null; v = []; }
    if (b !== w && f(b) > MIN) v = v.concat(b);   // o acento lido pode ser sujeira: "revéla" -> "revela"
    v.forEach(function (a) { if (a === w) return; var x = f(a); if (x > bf) { seg = bf; bf = x; best = a; } else if (x > seg) seg = x; });
    if (!best || bf - fw < 0.85 || bf - seg < 0.75) return null;
    // só acrescenta acento (não tira nem troca), salvo se a palavra lida não existe
    for (var i = 0; i < w.length; i++) if (w[i] !== best[i] && BASE[w[i]] && fw > MIN) return null;
    if (w.length < 4 && bf - fw < 2) return null;
    if (conf != null && conf >= 78 && PARES.has(w)) return null;
    if (/[aei]ra(?:s|o)?$/.test(w) && best === w.replace(/ra(s|o)?$/, function (_, z) { return 'r' + (z === 'o' ? 'ão' : 'á' + (z || '')); })) return null;   // crescera / crescerá: as duas existem
    return best;
  }
  var TROCA = [['cl', 'd', 1], ['c', 'e', 1], ['e', 'c'], ['l', 'i'], ['i', 'l'], ['l', 't'], ['t', 'l'], ['rn', 'm'], ['m', 'rn'], ['ii', 'n', 1], ['1', 'l', 1], ['0', 'o', 1], ['5', 's', 1], ['h', 'b'], ['b', 'h'], ['f', 't'], ['a', 'o'], ['o', 'a'], ['n', 'u'], ['u', 'n'], ['í', 'i'], ['é', 'e'], ['ú', 'u'], ['ó', 'o'], ['á', 'a'], ['ec', 'e', 1], ['cc', 'c', 1], ['rn', 'm', 1], ['v', 'y'], ['q', 'g']];
  // so: só as trocas que quase nunca dão outra palavra de verdade (leitura com nota alta)
  function trocar(w, so) {
    var vis = {}, best = null, bf = -99, seg = -99;
    TROCA.forEach(function (t) { if (so && !t[2]) return; var i = -1; while ((i = w.indexOf(t[0], i + 1)) >= 0) {
      var c = w.slice(0, i) + t[1] + w.slice(i + t[0].length); if (vis[c]) continue; vis[c] = 1;
      var x = f(c); if (x === MIN) { var a = acentuar(c); if (a) { c = a; x = f(a) - 0.5; } }
      if (x > bf) { seg = bf; bf = x; best = c; } else if (x > seg) seg = x; } });
    return best && bf > -5.6 && bf - seg > 1 ? best : null;
  }
  function separar(w) {
    var best = null, bs = -99;
    for (var i = 2; i < w.length - 1; i++) { var a = w.slice(0, i), b = w.slice(i), fa = f(a), fb = f(b);
      var aa = acentuar(a); if (aa) { a = aa; fa = f(aa) - 0.3; }
      var bb = acentuar(b); if (bb) { b = bb; fb = f(bb) - 0.3; }
      if (PREFIXO.test(a)) continue;
      var min = Math.min(fa, fb), curta = Math.min(a.length, b.length); if (min < (curta <= 3 ? -3.3 : -5.2)) continue; if (fa + fb > bs) { bs = fa + fb; best = [a, b]; } }
    return best;
  }
  function peloLivro(w, livro) {
    var LIGA = /^(?:d[eoa]s?|n[oa]s?|em|e|ao|por|com|para)$/, best = null, bs = 0; function n(x) { return livro && livro.get(x) || 0; }
    function solta(x) { return x.length >= 5 && !SUFIXO.test(x) && !PREFIXO.test(x) && f(x) > -6 ? n(x) >= 2 ? 2 : 1 : 0; }
    for (var i = 5; i <= w.length - 5; i++) { var a = solta(w.slice(0, i)); if (!a) continue; for (var j = i; j <= Math.min(i + 4, w.length - 5); j++) { var m = w.slice(i, j), z = solta(w.slice(j)) || (m && n(w.slice(j)) ? 1 : 0); if (!z || m && !LIGA.test(m)) continue; if (a + z > Math.max(bs, 2)) { bs = a + z; best = m ? [w.slice(0, i), m, w.slice(j)] : [w.slice(0, i), w.slice(j)]; } } }
    return best;
  }
  // palavra longa, mal lida, a uma letra de uma só palavra conhecida ("correspoideram"). Não mexe no começo nem na terminação,
  // onde uma letra muda o sentido (prefixo, tempo do verbo, plural); continua na lista de dúvidas.
  var ABC = 'aeiourstnlmcdpvbgfhjzqxáéíóúâêôãõç'.split('');
  function vizinho(w) {
    var best = null, bf = -8.5, seg = -99, visto = {};
    function v(c) { if (visto[c]) return; visto[c] = 1; var x = f(c); if (x > bf) { seg = best ? bf : seg; bf = x; best = c; } else if (x > seg) seg = x; }
    for (var i = 2; i < w.length - 2; i++) { var a = w.slice(0, i), z = w.slice(i + 1); if (i < w.length - 3 || w[i] === w[i - 1]) v(a + z); if (i >= w.length - 3) continue;
      ABC.forEach(function (c) { if (c !== w[i]) v(a + c + z); v(a + c + w[i] + z); }); }
    return best && bf - seg > 1 ? best : null;
  }
  function comoEra(orig, nova) { // devolve as maiúsculas
    if (orig.length > 1 && orig === orig.toUpperCase()) return nova.toUpperCase();
    return orig[0] !== orig[0].toLowerCase() ? nova[0].toUpperCase() + nova.slice(1) : nova;
  }
  // palavra só de letras (sem pontuação em volta). conf: nota do reconhecedor. livro: Map palavra -> vezes no próprio livro
  // "sociopolíticas", "semicolonial", "antioperária": prefixo + palavra que existe. ANTES virava "sócio políticas"
  var PREFIXO = /^(?:socio|politico|economico|antropo|etno|geo|bio|psico|neo|pseudo|micro|macro|inter|intra|auto|anti|contra|sobre|super|sub|pluri|multi|afro|euro|semi|ultra|extra|infra|hiper|hipo|pre|pro|pos|re|des|in|co|trans|retro|foto|tele|tecno|eletro|agro|hidro|eco|narco|anarco|proto|mono|poli|bi|tri|homo|hetero)(?=[a-zà-ÿ]{4})/;
  function comPrefixo(w) { var m = PREFIXO.exec(w), r = m && w.slice(m[0].length); if (!m || r.length < 5) return false; if (/^(?:rr|ss)/.test(r)) r = r.slice(1); return D.F.has(r) && f(r) > -6 || D.F.has(r.replace(/s$/, '')) && f(r.replace(/s$/, '')) > -6; }
  function leituraFirme(p, w, r, conf) { var nome = p[0] !== w[0] && p !== p.toUpperCase(); if (w.length !== r.length) return false;
    for (var i = 0; i < w.length; i++) { if (w[i] === r[i]) continue; if (w[i] === 'c' && r[i] === 'ç' && f(w) > -6 || i === w.length - 1 && /[áéó]/.test(w[i]) && conf >= 97 && f(r) < -6 || nome && conf >= 94 && f(r) - f(w) < 2 && w !== 'jose' && BASE[r[i]] && !/[íúç]/.test(r[i])) return true; } return false; }
  // ANTES: "bavia", "mulberes", "paí" e "estã" (itálico em xérox) passavam, porque a nota da leitura era alta. AGORA: letra que o itálico faz igual à outra
  // (b/h, í/i, ã/á no fim) é trocada quando a palavra lida não existe e a trocada é comum
  function gemea(w, maiuscula) {
    var fw = f(w), lim = maiuscula ? -4.8 : -5.8, c = w.replace(/ã$/, 'á').replace(/([ao])í$/, '$1i'); if (w === 'bá' && !maiuscula) return 'há'; if (c !== w && w.length > 2 && fw < -6 && f(c) - fw > 2.5 && f(c) > lim) return c;
    if (fw !== MIN || w.length < 3) return null; c = w.replace(/í/g, 'i'); if (c !== w && f(c) > lim) return c;
    var best = null; for (var i = w.indexOf('b'); i >= 0; i = w.indexOf('b', i + 1)) { c = w.slice(0, i) + 'h' + w.slice(i + 1); if (f(c) > lim && (!best || f(c) > f(best))) best = c; } return best;
  }
  function corrigir(p, conf, livro) {
    var w = p.toLowerCase(), r;
    if (/^\/[a-zà-ÿ]{3,}/.test(w)) { p = (w[1] === 'l' ? '' : 'l') + p.slice(1); w = p.toLowerCase(); }
    if (/^ll/.test(w)) { p = p.slice(1); w = w.slice(1); }
    if (/^[ft]aissez/.test(w)) { p = 'l' + p.slice(1); w = 'l' + w.slice(1); }
    if (EXTRA.has(w) || /^laissez/.test(w)) return { t: p, ok: true };
    r = w.replace(/([qg])(?:ii|ú|iú|úi)(?=[eéêiíaoà])/g, '$1ü'); if (r !== w && !/^quii|gúi/.test(w)) { p = comoEra(p, r); w = r; }
    if (/ü/.test(w)) return { t: p, ok: true };
    if (conf >= 88 && f(w) === MIN && comPrefixo(w)) return { t: p, ok: true };
    if (w === 'contem' && conf >= 92) return { t: p, ok: true };   // "que contem com" (contar): o acento mudaria o verbo
    r = p === p.toUpperCase() ? null : gemea(w, p[0] !== w[0]); if (r) return { t: comoEra(p, r), ok: true, troca: true };
    var fw = f(w), noLivro = livro ? livro.get(w) || 0 : 0;
    // ANTES: "California" (editora estrangeira) virava "Califórnia", "franca" virava "frança" e "maracá", "maraca". AGORA: em palavra lida com nota alta só entra o acento
    // do "í" e do "ú", que o pingo e o serrilhado escondem; em nome próprio nenhum outro
    r = acentuar(w, conf); if (r && conf >= 92 && leituraFirme(p, w, r, conf)) return { t: p, ok: true };
    var tr = conf < 88 && fw < -6 || conf < 97 && fw === MIN ? trocar(w, conf >= 80) : null;
    if (tr && f(tr) > -4.6 && (!r || f(tr) - f(r) > 1.5)) return { t: comoEra(p, tr), ok: true, troca: true };
    if (r && !(noLivro >= 4 && conf > 90 && !/i/.test(w))) return { t: comoEra(p, r), ok: true };
    if (fw > MIN && (fw > -6.2 || noLivro >= 3)) return { t: p, ok: true };
    if (w.length >= 3 && (conf < 88 || fw === MIN) && noLivro < 3) {
      r = w.length >= 3 && conf < 90 ? trocar(w, conf >= 80) : null; if (r && f(r) - fw > 2) return { t: comoEra(p, r), ok: true, troca: true };
      if (fw === MIN && conf < 80 && w.length >= 7 && !noLivro) { r = vizinho(w); if (r) return { t: comoEra(p, r), ok: false, troca: true }; }
      // ANTES: "Validadeexterna" e "Validadedoconstructo" (itálico apertado) ficavam coladas. AGORA: separa também quando uma das partes aparece solta no próprio livro e a outra existe, em leitura incerta
      if (fw === MIN && conf < 91 && w.length >= 11 && !noLivro_(livro, w) && p.slice(1) === p.slice(1).toLowerCase()) { r = peloLivro(w, livro); if (r) return { t: comoEra(p, r[0]) + ' ' + r.slice(1).join(' '), ok: true, sep: r[0].length, livro: true }; }
      if (fw === MIN && w.length >= 8 && p.slice(1) === p.slice(1).toLowerCase()) { r = separar(w); if (r && w.length >= 9 && !noLivro_(livro, w) && !SUFIXO.test(r[1]) && f(r[0]) > -4.7 && f(r[1]) > -4.9) return { t: comoEra(p, r[0]) + ' ' + r[1], ok: false, sep: r[0].length }; }
    }
    return { t: p, ok: fw > MIN || noLivro >= 3 };
  }
  // ANTES: em coluna estreita e justificada o espaço some e as palavras saíam grudadas ("lideraro processo", "aostrabalhadorese", "dosindispensáveis"). AGORA: separa só onde não há
  // outra leitura possível, porque o dicionário não conhece toda flexão ("evitemos" não é "evitem os"): infinitivo + o/os; artigo ou preposição + palavra longa e comum; plural + "e"; "não" no meio
  var ANTES_ = /^(aos|dos|das|nos|nas|os|do|da|no|na|ao|o|não|por)(.{4,})$/, SUBST = /(?:ção|ções|dade|dades|ência|ância|mento|mentos)$/;
  function colada(p) {
    var w = p.toLowerCase(), m, r; if (/^e(?:os?|d[ao]s?)$/.test(p)) return ['e', p.slice(1)]; if (/^[nN]ão[a-zà-ÿ]{2,}$/.test(p) && f(w.slice(3)) > -5) return [p.slice(0, 3), p.slice(3)];   // "eda extensão", "nãotêm"
    if (w.length < 7 || p.slice(1) !== p.slice(1).toLowerCase() || conhece(w)) return null; function boa(x, l) { return f(x) > (l || -6) && !(acentuar(x) && f(acentuar(x)) > f(x)); }
    var corta = function (n) { return [p.slice(0, n)].concat(colada(p.slice(n)) || [p.slice(n)]); };
    if ((m = /^(.{3,}[aei]r)(os?)$/.exec(w)) && boa(m[1])) return corta(m[1].length);
    if ((m = /^(.{4,}(?:[aeo]r|al|ção|dade))(dos|das|com|não)$/.exec(w)) && boa(m[1])) return corta(m[1].length);
    if ((m = /^(.{3,}(?:ores|eiros|ções|dades|dade|ados|adas|idos|idas|istas|ais|eis))e$/.exec(w)) && (boa(m[1]) || colada(m[1]))) return (colada(p.slice(0, -1)) || [p.slice(0, -1)]).concat([p.slice(-1)]);
    if ((m = /^(por)(tod[oa]s?)$/.exec(w))) return corta(3);
    if ((m = /^(.{5,})não(.{4,})$/.exec(w)) && boa(m[1]) && boa(m[2])) return [p.slice(0, m[1].length), 'não', p.slice(m[1].length + 3)];
    if ((m = ANTES_.exec(w)) && m[2].length >= (m[1].length > 2 || m[1] === 'os' ? 5 : 7) && boa(m[2], m[1].length > 2 ? -6 : -5.4) && !/^(?:por|não)/.test(m[1]) || m && m[1] === 'não' && boa(m[2], -5)) return corta(m[1].length);
    if ((m = /^a(.{6,})$/.exec(w)) && /^[bcdfgjlmpqrstv]/.test(m[1]) && SUBST.test(m[1]) && !/^(?:temporal|social|simetr|normal|moral|sexual|pol[ií]t|histor|gramat|tonal|central)/.test(m[1]) && boa(m[1], -5.4)) return corta(1);
    return null;
  }
  function conhece(p) { var w = p.toLowerCase(); return D.F.has(w) || D.ac.has(w) || EXTRA.has(w) || D.F.has(w.replace(/s$/, '')) || comPrefixo(w); }
  // xerox fraco apaga um pedaço da letra: o "t" fica "r", o "m" fica "ni", o "é" perde a barra. Os dois leitores veem a mesma coisa.
  // Só vale se UMA palavra conhecida, e comum, sai da troca. Até duas letras falhadas na mesma palavra
  var FALHA = [['r', 't'], ['c', 't'], ['f', 't'], ['l', 't'], ['i', 't'], ['ni', 'm'], ['m', 'n'], ['c', 'e'], ['e', 'c'], ['h', 'b'], ['b', 'h'], ['u', 'n'], ['n', 'u'], ['i', 'l'], ['s', 'a'], ['o', 'e'], ['a', 'e'], ['li', 'h'], ['ri', 'n'], ['rn', 'm'], ['st', 's'], ['í', 'i'], ['é', 'e'], ['á', 'a']];
  function letraFalhada(w) {
    if (w.length < 5 || D.F.has(w) || /[ae]nces?$|tion|ing$|ght|ck|th|sh|wh|ph|[kwy]|ll/.test(w)) return null; var ach = {};   // cara de inglês: fica
    function passo(v, n) { FALHA.forEach(function (t) { var i = -1; while ((i = v.indexOf(t[0], i + 1)) >= 0) { var c = v.slice(0, i) + t[1] + v.slice(i + t[0].length), x = f(c); if (x === MIN) { var a = acentuar(c); if (a) { c = a; x = f(a) - 0.4; } } if (x > MIN) { x -= (n - 1) * 1.2; if (!(ach[c] >= x)) ach[c] = x; } else if (n < 2 && w.length >= 8 && t[1] === 't') passo(c, 2); } }); }
    passo(w, 1); var o = Object.keys(ach).sort(function (a, b) { return ach[b] - ach[a]; }); if (!o.length || ach[o[0]] < -5.8 || o[1] && ach[o[0]] - ach[o[1]] < 1) return null; return o[0];
  }
  // "da critica", "um publico": depois de artigo só cabe o substantivo. A forma com acento, se for ao menos tão comum quanto a lida
  function substantivo(w) { if (w.length < 5 || semAcento(w) !== w || /^(?:metro|metros|forro|domino|camelo|secretaria|maca|cocos?|avos?)$/.test(w)) return null; var v = D.ac.get(w), fw = f(w), best = null, bf = -99; if (!v) return null;
    v.forEach(function (a) { if (a !== w && a.length === w.length && !/[ãõçàü]/.test(a) && !/[áéíóúâêô]$/.test(a) && f(a) > bf) { bf = f(a); best = a; } }); return best && bf - fw >= 0.5 ? best : null; }
  return { corrigir: corrigir, conhece: conhece, substantivo: substantivo, letraFalhada: letraFalhada, comoEra: comoEra, f: f, acentuar: acentuar, trocar: trocar, separar: separar, colada: colada, vizinho: vizinho, MIN: MIN };
}
var api = { carregar: carregar, criar: criar, semAcento: semAcento };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EpublyDicionario = api;
})(typeof self !== 'undefined' ? self : this);
