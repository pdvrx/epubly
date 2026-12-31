// Gera as páginas de guia do Epubly (SEO) a partir do conteúdo abaixo.
// Uso: node paginas-guia/gerar.js  (na pasta do projeto). Saída: <slug>/index.html, guias/index.html,
// privacidade/index.html, termos/index.html, en/, es/, 404.html e sitemap.xml. Rode também depois de mudar o index.html:
// en/index.html e es/index.html são cópias traduzidas dele (idiomas.js); os guias em inglês e espanhol estão em guias-idiomas.js.
// Depois copie essas pastas, 404.html, assets/ e sitemap.xml para o clone do site e dê push.
//
// Por quê (12/12/2026): o conversor é uma página só, e o Google só a encontra por "PDF para EPUB".
// Cada guia responde a uma busca concreta de quem já tem o problema ("como ler PDF no Kindle",
// "PDF escaneado para EPUB", "KOReader OPDS") e leva ao conversor. Regra: só fatos que o próprio
// site já afirma (Manual, PRODUCT.md); nada de número de usuários, depoimento ou promessa.
'use strict';
const fs = require('fs');
const path = require('path');
const idiomas = require('./idiomas.js');
const { EN, ES, LEGAIS_EN } = require('./guias-idiomas.js');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://epubly.app';
const HOJE = '2026-12-31';
const HOJE_POR_EXTENSO = '31 de dezembro de 2026';
const REPO = 'https://github.com/pdvrx/epubly';
const CONTATO = REPO + '/issues';   // trocar aqui quando houver um e-mail de contato

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ── Imagens de antes e depois ───────────────────────────────────────────────
// Mesmos arquivos, textos alternativos e fontes da seção "Exemplos" da página inicial
// (chaves resAlt* e resSrc* do index.html). Se mudar lá, mude aqui.
const PARES = {
  'escaneado': {
    altA: 'Página escaneada de um livro de 1893, em letra pequena.',
    altB: 'O mesmo trecho no EPUB, em texto ajustado à tela.',
    fonte: 'Exemplo: José de Alencar, <i>Como e porque sou romancista</i> (1893), domínio público.',
  },
  'livro-a4': {
    altA: 'Página A4 de Dom Casmurro reduzida à tela do e-reader.',
    altB: 'O primeiro capítulo de Dom Casmurro no EPUB, com título e texto legível.',
    fonte: 'Exemplo: Machado de Assis, <i>Dom Casmurro</i> (1899), domínio público.',
  },
  'duas-colunas': {
    altA: 'Página de artigo em duas colunas, com letra miúda.',
    altB: 'O mesmo artigo no EPUB, em uma coluna legível.',
    fonte: 'Exemplo: Vieira-da-Silva et al., <i>Ciência &amp; Saúde Coletiva</i>, 2020 (CC BY 4.0).',
  },
  'fluxograma': {
    altA: 'Página do PDF com um fluxograma pequeno.',
    altB: 'O fluxograma no EPUB, como imagem nítida com a legenda embaixo.',
    fonte: 'Exemplo: Diretrizes Brasileiras de Hipertensão Arterial 2020, <i>Arq Bras Cardiol</i> (CC BY 4.0).',
    inteira: true,   // no celular as outras são cortadas embaixo; esta perderia o desenho
  },
};

function par(nome, legenda) {
  const p = PARES[nome];
  const lado = (letra, rotulo, alt) => `
        <figure><figcaption>${rotulo}</figcaption><div class="tela"><img src="/assets/resultados/${nome}-${letra}.webp" width="360" height="504" alt="${esc(alt)}"></div></figure>`;
  return `<div class="exemplo${p.inteira ? ' inteira' : ''}">
      <div class="par">${lado('a', 'Antes, no PDF', p.altA)}${lado('b', 'Depois, no EPUB', p.altB)}
      </div>
      <p>${esc(legenda)} <small>${p.fonte}</small></p>
    </div>`;
}

