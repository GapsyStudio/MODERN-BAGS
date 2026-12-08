// @ts-nocheck
/*
  Gapsy · page transition — a short cross-fade, no render delay.
  Leave: the page fades out in 150 ms, then the browser navigates.
  Arrive: the content is visible at once; .gapsy-pt-in (set before first paint by the inline
  script in layout/theme.liquid) plays a 250 ms fade + 12px rise in CSS (assets/gapsy.css).
  Skips: other domains, new tabs/modifier keys, #anchors, downloads, cart/checkout forms, JS links,
  product cards (they use the photo morph, snippets/gapsy-view-transition.liquid).
  On/off: Theme settings → Modern Bags · Motion → "Page transition". Off for reduced motion.
*/
(() => {
  const html = document.documentElement;
  const KEY = 'gapsy-pt';
  const store = (v) => { try { v ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); } catch (e) {} };

  // The arrival fade is pure CSS; clear the flag so a reload does not replay it.
  store(false);
  setTimeout(() => html.classList.remove('gapsy-pt-in'), 400);

  // Back/forward cache: never come back to a faded-out page.
  window.addEventListener('pageshow', (e) => {
    document.querySelectorAll('.gapsy-card__image').forEach((i) => (i.style.viewTransitionName = ''));
    if (e.persisted) { html.classList.remove('gapsy-pt-in', 'gapsy-pt-out'); store(false); }
  });

  const on = document.querySelector('[data-gapsy-pt]');
  if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.dataset.noTransition !== undefined) return;
    if (a.hasAttribute('data-cart-open') && window.Gapsy && Gapsy.cart) return; // opens the bag drawer instead
    // Product card → product page: the browser morphs the photo (View Transitions).
    const card = a.closest('[data-product-card]');
    if (card && 'onpagereveal' in window) {
      const img = card.querySelector('.gapsy-card__image');
      if (img) {
        document.querySelectorAll('.gapsy-card__image').forEach((i) => (i.style.viewTransitionName = ''));
        img.style.viewTransitionName = 'gapsy-product';
        try { sessionStorage.setItem('gapsy-vt', '1'); } catch (err) {}
        return;
      }
    }
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return; // same page / #anchor
    if (/^\/(cart\/(add|change|clear)|checkout|account\/logout)/.test(url.pathname) || /^(mailto|tel|javascript):/.test(a.getAttribute('href'))) return;
    e.preventDefault();
    html.classList.add('gapsy-pt-out');
    store(true);
    setTimeout(() => { location.href = url.href; }, 150);
  });
})();
