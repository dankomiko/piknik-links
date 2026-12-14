/* Unfold preloader, home page only. A ball bounces (CSS) until the first screen is ready: the font and
   the hero screens, after at least .9 s so it never just flickers, at most 7 s on a slow network.
   window.UnfoldPreload resolves true when ready (false when the preloader is off); home.js then turns the ball into the
   capsule the screen window opens from. */
(function () {
  const html = document.documentElement;
  if (!html.classList.contains('preloading')) { window.UnfoldPreload = Promise.resolve(false); return; }
  let done;
  window.UnfoldPreload = new Promise(r => { done = r; });
  const t0 = performance.now(), MIN = 900, MAX = 7000;
  let fonts = !document.fonts;
  if (document.fonts) document.fonts.ready.then(() => { fonts = true; });
  const ready = () => {
    // the screens get their src when core.js pours the content in; until then they count as not loaded
    const imgs = [...document.querySelectorAll('#reel img')];
    return fonts && window.UNFOLD_CONTENT && imgs.length > 0 && imgs.every(i => i.getAttribute('src') && i.complete);
  };
  const tick = now => {
    const t = now - t0;
    if (t > MAX || (t > MIN && ready())) done(true); else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
