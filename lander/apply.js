/* Unfold content binder.
   Pours window.UNFOLD_SITE into any document. The same function runs in the browser on every page, in the editor's live
   preview, and in the editor's save step, which bakes the result into the HTML files so the texts are there without JS.

   Bindings in the markup:
     data-t="hero.cta"                text content
     data-h="hero.text"               HTML (only for fields that allow <b>)
     data-attr="href:brand.appStoreUrl; aria-label:nav.cta"
     data-list="screens.items"        repeats its <template> once per item; inside it paths start with a dot (".title")
     data-md="legal.privacy.body"     renders a small Markdown subset (## headings, paragraphs, - lists, **bold**, [links](url))
     data-if="rating.badge"            hides the element when the value is empty
   An attribute value may mix text and content with {path} placeholders: data-attr="href:mailto:{brand.email}".
   Special paths: "$n" is the item number as 01, 02 ..., "$i" the number without padding, "$count" the list length. */
(function (root) {
  const FONTS = {
    'Inter': 'Inter:opsz,wght@14..32,100..900',
    'Geist': 'Geist:wght@100..900',
    'Manrope': 'Manrope:wght@200..800',
    'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@200..800',
    'Outfit': 'Outfit:wght@100..900',
    'Urbanist': 'Urbanist:wght@100..900',
    'Sora': 'Sora:wght@100..800'
  };

  const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // no lone word on the last line: in any text of three words or more the last two are joined by a no-break space
  const tie = s => typeof s === 'string' && s.trim().split(/\s+/).length > 2 ? s.replace(/ +(\S+)\s*$/, '\u00A0$1') : s;

  function resolve(path, ctx) {
    if (path === '$n') return String(ctx.index + 1).padStart(2, '0');
    if (path === '$i') return String(ctx.index + 1);
    if (path === '$count') return String(ctx.count).padStart(2, '0');
    if (path.startsWith('.')) return path === '.' ? ctx.item : get(ctx.item, path.slice(1));
    return get(ctx.site, path);
  }

  function markdown(src) {
    const inline = t => esc(t)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[(.+?)\]\(([^)\s]+)\)/g, (m, text, url) => `<a href="${/^(https?:|mailto:|\/|#|[\w-]+\.html)/.test(url) ? url : '#'}">${text}</a>`);
    const out = [];
    let list = null, n = 0;
    const flush = () => { if (list) { out.push('<ul>' + list.join('') + '</ul>'); list = null; } };
    String(src || '').split(/\n{2,}/).forEach(block => {
      const lines = block.split('\n');
      if (lines.every(l => /^\s*[-*] /.test(l))) {
        list = list || [];
        lines.forEach(l => list.push('<li>' + inline(tie(l.replace(/^\s*[-*] /, ''))) + '</li>'));
        return;
      }
      flush();
      const h = block.match(/^(#{2,3}) (.+)$/);
      if (h) {
        const id = 's-' + (++n) + '-' + h[2].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        out.push(`<h${h[1].length} id="${id}">${inline(h[2])}</h${h[1].length}>`);
      } else if (block.trim()) {
        out.push('<p>' + inline(tie(block.trim())).replace(/\n/g, '<br>') + '</p>');
      }
    });
    flush();
    return out.join('\n');
  }

  function bind(scope, ctx) {
    // an element belongs to this level unless it sits inside a nested list, which binds its own items
    const own = el => { const list = el.parentElement && el.parentElement.closest('[data-list]'); return !list || list === scope || !scope.contains(list); };
    scope.querySelectorAll('[data-list]').forEach(box => {
      if (!own(box)) return;
      const tpl = box.querySelector(':scope > template');
      if (!tpl) return;
      const items = resolve(box.dataset.list, ctx) || [];
      // text nodes go too: otherwise every save would leave the old items' whitespace behind and the file would grow
      [...box.childNodes].forEach(ch => { if (ch !== tpl) ch.remove(); });
      items.forEach((item, index) => {
        const holder = (scope.ownerDocument || scope).createElement('div');
        holder.append(tpl.content.cloneNode(true));
        bind(holder, { site: ctx.site, item, index, count: items.length });
        box.append(...holder.childNodes);
      });
    });
    const each = (sel, fn) => scope.querySelectorAll(sel).forEach(el => { if (own(el)) fn(el); });
    each('[data-t]', el => { const v = resolve(el.dataset.t, ctx); if (v !== undefined) el.textContent = el.tagName === 'TITLE' ? v : tie(v); });
    each('[data-h]', el => { const v = resolve(el.dataset.h, ctx); if (v !== undefined) el.innerHTML = v; });
    each('[data-md]', el => { el.innerHTML = markdown(resolve(el.dataset.md, ctx)); });
    each('[data-attr]', el => el.dataset.attr.split(';').forEach(pair => {
      const i = pair.indexOf(':');
      if (i < 0) return;
      const name = pair.slice(0, i).trim(), expr = pair.slice(i + 1).trim();
      // "{path}" placeholders mix fixed text with content, as in "mailto:{brand.email}"
      const v = expr.includes('{') ? expr.replace(/\{([^}]+)\}/g, (m, p) => { const r = resolve(p, ctx); return r == null ? '' : r; }) : resolve(expr, ctx);
      if (v === undefined || v === null || v === '') el.removeAttribute(name); else el.setAttribute(name, v);
    }));
    each('[data-if]', el => { el.hidden = !resolve(el.dataset.if, ctx); });
  }

  function theme(doc, site) {
    const t = site.theme || {};
    let style = doc.getElementById('unfold-theme');
    if (!style) { style = doc.createElement('style'); style.id = 'unfold-theme'; doc.head.append(style); }
    const font = FONTS[t.font] ? t.font : 'Inter';
    style.textContent = `:root{--ink:${t.ink || '#0C0C0D'};--bone:${t.bone || '#E7E7E2'};--accent:${t.accent || '#0A84FF'};--tint:${t.tint || '#C9A27E'};--f:"${font}","Helvetica Neue",Arial,sans-serif}`;
    const link = doc.getElementById('unfold-font');
    if (link) link.setAttribute('href', `https://fonts.googleapis.com/css2?family=${FONTS[font]}&display=swap`);
  }

  function apply(doc, site) {
    theme(doc, site);
    bind(doc, { site, item: null, index: 0, count: 0 });
    doc.documentElement.setAttribute('lang', site.lang || 'en');
  }

  const api = { apply, theme, markdown, get, tie, FONTS };
  root.UnfoldApply = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