// ── Conteúdo ────────────────────────────────────────────────────────────────
// Revisão de 31/12/2026: a leitura de escaneado passou para o aparelho. ANTES: os guias citavam opções que saíram da tela ("Duas páginas por
// folha", "Guardar no meu catálogo" antes de converter), cota e um tempo antigo. AGORA: o caminho atual; o que é técnico (OCR, como a leitura
// funciona) fica só aqui, nos guias, e não na tela do conversor.
// Revisão de 28/12/2026 (relatorios/critica-ux-2026-12-28.md, partes B a E).
// ANTES: os guias prometiam citação ABNT (função desligada), "OCR no navegador" e um serviço de OCR
// que não guarda imagens, e chamavam de "digital" o PDF com texto. AGORA: só o que o código faz, e
// "PDF de texto", explicado na primeira vez em cada página. Guia não cita outros conversores.
const GUIAS = [
  {
    slug: 'pdf-escaneado-para-epub', grupo: 'escaneado',
    titulo: 'Converter PDF escaneado para EPUB',
    seoTitle: 'Converter PDF escaneado para EPUB com OCR · Epubly',
    descricao: 'Transforme PDF escaneado, xerox ou foto de livro em EPUB com texto que se ajusta à tela do Kindle, Kobo ou celular. Grátis, lido no seu aparelho, sem cadastro.',
    resumo: 'Xerox, scan e foto de livro viram EPUB com texto que dá para aumentar, grifar e buscar.',
    imagem: par('escaneado', 'A foto da página vira texto: dá para aumentar a letra, buscar e grifar.'),
    lede: 'PDF escaneado é uma pilha de fotos de páginas: não dá para aumentar a letra, grifar nem buscar. O Epubly lê o texto dessas fotos, processo chamado de OCR, e monta um EPUB que se ajusta à tela.',
    fecho: 'Tem uma xerox parada no computador? Teste com um capítulo: informe as páginas dele no campo “Páginas”.',
    corpo: `
<h2>Como saber se o seu PDF é escaneado</h2>
<p>Abra o PDF e tente selecionar uma frase com o mouse ou o dedo. Se a seleção pega a página inteira como um bloco, ou não pega nada, o PDF é escaneado. Se você consegue marcar palavra por palavra, é um PDF de texto, e a conversão leva segundos.</p>
<p>Na dúvida, abra o arquivo no Epubly assim mesmo. Se ele for escaneado, o site avisa e mostra quanto tempo a leitura deve levar antes de começar.</p>

<h2>Passo a passo</h2>
<ol>
  <li>Abra o <a href="/">Epubly</a> e escolha o PDF, ou solte o arquivo na tela do aparelho.</li>
  <li>Confira título e autor e escolha o idioma do texto. Com o idioma certo, a leitura erra menos.</li>
  <li>Se quiser só um capítulo, informe as páginas dele no campo “Páginas”.</li>
  <li>Toque em “Converter para EPUB” e em “Ler as páginas”. Deixe a aba aberta até o fim.</li>
  <li>Se aparecer uma lista de palavras para conferir, corrija só as que estiverem erradas.</li>
  <li>Baixe o EPUB ou mande ao e-reader.</li>
</ol>

<h2>Quanto tempo leva</h2>
<p>Um livro de 150 páginas costuma levar de 10 a 20 minutos, conforme o aparelho. Na primeira vez, o site também baixa cerca de 10 MB, então prefira o Wi-Fi.</p>

<h2>Além do texto</h2>
<dl class="facts">
  <div><dt>Sumário</dt><dd>Títulos de capítulo viram um sumário navegável no e-reader.</dd></div>
  <div><dt>Notas de rodapé</dt><dd>São separadas do texto em vez de aparecerem coladas aos parágrafos.</dd></div>
  <div><dt>Duas colunas</dt><dd>Artigos em duas colunas são lidos na ordem certa.</dd></div>
  <div><dt>Livro aberto</dt><dd>A foto com duas páginas é dividida, e cada metade vira uma página.</dd></div>
</dl>

<h2>Como a leitura funciona</h2>
<p>Transformar a foto de uma página em texto se chama OCR, reconhecimento óptico de caracteres. O Epubly faz isso dentro do navegador, com o processador do seu aparelho, e as páginas não são enviadas.</p>
<ul>
  <li>Cada página é endireitada, e o site separa o texto das imagens.</li>
  <li>Dois leitores leem o texto. Quando discordam, o dicionário do idioma ajuda a escolher.</li>
  <li>As palavras que continuam duvidosas vão para a lista de conferência, com o pedaço da página onde estão. As que mais atrapalham a leitura vêm primeiro, e “Ver mais” mostra o restante.</li>
</ul>
<p>A lista não pega todos os erros. Antes de citar um trecho, confira no PDF original.</p>

<h2>Quanto custa</h2>
<p>O Epubly é grátis para PDF de texto e escaneado, sem limite de páginas. Doações são voluntárias.</p>

<h2>O que ainda não sai bem</h2>
<ul>
  <li>Tabelas e fórmulas entram como imagem.</li>
  <li>Texto escrito à mão e página muito borrada saem com erros.</li>
  <li>PDF protegido por senha não abre.</li>
</ul>

<h2>Perguntas frequentes</h2>
<dl class="faq">
  <dt>Para onde vão as páginas escaneadas?</dt>
  <dd>Não saem do seu aparelho: a leitura é feita no próprio navegador. Os detalhes estão na página de <a href="/privacidade/">privacidade</a>.</dd>
  <dt>Meu PDF fica guardado em algum lugar?</dt>
  <dd>O arquivo não. O texto lido das páginas escaneadas fica salvo no seu próprio navegador, dos últimos 20 PDFs, para que uma nova conversão do mesmo arquivo seja mais rápida. Limpar os dados do site apaga esses textos.</dd>
  <dt>Preciso instalar algum programa?</dt>
  <dd>Não. O site funciona no computador e no celular, sem cadastro.</dd>
  <dt>Dá para converter só um trecho?</dt>
  <dd>Sim. Informe as páginas no campo “Páginas” antes de converter.</dd>
</dl>`,
  },
  {
    slug: 'pdf-no-kindle', grupo: 'kindle',
    titulo: 'Como ler PDF no Kindle sem letra miúda',
    seoTitle: 'Como ler PDF no Kindle sem letra miúda · Epubly',
    descricao: 'PDF no Kindle fica com letra pequena e não se ajusta à tela. Converta para EPUB e envie pelo Send to Kindle ou por e-mail. Funciona também com PDF escaneado.',
    resumo: 'Converter para EPUB e enviar pelo Send to Kindle ou por e-mail.',
    lede: 'O Kindle mostra o PDF como uma folha impressa encolhida: a letra fica miúda e aumentar o zoom obriga a arrastar a página. Convertido em EPUB, o texto se ajusta à tela e você escolhe o tamanho da letra.',
    imagem: par('livro-a4', 'A mesma abertura de capítulo na tela do e-reader.'),
    fecho: 'Escolha o PDF que você está adiando por causa da letra e mande ao Kindle hoje.',
    corpo: `
<h2>Por que o PDF fica ruim no Kindle</h2>
<p>PDF guarda a posição exata de cada letra numa página de tamanho fixo, quase sempre A4. A tela do Kindle tem cerca de 6 a 7 polegadas, então a página inteira é reduzida para caber. EPUB guarda o texto sem página fixa: o aparelho refaz as linhas no tamanho de letra que você escolher, e dá para grifar e anotar.</p>

<h2>Passo a passo</h2>
<ol>
  <li>Abra o <a href="/">Epubly</a> e escolha o PDF. Serve PDF de texto, em que dá para selecionar as palavras, e PDF escaneado.</li>
  <li>Confira título e autor: é assim que o livro aparece na biblioteca do Kindle.</li>
  <li>Converta e baixe o EPUB.</li>
  <li>Envie ao Kindle por um dos dois caminhos abaixo.</li>
</ol>

<h3>Pelo Send to Kindle</h3>
<p>Entre em <a href="https://www.amazon.com/sendtokindle" rel="noopener">amazon.com/sendtokindle</a> com a sua conta da Amazon, arraste o EPUB e envie. O arquivo aparece no Kindle em alguns minutos, com o Wi-Fi ligado.</p>

<h3>Por e-mail</h3>
<p>Mande o EPUB como anexo para o seu endereço @kindle.com. O e-mail de onde você envia precisa estar autorizado em <strong>Amazon → Conteúdo e dispositivos → Preferências → Documentos pessoais</strong>. É lá também que aparece o seu endereço @kindle.com.</p>
<p>No Epubly, ao terminar a conversão, um atalho baixa o EPUB e abre o e-mail já endereçado. Falta só anexar o arquivo.</p>

<div class="note"><p>Copiar o EPUB pelo cabo USB não funciona no Kindle: ele não abre EPUB direto da memória. Use o Send to Kindle ou o e-mail, que convertem o arquivo para o formato do aparelho.</p></div>

<h2>Perguntas frequentes</h2>
<dl class="faq">
  <dt>E se o PDF for escaneado?</dt>
  <dd>O Epubly lê o texto das imagens, processo chamado de OCR, e monta o EPUB do mesmo jeito. Veja <a href="/pdf-escaneado-para-epub/">como converter PDF escaneado</a>.</dd>
  <dt>Custa alguma coisa?</dt>
  <dd>O Epubly é grátis para PDF de texto e escaneado, sem limite de páginas. Doações são voluntárias.</dd>
</dl>`,
  },
  {
    slug: 'pdf-no-kobo', grupo: 'kobo',
    titulo: 'Como ler PDF no Kobo com o texto ajustado à tela',
    seoTitle: 'Como ler PDF no Kobo com o texto ajustado à tela · Epubly',
    descricao: 'Converta PDF em EPUB para ler no Kobo com letra no tamanho certo, sumário e grifos. Copie pelo cabo USB. Funciona também com PDF escaneado.',
    resumo: 'Converter para EPUB e copiar pelo cabo USB.',
    lede: 'O Kobo abre PDF, mas como página fixa: letra pequena, zoom e rolagem de lado. Em EPUB o texto se ajusta à tela, e você muda letra, margem e espaçamento como num livro da loja.',
    imagem: par('duas-colunas', 'Um artigo em duas colunas na tela do e-reader.'),
    fecho: 'Deixe o cabo do Kobo à mão e converta o primeiro PDF.',
    corpo: `
<h2>Passo a passo</h2>
<ol>
  <li>Abra o <a href="/">Epubly</a> e escolha o PDF. Serve PDF de texto, em que dá para selecionar as palavras, e PDF escaneado.</li>
  <li>Confira título e autor, escolha o idioma do texto e converta.</li>
  <li>Baixe o EPUB.</li>
  <li>Ligue o Kobo ao computador pelo cabo USB e toque em <strong>Conectar</strong> no aparelho.</li>
  <li>Copie o EPUB para a unidade do Kobo que aparece no computador. Ejete e desconecte: o livro aparece na biblioteca.</li>
</ol>

<h2>EPUB ou KEPUB?</h2>
<p>O Kobo lê EPUB normalmente. KEPUB é a versão do formato feita para o Kobo. Se você quer os recursos nativos do aparelho, como estatísticas de leitura e tempo restante no capítulo, passe o EPUB pelo <a href="https://pgaskin.net/kepubify/" rel="noopener">kepubify</a> antes de copiar.</p>

<h2>Usa KOReader no Kobo?</h2>
<p>O KOReader é um aplicativo de leitura que se instala no Kobo, no Kindle e em outros aparelhos. Com ele dá para receber os livros sem cabo: veja <a href="/koreader-opds/">como configurar</a>.</p>

<h2>Perguntas frequentes</h2>
<dl class="faq">
  <dt>Funciona com PDF escaneado?</dt>
  <dd>Sim. O Epubly lê o texto das imagens, processo chamado de OCR. Veja <a href="/pdf-escaneado-para-epub/">como funciona com PDF escaneado</a>.</dd>
  <dt>Custa alguma coisa?</dt>
  <dd>O Epubly é grátis para PDF de texto e escaneado, sem limite de páginas. Doações são voluntárias.</dd>
</dl>`,
  },
  {
    slug: 'koreader-opds', grupo: 'koreader',
    titulo: 'Mandar livros para o KOReader sem cabo, pelo catálogo OPDS',
    seoTitle: 'KOReader: receber livros sem cabo pelo catálogo OPDS · Epubly',
    descricao: 'Configure uma vez o catálogo OPDS do Epubly no KOReader e baixe no aparelho os EPUBs que você converteu, sem cabo e sem conta.',
    resumo: 'Configure uma vez e baixe os EPUBs convertidos direto no aparelho.',
    lede: 'O KOReader é um aplicativo de leitura que se instala no Kobo, no Kindle e em outros aparelhos. Ele baixa livros de catálogos OPDS, que são listas de livros num endereço da internet. O Epubly dá a você um catálogo pessoal, e o aparelho baixa de lá pelo Wi-Fi.',
    imagem: par('fluxograma', 'Figuras do PDF também vão no EPUB, com a legenda embaixo.'),
    fecho: 'Com o endereço salvo no KOReader, converta um PDF curto e veja se ele aparece no catálogo.',
    corpo: `
<h2>Configurar uma vez</h2>
<ol>
  <li>No <a href="/">Epubly</a>, toque em <strong>Enviar ao e-reader</strong>, abra a aba <strong>KOReader</strong> e copie o seu endereço pessoal.</li>
  <li>No KOReader, abra <strong>Pesquisar → Catálogo OPDS</strong> e toque em <strong>+</strong>.</li>
  <li>Em nome, escreva <code>Epubly</code>. No campo de URL, ponha o endereço e salve.</li>
</ol>
<p>O endereço é curto de propósito, para dar para digitar no próprio aparelho.</p>

<h2>Mandar um livro</h2>
<ol>
  <li>Converta o PDF no Epubly.</li>
  <li>Toque em <strong>Enviar ao e-reader</strong>, abra a aba <strong>KOReader</strong> e toque em <strong>Guardar este EPUB no catálogo</strong>.</li>
  <li>No KOReader, abra o catálogo Epubly e toque no livro para baixar.</li>
</ol>

<div class="note"><p>O endereço funciona como senha: quem o tiver vê os seus livros. O EPUB fica 24 horas no catálogo e depois é apagado. Se você não usar o catálogo, o EPUB não vai para o servidor.</p></div>

<h2>Perguntas frequentes</h2>
<dl class="faq">
  <dt>Preciso criar conta?</dt>
  <dd>Não. O endereço pessoal é gerado no seu navegador.</dd>
  <dt>Funciona em qual aparelho?</dt>
  <dd>Em qualquer aparelho com KOReader: Kobo, Kindle desbloqueado, PocketBook, Boox ou Android.</dd>
  <dt>E se eu usar outro navegador?</dt>
  <dd>Cada navegador tem o seu endereço. Use o mesmo navegador para converter e para copiar o endereço.</dd>
</dl>`,
  },
  {
    slug: 'texto-academico-no-kindle',
    titulo: 'Ler xerox, artigo e capítulo da faculdade no Kindle',
    seoTitle: 'Xerox, artigo e texto da faculdade no Kindle ou Kobo · Epubly',
    descricao: 'Transforme a xerox escaneada, o capítulo avulso ou o artigo em duas colunas em EPUB para ler no Kindle ou Kobo, com as notas separadas do texto.',
    resumo: 'Xerox escaneada, capítulo avulso e artigo em duas colunas.',
    lede: 'Texto de faculdade costuma chegar do pior jeito para ler numa tela: xerox escaneada torta, capítulo avulso mandado por mensagem, artigo em duas colunas. O Epubly começou por causa desse material.',
    imagem: par('duas-colunas', 'O artigo em duas colunas vira texto corrido, sem zoom.'),
    fecho: 'Comece pelo texto da próxima aula.',
    corpo: `
<h2>O que muda nesse tipo de texto</h2>
<dl class="facts">
  <div><dt>Xerox escaneada</dt><dd>O Epubly lê o texto das imagens, processo chamado de OCR, e ele passa a se ajustar à tela.</dd></div>
  <div><dt>Duas colunas</dt><dd>O artigo é lido na ordem certa, coluna por coluna.</dd></div>
  <div><dt>Notas de rodapé</dt><dd>São separadas do texto em vez de interromper o parágrafo.</dd></div>
  <div><dt>Citações longas</dt><dd>Ficam recuadas, como no original.</dd></div>
</dl>

<h2>Passo a passo</h2>
<ol>
  <li>Abra o <a href="/">Epubly</a> no computador ou no celular e escolha o PDF.</li>
  <li>Se a xerox junta vários textos, informe só as páginas do que você vai ler.</li>
  <li>Converta e baixe o EPUB.</li>
  <li>Mande ao e-reader: veja os guias do <a href="/pdf-no-kindle/">Kindle</a>, do <a href="/pdf-no-kobo/">Kobo</a> e do <a href="/koreader-opds/">KOReader</a>, um aplicativo de leitura que se instala nesses e em outros aparelhos.</li>
</ol>

<h2>Perguntas frequentes</h2>
<dl class="faq">
  <dt>Grifos e anotações funcionam?</dt>
  <dd>Sim. No EPUB dá para grifar, anotar e buscar palavras no e-reader.</dd>
  <dt>Quanto custa?</dt>
  <dd>O Epubly é grátis para PDF de texto e escaneado, sem limite de páginas. Doações são voluntárias.</dd>
  <dt>E tabela, gráfico e fórmula?</dt>
  <dd>Entram como imagem no EPUB.</dd>
</dl>`,
  },
];

