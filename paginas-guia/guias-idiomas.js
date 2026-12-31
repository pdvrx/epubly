// Guias em inglês e espanhol, e as páginas legais em inglês (28/12/2026). Usado por gerar.js.
//
// Por quê: o Google só tinha páginas em português, e o público de fora não achava o site. Cada guia responde a uma
// busca de nicho (KOReader por Wi-Fi, duas colunas, notas de rodapé, PDF escaneado), onde os resultados são fóruns
// antigos. Não são traduções automáticas das páginas em português: só fatos que o código faz, sem citar outros
// conversores e sem número de usuários.
// "grupo" liga a página às equivalentes nos outros idiomas (hreflang).
'use strict';

const CUSTO_EN = 'Epubly is free for text and scanned PDFs, with no page limit. Donations are voluntary.';
const CUSTO_ES = 'Epubly es gratis para PDF de texto y escaneado, sin límite de páginas. Las donaciones son voluntarias.';

const EN = [
  {
    slug: 'koreader-opds', grupo: 'koreader', imagem: 5,
    titulo: 'Send books to KOReader over Wi-Fi with a personal OPDS catalog',
    seoTitle: 'Send books to KOReader over Wi-Fi (OPDS, no cable) · Epubly',
    descricao: 'Add one OPDS address to KOReader and download your converted PDFs straight to the device over Wi-Fi. No cable, no account, no server to run.',
    resumo: 'Add one address once, then download your converted books on the device.',
    lede: 'KOReader can download books from OPDS catalogs, which are lists of books at a web address. Most people end up running a home server for that. Epubly gives you a small personal catalog instead: convert a PDF, and the EPUB is waiting there for 24 hours.',
    legenda: 'Figures from the PDF travel with the text, with the caption below.',
    fecho: 'Save the address in KOReader, convert a short PDF and check that it shows up.',
    corpo: `
<h2>Set it up once</h2>
<ol>
  <li>On <a href="/en/">Epubly</a>, choose <strong>Send to e-reader</strong> at the top of the page, open the KOReader tab and copy your personal address.</li>
  <li>In KOReader, open <strong>Search → OPDS catalog</strong> and tap <strong>+</strong>.</li>
  <li>Type <code>Epubly</code> as the name, enter the address in the URL field and save.</li>
</ol>
<p>The address is short on purpose, because you may have to type it on an e-ink keyboard.</p>

<h2>Send a book</h2>
<ol>
  <li>Convert the PDF on Epubly.</li>
  <li>Choose <strong>Send to e-reader</strong>, open the KOReader tab and tap <strong>Save this EPUB to the catalog</strong>.</li>
  <li>In KOReader, open the Epubly catalog and tap the book to download it.</li>
</ol>

<div class="note"><p>Treat the address like a password: anyone who has it can see the books in your catalog. Each EPUB is deleted after 24 hours. If you never use the catalog, your EPUBs never leave the browser.</p></div>

<h2>If the book does not show up</h2>
<ul>
  <li>Check that you converted in the same browser where you copied the address. Every browser gets its own.</li>
  <li>Check the clock: after 24 hours the file is gone from the catalog. A copy already downloaded to the device stays there.</li>
  <li>Reopen the catalog in KOReader so it loads the list again.</li>
</ul>

<h2>Questions</h2>
<dl class="faq">
  <dt>Do I need an account?</dt>
  <dd>No. The address is generated in your browser.</dd>
  <dt>Which devices does it work on?</dt>
  <dd>Any device running KOReader: Kobo, jailbroken Kindle, PocketBook, Boox or an Android phone.</dd>
  <dt>Can it hold my whole library?</dt>
  <dd>No. It is a way to get a book onto the device, not a place to store books. Files stay for 24 hours.</dd>
</dl>`,
  },
  {
    slug: 'scanned-pdf-to-epub', grupo: 'escaneado', imagem: 1,
    titulo: 'Convert a scanned PDF to EPUB',
    seoTitle: 'Scanned PDF to EPUB, free: on your device, no sign-up · Epubly',
    descricao: 'Turn a scanned book, photocopy or photographed pages into an EPUB with real text you can resize, highlight and search. Free, read on your device, no sign-up.',
    resumo: 'Scans, photocopies and photos of a book become text you can resize and search.',
    lede: 'A scanned PDF is a stack of photos. You cannot enlarge the type, highlight a line or search for a word, and a plain converter gives you back an empty book or a book of images. Epubly reads the text in those photos (OCR) and builds an EPUB from it.',
    legenda: 'The photo of the page becomes text: enlarge it, search it, highlight it.',
    fecho: 'Try it on one chapter first: type its page numbers in the “Pages” field.',
    corpo: `
<h2>Is your PDF scanned?</h2>
<p>Open it and try to select a sentence. If the selection grabs the whole page, or nothing at all, it is a scan. If you can select word by word, it is a text PDF and converts in seconds. If you are not sure, open it on Epubly: the site tells you when a PDF is scanned and shows how long the reading should take before it starts.</p>

<h2>Step by step</h2>
<ol>
  <li>Open <a href="/en/">Epubly</a> and choose the PDF.</li>
  <li>Check the title and author, and set the language of the text. With the right language there are fewer mistakes.</li>
  <li>For a single chapter, type its pages in the “Pages” field.</li>
  <li>Tap “Convert to EPUB”, then “Read the pages”. Keep the tab open until it finishes.</li>
  <li>If a list of words to check appears, correct only the ones that are wrong.</li>
  <li>Download the EPUB, or send it to <a href="/en/pdf-on-kindle/">Kindle</a>, <a href="/en/pdf-on-kobo/">Kobo</a> or <a href="/en/koreader-opds/">KOReader</a>.</li>
</ol>

<h2>What you get besides the text</h2>
<dl class="facts">
  <div><dt>Table of contents</dt><dd>Chapter headings become a contents list you can tap.</dd></div>
  <div><dt>Footnotes</dt><dd>They are taken out of the middle of the text.</dd></div>
  <div><dt>Two columns</dt><dd>Each column is read in the right order.</dd></div>
  <div><dt>Open-book photos</dt><dd>A photo with two pages is split, and each half becomes its own page.</dd></div>
</dl>

<h2>How long it takes</h2>
<p>A 150-page book usually takes 10 to 20 minutes, depending on the device. The first time, the site also downloads about 10 MB, so Wi-Fi is better.</p>

<h2>How the reading works</h2>
<p>Turning the photo of a page into text is called OCR, optical character recognition. Epubly does it inside the browser, with your device’s processor, and the pages are not sent anywhere.</p>
<ul>
  <li>Each page is straightened, and the text is separated from the images.</li>
  <li>Two readers read the text. When they disagree, a dictionary of the language helps to choose.</li>
  <li>Words that are still doubtful go to the list to check, each with the piece of the page where it is. The ones that hurt reading most come first, and “See more” shows the rest.</li>
</ul>
<p>The list does not catch every mistake. Before you quote a passage, check the original PDF.</p>

<h2>A 300-page book</h2>
<p>${CUSTO_EN} Reading takes longer on a phone, and you can use the “Pages” field to convert the book in parts.</p>

<h2>What does not come out well</h2>
<ul>
  <li>Tables and formulas come in as images.</li>
  <li>Handwriting and very blurry pages produce reading errors. Check the EPUB before quoting from it.</li>
  <li>Password-protected PDFs do not open.</li>
</ul>

<h2>Questions</h2>
<dl class="faq">
  <dt>Where do the scanned pages go?</dt>
  <dd>They do not leave your device: the reading happens in your browser.</dd>
  <dt>If I convert the same file again, does it take as long?</dt>
  <dd>Not in the same browser. The text of the last 20 scanned PDFs stays saved there, so pages already read are not read again.</dd>
</dl>`,
  },
  {
    slug: 'two-column-pdf-to-epub', grupo: 'colunas', imagem: 2,
    titulo: 'Read a two-column PDF on an e-reader without zooming',
    seoTitle: 'Two-column PDF to EPUB for Kindle, Kobo and KOReader · Epubly',
    descricao: 'Convert two-column papers and articles to EPUB in the right reading order, so the text fits a 6-inch screen with no zooming or panning. Free, no sign-up.',
    resumo: 'Papers and journal articles as one readable column, in the right order.',
    lede: 'A two-column paper on a 6-inch screen means zooming into the left column, panning down, and panning back up for the right one. As an EPUB, the same article is one column that fits the screen at any type size.',
    legenda: 'The two-column article becomes flowing text.',
    fecho: 'Pick the paper you have been putting off and see how it reads.',
    corpo: `
<h2>Why two columns break most conversions</h2>
<p>A PDF has no columns. It has fragments of text with coordinates. Read them from left to right and you jump from the first line of the left column to the first line of the right one. Epubly measures the gap between the columns on each page and reads the left one to the end before starting the right one.</p>

<h2>What happens to the rest of the page</h2>
<dl class="facts">
  <div><dt>Footnotes</dt><dd>Moved out of the column and linked to their number. See <a href="/en/pdf-footnotes-to-epub/">how footnotes work</a>.</dd></div>
  <div><dt>Running headers</dt><dd>Journal name and page number repeated on every page are removed from the text.</dd></div>
  <div><dt>Section headings</dt><dd>They become the table of contents.</dd></div>
  <div><dt>Figures</dt><dd>Kept as images, with the caption below.</dd></div>
  <div><dt>Tables and formulas</dt><dd>They come in as images. A paper that is mostly equations is still better read as a PDF.</dd></div>
</dl>

<h2>Step by step</h2>
<ol>
  <li>Open <a href="/en/">Epubly</a> and choose the PDF. There is no setting for columns; they are detected.</li>
  <li>Check the title and author, then convert. A PDF with selectable text takes seconds and is read in your browser.</li>
  <li>Open the preview and look at one page where the columns meet a figure. That is where a mistake would show.</li>
  <li>Download the EPUB or send it to the device.</li>
</ol>

<h2>Questions</h2>
<dl class="faq">
  <dt>Does it work with scanned papers?</dt>
  <dd>Yes. The page goes through OCR first. See <a href="/en/scanned-pdf-to-epub/">scanned PDFs</a>.</dd>
  <dt>What does it cost?</dt>
  <dd>${CUSTO_EN}</dd>
  <dt>A paper came out in the wrong order. What now?</dt>
  <dd>Tell us at <a href="https://github.com/pdvrx/epubly/issues" rel="noopener">github.com/pdvrx/epubly/issues</a>, with a link to the article if it is public. The page is public, so do not attach files you cannot share.</dd>
</dl>`,
  },
  {
    slug: 'pdf-footnotes-to-epub', grupo: 'notas', imagem: 4,
    titulo: 'Keep footnotes working when you convert a PDF to EPUB',
    seoTitle: 'PDF to EPUB with clickable footnotes · Epubly',
    descricao: 'Convert a PDF with footnotes to an EPUB where each number links to its note, instead of notes landing in the middle of a sentence. Free, no sign-up.',
    resumo: 'Each number links to its note, instead of the note cutting a sentence in half.',
    lede: 'In a PDF, a footnote is just small text at the bottom of the page. Convert it carelessly and the note lands in the middle of a sentence that continues on the next page. Epubly separates the notes and links each number to its note.',
    legenda: 'The block quote and italics stay, and the number leads to the note.',
    fecho: 'Test it with the most footnoted chapter you have.',
    corpo: `
<h2>What changes in the text</h2>
<ul>
  <li>The note leaves the paragraph, and a sentence split by the page break is joined again.</li>
  <li>The raised number in the text becomes a link. Tap it to read the note.</li>
  <li>Long quotations stay indented and italics stay italic.</li>
</ul>
<p>How the note opens depends on the reading app: some show it in a small window, others jump to it.</p>

<h2>Step by step</h2>
<ol>
  <li>Open <a href="/en/">Epubly</a> and choose the PDF.</li>
  <li>To test, type a few pages with many notes in the “Pages” field.</li>
  <li>Convert, open the preview and tap a number.</li>
  <li>If it looks right, convert the whole file.</li>
</ol>

<h2>When a note may not be linked</h2>
<p>The link needs a number in the text that matches the number on the note. In a scan where the raised number is unreadable, the note is still separated from the text, but without a link. Notes gathered at the end of the book depend on how the original was laid out.</p>

<h2>Questions</h2>
<dl class="faq">
  <dt>Does it work with scanned books?</dt>
  <dd>Yes, as long as the small print is legible. See <a href="/en/scanned-pdf-to-epub/">scanned PDFs</a>.</dd>
  <dt>What does it cost?</dt>
  <dd>${CUSTO_EN}</dd>
</dl>`,
  },
  {
    slug: 'pdf-on-kindle', grupo: 'kindle', imagem: 3,
    titulo: 'How to read a PDF on Kindle without tiny print',
    seoTitle: 'How to read a PDF on Kindle without tiny print · Epubly',
    descricao: 'A PDF on Kindle is a shrunken A4 page. Convert it to EPUB and send it with Send to Kindle or by email, so you can choose the type size. Scans work too.',
    resumo: 'Convert to EPUB, then use Send to Kindle or email.',
    lede: 'Kindle shows a PDF as a printed sheet squeezed into a 6 or 7-inch screen. Zooming in helps, but then you drag the page around. In an EPUB the text has no fixed page, so the lines are rebuilt at the size you choose.',
    legenda: 'The same chapter opening on the e-reader screen.',
    fecho: 'Choose the PDF you keep avoiding because of the print and send it to your Kindle.',
    corpo: `
<h2>Convert</h2>
<ol>
  <li>Open <a href="/en/">Epubly</a> and choose the PDF, scanned or not.</li>
  <li>Check the title and author. That is how the book will appear in your Kindle library.</li>
  <li>Convert and download the EPUB.</li>
</ol>

<h2>Send it to the Kindle</h2>
<h3>With Send to Kindle</h3>
<p>Go to <a href="https://www.amazon.com/sendtokindle" rel="noopener">amazon.com/sendtokindle</a>, sign in, drop the EPUB and send. With Wi-Fi on, it appears on the device in a few minutes.</p>
<h3>By email</h3>
<p>Attach the EPUB to an email to your @kindle.com address. The address you send from must be on the approved list in your Amazon account, under the personal document settings. Your @kindle.com address is on the same screen.</p>

<div class="note"><p>Copying the EPUB over USB does not work: Kindle does not open EPUB files from its storage. Send to Kindle and email convert the file on the way.</p></div>

<h2>Questions</h2>
<dl class="faq">
  <dt>What if the PDF is scanned?</dt>
  <dd>Epubly reads the text in the images first. See <a href="/en/scanned-pdf-to-epub/">scanned PDFs</a>.</dd>
  <dt>And two-column papers?</dt>
  <dd>They become one column. See <a href="/en/two-column-pdf-to-epub/">two-column PDFs</a>.</dd>
  <dt>What does it cost?</dt>
  <dd>${CUSTO_EN}</dd>
</dl>`,
  },
  {
    slug: 'pdf-on-kobo', grupo: 'kobo', imagem: 2,
    titulo: 'How to read PDFs and papers on a Kobo',
    seoTitle: 'How to read PDFs and academic papers on a Kobo · Epubly',
    descricao: 'Kobo opens PDFs as fixed pages with small print. Convert them to EPUB and copy them over USB, or over Wi-Fi with KOReader. Works with papers and scans.',
    resumo: 'Convert to EPUB, then copy over USB or use KOReader over Wi-Fi.',
    lede: 'Kobo opens PDFs, but as fixed pages: small print, zoom, sideways scrolling. In an EPUB you can change type, margins and spacing as in a book from the store.',
    legenda: 'A two-column article on the e-reader screen.',
    fecho: 'Keep the USB cable at hand and convert the first PDF.',
    corpo: `
<h2>Over USB</h2>
<ol>
  <li>Open <a href="/en/">Epubly</a>, choose the PDF and check the title, author and language.</li>
  <li>Convert and download the EPUB.</li>
  <li>Connect the Kobo to the computer and tap <strong>Connect</strong> on the device.</li>
  <li>Copy the file to the <strong>KOBOeReader</strong> drive, eject it and unplug. The book appears in My Books.</li>
</ol>

<h2>Over Wi-Fi</h2>
<p>If you have KOReader installed on the Kobo, you can skip the cable: it downloads the EPUB from your personal catalog. See <a href="/en/koreader-opds/">how to set it up</a>.</p>

<h2>EPUB or KEPUB?</h2>
<p>Kobo reads plain EPUB. KEPUB is its own version of the format. If you want reading stats and time left in the chapter, run the EPUB through <a href="https://pgaskin.net/kepubify/" rel="noopener">kepubify</a> before copying it.</p>

<h2>Academic papers</h2>
<p>Two-column articles become a single column, footnotes are linked to their numbers and section headings become the table of contents. Formulas and tables come in as images. See <a href="/en/two-column-pdf-to-epub/">two-column PDFs</a>.</p>

<h2>Questions</h2>
<dl class="faq">
  <dt>Does it work with scanned PDFs?</dt>
  <dd>Yes. See <a href="/en/scanned-pdf-to-epub/">scanned PDFs</a>.</dd>
  <dt>What does it cost?</dt>
  <dd>${CUSTO_EN}</dd>
</dl>`,
  },
];

