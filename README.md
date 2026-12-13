# Epubly

Converte PDF em EPUB no navegador, para ler no Kindle, no Kobo, no KOReader ou no celular. Funciona com PDF digital e com PDF escaneado (xerox, scan, foto de livro). Gratuito, sem cadastro e de código aberto.

**[epubly.app](https://epubly.app)** · [Guias](https://epubly.app/guias/) · [English below](#in-english)

## O que ele faz

- **PDF com texto selecionável:** o texto é lido no próprio navegador, em segundos e sem custo.
- **PDF escaneado:** as páginas passam por OCR com um modelo de visão. Um livro inteiro leva alguns minutos.
- **Estrutura de livro:** títulos viram sumário, notas de rodapé saem do meio do texto (a chamada no texto leva à nota), citações longas ficam recuadas.
- **Leiautes difíceis:** artigos em duas colunas são lidos na ordem certa; livro fotografado aberto, com duas páginas por imagem, é separado em páginas.
- **Saída:** EPUB 3, com checagem automática de qualidade antes do download.
- **Envio ao e-reader:** catálogo OPDS pessoal para o KOReader (sem cabo, sem conta) e atalho para o e-mail @kindle.com.
- **Para quem estuda:** citação ABNT gerada a partir do texto e arquivo .ris para o Zotero.
- **Idiomas da interface:** português, inglês e espanhol, escolhidos pelo idioma do navegador.

## Como usar

1. Abra [epubly.app](https://epubly.app) e solte o PDF na tela.
2. Confira título, autor, idioma e páginas (vêm preenchidos a partir do arquivo).
3. Converta.
4. Baixe o EPUB ou mande ao e-reader.

Passo a passo para cada aparelho: [Kindle](https://epubly.app/pdf-no-kindle/), [Kobo](https://epubly.app/pdf-no-kobo/), [KOReader](https://epubly.app/koreader-opds/), [PDF escaneado](https://epubly.app/pdf-escaneado-para-epub/), [xerox e texto acadêmico](https://epubly.app/texto-academico-no-kindle/).

## Quanto custa

PDF digital é sempre gratuito. O OCR de PDF escaneado usa um modelo pago: cerca de R$ 1 por livro de 150 páginas. Cada navegador tem **150 páginas grátis por mês**; acima disso, as páginas vêm de doações. O site mostra o custo de cada conversão com OCR.

## Privacidade

O PDF é aberto no navegador. Em PDF escaneado, as imagens das páginas são enviadas ao serviço de OCR e não ficam guardadas. O EPUB só vai ao servidor se você ativar o catálogo do KOReader, e é apagado em 24 horas. Não há cadastro.

## O que ainda não sai bem

- Tabelas e fórmulas entram como imagem.
- Manuscritos e páginas muito borradas geram erros de leitura.
- PDF protegido por senha não abre.

Encontrou um PDF que converte mal? [Abra uma issue](https://github.com/pdvrx/epubly/issues) descrevendo o problema (sem anexar material protegido por direitos autorais).

## Como funciona

Todo o site é um único `index.html`, sem etapa de build.

- **Caminho digital:** [pdf.js](https://mozilla.github.io/pdf.js/) extrai as letras com posição; o Epubly as agrupa em linhas e as linhas em blocos (título, parágrafo, nota, citação), decide a ordem de leitura e monta o sumário.
- **Caminho de OCR:** as páginas são renderizadas em imagem e enviadas em lotes a um modelo de visão (Qwen3-VL, pela OpenRouter). O texto de cada página lida fica em cache no navegador (IndexedDB), então reconverter o mesmo PDF não gasta de novo.
- **Servidor:** um Cloudflare Worker guarda a chave da API, valida e limita os pedidos de OCR (por navegador, por IP e com um teto diário global), mantém o contador e serve o catálogo OPDS. O código do Worker não está neste repositório.
- **Montagem:** o EPUB 3 é gerado e compactado no próprio navegador.

### Estrutura do repositório

| Caminho | O que é |
|---|---|
| `index.html` | A aplicação inteira (HTML, CSS e JavaScript). |
| `vendor/` | pdf.js e QRCode.js servidos pelo próprio site. |
| `guias/`, `pdf-no-kindle/`, … | Páginas de guia estáticas. |
| `assets/` | CSS e script das páginas de guia. |
| `paginas-guia/gerar.js` | Gera as páginas de guia e o `sitemap.xml` (`node paginas-guia/gerar.js`). |

### Rodar localmente

```sh
python -m http.server 8000
```

Abra `http://localhost:8000`. PDF digital funciona sem nada além disso. O OCR depende do Worker.

## Apoio

O Epubly é mantido por uma pessoa. As doações pagam o OCR e a manutenção: pelo Mercado Pago (Pix ou cartão), no Brasil, e pelo Stripe, no exterior. Clique em **Apoiar** no site.

## Licença

[MIT](LICENSE). O pdf.js (Apache 2.0) e o QRCode.js (MIT) mantêm as próprias licenças.

---

## In English

Epubly converts PDFs into reflowable EPUB 3 files in the browser, for Kindle, Kobo, KOReader or a phone. It handles scanned PDFs (photocopies, scans, photographed books) as well as digital ones. Free, no sign-up, open source. **[epubly.app](https://epubly.app)**; the interface is available in English.

- **Digital PDFs** are parsed locally with pdf.js: text is grouped into lines and blocks (headings, body, footnotes, block quotes), reading order is worked out, and a table of contents is built. No cost.
- **Scanned PDFs** are rendered to images and sent in batches to a vision model (Qwen3-VL via OpenRouter) through a Cloudflare Worker that holds the API key and enforces limits. Pages already read are cached in IndexedDB.
- **Output:** EPUB 3 with a navigable TOC, linked footnotes, two-column reading order and split double pages, checked automatically before download.
- **Sending:** a personal OPDS feed for KOReader (24-hour retention, no account) and help with Send to Kindle.
- **Cost:** OCR costs roughly US$0.001 per page. Each browser gets 150 free scanned pages a month; donations cover the rest.
- **Privacy:** the PDF is opened in your browser. For scans, page images go to the OCR service and are not stored. The EPUB only reaches the server if you turn on the KOReader feed, and is deleted after 24 hours.
- **Known limits:** tables and formulas become images, handwriting fails, password-protected PDFs don't open.

The whole app is a single `index.html` with no build step. The Worker's code is not in this repository. Licensed under [MIT](LICENSE).