// ── Privacidade e termos (28/12/2026) ───────────────────────────────────────
// Cada frase foi conferida no worker.js e no index.html. Mudou a cota, o prazo de um registro, o
// serviço de OCR ou o meio de pagamento? Mude aqui também.
const LEGAIS = [
  {
    slug: 'privacidade', grupo: 'privacidade',
    titulo: 'Privacidade',
    seoTitle: 'Privacidade · Epubly',
    descricao: 'O que acontece com o seu PDF no Epubly: o que fica no navegador, o que é enviado, para quem e por quanto tempo.',
    lede: 'O que fica no seu navegador, o que é enviado, para quem e por quanto tempo. Depende do tipo de PDF e das opções que você liga.',
    corpo: `
<h2>O seu PDF</h2>
<dl class="casos">
  <div><dt>PDF de texto</dt><dd><p>É o PDF em que dá para selecionar as palavras. Ele é lido no seu navegador, e o arquivo não é enviado.</p></dd></div>
<div><dt>PDF escaneado</dt><dd><p>Também é lido no seu aparelho. As páginas não são enviadas ao Epubly nem a outras empresas.</p></dd></div>
  <div><dt>PDF de texto sem sumário</dt><dd><p>Quando o Epubly não reconhece o sumário de um PDF de texto, pequenos trechos de cada página vão uma vez para uma inteligência artificial, só para localizar os capítulos. Eles passam pelo servidor do Epubly e pelo serviço OpenRouter. Isso não acontece quando as páginas escaneadas são lidas no seu aparelho.</p></dd></div>
  <div><dt>Catálogo do KOReader</dt><dd><p>Só se você mandar guardar no catálogo, o EPUB vai para o servidor do Epubly com título, autor e número de páginas. O arquivo é apagado depois de 24 horas. Quem tiver o seu endereço pessoal vê os livros.</p></dd></div>
</dl>

<h2>O que fica no seu navegador</h2>
<p>O texto lido das páginas escaneadas, dos últimos 20 PDFs, para não ler tudo de novo. Também ficam o idioma do site, o seu endereço do catálogo, o e-mail @kindle.com que você digitar, um número aleatório que identifica este navegador, o código da sua doação, se houver, e a escolha sobre estatísticas.</p>

<h2>O que o servidor registra</h2>
<dl class="casos">
<div><dt>Busca de capítulos</dt><dd><p>Para evitar abuso da inteligência artificial, o servidor pode guardar o número aleatório do seu navegador e o seu endereço IP (ou a faixa dele), apagados 40 dias depois do último uso.</p></dd></div>
  <div><dt>Limites diários</dt><dd><p>Para evitar abuso, o IP também entra em contadores de conversões, envios ao catálogo e tentativas de doação, apagados em 24 horas.</p></dd></div>
  <div><dt>Pagamentos</dt><dd><p>O pagamento é feito no site do Mercado Pago ou, fora do Brasil, no do Stripe, e é lá que você informa os seus dados. O Epubly registra valor, data, número do pagamento, e o código ligado ao pagamento: por 30 dias se o pagamento não for concluído, por 400 dias se for.</p></dd></div>
</dl>

<h2>Outros serviços que o site usa</h2>
<dl class="casos">
  <div><dt>Hospedagem e fontes</dt><dd><p>As páginas ficam no GitHub Pages e as letras vêm do Google Fonts. Como em qualquer site, esses serviços recebem o seu endereço IP quando a página abre.</p></dd></div>
  <div><dt>Verificação contra robôs</dt><dd><p>Antes de usar o servidor, o site pode pedir que você confirme que não é um robô. Essa verificação é da Cloudflare, que recebe o seu endereço IP e dados do navegador.</p></dd></div>
  <div><dt>Google Analytics</dt><dd><p>Só é carregado se você aceitar. Recebe as páginas visitadas, dados do navegador e o que acontece na conversão: número de páginas e de palavras, tamanho do arquivo, duração, tipo de erro e cliques em botões como baixar e doar, com o valor escolhido. Nunca recebe o conteúdo nem o nome do arquivo.</p></dd></div>
</dl>

<h2 id="estatisticas">Sua escolha sobre estatísticas</h2>
<div class="escolha" id="escolha">
  <p id="escolhaEstado" role="status">Para ver e mudar a escolha, ative o JavaScript. Sem ele, o Google Analytics não é carregado.</p>
  <div class="escolha-botoes" id="escolhaBotoes" hidden>
    <button type="button" class="btn linha" data-escolha="yes">Permitir</button>
    <button type="button" class="btn linha" data-escolha="no">Não permitir</button>
  </div>
</div>

<h2>Como apagar os seus dados</h2>
<p>Nas configurações do navegador, procure os dados de sites e apague os de <strong>epubly.app</strong>. Isso remove os textos salvos, o endereço do catálogo e as suas escolhas. No servidor, os contadores e os livros do catálogo são apagados nos prazos acima.</p>


<h2>Contato</h2>
<p>Dúvidas e pedidos sobre os seus dados: <a href="${CONTATO}" rel="noopener">github.com/pdvrx/epubly/issues</a>. As mensagens ali são públicas, então não inclua dados pessoais.</p>`,
  },
  {
    slug: 'termos', grupo: 'termos',
    titulo: 'Termos de uso',
    seoTitle: 'Termos de uso · Epubly',
    descricao: 'As regras do Epubly em poucas linhas: o que o serviço oferece, os limites e como funcionam as doações.',
    lede: 'O que você pode esperar do Epubly e o que ele espera de você.',
    corpo: `
<h2>O serviço</h2>
<p>O Epubly converte PDF em EPUB. É gratuito, não pede cadastro e é oferecido como está, sem garantia de que vai funcionar sempre ou acertar tudo. Pode mudar, falhar ou ficar fora do ar.</p>
<p>A conversão erra, principalmente em páginas escaneadas. Confira o EPUB antes de citar, estudar ou repassar, e guarde o PDF original.</p>

<h2>O que você converte</h2>
<p>Converta só o que você tem direito de usar: obras suas, em domínio público, com licença que permita ou cópias que a lei autorize. A responsabilidade pelo arquivo e pelo uso do EPUB é sua.</p>

<h2>Limites</h2>
<dl class="casos">
  <div><dt>PDF de texto</dt><dd><p>Sem limite de páginas. É o PDF em que dá para selecionar as palavras.</p></dd></div>
<div><dt>PDF escaneado</dt><dd><p>Sem limite de páginas. A leitura é feita no seu aparelho, então o tempo depende dele.</p></dd></div>
  <div><dt>Tabelas e fórmulas</dt><dd><p>Entram no EPUB como imagem.</p></dd></div>
  <div><dt>O que não funciona</dt><dd><p>PDF com senha não abre. Texto escrito à mão e página muito borrada saem com erros.</p></dd></div>
</dl>

<h2>Doações</h2>
<ul>
<li>Doações são voluntárias, de R$ 5 a R$ 500, pelo Mercado Pago, e ajudam a manter o site no ar.</li>
<li>Fora do Brasil, dá para doar em dólar, de US$ 3 a US$ 100, com cartão, pelo Stripe.</li>
</ul>

<h2>Código e contato</h2>
<p>O <a href="${REPO}" rel="noopener">código do Epubly</a> é aberto, sob a licença MIT. Problemas e dúvidas: <a href="${CONTATO}" rel="noopener">github.com/pdvrx/epubly/issues</a>, uma página pública. O que acontece com os seus arquivos está em <a href="/privacidade/">privacidade</a>.</p>`,
  },
];

