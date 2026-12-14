/* Unfold core, loaded on every page after content/site.js and apply.js.
   - pours the content into the page (or, inside the editor's preview, the editor's unsaved draft)
   - exposes window.UnfoldReady, a promise the page scripts wait for before they animate anything
   - the capsule cursor, nav links, and the page transition where the nav capsule swells over the screen */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PREVIEW = new URLSearchParams(location.search).has('unfold-preview');
  window.UNFOLD_PREVIEW = PREVIEW;

  /* ---------- content ---------- */
  let done;
  window.UnfoldReady = new Promise(r => { done = r; });
  let started = false;
  const start = content => {
    if (started) return;
    started = true;
    window.UNFOLD_CONTENT = content;
    UnfoldApply.apply(document, content);
    done(content);
  };
  if (PREVIEW) {
    // the editor answers unfold:ready with its draft; afterwards it sends small live edits
    addEventListener('message', e => {
      if (e.origin !== location.origin || !e.data) return;
      const d = e.data;
      if (d.type === 'unfold:content') start(d.content);
      if (d.type === 'unfold:text' && started) {
        $$(`[data-t="${d.path}"]`).forEach(el => { el.textContent = UnfoldApply.tie(d.value); });
        $$(`[data-h="${d.path}"]`).forEach(el => { el.innerHTML = d.value; });
      }
      if (d.type === 'unfold:theme' && started) {
        window.UNFOLD_CONTENT.theme = d.theme;
        UnfoldApply.theme(document, window.UNFOLD_CONTENT);
      }
      if (d.type === 'unfold:scroll') { if (window.UnfoldStage && window.UnfoldStage.locked) window.UnfoldGo('#top'); scrollTo(0, d.y); }
      if (d.type === 'unfold:go') {
        if (window.UnfoldGo) window.UnfoldGo(d.sel);
        else { const el = document.querySelector(d.sel); if (el) el.scrollIntoView(); }
      }
    });
    addEventListener('scroll', () => parent.postMessage({ type: 'unfold:scrolled', y: scrollY }, location.origin), { passive: true });
    parent.postMessage({ type: 'unfold:ready', page: document.body.dataset.page }, location.origin);
    setTimeout(() => start(window.UNFOLD_SITE), 2000);
  } else {
    start(window.UNFOLD_SITE);
  }

  /* ---------- cursor: a capsule that stretches with speed and turns into a caret over text fields ---------- */
  const cur = $('#cur');
  if (cur && matchMedia('(hover:hover)').matches) {
    let mx = -100, my = -100, x = -100, y = -100;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
    const tick = () => {
      const dx = mx - x, dy = my - y;
      x += dx * .2; y += dy * .2;
      const v = Math.min(Math.hypot(dx, dy) / 60, 1.4), a = Math.atan2(dy, dx) * 180 / Math.PI;
      const flat = cur.classList.contains('text');
      cur.style.transform = `translate(${x}px,${y}px) rotate(${flat ? 0 : a}deg) scale(${flat ? 1 : 1 + v},${flat ? 1 : 1 - v * .3})`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    document.addEventListener('pointerover', e => cur.classList.toggle('text', !!e.target.closest('input, textarea')));
  }

  /* ---------- page transition ---------- */
  const pt = $('#pt'), nav = $('#nav');
  const navCapsule = () => {
    const r = nav ? nav.getBoundingClientRect() : { top: 12, bottom: 58, left: innerWidth / 2 - 150, right: innerWidth / 2 + 150, height: 46 };
    return `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round ${r.height / 2}px)`;
  };
  const FULL = 'inset(0px 0px 0px 0px round 0px)';
  if (pt && document.documentElement.classList.contains('arriving')) {
    sessionStorage.removeItem('unfold-pt');
    // a tick later, so a page script can jump to its #section underneath before the reveal
    window.UnfoldReady.then(() => setTimeout(() => {
      pt.classList.add('on');
      document.documentElement.classList.remove('arriving');
      uncover();
    }, 60));
  }
  const uncover = (after) => {
    const anim = pt.animate([{ clipPath: FULL }, { clipPath: navCapsule() }], { duration: RM ? 1 : 750, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
    anim.onfinish = () => { pt.classList.remove('on'); pt.getAnimations().forEach(x => x.cancel()); if (after) after(); };
  };
  // cover the screen with the nav capsule, run jump() underneath, then shrink back into the nav
  let covering = false;
  window.UnfoldCover = jump => {
    if (!pt || covering) { if (!covering) jump(); return; }
    covering = true;
    pt.classList.add('on');
    pt.animate([{ clipPath: navCapsule() }, { clipPath: FULL }], { duration: 520, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).onfinish = () => {
      jump();
      requestAnimationFrame(() => requestAnimationFrame(() => uncover(() => { covering = false; })));
    };
  };
  window.UnfoldLeave = href => {
    if (!pt || PREVIEW || RM) { location.href = href; return; }
    sessionStorage.setItem('unfold-pt', '1');
    pt.classList.add('on');
    pt.animate([{ clipPath: navCapsule() }, { clipPath: FULL }], { duration: 650, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).onfinish = () => { location.href = href; };
  };
  addEventListener('pageshow', e => { if (e.persisted && pt) { pt.classList.remove('on'); pt.getAnimations().forEach(a => a.cancel()); } });

  /* ---------- links ---------- */
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href], [data-go]');
    if (!a) return;
    // same-page section jumps are handled by the page script (window.UnfoldGo)
    const go = a.dataset.go;
    if (go && window.UnfoldGo && document.querySelector(go)) { e.preventDefault(); window.UnfoldGo(go); return; }
    if (!a.href || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    // in the editor's preview an outside site would replace the preview (or be refused by its frame policy), so it opens in a tab
    if (PREVIEW && /^https?:$/.test(url.protocol) && url.origin !== location.origin) { e.preventDefault(); window.open(url.href, '_blank', 'noopener'); return; }
    if (url.origin !== location.origin || !/\.html?$|\/$/.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.hash) return;
    if (PREVIEW) { e.preventDefault(); parent.postMessage({ type: 'unfold:navigate', href: url.pathname.split('/').pop() || 'index.html', hash: url.hash }, location.origin); return; }
    e.preventDefault();
    window.UnfoldLeave(url.href);
  });

  // mark the current page in the nav
  const here = location.pathname.split('/').pop() || 'index.html';
  $$('.nav a.l').forEach(a => { if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page'); });

  /* ---------- phone menu: the nav capsule grows down into a panel of big links ----------
     The links are copies of the nav's own, so they carry the same content bindings and the editor's live edits. */
  if (nav) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'mbtn'; btn.setAttribute('aria-label', 'Menu'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<i></i><i></i>';
    nav.querySelector('.get').before(btn);
    const menu = document.createElement('div');
    menu.className = 'mmenu'; menu.id = 'mmenu'; btn.setAttribute('aria-controls', 'mmenu');
    $$('a.l', nav).forEach(a => { const c = a.cloneNode(true); c.className = 'ml'; menu.append(c); });
    nav.after(menu);
    const set = open => {
      if (open === nav.classList.contains('open')) return;
      nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', open);
      const r = nav.getBoundingClientRect(), m = menu.getBoundingClientRect();
      const cap = `inset(${r.top - m.top}px ${m.right - r.right}px ${m.bottom - r.bottom}px ${r.left - m.left}px round ${r.height / 2}px)`;
      menu.classList.add('on');
      const anim = menu.animate([{ clipPath: open ? cap : 'inset(0px round 32px)' }, { clipPath: open ? 'inset(0px round 32px)' : cap }],
        { duration: RM ? 1 : open ? 560 : 420, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
      if (open) $$('.ml', menu).forEach((l, i) => l.animate([{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: RM ? 1 : 700, delay: RM ? 0 : 160 + i * 50, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' }));
      else anim.onfinish = () => { if (!nav.classList.contains('open')) { menu.classList.remove('on'); menu.getAnimations().forEach(x => x.cancel()); } };
    };
    btn.addEventListener('click', () => set(!nav.classList.contains('open')));
    // a link in the menu closes it first; its own jump or page change runs from the shared click handler above
    menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    nav.querySelector('.get').addEventListener('click', () => set(false));
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    addEventListener('resize', () => { if (innerWidth > 680) set(false); });
  }
})();
