// Gera as páginas de guia do Epubly (SEO) a partir do conteúdo abaixo.
// Uso: node paginas-guia/gerar.js  (na pasta do projeto). Saída: <slug>/index.html, guias/index.html,
// sitemap.xml. Depois copie essas pastas, assets/ e sitemap.xml para o clone do site e dê push.
//
// Por quê (12/12/2026): o conversor é uma página só, e o Google só a encontra por "PDF para EPUB".
// Cada guia responde a uma busca concreta de quem já tem o problema ("como ler PDF no Kindle",
// "PDF escaneado para EPUB", "KOReader OPDS") e leva ao conversor. Regra: só fatos que o próprio
// site já afirma (Manual, PRODUCT.md); nada de número de usuários, depoimento ou promessa.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://epubly.app';
const HOJE = '2026-12-12';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ── Conteúdo ────────────────────────────────────────────────────────────────
const GUIAS = [
  {
    slug: 'pdf-escaneado-para-epub',
    titulo: 'Converter PDF escaneado para EPUB',
    seoTitle: 'Converter PDF escaneado para EPUB, com OCR, grátis · Epubly',
    descricao: 'Transforme PDF escaneado, xerox ou foto de livro em EPUB com texto que se ajusta à tela do Kindle, Kobo ou celular. OCR no navegador, sem cadastro.',
    resumo: 'Xerox, scan e foto de livro viram EPUB com texto de verdade.',
    lede: 'PDF escaneado é uma pilha de fotos de páginas: não dá para aumentar a letra, grifar nem buscar. O Epubly lê essas páginas com OCR e monta um EPUB com texto que se ajusta à tela.',
    corpo: `
<h2>Como saber se o seu PDF é escaneado</h2>
<p>Abra o PDF e tente selecionar uma frase com o mouse ou o dedo. Se a seleção pega a página inteira como um bloco, ou não pega nada, o PDF é escaneado. Se você consegue marcar palavra por palavra, o texto já está no arquivo.</p>
<p>Você não precisa decidir isso sozinho: o Epubly verifica o arquivo e só usa OCR nas páginas que precisam.</p>

<h2>Passo a passo</h2>
<ol>
  <li>Abra o <a href="/">Epubly</a> e solte o PDF na tela do aparelho (ou toque para escolher o arquivo).</li>
  <li>Confira título, autor e idioma, que vêm preenchidos a partir do arquivo. Se quiser só um capítulo, informe as páginas.</li>
  <li>Toque em converter. Um livro inteiro leva alguns minutos; a barra mostra o tempo estimado.</li>
  <li>Baixe o EPUB ou mande direto ao e-reader.</li>
</ol>

<h2>O que o Epubly faz além de ler o texto</h2>
<dl class="facts">
  <div><dt>Sumário</dt><dd>Títulos de capítulo viram um sumário navegável no e-reader.</dd></div>
  <div><dt>Notas de rodapé</dt><dd>São separadas do meio do texto em vez de aparecerem coladas aos parágrafos.</dd></div>
  <div><dt>Duas colunas</dt><dd>Artigos em duas colunas são lidos na ordem certa.</dd></div>
  <div><dt>Páginas duplas</dt><dd>Livro fotografado aberto, com duas páginas por imagem, é separado em páginas.</dd></div>
</dl>

<h2>Quanto custa</h2>
<p>O OCR usa um modelo de IA pago pelo projeto. PDF escaneado tem <strong>150 páginas grátis por mês</strong>; acima disso, as páginas vêm de doações. PDF com texto selecionável é sempre gratuito, porque é lido no próprio navegador.</p>

<h2>O que ainda não sai bem</h2>
<ul>
  <li>Tabelas e fórmulas entram como imagem.</li>
  <li>Manuscritos e páginas muito borradas geram erros de leitura.</li>
  <li>PDF protegido por senha não abre.</li>
</ul>

<h2>Perguntas frequentes</h2>
<dl class="faq">
  <dt>Meu PDF fica guardado em algum lugar?</dt>
  <dd>O PDF é aberto no seu navegador. Em PDF escaneado, as imagens das páginas são enviadas ao serviço de OCR e não ficam guardadas.</dd>
  <dt>Preciso instalar algum programa?</dt>
  <dd>Não. Funciona no navegador do computador ou do celular, sem cadastro.</dd>
  <dt>Dá para converter só um trecho?</dt>
  <dd>Sim. Informe as páginas no campo “Páginas” antes de converter. Isso também economiza a cota de OCR.</dd>
</dl>`,
  },
  {
    slug: 'pdf-no-kindle',
    titulo: 'Como ler PDF no Kindle sem letra miúda',
    seoTitle: 'Como ler PDF no Kindle sem letra miúda · Epubly',
    descricao: 'PDF no Kindle fica com letra pequena e não se ajusta à tela. Converta para EPUB e envie pelo Send to Kindle ou por e-mail. Funciona com PDF digital e escaneado.',
    resumo: 'Converter para EPUB e enviar pelo Send to Kindle ou por e-mail.',
    lede: 'O Kindle mostra o PDF como uma folha impressa encolhida: a letra fica miúda e aumentar o zoom obriga a arrastar a página. Convertido em EPUB, o texto se ajusta à tela e você escolhe o tamanho da letra.',
    corpo: `
<h2>Por que o PDF fica ruim no Kindle</h2>
<p>PDF guarda a posição exata de cada letra numa página de tamanho fixo, pensada para papel A4. A tela do Kindle tem cerca de 6 a 7 polegadas, então a página inteira é reduzida para caber. EPUB guarda o texto sem página fixa: o aparelho refaz as linhas no tamanho de letra que você escolher, e grifos e anotações funcionam como num livro comprado.</p>

<h2>Passo a passo</h2>
<ol>
  <li>Abra o <a href="/">Epubly</a> e solte o PDF. Funciona com PDF digital e com PDF escaneado.</li>
  <li>Confira título e autor. É o nome que aparece na biblioteca do Kindle.</li>
  <li>Converta e baixe o EPUB.</li>
  <li>Envie ao Kindle por um dos dois caminhos abaixo.</li>
</ol>

<h3>Pelo Send to Kindle</h3>
<p>Entre em <a href="https://www.amazon.com/sendtokindle" rel="noopener">amazon.com/sendtokindle</a> com a sua conta da Amazon, arraste o EPUB e envie. O arquivo aparece no Kindle em alguns minutos, com o Wi-Fi ligado.</p>

<h3>Por e-mail</h3>
<p>Mande o EPUB como anexo para o seu endereço @kindle.com. O e-mail de onde você envia precisa estar autorizado em <strong>Amazon → Conteúdo e dispositivos → Preferências → Documentos pessoais</strong>. É lá também que aparece o seu endereço @kindle.com.</p>
<p>No Epubly, ao terminar a conversão, há um atalho que baixa o EPUB e abre o e-mail já endereçado.</p>

<div class="note"><p>Copiar o EPUB pelo cabo USB não funciona no Kindle: ele não abre EPUB direto da memória. Use o Send to Kindle ou o e-mail, que convertem o arquivo para o formato do aparelho.</p></div>

<h2>Perguntas frequentes</h2>
<dl class="faq">
  <dt>E se o PDF for escaneado?</dt>
  <dd>O Epubly passa as páginas por OCR e monta o EPUB com texto de verdade. Veja <a href="/pdf-escaneado-para-epub/">como converter PDF escaneado</a>.</dd>
  <dt>Por que não mandar o PDF direto pelo Send to Kindle?</dt>
  <dd>A Amazon pode converter PDF digital, mas o resultado costuma perder sumário, notas e a ordem das colunas, e o PDF escaneado continua sendo imagem. O Epubly entende a estrutura do livro antes de montar o EPUB.</dd>
  <dt>Custa alguma coisa?</dt>
  <dd>PDF digital é sempre gratuito. PDF escaneado tem 150 páginas grátis por mês.</dd>
</dl>`,
  },
  {
    slug: 'pdf-no-kobo',
    titulo: 'Como ler PDF no Kobo com o texto ajustado à tela',
    seoTitle: 'Como ler PDF no Kobo com o texto ajustado à tela · Epubly',
    descricao: 'Converta PDF em EPUB para ler no Kobo com letra no tamanho certo, sumário e grifos. Copie pelo cabo USB. Funciona com PDF digital e escaneado.',
    resumo: 'Converter para EPUB e copiar pelo cabo USB.',
    lede: 'O Kobo abre PDF, mas como página fixa: letra pequena, zoom e rolagem de lado. Em EPUB o texto reflui na tela, e você ajusta letra, margem e espaçamento como num livro da loja.',
    corpo: `
<h2>Passo a passo</h2>
<ol>
  <li>Abra o <a href="/">Epubly</a> e solte o PDF, digital ou escaneado.</li>
  <li>Confira título, autor e idioma, e converta.</li>
  <li>Baixe o EPUB.</li>
  <li>Ligue o Kobo ao computador pelo cabo USB e toque em <strong>Conectar</strong> no aparelho.</li>
  <li>Copie o EPUB para a unidade do Kobo que aparece no computador. Ejete e desconecte: o livro aparece na biblioteca.</li>
</ol>

<h2>EPUB ou KEPUB?</h2>
<p>O Kobo lê EPUB normalmente. Para ter os recursos nativos do Kobo, como estatísticas de leitura e tempo restante no capítulo, converta o EPUB para KEPUB com o <a href="https://pgaskin.net/kepubify/" rel="noopener">kepubify</a> antes de copiar.</p>

<h2>Usa KOReader no Kobo?</h2>
<p>Dá para receber os livros sem cabo, pelo catálogo OPDS do Epubly. Veja <a href="/koreader-opds/">como configurar o KOReader</a>.</p>

<h2>Perguntas frequentes</h2>
<dl class="faq">
  <dt>Funciona com PDF escaneado?</dt>
  <dd>Sim. As páginas passam por OCR; veja <a href="/pdf-escaneado-para-epub/">como funciona com PDF escaneado</a>.</dd>
  <dt>Preciso instalar o Calibre?</dt>
  <dd>Não. O Epubly roda no navegador e entrega o EPUB pronto para copiar.</dd>
</dl>`,
  },
  {
    slug: 'koreader-opds',
    titulo: 'Mandar livros para o KOReader sem cabo, pelo catálogo OPDS',
    seoTitle: 'KOReader: receber livros sem cabo pelo catálogo OPDS · Epubly',
    descricao: 'Configure uma vez o catálogo OPDS do Epubly no KOReader e baixe no aparelho os EPUBs que você converteu, sem cabo e sem conta.',
    resumo: 'Configure uma vez e baixe os EPUBs convertidos direto no aparelho.',
    lede: 'O KOReader sabe baixar livros de catálogos OPDS. O Epubly dá a você um catálogo pessoal: os EPUBs que você converte aparecem lá, e o aparelho baixa pelo Wi-Fi.',
    corpo: `
<h2>Configurar uma vez</h2>
<ol>
  <li>No <a href="/">Epubly</a>, toque em <strong>No e-reader</strong> no topo da página e copie a sua URL pessoal.</li>
  <li>No KOReader, abra <strong>Pesquisar → Catálogo OPDS</strong> e toque em <strong>+</strong>.</li>
  <li>Em nome, escreva <code>Epubly</code>. Em endereço, cole a URL e salve.</li>
</ol>
<p>A URL é curta, para dar para digitar no próprio aparelho se for preciso.</p>

<h2>Mandar um livro</h2>
<ol>
  <li>No Epubly, antes de converter, marque <strong>Guardar no meu catálogo do KOReader (24 h)</strong>.</li>
  <li>Converta normalmente.</li>
  <li>No KOReader, abra o catálogo Epubly e toque no livro para baixar.</li>
</ol>

<div class="note"><p>A URL funciona como senha: quem tiver o endereço vê os seus livros. Os EPUBs ficam 24 horas no catálogo e depois são apagados. Sem marcar a opção, o EPUB não sai do seu navegador.</p></div>

<h2>Perguntas frequentes</h2>
<dl class="faq">
  <dt>Preciso criar conta?</dt>
  <dd>Não. O endereço pessoal é gerado no seu navegador.</dd>
  <dt>Funciona em qual aparelho?</dt>
  <dd>Em qualquer aparelho com KOReader: Kobo, Kindle desbloqueado, PocketBook, Boox ou Android.</dd>
  <dt>E se eu usar outro navegador?</dt>
  <dd>Cada navegador tem o seu endereço. Use o mesmo navegador para converter e para copiar a URL.</dd>
</dl>`,
  },
  {
    slug: 'texto-academico-no-kindle',
    titulo: 'Ler xerox, artigo e capítulo da faculdade no Kindle',
    seoTitle: 'Xerox, artigo e texto da faculdade no Kindle ou Kobo · Epubly',
    descricao: 'Transforme a xerox escaneada, o capítulo avulso ou o artigo em duas colunas em EPUB para ler no Kindle ou Kobo, com notas separadas e citação ABNT pronta.',
    resumo: 'Xerox escaneada, capítulo avulso e artigo em duas colunas.',
    lede: 'Texto de faculdade costuma chegar do pior jeito para ler numa tela: xerox escaneada torta, capítulo avulso por mensagem, artigo em duas colunas. O Epubly foi feito para esse material.',
    corpo: `
<h2>O que o Epubly resolve nesse tipo de texto</h2>
<dl class="facts">
  <div><dt>Xerox escaneada</dt><dd>As páginas passam por OCR e viram texto que se ajusta à tela.</dd></div>
  <div><dt>Duas colunas</dt><dd>O artigo é lido na ordem certa, coluna por coluna.</dd></div>
  <div><dt>Notas de rodapé</dt><dd>Saem do meio do texto em vez de interromper o parágrafo.</dd></div>
  <div><dt>Citações longas</dt><dd>Ficam recuadas, como no original.</dd></div>
</dl>

<h2>Citação ABNT pronta</h2>
<p>Ao terminar a conversão, o Epubly monta a referência ABNT a partir do próprio texto. Dá para copiar ou baixar um arquivo .ris para importar no Zotero.</p>

<h2>Passo a passo</h2>
<ol>
  <li>Abra o <a href="/">Epubly</a> no computador ou no celular e solte o PDF.</li>
  <li>Se a xerox junta vários textos, informe só as páginas do que você vai ler.</li>
  <li>Converta e baixe o EPUB.</li>
  <li>Mande ao e-reader: veja os guias do <a href="/pdf-no-kindle/">Kindle</a>, do <a href="/pdf-no-kobo/">Kobo</a> e do <a href="/koreader-opds/">KOReader</a>.</li>
</ol>

<h2>Perguntas frequentes</h2>
<dl class="faq">
  <dt>Grifos e anotações funcionam?</dt>
  <dd>Sim. Em EPUB o texto é texto de verdade, então dá para grifar, anotar e buscar palavras no e-reader.</dd>
  <dt>Quanto custa?</dt>
  <dd>PDF com texto selecionável é sempre gratuito. Xerox escaneada tem 150 páginas grátis por mês, o bastante para vários textos.</dd>
  <dt>E tabela, gráfico e fórmula?</dt>
  <dd>Entram como imagem no EPUB.</dd>
</dl>`,
  },
];