// ── Idiomas ─────────────────────────────────────────────────────────────────
const site = idiomas.lerSite(ROOT), textos = idiomas.lerTextos(site);
const MOLDURA = {
  pt: { html: 'pt-BR', og: 'pt_BR', base: '/', guias: '/guias/', privacidade: '/privacidade/', termos: '/termos/', tGuias: 'Guias', data: HOJE_POR_EXTENSO,
    pular: 'Ir para o conteúdo', inicio: 'Epubly, página inicial', nav: 'Principal', exemplos: 'Exemplos', como: 'Como funciona', converter: 'Converter PDF',
    pe: 'Feito e mantido por uma pessoa, no Brasil.', tPriv: 'Privacidade', tTermos: 'Termos', codigo: 'Código-fonte', contato: 'Contato',
    meu: 'Converter meu PDF', sem: 'Sem cadastro e sem instalar nada.', atualizado: 'Atualizado em', escolher: 'Escolher um PDF', outros: 'Outros guias', ogAlt: 'Epubly: converta PDF em EPUB para ler no e-reader' },
  en: { html: 'en', og: 'en_US', base: '/en/', guias: '/en/guides/', privacidade: '/en/privacy/', termos: '/en/terms/', tGuias: 'Guides', data: 'December 31, 2026',
    pular: 'Skip to content', inicio: 'Epubly, home', nav: 'Main', exemplos: 'Examples', como: 'How it works', converter: 'Convert a PDF',
    pe: 'Made and maintained by one person, in Brazil.', tPriv: 'Privacy', tTermos: 'Terms', codigo: 'Source code', contato: 'Contact',
    meu: 'Convert my PDF', sem: 'No sign-up, nothing to install.', atualizado: 'Updated on', escolher: 'Choose a PDF', outros: 'Other guides', ogAlt: 'Epubly: convert PDF to EPUB for your e-reader', antes: 'Before, in the PDF', depois: 'After, in the EPUB' },
  es: { html: 'es', og: 'es_ES', base: '/es/', guias: '/es/guias/', privacidade: '/privacidade/', termos: '/termos/', tGuias: 'Guías', data: '31 de diciembre de 2026',
    pular: 'Ir al contenido', inicio: 'Epubly, inicio', nav: 'Principal', exemplos: 'Ejemplos', como: 'Cómo funciona', converter: 'Convertir PDF',
    pe: 'Hecho y mantenido por una persona, en Brasil.', tPriv: 'Privacidad', tTermos: 'Términos', codigo: 'Código fuente', contato: 'Contacto',
    meu: 'Convertir mi PDF', sem: 'Sin registro y sin instalar nada.', atualizado: 'Actualizado el', escolher: 'Elegir un PDF', outros: 'Otras guías', ogAlt: 'Epubly: convierte PDF en EPUB para leer en el e-reader', antes: 'Antes, en el PDF', depois: 'Después, en el EPUB' },
};
const LEG_EN = LEGAIS_EN({ REPO, CONTATO });
const caminho = (lang, slug) => (lang === 'pt' ? '' : lang + '/') + slug;
// grupo → { pt: url, en: url, es: url }, para o hreflang
const EQUIV = { inicio: { pt: SITE + '/', en: SITE + '/en/', es: SITE + '/es/' }, guias: { pt: SITE + '/guias/', en: SITE + '/en/guides/', es: SITE + '/es/guias/' } };
for (const [lang, lista] of [['pt', GUIAS.concat(LEGAIS)], ['en', EN.concat(LEG_EN)], ['es', ES]])
  for (const p of lista) if (p.grupo) (EQUIV[p.grupo] = EQUIV[p.grupo] || {})[lang] = `${SITE}/${caminho(lang, p.slug)}/`;
