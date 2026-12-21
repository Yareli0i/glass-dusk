/* ╔══════════════════════════════════════════════════════════════════════════╗
   ║  Glass Dusk — runtime                                                    ║
   ║                                                                          ║
   ║  The open game's art is the client's background and the source of its     ║
   ║  accent; on the library home that is the game you played last. The main   ║
   ║  window publishes both to localStorage, so every other window Steam opens ║
   ║  (menus, notifications, friends, settings) wears the same colour.         ║
   ║                                                                          ║
   ║  Library data comes from the client's own store (window.opener.appStore). ║
   ╚══════════════════════════════════════════════════════════════════════════╝ */
(() => {
  if (window.__glassDusk) return;
  const HOUSE = '#5e90e4';
  const root = document.documentElement;
  // On Linux Steam's popup windows (menus) are opaque: what the theme leaves transparent in them
  // shows black. css/shared.css fills them there (#42).
  if (/\bLinux\b/.test(navigator.userAgent)) root.classList.add('gd-linux');
  // The in-game overlay's desktop window is titled "SP Overlay: <pid>/…" and carries the
  // same body class as the main window, so it has to be told apart by title.
  const isOverlay = /^(SP|Steam) Overlay/i.test(document.title || '');
  // Big Picture (and the other gamepad windows — on-screen keyboard, controller layout)
  // carry SteamUIPopupWindowBody as well. Taken for the main window, they cleared the
  // accent every other window follows, so they get their own branch.
  const bodyClass = document.body ? document.body.className : '';
  // Since Steam's client of 16 December 2026 its classes are hashes, and Millennium's class remapper
  // gives the theme's names their new classes in selectors only: a name tested in the class
  // string itself is never found there. Asked as a selector, it is.
  const bodyIs = sel => { try { return !!document.body && document.body.matches(sel); } catch (e) { return false; } };
  const isGamepad = !isOverlay && (/GamepadUIPopupWindowBody/.test(bodyClass) || bodyIs('.GamepadUIPopupWindowBody') || /Big Picture/.test(document.title || ''));
  const isMain = !isOverlay && !isGamepad && (/SteamUIPopupWindowBody/.test(bodyClass) || bodyIs('.SteamUIPopupWindowBody') ||
    /^Steam$/.test(document.title));
  const state = window.__glassDusk = { art: null, accent: HOUSE, home: 0, main: isMain };

  const shared = () => {
    try { return window.opener && window.opener.appStore ? window.opener : null; } catch (e) { return null; }
  };

  /* ═════════════ picking a colour out of the art ═════════════ */

  const rgb2hsv = (r, g, b) => {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h / 6, mx ? d / mx : 0, mx];
  };
  const hsl2rgb = (h, s, l) => {
    const k = n => (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  };
  const hex = v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');

  const accentFrom = img => {
    const c = document.createElement('canvas');
    c.width = 96; c.height = 31;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, c.width, c.height);
    let data;
    try { data = ctx.getImageData(0, 0, c.width, c.height).data; } catch (e) { return null; }

    const buckets = {};
    for (let i = 0; i < data.length; i += 4) {
      const [h, s, v] = rgb2hsv(data[i], data[i + 1], data[i + 2]);
      if (s < 0.28 || v < 0.28) continue;
      const w = s * s * v, k = Math.floor(h * 18) % 18;
      const acc = buckets[k] || (buckets[k] = [0, 0, 0, 0]);
      acc[0] += data[i] * w; acc[1] += data[i + 1] * w; acc[2] += data[i + 2] * w; acc[3] += w;
    }
    const ranked = Object.values(buckets).sort((a, b) => b[3] - a[3]);
    const best = ranked[0];
    if (!best) return null;

    // keep the art's hue, hold saturation and lightness in a band that reads on dark glass
    const hsvOf = b => rgb2hsv(b[0] / b[3], b[1] / b[3], b[2] / b[3]);
    const [h, s] = hsvOf(best);
    const sat = Math.min(Math.max(s, 0.42), 0.68);
    const rgb = hsl2rgb(h, sat, 0.56);
    const lumOf = c => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
    const lum = lumOf(rgb);

    // The second colour of the two-tone accent (switch «Accent style»). The art's next hue of any
    // weight says which way round the wheel to go; how far is held between 26° and 50°, so the
    // two always sit side by side, and a picture of one colour gets a neighbour 30° on. Its
    // lightness is then set so that it is as bright as the first: the same ink reads on both
    // ends, and the surface changes in hue alone.
    const turn = hue => ((hue - h + 1.5) % 1) - 0.5;   // from the first hue, −½…½ of the wheel
    const other = ranked.slice(1).find(b => b[3] > best[3] * 0.12 && Math.abs(turn(hsvOf(b)[0])) > 0.06);
    const way = other ? turn(hsvOf(other)[0]) : 1 / 12;
    const h2 = (h + Math.sign(way) * Math.min(Math.max(Math.abs(way), 0.072), 0.139) + 1) % 1;
    let lo = 0.3, hi = 0.76, rgb2 = rgb;
    for (let i = 0; i < 8; i++) {
      const mid = (lo + hi) / 2;
      rgb2 = hsl2rgb(h2, sat, mid);
      if (lumOf(rgb2) > lum) hi = mid; else lo = mid;
    }
    return { accent: '#' + rgb.map(hex).join(''), second: '#' + rgb2.map(hex).join(''), ink: lum > 0.62 ? '#10131a' : '#ffffff' };
  };

  /* ═════════════ the art layer, in every window ═════════════ */

  const layer = document.createElement('div');
  layer.id = 'gd-art';
  const mountLayer = () => {
    if (document.body && !layer.isConnected) document.body.insertBefore(layer, document.body.firstChild);
  };

  // switch «Accent colour → Fixed» (css/options/accent-fixed.css): the art stops
  // recolouring anything and --gd-accent stays whatever the Colors tab says
  const accentLocked = () => getComputedStyle(root).getPropertyValue('--gd-accent-lock').trim() === '1';

  // «Accent style → Solid» (css/options/accent-solid.css): the art gives one colour, as it did
  // before the two-tone accent
  const twoTone = () => getComputedStyle(root).getPropertyValue('--gd-accent-style').trim() !== 'solid';
  // «Transitions → Instant» (css/options/motion-off.css), or the system asked to reduce motion:
  // the colour and the picture change at once
  const calm = () => getComputedStyle(root).getPropertyValue('--gd-motion').trim() === 'off' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  const toRgb = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : null);
  const setAccent = (first, second, ink) => {
    root.style.setProperty('--gd-accent', first);
    root.style.setProperty('--gd-accent-ink', ink || '#fff');
    if (second) root.style.setProperty('--gd-accent-2', second); else root.style.removeProperty('--gd-accent-2');
  };
  // The accent flows from one game's colour to the next instead of jumping: five steps in a fifth
  // of a second. Steps, and not a transition on a registered property: every change of the accent
  // restyles the whole window, and a transition would do that on each frame.
  const FLOW_STEPS = 5, FLOW_EVERY = 40;
  // the timer, where it is heading (null: cleared), whether it is there, the pair on screen as [r, g, b]s
  let flow = 0, flowTo = '', landed = false, shown = null;
  const tint = (accent, ink, second) => {
    if (!accent || accentLocked()) {
      if (flowTo === null) return;   // cleared already
      clearInterval(flow); flow = 0; flowTo = null; landed = false; shown = null;
      root.style.removeProperty('--gd-accent');
      root.style.removeProperty('--gd-accent-ink');
      root.style.removeProperty('--gd-accent-2');
      return;
    }
    const two = twoTone() && second ? second : '';
    const key = accent + '|' + two + '|' + (ink || '');
    // Already on its way there, or already there. The windows that follow the main one ask every
    // second and a half, and an answer that has not changed writes nothing to the page.
    if (key === flowTo && (flow || landed)) return;
    clearInterval(flow); flow = 0; flowTo = key; landed = false;
    const to = [toRgb(accent), toRgb(two || accent)];
    const from = shown;
    const land = () => { setAccent(accent, two, ink); shown = to[0] && to[1] ? to : null; landed = true; };
    if (!from || !to[0] || !to[1] || String(from) === String(to) || calm() || document.hidden) { land(); return; }
    const at = t => from.map((c, k) => c.map((v, i) => v + (to[k][i] - v) * t));
    let step = 0;
    flow = setInterval(() => {
      if (++step >= FLOW_STEPS) { clearInterval(flow); flow = 0; land(); return; }
      shown = at(step / FLOW_STEPS);
      setAccent(...shown.map(c => '#' + c.map(hex).join('')), ink);
    }, FLOW_EVERY);
  };
  let artShown = '';   // the picture on the layer
  const paint = (src, accent, ink, second) => {
    if (src) {
      // The picture before this one stays over it and fades out (css/shared.css, #gd-art::after).
      // The two class names take turns, which starts the fade again without a forced layout.
      if (artShown && artShown !== src && layer.classList.contains('on') && !calm() && !document.hidden) {
        layer.style.setProperty('--gd-art-was', `url("${artShown}")`);
        const a = layer.classList.contains('gd-turn-a');
        layer.classList.toggle('gd-turn-a', !a);
        layer.classList.toggle('gd-turn-b', a);
      }
      if (artShown !== src) layer.style.backgroundImage = `url("${src}")`;
      layer.classList.add('on');
      artShown = src;
    } else {
      layer.classList.remove('on');
      artShown = '';
    }
    tint(accent, ink, second);
  };

  /* ── web pages: the store gets its app's art; community and profiles are left alone ── */

  // css/shared.css and css/plugins.css reach web pages too (shared.css by its patch for every
  // window, plugins.css by its switch), and there, by design, none of their rules apply. They
  // still cost: while a store page scrolls Steam rewrites two custom properties on the block
  // around the whole page every frame, the browser matches every rule loaded against every
  // element under it again, and a game page dropped from about 100 frames a second to 70-85
  // with long frames all the way. So on web pages the two sheets are switched off.
  if (/^https?:$/.test(location.protocol) && !/steamloopback/.test(location.host)) {
    // css/webkit.css stands in for this script until it has run (#36); from here on, the store's
    // look is decided below, in the same go, so no frame falls between.
    root.classList.add('gd-seen');
    const CLIENT_ONLY = /\/css\/(shared|plugins)\.css(\?|$)/;
    const dropClientSheets = () => {
      for (const s of document.styleSheets) if (!s.disabled && CLIENT_ONLY.test(s.href || '')) s.disabled = true;
    };
    dropClientSheets();
    document.addEventListener('DOMContentLoaded', dropClientSheets);
    addEventListener('load', dropClientSheets);
    new MutationObserver(list => {
      dropClientSheets();
      // a <link> joins document.styleSheets only once it has loaded
      for (const m of list) for (const n of m.addedNodes) if (n.tagName === 'LINK') n.addEventListener('load', dropClientSheets, { once: true });
    }).observe(document.head || root, { childList: true });
  }

  // Profiles carry their owners' own backgrounds and themes, and the community's old
  // markup read worse half-restyled than untouched — so nothing here runs on them.
  if (/(^|\.)steamcommunity\.com$/.test(location.hostname)) return;
  const webHost = /(^|\.)steampowered\.com$/.test(location.hostname);
  if (webHost) {
    // css/webkit.css reaches every web page (Steam-WebKit); its rules wait for this class.
    // A URL patch was tried and missed pages that redirect (/wishlist/ → /wishlist/id/…,
    // /replay/ → /replay/<id>/…). Checkout, help and login pages stay Steam's own.
    // The landing pages (Steam Deck, the hardware ones, About Steam) stay as Steam draws them:
    // the hardware pages are light, with black text, and on the theme's dark ground it could not
    // be read (#33).
    const LANDING = /^\/(hardware|steamdeck\w*|about)(\/|$)/i;
    if (location.hostname === 'store.steampowered.com' && !LANDING.test(location.pathname)) {
      root.classList.add('gd-store');
      // Marks for css/webkit.css, so its rules need no `:has()` to find their place. The long
      // wishlist adds rows and moves them as it scrolls, and every rule loaded in a page costs on
      // each of those changes whether it matches or not: `:has()` with plain tags inside, `div +
      // div`, `[style]` over the element styled. Scrolling went from 24 frames a second to 10.
      // So the store's rules keep to marks like these, and what one kind of page needs is loaded
      // on that page alone.
      //   html.gd-p-<page>        the kind of page (the store changes pages without a reload)
      //   [data-gd-strip]         the store's menu strip, and inside its menus [data-gd-imgtile]
      //                           (a link with a picture), [data-gd-oc] / [data-gd-oc-link] (a link
      //                           whose last block holds one thing), [data-gd-calbtn] (the calendar's
      //                           button). The strip is watched on its own and marked before it paints.
      //   [data-gd-<mount>]       where Steam puts a part of the page ([data-featuretarget=<mount>])
      //   [data-gd-evtype]        the kind of news on an event card ("Major Update", "Game Discount")
      // What only one kind of page needs is in css/store/<part>.css, loaded on that page alone.
      const PAGES = [['wishlist', /^\/wishlist/], ['calendar', /^\/personalcalendar/], ['recommender', /^\/recommender/],
        ['charts', /^\/charts/], ['account', /^\/account/], ['points', /^\/points/], ['cart', /^\/cart/]];
      const PARTS = [
        ['calendar', () => page === 'calendar'],
        ['charts', () => page === 'charts'],
        ['recommender', () => page === 'recommender'],
        ['account', () => page === 'account'],
        ['points', () => page === 'points'],
        ['cart', () => page === 'cart'],
        ['home', () => !!document.querySelector('[data-featuretarget=discounts-and-events], [data-featuretarget=personal-calendar-home], [data-featuretarget=discovery-queue-home], .hero_capsule, .home_seasonal_banner')],
        ['reviews', () => !!document.querySelector('[data-featuretarget=appreviews]')],
        ['hubs', () => !!document.querySelector('[data-featuretarget=sale-display]')],
        ['newshub', () => !!document.querySelector('[data-featuretarget=event-calendar]')],
      ];
      const STRIP_MARKS = [
        ['a.Focusable:has(> div img)', 'data-gd-imgtile'],
        ['a > div:last-child:has(> div:only-child)', 'data-gd-oc'],
        ['a[href*="/personalcalendar"] div:has(> span + svg)', 'data-gd-calbtn'],
      ];
      const markStrip = strip => {
        for (const [sel, attr] of STRIP_MARKS) {
          for (const e of strip.querySelectorAll(sel + ':not([' + attr + '])')) {
            e.setAttribute(attr, '');
            if (attr === 'data-gd-oc') e.parentElement.setAttribute('data-gd-oc-link', '');
          }
        }
      };
      // Marks for css/store/reviews.css: a game's customer reviews, Steam's React block with
      // hashed classes. Its pieces are picked out by their shape, as the rules did before; the
      // rules now end in these names instead. While a store page scrolls Steam has it restyled
      // whole now and then, and a rule that ends in .Panel, .Focusable, a bare div or [role]
      // is then tried on nearly every element: the reviews alone made that a fifth slower.
      // [where, shape, mark]: 'ctn' is .review_ctn, 'rv' the appreviews block inside it.
      const RV_MARKS = [
        ['rv', '[role=listitem]', 'data-gd-rv-filter'],                       // a filter (Review Type, Language…)
        ['rv', '[role=listitem] > button + .Panel', 'data-gd-rv-pop'],        // its open panel
        ['ctn', 'div:not(.Panel) > .Panel.Focusable', 'data-gd-rv-card'],     // a review
        ['ctn', '.Panel.Focusable > div > div:empty:last-child:not(:only-child)', 'data-gd-rv-fade'],   // the fade over a long one
        ['ctn', 'button.Focusable:not(.DialogButton)', 'data-gd-rv-chip'],    // the active-filter chip
        ['rv', 'div:has(> div > [role=img])', 'data-gd-rv-graph'],            // the graph
        ['rv', '[data-gd-rv-graph] > div + div', 'data-gd-rv-recent'],        // its recent months
        ['rv', '[data-gd-rv-graph] > svg', 'data-gd-rv-wedge'],               // the wedge between the two
        ['rv', 'div:has(> div:only-child > div + div.Focusable + span)', 'data-gd-rv-score'],   // the score boxes
        ['rv', 'div:has(> span + div.Focusable > span)', 'data-gd-rv-score'],
        ['rv', '[role=list] [role=button] > .Panel > div > .Panel', 'data-gd-rv-inner'],         // a card's inside
        ['rv', '[data-gd-rv-inner] a > .Focusable', 'data-gd-rv-thumbwrap'],  // its head: thumb and verdict
        // the thumb, known by the svg in it: while the head is hovered Steam slips a screen-wide
        // tooltip layer, a plain div as well, in front of it, and that one stays unpainted (#23)
        ['rv', '[data-gd-rv-thumbwrap] > div:not([class*=" "]):has(> svg)', 'data-gd-rv-thumb'],
        // the reviewer's PC. First children are skipped: the date row, a long review's text and the
        // "found this helpful" lines have the same shape and come first in their parent; the specs do not (#33)
        ['rv', '[data-gd-rv-inner] .Panel.Focusable > div:not(.Panel):not(.Focusable):not(:first-child):has(> div + div)', 'data-gd-rv-specs'],
      ];
      const markReviews = ctn => {
        const rv = ctn.querySelector('[data-featuretarget=appreviews]');
        for (const [where, shape, attr] of RV_MARKS) {
          const from = where === 'ctn' ? ctn : rv;
          if (from) for (const e of from.querySelectorAll(shape + ':not([' + attr + '])')) e.setAttribute(attr, '');
        }
      };
      // the folder webkit.css came from (its name follows the install: GlassDusk, glass-dusk…)
      let base = '';
      const findBase = () => {
        for (const sheet of document.styleSheets) {
          const m = /^(.*\/)webkit\.css(\?.*)?$/.exec(sheet.href || '');
          if (m) return m[1];
        }
        return '';
      };
      const parts = {};
      let page = '', last = 0, queued = 0;
      // The wishlist is a virtual list: its height is worked out from a fixed row height. An
      // extension that adds to a row (Allkeyshop's prices) makes the rows taller than that, they
      // run past the end of the list, and the footer, which follows the list, lies over the last
      // games. It only matters with the footer on screen, so only then is it measured.
      const fitFooter = () => {
        const foot = document.getElementById('footer');
        if (!foot) return;
        if (page !== 'wishlist') { if (foot.style.marginTop) foot.style.marginTop = ''; return; }
        const set = parseFloat(foot.style.marginTop) || 0;
        const top = foot.getBoundingClientRect().top - set;
        if (top > innerHeight) return;
        const rows = document.querySelectorAll('[data-rfd-draggable-id^="WishlistItem-"]');
        if (!rows.length) return;
        const over = rows[rows.length - 1].getBoundingClientRect().bottom - top;
        const want = over > 1 ? Math.ceil(over) : 0;
        if (want !== set) foot.style.marginTop = want ? want + 'px' : '';
      };
      const mark = () => {
        queued = 0; last = performance.now();
        const kind = (PAGES.find(([, re]) => re.test(location.pathname)) || [''])[0];
        if (kind !== page) {
          if (page) root.classList.remove('gd-p-' + page);
          if (kind) root.classList.add('gd-p-' + kind);
          page = kind;
        }
        for (const m of document.querySelectorAll('[data-featuretarget]:not([data-gd-mount])')) {
          const name = m.getAttribute('data-featuretarget');
          m.setAttribute('data-gd-mount', name);
          if (/^[a-z][a-z0-9-]*$/.test(name)) m.setAttribute('data-gd-' + name, '');
        }
        // Discounts & Events on the front page: a deal (the link holding a picture and a price) is
        // [data-gd-dae-cap]; a column of two small ones, which sits straight in the slide's grid,
        // is [data-gd-dae-pair]. Steam has changed the nesting there before, so css/store/home.css
        // counts no levels.
        const dae = document.querySelector('[data-gd-discounts-and-events]');
        if (dae) {
          for (const a of dae.querySelectorAll('.carousel__inner-slide a:not([data-gd-dae-cap])')) {
            if (a.querySelector(':scope > div:first-child img')) a.setAttribute('data-gd-dae-cap', '');
          }
          for (const a of dae.querySelectorAll('[data-gd-dae-cap]:not([data-gd-dae-col])')) {
            a.setAttribute('data-gd-dae-col', '');
            let col = a.parentElement;
            while (col && col.parentElement && !col.classList.contains('carousel__inner-slide') &&
              getComputedStyle(col.parentElement).display !== 'grid') col = col.parentElement;
            if (col && col.parentElement && getComputedStyle(col.parentElement).display === 'grid' &&
              col.querySelectorAll('[data-gd-dae-cap]').length > 1) col.setAttribute('data-gd-dae-pair', '');
          }
        }
        for (const strip of document.querySelectorAll('.Panel:has(> [role=navigation] form[role=search]):not([data-gd-strip])')) {
          strip.setAttribute('data-gd-strip', '');
          markStrip(strip);
          new MutationObserver(() => markStrip(strip)).observe(strip, { childList: true, subtree: true });
        }
        // the reviews, watched on their own like the strip: what loads in (more reviews, an open
        // filter) is marked before it is painted
        for (const ctn of document.querySelectorAll('.review_ctn:not([data-gd-rv-watched])')) {
          ctn.setAttribute('data-gd-rv-watched', '');
          markReviews(ctn);
          new MutationObserver(() => markReviews(ctn)).observe(ctn, { childList: true, subtree: true });
        }
        // the kind of news on an event card ("Small Update / Patch Notes", "Game Discount"), on a
        // game's page and the sale pages: Steam's blue, spelled out under a hashed class
        for (const e of document.querySelectorAll('.OtherEvents_EventCtn > div:first-child > div:first-child:not([data-gd-evtype]), .OtherEvents_EventCtn > div:last-child > div:last-child > div > div:first-child:not([data-gd-evtype])')) {
          e.setAttribute('data-gd-evtype', '');
        }
        if (!base) base = findBase();
        if (base) {
          for (const [name, wanted] of PARTS) {
            const want = wanted();
            if (want && !parts[name]) {
              const link = document.createElement('link');
              link.rel = 'stylesheet';
              link.href = base + 'store/' + name + '.css';
              link.setAttribute('data-gd-part', name);
              (document.head || root).appendChild(link);
              parts[name] = link;
            } else if (!want && parts[name]) {
              parts[name].remove();
              delete parts[name];
            }
          }
        }
        fitFooter();
      };
      // at most four times a second while the page keeps changing, and once more after it settles
      const soon = () => {
        if (queued) return;
        queued = setTimeout(mark, Math.max(0, 250 - (performance.now() - last)));
      };
      mark();
      new MutationObserver(soon).observe(root, { childList: true, subtree: true });
      addEventListener('popstate', soon);
      addEventListener('load', soon);   // webkit.css may be listed only now, and with it the folder
    }
    // The account pages rebuilt in the newer store (notification settings, playtests) mark
    // the section you are on with a hashed class only; css/webkit.css needs a name for it.
    // The list is redrawn when the page changes inside the application, hence the timer.
    if (location.hostname === 'store.steampowered.com' && location.pathname.startsWith('/account')) {
      const bare = p => p.replace(/\/+$/, '');
      setInterval(() => {
        for (const a of document.querySelectorAll('#StoreTemplate .Panel > a.Focusable[href*="/account"]')) {
          a.toggleAttribute('data-gd-here', bare(a.pathname) === bare(location.pathname));
        }
      }, 800);
    }
    // The page's accent. A game's page takes it from that game's art; every other page of the
    // store keeps the Colors tab's Accent.
    // A page is not told the colour of the window around it, though Steam has a way: a window can
    // post a message to the web view it shows, and the page can listen for it through
    // SteamClient.BrowserView.RegisterForMessageFromParent. But a view holds one such listener,
    // the last to register (measured: a second takes the first one's place, and taking the second
    // off does not bring the first back; a frame of the page's shares the same seat). The store's
    // own code sits there: controller input, PayPal's answer at checkout and the overlay's pinned
    // view all reach the page that way. So the theme does not listen.
    const appOfPage = () => (location.pathname.match(/\/app\/(\d+)/) || [])[1] || '';
    const appid = appOfPage();
    if (appid) {
      const url = `https://shared.steamstatic.com/store_item_assets/steam/apps/${appid}/library_hero.jpg`;
      root.style.setProperty('--gd-art', `url("${url}")`);
      const flag = () => document.body && document.body.classList.add('gd-art');
      if (document.body) flag(); else addEventListener('DOMContentLoaded', flag);
      // the colour of a game's art holds only while the address is still that game's, should the
      // store ever move on from the page without loading anew
      let own = null;
      const wear = () => {
        if (own && !accentLocked() && appOfPage() === appid) {
          root.style.setProperty('--gd-accent', own[0]);
          root.style.setProperty('--gd-accent-ink', own[1]);
        } else {
          root.style.removeProperty('--gd-accent');
          root.style.removeProperty('--gd-accent-ink');
        }
      };
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const picked = accentFrom(img);
        if (picked) { own = [picked.accent, picked.ink]; wear(); }
      };
      img.src = url;
      addEventListener('popstate', wear);
      try { window.navigation.addEventListener('navigatesuccess', wear); } catch (e) { /* popstate alone */ }
    }
    return;
  }

  /* ── where a game's art lives ── */

  // Newer games keep their library files in hashed folders — /assets/<id>/<hash>/library_hero.jpg —
  // and have nothing at the plain address, neither in Steam's cache nor on the CDN. The
  // hash is in the app's details, and with those loaded Steam can list the candidates itself.
  const steamArt = (o, fn, key, app) => {
    try {
      const list = o.appDetailsStore[fn](app)[key];
      return Array.isArray(list) ? list.filter(Boolean) : [];
    } catch (e) { return []; }
  };
  const CDN = id => `https://shared.steamstatic.com/store_item_assets/steam/apps/${id}`;
  // The hero has an address of its own since Steam's client of 16 December 2026: GetHeroImages
  // is gone, and the details carry one URL, in the client's own server —
  // /clientassets/libraryhero/<id>/<hash>/library_hero.jpg. The plain addresses the theme was
  // left with hold whatever picture the game had before it moved to hashed folders, out of date
  // for some, or nothing (#46). The same path under the store's CDN is the second candidate.
  const heroArt = (o, app) => {
    const list = steamArt(o, 'GetHeroImages', 'rgHeroImages', app);
    if (list.length) return list;
    let url = '';
    try { url = o.appDetailsStore.GetAppDetails(app.appid).libraryAssets.strHeroURL || ''; } catch (e) { /* no details, no address */ }
    const m = /\/libraryhero\/(\d+)\/([^?]+)/.exec(url);
    return [url, m && `${CDN(m[1])}/${m[2]}`].filter(Boolean);
  };

  // Steam loads the details on demand, so a picture that depends on them waits for the
  // answer: asked once per game, and 1.5 s without one means the plain addresses are tried.
  const detailsAsked = new Map();
  const detailsReady = (o, app) => {
    let entry = detailsAsked.get(app.appid);
    if (!entry) {
      let ask = null;
      try { if (!o.appDetailsStore.GetAppDetails(app.appid)) ask = o.appDetailsStore.RequestAppDetails(app.appid); }
      catch (e) { /* no such store in this client: the plain addresses are all there is */ }
      entry = { done: !ask };
      entry.promise = !ask ? Promise.resolve()
        : Promise.race([ask, new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => { entry.done = true; });
      detailsAsked.set(app.appid, entry);
    }
    return entry;
  };

  /* ── the game being played: its colour for the overlay and its panels ── */

  // In the overlay the accent should belong to the game on screen, not to whatever page
  // the client window showed last. Its hero (custom art first) goes through accentFrom
  // once per game; `done` gets the pick, later calls get it from the cache.
  const runningAccent = done => {
    let o = null;
    try { o = window.opener; } catch (e) { return; }
    const id = o && o.SteamUIStore && o.SteamUIStore.MainRunningAppID;
    if (!id) return;
    if (runningAccent.id === id) { if (runningAccent.picked) done(runningAccent.picked); return; }
    runningAccent.id = id;
    runningAccent.picked = null;
    let urls = [`/assets/${id}/library_hero.jpg`];
    let app = null;
    try { app = o.appStore.GetAppOverviewByAppID(id); } catch (e) { /* the cached hero will do */ }
    const gather = () => {
      try {
        if (app) urls = [...heroArt(o, app), ...urls];
        if (app && app.rt_custom_image_mtime) {
          const custom = o.appStore.GetCustomHeroImageURLs(app);
          urls = [...new Set([...(Array.isArray(custom) ? custom : [custom]).filter(Boolean), ...urls])];
        }
      } catch (e) { /* no custom art, the cached hero will do */ }
    };
    const attempt = i => {
      if (i >= urls.length) return;
      const img = new Image();
      img.onload = () => {
        const picked = accentFrom(img);
        if (!picked) { attempt(i + 1); return; }
        runningAccent.picked = picked;
        done(picked);
      };
      img.onerror = () => attempt(i + 1);
      img.src = new URL(urls[i], location.href).href;
    };
    // the hero's address is in the game's details, which are not loaded for a game started from
    // the tray or a desktop shortcut
    (app ? detailsReady(o, app).promise : Promise.resolve()).then(() => { if (runningAccent.id === id) { gather(); attempt(0); } });
  };
  const storedAccent = () => {
    try { return [localStorage.getItem('gd-accent'), localStorage.getItem('gd-accent-ink'), localStorage.getItem('gd-accent-2')]; }
    catch (e) { return [null, null, null]; }
  };

  /* ── in-game overlay: the game has to show through ── */

  // The art layer would lie between the game and the overlay as a grey sheet, on top of
  // Steam's own backdrop (black 67→93 % plus a 300 px inset shadow). So the overlay gets
  // no art layer, and css/overlay.css thins the backdrop. That file names the backdrop by
  // its current hash; after a client update the lookup below finds the new one in the
  // overlay's own CSS module.
  if (isOverlay) {
    root.classList.add('gd-overlay');
    const mapBackdrop = () => {
      if (document.getElementById('gd-overlay-map')) return true;
      if (!document.head) return false;
      let mod = null;
      for (const host of [window, window.opener]) {
        try {
          const api = host && host.MILLENNIUM_API;
          mod = api && api.findModule && api.findModule(m => m && m.Wrapper && m.PreviewPinnedView && m.ToolbarContainer);
        } catch (e) { /* no access from this window */ }
        if (mod) break;
      }
      // Without Millennium's helper, the same module straight out of Steam's bundle, known by the
      // names it exports. Every module's text is looked through, so this is tried on three of
      // the thirty passes only.
      if (!mod && (tries === 2 || tries === 10 || tries === 25)) {
        try {
          const W = window.opener && window.opener.webpackChunksteamui ? window.opener : window;
          let req = null;
          W.webpackChunksteamui.push([[Symbol('gd-overlay')], {}, r => { req = r; }]);
          const id = req && req.m && Object.keys(req.m).find(k => {
            const text = String(req.m[k]);
            return text.includes('PreviewPinnedView') && text.includes('ToolbarContainer') && text.includes('Wrapper:');
          });
          if (id) mod = req(id);
        } catch (e) { /* no bundle to look in: the hash in css/overlay.css is all there is */ }
      }
      if (!mod) return false;
      // Millennium's reclass turns an entry into "hash Readable": two names, and written out as one
      // selector that read as "a <Readable> element inside .hash", which matches nothing. The hash
      // alone is what the element is sure to carry.
      const name = String(mod.Wrapper || '').split(/\s+/).filter(Boolean)[0];
      if (!name) return false;
      const style = document.createElement('style');
      style.id = 'gd-overlay-map';
      style.textContent = `.${CSS.escape(name)}{background:var(--gd-overlay-backdrop)!important;box-shadow:var(--gd-overlay-shadow)!important}`;
      document.head.appendChild(style);
      return true;
    };
    const follow = () => {
      layer.remove();
      const picked = runningAccent.picked;
      const [accent, ink, second] = picked ? [picked.accent, picked.ink, picked.second] : storedAccent();
      paint(null, accent, ink, second);
    };
    let tries = 0;
    const timer = setInterval(() => { if (mapBackdrop() || ++tries > 30) clearInterval(timer); }, 1000);
    addEventListener('storage', follow);
    if (document.body) follow(); else addEventListener('DOMContentLoaded', follow);
    mapBackdrop();
    // the client store can still be filling in when the overlay starts, so ask again a few times
    let asks = 0;
    const ask = setInterval(() => { runningAccent(follow); if (runningAccent.picked || ++asks > 20) clearInterval(ask); }, 3000);
    runningAccent(follow);
    return;
  }

  /* ── when Steam's readable class names are not there ── */

  // The theme is written against the readable names Millennium gives Steam's classes: Steam
  // ships hashes only, and Millennium's web helper hook adds the names to Steam's own scripts
  // as the client loads them. Where that did not happen, the store, a web page with class names
  // of its own, looks right and the library is stock Steam, with nothing to say why (#24, #28).
  // Nothing in a theme can repair that; but the window can say what it is.
  // Told by Steam's own code: of the first CSS-module maps found in it, not one has a readable
  // name beside its hash. With the hook loaded every one has (24 of 24 when this was written);
  // Steam's files on disk, never rewritten, have none in 508.
  // This piece takes nothing else of the theme for granted, since what it reports is the rest
  // not working: it knows the main window by its title at the moment it looks (the body class
  // the script goes by is itself one of those names), looks on a timer of its own, and carries
  // its words and its look in itself (css/steam.css is the sheet with no effect there).
  const namesMissing = req => {
    let maps = 0, named = 0;
    for (const k of Object.keys(req.m)) {
      const src = String(req.m[k]);
      const at = src.indexOf('.exports={');
      if (at < 0) continue;
      const m = /^\.exports=\{"?[A-Za-z_][\w-]*"?:"([\w-]{18,30})( [\w -]+)?"/.exec(src.slice(at, at + 200));
      if (!m || !/\d|[A-Z]{2}/.test(m[1])) continue;   // not a map of class hashes
      maps++;
      if (m[2]) named++;
      if (maps >= 24) break;
    }
    return maps >= 8 && named === 0;
  };
  const NAMES_HELP = 'https://github.com/Yareli0i/glass-dusk#the-store-is-themed-the-library-is-not';
  const NAMES_WORDS = {
    en: ['Glass Dusk cannot reach this window.', 'Steam\'s readable class names did not load. That part is Millennium\'s: exit Steam fully and start it again.',
      'What else to try', 'Dismiss'],
    uk: ['Glass Dusk не дістає до цього вікна.', 'Не завантажилися читабельні назви класів Steam. Це частина Millennium: повністю вийдіть зі Steam і запустіть його знову.',
      'Що ще спробувати', 'Закрити'],
    fr: ['Glass Dusk n’atteint pas cette fenêtre.', 'Les noms de classes lisibles de Steam ne se sont pas chargés. C’est le rôle de Millennium : quittez Steam complètement, puis relancez-le.',
      'Que tenter d’autre', 'Fermer'],
    es: ['Glass Dusk no puede acceder a esta ventana.', 'Los nombres de clase legibles de Steam no se cargaron. Esa parte depende de Millennium: cierra Steam por completo y vuelve a iniciarlo.',
      'Qué más probar', 'Descartar'],
    it: ['Glass Dusk non può accedere a questa finestra.', 'I nomi di classe leggibili di Steam non si sono caricati. Questo dipende da Millennium: chiudi Steam completamente e riavvialo.',
      'Che altro provare', 'Annulla'],
  };
  const namesNote = () => {
    if (!document.body || document.getElementById('gd-names-note')) return;
    // said once a fortnight at most: someone who cannot fix it today should not be told every day
    try { if (Date.now() - Number(localStorage.getItem('gd-names-note') || 0) < 14 * 864e5) return; } catch (e) { /* said */ }
    const [title, text, howText, shutText] = NAMES_WORDS[getComputedStyle(root).getPropertyValue('--gd-lang').trim()] || NAMES_WORDS.en;
    const make = (tag, css, words) => {
      const e = document.createElement(tag);
      e.style.cssText = css;
      if (words) e.textContent = words;
      return e;
    };
    // One line in the window's foot bar, no taller than Steam's own: the store's page is drawn
    // over everything above that bar, whatever the z-index, and the store is what such a user
    // is looking at. Cut short in a narrow window, so the whole of it is the tooltip as well.
    const note = make('div', 'position:fixed;left:50%;bottom:3px;transform:translateX(-50%);z-index:100000;display:flex;align-items:center;gap:8px;'
      + 'box-sizing:border-box;height:34px;max-width:calc(100vw - 16px);padding:0 4px 0 14px;border:1px solid rgba(255,255,255,.16);border-radius:999px;'
      + 'background:#0c0d13;box-shadow:0 6px 22px -6px rgba(0,0,0,.8);color:#a7aec0;font:12.5px/1 "Motiva Sans",Arial,sans-serif;text-align:left');
    note.id = 'gd-names-note';
    note.setAttribute('role', 'status');
    const say = make('span', 'flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap');
    say.append(make('strong', 'color:#eef1f8;font-weight:700', title), ' ' + text);
    say.title = `${title} ${text}`;
    const button = 'flex:none;height:26px;padding:0 12px;border:0;border-radius:999px;font:600 12px/1 "Motiva Sans",Arial,sans-serif;white-space:nowrap;cursor:pointer;';
    const how = make('button', button + 'background:var(--gd-accent,#b79cff);color:var(--gd-accent-ink,#10131a)', howText);
    const shut = make('button', button + 'background:rgba(255,255,255,.08);color:#eef1f8', shutText);
    how.type = shut.type = 'button';
    how.addEventListener('click', () => {
      try { (window.opener || window).SteamClient.System.OpenInSystemBrowser(NAMES_HELP); } catch (e) { window.open(NAMES_HELP); }
    });
    shut.addEventListener('click', () => {
      try { localStorage.setItem('gd-names-note', String(Date.now())); } catch (e) { /* asked again next time */ }
      note.remove();
    });
    note.append(say, how, shut);
    document.body.appendChild(note);
  };
  let namesLooked = false;
  const namesLook = () => {
    if (namesLooked || isGamepad || !/^Steam$/.test(document.title || '')) return;
    const W = window.opener && window.opener.webpackChunksteamui ? window.opener : window;
    if (!W.webpackChunksteamui) return;
    let req = null;
    W.webpackChunksteamui.push([[Symbol('gd-names')], {}, r => { req = r; }]);
    if (!req || !req.m) return;
    namesLooked = true;
    if (namesMissing(req)) namesNote();
  };
  for (const ms of [4000, 12000, 30000]) setTimeout(() => { try { namesLook(); } catch (e) { /* the window as it is */ } }, ms);

  /* ── windows other than the main one just follow what it published ── */

  if (!isMain && !isGamepad) {
    const follow = () => {
      // overlay panels (OverlayPopupBody): the recording timeline is see-through and spans
      // the screen, so an art layer there would grey out the game — accent only
      const overlayPanel = bodyIs('.OverlayPopupBody, ._68Ebf3RFJvI-');
      if (overlayPanel) {
        // a panel over the game wears the game's colour, like the overlay itself
        layer.remove();
        runningAccent(() => {});
        const picked = runningAccent.picked;
        const [accent, ink, second] = picked ? [picked.accent, picked.ink, picked.second] : storedAccent();
        paint(null, accent, ink, second);
        return;
      }
      mountLayer();
      try {
        paint(localStorage.getItem('gd-art'), localStorage.getItem('gd-accent'), localStorage.getItem('gd-accent-ink'),
          localStorage.getItem('gd-accent-2'));
      } catch (e) { /* storage can be unavailable in some popups */ }
    };
    addEventListener('storage', follow);
    setInterval(follow, 1500);
    if (document.body) follow(); else addEventListener('DOMContentLoaded', follow);
    return;
  }

  const publish = (src, accent, ink, second) => {
    try {
      if (src) localStorage.setItem('gd-art', src); else localStorage.removeItem('gd-art');
      if (accent) { localStorage.setItem('gd-accent', accent); localStorage.setItem('gd-accent-ink', ink || '#fff'); }
      else { localStorage.removeItem('gd-accent'); localStorage.removeItem('gd-accent-ink'); }
      if (accent && second) localStorage.setItem('gd-accent-2', second); else localStorage.removeItem('gd-accent-2');
    } catch (e) { /* nothing to share with, fine */ }
  };

  // Every picture comes as a list of candidates: your custom art first, then the
  // client's own cache, then the CDN. A missing custom file still answers 200
  // with a small HTML stub, so the only honest test is whether the image decodes
  // — which is exactly how the library itself picks its art.
  // The sign-in window (switch «Sign-in screen → Game art») wears the art of the game played
  // last. gd-art follows whatever page the main window shows, and is empty when Steam was
  // closed on the store, so the home's pick is kept apart: the picture, its game (Steam's own
  // copy stands in if the custom one is not served before sign-in) and its colour.
  let artFromHome = 0;
  const rememberForSignIn = (src, appid, picked) => {
    try { localStorage.setItem('gd-signin', JSON.stringify({ src, appid, accent: picked.accent, ink: picked.ink })); }
    catch (e) { /* no storage: the sign-in window falls back to dusk */ }
  };

  // every picture's colour once worked out, so a game seen before turns over at once
  const picks = new Map();
  // and each game's colour from the last time its page was open, kept between sessions for the
  // 400 most recent: the Play button takes it with the page, before the picture is in (#27)
  let artForApp = '';
  const appAccents = (() => {
    try { return new Map(JSON.parse(localStorage.getItem('gd-app-accents') || '[]')); } catch (e) { return new Map(); }
  })();
  const keepAppAccent = (id, picked) => {
    const v = picked ? [picked.accent, picked.ink, picked.second] : null;
    if (JSON.stringify(appAccents.get(id)) === JSON.stringify(v)) return;
    appAccents.delete(id);
    appAccents.set(id, v);
    try { localStorage.setItem('gd-app-accents', JSON.stringify([...appAccents].slice(-400))); } catch (e) { /* this session only */ }
  };

  /* ── no game in view: the picture goes, the colour stays ── */

  // On the store, the community, a profile or the downloads there is no art to show, and the
  // accent used to go with it, back to the Colors tab's: the pill on STORE was one colour and
  // the pill on LIBRARY another, with «Accent colour → Game art» on. The accent now stays a
  // game's wherever the window is:
  //   · on a game's page in the store or its community hub, that game's own, worked out from the
  //     art the store page itself uses, so the window agrees with the page inside it;
  //   · anywhere else, the colours of the last game that was in view, kept between sessions.
  // The Colors tab's Accent is what shows before any game has been seen, for art with no colour
  // in it, and with «Accent colour → Fixed».
  let lastPick = (() => {
    try { const v = JSON.parse(localStorage.getItem('gd-last-accent') || 'null'); return Array.isArray(v) && v[0] ? v : null; }
    catch (e) { return null; }
  })();
  const keepLast = picked => {
    const v = picked ? [picked.accent, picked.ink, picked.second] : null;
    if (JSON.stringify(v) === JSON.stringify(lastPick)) return;
    lastPick = v;
    try { if (v) localStorage.setItem('gd-last-accent', JSON.stringify(v)); else localStorage.removeItem('gd-last-accent'); }
    catch (e) { /* this session only */ }
  };
  // the game whose page the web view is on: store.steampowered.com/app/<id>, steamcommunity.com/app/<id>
  const webApp = () => {
    if (!onWebPage()) return '';
    try {
      const m = /^https?:\/\/(?:store\.steampowered\.com|steamcommunity\.com)\/app\/(\d+)/.exec(shared().MainWindowBrowserManager.m_URL || '');
      return m ? m[1] : '';
    } catch (e) { return ''; }
  };
  const webPicks = new Map();   // appid → its pair from the store's art (undefined while it loads, null for none)
  const learnWeb = id => {
    if (webPicks.has(id)) return;
    webPicks.set(id, undefined);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { const p = accentFrom(img); webPicks.set(id, p ? [p.accent, p.ink, p.second] : null); soon(); };
    img.onerror = () => { webPicks.set(id, null); };
    img.src = `${CDN(id)}/library_hero.jpg`;
  };
  // A pinned game (the pin on a game page's art, #44): its art and its colours for the whole
  // client, in place of the game in view. Kept between sessions under gd-pin, as an appid.
  const pinnedId = () => { try { return localStorage.getItem('gd-pin') || ''; } catch (e) { return ''; } };

  const restAccent = () => {
    if (accentLocked()) return null;
    const pin = pinnedId();
    if (pin && appAccents.get(pin) && appAccents.get(pin).length > 2) return appAccents.get(pin);
    const id = webApp();
    if (id) {
      // The page takes its colour from the store's art, so the window does too: the library's
      // pair can be another colour altogether (custom art). That pair stands in while the
      // store's art loads, and for a game the store has no such art for.
      learnWeb(id);
      if (webPicks.get(id)) return webPicks.get(id);
      const known = appAccents.get(id);
      if (known && known.length > 2) return known;
    }
    return lastPick;
  };

  const applyArt = list => {
    const urls = (Array.isArray(list) ? list : [list]).filter(Boolean);
    // with no picture, the colour is part of what is shown: it can change while the picture stays away
    const rest = urls.length ? null : restAccent();
    const key = urls.length ? urls.join('|') : 'rest:' + (rest ? rest.join(',') : '');
    if (key === state.art) return;
    // the page's own hero arriving after the game's candidates: the picture already up
    if (urls.length === 1 && state.src && new URL(urls[0], location.href).href === state.src) { state.art = key; return; }
    state.art = key;
    const homeId = artFromHome;
    const appId = artForApp;

    const clear = () => {
      const pair = urls.length ? restAccent() : rest;   // a game whose art would not load rests the same way
      paint(null, pair && pair[0], pair && pair[1], pair && pair[2]);
      state.accent = pair ? pair[0] : HOUSE;
      state.src = null;
      state.app = '';
      publish(null, pair && pair[0], pair && pair[1], pair && pair[2]);
    };
    if (!urls.length) { clear(); return; }

    // art with no colour in it (black and white) leaves the Colors tab's Accent on, not Steam's blue
    const show = (src, picked) => {
      state.accent = picked ? picked.accent : HOUSE;
      state.src = src;
      state.app = appId || homeId || '';   // whose picture it is, for the still
      keepLast(picked);
      paint(src, picked && picked.accent, picked && picked.ink, picked && picked.second);
      publish(src, picked && picked.accent, picked && picked.ink, picked && picked.second);
      if (homeId) rememberForSignIn(src, homeId, picked || {});
      if (appId) keepAppAccent(appId, picked);
    };
    const attempt = i => {
      if (state.art !== key) return;
      if (i >= urls.length) { clear(); return; }
      const src = new URL(urls[i], location.href).href;
      if (picks.has(src)) { show(src, picks.get(src)); return; }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (state.art !== key) return;
        const picked = accentFrom(img);
        picks.set(src, picked);
        show(src, picked);
      };
      img.onerror = () => attempt(i + 1);
      img.src = src;
    };
    attempt(0);
  };

  /* ═════════════ artwork, custom first ═════════════ */

  const listFrom = (o, fn, app) => {
    try {
      const v = o.appStore[fn](app);
      return Array.isArray(v) ? v : v ? [v] : [];
    } catch (e) { return []; }
  };

  // Hero and logo take Steam's own candidates ahead of the plain addresses (see steamArt);
  // callers wait for detailsReady first, or a newer game ends up with no picture at all.
  const artFor = (o, app) => {
    const id = app.appid;
    const custom = fn => (app.rt_custom_image_mtime ? listFrom(o, fn, app) : []);
    const uniq = list => [...new Set(list)];
    return {
      portrait: [...custom('GetCustomVerticalCapsuleURLs'), ...listFrom(o, 'GetCachedVerticalCapsuleURL', app),
        ...listFrom(o, 'GetVerticalCapsuleURLForApp', app), `${CDN(id)}/library_600x900.jpg`],
      hero: uniq([...custom('GetCustomHeroImageURLs'), ...heroArt(o, app),
        `/assets/${id}/library_hero.jpg`, `${CDN(id)}/library_hero.jpg`]),
      logo: uniq([...custom('GetCustomLogoImageURLs'), ...steamArt(o, 'GetLogoImages', 'rgLogoImages', app),
        `/assets/${id}/logo.png`, `${CDN(id)}/logo.png`]),
    };
  };

  // point an <img> at the first candidate that decodes; `none` runs when none does
  const chain = (img, urls, none) => {
    let i = 0;
    const next = () => {
      if (i >= urls.length) { img.onerror = null; if (none) none(); return; }
      img.src = urls[i++];
    };
    img.onerror = next;
    next();
  };

  // The id RunGame wants. Library entries have no m_gameid (undefined), so the Play
  // button passed an empty string and silently did nothing. For a Steam game it is
  // simply the appid.
  const gameIdOf = app => String(app.gameid || app.m_gameid || app.appid || '');

  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* ═════════════ which art belongs on screen ═════════════ */

  const KEEP = {};   // "leave the ground as it is for now"

  // The game page's hero, whichever file Steam settled on — custom art included.
  // While Steam is still trying candidates the element is not decoded yet; the
  // ground then stays put instead of flashing to the library's art.
  const heroElement = () => [...document.querySelectorAll('.Header img, .HeaderBackgroundImage img')]
    .find(i => /library_hero\.(jpg|png)|\/customimages\/\d+_hero\./.test(i.src));

  // Installed on this machine: what can be launched right now.
  const isInstalled = a => {
    try { return !!a.per_client_data && [...a.per_client_data].some(c => c.installed); } catch (e) { return false; }
  };
  const installedApps = o => o.appStore.allApps.filter(isInstalled);
  // A game added to the library from outside Steam (a shortcut) has a type of its own. It
  // belongs on the home like any game: «Continue» and the recent row take it too. Steam counts
  // no playtime for it, so no "0 min" either.
  const SHORTCUT = 1073741824;
  const playable = a => a.app_type === 1 || a.app_type === SHORTCUT;
  const playedOf = app => (app.app_type === SHORTCUT && !(app.minutes_playtime_forever > 0) ? ''
    : `${hoursOf(app.minutes_playtime_forever || 0)} ${W().inGame}${twoWeeksOf(app)}`);
  // Steam's own list of hidden games: nothing on the home shows them (#13)
  const hiddenIn = o => id => { try { return o.collectionStore.BIsHidden(id); } catch (e) { return false; } };

  // The header's numbers are about the whole library, installed or not: every
  // game Steam lists (family-shared ones too, and games added from outside Steam), minus the
  // ones the user has hidden. Steam keeps no hours for a game from outside it; a plugin such as
  // Non-Steam Playtimes writes them into the same fields, and the numbers take them from there.
  const libraryGames = o => {
    const hidden = hiddenIn(o);
    return o.appStore.allApps.filter(a => playable(a) && a.visible_in_game_list !== false && !hidden(a.appid));
  };
  // a game from outside Steam may have been run with no hours to show for it
  const wasPlayed = a => a.minutes_playtime_forever > 0 || (a.app_type === SHORTCUT && a.rt_last_time_played > 0);

  // «Continue» and the recent row take their games from what is installed here, or — switch
  // «Home games → Whole library» (css/options/home-all.css) — from everything in the library,
  // for those who uninstall a game the moment they are done with it (#14).
  const homeApps = o => {
    const hidden = hiddenIn(o);
    const whole = getComputedStyle(root).getPropertyValue('--gd-home-games').trim() === 'all';
    return (whole ? o.appStore.allApps.filter(a => a.visible_in_game_list !== false) : installedApps(o))
      .filter(a => !hidden(a.appid));
  };

  const lastPlayed = o => {
    const apps = homeApps(o);
    const games = apps.filter(playable);
    return (games.length ? games : apps)
      .filter(a => a.rt_last_time_played)
      .sort((a, b) => b.rt_last_time_played - a.rt_last_time_played)[0] || null;
  };

  // A web page in the main window (the store, the community): Steam hides the library and
  // shows the web view. Pages of the client's own with the library hidden, such as Millennium's
  // settings, hide the web view too.
  const onWebPage = () => {
    const lc = document.querySelector('.LocalContentContainer');
    const web = document.querySelector('.BrowserWrapper');
    return !!lc && lc.style.display === 'none' && !!web && web.style.display !== 'none';
  };
  // The game whose page the main window is on, from its route. Between two games the old page
  // is gone a moment before the new one's hero is in, and the home's art filled that gap: the
  // Play button went from the last game's colour through the home's to the new one's (#27).
  const gamePage = o => {
    let m = null;
    try { m = /^\/library\/app\/(\d+)/.exec(o.SteamUIStore.WindowStore.MainWindowInstance.m_history.location.pathname); } catch (e) { return null; }
    if (!m) return null;
    try { return { id: m[1], app: o.appStore.GetAppOverviewByAppID(Number(m[1])) }; } catch (e) { return { id: m[1], app: null }; }
  };
  const artOf = (src, id) => new RegExp(`(^|[/_])${id}[/_]`).test(new URL(src, location.href).pathname);
  // Steam's copy of the picture, read on the spot where it is ours to read (its cache, custom
  // art): loading it a second time put the colour a few frames behind the picture
  const readHero = hero => {
    if (hero.gdRead !== hero.src) {
      hero.gdRead = hero.src;
      const p = picks.has(hero.src) ? null : accentFrom(hero);
      if (p) picks.set(hero.src, p);
    }
    return [hero.src];
  };

  const wantedArt = () => {
    artFromHome = 0;
    artForApp = '';
    // On the store, community or downloads there is no game in view and no art to show (the
    // colour is another matter: see restAccent). Steam keeps the library in the page, hidden,
    // once it has been shown, so what the page holds says nothing here.
    if (onWebPage()) return null;
    const o = shared();
    // a pinned game wears the client wherever it is, game pages included
    const pin = pinnedId();
    let pinned = null;
    if (pin && o) { try { pinned = o.appStore.GetAppOverviewByAppID(Number(pin)); } catch (e) { pinned = null; } }
    if (pinned) {
      artForApp = pin;
      const ready = detailsReady(o, pinned);
      if (ready.done) return artFor(o, pinned).hero;
      if (!ready.woken) { ready.woken = true; ready.promise.then(() => soon()); }
      return KEEP;
    }
    const hero = heroElement();
    const page = o && gamePage(o);
    if (page) {
      artForApp = page.id;
      // Steam's own pick once it is in; until then the game's candidates, so the colour
      // turns over with the page instead of after its picture
      const own = hero && artOf(hero.src, page.id);
      if (own && hero.complete && hero.naturalWidth > 0) return readHero(hero);
      if (appAccents.has(page.id) && !(state.src && artOf(state.src, page.id))) tint(...(appAccents.get(page.id) || []));
      // a picture coming in changes nothing the page watches, so its arrival is a cue of its own
      if (own && !hero.gdCue) { hero.gdCue = true; hero.addEventListener('load', () => soon(), { once: true }); }
      if (!page.app) return KEEP;
      const ready = detailsReady(o, page.app);
      if (ready.done) return artFor(o, page.app).hero;
      if (!ready.woken) { ready.woken = true; ready.promise.then(() => soon()); }
      return KEEP;
    }
    if (hero) return hero.complete && hero.naturalWidth > 0 ? readHero(hero) : KEEP;   // a game page is open

    const mode = getComputedStyle(root).getPropertyValue('--gd-bg-mode').trim();
    if (mode === 'meadow' || mode === 'plain') return null;   // the options take over
    // «Library home: background → Plain dusk» (css/options/home-bg-plain.css): the home goes
    // without art and game pages keep theirs (#47)
    if (getComputedStyle(root).getPropertyValue('--gd-home-bg').trim() === 'plain') return null;

    // Only the library home borrows the last game's art.
    if (!document.querySelector('.LeftListSizableContainer')) return null;

    const last = o ? lastPlayed(o) : null;
    if (!last) return null;
    const ready = detailsReady(o, last);
    if (ready.done) { artFromHome = last.appid; return artFor(o, last).hero; }
    if (!ready.woken) { ready.woken = true; ready.promise.then(() => soon()); }
    return KEEP;
  };

  /* ═════════════ the sign-in window ═════════════ */

  // It carries the main window's body class, so it runs this branch too. While its account
  // chooser ("Who's playing?") or the signing-in screen after it is up, the window is marked
  // for css/shared.css:
  // html[data-gd-login=art|games|slides|dusk|wall] (switch «Sign-in screen»,
  // css/options/login-*.css; Game art by default), and the block holding Steam's backdrop gets
  // [data-gd-login-frame]. Game art, Your games and Slideshow fall back to dusk while there is
  // nothing to show yet.
  let signInArt = null;   // null: not looked for yet; '': none; otherwise the picture shown
  const signInPicture = () => {
    signInArt = '';
    let kept = null;
    try { kept = JSON.parse(localStorage.getItem('gd-signin') || 'null'); } catch (e) { /* none */ }
    if (!kept || !kept.appid) return;
    const urls = [kept.src, `${CDN(kept.appid)}/library_hero.jpg`].filter(Boolean);
    const attempt = i => {
      if (i >= urls.length) return;
      const img = new Image();
      img.onload = () => { signInArt = urls[i]; paint(urls[i], kept.accent, kept.ink); soon(); };
      img.onerror = () => attempt(i + 1);
      img.src = urls[i];
    };
    attempt(0);
  };
  // «Sign-in screen → Your games»: covers of the library's games drift past behind the chooser,
  // in rows on a tilted plane (Steam's own wall, made of yours). The sign-in window has no
  // library to ask, so the main window keeps a list for it: up to 120 games, the ones played
  // last first, each with its cover's address on Steam's servers, since nothing local is
  // served before sign-in. The colour stays the last game's, as with Game art.
  let gamesKept = '', gamesAt = 0;
  const rememberGamesForSignIn = () => {
    if (Date.now() - gamesAt < 60000) return;
    const o = shared();
    if (!o || !o.appStore.allApps.length) return;
    gamesAt = Date.now();
    const games = libraryGames(o).filter(a => a.app_type === 1)   // no covers online for games from outside Steam
      .sort((a, b) => (b.rt_last_time_played || 0) - (a.rt_last_time_played || 0)).slice(0, 120);
    const list = games.map(a => [a.appid, listFrom(o, 'GetVerticalCapsuleURLForApp', a).find(u => /^https:/.test(u)) || '']);
    const json = JSON.stringify(list);
    if (json === gamesKept) return;
    gamesKept = json;
    try { localStorage.setItem('gd-signin-games', json); } catch (e) { /* not kept: the screen stays dusk */ }
  };
  let wall = null, wallTint = null;   // null: not built yet; false: nothing to build it from
  const signInWall = () => {
    wall = false;
    let list = [];
    try { list = JSON.parse(localStorage.getItem('gd-signin-games') || '[]'); } catch (e) { /* none */ }
    if (!Array.isArray(list) || !list.length) return;
    try { wallTint = JSON.parse(localStorage.getItem('gd-signin') || 'null'); } catch (e) { /* no colour */ }
    const games = list.slice().sort(() => Math.random() - 0.5);
    // enough rows and covers to fill the window turned on the plane, with one set to spare per row
    const step = 104, rows = Math.ceil((innerHeight + innerWidth * 0.25) / 150) + 1;
    const per = Math.ceil(innerWidth * 1.45 / step) + 1;
    const box = document.createElement('div');
    box.id = 'gd-login-wall';
    const plane = document.createElement('div');
    plane.className = 'gd-lw-plane';
    let k = 0;
    for (let r = 0; r < rows; r++) {
      const row = document.createElement('div');
      row.className = 'gd-lw-row' + (r % 2 ? ' back' : '');
      const set = [];
      for (let i = 0; i < per; i++) set.push(games[k++ % games.length]);
      // the set twice over: the row slides by one set and starts again where it began
      for (const [id, url] of [...set, ...set]) {
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.onload = () => img.classList.add('in');
        chain(img, [url, `${CDN(id)}/library_600x900.jpg`].filter(Boolean), () => { img.style.display = 'none'; });
        row.appendChild(img);
      }
      const time = (per * step) / (32 * (0.85 + Math.random() * 0.3));   // about 32 px a second
      row.style.animationDuration = `${time.toFixed(1)}s`;
      row.style.animationDelay = `-${(Math.random() * time).toFixed(1)}s`;
      plane.appendChild(row);
    }
    box.appendChild(plane);
    document.body.insertBefore(box, layer.nextSibling);
    wall = box;
  };
  // «Sign-in screen → Slideshow»: the art of one game after another fills the window, each
  // fading into the next every three seconds or so, and the colour follows the picture. A game's
  // art has its hash in the game's details, so the main window gathers them only while this
  // is chosen (the switch reaches every window): the 24 games played last, one at a time.
  const loginWanted = () => getComputedStyle(root).getPropertyValue('--gd-login').trim() || 'art';
  let heroesKept = '', heroesAt = 0, heroesBusy = false;
  const rememberHeroesForSignIn = async () => {
    if (heroesBusy || Date.now() - heroesAt < 600000 || loginWanted() !== 'slides') return;
    const o = shared();
    if (!o || !o.appStore.allApps.length) return;
    heroesBusy = true;
    heroesAt = Date.now();
    try {
      const games = libraryGames(o).filter(a => a.app_type === 1 && a.rt_last_time_played)
        .sort((a, b) => b.rt_last_time_played - a.rt_last_time_played).slice(0, 24);
      const list = [];
      for (const a of games) {
        await detailsReady(o, a).promise;
        list.push([a.appid, heroArt(o, a).find(u => /^https:/.test(u) && !/steamloopback/.test(u)) || '']);
      }
      const json = JSON.stringify(list);
      if (json !== heroesKept) {
        heroesKept = json;
        try { localStorage.setItem('gd-signin-heroes', json); } catch (e) { /* not kept: the screen stays dusk */ }
      }
    } finally { heroesBusy = false; }
  };
  let slides = null, slideTint = null;   // null: not built yet; false: nothing to build them from
  const signInSlides = () => {
    slides = false;
    let list = [];
    try { list = JSON.parse(localStorage.getItem('gd-signin-heroes') || '[]'); } catch (e) { /* none */ }
    if (!Array.isArray(list) || !list.length) return;
    try { slideTint = JSON.parse(localStorage.getItem('gd-signin') || 'null'); } catch (e) { /* no colour yet */ }
    const box = document.createElement('div');
    box.id = 'gd-login-slides';
    const faces = [0, 1].map(() => box.appendChild(document.createElement('div')));
    document.body.insertBefore(box, layer.nextSibling);
    const order = list.slice().sort(() => Math.random() - 0.5);
    let i = 0, front = 0, misses = 0;
    const next = () => {
      if (!box.isConnected || misses > order.length) return;
      const [id, url] = order[i++ % order.length];
      const urls = [url, `${CDN(id)}/library_hero.jpg`].filter(Boolean);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      let k = 0;
      img.onload = () => {
        misses = 0;
        const face = faces[front = 1 - front];
        face.style.backgroundImage = `url("${img.src}")`;
        face.classList.remove('go');
        void face.offsetWidth;   // start its slow zoom over
        face.classList.add('on', 'go');
        faces[1 - front].classList.remove('on');
        slideTint = accentFrom(img) || slideTint;
        soon();
        setTimeout(next, 3200);
      };
      img.onerror = () => { if (++k < urls.length) img.src = urls[k]; else { misses++; next(); } };
      img.src = urls[0];
    };
    next();
    slides = box;
  };
  const signIn = () => {
    const login = document.querySelector('.Login.DesktopUI');
    if (!login) return false;
    const want = getComputedStyle(root).getPropertyValue('--gd-login').trim() || 'art';
    const frame = login.parentElement;
    // the password form and Steam Guard stay Steam's own
    if (want === 'steam' || !login.querySelector('.UserChooser, .StatusThrobber')) {
      root.removeAttribute('data-gd-login');
      if (frame) frame.removeAttribute('data-gd-login-frame');
      paint(null, null);
      return true;
    }
    if (frame) frame.setAttribute('data-gd-login-frame', '');
    if (want === 'art' && signInArt === null) signInPicture();
    if (want === 'games' && wall === null) signInWall();
    if (want === 'slides' && slides === null) signInSlides();
    const mode = (want === 'art' && !signInArt) || (want === 'games' && !wall) || (want === 'slides' && !slides) ? 'dusk' : want;
    root.setAttribute('data-gd-login', mode);
    const tint = mode === 'games' ? wallTint : mode === 'slides' ? slideTint : null;
    if (tint) paint(null, tint.accent, tint.ink);
    else if (mode !== 'art') paint(null, null);
    // the signing-in spinner is a picture in Steam's blue: turned round the colour wheel to the accent
    const m = /^#?([0-9a-f]{6})$/i.exec(getComputedStyle(root).getPropertyValue('--gd-accent').trim());
    if (m) {
      const [h] = rgb2hsv(...[0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)));
      root.style.setProperty('--gd-login-hue', `${Math.round(h * 360 - 205)}deg`);
    }
    return true;
  };

  /* ═════════════ the home header ═════════════ */

  // switch «Theme language» (css/options/lang-*.css set --gd-lang); English by default
  const locale = () => {
    const lang = getComputedStyle(root).getPropertyValue('--gd-lang').trim();
    return WORDS[lang] ? lang : 'en';
  };
  // `sub` is the small second line under each number (switch «Home numbers: second line»);
  // `ago` is how long since a game was played, after the hours on the Big Picture chip
  const WORDS = {
    uk: { cont: 'Продовжити', recent: 'Нещодавні ігри', play: 'Грати', stop: 'Зупинити', cancel: 'Скасувати', install: 'Встановити', games: 'Ігор', hours: 'Награно, год',
        disk: 'На дисках, ГБ', twoWeeks: 'За 2 тижні, год', unplayed: 'Не запущено', perfect: 'Ідеальні ігри',
        today: 'Сьогодні', yday: 'Учора', inGame: 'у грі', inTwoWeeks: 'за два тижні', min: 'хв', h: 'год',
        slOpen: 'Показати список ігор', slClose: 'Сховати список ігор',
        pin: 'Закріпити арт і кольори цієї гри для всієї теми', unpin: 'Відкріпити: тема знову за грою на екрані',
        bpm: { played: 'Час у грі', last: 'Востаннє', ach: 'Досягнення' },
        ach: (n, of) => `${n} з ${of} досягнень`,
        sub: {
          games: n => `${n} встановлено`,
          inGames: n => `у ${n} ${plural(n, { one: 'грі', other: 'іграх' })}`,
          share: n => `${n}% бібліотеки`,
          average: n => `${n}% у середньому`,
          drives: n => `на ${n} ${plural(n, { one: 'диску', other: 'дисках' })}`,
        },
        ago: { never: 'ще не запускав', min: n => `${n} хв тому`, h: n => `${n} год тому`, days: n => `${n} дн. тому`,
          months: n => `${n} міс. тому`, years: n => `${n} р. тому` },
        hello: h => (h < 5 ? 'Доброї ночі,' : h < 12 ? 'Доброго ранку,' : h < 18 ? 'Доброго дня,' : h < 23 ? 'Доброго вечора,' : 'Доброї ночі,') },
    en: { cont: 'Continue', recent: 'Recently played', play: 'Play', stop: 'Stop', cancel: 'Cancel', install: 'Install', games: 'Games', hours: 'Hours played',
        disk: 'On disk, GB', twoWeeks: 'Hours, 2 weeks', unplayed: 'Unplayed', perfect: 'Perfect games',
        today: 'Today', yday: 'Yesterday', inGame: 'played', inTwoWeeks: 'in two weeks', min: 'min', h: 'h',
        slOpen: 'Show the game list', slClose: 'Hide the game list',
        pin: "Pin this game's art and colours for the whole theme", unpin: 'Unpin: the theme follows the game in view again',
        bpm: { played: 'Time played', last: 'Last played', ach: 'Achievements' },
        ach: (n, of) => `${n} of ${of} achievements`,
        sub: {
          games: n => `${n} installed`,
          inGames: n => `in ${n} ${plural(n, { one: 'game', other: 'games' })}`,
          share: n => `${n}% of the library`,
          average: n => `${n}% average`,
          drives: n => `on ${n} ${plural(n, { one: 'drive', other: 'drives' })}`,
        },
        ago: { never: 'never played', min: n => `${n} min ago`, h: n => `${n} h ago`, days: n => `${n} days ago`,
          months: n => `${n} ${n === 1 ? 'month' : 'months'} ago`, years: n => `${n} ${n === 1 ? 'year' : 'years'} ago` },
        hello: h => (h < 5 ? 'Good night,' : h < 12 ? 'Good morning,' : h < 18 ? 'Good afternoon,' : h < 23 ? 'Good evening,' : 'Good night,') },
    // French by Warzox. The chip's phrases follow "54 h ·" in mid-line, hence the small letters.
    fr: { cont: 'Continuer', recent: 'Récemment joués', play: 'Jouer', stop: 'Arrêter', cancel: 'Annuler', install: 'Installer', games: 'Jeux', hours: 'Heures jouées',
        disk: 'Espace disque (Go)', twoWeeks: 'Heures (14 jours)', unplayed: 'Non lancés', perfect: 'Jeux terminés à 100%',
        today: 'Aujourd’hui', yday: 'Hier', inGame: 'jouées', inTwoWeeks: 'ces deux dernières semaines', min: 'min', h: 'h',
        slOpen: 'Afficher la liste des jeux', slClose: 'Masquer la liste des jeux',
        pin: "Épingler l’image et les couleurs de ce jeu pour tout le thème", unpin: 'Désépingler : le thème suit de nouveau le jeu affiché',
        bpm: { played: 'Temps de jeu', last: 'Dernière session', ach: 'Succès' },
        ach: (n, of) => `${n} sur ${of} succès`,
        sub: {
          games: n => `${n} ${plural(n, { one: 'installé', other: 'installés' })}`,
          inGames: n => `sur ${n} ${plural(n, { one: 'jeu', other: 'jeux' })}`,
          share: n => `${n} % de la bibliothèque`,
          average: n => `${n} % en moyenne`,
          drives: n => `sur ${n} ${plural(n, { one: 'disque', other: 'disques' })}`,
        },
        ago: { never: 'jamais joué', min: n => `il y a ${n} min`, h: n => `il y a ${n} h`, days: n => `il y a ${n} jours`,
          months: n => `il y a ${n} mois`, years: n => `il y a ${n} ${n === 1 ? 'an' : 'ans'}` },
        hello: h => (h < 5 ? 'Bonne nuit,' : h < 12 ? 'Bonjour,' : h < 18 ? 'Bon après-midi,' : h < 23 ? 'Bonsoir,' : 'Bonne nuit,') },
    es: { cont: 'Continuar', recent: 'Jugados recientemente', play: 'Jugar', stop: 'Detener', cancel: 'Cancelar', install: 'Instalar', games: 'Juegos', hours: 'Horas jugadas',
      disk: 'En disco, GB', twoWeeks: 'Horas, 2 semanas', unplayed: 'Sin jugar', perfect: 'Juegos completados al 100%',
      today: 'Hoy', yday: 'Ayer', inGame: 'jugadas', inTwoWeeks: 'en dos semanas', min: 'min', h: 'h',
      slOpen: 'Mostrar lista de juegos', slClose: 'Ocultar lista de juegos',
      pin: 'Fijar el arte y los colores de este juego para todo el tema', unpin: 'Desfijar: el tema vuelve a seguir el juego en pantalla',
      bpm: { played: 'Tiempo de juego', last: 'Último jugado', ach: 'Logros' },
      ach: (n, of) => `${n} de ${of} logros`,
      sub: {
        games: n => `${n} ${plural(n, { one: 'instalado', other: 'instalados' })}`,
        inGames: n => `en ${n} ${plural(n, { one: 'juego', other: 'juegos' })}`,
        share: n => `${n}% de la biblioteca`,
        average: n => `${n}% de media en logros`,
        drives: n => `en ${n} ${plural(n, { one: 'disco', other: 'discos' })}`,
      },
      ago: { never: 'nunca jugado', min: n => `hace ${n} min`, h: n => `hace ${n} h`, days: n => `hace ${n} ${n === 1 ? 'día' : 'días'}`,
        months: n => `hace ${n} ${n === 1 ? 'mes' : 'meses'}`, years: n => `hace ${n} ${n === 1 ? 'año' : 'años'}` },
      hello: h => (h < 6 ? 'Buenas noches,' : h < 12 ? 'Buenos días,' : h < 19 ? 'Buenas tardes,' : 'Buenas noches,') },
    // Italian by MakinDay, read through by DarkAxel09. Most words are the Italian Steam client's own:
    // Gioca, Ferma, Installa, Ultimo avvio, and hours as a word, "54 ore giocate".
    it: { cont: 'Continua', recent: 'Giocati di recente', play: 'Gioca', stop: 'Ferma', cancel: 'Annulla', install: 'Installa', games: 'Giochi', hours: 'Ore giocate',
        disk: 'Su disco, GB', twoWeeks: 'Ore, 2 settimane', unplayed: 'Non giocati', perfect: 'Giochi perfetti',
        today: 'Oggi', yday: 'Ieri', inGame: 'giocate', inTwoWeeks: 'in due settimane', min: 'min', h: n => (n === '1' ? 'ora' : 'ore'),
        slOpen: 'Mostra la lista dei giochi', slClose: 'Nascondi la lista dei giochi',
        pin: "Fissa l'immagine e i colori di questo gioco per tutto il tema", unpin: 'Sblocca: il tema torna a seguire il gioco sullo schermo',
        bpm: { played: 'Tempo giocato', last: 'Ultimo avvio', ach: 'Achievement' },
        ach: (n, of) => `${n} di ${of} achievement`,
        sub: {
          games: n => `${n} ${plural(n, { one: 'installato', other: 'installati' })}`,
          inGames: n => `in ${n} ${plural(n, { one: 'gioco', other: 'giochi' })}`,
          share: n => `${n}% della libreria`,
          average: n => `${n}% in media`,
          drives: n => `su ${n} ${plural(n, { one: 'drive', other: 'drive' })}`,
        },
        ago: { never: 'mai giocato', min: n => `${n} min fa`, h: n => `${n} ${n === 1 ? 'ora' : 'ore'} fa`, days: n => `${n} giorni fa`,
          months: n => `${n} ${n === 1 ? 'mese' : 'mesi'} fa`, years: n => `${n} ${n === 1 ? 'anno' : 'anni'} fa` },
        hello: h => (h < 5 ? 'Buonanotte,' : h < 12 ? 'Buongiorno,' : h < 18 ? 'Buon pomeriggio,' : h < 23 ? 'Buonasera,' : 'Buonanotte,') }
  };
  const W = () => WORDS[locale()];
  // "one" or everything else is all the header's phrases need, in any of the languages
  const plural = (n, forms) => (new Intl.PluralRules(locale()).select(n) === 'one' ? forms.one : forms.other);
  // Hours after a number: `h` is the mark in most languages. In Italian it is a word, and one hour
  // takes the singular ("1 ora", "1,5 ore"), so there `h` is a function of the number as written.
  const hoursText = (hours, digits) => {
    const n = hours.toLocaleString(locale(), { maximumFractionDigits: digits });
    return `${n} ${typeof W().h === 'function' ? W().h(n) : W().h}`;
  };
  // A day of this year needs no year. An older one does, or "12 Oct" could be any October; with
  // «Home games → Whole library» the home shows games last played years ago.
  const dayShort = { format: d => new Intl.DateTimeFormat(locale(), d.getFullYear() === new Date().getFullYear()
    ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }).format(d) };
  const clock = { format: d => new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(d) };

  const relDay = ts => {
    const d = new Date(ts * 1000), now = new Date();
    const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) -
      new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    if (days === 0) return W().today;
    if (days === 1) return W().yday;
    return dayShort.format(d);
  };
  const hoursOf = min => (min < 60
    ? `${min} ${W().min}`
    : hoursText(min / 60, 1));

  /* ═════════════ Big Picture: the focused game paints the screen ═════════════ */

  // Switch "Big Picture → Cover" (css/bigpicture.css). Steam keeps the focused game's
  // art behind its home screen; during a move there are two images — the incoming one
  // first, the outgoing one marked OffScreen. Reading the last one showed the game just
  // left, so the chip and the colour were always one step behind.
  //
  // That art is softened here ONCE per game into a small canvas and stretched over the
  // screen; two canvases cross-fade. A CSS blur on Steam's own images was redone on every
  // frame of its cross-fade: 19 frames over 50 ms per carousel run, 0 without it. The image
  // is fetched, decoded and scaled down off the main thread before it is touched (drawing
  // the full hero stalled frames too), and fast scrolling skips the games in between.
  // The layer lies under every screen of Big Picture, not the home alone: a game's page wears
  // its own art, and the library, the settings and the rest keep the last one, further back
  // (<html data-gd-bpm="home | game | far">, css/bigpicture.css).
  // The marquee, the focused game's numbers under the carousel, is plain DOM, so the gamepad
  // never lands on it: it only tells.
  if (isGamepad) {
    const enabled = () => getComputedStyle(root).getPropertyValue('--gd-bpm').trim() === 'cover';

    const bgImage = () => [...document.querySelectorAll('.BasicHome .RecentGamesBackgroundImage')]
      .find(i => !i.matches('.OffScreen')) || null;

    // the background component knows its game (props.appid a few fibers up); custom and
    // cached URLs carry it too
    const appOf = img => {
      const key = Object.keys(img).find(k => k.startsWith('__reactFiber'));
      for (let f = key && img[key], i = 0; f && i < 8; f = f.return, i++) {
        const p = f.memoizedProps;
        if (p && typeof p.appid === 'number') return p.appid;
      }
      const m = (img.src || '').match(/\/(?:customimages|assets|libraryhero)\/(\d+)/);
      return m ? Number(m[1]) : null;
    };

    const ago = ts => {
      const say = W().ago;
      if (!ts) return say.never;
      const m = Math.max(0, Math.round((Date.now() / 1000 - ts) / 60));
      if (m < 60) return say.min(m);
      if (m < 1440) return say.h(Math.round(m / 60));
      const d = Math.round(m / 1440);
      if (d === 1) return W().yday.toLowerCase();
      if (d < 45) return say.days(d);
      // past a month and a half, months; past a year, years ("843 days ago" says little)
      if (d < 365) return say.months(Math.round(d / 30.44));
      return say.years(Math.floor(d / 365.25));
    };
    const hours = min => (min < 60 ? `${min} ${W().min}`
      : hoursText(min / 60, min < 6000 ? 1 : 0));

    /* the art layer */
    // The canvas has the shape of the screen it fills and about as many pixels as 480×270, which
    // is what it is on a 16:9 screen. With one fixed shape the picture was pulled a third wider on
    // an ultrawide and taller on 4:3; now it is cropped to the screen, once, as it is drawn.
    // (No name here may be `W`: that is the word list, and a canvas width by that name once hid it
    // inside this block, "3 h ago" threw, and the chip that stood where the marquee is never showed.)
    const AREA = 480 * 270;
    const layer = document.createElement('div');
    layer.id = 'gd-bpm-bg';
    const planes = [0, 1].map(() => layer.appendChild(document.createElement('canvas')));
    const shapeOf = () => {
      const bw = layer.clientWidth || innerWidth, bh = layer.clientHeight || innerHeight;
      const ratio = Math.min(Math.max(bw / Math.max(1, bh), 0.5), 4);
      const h = Math.round(Math.sqrt(AREA / ratio));
      return [Math.round(h * ratio), h];
    };
    let front = -1;
    const paintArt = img => {
      const next = front === 0 ? 1 : 0;
      const c = planes[next];
      const [aw, ah] = shapeOf();
      if (c.width !== aw || c.height !== ah) { c.width = aw; c.height = ah; }
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, aw, ah);
      // 3 px of blur on 270 lines, the same softness on a canvas of any other height
      ctx.filter = `blur(${(ah / 90).toFixed(2)}px) brightness(.56) saturate(1.3)`;
      // cover the screen with a margin past every edge, so the blur does not fade at the border
      const pad = Math.ceil(ah / 15);
      const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      const r = Math.max((aw + pad * 2) / iw, (ah + pad * 2) / ih);
      const w = iw * r, h = ih * r;
      ctx.drawImage(img, (aw - w) / 2, (ah - h) / 2, w, h);
      c.classList.add('on');
      if (front >= 0 && front !== next) planes[front].classList.remove('on');
      front = next;
      return aw + 'x' + ah;
    };

    /* the marquee: what Steam knows about the focused game, at the right of its own label */
    // Switch «Big Picture hours chip» (css/options/bpm-chip-hide.css hides it). Time played, when
    // it was last played, and achievements with their bar, the last only for a game that has any
    // and that Steam has looked at. It hangs on the row that holds the carousel, which stays put
    // while the covers move, at the height of the label under them.
    const marquee = document.createElement('div');
    marquee.id = 'gd-bpm-marquee';
    const achOf = (o, id) => {
      try {
        const e = o.appAchievementProgressCache.m_achievementProgress.mapCache.get(id);
        return e && e.total > 0 ? e : null;
      } catch (e) { return null; }
    };
    const renderMarquee = (o, app) => {
      if (!o || !app) { marquee.remove(); delete marquee.dataset.app; return; }
      const say = W().bpm;
      const min = app.minutes_playtime_forever || 0;
      // a game from outside Steam has no playtime Steam knows of: no "0 h" for it
      const timed = min > 0 || (app.rt_last_time_played && app.app_type !== SHORTCUT);
      const ach = achOf(o, app.appid);
      const cells = [];
      if (timed) cells.push([say.played, hours(min)]);
      cells.push([say.last, ago(app.rt_last_time_played)]);
      if (ach) cells.push([say.ach, `${ach.unlocked}/${ach.total}`, Math.round(ach.unlocked / ach.total * 100)]);
      marquee.innerHTML = cells.map(([k, v, pct]) =>
        `<div><small>${esc(k)}</small><b>${esc(v)}</b>${pct === undefined ? '' : `<i><u style="width: ${pct}%"></u></i>`}</div>`).join('');
      marquee.dataset.app = String(app.appid);
    };
    const placeMarquee = () => {
      const row = document.querySelector('.RecentGamesInnerContainer');
      if (!row || !marquee.dataset.app) { marquee.remove(); return; }
      if (marquee.parentElement !== row) row.appendChild(marquee);
    };
    const appRecord = (o, id) => {
      try { return o.appStore.GetAppOverviewByAppID(id) || o.appStore.allApps.find(a => a.appid === id) || null; }
      catch (e) { return null; }
    };

    /* the Steam menu and the Quick Access menu */
    // Each is a page of its own (MainMenu_uid…, QuickAccess_uid…) that Steam draws into this
    // window, and Millennium loads nothing into them: no style sheet, no script. This window can
    // reach them, though. Steam keeps a navigation tree for every part the controller can walk,
    // and a tree knows its window. So each of those pages is given css/bigpicture.css, by the
    // address this window loaded it from, a mark on <html> for the rules written for it
    // (data-gd-bpm-view="menu | quick | side"), and the colours in use here, as they change.
    // If a client update moves those trees, nothing is found and the menus stay Steam's own.
    const sideViews = () => {
      const found = new Map();
      try {
        for (const ctx of shared().SteamUIStore.WindowStore.m_Parent.m_GamepadNavigationManager.m_rgAllContexts) {
          for (const tree of ctx.m_rgGamepadNavigationTrees) {
            const w = tree.m_window;
            if (w && w !== window && w.document && !found.has(w)) found.set(w, String(tree.m_ID || ''));
          }
        }
      } catch (e) { /* no such trees in this client */ }
      return found;
    };
    const dressViews = on => {
      const sheet = [...document.querySelectorAll('link[rel=stylesheet]')].find(l => /\/css\/bigpicture\.css(\?|$)/.test(l.href));
      const mine = getComputedStyle(root);
      for (const [w, id] of sideViews()) {
        try {
          const d = w.document, r = d.documentElement;
          const link = d.getElementById('gd-bpm-sheet');
          if (!on || !sheet) {
            if (link) link.remove();
            r.removeAttribute('data-gd-bpm-view');
            continue;
          }
          if (!d.head) continue;
          if (!link) {
            const l = d.createElement('link');
            l.id = 'gd-bpm-sheet';
            l.rel = 'stylesheet';
            l.href = sheet.href;
            d.head.appendChild(l);
          }
          const kind = /MainNav/i.test(id) ? 'menu' : /QuickAccess/i.test(id) ? 'quick' : 'side';
          if (r.getAttribute('data-gd-bpm-view') !== kind) r.setAttribute('data-gd-bpm-view', kind);
          for (const name of ['--gd-bpm-accent', '--gd-bpm-accent-2', '--gd-bpm-cut']) {
            const v = mine.getPropertyValue(name).trim();
            if (r.style.getPropertyValue(name) !== v) { if (v) r.style.setProperty(name, v); else r.style.removeProperty(name); }
          }
        } catch (e) { /* a page being closed */ }
      }
    };
    let viewsDue = 0;

    /* one game at a time, after it is decoded */
    let want = null, timer = 0, token = 0, busy = 0, shownApp = null, minute = 0, where = '';
    let painted = null;   // what is on the layer: { src, id, shape }
    // Fetched and scaled down to 640 px off the main thread. Drawing the full decoded
    // 1920×620 hero into a canvas that is then read back pulled it off the GPU and held
    // a frame for 50–240 ms, right in the middle of Steam's cross-fade.
    // Custom art can be huge (animated PNGs of 10–75 MB here), so each picture is fetched
    // once and kept small: the last 16 of them, 640 px wide (about half a megabyte each).
    // One request per picture, however often it is asked for while it loads; and a request for a
    // game the carousel has already left is dropped instead of being read to the end for nothing.
    const small = new Map();     // address → picture
    const loading = new Map();   // address → { ctrl, promise }
    const shrink = async (src, opts, signal) => {
      const res = await fetch(src, { signal });
      if (!res.ok) throw new Error(String(res.status));
      return createImageBitmap(await res.blob(), opts);   // a 40-byte "missing" stub rejects here
    };
    const remember = (key, bmp) => {
      const had = small.get(key);
      if (had && had !== bmp) had.close();
      small.delete(key);
      small.set(key, bmp);
      while (small.size > 16) {
        const [oldKey, oldBmp] = small.entries().next().value;
        small.delete(oldKey);
        oldBmp.close();
      }
      return bmp;
    };
    const loadSmall = src => {
      if (small.has(src)) { const b = small.get(src); small.delete(src); small.set(src, b); return Promise.resolve(b); }
      let job = loading.get(src);
      if (!job) {
        const ctrl = new AbortController();
        job = { ctrl };
        job.promise = shrink(src, { resizeWidth: 640, resizeQuality: 'medium' }, ctrl.signal)
          .then(bmp => remember(src, bmp))
          .finally(() => { if (loading.get(src) === job) loading.delete(src); });
        loading.set(src, job);
      }
      return job.promise;
    };
    const dropOthers = src => { for (const [key, job] of loading) if (key !== src) job.ctrl.abort(); };
    const forget = () => {
      for (const job of loading.values()) job.ctrl.abort();
      for (const bmp of small.values()) bmp.close();
      small.clear();
    };
    const apply = async (src, id) => {
      const mine = ++token;
      dropOthers(src);
      let img;
      busy++;
      try { img = await loadSmall(src); } catch (e) { return; } finally { busy--; }
      if (mine !== token || !enabled()) return;
      painted = { src, id, shape: paintArt(img) };
      layer.classList.add('show');
      root.classList.add('gd-bpm-bg');
      // The game's colours: the pair its art gave on the desktop where there is one, so the two
      // modes agree (this picture is a smaller copy and can come out a different hue); worked
      // out here for a game the desktop has not seen.
      const known = id ? appAccents.get(String(id)) : null;
      const picked = accentLocked() ? null : known && known.length > 2 ? { accent: known[0], ink: known[1], second: known[2] } : accentFrom(img);
      if (picked) root.style.setProperty('--gd-bpm-accent', picked.accent);
      else root.style.removeProperty('--gd-bpm-accent');
      // a light accent (the one the desktop writes on in dark ink) is cut deeper, so the white
      // words Big Picture puts on filled surfaces still read
      if (picked && picked.ink && !/^#f{3,6}$/i.test(picked.ink)) root.style.setProperty('--gd-bpm-cut', '54%');
      else root.style.removeProperty('--gd-bpm-cut');
      if (picked && picked.second && twoTone()) root.style.setProperty('--gd-bpm-accent-2', picked.second);
      else root.style.removeProperty('--gd-bpm-accent-2');
      const o = shared();
      shownApp = o && id ? appRecord(o, id) : null;
      minute = Math.floor(Date.now() / 60000);
      renderMarquee(o, shownApp);
    };
    const schedule = (src, id) => {
      clearTimeout(timer);
      timer = setTimeout(() => { timer = 0; apply(src, id); }, 160);
    };

    const teardown = () => {
      clearTimeout(timer); timer = 0;
      token++;
      forget(); painted = null;
      marquee.remove(); layer.remove();
      delete marquee.dataset.app;
      root.classList.remove('gd-bpm-bg');
      root.removeAttribute('data-gd-bpm');
      root.style.removeProperty('--gd-bpm-accent');
      root.style.removeProperty('--gd-bpm-accent-2');
      root.style.removeProperty('--gd-bpm-cut');
      layer.classList.remove('show');
      want = null; shownApp = null; front = -1; where = '';
      planes.forEach(c => c.classList.remove('on'));
      dressViews(false);
    };

    const step = () => {
      if (document.hidden) return;   // Big Picture minimised, or behind a game: nothing to keep up with
      if (!enabled()) { if (want !== null || layer.isConnected) teardown(); return; }
      const frame = document.getElementById('GamepadUI_Full_Root');
      if (frame && layer.parentElement !== frame) frame.insertBefore(layer, frame.firstChild);
      if (--viewsDue <= 0) { viewsDue = 4; dressViews(true); }   // once a second
      // the screen changed shape (the window was resized, or moved to another monitor): the
      // picture on it is drawn again to fit, once nothing newer is on its way
      if (painted && !timer && !busy && shapeOf().join('x') !== painted.shape) schedule(painted.src, painted.id);
      const img = bgImage();
      // a game's page shows its own hero (.ImgSrc alone: Millennium gives a class its new name in
      // a script's selectors only where no tag stands before it, so img.ImgSrc found nothing)
      const hero = img ? null : [...document.querySelectorAll('.ImgContainer .ImgSrc')].find(i => /hero/.test(i.src));
      const now = img ? 'home' : hero ? 'game' : 'far';
      if (now !== where) { where = now; root.setAttribute('data-gd-bpm', now); }
      if (!img) {
        marquee.remove();
        if (hero && hero.src !== want) {
          want = hero.src;
          const m = /\/(?:customimages|assets|libraryhero)\/(\d+)[/_]/.exec(hero.src);
          schedule(hero.src, m ? Number(m[1]) : null);
        }
        return;
      }
      if (img.src !== want) { want = img.src; schedule(img.src, appOf(img)); return; }
      placeMarquee();
      // "N min ago" moves on by itself
      const minuteNow = Math.floor(Date.now() / 60000);
      if (shownApp && minuteNow !== minute) { minute = minuteNow; renderMarquee(shared(), shownApp); }
    };
    setInterval(() => { try { step(); } catch (e) { /* Big Picture extras are a bonus, never break it */ } }, 250);
    return;
  }

  // What the block shows can change underneath it — a game just played, custom
  // art set from the library — so it is rebuilt whenever that picture changes,
  // checked at most every couple of seconds.
  let homeChecked = 0;
  let homeSig = '';

  // Space taken in every mounted Steam library folder: games, DLC, workshop
  // items, shader caches and staged updates — the parts Settings → Storage lists.
  // Steam answers asynchronously, so the header keeps the last answer and asks
  // again once a minute, or at once when something is installed or removed.
  let diskBytes = null;
  let diskDrives = 0;   // library folders that actually hold something
  let diskAsked = 0;
  let diskFor = -1;

  const askDisk = (o, installedCount) => {
    const now = Date.now();
    if (installedCount === diskFor && now - diskAsked < 60000) return;
    diskFor = installedCount;
    diskAsked = now;
    try {
      o.SteamClient.InstallFolder.GetInstallFolders().then(folders => {
        const mounted = folders.filter(f => f && f.bIsMounted !== false);
        diskBytes = mounted.reduce((sum, f) => {
          const parts = [f.nAppSize, f.nDLCSize, f.nWorkshopSize, f.nShaderSize, f.nStagedSize].map(Number);
          return sum + (parts.every(Number.isFinite) ? parts.reduce((a, b) => a + b, 0) : Number(f.nUsedSize) || 0);
        }, 0);
        diskDrives = mounted.filter(f => Number(f.nUsedSize) > 0).length;
        homeChecked = 0;   // show it on the next pass
      }).catch(() => {});
    } catch (e) { /* a client without this call: the per-app sizes stand in */ }
  };

  // Which numbers the header shows: the switches «Home number: …» (css/options/stat-*.css).
  // Option files load before css/steam.css, so a default written there would always win.
  // Hence no defaults in CSS at all: a number that is on by default stays on unless its
  // variable says "off", and one that is off by default needs "on".
  const STATS = [
    ['games', 'games', true],
    ['hours', 'hours', true],
    ['twoWeeks', 'two-weeks', false],
    ['unplayed', 'unplayed', false],
    ['perfect', 'perfect', false],
    ['disk', 'disk', true],
  ];
  const statsShown = () => {
    const css = getComputedStyle(root);
    const says = name => css.getPropertyValue(`--gd-stat-${name}`).trim();
    return {
      list: STATS.filter(([, name, byDefault]) => (byDefault ? says(name) !== 'off' : says(name) === 'on')).map(([key]) => key),
      sub: says('sub') === 'on',
    };
  };

  // Achievement progress as Steam caches it for the library: an entry for every game it
  // has looked at, which covers the ones ever started. A game counts as perfect when all
  // of its achievements are unlocked; `average` is over the games with at least one.
  // Null when the client has no such cache.
  const achievements = (o, games) => {
    try {
      const mine = new Set(games.map(a => a.appid));
      let perfect = 0, started = 0, percent = 0;
      for (const [id, e] of o.appAchievementProgressCache.m_achievementProgress.mapCache) {
        if (!e || !(e.total > 0) || !mine.has(Number(id))) continue;
        if (e.all_unlocked) perfect++;
        if (e.unlocked > 0) { started++; percent += Number(e.percentage) || 0; }
      }
      return { perfect, average: started ? Math.round(percent / started) : 0 };
    } catch (e) { return null; }
  };

  // That cache goes stale on its own. Steam renews an entry only when something asks about
  // a game played since it was cached, and never for a game that got new achievements with
  // a DLC: two such games stayed "perfect" here for a month. So while the number is on,
  // the header keeps the cache current itself, through Steam's own queue (one batched
  // request for everything queued). A played game is asked about when it has no entry,
  // when it was played after the entry was made (Steam's own test), or when the entry is
  // older than a day. A hundred games at a time, the next hundred once Steam has its
  // answer, and no game more often than every six hours whatever comes back.
  const ACH_MAX_AGE = 24 * 3600;       // seconds, like cache_time
  const ACH_ASK_GAP = 6 * 3600 * 1000;
  const ACH_BATCH = 100;
  const achAsked = new Map();          // appid → when it was last asked about
  let achSent = 0;
  const renewAchievements = (o, games) => {
    try {
      const cache = o.appAchievementProgressCache;
      const now = Date.now();
      const waiting = cache.m_mapQueuedCacheMisses ? cache.m_mapQueuedCacheMisses.size : 0;
      if (waiting && now - achSent < 60000) return;   // a minute without an answer: stop waiting for it
      const known = (cache.m_achievementProgress && cache.m_achievementProgress.mapCache) || new Map();
      let room = ACH_BATCH;
      for (const a of games) {
        if (a.app_type === SHORTCUT) continue;   // nothing to ask Steam about a game from outside it
        if (!(a.minutes_playtime_forever > 0) || now - (achAsked.get(a.appid) || 0) < ACH_ASK_GAP) continue;
        const e = known.get(a.appid);
        if (e && a.rt_last_time_played <= e.cache_time && now / 1000 - e.cache_time < ACH_MAX_AGE) continue;
        achAsked.set(a.appid, now);
        cache.QueueCacheUpdate(a.appid);
        achSent = now;
        if (!--room) break;
      }
    } catch (e) { /* no such cache in this client: the number shows a dash */ }
  };

  // One game's entry in that cache, for the Continue card (switch «Continue card: achievements»,
  // css/options/cont-ach-on.css). Null for a game with no achievements, or none known yet.
  const achievementsOf = (o, app) => {
    try {
      const e = o.appAchievementProgressCache.m_achievementProgress.mapCache.get(app.appid);
      return e && e.total > 0 ? e : null;
    } catch (e) { return null; }
  };

  // "· 1.4 h in two weeks" for the Continue card. Nothing when it would say zero or only
  // repeat the total next to it.
  const twoWeeksOf = app => {
    const recent = app.minutes_playtime_last_two_weeks || 0;
    return recent > 0 && recent < (app.minutes_playtime_forever || 0) ? ` · ${hoursOf(recent)} ${W().inTwoWeeks}` : '';
  };

  // The Continue button follows its game the way the button on the game's own page does:
  // Play, Cancel while Steam is starting it, Stop while it runs (#11), Install when the game
  // is not on this machine (it can be, with «Home games → Whole library»). Steam keeps the
  // state per client; the numbers are its EDisplayStatus.
  const LAUNCHING = 1, RUNNING = 4, TERMINATING = 36;
  const playState = app => {
    let status;
    try {
      const local = app.local_per_client_data;
      status = local && local.display_status !== undefined ? local.display_status : app.display_status;
    } catch (e) { /* an overview without it: Play */ }
    return status === LAUNCHING ? 'cancel' : status === RUNNING || status === TERMINATING ? 'stop'
      : isInstalled(app) ? 'play' : 'install';
  };
  const PLAY_ICONS = {
    play: '<path fill="currentColor" d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.9-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z"/>',
    cross: '<path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" d="M6.5 6.5l11 11m0-11l-11 11"/>',
    install: '<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5.5 19.5h13"/>',
  };
  const paintPlay = (button, state) => {
    if (button.dataset.state === state) return;
    button.dataset.state = state;
    // "Play: Haste": the word alone says nothing of which game to someone who hears the button
    if (button.dataset.name) button.setAttribute('aria-label', `${W()[state] || ''}: ${button.dataset.name}`);
    button.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${PLAY_ICONS[state] || PLAY_ICONS.cross}</svg>${W()[state]}`;
  };
  // The header is rebuilt only when what it shows changes, and that would redraw the art
  // too. A game starting or stopping changes the button alone, so it is repainted in place.
  const syncPlay = () => {
    const button = document.querySelector('.gd-continue .gd-play');
    const o = shared();
    if (!button || !o) return;
    try {
      const app = o.appStore.GetAppOverviewByAppID(Number(button.closest('.gd-continue').dataset.app));
      if (app) paintPlay(button, playState(app));
    } catch (e) { /* the button stays as it is */ }
  };

  /* ── the recent row: a look at the game under the pointer ── */

  // Switch «Recently played: preview» (on by default; css/options/recent-preview-off.css turns it
  // off), an idea from #13.
  // Nothing is asked for until a cover has been pointed at for a moment. Then the game's hero
  // art goes up at once, and over it, in turn: the user's own screenshots of that game, newest
  // first (Steam's list of them, read once), and the store's (its small versions, asked once
  // per game). The card sits on <body>: the pane the home is in clips anything fixed inside it.
  const SHOT_EVERY = 3500;
  const storeShots = new Map();   // appid → promise of addresses
  const storeShotsOf = appid => {
    if (!storeShots.has(appid)) {
      storeShots.set(appid, fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&filters=screenshots`)
        .then(r => r.json())
        .then(j => ((j && j[appid] && j[appid].data && j[appid].data.screenshots) || [])
          .map(s => s && s.path_thumbnail).filter(u => /^https:\/\//.test(u || '')).slice(0, 8))
        .catch(() => { storeShots.delete(appid); return []; }));
    }
    return storeShots.get(appid);
  };
  let ownShots = null;            // promise of every local screenshot's record
  const ownShotsOf = (o, app) => {
    if (!ownShots) {
      try {
        const api = o.SteamClient.Screenshots;
        ownShots = api.GetAllAppsLocalScreenshotsCount()
          .then(n => (n > 0 ? api.GetAllAppsLocalScreenshotsRange(0, n - 1) : []))
          .catch(() => { ownShots = null; return []; });
      } catch (e) { return Promise.resolve([]); }
    }
    const ids = new Set([String(app.appid), gameIdOf(app)]);
    return ownShots.then(all => (Array.isArray(all) ? all : [])
      .filter(s => s && ids.has(String(s.strGameID)) && s.strUrl)
      .sort((a, b) => (b.nCreated || 0) - (a.nCreated || 0))
      .slice(0, 4).map(s => '/' + String(s.strUrl).replace(/^\/+/, '')));
  };

  let peek = null;                // the card of the home that is on screen, and how to put it away
  const dropPeek = () => { if (peek) { peek.hide(); peek.card.remove(); peek = null; } };
  addEventListener('scroll', () => peek && peek.hide(), true);
  const wirePeek = (o, block, shelf) => {
    const card = document.createElement('div');
    card.className = 'gd-peek';
    card.hidden = true;
    card.setAttribute('aria-hidden', 'true');   // it shows what the cover's own name already says
    card.innerHTML = '<img alt=""><div><strong></strong><span></span></div>';
    const img = card.querySelector('img'), title = card.querySelector('strong'), line = card.querySelector('span');
    let wait = 0, turn = 0, shown = null;
    const hide = () => { clearTimeout(wait); clearTimeout(turn); shown = null; card.hidden = true; };
    const show = cap => {
      const app = shelf.find(a => String(a.appid) === cap.dataset.app);
      if (!app) return;
      shown = app.appid;
      title.textContent = app.display_name;
      line.textContent = playedOf(app);
      img.onerror = null;
      img.removeAttribute('src');
      const at = cap.getBoundingClientRect();
      card.hidden = false;
      const w = card.offsetWidth, h = card.offsetHeight;
      card.style.left = `${Math.max(12, Math.min(innerWidth - w - 12, at.left + at.width / 2 - w / 2))}px`;
      // under the cover while there is room: over it, the card would hide the Continue card's button
      card.style.top = `${at.bottom + 12 + h <= innerHeight - 12 ? at.bottom + 12 : Math.max(12, at.top - h - 12)}px`;
      detailsReady(o, app).promise.then(() => { if (shown === app.appid && !img.getAttribute('src')) chain(img, artFor(o, app).hero); });
      // the store knows nothing of a game from outside Steam; its screenshots carry its long id
      Promise.all([ownShotsOf(o, app), app.app_type === SHORTCUT ? [] : storeShotsOf(app.appid)]).then(([own, store]) => {
        const urls = [...own, ...store];
        let i = 0;
        const next = () => {
          if (shown !== app.appid || !urls.length) return;
          const url = urls[i % urls.length];
          const probe = new Image();
          probe.onload = () => {
            if (shown !== app.appid) return;
            img.onerror = null;
            img.src = url;
            i++;
            if (urls.length > 1) turn = setTimeout(next, SHOT_EVERY);
          };
          probe.onerror = () => { urls.splice(i % urls.length, 1); next(); };
          probe.src = url;
        };
        next();
      });
    };
    block.addEventListener('pointerover', e => {
      const cap = e.target.closest('.gd-cap');
      if (!cap || cap.contains(e.relatedTarget)) return;
      clearTimeout(wait);
      wait = setTimeout(() => { if (cap.isConnected) show(cap); }, 350);
    });
    block.addEventListener('pointerout', e => {
      const cap = e.target.closest('.gd-cap');
      if (cap && !cap.contains(e.relatedTarget)) hide();
    });
    block.addEventListener('pointerdown', hide);
    // The same look for the keyboard: the cover Tab has landed on shows its card after the same
    // moment, and Escape or moving on puts it away. Only the keyboard's focus counts
    // (:focus-visible): a click focuses the cover as well, on its way to the game's page.
    block.addEventListener('focusin', e => {
      const cap = e.target.closest('.gd-cap');
      if (!cap || !cap.matches(':focus-visible')) return;
      clearTimeout(wait);
      wait = setTimeout(() => { if (cap.isConnected && document.activeElement === cap) show(cap); }, 350);
    });
    block.addEventListener('focusout', e => { if (e.target.closest('.gd-cap')) hide(); });
    block.addEventListener('keydown', e => { if (e.key === 'Escape' && !card.hidden) hide(); });
    document.body.appendChild(card);
    peek = { card, hide };
  };

  /* ── every game's own colours ── */

  // gd-app-accents holds the pair each game's art gave the last time its page was open. The
  // home's two weeks in colour and the game list use them for games that are not the open one;
  // a game not seen yet has them worked out here, once, from its hero.
  const learning = new Map();   // appid → who waits for its colours
  // known: looked at, even if its art had no colour to give. A pair kept before the two-tone
  // accent has no second colour and is worked out again.
  const coloursKnown = id => { const v = appAccents.get(id); return appAccents.has(id) && (!v || v.length > 2); };
  const learnColours = (o, app, done) => {
    const id = String(app.appid);
    if (coloursKnown(id)) { done(appAccents.get(id)); return; }
    if (learning.has(id)) { learning.get(id).push(done); return; }
    learning.set(id, [done]);
    const tell = pair => { for (const fn of learning.get(id) || []) fn(pair); learning.delete(id); };
    detailsReady(o, app).promise.then(() => {
      const urls = artFor(o, app).hero;
      const attempt = i => {
        if (i >= urls.length) { tell(null); return; }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => { keepAppAccent(id, accentFrom(img)); tell(appAccents.get(id)); };
        img.onerror = () => attempt(i + 1);
        img.src = new URL(urls[i], location.href).href;
      };
      attempt(0);
    });
  };

  // The game list: the row under the pointer is washed in the colours of its own game
  // (css/steam.css, [data-gd-own]). A game not seen yet is learned once the pointer has rested on
  // it for a quarter of a second, so sweeping down the list asks for nothing. One listener on the
  // document: the list is virtual, its rows are reused for other games, and a row is dressed
  // again each time the pointer comes onto it. «Accent colour → Fixed» keeps its one colour here.
  let ownWait = 0;
  addEventListener('pointerover', e => {
    const entry = e.target.closest && e.target.closest('.GameListEntryContainer');
    const cell = entry && entry.closest('[role=gridcell]');
    if (!cell) return;
    clearTimeout(ownWait);
    const idOf = () => {
      const img = entry.querySelector('.GameIcon img');
      return (img && (/\/assets\/(\d+)\//.exec(img.getAttribute('src') || '') || [])[1]) || '';
    };
    const id = idOf();
    const dress = pair => {
      if (pair && !accentLocked()) {
        cell.style.setProperty('--gd-own', pair[0]);
        cell.style.setProperty('--gd-own-2', (twoTone() && pair[2]) || pair[0]);
        cell.setAttribute('data-gd-own', '');
      } else {
        cell.removeAttribute('data-gd-own');
      }
    };
    dress(id ? appAccents.get(id) : null);
    if (!id || coloursKnown(id)) return;
    ownWait = setTimeout(() => {
      const o = shared();
      let app = null;
      try { app = o && o.appStore.GetAppOverviewByAppID(Number(id)); } catch (err) { /* the row stays plain */ }
      if (app) learnColours(o, app, pair => { if (idOf() === id) dress(pair); });
    }, 250);
  }, { passive: true });

  const buildHome = () => {
    const o = shared();
    const host = document.querySelector('.LibraryHome');
    if (!o || !host) { dropPeek(); return; }
    // switch «Library home → Steam» (css/options/home-steam.css)
    if (getComputedStyle(root).getPropertyValue('--gd-home').trim() === 'steam') {
      host.querySelectorAll('.gd-home').forEach(b => b.remove());
      dropPeek();
      homeSig = '';
      return;
    }
    const anchor = host.closest(':is(.Body, .xOfwJtO8ewM-).InnerContainer') || host.parentElement || host;
    const existing = anchor.querySelector(':scope > .gd-home');
    if (existing && anchor.firstElementChild !== existing) anchor.insertBefore(existing, anchor.firstElementChild);

    const now = Date.now();
    if (existing && now - homeChecked < 2500) return;
    // Nobody is looking (Steam minimised or in the tray, or a web page up, which keeps the library
    // mounted underneath): the library is not counted again until someone is.
    if (existing && (document.hidden || onWebPage())) return;
    homeChecked = now;

    const apps = installedApps(o);
    const games = libraryGames(o);
    const last = lastPlayed(o);   // null when nothing the home may show has been played yet
    if (!games.length && !apps.length) return;

    // switch «Recently played shelf» (css/options/recent-hide.css). Up to eleven games; the row
    // itself shows as many of them as fit across it (css/steam.css).
    const rowOff = getComputedStyle(root).getPropertyValue('--gd-recent').trim() === 'off';
    const shelf = !last || rowOff ? [] : homeApps(o).filter(a => a.rt_last_time_played && playable(a) && a.appid !== last.appid)
      .sort((a, b) => b.rt_last_time_played - a.rt_last_time_played)
      .slice(0, 11);
    const peeking = getComputedStyle(root).getPropertyValue('--gd-recent-preview').trim() !== 'off';
    // switch «Continue card: achievements»: the card keeps that one entry of Steam's cache current
    const wantAch = !!last && getComputedStyle(root).getPropertyValue('--gd-cont-ach').trim() === 'on';
    if (wantAch) renewAchievements(o, [last]);
    const lastAch = wantAch ? achievementsOf(o, last) : null;
    const minutes = games.reduce((s, a) => s + (a.minutes_playtime_forever || 0), 0);
    askDisk(o, apps.length);
    // until Steam answers, the installed apps' own sizes (no workshop items or shaders)
    const bytes = diskBytes !== null ? diskBytes : apps.reduce((s, a) => s + Number(a.size_on_disk || 0), 0);
    // 2^30, like Steam's own Storage page, which also calls the unit GB
    const gigs = Math.round(bytes / 2 ** 30);
    const name = (document.querySelector('.SuperNav .MenuButton span') || {}).textContent || '';

    // every number the header can show, with the small line that may go under it
    const shown = statsShown();
    const installed = new Set(apps.map(a => a.appid));
    const played = games.filter(wasPlayed).length;
    const recent = games.filter(a => a.minutes_playtime_last_two_weeks > 0);
    // switch «Home: two weeks in colour» (css/options/fortnight-off.css): the games of the last
    // fortnight, most played first. One game alone makes no picture.
    const fortnight = getComputedStyle(root).getPropertyValue('--gd-fortnight').trim() === 'off' || recent.length < 2 ? []
      : recent.slice().sort((a, b) => b.minutes_playtime_last_two_weeks - a.minutes_playtime_last_two_weeks).slice(0, 14);
    if (shown.list.includes('perfect')) renewAchievements(o, games);
    const ach = shown.list.includes('perfect') ? achievements(o, games) : null;
    const numbers = {
      games: [games.length, () => W().sub.games(games.filter(a => installed.has(a.appid)).length)],
      hours: [Math.round(minutes / 60), () => W().sub.inGames(played)],
      twoWeeks: [Math.round(recent.reduce((s, a) => s + a.minutes_playtime_last_two_weeks, 0) / 60), () => W().sub.inGames(recent.length)],
      unplayed: [games.length - played, () => W().sub.share(games.length ? Math.round((games.length - played) / games.length * 100) : 0)],
      perfect: [ach ? ach.perfect : '–', () => (ach ? W().sub.average(ach.average) : '')],
      disk: [gigs, () => (diskDrives ? W().sub.drives(diskDrives) : '')],
    };
    const stats = shown.list.map(key => ({ label: W()[key], value: numbers[key][0], sub: shown.sub ? numbers[key][1]() : '' }));

    const sig = [locale(), new Date().getHours(), name, ...stats.map(s => `${s.label}=${s.value}/${s.sub}`),
      ...(last ? [last.rt_last_time_played, last.minutes_playtime_forever, last.minutes_playtime_last_two_weeks || 0] : []),
      lastAch ? `${lastAch.unlocked}/${lastAch.total}` : '',
      ...fortnight.map(a => `${a.appid}~${a.minutes_playtime_last_two_weeks}`),
      ...(last ? [last, ...shelf] : []).map(a => `${a.appid}:${a.rt_custom_image_mtime || 0}`)].join('|');
    if (existing && sig === homeSig) return;
    homeSig = sig;
    dropPeek();

    const block = document.createElement('div');
    block.className = 'gd-home';
    block.innerHTML = `
      <div class="gd-top">
        <div class="gd-hello">
          <small>${W().hello(new Date().getHours())}</small>
          <strong>${esc(name)}</strong>
        </div>
        ${!stats.length ? '' : `<div class="gd-stats">${stats.map(s => `
          <div><small>${s.label}</small><b class="gd-num">${s.value}</b>${s.sub ? `<i>${esc(s.sub)}</i>` : ''}</div>`).join('')}
        </div>`}
      </div>${!fortnight.length ? '' : `
      <div class="gd-fortnight">
        <div class="gd-fortnight-bar" role="group" aria-label="${esc(W().twoWeeks)}">${fortnight.map(a => `
          <button data-app="${a.appid}" style="flex-grow: ${a.minutes_playtime_last_two_weeks}" aria-label="${esc(`${a.display_name}, ${hoursOf(a.minutes_playtime_last_two_weeks)}`)}"></button>`).join('')}
        </div>
        <div class="gd-fortnight-note"></div>
      </div>`}${!last ? '' : `
      <div class="gd-continue" data-app="${last.appid}" tabindex="0" role="link" aria-label="${esc(last.display_name)}">
        <img class="gd-cont-art" alt="">
        <div class="gd-cont-body">
          <small>${W().cont}</small>
          <img class="gd-cont-logo" alt="">
          <span class="gd-cont-name">${esc(last.display_name)}</span>
          <div class="gd-cont-meta">${relDay(last.rt_last_time_played)}, ${clock.format(new Date(last.rt_last_time_played * 1000))}${
            playedOf(last) ? ` · ${playedOf(last)}` : ''}</div>${!lastAch ? '' : `
          <div class="gd-cont-ach"><i><b style="width: ${Math.round(lastAch.unlocked / lastAch.total * 100)}%"></b></i>${esc(W().ach(lastAch.unlocked, lastAch.total))}</div>`}
          <button class="gd-play" data-game="${esc(gameIdOf(last))}" data-name="${esc(last.display_name)}"></button>
        </div>
      </div>${!shelf.length ? '' : `
      <h4 class="gd-label">${W().recent}</h4>
      <div class="gd-shelf">
        ${shelf.map(a => `
          <button class="gd-cap" data-app="${a.appid}" aria-label="${esc(`${a.display_name}, ${relDay(a.rt_last_time_played)}`)}"${peeking ? '' : ` title="${esc(a.display_name)}"`}>
            <img alt="">
            <span>${relDay(a.rt_last_time_played)}</span>
          </button>`).join('')}
      </div>`}`}`;

    if (last) {
      paintPlay(block.querySelector('.gd-play'), playState(last));
      const hero = block.querySelector('.gd-cont-art');
      const logo = block.querySelector('.gd-cont-logo');
      const title = block.querySelector('.gd-cont-name');
      logo.addEventListener('load', () => title.remove(), { once: true });
      // both pictures wait until Steam knows where this game keeps its files
      detailsReady(o, last).promise.then(() => {
        const art = artFor(o, last);
        chain(hero, art.hero, () => hero.remove());
        // the logo is optional; the game's name stands in when there is none
        chain(logo, art.logo, () => { logo.remove(); title.classList.add('on'); });
      });
    }

    // a game with no cover at all gets its name on a plain tile
    block.querySelectorAll('.gd-cap').forEach((cap, i) => {
      const img = cap.querySelector('img');
      chain(img, artFor(o, shelf[i]).portrait, () => {
        const tile = document.createElement('span');
        tile.className = 'gd-cap-text';
        tile.textContent = shelf[i].display_name;
        img.replaceWith(tile);
      });
    });

    // two weeks in colour: each segment in its game's colours, and the line under the bar says
    // what the whole is, or which game is under the pointer (or has the keyboard's focus)
    const bar = block.querySelector('.gd-fortnight-bar');
    if (bar) {
      const note = block.querySelector('.gd-fortnight-note');
      const total = fortnight.reduce((s, a) => s + a.minutes_playtime_last_two_weeks, 0);
      const whole = () => { note.textContent = `${hoursOf(total)} ${W().inTwoWeeks} · ${W().sub.inGames(fortnight.length)}`; };
      const one = a => { note.innerHTML = `<b>${esc(a.display_name)}</b> · ${hoursOf(a.minutes_playtime_last_two_weeks)}`; };
      [...bar.children].forEach((seg, i) => {
        learnColours(o, fortnight[i], pair => {
          if (!pair) return;
          seg.style.setProperty('--gd-own', pair[0]);
          seg.style.setProperty('--gd-own-2', (twoTone() && pair[2]) || pair[0]);
        });
        seg.addEventListener('pointerenter', () => one(fortnight[i]));
        seg.addEventListener('focus', () => one(fortnight[i]));
      });
      bar.addEventListener('pointerleave', whole);
      bar.addEventListener('focusout', whole);
      whole();
    }

    block.addEventListener('click', e => {
      const play = e.target.closest('.gd-play');
      if (play) {
        e.stopPropagation();
        const id = play.dataset.game;
        if (!id) { console.warn('[Glass Dusk] немає ідентифікатора гри для запуску'); return; }
        try {
          if (play.dataset.state === 'stop') o.SteamClient.Apps.TerminateApp(id, false);
          else if (play.dataset.state === 'cancel') o.SteamClient.Apps.CancelLaunch(id);
          else if (play.dataset.state === 'install') o.SteamClient.URL.ExecuteSteamURL('steam://install/' + play.closest('.gd-continue').dataset.app);
          else o.SteamClient.Apps.RunGame(id, '', -1, 100);
        } catch (err) { console.warn('[Glass Dusk] кнопка гри не спрацювала', err); }
        return;
      }
      const card = e.target.closest('[data-app]');
      if (card) {
        try { o.SteamClient.URL.ExecuteSteamURL('steam://nav/games/details/' + card.dataset.app); } catch (err) { /* ignore */ }
      }
    });

    // The Continue card is a link in all but its tag (the Play button inside it is a control of
    // its own): Enter or Space on the card opens the game's page, as a click on it does.
    block.addEventListener('keydown', e => {
      if (e.target.classList.contains('gd-continue') && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        e.target.click();
      }
    });

    // a rebuild must not take the keyboard's place away: what had the focus has it again
    const focused = existing && existing.contains(document.activeElement) ? document.activeElement : null;
    const again = !focused ? '' : focused.classList.contains('gd-play') ? '.gd-play'
      : !focused.dataset.app ? '' : focused.parentElement.classList.contains('gd-fortnight-bar')
        ? `.gd-fortnight-bar button[data-app="${focused.dataset.app}"]` : `.${focused.classList[0]}[data-app="${focused.dataset.app}"]`;
    if (existing) existing.replaceWith(block);
    else anchor.insertBefore(block, anchor.firstElementChild);
    if (peeking && shelf.length) wirePeek(o, block, shelf);
    const same = again && block.querySelector(again);
    if (same) same.focus({ preventScroll: true });
    state.home++;
  };

  /* ═════════════ the divider beside a game list on the right ═════════════ */

  // Steam sizes the list from the list's own left edge to the pointer. That holds while the
  // list is on the left; on the right (the theme's default) the edge under the pointer is the
  // one that moves, so the list snapped to its narrowest and would not come back (#13).
  // While that divider is held, Steam is handed a pointer position that yields the width the
  // real pointer asks for. The width stays Steam's own setting, kept across restarts.
  let held = null;
  const steered = new WeakSet();
  const steer = e => {
    if (!held || steered.has(e)) return;
    const list = held.layout.querySelector(':scope > .LeftListSizableContainer');
    if (!list || (e.type === 'mousemove' && !e.buttons)) { held = null; return; }
    e.stopImmediatePropagation();
    const width = held.layout.getBoundingClientRect().right - (e.clientX - held.grab);
    const told = new MouseEvent(e.type, { bubbles: true, cancelable: true, view: window,
      clientX: list.getBoundingClientRect().left + width, clientY: e.clientY,
      screenX: e.screenX, screenY: e.screenY, button: e.button, buttons: e.buttons });
    steered.add(told);
    e.target.dispatchEvent(told);
    if (e.type === 'mouseup') held = null;
  };
  addEventListener('mousedown', e => {
    const divider = e.button === 0 && e.target.closest ? e.target.closest('.LibraryWindowDivider') : null;
    const layout = divider && divider.parentElement;
    const list = layout && layout.querySelector(':scope > .LeftListSizableContainer');
    if (list && getComputedStyle(layout).flexDirection === 'row-reverse') {
      held = { layout, grab: e.clientX - list.getBoundingClientRect().left };
    }
  }, true);
  addEventListener('mousemove', steer, true);
  addEventListener('mouseup', steer, true);

  /* ═════════════ the game list beside the store ═════════════ */

  // Switch «Store: game list» (css/options/storelist-*.css → --gd-store-list): Steam's own game
  // list stays beside the web pages of the main window (store, community) — pinned, coming out
  // when pointed at, or as a rail of the last games' covers that opens into it (#17). Steam
  // hides the library under .LocalContentContainer with an inline display: none and keeps it
  // mounted once it has been shown; css/steam.css brings the list back as a layer, and the page,
  // a separate view that takes its bounds from .BrowserWrapper, narrows beside it.
  // Marks on <html>: gd-sl-<mode>, gd-on-web while a web page is shown, gd-sl-open while the
  // list is out (On hover, Rail). --gd-list-w is the list's width, which stays Steam's setting.
  const SL_MODES = ['pinned', 'hover', 'rail'];
  let slMode = '', slPrimed = false, slTimer = 0, slWatched = null, slWatchedWeb = null;
  const slRailKept = () => { try { return localStorage.getItem('gd-sl-rail-open') === '1'; } catch (e) { return false; } };
  const slSetOpen = (open, delay) => {
    clearTimeout(slTimer);
    slTimer = setTimeout(() => {
      root.classList.toggle('gd-sl-open', open);
      if (slMode === 'rail') { try { localStorage.setItem('gd-sl-rail-open', open ? '1' : '0'); } catch (e) { /* not kept */ } }
    }, delay || 0);
  };
  // On hover: out after a moment over the list, back in when the pointer leaves for the page.
  // A menu keeps the list out while it is out, but no menu brings it out: the main window has
  // menus of its own away from the list, as on Millennium's settings page (#19). The page is not
  // part of this document, so leaving for it shows as a pointerout with nowhere to go.
  const slInside = el => !!(el && el.closest && (el.closest('.LeftListSizableContainer') ||
    (root.classList.contains('gd-sl-open') && el.closest('.contextMenu, .DropDown'))));
  addEventListener('pointerover', e => {
    if (slMode === 'hover' && root.classList.contains('gd-on-web') && slInside(e.target)) slSetOpen(true, 120);
  }, true);
  addEventListener('pointerout', e => {
    if (slMode === 'hover' && root.classList.contains('gd-on-web') && slInside(e.target) && !slInside(e.relatedTarget)) slSetOpen(false, 200);
  }, true);
  // The list is only there once the library has been shown in this session. When Steam starts
  // on a web page, the library is visited for a moment and the page comes straight back. Steam
  // unloads the page for that visit (its place in the page's history goes to a blank stand-in)
  // and loads it again on the way back, as it does whenever you switch Library → Store; going
  // back before the stand-in is in left the page blank, so the return waits for it.
  const slPrime = () => {
    if (slPrimed) return;
    let o = null, h = null;
    try { o = shared(); h = o.SteamUIStore.WindowStore.MainWindowInstance.m_history; } catch (e) { return; }
    // only once the window is really on a web page (at start it is still on /init)
    if (!h || !/^\/browser/.test(h.location.pathname)) return;
    const m = o.MainWindowBrowserManager;
    const url = m && m.m_URL;
    // and once the page itself is in: at start Steam shows a blank one first, and coming back
    // to that would leave the window empty
    if (m && (!url || /^data:/.test(url))) return;
    slPrimed = true;
    const t0 = Date.now();
    h.push('/library/home');
    const back = () => {
      const ready = document.querySelector('.LeftListSizableContainer') && (!m || /^data:/.test(m.m_URL || ''));
      if (!ready && Date.now() - t0 < 6000) { setTimeout(back, 100); return; }
      setTimeout(() => {
        h.goBack();
        setTimeout(() => {
          try {
            // no "forward" to that visit: Steam's arrow would offer it
            const e = h.entries;
            if (Array.isArray(e) && e.length === h.index + 2 && /^\/library\/home/.test(e[e.length - 1].pathname)) { e.splice(h.index + 1); h.length = e.length; }
            // and if the page did not come back, it is opened again
            if (m && url && /^data:/.test(m.m_URL || '')) m.ShowURL(url);
          } catch (err) { /* the page is a click away */ }
        }, 1500);
      }, 300);
    };
    setTimeout(back, 100);
  };
  const slRail = o => {
    const frame = document.querySelector('.ContentFrame');
    if (!frame) return;
    let rail = document.getElementById('gd-rail');
    if (!rail) {
      rail = document.createElement('div');
      rail.id = 'gd-rail';
      rail.innerHTML = '<button class="gd-rail-open"><svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M14.5 6l-6 6 6 6"/></svg></button><div class="gd-rail-caps"></div>';
      const close = document.createElement('button');
      close.id = 'gd-rail-close';
      close.innerHTML = '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M9.5 6l6 6-6 6"/></svg>';
      rail.addEventListener('click', e => {
        if (e.target.closest('.gd-rail-open')) { slSetOpen(true); return; }
        const cap = e.target.closest('.gd-rail-cap');
        if (cap) { try { shared().SteamUIStore.Navigate('/library/app/' + cap.dataset.app); } catch (err) { /* stays */ } }
      });
      close.addEventListener('click', () => slSetOpen(false));
      rail.close = close;
    }
    for (const [button, say] of [[rail.querySelector('.gd-rail-open'), W().slOpen], [rail.close, W().slClose]]) {
      if (button.title !== say) { button.title = say; button.setAttribute('aria-label', say); }
    }
    if (rail.parentElement !== frame) frame.appendChild(rail);
    if (rail.close.parentElement !== frame) frame.appendChild(rail.close);
    const hidden = hiddenIn(o);
    const games = o.appStore.allApps.filter(a => playable(a) && a.rt_last_time_played && a.visible_in_game_list !== false && !hidden(a.appid))
      .sort((a, b) => b.rt_last_time_played - a.rt_last_time_played).slice(0, 14);
    const sig = games.map(a => `${a.appid}:${a.rt_custom_image_mtime || 0}`).join('|');
    // kept on the rail itself: Steam may throw it out with the frame's content, and a new one is empty
    if (sig === rail.dataset.sig) return;
    rail.dataset.sig = sig;
    const caps = rail.querySelector('.gd-rail-caps');
    caps.innerHTML = games.map(a => `<button class="gd-rail-cap" data-app="${a.appid}" title="${esc(a.display_name)}" aria-label="${esc(a.display_name)}"><img alt=""></button>`).join('');
    caps.querySelectorAll('.gd-rail-cap').forEach((cap, i) => {
      const img = cap.querySelector('img');
      chain(img, artFor(o, games[i]).portrait, () => {
        const tile = document.createElement('span');
        tile.textContent = games[i].display_name;
        img.replaceWith(tile);
      });
    });
  };
  const storeList = () => {
    const want = getComputedStyle(root).getPropertyValue('--gd-store-list').trim();
    const mode = SL_MODES.includes(want) ? want : '';
    if (mode !== slMode) {
      for (const m of SL_MODES) root.classList.toggle('gd-sl-' + m, m === mode);
      slMode = mode;
      root.classList.toggle('gd-sl-open', mode === 'rail' && slRailKept());
    }
    const lc = document.querySelector('.LocalContentContainer');
    const web = document.querySelector('.BrowserWrapper');
    // a web page in the main window: Steam hides the library and shows the web view; watch both
    // come and go. Pages of the client's own with the library hidden, such as Millennium's
    // settings, hide the web view too: they are not drawn to make room, so the list stays off
    // them (#19).
    const follow = el => new MutationObserver(() => soon()).observe(el, { attributes: true, attributeFilter: ['style'] });
    if (lc && lc !== slWatched) { slWatched = lc; follow(lc); }
    if (web && web !== slWatchedWeb) { slWatchedWeb = web; follow(web); }
    const onWeb = onWebPage();
    root.classList.toggle('gd-on-web', !!mode && onWeb);
    if (!mode || !onWeb) return;
    const list = document.querySelector('.LeftListSizableContainer');
    if (!list) slPrime();   // at start, whatever the mode: opening the rail later then reloads nothing
    if (list) {
      const w = Math.round(list.getBoundingClientRect().width);
      // tucked away beside the store (pinned), the list is a strip: its width is not Steam's setting
      if (w > 0 && !(mode === 'pinned' && root.classList.contains('gd-ll-tucked'))) root.style.setProperty('--gd-list-w', w + 'px');
    }
    const o = shared();
    if (mode === 'rail' && o) slRail(o);
  };

  /* ═════════════ the game list tucked away ═════════════ */

  // Switch «Game list: hide button» (css/options/list-tuck.css → --gd-list-tuck): a button on the game
  // list's inner edge tucks the list away to a strip of its glass, and brings it back (#37). Marks on
  // <html>: gd-ll-on while the switch is on, gd-ll-tucked while the list is away, kept between
  // sessions. Steam may build the list anew; the button goes back on it.
  const llKept = () => { try { return localStorage.getItem('gd-ll-tucked') === '1'; } catch (e) { return false; } };
  let llOn = false;
  const listTuck = () => {
    const on = getComputedStyle(root).getPropertyValue('--gd-list-tuck').trim() === '1';
    if (on !== llOn) {
      llOn = on;
      root.classList.toggle('gd-ll-on', on);
      root.classList.toggle('gd-ll-tucked', on && llKept());
    }
    if (!on) return;
    const list = document.querySelector('.LeftListSizableContainer');
    if (!list) return;
    let btn = document.getElementById('gd-ll-toggle');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'gd-ll-toggle';
      btn.innerHTML = '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M9.5 6l6 6-6 6"/></svg>';
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const away = !root.classList.contains('gd-ll-tucked');
        root.classList.toggle('gd-ll-tucked', away);
        try { localStorage.setItem('gd-ll-tucked', away ? '1' : '0'); } catch (err) { /* not kept */ }
      });
    }
    if (btn.parentElement !== list) list.appendChild(btn);
    const say = root.classList.contains('gd-ll-tucked') ? W().slOpen : W().slClose;
    if (btn.title !== say) { btn.title = say; btn.setAttribute('aria-label', say); }
  };

  /* ═════════════ Friends Panel (a Millennium plugin) ═════════════ */

  // The plugin docks Steam's friends list at the window's right side and places the dock from the
  // library's box. A web page has none, and the dock kept the window's top and bottom, over the
  // tabs and the footer. css/steam.css places it from the content frame, measured here: a few
  // times a second at most, and only while there is a dock.
  // Switch «Friends list side» (css/options/friends-left.css → --gd-fp-side): html.gd-fp-left.
  let fpAt = 0, fpFrame = '';
  const friendsPanel = () => {
    const at = Date.now();
    if (at - fpAt < 400 || !document.getElementById('friends-panel-host')) return;
    fpAt = at;
    const left = getComputedStyle(root).getPropertyValue('--gd-fp-side').trim() === 'left';
    if (root.classList.contains('gd-fp-left') !== left) root.classList.toggle('gd-fp-left', left);
    const frame = document.querySelector('.ContentFrame');
    const b = frame && frame.getBoundingClientRect();
    if (!b || !b.height) return;
    const top = Math.round(b.top), bottom = Math.round(innerHeight - b.bottom);
    if (top + ',' + bottom === fpFrame) return;
    fpFrame = top + ',' + bottom;
    root.style.setProperty('--gd-fp-top', top + 'px');
    root.style.setProperty('--gd-fp-bottom', bottom + 'px');
  };
  // On the left the dock is widened by its right edge, and the plugin takes the width as the
  // distance from the dock's right side to the pointer: it is handed the pointer mirrored across
  // the dock, and the arrow keys on the grip swapped, so the edge follows the pointer.
  const fpMirror = new WeakSet();
  const fpGrip = e => root.classList.contains('gd-fp-left') && !fpMirror.has(e) && e.target && e.target.closest &&
    e.target.closest('#friends-panel-host > .fp-panel-resizer');
  addEventListener('pointermove', e => {
    const grip = fpGrip(e);
    if (!grip || !grip.parentElement.hasAttribute('data-resizing')) return;
    e.stopImmediatePropagation();
    const b = grip.parentElement.getBoundingClientRect();
    const m = new PointerEvent('pointermove', { pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary,
      clientX: b.right - e.clientX, clientY: e.clientY, buttons: e.buttons, bubbles: true, cancelable: true });
    fpMirror.add(m);
    grip.dispatchEvent(m);
  }, true);
  addEventListener('keydown', e => {
    const grip = (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && fpGrip(e);
    if (!grip) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    const k = new KeyboardEvent('keydown', { key: e.key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft', bubbles: true, cancelable: true });
    fpMirror.add(k);
    grip.dispatchEvent(k);
  }, true);

  /* ═════════════ a fix for Millennium's reclass ═════════════ */

  // Reclass gives Steam's hashed classes the readable names this theme is written against, and
  // it does so to every name in Steam's CSS-module maps: an entry reads "hash Readable". Steam
  // compares one of those entries to the name of an animation that has just ended. That is how
  // the "Copied!" tip after a click on a page's address is taken down, and since the comparison
  // can no longer succeed, the tip stayed on screen for good (#22). That entry gets its hash
  // alone back; nothing in the theme styles it by the readable name. One look, in the main
  // window: the map lives in the shared context every window draws from.
  let reclassLooks = 0;
  const fixReclassAnimation = () => {
    if (!isMain || reclassLooks >= 30) return;
    reclassLooks++;
    try {
      const W = window.opener && window.opener.webpackChunksteamui ? window.opener : window;
      if (!W.webpackChunksteamui) return;
      let req = null;
      W.webpackChunksteamui.push([[Symbol('gd-reclass')], {}, r => { req = r; }]);
      if (!req || !req.m) return;
      const id = Object.keys(req.m).find(k => String(req.m[k]).includes('FloatingConfirmationAnimation:'));
      if (!id) return;
      reclassLooks = 30;   // found: done, whatever it holds
      const map = req(id), name = map && map.FloatingConfirmationAnimation;
      if (typeof name === 'string' && name.includes(' ')) map.FloatingConfirmationAnimation = name.split(' ')[0];
    } catch (e) { reclassLooks = 30; /* Steam's code changed: nothing to fix this way */ }
  };

  /* ═════════════ the Recent Games shelf: its big card like the home's Continue ═════════════ */

  // Steam shows the last game on its header capsule, logo baked in low down, right where the
  // time played goes. The card gets the hero and the logo the home's Continue card uses, laid
  // over Steam's picture inside its own frame; Steam's picture stays under them until the hero
  // has decoded, and stays alone for a game with no hero. css/steam.css draws the rest.
  const appOfCard = card => {
    const key = Object.keys(card).find(k => k.startsWith('__reactFiber'));
    for (let f = key && card[key], i = 0; f && i < 10; f = f.return, i++) {
      const p = f.memoizedProps;
      if (p && p.app && typeof p.app.appid === 'number') return p.app;
    }
    return null;
  };
  const dressFeatured = () => {
    if (!isMain) return;
    const o = shared();
    const card = o && document.querySelector('.RecentGames .FeaturedCapsule');
    const frame = card && card.querySelector('.LandscapeImage');
    if (!frame) return;
    const app = appOfCard(card);
    if (!app) return;
    let art = frame.querySelector(':scope > .gd-feat');
    if (art && art.dataset.app === String(app.appid)) return;
    if (art) art.remove();
    card.removeAttribute('data-gd-feat');
    art = document.createElement('div');
    art.className = 'gd-feat';
    art.dataset.app = String(app.appid);
    art.innerHTML = '<img class="gd-feat-art" alt=""><img class="gd-feat-logo" alt="">';
    frame.append(art);
    const hero = art.querySelector('.gd-feat-art');
    const logo = art.querySelector('.gd-feat-logo');
    // only a hero with a logo replaces Steam's picture: the hero has no name on it. A game
    // missing either keeps the element, empty, so it is not asked for again every second.
    const both = () => {
      if (hero.complete && hero.naturalWidth && logo.complete && logo.naturalWidth && art.isConnected) card.setAttribute('data-gd-feat', '');
    };
    hero.addEventListener('load', both);
    logo.addEventListener('load', both);
    detailsReady(o, app).promise.then(() => {
      const urls = artFor(o, app);
      chain(hero, urls.hero, () => { art.hidden = true; });
      chain(logo, urls.logo, () => { art.hidden = true; });
    });
  };

  /* ═════════════ the still ═════════════ */

  // Switch «When idle» (css/options/still-*.css set --gd-still, the minutes: 5 without a file, 0
  // is never). Steam left alone on the library becomes the picture of the game in view: its art
  // unblurred, its logo, the time and the date (css/steam.css, #gd-still). The first move of the
  // pointer, a key or a click brings the client back.
  // It stays away from a web page (the pointer over the store never reaches this document, so
  // its stillness says nothing), from a hidden window, and while a video plays or something is
  // downloading: a download left to run is being watched, not abandoned.
  const stillMinutes = () => {
    const v = getComputedStyle(root).getPropertyValue('--gd-still').trim();
    return v === '' ? 5 : parseFloat(v) || 0;
  };
  let lastMove = Date.now(), lastAt = '', stillLayer = null, stillShown = '';
  const wake = e => {
    // Chromium sends a pointer move of its own when the page changes under a pointer at rest
    if (e && e.type === 'pointermove') {
      const at = e.screenX + ',' + e.screenY;
      if (at === lastAt) return;
      lastAt = at;
    }
    lastMove = Date.now();
    if (root.classList.contains('gd-still')) root.classList.remove('gd-still');
  };
  for (const type of ['pointermove', 'pointerdown', 'wheel']) addEventListener(type, wake, { capture: true, passive: true });
  addEventListener('focus', wake);
  // The key that wakes the client stops here, or it would also act on whatever has the focus under
  // the still (Enter on Play). The click is taken by the layer itself, which lies over everything.
  addEventListener('keydown', e => {
    const still = root.classList.contains('gd-still');
    wake(e);
    if (still) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, { capture: true });
  // Steam's own record of what it is downloading, one entry for this machine and one for each it
  // is linked to
  const downloading = () => {
    try {
      for (const d of shared().downloadsStore.m_DownloadOverview.values()) {
        if (d && d.update_appid && d.update_state !== 'None' && d.update_state !== 'Paused') return true;
      }
    } catch (e) { /* no such record in this client: downloads do not hold the still back */ }
    return false;
  };

  const stillFits = () => !!state.src && document.visibilityState === 'visible' && !onWebPage() && !downloading() &&
    ![...document.querySelectorAll('video')].some(v => !v.paused && !v.ended);
  const stillDress = () => {
    if (!stillLayer) {
      stillLayer = document.createElement('div');
      stillLayer.id = 'gd-still';
      stillLayer.setAttribute('aria-hidden', 'true');
      stillLayer.innerHTML = '<div class="gd-still-stage"><div class="gd-still-fill"></div><div class="gd-still-art"></div></div>' +
        '<div class="gd-still-words">' +
        '<img class="gd-still-logo" alt="" hidden><div class="gd-still-name" hidden></div>' +
        '<div class="gd-still-clock gd-num"></div><div class="gd-still-date"></div></div>';
    }
    if (!stillLayer.isConnected) document.body.appendChild(stillLayer);
    const key = state.src + '|' + (state.app || '');
    if (key !== stillShown) {
      stillShown = key;
      for (const e of stillLayer.querySelectorAll('.gd-still-fill, .gd-still-art')) e.style.backgroundImage = `url("${state.src}")`;
      const logo = stillLayer.querySelector('.gd-still-logo'), name = stillLayer.querySelector('.gd-still-name');
      logo.hidden = true;
      name.hidden = true;
      name.textContent = '';
      const o = shared();
      let app = null;
      try { app = o && state.app ? o.appStore.GetAppOverviewByAppID(Number(state.app)) : null; } catch (e) { /* the art alone */ }
      if (app) {
        // the logo; a game without one is named in words
        name.textContent = app.display_name || '';
        logo.onload = () => { if (stillShown === key) { logo.hidden = false; name.hidden = true; } };
        chain(logo, artFor(o, app).logo, () => { if (stillShown === key) name.hidden = !name.textContent; });
      }
    }
    // the hour and the minute large, AM or PM (where the language has them) small beside them
    const now = new Date();
    const parts = new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' }).formatToParts(now);
    const period = (parts.find(p => p.type === 'dayPeriod') || {}).value || '';
    const time = parts.filter(p => p.type !== 'dayPeriod').map(p => p.value).join('').trim();
    if (stillLayer.gdTime !== time + period) {
      stillLayer.gdTime = time + period;
      stillLayer.querySelector('.gd-still-clock').innerHTML = esc(time) + (period ? `<small>${esc(period)}</small>` : '');
      stillLayer.querySelector('.gd-still-date').textContent =
        new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
    }
  };
  // Once a second is as often as anything it looks at changes. The tick also runs on every burst
  // of changes in the page, each frame while a list scrolls, and this asked Steam about its
  // downloads and looked for a playing video on each of those.
  let stillAt = 0;
  const stillCheck = () => {
    const at = Date.now();
    if (at - stillAt < 900) return;
    stillAt = at;
    const on = root.classList.contains('gd-still');
    const minutes = stillMinutes();
    if (!minutes || !stillFits()) { if (on) root.classList.remove('gd-still'); return; }
    if (on) { stillDress(); return; }
    if (Date.now() - lastMove < minutes * 60000) return;
    stillDress();
    root.classList.add('gd-still');
  };

  // The pin sits in the top left corner of a game page's art, and comes up with the pointer on the
  // art; while that game is the pinned one it stays up, lit in the accent. css/steam.css draws it.
  const PIN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M15.5 2.8a1 1 0 0 1 1.4 0l4.3 4.3a1 1 0 0 1 0 1.4l-1.3 1.3a1 1 0 0 1-1.2.2l-3.4 3.4.4 3.6a1 1 0 0 1-.3.8l-1 1a1 1 0 0 1-1.4 0l-3.3-3.3-4.9 4.9a1 1 0 0 1-1.4-1.4l4.9-4.9-3.3-3.3a1 1 0 0 1 0-1.4l1-1a1 1 0 0 1 .8-.3l3.6.4 3.4-3.4a1 1 0 0 1 .2-1.2z"/></svg>';
  const pinButton = () => {
    const cap = document.querySelector('.AppDetailsMain .Header .TopCapsule');
    const o = cap && shared();
    const page = o && gamePage(o);
    let btn = document.getElementById('gd-pin');
    if (!cap || !page) { if (btn) btn.remove(); return; }
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'gd-pin';
      btn.type = 'button';
      btn.innerHTML = PIN_SVG;
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.dataset.app;
        try {
          if (pinnedId() === id) localStorage.removeItem('gd-pin'); else localStorage.setItem('gd-pin', id);
        } catch (err) { /* not kept */ }
        state.art = null;
        soon();
        pinButton();
      });
    }
    if (btn.parentElement !== cap) cap.appendChild(btn);
    const on = pinnedId() === page.id;
    const say = on ? W().unpin : W().pin;
    btn.dataset.app = page.id;
    if (btn.getAttribute('aria-pressed') !== String(on)) btn.setAttribute('aria-pressed', String(on));
    if (btn.title !== say) { btn.title = say; btn.setAttribute('aria-label', say); }
  };

  const tick = () => {
    mountLayer();
    fixReclassAnimation();
    if (signIn()) return;
    try { storeList(); } catch (e) { /* the list beside the store is a bonus */ }
    try { friendsPanel(); } catch (e) { /* the plugin keeps its own place */ }
    try { listTuck(); } catch (e) { /* the list stays where it is */ }
    try { pinButton(); } catch (e) { /* the pin is a bonus */ }
    try { rememberGamesForSignIn(); } catch (e) { /* the sign-in screen falls back to dusk */ }
    rememberHeroesForSignIn().catch(() => { /* the sign-in screen falls back to dusk */ });
    const want = wantedArt();
    if (want !== KEEP) applyArt(want);
    try { buildHome(); } catch (e) { /* the home header is a bonus, never break the client over it */ }
    try { dressFeatured(); } catch (e) { /* Steam's own card stays */ }
    syncPlay();
    try { stillCheck(); } catch (e) { /* the client as it is */ }
  };

  // React swaps the page in one mutation burst — react to that instead of waiting
  // for the next poll, so the colour turns over as fast as the page does.
  let queued = 0;
  const soon = () => {
    if (queued) return;
    queued = requestAnimationFrame(() => { queued = 0; tick(); });
  };
  // One observer, on the main panel once there is one (until then, and in the sign-in window,
  // on the whole body). Should Steam ever build that panel anew, the observer moves to the new
  // one: left on a block no longer in the page it would hear nothing, and the theme would be a
  // second behind everything.
  const observer = new MutationObserver(soon);
  let watched = null;
  const watch = () => {
    if (watched && watched.isConnected && watched !== document.body) return;
    const target = document.querySelector('.MainPanel') || document.body;
    if (!target || target === watched) return;
    observer.disconnect();
    observer.observe(target, { childList: true, subtree: true });
    watched = target;
  };

  setInterval(() => { watch(); tick(); }, 1000);   // fallback for anything the observer misses
  addEventListener('visibilitychange', () => { if (!document.hidden) soon(); });   // back in view: up to date at once
  if (document.body) { tick(); watch(); }
  else addEventListener('DOMContentLoaded', () => { tick(); watch(); });
})();