// ── Moldura comum ───────────────────────────────────────────────────────────
const CSP = "default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com; object-src 'none'; base-uri 'self'; form-action 'none'";
const ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='5' y='2' width='22' height='28' rx='4' fill='%231D2125'/%3E%3Crect x='8' y='5' width='16' height='19' fill='%23E4E5E0'/%3E%3Crect x='10.5' y='9' width='11' height='1.6' fill='%232340C8'/%3E%3Crect x='10.5' y='12.5' width='11' height='1.2' fill='%237B8087'/%3E%3Crect x='10.5' y='15.5' width='8' height='1.2' fill='%237B8087'/%3E%3C/svg%3E";

function pagina({ url, seoTitle, descricao, h1, lede, corpo, crumbs, ldExtra, navAtual }) {
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: seoTitle, description: descricao, inLanguage: 'pt-BR', dateModified: HOJE,
        isPartOf: { '@type': 'WebSite', name: 'Epubly', url: SITE + '/' } },
      { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: c[1] })) },
    ].concat(ldExtra || []),
  };
  const migalhas = crumbs.slice(0, -1).map(c => `<a href="${c[1].replace(SITE, '')}">${esc(c[0])}</a> / `).join('') + esc(crumbs[crumbs.length - 1][0]);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(seoTitle)}</title>
