// Epubly · Analytics das páginas de guia (12/12/2026)
// Mesmo Google Analytics do index.html e a mesma escolha de consentimento (localStorage
// "epubly_consent", gravada pela barra do conversor). Sem escolha, fica negado. Num arquivo à
// parte porque a CSP destas páginas não permite script inline.
window.dataLayer = window.dataLayer || [];
function gtag(){ dataLayer.push(arguments); }
(function () {
  var c = null;
  try { c = localStorage.getItem('epubly_consent'); } catch (e) {}
  gtag('consent', 'default', { analytics_storage: c === 'yes' ? 'granted' : 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date());
  gtag('config', 'G-D4R83PBQC6', { send_page_view: true });
  // Qual guia levou a pessoa ao conversor.
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a.btn');
    if (a) { try { gtag('event', 'guia_cta', { guia: location.pathname }); } catch (e) {} }
  });
})();
