// Epubly · Analytics e escolha de estatísticas das páginas estáticas (12/12/2026)
// Usa a mesma escolha do conversor (localStorage "epubly_consent", 'yes' ou 'no'). Num arquivo à
// parte porque a CSP destas páginas não permite script inline.
// ANTES: o gtag.js vinha no HTML e só o modo de consentimento mudava; mesmo com "Recusar", o Google
// recebia avisos sem cookie. AGORA (28/12/2026): sem 'yes', nada do Analytics é pedido ao Google.
(function () {
  var ID = 'G-D4R83PBQC6', CHAVE = 'epubly_consent', carregado = false;

  function ler() { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } }

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function ligar() {
    window['ga-disable-' + ID] = false;
    if (carregado) return;
    carregado = true;
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    gtag('config', ID, { send_page_view: true });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }
  // Depois de carregado, o script não sai da página: esta chave do próprio Google o silencia, e os
  // cookies que ele gravou são apagados.
  function desligar() {
    window['ga-disable-' + ID] = true;
    var fim = '=; Max-Age=0; path=/';
    ['_ga', '_ga_' + ID.slice(2)].forEach(function (n) {
      document.cookie = n + fim;
      document.cookie = n + fim + '; domain=' + location.hostname;
    });
  }

  if (ler() === 'yes') ligar();

  // Qual guia levou a pessoa ao conversor.
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a.btn');
    if (a && carregado && ler() === 'yes') gtag('event', 'guia_cta', { guia: location.pathname });
  });

  // Página de privacidade: mostra a escolha atual e deixa mudar.
  var estado = document.getElementById('escolhaEstado'), botoes = document.getElementById('escolhaBotoes');
  if (!estado || !botoes) return;
  function mostrar() {
    var c = ler();
    var en = document.documentElement.lang === 'en';
    if (en) estado.textContent = c === 'yes' ? 'Statistics allowed: Google Analytics is loaded in this browser.'
      : c === 'no' ? 'Statistics not allowed: Google Analytics is not loaded in this browser.'
      : 'You have not chosen yet. Until you do, Google Analytics is not loaded.';
    else estado.textContent = c === 'yes' ? 'Estatísticas permitidas: o Google Analytics é carregado neste navegador.'
      : c === 'no' ? 'Estatísticas não permitidas: o Google Analytics não é carregado neste navegador.'
      : 'Você ainda não escolheu. Enquanto isso, o Google Analytics não é carregado.';
    Array.prototype.forEach.call(botoes.children, function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-escolha') === c));
    });
  }
  botoes.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    var v = b.getAttribute('data-escolha');
    try { localStorage.setItem(CHAVE, v); } catch (e) {}
    if (ler() !== v) { estado.textContent = 'O navegador bloqueou a gravação da escolha. O Google Analytics não é carregado.'; desligar(); return; }
    if (v === 'yes') ligar(); else desligar();
    mostrar();
  });
  // Escolha feita em outra aba.
  window.addEventListener('storage', function (ev) { if (ev.key === CHAVE) mostrar(); });
  botoes.hidden = false;
  mostrar();
})();