<meta name="description" content="${esc(descricao)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(seoTitle)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Epubly">
<meta name="twitter:card" content="summary">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#E4E2DD">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="icon" href="${ICON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Literata:opsz,wght@7..72,400..650&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/guia.css">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-D4R83PBQC6"></script>
<script src="/assets/guia.js"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<a class="sr-only" href="#conteudo">Ir para o conteúdo</a>
<header class="top">
  <div class="wrap">
    <a class="brand" href="/">epubly</a>
    <ul class="nav">
      <li><a href="/">Converter</a></li>
      <li><a href="/guias/"${navAtual ? ' aria-current="page"' : ''}>Guias</a></li>
    </ul>
  </div>
</header>
<main id="conteudo">
  <div class="head"><div class="wrap">
    <p class="crumbs">${migalhas}</p>
    <h1>${esc(h1)}</h1>
    <p class="lede">${esc(lede)}</p>
    <div class="cta"><a class="btn" href="/">Converter meu PDF</a><small>Grátis, sem cadastro, no navegador.</small></div>
  </div></div>
  <div class="sheet"><div class="wrap"><article class="doc">
${corpo.trim()}
  </article></div></div>
</main>
<footer class="foot">
  <div class="wrap">
    <a href="/">Epubly</a>
    <a href="/guias/">Todos os guias</a>
    <a href="https://github.com/pdvrx/epubly" rel="noopener">Código-fonte</a>
  </div>
