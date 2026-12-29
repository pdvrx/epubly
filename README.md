# Epubly

O Epubly transforma PDF em EPUB no navegador, para ler no Kindle, no Kobo, no KOReader ou no celular. Funciona com PDF digital e com PDF escaneado: xerox, scan, foto de livro. É gratuito, não pede cadastro e o código é aberto.

**[epubly.app](https://epubly.app)** · [Guias](https://epubly.app/guias/) · [In English](https://epubly.app/en/) ([about](#in-english)) · [En español](https://epubly.app/es/)

## O que ele faz

Se o PDF tem texto selecionável, o Epubly lê esse texto no próprio navegador, em segundos e sem custo. Se é escaneado, as páginas passam por OCR com um modelo de visão, e um livro inteiro leva alguns minutos.

Nos dois casos ele tenta remontar o livro, e não só copiar as letras:

- os títulos viram um sumário que funciona no e-reader;
- as notas de rodapé saem do meio do texto, e a chamada leva até a nota;
- citações longas ficam recuadas;
- artigos em duas colunas são lidos na ordem certa;
- livro fotografado aberto, com duas páginas na mesma imagem, é separado em páginas.

O resultado é um EPUB 3, que passa por uma checagem automática antes do download. Dá para mandar o arquivo ao KOReader por um catálogo OPDS pessoal, sem cabo e sem conta, ou ao Kindle por e-mail. Quem estuda ainda ganha a referência ABNT do texto e um arquivo .ris para o Zotero. A interface está em português ([epubly.app](https://epubly.app)), inglês ([/en/](https://epubly.app/en/)) e espanhol ([/es/](https://epubly.app/es/)).

## Como usar

1. Abra [epubly.app](https://epubly.app) e solte o PDF na tela.
2. Confira título, autor, idioma e páginas. Eles já vêm preenchidos a partir do arquivo.
3. Converta.
4. Baixe o EPUB ou mande para o e-reader.

Há um passo a passo para cada caso: [Kindle](https://epubly.app/pdf-no-kindle/), [Kobo](https://epubly.app/pdf-no-kobo/), [KOReader](https://epubly.app/koreader-opds/), [PDF escaneado](https://epubly.app/pdf-escaneado-para-epub/) e [xerox e texto acadêmico](https://epubly.app/texto-academico-no-kindle/).

## Quanto custa

PDF digital é sempre gratuito. O OCR do PDF escaneado usa um modelo pago e sai por volta de R$ 1 a cada 150 páginas. Cada navegador tem 150 páginas grátis por mês; acima disso, as páginas vêm de doações. Ao fim de cada conversão com OCR, o site mostra quanto ela custou.

## Privacidade

O arquivo PDF é aberto no seu navegador e não é enviado. Se ele for escaneado, as imagens das páginas vão para o serviço de OCR, que não as guarda. Se for digital e não tiver sumário nem marcadores, o começo e o fim de cada página vão uma vez para a IA, só para achar os capítulos. O EPUB só vai para o servidor se você ligar o catálogo do KOReader, e é apagado em 24 horas. Não existe cadastro.

## O que ainda não sai bem

Tabelas e fórmulas entram como imagem. Manuscritos e páginas muito borradas saem com erros. PDF protegido por senha não abre.

Se algum PDF converter mal, [abra uma issue](https://github.com/pdvrx/epubly/issues) contando o que deu errado. Só não anexe material protegido por direitos autorais.

## Como funciona por dentro

O site inteiro é um único `index.html`, sem etapa de build.

No PDF digital, o [pdf.js](https://mozilla.github.io/pdf.js/) entrega cada trecho de texto com a sua posição na página. O Epubly junta esses trechos em linhas e as linhas em blocos (título, parágrafo, nota, citação), decide a ordem de leitura e monta o sumário. Para o sumário, ele usa primeiro o sumário impresso ou os marcadores do PDF; só quando não há nenhum dos dois é que pede ajuda a um modelo, mandando um resumo do texto de cada página.

No PDF escaneado, as páginas viram imagem e vão em lotes para um modelo de visão (Qwen3-VL, pela OpenRouter). O texto de cada página lida fica guardado no navegador (IndexedDB), então converter o mesmo PDF de novo não gasta mais nada.

Um Cloudflare Worker fica no meio do caminho. Ele guarda a chave da API, confere e limita os pedidos de OCR (por navegador, por IP e com um teto diário para todo mundo), mantém o contador e serve o catálogo OPDS. O código do Worker não está neste repositório.

O EPUB é montado e compactado no próprio navegador.

### Estrutura do repositório

| Caminho | O que é |
|---|---|
| `index.html` | A aplicação inteira: HTML, CSS e JavaScript. |
| `vendor/` | pdf.js e QRCode.js, servidos pelo próprio site. |
| `guias/`, `pdf-no-kindle/` e as outras pastas de guia | Páginas de guia estáticas. |
| `assets/` | CSS e script das páginas de guia. |
| `en/`, `es/` | Site e guias em inglês e espanhol. `en/index.html` e `es/index.html` são gerados do `index.html`; não edite à mão. |
| `paginas-guia/gerar.js` | Gera as páginas de guia, as versões em inglês e espanhol e o `sitemap.xml`: `node paginas-guia/gerar.js`. Rode depois de mudar o `index.html`. |

### Rodar no seu computador

```sh
python -m http.server 8000
```

Depois abra `http://localhost:8000`. PDF digital funciona assim mesmo. O OCR depende do Worker.

## Apoio

O Epubly é mantido por uma pessoa. As doações pagam o OCR e a manutenção do site. No Brasil, dá para doar pelo Mercado Pago (Pix ou cartão); de fora, pelo Stripe. É só clicar em **Apoiar** no site.

## Licença

[MIT](LICENSE). O pdf.js (Apache 2.0) e o QRCode.js (MIT) seguem com as licenças deles.

---

## In English

Epubly turns PDFs into reflowable EPUB 3 files in your browser, for a Kindle, a Kobo, KOReader or a phone. It works with digital PDFs and with scans: photocopies, scanner output, photos of a book. It's free, has no sign-up and is open source. Try it at **[epubly.app/en](https://epubly.app/en/)**. There are short guides for [scanned PDFs](https://epubly.app/en/scanned-pdf-to-epub/), [two-column papers](https://epubly.app/en/two-column-pdf-to-epub/), [footnotes](https://epubly.app/en/pdf-footnotes-to-epub/) and [KOReader over Wi-Fi](https://epubly.app/en/koreader-opds/).

When a PDF has selectable text, Epubly reads it locally with pdf.js. It groups the text into lines and blocks (headings, body, footnotes, block quotes), works out the reading order on two-column pages and builds a table of contents. It takes the table of contents from the printed one or from the PDF's bookmarks. Only when neither exists does it send the start and end of each page to a model once, to find chapter breaks.

Scanned pages are rendered as images and sent in small batches to a vision model (Qwen3-VL via OpenRouter), through a Cloudflare Worker that holds the API key and enforces limits. Pages that have been read are cached in IndexedDB, so converting the same file again costs nothing.

The output is an EPUB 3 file with a working table of contents and linked footnotes, checked automatically before you download it. You can send it to KOReader through a personal OPDS feed (kept for 24 hours, no account needed) or to a Kindle by e-mail.

OCR costs about US$0.001 per page. Each browser gets 150 free scanned pages a month, and donations pay for the rest. The PDF file itself never leaves your browser. Scanned page images go to the OCR service and aren't stored.

Tables and formulas come out as images, handwriting doesn't work, and password-protected PDFs won't open.

The whole app is one `index.html` with no build step. The Worker's code isn't in this repository. MIT licensed, see [LICENSE](LICENSE).