function alternativas(grupo) {
  const e = EQUIV[grupo]; if (!e || Object.keys(e).length < 2) return '';
  return Object.keys(e).map(l => `\n<link rel="alternate" hreflang="${l}" href="${e[l]}">`).join('') + (e.en ? `\n<link rel="alternate" hreflang="x-default" href="${e.en}">` : '');
}
// Antes e depois nos outros idiomas: textos alternativos e fontes vêm do I18N do site.
const NOMES = [, 'escaneado', 'duas-colunas', 'livro-a4', 'estilos', 'fluxograma'];
function parIdioma(lang, n, legenda) {
  const T = textos.I18N[lang], M = MOLDURA[lang];
  const lado = (l, rot) => `
        <figure><figcaption>${rot}</figcaption><div class="tela"><img src="/assets/resultados/${NOMES[n]}-${l}.webp" width="360" height="504" alt="${esc(T['resAlt' + n + l])}"></div></figure>`;
  return `<div class="exemplo${n === 5 ? ' inteira' : ''}">
      <div class="par">${lado('a', M.antes)}${lado('b', M.depois)}
      </div>
      <p>${esc(legenda)} <small>${T['resSrc' + n]}</small></p>
    </div>`;
}

// ── Moldura comum ───────────────────────────────────────────────────────────
const CSP = "default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com; object-src 'none'; base-uri 'self'; form-action 'none'";
// ANTES: ICON era o favicon antigo (aparelho) em data URI. AGORA: marca aprovada em 13/12/2026, servida de /assets/marca/.
const OG_IMAGEM = SITE + '/assets/og.png';

