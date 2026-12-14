/* Unfold home page motion. Runs after core.js has poured the content in (window.UnfoldReady).
   Works with any number of features and screens: the stepped stage counts what the content file contains. */
window.UnfoldReady.then(site => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOVER = matchMedia('(hover:hover)').matches;
  const PREVIEW = window.UNFOLD_PREVIEW;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const pad = n => String(n).padStart(2, '0');
  // arriving with #features, #pricing etc. jumps straight there under the transition cover, so the intro is skipped
  const HASH = ['#features', '#screens', '#pricing', '#rating', '#get'].includes(location.hash) ? location.hash : '';
  // index.html turns off scroll restoration; this catches a browser that restored the old position anyway
  if (!HASH && !window.UNFOLD_PREVIEW && scrollY > 0) window.scrollTo(0, 0);

  /* ---------- odometer in the hero capsule ---------- */
  const odo = $('#odo'), amount = odo.textContent.trim();
  odo.parentElement.setAttribute('aria-label', (site.hero && site.hero.amountLabel) || amount);
  odo.setAttribute('aria-hidden', 'true');
  odo.innerHTML = [...amount].map(ch => /\d/.test(ch)
    ? `<span class="d"><span>${Array.from({ length: 10 }, (_, i) => `<i>${i}</i>`).join('')}</span></span>`
    : `<span>${ch}</span>`).join('');
  const odoCols = $$('.d > span', odo), odoDigits = [...amount].filter(c => /\d/.test(c)).map(Number);
  odoCols.forEach((c, i) => { c.style.transitionDelay = i * 60 + 'ms'; });
  const roll = () => odoCols.forEach((c, i) => { c.style.transform = `translateY(${-odoDigits[i]}em)`; });
  // Pikniks come in any size, so once the amount has landed it keeps rolling to other full counts (3/3, 5/5 …)
  const SIZES = [3, 5, 8, 4, 6], cyc = { t: 0, k: 0 };
  const setOdo = () => {
    roll();
    if (cyc.t || RM || odoDigits.length !== 2 || odoDigits[0] !== odoDigits[1]) return;
    cyc.t = setInterval(() => {
      if (document.hidden) return;
      let n; do { n = SIZES[cyc.k++ % SIZES.length]; } while (n === odoDigits[0]);
      odoDigits[0] = odoDigits[1] = n;
      roll();
    }, 2800);
  };

  /* ---------- the zoom word: the camera flies through its second letter ---------- */
  const zw = $('#zword'), word = zw ? zw.textContent.trim() : '';
  if (zw) zw.innerHTML = [...word].map((c, i) => i === 1 ? `<span id="zl">${c}</span>` : c).join('');

  /* ---------- pricing switch: every plan carries its monthly and yearly price as data attributes ---------- */
  const sw = $('#sw'), swk = $('#swk'), swb = sw ? $$('button', sw) : [], plans = $$('.plan');
  const placeK = () => { if (!sw) return; const b = swb.find(x => x.getAttribute('aria-pressed') === 'true'); swk.style.width = b.offsetWidth + 'px'; swk.style.transform = `translateX(${b.offsetLeft - 5}px)`; };
  swb.forEach(b => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    swb.forEach(x => x.setAttribute('aria-pressed', String(x === b))); placeK();
    const yearly = b.dataset.p === 'y';
    plans.forEach(plan => {
      const v = $('.amt .v', plan), unit = $('.amt small', plan);
      const price = yearly ? plan.dataset.py : plan.dataset.pm, label = (yearly ? plan.dataset.uy : plan.dataset.um) || '';
      const spans = $$(':scope > span', v), old = spans[spans.length - 1];
      if (!window.gsap || RM) { unit.textContent = label; if (old.textContent !== price) old.textContent = price; return; }
      // a quick second click: settle the previous swap before starting this one
      spans.slice(0, -1).forEach(x => { gsap.killTweensOf(x); x.remove(); });
      gsap.killTweensOf([old, v, unit]); gsap.set(old, { clearProps: 'all' });
      const sameUnit = unit.textContent === label;
      if (!sameUnit) gsap.timeline()
        .to(unit, { opacity: 0, y: -6, duration: .22, ease: 'power2.in', onComplete: () => { unit.textContent = label; } })
        .fromTo(unit, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .45, ease: 'power3.out' });
      if (old.textContent === price) return;
      // the old figure rolls up and out while the new one rolls in under it; the box eases to the new width
      const w0 = v.offsetWidth;
      const nu = document.createElement('span'); nu.textContent = price; nu.className = 'in';
      old.classList.add('out'); v.append(nu);
      const w1 = nu.offsetWidth;
      gsap.timeline({ onComplete: () => { old.remove(); nu.className = ''; gsap.set([nu, v], { clearProps: 'all' }); } })
        .fromTo(v, { width: w0 }, { width: w1, duration: .7, ease: 'power3.inOut' }, 0)
        .to(old, { yPercent: -100, opacity: 0, duration: .55, ease: 'power3.inOut' }, 0)
        .fromTo(nu, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .7, ease: 'power3.inOut' }, .08);
    });
  }));
  if (sw) { placeK(); addEventListener('resize', placeK); }
  // the theme's font can arrive after fonts.ready and change the buttons' widths, so follow their size, not the font
  if (window.ResizeObserver) { const ro = new ResizeObserver(placeK); swb.forEach(x => ro.observe(x)); }

  /* ---------- App Store rating ---------- */
  const starSvg = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 16.8 6.1 20.1l1.3-6.6L2.5 8.9l6.6-.8Z"/></svg>';
  const fillStars = (box, value) => {
    box.innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="star" style="--fill:${clamp(value - i) * 100}%"><span class="off">${starSvg}</span><span class="on">${starSvg}</span></span>`).join('');
  };
  const scoreEl = $('#score-n'), countEl = $('#rcount'), mainStars = $('#stars');
  let score = scoreEl ? parseFloat(scoreEl.textContent) || 0 : 0;
  if (mainStars) fillStars(mainStars, score);
  $$('.rv').forEach(rv => fillStars($('.stars', rv), parseFloat(rv.dataset.stars) || 5));
  // split the reviews into two rows that drift in opposite directions, each doubled for a seamless loop.
  // On phones they stay one row you swipe yourself; crossing the breakpoint rebuilds one layout or the other.
  const rowA = $('#rv-a'), cards = rowA ? $$('.rv', rowA) : [], PHONE = matchMedia('(max-width:700px)');
  if (cards.length) {
    const rowB = document.createElement('div');
    rowB.className = 'rv-row rev';
    const tweens = [];
    let unhover = () => {};
    const drift = () => {
      cards.slice(Math.ceil(cards.length / 2)).forEach(c => rowB.append(c));
      if (rowB.children.length) rowA.after(rowB);
      [rowA, rowB].forEach(row => {
        const own = $$('.rv', row);
        while ($$('.rv', row).length < 6 && own.length) own.forEach(c => { const d = c.cloneNode(true); d.dataset.copy = ''; row.append(d); });
        $$('.rv', row).forEach(c => { const d = c.cloneNode(true); d.setAttribute('aria-hidden', 'true'); d.dataset.copy = ''; row.append(d); });
      });
      // the loop length is measured from the first copy, so the wrap lands exactly on a card (no 7px skip);
      // under the cursor the rows ease to a stop and ease back, instead of freezing in place
      if (window.gsap && !RM) {
        const rows = [rowA, rowB].filter(r => r.isConnected && $$('.rv', r).length);
        const build = () => {
          tweens.splice(0).forEach(t => t.kill());
          rows.forEach((row, i) => {
            const it = $$('.rv', row), period = it[it.length / 2].offsetLeft - it[0].offsetLeft;
            const from = i ? -period : 0, to = i ? 0 : -period;
            tweens.push(gsap.fromTo(row, { x: from }, { x: to, duration: period / (i ? 34 : 40), ease: 'none', repeat: -1 }));
          });
        };
        build();
        let rw = innerWidth; const onResize = () => { if (innerWidth !== rw && !PHONE.matches) { rw = innerWidth; build(); } };
        const box = $('.reviews');
        const on = () => gsap.to(tweens, { timeScale: 0, duration: .6, ease: 'power2.out', overwrite: true });
        const off = () => gsap.to(tweens, { timeScale: 1, duration: .8, ease: 'power2.in', overwrite: true });
        addEventListener('resize', onResize); box.addEventListener('pointerenter', on); box.addEventListener('pointerleave', off);
        unhover = () => { removeEventListener('resize', onResize); box.removeEventListener('pointerenter', on); box.removeEventListener('pointerleave', off); };
      }
    };
    const swipe = () => {
      tweens.splice(0).forEach(t => t.kill()); unhover(); unhover = () => {};
      $$('.rv[data-copy]').forEach(c => c.remove());
      cards.forEach(c => rowA.append(c)); rowB.remove();
      [rowA, rowB].forEach(r => { if (window.gsap) gsap.set(r, { clearProps: 'transform' }); });
    };
    (PHONE.matches ? swipe : drift)();
    PHONE.addEventListener('change', e => { swipe(); if (!e.matches) drift(); });
  }
  // live mode: read the real score and count from the App Store lookup API (JSONP, no key needed)
  const r = site.rating || {};
  if (scoreEl && r.live && r.appId) {
    const cb = 'unfoldRating' + Date.now();
    window[cb] = data => {
      const app = data && data.results && data.results[0];
      if (!app || !app.averageUserRating) return;
      score = Math.round(app.averageUserRating * 10) / 10;
      scoreEl.textContent = score.toFixed(1);
      countEl.textContent = Number(app.userRatingCount).toLocaleString('en-US');
      fillStars(mainStars, score);
      mainStars.setAttribute('aria-label', `${score.toFixed(1)} out of 5`);
      if (app.trackViewUrl) $('#rlink').href = app.trackViewUrl;
      document.dispatchEvent(new CustomEvent('unfold:rating', { detail: { score, count: app.userRatingCount } }));
    };
    const s = document.createElement('script');
    s.src = `https://itunes.apple.com/lookup?id=${encodeURIComponent(r.appId)}&country=${encodeURIComponent(r.country || 'us')}&callback=${cb}`;
    document.head.append(s);
  }

  if (!window.gsap || !window.ScrollTrigger) {
    document.documentElement.classList.remove('pre');
    setOdo();
    ['#portal', '#gal'].forEach(s => { $(s).style.clipPath = 'none'; });
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  const W = () => innerWidth, H = () => innerHeight;
  const SCRUB = 1; // one catch-up lag for every scrubbed section, so they all feel equally soft
  // Piknik: the window is a rounded rectangle, not a pill, so the portal starts with the window's own corner radius
  const winR = r => Math.min(r.height / 2, parseFloat(getComputedStyle(document.getElementById('win')).borderTopLeftRadius) || r.height / 2);
  const capsuleFrom = r => `inset(${r.top}px ${W() - r.right}px ${H() - r.bottom}px ${r.left}px round ${winR(r)}px)`;
  // a hair past the edges, so the dark hero never shows as a line along an antialiased clip edge
  const FULL = 'inset(-2px -2px -2px -2px round 0px)';
  const hero = $('#hero'), nav = $('#nav');

  /* ---------- magnetic hero button ---------- */
  if (HOVER) {
    const cta = $('#cta');
    cta.addEventListener('pointermove', e => { const r = cta.getBoundingClientRect(); gsap.to(cta, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .6, ease: 'power3' }); });
    cta.addEventListener('pointerleave', () => gsap.to(cta, { x: 0, y: 0, duration: .9, ease: 'elastic.out(1,.4)' }));
  }

  /* ---------- 01 headline hover: the cursor flips the weights ----------
     Letters near the pointer trade weight: the heavy words thin out and the thin ones fill in, like a lens of inverted contrast.
     Hovering the amount spins the odometer through random sums and settles back. */
  if (HOVER && !RM) {
    const h1 = $('.hero-h'), chars = [];
    if (window.UNFOLD_VARIABLE_FONT) $$('.hero-h .bold, .hero-h .thin').forEach(w => {
      const base = w.classList.contains('bold') ? 720 : 200;
      w.innerHTML = [...w.textContent].map(c => c === ' ' ? ' ' : `<span class="ch">${c}</span>`).join('');
      $$('.ch', w).forEach(el => chars.push({ el, base, w: base, cx: 0, cy: 0 }));
    });
    let px = -1e4, py = -1e4, on = false, live = false, em = 100;
    const measure = () => { em = parseFloat(getComputedStyle(h1).fontSize); chars.forEach(c => { const r = c.el.getBoundingClientRect(); c.cx = r.left + r.width / 2; c.cy = r.top + r.height / 2; }); };
    h1.addEventListener('pointerenter', () => { if (!live) measure(); on = live = true; });
    h1.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; });
    h1.addEventListener('pointerleave', () => { on = false; });
    addEventListener('resize', () => { live = false; });
    gsap.ticker.add(() => {
      if (!live) return;
      let moving = false;
      const sig = em * .85;
      chars.forEach(c => {
        const f = on ? Math.exp(-((c.cx - px) ** 2 + ((c.cy - py) * 1.4) ** 2) / (2 * sig * sig)) : 0;
        const t = c.base === 720 ? 720 - 580 * f : 200 + 600 * f;
        c.w += (t - c.w) * .14;
        if (Math.abs(t - c.w) > .5) moving = true; else c.w = t;
        c.el.style.fontWeight = Math.round(c.w);
        // heavier letters need more room, or neighbours like r and t run together
        c.el.style.letterSpacing = (-.055 + .02 * clamp((c.w - 200) / 520)).toFixed(4) + 'em';
      });
      if (!on && !moving) live = false;
    });
    let spin;
    $('.cap-odo').addEventListener('pointerenter', () => {
      clearInterval(spin);
      let n = 0;
      spin = setInterval(() => {
        odoCols.forEach(c => { c.style.transform = `translateY(${-Math.floor(Math.random() * 10)}em)`; });
        if (++n > 4) { clearInterval(spin); setTimeout(roll, 260); }
      }, 260);
    });
  }

  /* ---------- 01 intro: the screen window opens out of a capsule ----------
     On a fresh visit the preloader's ball drops, stretches into a bone capsule and glides to the middle of the window;
     then capsule and window grow to full size together while the bone dissolves into the screens, so there is no
     hard change of shape or color. Arriving from another page, the window simply opens from the middle. */
  if (!RM && !PREVIEW && !HASH) {
    gsap.set('.hero-h .li', { yPercent: 110 });
    gsap.set('.cap', { scale: 0 });
    const wr = $('#win').getBoundingClientRect();
    // four-value strings on both ends: the browser shortens a set clip-path to two values, which GSAP can't pair up
    const clip = (w, h) => `inset(${(wr.height - h) / 2}px ${(wr.width - w) / 2}px ${(wr.height - h) / 2}px ${(wr.width - w) / 2}px round ${Math.min(w, h) / 2}px)`;
    // the open window keeps the radius its CSS gives it (a full pill on desktop, a softer corner on phones)
    const R = Math.min(parseFloat(getComputedStyle($('#win')).borderTopLeftRadius) || 9999, Math.min(wr.width, wr.height) / 2);
    const open = `inset(0px 0px 0px 0px round ${R}px)`;
    const pw = Math.min(220, wr.width * .6), ph = 46;
    // the portal sits on top as an exact copy of the open window; keep it out of sight until the window has opened
    gsap.set('#portal', { visibility: 'hidden' });
    document.documentElement.classList.remove('pre');
    window.UnfoldPreload.then(shown => {
      const tl = gsap.timeline();
      const pl = $('#pl');
      let at = 0;
      if (shown && pl) {
        const cap = $('#pl-cap'), ball = $('#pl-dot'), c = cap.getBoundingClientRect();
        const dx = wr.left + wr.width / 2 - (c.left + c.width / 2), dy = wr.top + wr.height / 2 - (c.top + c.height / 2);
        gsap.set('#win', { clipPath: clip(pw, ph) });
        gsap.set(cap, { xPercent: -50, yPercent: -50, x: 0, y: 0 });
        gsap.set(ball, { transform: getComputedStyle(ball).transform });
        ball.style.animation = 'none';
        // the shadow's own keyframes would override a tweened opacity, so stop them and let it go with the bounce
        const sh = $('#pl-sh'); if (sh) { const cs = getComputedStyle(sh); gsap.set(sh, { opacity: cs.opacity, transform: cs.transform }); sh.style.animation = 'none'; }
        tl.to(ball, { y: 0, scaleX: 1, scaleY: 1, duration: .2, ease: 'power2.in' }, 0)
          // the shadow darkens as the ball lands, then shrinks away while the ball lifts off and stretches into the window
          .to('#pl-sh', { scale: 1.1, opacity: .2, duration: .2, ease: 'power2.in' }, 0)
          .to('#pl-sh', { scale: .3, opacity: 0, duration: .42, ease: 'power2.out' }, .2)
          .to(cap, { x: dx, y: dy, width: pw, height: ph, borderRadius: ph / 2, duration: .5, ease: 'power2.inOut' }, .16)
          // the growth picks up right where the glide ends, so the capsule never hangs before it opens
          .to(cap, { width: wr.width, height: wr.height, borderRadius: R, duration: 1, ease: 'expo.out' }, .62)
          .fromTo('#win', { clipPath: clip(pw, ph) }, { clipPath: open, duration: 1, ease: 'expo.out', immediateRender: false }, .62)
          // orange while it bounces and glides (the app's logo dot), then back to bone as it opens into the window
          .to(ball, { backgroundColor: getComputedStyle(cap).getPropertyValue('--bone').trim() || '#f4f4f7', duration: .3, ease: 'power1.inOut' }, .44)
          .to(ball, { opacity: 0, duration: .38, ease: 'power2.in' }, .64)
          .to('.pl-bg', { opacity: 0, duration: .4, ease: 'power1.out' }, .62)
          .add(() => { pl.remove(); document.documentElement.classList.remove('preloading'); }, 1.04);
        at = .62;
      } else {
        if (pl) pl.remove();
        const shut = clip(wr.width * .68, wr.height * .6);
        gsap.set('#win', { clipPath: shut, opacity: 0 });
        tl.fromTo('#win', { clipPath: shut, opacity: 0 }, { clipPath: open, opacity: 1, duration: 1.1, ease: 'expo.out', immediateRender: false }, 0);
      }
      // not rendered ahead: the strip would otherwise jump 120 px the moment the preloader is done and wait there
      tl.fromTo('#reel', { x: 120 }, { x: 0, duration: 1.4, ease: 'expo.out', immediateRender: false }, at)
        .to('.hero-h .li', { yPercent: 0, duration: 1, ease: 'expo.out', stagger: .08 }, at + .1)
        .fromTo('.hero-foot', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .8, ease: 'expo.out' }, at + .3)
        .to('.cap', { scale: 1, duration: .9, ease: 'back.out(1.8)' }, at + .5)
        .add(setOdo, at + .6)
        .add(() => { gsap.set('#win', { clearProps: 'clipPath,opacity' }); syncReel(); gsap.set('#portal', { visibility: 'visible', opacity: 0 }); })
        .to('#portal', { opacity: 1, duration: .4, ease: 'none', onComplete: () => gsap.set('#portal', { clearProps: 'visibility,opacity' }) });
    });
  } else {
    const pl = $('#pl'); if (pl) pl.remove();
    document.documentElement.classList.remove('pre', 'preloading');
    setOdo();
  }

  /* ---------- 01 → 02: the screen window opens into the next section ---------- */
  // the portal starts as an exact copy of the screen window, opens to full screen, then washes to bone
  // a fast flick can leave the hero before the smoothed scrub has opened the window all the way; the hero then washes
  // to bone as it scrolls off, so the sliver of it still showing is never a dark band. Normal scrolling never sees it.
  const hwash = document.createElement('div'); hwash.className = 'h-wash'; $('#hero').after(hwash);
  ScrollTrigger.create({ trigger: '#top', start: 'bottom bottom', end: 'bottom top',
    onEnter: () => { gsap.killTweensOf(hwash); gsap.set(hwash, { opacity: 1 }); },
    onLeaveBack: () => gsap.to(hwash, { opacity: 0, duration: .15, overwrite: true }) });
  const preel = $('#preel');
  preel.append($('#reel').cloneNode(true)); preel.firstChild.removeAttribute('id'); preel.firstChild.removeAttribute('style');
  // the copy's endless strip must run in step with the window's, or the swap at the end of the intro shows as a jump
  const syncReel = () => { const o = $('#reel').getAnimations?.()[0], c = preel.firstChild.getAnimations?.()[0]; if (o && c) c.currentTime = o.currentTime; };
  // hovering the screen window slows the strip to a stop and leaving lets it run again. It eases instead of freezing,
  // both strips (the window's and the portal's copy on top of it) change speed together, and only a moving pointer
  // counts: a cursor that happens to rest over the window while the page loads leaves the strip running.
  if (HOVER && !RM) {
    const rate = { v: 1 };
    const paint = () => [$('#reel'), preel.firstChild].forEach(el => el.getAnimations?.().forEach(a => { a.playbackRate = rate.v; }));
    let over = false;
    addEventListener('pointermove', e => {
      const r = $('#win').getBoundingClientRect();
      const now = !document.documentElement.classList.contains('preloading') && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      if (now === over) return;
      over = now;
      gsap.to(rate, { v: now ? 0 : 1, duration: now ? .9 : .6, ease: now ? 'power2.out' : 'power2.in', overwrite: true, onUpdate: paint });
    }, { passive: true });
  }
  syncReel();
  let winRect;
  const placeWin = () => {
    if (scrollY > 2 && winRect) return;
    winRect = $('#win').getBoundingClientRect();
    Object.assign(preel.style, { left: winRect.left + 'px', top: winRect.top + 'px', width: winRect.width + 'px', height: winRect.height + 'px' });
  };
  const narrow = matchMedia('(max-width:700px)');
  const sizeReel = () => {
    if (!narrow.matches) return document.documentElement.style.removeProperty('--rw');
    const win = $('#win'), h = win.clientHeight - parseFloat(getComputedStyle(win).paddingTop) * 2;
    document.documentElement.style.setProperty('--rw', Math.round(clamp(h * 402 / 874, 120, 300)) + 'px');
  };
  sizeReel(); addEventListener('resize', sizeReel);
  placeWin(); ScrollTrigger.addEventListener('refreshInit', () => { sizeReel(); placeWin(); });
  gsap.timeline({ scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom bottom', scrub: SCRUB, invalidateOnRefresh: true } })
    .fromTo('#portal', { clipPath: () => capsuleFrom(winRect) }, { clipPath: FULL, duration: 1, ease: 'power3.inOut' }, 0)
    .fromTo('#preel', { scale: 1 }, { scale: 1.18, duration: .7, ease: 'power2.inOut' }, 0)
    .fromTo('#preel', { opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(12px)', duration: .3, ease: 'power1.in' }, .3)
    .fromTo('#pwash', { opacity: 0 }, { opacity: 1, duration: .32, ease: 'power1.inOut' }, .36)
    .fromTo('#hero .hero-h, #hero .hero-foot', { y: 0, filter: 'blur(0px)', opacity: 1 }, { y: i => i ? 80 : -60, filter: 'blur(8px)', opacity: 0, duration: .5, ease: 'power2.in' }, 0)
    .fromTo('#portal .col', { y: 120 }, { y: 0, duration: 1, ease: 'power3.out' }, 0)
    // people with their phones rise into the intro once it has washed to paper
    .fromTo('.pp', { y: 140, opacity: 0, clipPath: 'inset(35% 0% 35% 0% round 999px)' }, { y: 0, opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 999px)', duration: .38, ease: 'power3.out', stagger: .07 }, .52);

  /* ---------- 02 features: the next screen grows in as a bar chart ---------- */
  const fb = $$('.fb'), shots = $$('#fmask .shot'), segs = $$('.segs i'), fmask = $('#fmask'), BARS = 6, NF = fb.length;
  let step = 0, run = null;
  const toStep = n => {
    if (n === step) return;
    if (run) run.progress(1);
    const dir = n > step ? 1 : -1, from = step; step = n;
    const wrap = document.createElement('div'); wrap.className = 'strips';
    for (let i = 0; i < BARS; i++) {
      const st = document.createElement('div'), c = shots[n].cloneNode(true);
      st.className = 'strip'; st.style.left = (i * 100 / BARS) + '%'; st.style.width = (100 / BARS + .4) + '%';
      c.style.cssText = `opacity:1;transform:none;filter:none;left:calc(${-i} * 100cqw / ${BARS})`; st.append(c); wrap.append(st);
    }
    fmask.append(wrap);
    const strips = [...wrap.children];
    run = gsap.timeline({ onComplete: () => { shots.forEach((s, i) => gsap.set(s, { opacity: i === n ? 1 : 0, scale: 1, filter: 'none' })); wrap.remove(); run = null; } })
      .fromTo(strips, { clipPath: dir > 0 ? 'inset(100% 0% 0% 0% round 999px 999px 0px 0px)' : 'inset(0% 0% 100% 0% round 0px 0px 999px 999px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)', duration: 1, ease: 'expo.inOut', stagger: { each: .055, from: dir > 0 ? 'start' : 'end' } }, 0)
      .fromTo(shots[from], { scale: 1, filter: 'brightness(1) blur(0px)' }, { scale: .9, filter: 'brightness(.2) blur(6px)', duration: 1, ease: 'power2.inOut' }, 0)
      .to($$('.li', fb[from]), { yPercent: -135 * dir, opacity: 0, duration: .45, ease: 'power3.in', stagger: .035 }, 0)
      .fromTo($$('.li', fb[n]), { yPercent: 135 * dir, opacity: 1 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: .06 }, .4)
      .to('#fodo', { yPercent: -100 / NF * n, duration: 1, ease: 'expo.inOut' }, 0)
      .add(() => segs.forEach((d, i) => d.classList.toggle('on', i === n)), 0)
      .fromTo('#fodo', { filter: 'blur(0px)' }, { keyframes: [{ filter: 'blur(5px)', duration: .5, ease: 'power2.in' }, { filter: 'blur(0px)', duration: .5, ease: 'power2.out' }] }, 0);
  };
  const featSet = n => {
    if (run) run.progress(1);
    step = n;
    shots.forEach((s, i) => gsap.set(s, { opacity: i === n ? 1 : 0, scale: 1, filter: 'none' }));
    fb.forEach((b, i) => gsap.set($$('.li', b), { yPercent: i === n ? 0 : 135, opacity: 1 }));
    gsap.set('#fodo', { yPercent: -100 / NF * n, filter: 'none' });
    segs.forEach((d, i) => d.classList.toggle('on', i === n));
  };
  featSet(0);
  // the texts are stacked on top of each other, so on narrow screens their box is sized to the tallest one
  const ftext = $('.ftext');
  const sizeFtext = () => ftext.style.setProperty('--fth', Math.ceil(Math.max(...fb.map(b => {
    // only the lines that are shown: short phones hide the paragraph
    const r = [...b.children].filter(c => c.offsetHeight).map(c => c.getBoundingClientRect());
    return r.length ? Math.max(...r.map(x => x.bottom)) - Math.min(...r.map(x => x.top)) : 0;
  }))) + 'px');
  sizeFtext(); addEventListener('resize', sizeFtext);
  if (document.fonts) document.fonts.ready.then(sizeFtext);
  // the screen leans toward the cursor; over the screen itself it tilts hard, lifts, follows and catches a glare
  if (HOVER) {
    const fbox = $('.fbox'), glare = $('.glare');
    gsap.set(fbox, { transformPerspective: 1100 });
    const wide = matchMedia('(min-width:1001px)');
    $('#features').addEventListener('pointermove', e => {
      if (e.target.closest('#gal') || !wide.matches) return;
      const r = fbox.getBoundingClientRect(), padPx = 60;
      const over = e.clientX > r.left - padPx && e.clientX < r.right + padPx && e.clientY > r.top - padPx && e.clientY < r.bottom + padPx;
      if (over) {
        const nx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1), ny = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
        gsap.to(fbox, { rotationY: nx * 24, rotationX: -ny * 18, x: nx * 22, y: ny * 16, scale: 1.05, '--sx': -nx * 60, '--sy': -ny * 30, duration: .7, ease: 'power3' });
        gsap.to(glare, { opacity: 1, '--gx': (nx + 1) * 50 + '%', '--gy': (ny + 1) * 50 + '%', duration: .5, ease: 'power3' });
      } else {
        gsap.to(fbox, { rotationY: (e.clientX / W() - .5) * 26, rotationX: -(e.clientY / H() - .5) * 18, x: 0, y: 0, scale: 1, '--sx': -(e.clientX / W() - .5) * 60, '--sy': 0, duration: 1.1, ease: 'power3' });
        gsap.to(glare, { opacity: 0, duration: .6 });
      }
    });
    $('#features').addEventListener('pointerleave', () => { gsap.to(fbox, { rotationY: 0, rotationX: 0, x: 0, y: 0, scale: 1, '--sx': 0, '--sy': 0, duration: 1.2, ease: 'elastic.out(1,.5)' }); gsap.to(glare, { opacity: 0, duration: .6 }); });
  }

  /* ---------- 02 → 03: horizontal slit opens like an eyelid ---------- */
  const galTl = gsap.timeline({ paused: true })
    .fromTo('#gal', { clipPath: 'inset(50% 0% 50% 0% round 99px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.1, ease: 'expo.inOut' }, 0)
    .fromTo('.feat-grid', { scale: 1, opacity: 1 }, { scale: .94, opacity: .4, duration: 1.1, ease: 'power2.inOut' }, 0)
    .fromTo('.gal-head, .pills', { y: 50 }, { y: 0, duration: 1, ease: 'expo.out', stagger: .06 }, .3);

  /* ---------- 03 pill accordion ---------- */
  const pills = $$('.pill'), NP = pills.length, galN = $('#gal-n');
  const bodies = pills.map(p => $('.body', p)), bshots = bodies.map(b => $('.shot', b)), labels = pills.map(p => $('.vl', p)), nums = pills.map(p => $('.num', p));
  const phone = matchMedia('(max-width:700px)');
  const accordion = p => {
    const pos = p * (NP - 1);
    let best = 0;
    pills.forEach((el, i) => {
      const w = Math.exp(-Math.pow(i - pos, 2) / .28);
      // phones swipe the screens sideways like pages in an app: the current one slides out as the next slides in
      if (phone.matches) {
        const d = i - pos, a = Math.abs(d);
        bodies[i].style.transform = `translateX(${(d * 108).toFixed(2)}%)`;
        bodies[i].style.opacity = clamp(1 - a * .7).toFixed(3);
        bshots[i].style.transform = `scale(${(1 - Math.min(a, 1) * .06).toFixed(3)})`;
        if (a < .5) best = i;
        return;
      }
      bodies[i].style.removeProperty('transform');
      el.style.flexGrow = (1 + 11 * w).toFixed(3);
      bodies[i].style.opacity = clamp((w - .35) / .5).toFixed(3);
      // only the screenshot scales: scaling the caption re-rasterised its glyphs every frame and the letters shivered
      bshots[i].style.transform = `scale(${(.92 + .08 * w).toFixed(3)})`;
      labels[i].style.opacity = nums[i].style.opacity = (1 - clamp(w * 1.4)).toFixed(3);
      if (w > .5) best = i;
    });
    // phones already show the screen's name under it, so the counter drops it there
    const t = `${pad(best + 1)} / ${pad(NP)}` + (phone.matches ? '' : ` · ${pills[best] ? pills[best].dataset.name : ''}`);
    if (galN.textContent !== t) galN.textContent = t;
  };
  accordion(0);
  // each card's content keeps the width of an open pill, so the caption never re-wraps while its pill grows or
  // shrinks; the pill just reveals more or less of it
  const sizeBodies = () => {
    const box = $('.pills'), gap = parseFloat(getComputedStyle(box).columnGap) || 0, avail = box.clientWidth - gap * (NP - 1);
    const shut = Math.max(parseFloat(getComputedStyle(pills[0]).minWidth) || 0, avail / (12 + NP - 1) * 1.06);
    const open = avail - shut * (NP - 1);
    bodies.forEach(b => { b.style.width = Math.round(open) + 'px'; });
    // phones show one screen at a time, full height, with its caption under it; the pills are only a crossfade there
    if (phone.matches) {
      const capH = Math.max(...bodies.map(b => $('.cap-t', b).offsetHeight)), gapY = parseFloat(getComputedStyle(bodies[0]).rowGap) || 0;
      const w = Math.min(box.clientWidth * .72, (box.clientHeight - capH - gapY) * 402 / 874);
      bshots.forEach(s => s.style.setProperty('--w', Math.floor(w) + 'px'));
    } else {
      // tablets hide the captions, so the screenshot is the whole card: as big as the open pill allows, never past it
      const cs = getComputedStyle(bodies[0]), bare = getComputedStyle($('.cap-t', bodies[0])).display === 'none';
      const w = Math.min(open - 2 * parseFloat(cs.paddingLeft), (box.clientHeight - 2 * parseFloat(cs.paddingTop)) * 402 / 874);
      bshots.forEach(s => { if (bare) s.style.setProperty('--w', Math.floor(w) + 'px'); else s.style.removeProperty('--w'); });
    }
  };
  sizeBodies(); addEventListener('resize', sizeBodies);
  const proxy = { p: 0 };
  phone.addEventListener('change', () => accordion(proxy.p));

  /* ---------- 02 + 03: stepped stage ----------
     Steps 0 to NF-1 are the features, then one step per screen. One scroll gesture, swipe or key press moves exactly
     one step, each step's animation always runs to the end, and input is ignored until it has. Past either end the
     page scrolls normally. */
  const zone = $('#features'), FIRST_GAL = NF, LAST = NF - 1 + NP;
  const links = { features: $('.nav [data-go="#features"]'), screens: $('.nav [data-go="#screens"]') };
  let at = 0, busy = false, locked = false, hold = false, prevY = scrollY;
  // rounded up, so a parked stage never leaves a sliver of the section above it showing
  const zoneTop = () => Math.ceil(zone.getBoundingClientRect().top + scrollY);
  const markNav = () => {
    if (links.features) links.features.classList.toggle('on', locked && at < FIRST_GAL);
    if (links.screens) links.screens.classList.toggle('on', locked && at >= FIRST_GAL);
  };
  const setInstant = n => {
    featSet(Math.min(n, NF - 1));
    galTl.progress(n >= FIRST_GAL ? 1 : 0);
    gsap.killTweensOf(proxy); proxy.p = n >= FIRST_GAL && NP > 1 ? (n - FIRST_GAL) / (NP - 1) : 0; accordion(proxy.p);
    at = n; markNav();
  };
  const goStep = n => {
    const from = at; at = n; busy = true; markNav();
    let d = 1.05;
    if (n < FIRST_GAL && from < FIRST_GAL) toStep(n);
    else if (n === FIRST_GAL && from === FIRST_GAL - 1) { galTl.timeScale(1).play(); d = 1.15; }
    else if (n === FIRST_GAL - 1 && from === FIRST_GAL) { galTl.timeScale(1.3).reverse(); d = .9; }
    else gsap.to(proxy, { p: (n - FIRST_GAL) / Math.max(1, NP - 1), duration: .95, ease: 'power3.inOut', overwrite: true, onUpdate: () => accordion(proxy.p) });
    gsap.delayedCall(d, () => { busy = false; });
  };
  // a trackpad's inertia only decays, so a delta well above the lowest one seen since the last step,
  // a change of direction, or a pause, means the user started a new gesture
  let lastWheel = 0, lastAbs = 0, floor = 0, lastSign = 0, armed = true, decaying = false, ty = null, tUsed = false, wheelAt = 0;
  // the gesture that carried the page into the stage only parks it there
  // while parked, the page itself can't scroll: the browser won't let a script cancel the rest of the gesture that
  // carried the page in, and snapping back every frame against that inertia made the stage shudder
  const freeze = on => document.documentElement.classList.toggle('stage-lock', on);
  const snap = { y: 0 }; let settling = false, touched = false; // touch momentum is left alone: catching it would fight the finger
  const lock = (n, eased, v = 0) => {
    // its inertia may still be ramping up, so treat what follows as the same gesture until it decays and surges again
    freeze(true);
    locked = true; armed = false; tUsed = true; lastWheel = performance.now(); lastAbs = 0; floor = 999; decaying = false; lastSign = 0;
    const t = zoneTop(), y0 = scrollY; prevY = t;
    if (n !== at) setInstant(n);
    // a fast flick overshoots the edge before the scroll event lands; ease back to it instead of snapping
    if (eased && Math.abs(y0 - t) > 2) {
      snap.y = y0; settling = true;
      // caught ahead of the edge, it keeps the flick's speed (power2.out starts at twice the average) and decelerates
      const dur = v > 0 && t > y0 ? clamp(2 * (t - y0) / (v * 60), .15, .45) : clamp(Math.abs(y0 - t) / H(), .2, .45);
      gsap.to(snap, { y: t, duration: dur, ease: 'power2.out', overwrite: true, onUpdate: () => window.scrollTo(0, snap.y), onComplete: () => { settling = false; window.scrollTo(0, t); } });
    } else window.scrollTo(0, t);
    markNav();
  };
  // leaving the stage: the gesture that leaves glides the page on (forward, onto the next section), and the rest of its inertia is
  // swallowed, so a long flick never throws the page past the next section. A swipe on a touch screen just lets go.
  let cool = false, gliding = false;
  const glide = { y: 0 };
  const release = (dir, smooth) => {
    locked = false; markNav(); gsap.killTweensOf(snap); settling = false;
    const from = zoneTop() + dir * 2;
    window.scrollTo(0, from); prevY = from;
    if (!smooth) { freeze(false); return; }
    // treat the rest of this flick as the same gesture until its inertia decays and a new one surges (as in lock)
    lastAbs = 0; floor = 999; decaying = false; lastSign = 0; lastWheel = performance.now();
    cool = true; gliding = true; hold = true;
    glide.y = from;
    // forward, it lands exactly on the next section's top edge instead of stopping halfway into it
    const to = dir > 0 ? zoneTop() + zone.offsetHeight : Math.max(0, from - H() * .55);
    gsap.to(glide, { y: to, duration: dir > 0 ? 1 : .9, ease: dir > 0 ? 'power3.inOut' : 'power2.out', overwrite: true,
      onUpdate: () => window.scrollTo(0, glide.y),
      onComplete: () => { gliding = false; hold = false; freeze(false); prevY = scrollY; } });
  };
  const intent = (dir, smooth = true) => {
    if (busy) return;
    const n = at + dir;
    if (n < 0 || n > LAST) release(dir, smooth); else goStep(n);
  };
  addEventListener('scroll', () => {
    const y = scrollY, t = zoneTop();
    if (hold) { prevY = y; return; }
    if (locked) { if (!settling && Math.abs(y - t) > 1) window.scrollTo(0, t); return; }
    // while the stage is in view but not parked, show the step the page will park on, so nothing swaps on screen
    if (!busy && Math.abs(y - t) < H()) { const edge = y > t ? LAST : 0; if (at !== edge) setInstant(edge); }
    // park when scrolling into the stage, not when a scrollbar drag or End key jumps over it. Coming up from below,
    // a wheel or trackpad is caught a little before the edge and eased onto it in the same direction, so a fast flick
    // never overshoots and gets pulled back (from above, the hero transition scrubs right up to the edge)
    const near = touched ? 0 : H() * .2, dy = y - prevY;
    // from above, a wheel or trackpad flick fast enough to cross the edge within the next few frames is caught before it
    // and eased the rest of the way down; otherwise its inertia overshoots and the page visibly jumps back up onto the edge
    if ((prevY < t && y >= t && y - t < H() * .5) || (dy > 0 && y < t && t - y < Math.min(near, dy * 3) && performance.now() - wheelAt < 120)) lock(0, true, dy);
    else if ((prevY > t && y <= t && t - y < H() * .5) || (dy < 0 && y > t && y - t < near && Math.abs(dy) < H() * .5)) lock(LAST, true);
    else prevY = y;
  }, { passive: true });
  addEventListener('wheel', e => {
    wheelAt = performance.now();
    if (!locked && !cool) return;
    e.preventDefault();
    const now = performance.now(), a = Math.abs(e.deltaY), sign = Math.sign(e.deltaY);
    if (a < lastAbs) decaying = true;
    if (now - lastWheel > 180 || (sign && lastSign && sign !== lastSign) || (decaying && a > floor * 2 + 6)) { armed = true; decaying = false; }
    floor = decaying ? Math.min(floor, a) : a;
    lastWheel = now; lastAbs = a; if (sign) lastSign = sign;
    if (!armed || a < 4 || busy) return;
    armed = false; floor = a; decaying = false;
    // after a glide, the first fresh gesture scrolls the page natively again
    if (cool) { if (!gliding) cool = false; return; }
    intent(sign);
  }, { passive: false });
  addEventListener('touchstart', e => { ty = e.touches[0].clientY; tUsed = false; touched = true; }, { passive: true });
  addEventListener('touchmove', e => {
    if (!locked) return;
    e.preventDefault();
    if (tUsed || ty === null) return;
    const dy = ty - e.touches[0].clientY;
    if (Math.abs(dy) > 36) { tUsed = true; intent(Math.sign(dy), false); }
  }, { passive: false });
  addEventListener('keydown', e => {
    if (!locked || e.target.closest('input, textarea, select')) return;
    const dir = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (dir) { e.preventDefault(); if (!e.repeat) intent(e.shiftKey && e.key === ' ' ? -1 : dir); }
  });
  if (Math.abs(scrollY - zoneTop()) < 2) lock(0);
  window.UnfoldStage = { get step() { return at; }, get locked() { return locked; }, get busy() { return busy; }, last: LAST, firstScreen: FIRST_GAL };

  /* ---------- section jumps from the nav ----------
     No smooth scrolling: gliding there would scrub every scroll animation on the way, like a fast rewind. Instead the
     nav capsule covers the screen (core.js UnfoldCover), the page jumps underneath, and the capsule shrinks back. */
  const settle = () => {
    // scrubbed timelines ease toward their new position; finish them so the reveal shows the final state
    ScrollTrigger.update();
    ScrollTrigger.getAll().forEach(st => { const tw = st.getTween && st.getTween(); if (tw) tw.progress(1); });
  };
  const jumpTo = sel => {
    gsap.killTweensOf([glide, snap]); gliding = false; settling = false; cool = false; hold = false; freeze(false);
    if (sel === '#features' || sel === '#screens') {
      hold = true; window.scrollTo(0, zoneTop()); hold = false;
      const n = sel === '#screens' ? FIRST_GAL : 0;
      lock(n); setInstant(n); settle();
      return;
    }
    const el = $(sel); if (!el) return;
    let y = el.getBoundingClientRect().top + scrollY;
    if (sel === '#get') y += innerHeight * 1.4;
    locked = false; markNav();
    prevY = y; window.scrollTo(0, y);
    settle();
  };
  window.UnfoldGo = sel => {
    if (PREVIEW || RM || !window.UnfoldCover) return jumpTo(sel);
    window.UnfoldCover(() => jumpTo(sel));
  };
  if (HASH) {
    history.replaceState(null, '', location.pathname + location.search);
    jumpTo(HASH);
  }

  /* ---------- 03b video: plays muted while it's on screen; the button pauses it for good ---------- */
  const vid = $('#vid'), vbtn = $('#vbtn');
  if (vid && vbtn) {
    // the video's length, shown in the corner of the phone frame
    const vdur = $('#vdur');
    const showLength = () => { const d = vid.duration; if (vdur && isFinite(d) && d > 0) vdur.textContent = Math.floor(d / 60) + ':' + String(Math.round(d % 60)).padStart(2, '0'); };
    if (vid.readyState >= 1) showLength(); else vid.addEventListener('loadedmetadata', showLength);
    let wanted = !RM; // reduced motion: the first frame stays until someone presses Play
    const paint = () => {
      const on = !vid.paused;
      // toggleAttribute, not .hidden: the icons are SVG elements, which have no hidden property
      ['.vb-pause', '.ic-pause'].forEach(s => $(s, vbtn).toggleAttribute('hidden', !on));
      ['.vb-play', '.ic-play'].forEach(s => $(s, vbtn).toggleAttribute('hidden', on));
    };
    vid.addEventListener('play', paint); vid.addEventListener('pause', paint); paint();
    vbtn.addEventListener('click', () => { wanted = vid.paused; if (wanted) vid.play().catch(() => {}); else vid.pause(); });
    new IntersectionObserver(([e]) => { if (e.isIntersecting && wanted) vid.play().catch(() => {}); else if (!e.isIntersecting) vid.pause(); }, { threshold: .35 }).observe(vid);
  }
  if (!RM && $('#video')) {
    // the player opens out of a capsule into its frame
    gsap.timeline({ scrollTrigger: { trigger: '#video', start: 'top 70%' } })
      .from('.vid-top > *', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08 }, 0)
      .fromTo('.vframe', { clipPath: 'inset(18% 22% 18% 22% round 999px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.3, ease: 'expo.inOut' }, .1)
      .from('.vframe video', { scale: 1.15, duration: 1.6, ease: 'expo.out' }, .2);
    // each photo capsule unfolds from a narrow slit, one after another
    if ($('#life')) gsap.timeline({ scrollTrigger: { trigger: '#life', start: 'top 70%' } })
      .from('.life-head > *', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08 }, 0)
      .fromTo('.lf-img', { clipPath: 'inset(0% 45% 0% 45% round 999px)' }, { clipPath: 'inset(0% 0% 0% 0% round 999px)', duration: 1.2, ease: 'expo.inOut', stagger: .1 }, .15)
      .from('.lf-img img', { scale: 1.3, duration: 1.6, ease: 'expo.out', stagger: .1 }, .25)
      .from('.lf figcaption', { y: 24, opacity: 0, duration: .9, ease: 'expo.out', stagger: .1 }, .6);
  }

  /* ---------- 04 rating: the score counts up and the stars fill in ---------- */
  if (!RM && scoreEl) {
    const shown = { v: 0 };
    const paint = () => { scoreEl.textContent = shown.v.toFixed(1); $$('.star', mainStars).forEach((s, i) => s.style.setProperty('--fill', clamp(shown.v - i) * 100 + '%')); };
    ScrollTrigger.create({ trigger: '#rating', start: 'top 70%', once: true,
      onEnter: () => gsap.fromTo(shown, { v: 0 }, { v: score, duration: 1.8, ease: 'power3.out', onUpdate: paint }) });
    gsap.from('.rate-t h2, .rate-t a, .rmeta', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '#rating', start: 'top 70%' } });
    gsap.from('.reviews', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.reviews', start: 'top 90%' } });
  }

  /* ---------- 05 zoom through the second letter of the word ---------- */
  const zl = $('#zl');
  if (zw && zl) {
  const origin = () => { const a = zw.getBoundingClientRect(), b = zl.getBoundingClientRect(); return `${b.left - a.left + b.width / 2}px ${b.top - a.top + b.height * .55}px`; };
  // by 60% of the zoom (.45 of a screen of scroll) the letter has filled the screen with bone; the pricing (margin-top
  // -66vh on a 210vh stage, so it enters after .44 of a screen) slides in right then
  gsap.timeline({ scrollTrigger: { trigger: '.w-zoom', start: 'top top', end: () => '+=' + H() * .75, scrub: SCRUB, invalidateOnRefresh: true,
      onRefreshInit: () => gsap.set(zw, { clearProps: 'transform' }) } })
    // scale grows exponentially with scroll (90 ** p), so the camera seems to move at one steady speed instead of
    // creeping and then lurching at the end
    .fromTo(zw, { scale: 1, transformOrigin: () => origin() }, { scale: 90, duration: 1, ease: p => (Math.pow(90, p) - 1) / 89 }, 0)
    .fromTo('#zfill', { opacity: 0 }, { opacity: 1, duration: .1 }, .5);
  gsap.from('.price h2, .sw, .plan', { y: 60, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '#pricing', start: 'top bottom' } });
  }

  /* ---------- 07 ink pills slide in from alternating sides and close into the final screen ---------- */
  // the end stage is transparent and overlaps the pricing by a screen, so the pills close in over the plans
  gsap.timeline({ scrollTrigger: { trigger: '#get', start: 'top top', end: () => '+=' + H() * 1.4, scrub: SCRUB, invalidateOnRefresh: true,
      onUpdate: s => $('#get').classList.toggle('live', s.progress > .6) } })
    .fromTo('#bands i', { xPercent: i => i % 2 ? 104 : -104 }, { xPercent: 0, duration: .62, ease: 'sine.inOut', stagger: .04 }, 0)
    .fromTo('#bands i', { borderRadius: 999 }, { borderRadius: 0, duration: .3, ease: 'sine.inOut', stagger: .04 }, .42)
    .fromTo('#drop .col', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .4, ease: 'sine.out', stagger: .08 }, .66)
    .fromTo('#drop .wm .wm-shape', { yPercent: 80, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, ease: 'sine.out' }, .7);

  /* ---------- nav: pricing link lights up while the plans are on screen ---------- */
  const pl = $('.nav [data-go="#pricing"]');
  if (pl) ScrollTrigger.create({ trigger: '#pricing', start: 'top 50%', end: 'bottom 50%', onToggle: s => pl.classList.toggle('on', s.isActive) });

  if (document.fonts) document.fonts.ready.then(() => { placeK(); ScrollTrigger.refresh(); });
});