const ES = [
  {
    slug: 'pdf-escaneado-a-epub', grupo: 'escaneado', imagem: 1,
    titulo: 'Convertir un PDF escaneado a EPUB',
    seoTitle: 'PDF escaneado a EPUB gratis: en tu dispositivo, sin registro · Epubly',
    descricao: 'Convierte un libro escaneado, fotocopias o fotos de páginas en un EPUB con texto que puedes agrandar, subrayar y buscar. Gratis, se lee en tu dispositivo, sin registro.',
    resumo: 'Escaneos, fotocopias y fotos de un libro se vuelven texto que puedes agrandar y buscar.',
    lede: 'Un PDF escaneado es una pila de fotos: no puedes agrandar la letra, subrayar ni buscar una palabra. Epubly lee el texto de esas fotos, un proceso llamado OCR, y arma un EPUB que se ajusta a la pantalla.',
    legenda: 'La foto de la página se vuelve texto: puedes agrandarlo, buscar y subrayar.',
    fecho: 'Prueba primero con un capítulo: escribe sus páginas en el campo “Páginas”.',
    corpo: `
<h2>¿Tu PDF es escaneado?</h2>
<p>Ábrelo e intenta seleccionar una frase. Si la selección toma la página entera, o nada, es un escaneo. Si puedes marcar palabra por palabra, es un PDF de texto y se convierte en segundos. Si tienes dudas, ábrelo en Epubly: el sitio avisa cuando el PDF es escaneado y muestra cuánto debe tardar la lectura antes de empezar.</p>

<h2>Paso a paso</h2>
<ol>
  <li>Abre <a href="/es/">Epubly</a> y elige el PDF.</li>
  <li>Revisa el título y el autor, y elige el idioma del texto. Con el idioma correcto hay menos errores.</li>
  <li>Si solo quieres un capítulo, escribe sus páginas en el campo “Páginas”.</li>
  <li>Toca “Convertir a EPUB” y luego “Leer las páginas”. Deja la pestaña abierta hasta el final.</li>
  <li>Si aparece una lista de palabras para revisar, corrige solo las que estén mal.</li>
  <li>Descarga el EPUB y envíalo al e-reader.</li>
</ol>

<h2>Además del texto</h2>
<dl class="facts">
  <div><dt>Índice</dt><dd>Los títulos de los capítulos forman un índice que puedes tocar.</dd></div>
  <div><dt>Notas al pie</dt><dd>Se separan del texto en vez de cortar el párrafo.</dd></div>
  <div><dt>Dos columnas</dt><dd>Cada columna se lee en el orden correcto.</dd></div>
  <div><dt>Libro abierto</dt><dd>La foto con dos páginas se divide, y cada mitad pasa a ser una página.</dd></div>
</dl>

<h2>Cuánto tarda</h2>
<p>Un libro de 150 páginas suele tardar de 10 a 20 minutos, según el dispositivo. La primera vez, el sitio también descarga unos 10 MB, así que es mejor usar Wi-Fi.</p>

<h2>Cómo funciona la lectura</h2>
<p>Convertir la foto de una página en texto se llama OCR, reconocimiento óptico de caracteres. Epubly lo hace dentro del navegador, con el procesador de tu dispositivo, y las páginas no se envían.</p>
<ul>
  <li>Cada página se endereza, y el sitio separa el texto de las imágenes.</li>
  <li>Dos lectores leen el texto. Cuando no coinciden, el diccionario del idioma ayuda a elegir.</li>
  <li>Las palabras que siguen en duda van a la lista de revisión, con el trozo de la página donde están. Las que más estorban la lectura vienen primero, y “Ver más” muestra el resto.</li>
</ul>
<p>La lista no detecta todos los errores. Antes de citar un pasaje, revisa el PDF original.</p>

<h2>Cuánto cuesta</h2>
<p>${CUSTO_ES}</p>

<h2>Lo que todavía no sale bien</h2>
<ul>
  <li>Las tablas y las fórmulas entran como imagen.</li>
  <li>Los manuscritos y las páginas muy borrosas producen errores. Revisa el EPUB antes de citar.</li>
  <li>El PDF con contraseña no se abre.</li>
</ul>

<h2>Preguntas frecuentes</h2>
<dl class="faq">
  <dt>¿A dónde van las páginas escaneadas?</dt>
  <dd>No salen de tu dispositivo: la lectura se hace en el navegador.</dd>
  <dt>¿Tengo que instalar algo?</dt>
  <dd>No. Funciona en el navegador, en el computador y en el celular, sin registro.</dd>
</dl>`,
  },
  {
    slug: 'koreader-opds', grupo: 'koreader', imagem: 5,
    titulo: 'Pasar libros a KOReader por Wi-Fi con un catálogo OPDS',
    seoTitle: 'Pasar libros a KOReader por Wi-Fi, sin cable (OPDS) · Epubly',
    descricao: 'Configura una vez el catálogo OPDS de Epubly en KOReader y descarga en el aparato los EPUB que conviertas, sin cable y sin cuenta.',
    resumo: 'Configúralo una vez y descarga los EPUB directamente en el aparato.',
    lede: 'KOReader descarga libros de catálogos OPDS, que son listas de libros en una dirección de internet. Epubly te da un catálogo personal: conviertes un PDF y el EPUB te espera ahí durante 24 horas.',
    legenda: 'Las figuras del PDF también pasan al EPUB, con el pie de foto debajo.',
    fecho: 'Guarda la dirección en KOReader, convierte un PDF corto y comprueba que aparece.',
    corpo: `
<h2>Configurar una vez</h2>
<ol>
  <li>En <a href="/es/">Epubly</a>, abre <strong>Enviar al e-reader</strong>, elige la pestaña <strong>KOReader</strong> y copia tu dirección personal.</li>
  <li>En KOReader, abre <strong>Buscar → Catálogo OPDS</strong> y toca <strong>+</strong>.</li>
  <li>En nombre, escribe <code>Epubly</code>. En la URL, pon la dirección y guarda.</li>
</ol>

<h2>Enviar un libro</h2>
<ol>
  <li>Convierte el PDF en Epubly.</li>
  <li>Abre <strong>Enviar al e-reader</strong>, elige la pestaña <strong>KOReader</strong> y toca <strong>Guardar este EPUB en el catálogo</strong>.</li>
  <li>En KOReader, abre el catálogo Epubly y toca el libro para descargarlo.</li>
</ol>

<div class="note"><p>La dirección funciona como una contraseña: quien la tenga ve tus libros. El EPUB se borra a las 24 horas. Si no usas el catálogo, el EPUB no sale de tu navegador.</p></div>

<h2>Si el libro no aparece</h2>
<ul>
  <li>Convierte en el mismo navegador donde copiaste la dirección. Cada navegador tiene la suya.</li>
  <li>Después de 24 horas el archivo ya no está en el catálogo. La copia descargada en el aparato se queda.</li>
</ul>

<h2>Preguntas frecuentes</h2>
<dl class="faq">
  <dt>¿Necesito una cuenta?</dt>
  <dd>No. La dirección se genera en tu navegador.</dd>
  <dt>¿En qué aparatos funciona?</dt>
  <dd>En cualquiera con KOReader: Kobo, Kindle con jailbreak, PocketBook, Boox o Android.</dd>
</dl>`,
  },
  {
    slug: 'pdf-dos-columnas', grupo: 'colunas', imagem: 2,
    titulo: 'Leer un PDF a dos columnas en Kindle o Kobo sin hacer zoom',
    seoTitle: 'PDF a dos columnas en Kindle o Kobo, sin zoom · Epubly',
    descricao: 'Convierte artículos a dos columnas en EPUB, en el orden correcto, para leerlos en el e-reader sin zoom y sin arrastrar la página. Gratis y sin registro.',
    resumo: 'El artículo académico en una sola columna legible, en el orden correcto.',
    lede: 'Un artículo a dos columnas en una pantalla de 6 pulgadas obliga a ampliar, bajar por la columna izquierda y volver a subir por la derecha. En EPUB, el mismo texto es una sola columna con el tamaño de letra que elijas.',
    legenda: 'El artículo a dos columnas se vuelve texto corrido.',
    fecho: 'Empieza por el artículo que tienes pendiente.',
    corpo: `
<h2>Por qué fallan las dos columnas</h2>
<p>Un PDF no guarda columnas, guarda trozos de texto con una posición. Si se leen de izquierda a derecha, la primera línea de una columna se mezcla con la primera de la otra. Epubly mide el espacio entre las columnas de cada página y lee la izquierda hasta el final antes de pasar a la derecha.</p>

<h2>Qué pasa con el resto</h2>
<dl class="facts">
  <div><dt>Notas al pie</dt><dd>Salen de la columna y quedan enlazadas a su número.</dd></div>
  <div><dt>Encabezados repetidos</dt><dd>El nombre de la revista y el número de página se quitan del texto.</dd></div>
  <div><dt>Figuras</dt><dd>Se conservan como imagen, con el pie debajo.</dd></div>
  <div><dt>Tablas y fórmulas</dt><dd>Entran como imagen. Un artículo lleno de ecuaciones se lee mejor en PDF.</dd></div>
</dl>

<h2>Paso a paso</h2>
<ol>
  <li>Abre <a href="/es/">Epubly</a> y elige el PDF. Las columnas se detectan solas.</li>
  <li>Revisa el título y el autor, y convierte. Un PDF de texto tarda segundos.</li>
  <li>Descarga el EPUB. Para Kindle, súbelo a <a href="https://www.amazon.com/sendtokindle" rel="noopener">amazon.com/sendtokindle</a>. Para Kobo, cópialo por USB. Con KOReader, usa <a href="/es/koreader-opds/">el catálogo por Wi-Fi</a>.</li>
</ol>

<h2>Preguntas frecuentes</h2>
<dl class="faq">
  <dt>¿Funciona con artículos escaneados?</dt>
  <dd>Sí. Mira <a href="/es/pdf-escaneado-a-epub/">cómo convertir un PDF escaneado</a>.</dd>
  <dt>¿Cuánto cuesta?</dt>
  <dd>${CUSTO_ES}</dd>
</dl>`,
  },
];

