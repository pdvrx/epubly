/* Epubly · OCR no aparelho · correção pelo dicionário (português e, com regras próprias e mais contidas, outras línguas).
   Mexe só em palavra que não existe (ou quase não existe) e que vira palavra comum com UMA troca típica de OCR: acento
   perdido, "ii" por "ü", "c" por "e", "/" por "l", espaço engolido. Na dúvida deixa como está e marca para a pessoa conferir. */
(function (raiz) {
'use strict';
var BASE = { 'á': 'a', 'à': 'a', 'â': 'a', 'ã': 'a', 'é': 'e', 'ê': 'e', 'è': 'e', 'í': 'i', 'ì': 'i', 'î': 'i', 'ó': 'o', 'ô': 'o', 'õ': 'o', 'ò': 'o', 'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u', 'ç': 'c' };
function semAcento(w) { var o = ''; for (var i = 0; i < w.length; i++) o += BASE[w[i]] || w[i]; return o; }
function carregar(txt) {   // formato: [tamanho do prefixo comum][resto][frequência A-Z, em passos de 0,3 década]
  var F = new Map(), ac = new Map(), i = 0, ant = '', K = '0123456789abcdefghijklmnopqrstuvwxyz', Q = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var re = /([0-9a-z])([a-zß-ÿ]*)([A-Z])/g, m;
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
function criar(D, lg) {
  if (lg && lg !== 'pt') return outra(D, lg);
  function f(w) { var v = D.F.get(w); return v == null ? MIN : v; }
  // forma acentuada muito mais comum que a lida
  function acentuar(w, conf) {
    var b = semAcento(w), v = D.ac.get(b), fw = f(w), best = null, bf = -99, seg = -99; if (!v) { if (b === w || f(b) === MIN) return null; v = []; }
    if (b !== w && f(b) > MIN) v = v.concat(b);   // o acento lido pode ser sujeira: "revéla" -> "revela"
    v.forEach(function (a) { if (a === w) return; var x = f(a); if (x > bf) { seg = bf; bf = x; best = a; } else if (x > seg) seg = x; });
    if (!best || bf - fw < 0.85 || bf - seg < 0.75) return null;
    // só acrescenta acento (não tira nem troca), salvo se a palavra lida não existe
    // ANTES: "tambêm", que aparece em textos da internet, passava por palavra. AGORA: o acento errado é trocado quando a forma certa é 300 vezes mais comum ("fenómeno" / "fenômeno" fica)
    for (var i = 0; i < w.length; i++) if (w[i] !== best[i] && BASE[w[i]] && fw > MIN && !(BASE[best[i]] && !/[àèìòù]/.test(w[i]) && bf - fw > 2.5 && !/^[mn][aeiou]/.test(w.slice(i + 1)))) return null;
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
  var eu = { lg: 'pt', corrigir: corrigir, conhece: conhece, substantivo: substantivo, letraFalhada: letraFalhada, comoEra: comoEra, f: f, acentuar: acentuar, trocar: trocar, separar: separar, colada: colada, vizinho: vizinho, entre: function (a, b, livro) { return entre(D, a, b, livro); }, cara: function (w) { return cara(D, w).min; }, aprender: function (livro) { aprender(D, livro); }, juntas: function (a, b, livro) { return juntas(D, a, b, livro); }, troca: trocaLivre, MIN: MIN };
  // Livro de antes da reforma de 1931. ANTES: "Ministerio dos Negocios Interiores", "accôrdo", "tambem" e "numero", impressos assim e lidos certo, saíam "Ministério", "acordo",
  // "também": o livro ficava reescrito na grafia de hoje (100 palavras por capítulo). AGORA: se o próprio livro quase não acentua o meio da palavra, ou dobra as consoantes
  // ("elle", "commercio"), a grafia dele fica. O dicionário passa a conhecer a forma antiga da palavra de hoje e só põe o til e a cedilha que a leitura perdeu
  eu.daEpoca = function (folhas) {
    var semA = 0, comA = 0, dobra = 0, t = 0; folhas.forEach(function (g) { g.paginas.forEach(function (p) { (p.l || []).forEach(function (l) { l.p.forEach(function (w) { if (w.nota || w.dv || w.c < 85) return; var k = w.t.replace(/^[^A-Za-zÀ-ÿ]+|[^A-Za-zÀ-ÿ]+$/g, '').toLowerCase(); if (!/^[a-zà-ÿ]{4,}$/.test(k)) return; t++;
      if (MEIO.test(k)) { if (f(k) > -6) comA++; return; } if (semAcento(k) !== k) return; if ((D.ac.get(k) || []).some(function (x) { return MEIO.test(x) && f(x) > -6 && f(x) - f(k) > 2; })) semA++; if (!D.F.has(k) && deHoje(k) !== k && f(deHoje(k)) > -5.5) dobra++; }); }); }); });
    // na dúvida é moderno: livro de hoje tem acento no meio de 4 a 7 palavras em cada 100; o de época, menos de 2. Livro moderno que transcreve lei de 1912, ou edição nova de texto velho, fica moderno
    return comA < t * 0.02 && (dobra >= 8 && dobra > t * 0.009 || dobra >= 4 && semA >= 12 && semA > comA * 1.5) ? antiga : eu; };
  var MEIO = /[áéíóúâêô](?!s?$)/, hoje_ = {};
  function comAcento(w) { var b = w; (D.ac.get(semAcento(w)) || []).forEach(function (x) { if (f(x) > f(b)) b = x; }); var c = semAcento(w); return f(c) > f(b) ? c : b; }
  function deHoje(w) { if (hoje_.hasOwnProperty(w)) return hoje_[w]; var b = f(w) > -6 ? w : comAcento(w), c = w.replace(/([bcdfglmnpt])\1/g, '$1').replace(/ph/g, 'f').replace(/th/g, 't').replace(/ch(?=[rl])/g, 'c').replace(/y/g, 'i').replace(/mpt/g, 'nt').replace(/m(?=[qcdtfsvjlnrgz])/g, 'n').replace(/ah(?=[ií])/, 'a').replace(/^h(?=o[mn])/, '').replace(/aes$/, 'ais').replace(/([aeiou])z$/, '$1s'); if (c !== w) { c = comAcento(c); if (f(c) > f(b)) b = c; } return hoje_[w] = b; }
  // a mudança é só de grafia (acento no meio, consoante dobrada)? Til, cedilha e acento do fim continuam valendo
  // falta til ou cedilha onde a leitura deu a letra limpa ("condicões", "Justica"), ou sobra um ("lagõas")
  function faltaTil(w, r) { if (semAcento(r) !== semAcento(w)) return false; for (var i = 0; i < w.length; i++) if (w[i] !== r[i] && (/[ãõç]/.test(w[i]) || /[ãõç]/.test(r[i]) && /[aoc]/.test(w[i]) && !(r[i] === 'ã' && i === w.length - 1))) return true; return false; }
  function soGrafia(w, r) { return r.length <= w.length && (deHoje(w) === r || semAcento(r) === semAcento(w)) && !faltaTil(w, r); }
  var antiga = Object.assign({}, eu, { antiga: true, entre: function () { return null; }, f: function (w) { return Math.max(f(w), f(deHoje(w))); }, conhece: function (p) { return conhece(p) || D.F.has(deHoje(p.toLowerCase())); },
    substantivo: function () { return null; }, acentuar: function (w, c) { var r = acentuar(w, c); return r && soGrafia(w, r) ? null : r; }, letraFalhada: function (w) { return D.F.has(deHoje(w)) ? null : letraFalhada(w); }, vizinho: function (w) { return D.F.has(deHoje(w)) ? null : vizinho(w); }, colada: function (p) { return D.F.has(deHoje(p.toLowerCase())) ? null : colada(p); },
    corrigir: function (p, conf, livro) { var w = p.toLowerCase(), r, k; if (/fl/.test(w) && !D.F.has(deHoje(w))) { k = w.replace(/fl/, 'ff'); if (D.F.has(deHoje(k))) return { t: comoEra(p, k), ok: true, troca: true }; }   // "oflicio"
      if (MEIO.test(w) && livro && !(livro.get(w) > 1) && livro.get(semAcento(w)) > 1) return { t: comoEra(p, semAcento(w)), ok: true };   // "Sáude" num livro que escreve "Saude"
      r = corrigir(p, conf, livro); k = r.t.toLowerCase(); if (k !== w && !faltaTil(w, k) && (soGrafia(w, k) || conf >= 60 && !D.F.has(w) && f(deHoje(w)) > -6)) return { t: p, ok: true }; return r.ok || !D.F.has(deHoje(w)) ? r : { t: r.t, ok: true }; } });
  return eu;
}

// ── Outras línguas ──────────────────────────────────────────────────────────
// ANTES: livro em inglês, espanhol ou francês não tinha dicionário nenhum: "govemment", "intemal", "bourgéois" e "conffict" passavam direto, e nem iam para o segundo leitor.
// AGORA: a mesma lista de palavras com frequência, sem as regras do português. Só mexe em palavra que não existe e que vira UMA palavra comum com uma troca típica de leitura
var ACHADO = {
  en: /^(.+)'(?:s|d|ll|re|ve|m|t)?$/, fr: /^(?:[ldjmtscn]|qu|jusqu|lorsqu|puisqu|quoiqu|quelqu|presqu)'(.+)$/, it: /^(?:[ldmtscv]|un|gl|qu|all|dall|dell|nell|sull|coll|quest|quell|bell|sant|cent|anch|com|dov|cos|tutt)'(.+)$/ };
var COLA = {   // palavrinhas que saem grudadas em linha apertada: "ofthe", "tothe". As duas têm que ser daqui
  en: 'of the to in and that for with by from is was are as at on this which these those his their its not have has had or but he it we they be been were will would can may an a'.split(' '),
  es: 'de la el los las en que se por con para una un su sus es no lo como del al y a'.split(' '), fr: 'de la le les des du une un et en dans que qui se ne pas par pour sur au aux ce cette est son sa ses ou il elle sont avec'.split(' ') };
function outra(D, lg) {
  var cola = new Set(COLA[lg] || []), ABC = (lg === 'en' ? 'etaoinshrdlucmfwypvbgkqjxz' : 'eaisnrtoludcmpgbvhfqyxjkzéèêáíóúñçàâôîûùüäöß').split('');
  function norma(w) { return w.replace(/[’‘´`]/g, "'").replace(/œ/g, 'oe').replace(/æ/g, 'ae'); }
  function f(w) { var v = D.F.get(w); if (v == null && /[’‘´`'œæ]/.test(w)) { w = norma(w); v = D.F.get(w); if (v == null) { var m = ACHADO[lg] && ACHADO[lg].exec(w); v = m ? D.F.get(m[1]) : null; } } return v == null ? MIN : v; }
  // "nonindigenous", "situatedness", "postpositivists": prefixo ou terminação comum com uma palavra que existe
  var PRE = { en: /^(?:non|un|re|pre|post|anti|inter|intra|trans|sub|super|over|under|counter|multi|micro|macro|neo|semi|pseudo|socio|ethno|geo|bio|psycho|co|de|dis|mis|out|poly|mono|pluri|auto|hyper|meta|proto|infra|ultra|bi|tri)(?=[a-z]{4})/,
    es: /^(?:auto|inter|intra|sub|sobre|contra|micro|macro|neo|pos|post|pre|anti|multi|semi|super|ultra|socio|etno|geo|des|re|bio|poli|extra|infra|supra|trans|pluri|co|meta|hiper|proto|pseudo)(?=[a-zß-ÿ]{4})/,
    fr: /^(?:auto|inter|intra|sub|sur|contre|micro|macro|néo|post|pré|anti|multi|semi|super|ultra|socio|ethno|géo|dés|ré|re|bio|poly|extra|infra|supra|trans|pluri|co|méta|hyper|proto|pseudo)(?=[a-zß-ÿ]{4})/ }[lg];
  var SUF = { en: [[/ness$/, ''], [/lessness$/, 'less'], [/ly$/, ''], [/ily$/, 'y'], [/ability$/, 'able'], [/ibility$/, 'ible'], [/ists?$/, ''], [/isms?$/, ''], [/ists?$/, 'ism'], [/ists?$/, 'y'], [/s$/, ''], [/ies$/, 'y'], [/ed$/, 'e'], [/ed$/, ''], [/ing$/, 'e'], [/ing$/, ''], [/i[sz]ation(?:s|al|ally)?$/, 'ize'], [/i[sz](?:e|es|ed|ing)$/, ''], [/al(?:ly)?$/, ''], [/ical$/, 'ic'], [/icall?y$/, 'ic'], [/hood$/, ''], [/ship$/, '']],
    es: [[/s$/, ''], [/es$/, ''], [/mente$/, ''], [/amente$/, 'o'], [/as?$/, 'o'], [/os$/, 'o'], [/ismos?$/, 'ista'], [/istas?$/, 'ismo']], fr: [[/s$/, ''], [/e$/, ''], [/es$/, ''], [/ment$/, ''], [/ismes?$/, 'iste'], [/istes?$/, 'isme']] }[lg] || [[/s$/, '']];
  function deriva(w) {
    if (w.length < 6) return false; var m = PRE && PRE.exec(w); if (m) { var r = w.slice(m[0].length).replace(/^-/, ''); if (r.length > 3 && (f(r) > -6.3 || r.length > 6 && D.F.has(r))) return true; if (r.length > 6 && semSufixo(r)) return true; } return semSufixo(w); }
  function semSufixo(w) { return SUF.some(function (s) { if (!s[0].test(w)) return false; var b = w.replace(s[0], s[1]); return b.length > 3 && f(b) > (b.length < 6 ? -5.6 : -6.6); }); }
  var memo = new Map();
  function conhece(p) { var w = norma(p.toLowerCase()), v = memo.get(w); if (v != null) return v; v = D.F.has(w) || f(w) > MIN || EXTRA.has(w) || deriva(w); memo.set(w, v); return v; }
  function comoEra(o, n) { if (o.length > 1 && o === o.toUpperCase()) return n.toUpperCase(); return o[0] !== o[0].toLowerCase() ? n[0].toUpperCase() + n.slice(1) : n; }
  // em espanhol, francês e italiano: a forma com acento, quando a lida não existe. Em inglês, o contrário: o acento é cisco ("bourgéois", "élse")
  function acentuar(w) {
    if (f(w) > MIN) return null; var b = semAcento(w), best = null, bf = -5.9, seg = -99; if (lg === 'en') return b !== w && f(b) > -6.3 ? b : null;
    (D.ac.get(b) || []).concat(b).forEach(function (a) { if (a === w) return; var x = f(a); if (x > bf) { seg = best ? bf : -99; bf = x; best = a; } else if (x > seg) seg = x; }); return best && bf - seg > 0.7 ? best : null;
  }
  // o que o leitor troca, do mais ao menos típico (o número é o desconto). Troca de vogal não entra: "concer" (concern) virava "cancer"
  var TROCA = [['m', 'rn', 0], ['rn', 'm', 0], ['ii', 'n', 0], ['ii', 'u', 0], ['b', 'h', 0], ['h', 'b', 0.2], ['c', 'e', 0], ['e', 'c', 0], ['tl', 'th', 0], ['ti', 'th', 0.4], ['li', 'h', 0.3], ['vv', 'w', 0], ['cl', 'd', 0.2], ['d', 'cl', 0.4], ['1', 'l', 0], ['1', 'i', 0.2], ['0', 'o', 0], ['5', 's', 0], ['l', 'i', 0], ['i', 'l', 0], ['l', 't', 0.2], ['t', 'l', 0.2], ['f', 't', 0.1], ['t', 'f', 0.1],
    ['n', 'u', 0], ['u', 'n', 0], ['in', 'm', 0], ['ni', 'm', 0], ['m', 'in', 0.2], ['m', 'ni', 0.2], ['nn', 'm', 0], ['ri', 'n', 0.2], ['ffl', 'fl', 0], ['ff', 'fl', 0], ['fi', 'fl', 0], ['fl', 'fi', 0], ['ff', 'fi', 0.1], ['f', 'fi', 0.3], ['fii', 'fi', 0], ['fli', 'ffi', 0], ['j', 'i', 0.1], ['j', 'l', 0.1], ['y', 'v', 0.3], ['v', 'y', 0.3], ['g', 'q', 0.3], ['q', 'g', 0.2], ['c', 'o', 0.3], ['h', 'li', 0.5], ['ı', 'i', 0], ['hh', 'th', 0.3], ['aa', 'a', 0.3]];
  // palavra rara que é uma muito comum com a letra típica trocada: "tbe", "thc", "tum", "comer"
  var DURAS = [['m', 'rn'], ['rn', 'm'], ['b', 'h'], ['c', 'e'], ['u', 'n'], ['n', 'u'], ['tl', 'th'], ['ii', 'n'], ['f', 't'], ['l', 't'], ['i', 'l'], ['l', 'i']];
  function sosia(w) { var fw = f(w), best = null, bf = -4.4; DURAS.forEach(function (t) { var i = -1; while ((i = w.indexOf(t[0], i + 1)) >= 0) { var c = w.slice(0, i) + t[1] + w.slice(i + t[0].length), x = f(c); if (x > bf && x - fw > 1.4) { bf = x; best = c; } } }); return best; }
  var CAPITAL = [['b', 'e'], ['t', 'r'], ['j', 'l'], ['f', 'e'], ['f', 'p'], ['g', 'c'], ['l', 'e'], ['i', 'l']];
  function trocar(w, so, cap) {
    var vis = {}, best = null, bf = -99, seg = -99; if (cap && w.length > 6) CAPITAL.forEach(function (t) { if (w[0] === t[0] && f(t[1] + w.slice(1)) > -5.6) vis[t[1] + w.slice(1)] = f(t[1] + w.slice(1)); });
    function passo(v, n, pen) { TROCA.forEach(function (t) { if (so && t[2] > (so > 1 ? 0.1 : 0.3)) return; if (n > 1 && t[2] > 0.1) return; var i = -1; while ((i = v.indexOf(t[0], i + 1)) >= 0) { var c = v.slice(0, i) + t[1] + v.slice(i + t[0].length); if (c === w) continue; var x = f(c), k = pen + t[2]; if (x > MIN) { x -= k; if (vis[c] >= x) continue; vis[c] = x; } else if (n < 2 && w.length > 6) passo(c, 2, 1.2 + t[2]); } }); }
    passo(w, 1, 0); Object.keys(vis).forEach(function (c) { var x = vis[c]; if (x > bf) { seg = bf; bf = x; best = c; } else if (x > seg) seg = x; });
    return best && bf > (w.length < 5 ? -4.6 : -5.9) && bf - seg > 0.9 ? best : null;
  }
  function vizinho(w) {
    var best = null, bf = -7.4, seg = -99, visto = {}; function v(c) { if (visto[c]) return; visto[c] = 1; var x = f(c); if (x > bf) { seg = best ? bf : seg; bf = x; best = c; } else if (x > seg) seg = x; }
    for (var i = 1; i < w.length - 1; i++) { var a = w.slice(0, i), z = w.slice(i + 1); v(a + z); ABC.forEach(function (c) { if (c !== w[i]) v(a + c + z); v(a + c + w[i] + z); }); } return best && bf - seg > 1 ? best : null;
  }
  function separar(w) { for (var i = 1, best = null, bs = -99; i < w.length; i++) { var a = w.slice(0, i), b = w.slice(i), x = f(a) + f(b); if (a.length > 2 && b.length > 2 && f(a) > -4.4 && f(b) > -4.4 && x > bs) { bs = x; best = [a, b]; } } return best; }
  function colada(p) {
    var w = p.toLowerCase(), r = null; if (w.length < 4 || p.slice(1) !== p.slice(1).toLowerCase() || D.F.has(w)) return null;
    for (var i = 1; i < w.length; i++) if (cola.has(w.slice(0, i)) && cola.has(w.slice(i))) { if (r) return null; r = [p.slice(0, i), p.slice(i)]; }
    if (r || conhece(w)) return r;
    // "ofthose", "thegovernment": artigo ou preposição + palavra comum, em palavra que não existe
    var m = lg === 'en' ? /^(of|the|to|in|and|for|with|by|from)(.{5,})$/.exec(w) : null; return m && f(m[2]) > -4.6 && !trocar(w) ? [p.slice(0, m[1].length), p.slice(m[1].length)] : null;
  }
  // nome com acento em livro inglês ("Guzmán", "León", "República") fica; só perde o acento a palavra com cara de inglesa ("Intérnational")
  var INGLES = /(?:tions?|tional|ments?|ing|ous|ity|ive|ly|ness|isms?|ists?|ates?|ades?|ents?|ences?|ances?|[ai]ble|ship|ght|ther)$/;
  function longe(a, b) { var L = [], i, j; for (j = 0; j <= b.length; j++) L[j] = j; for (i = 1; i <= a.length; i++) { var d = L[0]; L[0] = i; for (j = 1; j <= b.length; j++) { var u = L[j]; L[j] = Math.min(L[j] + 1, L[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = u; } } return L[b.length] / Math.max(a.length, b.length); }
  // ANTES: a correção por letra parecida vinha antes do palpite do outro leitor: "Jegal" (legal) virava "Legal", "wonder- / Ling" (ing) ficava.
  // AGORA: se a lida não é palavra e a do outro leitor é, vale a dele; se as duas são, vale a dele só quando é bem mais comum ("people fried to" / tried, "The Star" / State), e a outra fica como dúvida; sempre parecidas. antes/depois: a outra metade, em palavra partida na linha
  // meio: no meio da frase, a capital que só o primeiro leitor viu, com nota baixa, não vale ("and Very few")
  function outroLeitor(w, antes, depois, meio, livro) {
    if (!w.dv || w.nota || w.t1 && w.t1 === w.dv) return; var q = /^([^A-Za-zÀ-ÿ0-9]*)([\s\S]*?)([^A-Za-zÀ-ÿ0-9]*)$/.exec(w.t), m = q[2], d = /^[^A-Za-zÀ-ÿ0-9]*([\s\S]*?)[^A-Za-zÀ-ÿ0-9]*$/.exec(w.dv)[1];
    if (meio && w.c < 80 && /^[A-ZÀ-Þ][a-zà-ÿ]+$/.test(m) && d === m.toLowerCase() && f(d) > -5.5) { w.t1 = w.t; w.t = q[1] + d + q[3]; w.dv = null; return; }
    if (/^[a-z]*(?:[a-z][A-Z]|[A-Z]{2})[A-Za-z]*[a-z]$/.test(m) && !/^Ma?c/.test(m) && semAcento(d) === m.toLowerCase() && conhece(m)) { w.t1 = w.t; w.t = q[1] + m.toLowerCase() + q[3]; w.dv = null; return; }   // "gloBal", "SOUrces"
    if (!d || /[^A-Za-zÀ-ÿ'’-]/.test(d) || m.toLowerCase() === d.toLowerCase() || Math.abs(m.length - d.length) > 3 || d.length < 2 && !antes && !depois || longe(semAcento(m.toLowerCase()), semAcento(d.toLowerCase())) > 0.5) return;
    function sabe(t) { return antes ? conhece(antes + t) : depois ? conhece(t + depois) : t.split('-').every(function (x) { return x.length > 1 ? conhece(x) : /^[aio]$/i.test(x); }); }
    var km = sabe(m), kd = sabe(d); if (!kd || km && (w.c > 78 || antes || depois || semAcento(m) === semAcento(d) || f(d.toLowerCase()) - f(m.toLowerCase()) < (d.length < 3 ? 1.2 : 0.55) || m[0] !== m[0].toLowerCase() && livro && livro.get(m.toLowerCase()) >= 3) && !(km && w.c <= 78 && /^[A-ZÀ-Þ]/.test(m) && /^[A-ZÀ-Þ]/.test(d) && livro && livro.get(d.toLowerCase()) >= 5 && livro.get(d.toLowerCase()) > (livro.get(m.toLowerCase()) || 0) * 3)) return;   // nome que o livro repete: "May culture" / Maya
    w.t1 = w.t; w.t = q[1] + d + q[3]; if (km) w.dv = w.t1; else { w.dv = null; w.c = Math.max(w.c, 85); }
  }
  function corrigir(p, conf, livro) {
    var w = p.toLowerCase(), nome = p[0] !== w[0], n = livro ? livro.get(w) || 0 : 0, r;
    if (lg === 'es' && /^I[a-zà-ÿ]{2}/.test(p) && !conhece(w) && conhece(w.replace(/^i/, 'l'))) return { t: w.replace(/^i/, 'l'), ok: true, troca: true };   // "Ilevar" = "llevar"
    if (conhece(w)) return { t: p, ok: true };
    r = acentuar(w); if (r && n < 3 && !(nome && (conf > 80 || lg === 'en' && !INGLES.test(r)))) return { t: comoEra(p, r), ok: true };
    if (n < 3 && w.length > 3 && !/['’]/.test(w)) {
      r = trocar(w, conf >= 95 ? 2 : conf >= 88 ? 1 : 0, nome && conf < 93); if (r && (!nome || conf < 92 || /rn/.test(r) && !/rn/.test(w)) && f(r) > (conf >= 92 ? -5.4 : -5.9)) return { t: p[0] === 'J' && r[0] === 'l' && p.slice(1) === w.slice(1) ? r : comoEra(p, r), ok: true, troca: true }; }   // "at the Jevel of": o J era um l
    if (/['’]/.test(w) && conf < 90) { var ap = /^(.{4,})(['’](?:s|t|d|ll|re|ve|m)?)$/.exec(p); if (ap && lg === 'en') { r = corrigir(ap[1], conf, livro); if (r.troca) return { t: r.t + ap[2], ok: true, troca: true }; } }
    return { t: p, ok: n >= 3 };
  }
  return { lg: lg, corrigir: corrigir, outroLeitor: outroLeitor, conhece: conhece, substantivo: function () { return null; }, letraFalhada: function () { return null; }, comoEra: comoEra, f: f, acentuar: acentuar, trocar: trocar, separar: separar, colada: colada, vizinho: vizinho, entre: function (a, b, livro) { return entre(D, a, b, livro); }, cara: function (w) { return cara(D, w).min; }, aprender: function (livro) { aprender(D, livro); }, juntas: function (a, b, livro) { return juntas(D, a, b, livro); }, troca: trocaLivre, sosia: sosia, MIN: MIN };
}
// ── A palavra que existe entre as duas leituras ─────────────────────────────
// ANTES: a conferência oferecia as duas leituras mesmo quando nenhuma era palavra ("Teizoira" ou "Teilreira"): em 25 de 45 pares assim, medidos com o texto certo, nenhuma das duas
// servia. AGORA: procura a palavra de verdade mais perto das DUAS ("Teixeira"): letra parecida pesa menos, palavra comum e palavra que o livro usa pesam mais. Na dúvida, não oferece nada
function trocaLivre(a, b) { return troca(semAcento(a.toLowerCase()), semAcento(b.toLowerCase()), 99); }
var PAR = {}, LETRA = {}; 'm|rn rn|m m|in in|m ni|m m|ni n|ii ii|n u|ii ii|u h|li li|h d|cl cl|d n|ri ri|n w|vv vv|w'.split(' ').forEach(function (k) { PAR[k] = 1; });
'ce eo ea ao co ec oe ae oa oc bh hb un nu il li lt tl it ti ft tf rt tr ct tc fi if sa as gq qg vy yv ij ji fp pf nr rn'.split(' ').forEach(function (k) { LETRA[k] = 1; });
function troca(a, b, lim) {   // quantas letras separam a leitura da palavra (parecidas contam 0,6; "rn" por "m", 0,5)
  var n = b.length, P = null, A = [], C, i, j, v, mn; for (j = 0; j <= n; j++) A[j] = j;
  for (i = 1; i <= a.length; i++) { C = [i]; mn = i; for (j = 1; j <= n; j++) { v = Math.min(A[j] + 1, C[j - 1] + 1, A[j - 1] + (a[i - 1] === b[j - 1] ? 0 : LETRA[a[i - 1] + b[j - 1]] ? 0.6 : 1));
      if (j > 1 && PAR[a[i - 1] + '|' + b[j - 2] + b[j - 1]]) v = Math.min(v, A[j - 2] + 0.5); if (P && PAR[a[i - 2] + a[i - 1] + '|' + b[j - 1]]) v = Math.min(v, P[j - 1] + 0.5); C[j] = v; if (v < mn) mn = v; } if (mn > lim) return 99; P = A; A = C; }
  return A[n];
}
// as duas leituras quase iguais e nenhuma no dicionário: junta as letras boas de cada uma ("empregadinbo" + "empregadínho" = "empregadinho"). cara: o trio de letras mais raro da palavra
// (quantas palavras da língua têm "inb"?); com um trio que não existe, não é palavra
function aprender(D, livro) {   // as palavras que o próprio livro repete também contam (grafia antiga, outra língua, nomes)
  D.trios = new Map(); function por(p) { p = '^' + p + '$'; for (var i = 0; i < p.length - 2; i++) { var k = p.substr(i, 3); D.trios.set(k, (D.trios.get(k) || 0) + 1); } }
  D.F.forEach(function (fr, p) { if (fr >= -6.6) por(p); }); if (livro) livro.forEach(function (n, p) { if (n > 1 && !D.F.has(p) && /^[a-zà-ÿ]{4,}$/.test(p)) for (var i = 0; i < 4; i++) por(p); }); }
function cara(D, w) {
  if (!D.trios) aprender(D);
  w = '^' + w.toLowerCase() + '$'; var m = 1e9, s = 0; for (var i = 0; i < w.length - 2; i++) { var n = D.trios.get(w.substr(i, 3)) || 0; if (n < m) m = n; s += Math.log(n + 0.1); } return { min: m, soma: s / Math.max(1, w.length - 2) }; }
// formas que o dicionário não traz, mas a palavra de origem sim: "encaminhará", "boicotagem", "empregadinho"
function derivada(D, w) { var m = /^(.{3,}[aeiô]r)(?:á|ás|ão|ei|emos|ia|iam|íamos)$/.exec(w) || /^(.{4,}[ao])mente$/.exec(w); if (m) return D.F.has(m[1]); m = /^(.{3,})(?:agem|agens|inh[ao]s?|ador[ae]?s?)$/.exec(w); return !!m && (D.F.has(m[1] + 'ar') || /inh[ao]s?$/.test(w) && (D.F.has(m[1] + 'o') || D.F.has(m[1] + 'a'))); }
function juntas(D, a, b, livro) {
  a = a.toLowerCase(); b = b.toLowerCase(); var n = a.length, m = b.length, T = [], i, j, seg = [], x = '', y = ''; for (i = 0; i <= n; i++) { T[i] = [i]; for (j = 1; j <= m; j++) T[i][j] = !i ? j : Math.min(T[i - 1][j] + 1, T[i][j - 1] + 1, T[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); }
  for (i = n, j = m; i || j;) { if (i && j && a[i - 1] === b[j - 1] && T[i][j] === T[i - 1][j - 1]) { if (x || y) { seg.unshift([x, y]); x = y = ''; } seg.unshift([a[i - 1]]); i--; j--; } else if (i && j && T[i][j] === T[i - 1][j - 1] + 1) { x = a[--i] + x; y = b[--j] + y; seg.unshift([x, y]); x = y = ''; } else if (i && T[i][j] === T[i - 1][j] + 1) { x = a[--i] + x; } else y = b[--j] + y; } if (x || y) seg.unshift([x, y]);
  if (seg.filter(function (s) { return s.length > 1; }).length > 5) return null; var o = ['']; seg.forEach(function (s) { o = s.length < 2 || s[0] === s[1] ? o.map(function (p) { return p + s[0]; }) : [].concat.apply([], s.concat(s.map(semAcento)).filter(function (t, i, q) { return q.indexOf(t) === i; }).map(function (t) { return o.map(function (p) { return p + t; }); })); });
  var best = null, bs = -99; o.forEach(function (w) { var v = D.F.has(w) || livro && livro.get(w) > (w === a || w === b ? 4 : 1) || derivada(D, w) ? 50 + (D.F.get(w) || -5) : cara(D, w).soma - (w.length === a.length && semAcento(w) === w && semAcento(a) === w && a !== w && b !== w ? 0.5 : 0); if (v > bs) { bs = v; best = w; } }); return best && { t: best, certa: bs > 20, min: cara(D, best).min };
}
function letras(s) { for (var m = 0, i = 0; i < s.length; i++) m |= 1 << (s.charCodeAt(i) - 97); return m; }
function bits(v) { for (var n = 0; v; v &= v - 1) n++; return n; }
function entre(D, a, b, livro) {
  function so(t) { t = t || ''; return /^[^A-Za-zÀ-ÿ]*[A-Za-zÀ-ÿ]{4,}[^A-Za-zÀ-ÿ]*$/.test(t) ? semAcento(t.toLowerCase()).replace(/[^a-z]/g, '') : ''; }
  a = so(a); b = so(b) || a; if (a.length < 5) return null;
  if (!D.pontas) { D.pontas = new Map(); D.F.forEach(function (fr, w) { if (w.length < 4 || fr < -7.3) return; var s = semAcento(w), e = [w, s, fr, letras(s)]; ['<' + s.slice(0, 2), '>' + s.slice(-2)].forEach(function (k) { var g = D.pontas.get(k); if (!g) D.pontas.set(k, g = []); g.push(e); }); }); D.pontas.forEach(function (g) { g.sort(function (p, q) { return q[2] - p[2]; }); }); }
  var L = Math.max(a.length, b.length), m = Math.min(a.length, b.length), perto = a !== b && troca(a, b, 9) <= 0.25 * L, best = null, bs = -11.3, seg = -99, vice = '', vis = new Set(), la = letras(a), lb = letras(b);
  ['<' + a.slice(0, 2), '>' + a.slice(-2), '<' + b.slice(0, 2), '>' + b.slice(-2)].forEach(function (k, i, ks) { if (ks.indexOf(k) === i) (D.pontas.get(k) || []).forEach(function (e) {
    var s = e[1], n = s.length; if (n < m - 1 || n > L + 2 || vis.has(e[0])) return; vis.add(e[0]);
    var q = livro && livro.get(e[0]) || 0, bonus = q ? Math.min(1.5, 0.6 + Math.log10(q)) : 0, ma = 0.5 * Math.max(bits(la & ~e[3]), bits(e[3] & ~la)), mb = 0.5 * Math.max(bits(lb & ~e[3]), bits(e[3] & ~lb)), teto = perto ? 2 : Math.min(2.2, 0.26 * n);   // o mínimo que as letras diferentes já custam: quem não tem chance nem é medido
    if (ma > teto && mb > teto || e[2] + bonus - 1.3 * (Math.min(ma, 3.5) + Math.min(mb, 3.5)) * 8 / Math.max(6, n) < bs - 0.5) return;
    var x = troca(a, s, 3.5), y = a === b ? x : x > teto && mb > teto ? 99 : troca(b, s, x > teto ? teto : 3.5), t = a === b ? 2 * x : Math.min(x, 3.5) + Math.min(y, 3.5); if (t > (a === b ? 0.5 : perto ? 0.42 : 0.62) * n || Math.min(x, y) > teto) return;
    var p = e[2] - 1.3 * t * 8 / Math.max(6, n) + bonus;
    if (p > bs) { if (best && semAcento(best) !== s) { seg = bs; vice = best; } bs = p; best = e[0]; } else if (p > seg && !(best && semAcento(best) === s)) { seg = p; vice = e[0]; } }); });
  if (best && bs - seg <= 0.45 && (best + 's' === vice || vice + 's' === best)) return a.length >= Math.max(best.length, vice.length) === best.length > vice.length ? best : vice;   // singular ou plural: decide o tamanho
  return best && bs - seg > 0.45 ? best : null;
}
var api = { carregar: carregar, criar: criar, entre: entre, semAcento: semAcento };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EpublyDicionario = api;
})(typeof self !== 'undefined' ? self : this);
