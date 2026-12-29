// Gera /en/index.html e /es/index.html a partir do index.html (28/12/2026). Chamado por gerar.js.
// O conversor continua num arquivo só: aqui os textos marcados com data-i18n saem já traduzidos no HTML, com título,
// descrição, canonical e hreflang do idioma. NÃO edite en/index.html nem es/index.html à mão.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function lerSite(root) { return fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/\r\n/g, '\n'); }

// Os dicionários I18N e LINKS do próprio site.
function lerTextos(html) {
  const pega = (ini) => {
    const i = html.indexOf(ini); if (i < 0) throw new Error('não achei ' + ini);
    const fim = html.indexOf('\n};', i); return html.slice(i, fim + 3);
  };
  const ctx = {};
  vm.runInNewContext(pega('var I18N = {') + '\n' + pega('var LINKS = {'), ctx);
  return { I18N: ctx.I18N, LINKS: ctx.LINKS };
}

const attr = s => String(s).replace(/&(?!#?\w+;)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function traduzirCorpo(html, T, links) {
  // Só o HTML: os trechos <script> e <style> passam intactos.
  return html.split(/(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->)/).map((parte, i) => {
    if (i % 2) return parte;
    const re = /<([a-z][a-z0-9]*)\b[^>]*>/g;
    let sai = '', pos = 0, m;
    while ((m = re.exec(parte))) {
      let tag = m[0];
      const val = n => { const x = tag.match(new RegExp('\\s' + n + '="([^"]*)"')); return x && x[1]; };
      const por = (n, v) => { tag = new RegExp('\\s' + n + '="').test(tag) ? tag.replace(new RegExp('(\\s' + n + '=")[^"]*"'), (_, a) => a + attr(v) + '"') : tag.replace(/\s*(\/?)>$/, ` ${n}="${attr(v)}"$1>`); };
      const [aria, alt, tit, ir, chave] = ['data-i18n-aria', 'data-i18n-alt', 'data-i18n-title', 'data-ir', 'data-i18n'].map(val);
      if (aria && T[aria] != null) por('aria-label', T[aria]);
      if (alt && T[alt] != null) por('alt', T[alt]);
      if (tit && T[tit] != null) por('title', T[tit]);
      if (ir) por('href', links(ir));
      sai += parte.slice(pos, m.index) + tag;
      pos = m.index + m[0].length;
      if (chave && T[chave] != null) {
        // fim do elemento: conta aberturas e fechamentos da mesma tag
        const r2 = new RegExp('<(/?)' + m[1] + '\\b[^>]*>', 'g'); r2.lastIndex = pos;
        let n = 1, f;
        while (n && (f = r2.exec(parte))) n += f[1] ? -1 : 1;
        if (n) throw new Error('elemento sem fechamento: ' + chave);
        sai += T[chave]; pos = f.index;
      }
      re.lastIndex = pos;
    }
    return sai + parte.slice(pos);
  }).join('');
}

function paginaIdioma(html, lang, textos, SITE) {
  const T = textos.I18N[lang], url = `${SITE}/${lang}/`;
  const links = k => (textos.LINKS[lang] || {})[k] || textos.LINKS.pt[k];
  const troca = (s, re, novo) => { if (!re.test(s)) throw new Error('não achei ' + re); return s.replace(re, novo); };
  const meta = (s, nome, v) => troca(s, new RegExp(`(<meta (?:name|property)="${nome}" content=")[^"]*"`), (_, a) => a + attr(v) + '"');
  let s = traduzirCorpo(html, T, links);
  s = troca(s, /<html lang="pt-BR">/, `<html lang="${lang}" data-pagina="${lang}">`);
  s = troca(s, /<title>[^<]*<\/title>/, `<title>${attr(T.docTitle)}</title>`);
  s = troca(s, /<meta name="keywords"[^>]*>\n/, '');
  s = troca(s, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  s = meta(s, 'description', T.docDesc);
  s = meta(s, 'og:url', url); s = meta(s, 'og:title', T.docTitle); s = meta(s, 'og:description', T.docDesc);
  s = meta(s, 'og:locale', lang === 'en' ? 'en_US' : 'es_ES');
  s = meta(s, 'og:image:alt', T.docTitle);
  s = meta(s, 'twitter:title', T.docTitle); s = meta(s, 'twitter:description', T.docDesc);
  s = troca(s, /(<b id="langCurrentLabel">)PT/, `$1${lang.toUpperCase()}`);
  return s;
}

module.exports = { lerSite, lerTextos, paginaIdioma };