// Tradução das páginas legais. Mudou o português em gerar.js? Mude aqui também.
const LEGAIS_EN = ({ REPO, CONTATO }) => [
  {
    slug: 'privacy', grupo: 'privacidade',
    titulo: 'Privacy',
    seoTitle: 'Privacy · Epubly',
    descricao: 'What happens to your PDF on Epubly: what stays in the browser, what is sent, to whom and for how long.',
    lede: 'What stays in your browser, what is sent, to whom and for how long. It depends on the kind of PDF and the options you turn on.',
    corpo: `
<h2>Your PDF</h2>
<dl class="casos">
  <div><dt>Text PDF</dt><dd><p>A PDF where you can select the words. It is read in your browser, and the file is not sent.</p></dd></div>
<div><dt>Scanned PDF</dt><dd><p>It is also read on your device. The pages are not sent to Epubly or to other companies.</p></dd></div>
  <div><dt>Text PDF without a table of contents</dt><dd><p>When Epubly does not recognize the table of contents of a text PDF, short excerpts of each page go once to an artificial intelligence service, only to locate the chapters. They pass through Epubly's server and the OpenRouter service. This does not happen when scanned pages are read on your device.</p></dd></div>
  <div><dt>KOReader catalog</dt><dd><p>Only if you choose to save to the catalog, the EPUB goes to Epubly's server with its title, author and page count. The file is deleted after 24 hours. Anyone with your personal address can see the books.</p></dd></div>
</dl>

<h2>What stays in your browser</h2>
<p>The text read from the scanned pages of the last 20 PDFs, so the pages are not read again. Also the site language, your catalog address, the @kindle.com address you type, a random number that identifies this browser, the code of your donation, if any, and your choice about statistics.</p>

<h2>What the server records</h2>
<dl class="casos">
<div><dt>Chapter search</dt><dd><p>To prevent abuse of the artificial intelligence service, the server may keep the random number of your browser and your IP address (or its range), deleted 40 days after the last use.</p></dd></div>
  <div><dt>Daily limits</dt><dd><p>To prevent abuse, the IP address also goes into counters of conversions, catalog uploads and donation attempts, deleted after 24 hours.</p></dd></div>
  <div><dt>Payments</dt><dd><p>You pay on Stripe's site (Mercado Pago in Brazil), and that is where you enter your details. Epubly records the amount, date, payment number, and the code tied to the payment: for 30 days if the payment is not completed, for 400 days if it is.</p></dd></div>
</dl>

<h2>Other services the site uses</h2>
<dl class="casos">
  <div><dt>Hosting and fonts</dt><dd><p>The pages are on GitHub Pages and the fonts come from Google Fonts. As on any site, these services receive your IP address when a page opens.</p></dd></div>
  <div><dt>Robot check</dt><dd><p>Before it uses the server, the site may ask you to confirm you are not a robot. This check is run by Cloudflare, which receives your IP address and browser data.</p></dd></div>
  <div><dt>Google Analytics</dt><dd><p>Loaded only if you accept. It receives the pages visited, browser data and what happens in the conversion: number of pages and words, file size, duration, type of error and clicks on buttons such as download and donate, with the amount chosen. It never receives the content or the file name.</p></dd></div>
</dl>

<h2 id="estatisticas">Your choice about statistics</h2>
<div class="escolha" id="escolha">
  <p id="escolhaEstado" role="status">Turn on JavaScript to see and change your choice. Without it, Google Analytics is not loaded.</p>
  <div class="escolha-botoes" id="escolhaBotoes" hidden>
    <button type="button" class="btn linha" data-escolha="yes">Allow</button>
    <button type="button" class="btn linha" data-escolha="no">Do not allow</button>
  </div>
</div>

<h2>How to delete your data</h2>
<p>In your browser settings, find site data and delete the entry for <strong>epubly.app</strong>. That removes the saved text, the catalog address and your choices. On the server, counters and catalog books are deleted within the periods above.</p>


<h2>Contact</h2>
<p>Questions and requests about your data: <a href="${CONTATO}" rel="noopener">github.com/pdvrx/epubly/issues</a>. Messages there are public, so do not include personal data.</p>`,
  },
  {
    slug: 'terms', grupo: 'termos',
    titulo: 'Terms of use',
    seoTitle: 'Terms of use · Epubly',
    descricao: 'Epubly’s rules in a few lines: what the service offers, its limits and how donations work.',
    lede: 'What you can expect from Epubly and what it expects from you.',
    corpo: `
<h2>The service</h2>
<p>Epubly converts PDF to EPUB. It is free, asks for no sign-up and is offered as is, with no guarantee that it will always work or get everything right. It may change, fail or go offline.</p>
<p>Conversion makes mistakes, mostly on scanned pages. Check the EPUB before you quote, study or pass it on, and keep the original PDF.</p>

<h2>What you convert</h2>
<p>Convert only what you have the right to use: your own works, works in the public domain, works under a license that allows it or copies the law permits. You are responsible for the file and for how you use the EPUB.</p>

<h2>Limits</h2>
<dl class="casos">
  <div><dt>Text PDF</dt><dd><p>No page limit. This is a PDF where you can select the words.</p></dd></div>
<div><dt>Scanned PDF</dt><dd><p>No page limit. The reading happens on your device, so the time depends on it.</p></dd></div>
  <div><dt>Tables and formulas</dt><dd><p>They go into the EPUB as images.</p></dd></div>
  <div><dt>What does not work</dt><dd><p>Password-protected PDFs do not open. Handwriting and very blurry pages come out with errors.</p></dd></div>
</dl>

<h2>Donations</h2>
<ul>
<li>Donations are voluntary and help keep the site online.</li>
<li>Outside Brazil, you can donate in US dollars, from US$ 3 to US$ 100, by card, through Stripe.</li>
</ul>

<h2>Code and contact</h2>
<p>The <a href="${REPO}" rel="noopener">Epubly code</a> is open, under the MIT license. Problems and questions: <a href="${CONTATO}" rel="noopener">github.com/pdvrx/epubly/issues</a>, a public page. What happens to your files is on the <a href="/en/privacy/">privacy page</a>.</p>`,
  },
];

module.exports = { EN, ES, LEGAIS_EN };