// ANTES: a própria página pedia o gtag.js ao Google, com ou sem consentimento. AGORA: só o guia.js, que
// carrega o Analytics depois do "Aceitar" (ver assets/guia.js).
function cabeca({ url, seoTitle, descricao, ld, indexar, lang = 'pt', grupo }) {
  return `<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(seoTitle)}</title>
<meta name="description" content="${esc(descricao)}">${indexar ? `
<link rel="canonical" href="${url}">${alternativas(grupo)}
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(seoTitle)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:image" content="${OG_IMAGEM}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${MOLDURA[lang].ogAlt}">
<meta property="og:locale" content="${MOLDURA[lang].og}">
<meta property="og:site_name" content="Epubly">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${OG_IMAGEM}">
<meta name="robots" content="index, follow">` : `
<meta name="robots" content="noindex">`}
<meta name="theme-color" content="#E4E2DD">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="icon" href="/assets/marca/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/marca/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/assets/marca/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Literata:ital,opsz,wght@0,7..72,400..650;1,7..72,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/guia.css">
<script defer src="/assets/guia.js"></script>${ld ? `
<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}`;
}

// Menu e rodapé iguais aos da página inicial.
function documento(cabecaHtml, principal, atual, lang = 'pt') {
  const M = MOLDURA[lang];
  const link = (href, texto) => `<a href="${href}"${href === atual ? ' aria-current="page"' : ''}>${texto}</a>`;
  return `<!DOCTYPE html>
