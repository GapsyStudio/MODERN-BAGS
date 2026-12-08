// @ts-nocheck
/*
  Gapsy · Hero — loader + intro + scroll parallax. Markup: sections/gapsy-hero.liquid
  Intro: stripes slide in from the left with gaps → close into one block → heading letters rise,
  model rises, photos unmask, texts and badge fade in. Calls Gapsy.introDone() so the header follows.
*/
(() => {
  if (!window.Gapsy) return;
  Gapsy.register('hero', (el, { desktop, reduce }) => {
    const q = (s) => [...el.querySelectorAll(s)];
    const title = el.querySelector('[data-hero-title]');
    const stripes = q('[data-hero-stripe]');
    const model = el.querySelector('[data-hero-model]');
    const modelInner = el.querySelector('[data-hero-model-inner]');
    const photos = q('[data-hero-photo]');
    const texts = q('[data-hero-text]');
    const badge = el.querySelector('[data-hero-badge]');
    const counter = el.querySelector('[data-hero-counter]');
    const countEl = el.querySelector('[data-hero-count]');
    const barEl = el.querySelector('[data-hero-bar]');
    const pre = q('.gapsy-pre');
    const show = () => { pre.forEach((n) => n.classList.remove('gapsy-pre')); };

    const chars = [];
    q('[data-hero-line]').forEach((line) => chars.push(...Gapsy.split(line, 'chars')));
    const prefix = el.querySelector('[data-hero-prefix]');

    const seen = document.documentElement.classList.contains('gapsy-intro-seen');
    if (reduce || seen || !el.hasAttribute('data-gapsy-intro')) {
      if (counter) counter.remove();
      show();
      // Already seen this session: a quick settle instead of the full loader.
      if (seen && !reduce) gsap.from([...texts, badge].filter(Boolean), { autoAlpha: 0, y: 12, duration: 0.25, ease: 'power2.out', stagger: 0.04 });
      Gapsy.introDone();
      return () => {};
    }
    try { sessionStorage.setItem('gapsy-intro', '1'); } catch (e) {}

    // Start states, then reveal the elements (they were hidden by .gapsy-pre to avoid a flash).
    gsap.set(stripes, { clipPath: 'inset(50% 100% 50% 0%)' });
    gsap.set(chars, { yPercent: 110 });
    if (prefix) gsap.set(prefix, { autoAlpha: 0, x: -30 });
    gsap.set(model, { yPercent: 18, autoAlpha: 0 });
    gsap.set(photos, { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set(q('[data-hero-photo-media] > *'), { scale: 1.35 });
    gsap.set(texts, { autoAlpha: 0, y: 24 });
    if (badge) gsap.set(badge, { autoAlpha: 0, scale: 0.6, rotate: -90 });
    show();

    // Full intro ≈ 1.4 s (first visit only): stripes open → H1 rises line by line → stripes close → model + photos.
    let readyDone = false;
    const tl = gsap.timeline({ delay: 0.05, defaults: { ease: 'power3.out' } });
    tl.to(stripes, { clipPath: 'inset(28% 0% 28% 0%)', duration: 0.6, ease: 'power3.inOut', stagger: { each: 0.05, from: 'start' } })
      .to(badge || {}, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.7, ease: 'back.out(1.6)' }, 0.3)
      .to(chars, { yPercent: 0, duration: 0.7, stagger: 0.015, ease: 'expo.out' }, 0.2)
      .to(prefix || {}, { autoAlpha: 1, x: 0, duration: 0.6 }, 0.4)
      .call(() => { if (!readyDone) tl.pause(); }, null, 0.7) // waits here until the hero photos + fonts are ready (max 1.2 s)
      .to(stripes, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power3.inOut', stagger: { each: 0.03, from: 'center' } }, 0.72)
      .to(model, { yPercent: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out' }, 0.9)
      .add(() => Gapsy.introDone(), 1.0)
      .to(photos, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.inOut', stagger: 0.1 }, 0.95)
      .to(q('[data-hero-photo-media] > *'), { scale: 1, duration: 1, ease: 'expo.out', stagger: 0.1 }, 1.05)
      .to(texts, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06 }, 1.1)
      .add(() => gsap.set([...stripes, ...photos], { clearProps: 'clipPath' }));

    // Loader: count up while the hero images and fonts load (max 3 s), then continue the intro.
    const imgs = q('img').filter((i) => i.loading !== 'lazy');
    const loaded = Promise.all(imgs.map((i) => (i.complete ? Promise.resolve() : new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }))));
    const ready = Promise.race([Promise.all([loaded, document.fonts ? document.fonts.ready : Promise.resolve()]), new Promise((r) => setTimeout(r, 1200))]);
    const count = { v: 0 };
    const paint = () => {
      if (countEl) countEl.textContent = String(Math.round(count.v)).padStart(3, '0');
      if (barEl) barEl.style.transform = `scaleX(${count.v / 100})`;
    };
    const pre1 = gsap.to(count, { v: 86, duration: 0.6, ease: 'power2.out', onUpdate: paint });
    let finished = false;
    Promise.all([ready, new Promise((r) => pre1.eventCallback('onComplete', r))]).then(() => {
      if (finished) return;
      gsap.to(count, { v: 100, duration: 0.15, ease: 'power1.in', onUpdate: paint, onComplete: () => {
        if (counter) gsap.to(counter, { autoAlpha: 0, y: -8, duration: 0.25, ease: 'power3.in' });
        readyDone = true;
        if (tl.paused()) tl.resume();
      } });
    });

    // Scroll parallax (desktop only; on mobile the stage is in normal flow).
    const triggers = [];
    if (desktop && el.dataset.parallax === 'true') {
      const scrub = { trigger: el, start: 'top top', end: 'bottom top', scrub: true };
      triggers.push(gsap.to(title, { yPercent: 35, ease: 'none', scrollTrigger: scrub }));
      // the model stays put: its photo ends at the bottom edge of the hero, moving it would show the cut
      photos.forEach((p) => {
        const speed = parseFloat(p.dataset.speed || 0);
        triggers.push(gsap.to(p, { y: () => -Gapsy.rem(speed / 16) * 3, ease: 'none', scrollTrigger: { ...scrub, invalidateOnRefresh: true } }));
      });
    }

    return () => { finished = true; pre1.kill(); tl.kill(); triggers.forEach((t) => t.scrollTrigger && t.scrollTrigger.kill()); };
  });
})();