</footer>
</body>
</html>
`;
}

function fimDoGuia(atual) {
  const outros = GUIAS.filter(g => g.slug !== atual).map(g => `<li><a href="/${g.slug}/">${esc(g.titulo)}</a></li>`).join('\n  ');
  return `
<div class="end">
<p>Pronto para converter? O Epubly roda no navegador, sem cadastro.</p>
<a class="btn" href="/">Abrir o conversor</a>
</div>

<h2>Outros guias</h2>
<ul>
  ${outros}
</ul>`;
}

// ── Escrita ─────────────────────────────────────────────────────────────────
function escrever(rel, html) {
  const alvo = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(alvo), { recursive: true });
  fs.writeFileSync(alvo, html);
  console.log('ok', rel);
}

const inicio = ['Epubly', SITE + '/'];
const guiasCrumb = ['Guias', SITE + '/guias/'];

for (const g of GUIAS) {
  const url = `${SITE}/${g.slug}/`;
  escrever(`${g.slug}/index.html`, pagina({
    url, seoTitle: g.seoTitle, descricao: g.descricao, h1: g.titulo, lede: g.lede,
    corpo: g.corpo + fimDoGuia(g.slug),
    crumbs: [inicio, guiasCrumb, [g.titulo, url]],
  }));
}

const lista = GUIAS.map(g => `<li><a href="/${g.slug}/">${esc(g.titulo)}</a><p>${esc(g.resumo)}</p></li>`).join('\n  ');
escrever('guias/index.html', pagina({
  url: SITE + '/guias/',
  seoTitle: 'Guias: PDF no Kindle, Kobo e KOReader · Epubly',
  descricao: 'Guias curtos para ler PDF num e-reader: Kindle, Kobo, KOReader, PDF escaneado e textos acadêmicos.',
  h1: 'Guias para ler PDF num e-reader',
  lede: 'Respostas curtas para levar o PDF ao Kindle, ao Kobo ou ao KOReader, inclusive quando ele é escaneado.',
  corpo: `<ul class="list">\n  ${lista}\n</ul>`,
  crumbs: [inicio, guiasCrumb],
  navAtual: true,
}));

const urls = [SITE + '/', SITE + '/guias/'].concat(GUIAS.map(g => `${SITE}/${g.slug}/`));
escrever('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${HOJE}</lastmod>\n  </url>`).join('\n')}
</urlset>
`);