<html lang="${M.html}">
<head>
${cabecaHtml}
</head>
<body>
<a class="sr-only" href="#conteudo">${M.pular}</a>
<header class="top">
  <div class="wrap">
    <a class="brand" href="${M.base}" aria-label="${M.inicio}"><img src="/assets/marca/epubly-assinatura-cor.svg" alt="" width="109" height="32"></a>
    <nav aria-label="${M.nav}">
      <ul class="nav">
        <li><a href="${M.base}#resultados">${M.exemplos}</a></li>
        <li><a href="${M.base}#como-funciona">${M.como}</a></li>
        <li>${link(M.guias, M.tGuias)}</li>
      </ul>
    </nav>
    <a class="btn top-cta" href="${M.base}">${M.converter}</a>
  </div>
</header>
<main id="conteudo">
${principal}
</main>
<footer class="foot">
  <div class="wrap">
    <p>${M.pe}</p>
    ${link(M.privacidade, M.tPriv)}
    ${link(M.termos, M.tTermos)}
    <a href="${REPO}" rel="noopener">${M.codigo}</a>
    <a href="${CONTATO}" rel="noopener">${M.contato}</a>
  </div>
</footer>
</body>
</html>
`;
}

function pagina({ lang = 'pt', grupo, url, seoTitle, descricao, h1, lede, corpo, crumbs, imagem, lateral, cta, larga }) {
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: seoTitle, description: descricao, inLanguage: MOLDURA[lang].html, dateModified: HOJE,
        isPartOf: { '@type': 'WebSite', name: 'Epubly', url: SITE + '/' } },
      { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: c[1] })) },
    ],
  };
  const migalhas = crumbs.slice(0, -1).map(c => `<a href="${c[1].replace(SITE, '')}">${esc(c[0])}</a>`).join(' / ') + `<span class="aqui"> / ${esc(crumbs[crumbs.length - 1][0])}</span>`;
  const principal = `  <div class="head"><div class="wrap${imagem ? ' com-exemplo' : ''}">
    <div class="abre">
    <p class="crumbs">${migalhas}</p>
    <h1>${esc(h1)}</h1>
    <p class="lede">${esc(lede)}</p>${cta === false ? '' : `
    <div class="cta"><a class="btn" href="${MOLDURA[lang].base}">${MOLDURA[lang].meu}</a><small>${MOLDURA[lang].sem}</small></div>`}
    <p class="data">${MOLDURA[lang].atualizado} <time datetime="${HOJE}">${MOLDURA[lang].data}</time></p>
    </div>${imagem ? `
    ${imagem}` : ''}
  </div></div>
  <div class="sheet"><div class="wrap${lateral ? ' com-lateral' : ''}"><article class="doc${larga ? ' larga' : ''}">
${corpo.trim()}
  </article>${lateral || ''}</div></div>`;
  return documento(cabeca({ url, seoTitle, descricao, ld, indexar: true, lang, grupo }), principal, url.replace(SITE, ''), lang);
}

// ANTES: todo guia fechava com "O conversor roda no navegador e não pede cadastro." AGORA: um convite
// ligado ao assunto do guia (campo "fecho").
function fimDoGuia(g, lang = 'pt') {
  return `
<div class="end">
<p>${esc(g.fecho)}</p>
<a class="btn" href="${MOLDURA[lang].base}">${MOLDURA[lang].escolher}</a>
</div>`;
}
// Os outros guias ficam na coluna da direita no computador e no fim da página no celular.
function outrosGuias(atual, lang = 'pt', lista = GUIAS) {
  const outros = lista.filter(g => g.slug !== atual).map(g => `<li><a href="/${caminho(lang, g.slug)}/">${esc(g.titulo)}</a></li>`).join('\n    ');
  return `
  <aside class="lateral" aria-labelledby="outros">
    <h2 id="outros">${MOLDURA[lang].outros}</h2>
    <ul>
    ${outros}
    </ul>
  </aside>`;
}

// ── Escrita ─────────────────────────────────────────────────────────────────
function escrever(rel, html) {
  const alvo = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(alvo), { recursive: true });
  // Espaço que não quebra: "R$ 10" e "24 h" nunca se partem no fim da linha.
  fs.writeFileSync(alvo, html.replace(/R\$ (?=\d)/g, 'R$\u00a0').replace(/US\$ (?=\d)/g, 'US$$\u00a0').replace(/24 h\)/g, '24\u00a0h)'));
  console.log('ok', rel);
}

const inicio = ['Epubly', SITE + '/'];
const guiasCrumb = ['Guias', SITE + '/guias/'];

for (const g of GUIAS) {
  const url = `${SITE}/${g.slug}/`;
  escrever(`${g.slug}/index.html`, pagina({
    url, grupo: g.grupo, seoTitle: g.seoTitle, descricao: g.descricao, h1: g.titulo, lede: g.lede,
    corpo: g.corpo + fimDoGuia(g), imagem: g.imagem, lateral: outrosGuias(g.slug),
    crumbs: [inicio, guiasCrumb, [g.titulo, url]],
  }));
}

for (const p of LEGAIS) {
  const url = `${SITE}/${p.slug}/`;
  escrever(`${p.slug}/index.html`, pagina({
    url, grupo: p.grupo, seoTitle: p.seoTitle, descricao: p.descricao, h1: p.titulo, lede: p.lede, corpo: p.corpo,
    crumbs: [inicio, [p.titulo, url]], cta: false, larga: true,
  }));
}

const lista = GUIAS.map(g => `<li><a href="/${g.slug}/">${esc(g.titulo)}</a><p>${esc(g.resumo)}</p></li>`).join('\n  ');
escrever('guias/index.html', pagina({
  url: SITE + '/guias/', grupo: 'guias',
  seoTitle: 'Guias: PDF no Kindle, Kobo e KOReader · Epubly',
  descricao: 'Guias curtos para ler PDF num e-reader: Kindle, Kobo, KOReader, PDF escaneado e textos acadêmicos.',
  h1: 'Guias para ler PDF num e-reader',
  lede: 'Respostas curtas para levar o PDF ao Kindle, ao Kobo ou ao KOReader (aplicativo de leitura que se instala nesses e em outros aparelhos), inclusive quando ele é escaneado.',
  corpo: `<ul class="list">\n  ${lista}\n</ul>`,
  crumbs: [inicio, guiasCrumb],
}));

// O GitHub Pages serve este arquivo em qualquer endereço inexistente, em qualquer profundidade: por
// isso todos os caminhos são absolutos. ANTES: a 404 padrão do GitHub, em inglês.
escrever('404.html', documento(
  cabeca({ seoTitle: 'Página não encontrada · Epubly', descricao: 'Esta página não existe no Epubly.', indexar: false }),
  `  <div class="head perdida"><div class="wrap">
    <h1>Esta página não existe</h1>
    <p class="lede">O endereço pode ter mudado ou estar incompleto.</p>
    <div class="cta"><a class="btn" href="/">Converter um PDF</a><a class="btn linha" href="/guias/">Ver os guias</a></div>
  </div></div>`));

// ── Inglês e espanhol (28/12/2026) ───────────────────────────────────────────
const INDICE = {
  en: { slug: 'guides', seoTitle: 'Guides: PDFs on Kindle, Kobo and KOReader · Epubly', h1: 'Guides for reading PDFs on an e-reader',
    descricao: 'Short guides for hard PDFs on an e-reader: scans, two columns, footnotes, Kindle, Kobo and KOReader over Wi-Fi.',
    lede: 'Short answers for the PDFs that read badly on an e-reader: scans, two-column papers and pages full of footnotes.' },
  es: { slug: 'guias', seoTitle: 'Guías: PDF en Kindle, Kobo y KOReader · Epubly', h1: 'Guías para leer PDF en un e-reader',
    descricao: 'Guías cortas para leer PDF difíciles en un e-reader: escaneados, a dos columnas y KOReader por Wi-Fi.',
    lede: 'Respuestas cortas para los PDF que se leen mal en un e-reader: escaneados y artículos a dos columnas.' },
};
for (const [lang, guias, legais] of [['en', EN, LEG_EN], ['es', ES, []]]) {
  const M = MOLDURA[lang], ini = ['Epubly', SITE + M.base], idx = INDICE[lang], crumbG = [M.tGuias, SITE + M.guias];
  // sem passar por escrever(): a troca de espaços mexeria no código do conversor
  fs.mkdirSync(path.join(ROOT, lang), { recursive: true });
  fs.writeFileSync(path.join(ROOT, lang, 'index.html'), idiomas.paginaIdioma(site, lang, textos, SITE));
  console.log('ok', lang + '/index.html');
  for (const g of guias) {
    const url = `${SITE}/${lang}/${g.slug}/`;
    escrever(`${lang}/${g.slug}/index.html`, pagina({ lang, grupo: g.grupo, url, seoTitle: g.seoTitle, descricao: g.descricao, h1: g.titulo, lede: g.lede,
      corpo: g.corpo + fimDoGuia(g, lang), imagem: parIdioma(lang, g.imagem, g.legenda), lateral: outrosGuias(g.slug, lang, guias), crumbs: [ini, crumbG, [g.titulo, url]] }));
  }
  for (const p of legais) {
    const url = `${SITE}/${lang}/${p.slug}/`;
    escrever(`${lang}/${p.slug}/index.html`, pagina({ lang, grupo: p.grupo, url, seoTitle: p.seoTitle, descricao: p.descricao, h1: p.titulo, lede: p.lede, corpo: p.corpo,
      crumbs: [ini, [p.titulo, url]], cta: false, larga: true }));
  }
  escrever(`${lang}/${idx.slug}/index.html`, pagina({ lang, grupo: 'guias', url: SITE + M.guias, seoTitle: idx.seoTitle, descricao: idx.descricao, h1: idx.h1, lede: idx.lede,
    corpo: '<ul class="list">\n  ' + guias.map(g => `<li><a href="/${lang}/${g.slug}/">${esc(g.titulo)}</a><p>${esc(g.resumo)}</p></li>`).join('\n  ') + '\n</ul>', crumbs: [ini, crumbG] }));
}

const urls = [SITE + '/', SITE + '/guias/'].concat(GUIAS.concat(LEGAIS).map(g => `${SITE}/${g.slug}/`),
  ['/en/', '/en/guides/', '/es/', '/es/guias/'].map(c => SITE + c), EN.concat(LEG_EN).map(g => `${SITE}/en/${g.slug}/`), ES.map(g => `${SITE}/es/${g.slug}/`));
escrever('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${HOJE}</lastmod>\n  </url>`).join('\n')}
</urlset>
`);
