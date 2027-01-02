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

  // HLTB for Steam puts its three times up before it has them, and leaves dashes where the site
  // has none: most DLC, many small games, and every game while the site turns the plugin away. A
  // block of nothing but dashes is hidden, and comes back with the first time in it. Looked at on
  // every change, not with the rest, so the dashes are never painted.
  const hideDashes = (id, cell) => {
    const times = document.getElementById(id);
    if (!times) return;
    const cells = [...times.querySelectorAll(cell)];
    times.toggleAttribute('data-gd-none', !!cells.length && !cells.some(e => /\d/.test(e.textContent)));
  };
  const hideStrip = () => hideDashes('hltb-for-millennium', '.hltb-gametime');   // over a game's art; css/plugins.css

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
  // The fade is over: its class goes, and the old picture with it. An animation that has ended and
  // keeps its last frame still holds a layer inside the blurred one, and the blur is then worked
  // out anew for every frame of the window (css/steam.css, #gd-art).
  layer.addEventListener('animationend', () => {
    layer.classList.remove('gd-turn-a', 'gd-turn-b');
    layer.style.removeProperty('--gd-art-was');
  });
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

  /* ── web pages: the store gets its app's art; the community, its pages by the two switches ── */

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
    // The newer store pages (the wishlist, the cart, the charts) are React's from <html> down. When
    // React draws such a page anew in the browser it gives <html> back the attributes the server
    // sent, and the theme's classes go with them: the page fell back to Steam's look, or to the
    // little css/webkit.css does before this script. Such a reset takes every class of ours at
    // once, which the theme itself never does; they are put back before the next frame.
    new MutationObserver(list => {
      for (const m of list) {
        if (!/(^|\s)gd-seen(\s|$)/.test(m.oldValue || '') || root.classList.contains('gd-seen')) continue;
        root.classList.add(...m.oldValue.split(/\s+/).filter(c => c.startsWith('gd-')));
      }
    }).observe(root, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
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

  // the folder webkit.css came from (its name follows the install: GlassDusk, glass-dusk…)
  const findBase = () => {
    for (const sheet of document.styleSheets) {
      const m = /^(.*\/)webkit\.css(\?.*)?$/.exec(sheet.href || '');
      if (m) return m[1];
    }
    return '';
  };
  // «Theme language» (css/options/lang-*.css), for what the script itself writes on a page
  const LOCALE = { en: 'en-US', uk: 'uk-UA', fr: 'fr-FR', es: 'es-ES', it: 'it-IT' };
  const lang = () => { const l = getComputedStyle(root).getPropertyValue('--gd-lang').trim(); return LOCALE[l] ? l : 'en'; };
  /* What the store's pages that the theme draws itself (the front page, the search) share: a game
     as the store's API (GetItems) gives it, with its pictures, reviews and price, asked for by
     the forty and kept while the page stands, and the small pieces both draw. */
  const shop = (() => {
    const HOST = 'https://store.steampowered.com/', FILES = 'https://shared.steamstatic.com/store_item_assets/';
    const UA = navigator.userAgent || '';
    const here = /Valve Steam Client/.test(UA) && !/Valve Steam (Tenfoot|GameOverlay)/.test(UA);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
    const pause = ms => new Promise(r => setTimeout(r, ms));
    const uniq = list => [...new Set(list)];
    // an answer that is this late is as good as none
    const inTime = ms => ({ signal: AbortSignal.timeout(ms) });
    const fill = (s, v) => s.replace(/\{(\w)\}/g, (m, k) => v[k]);

    const D = () => window.GDynamicStore || {};
    const has = (map, id) => !!(map && map[id]);
    const owned = id => { try { return !!D().BIsAppOwned(+id); } catch (e) { return has(D().s_rgOwnedApps, id); } };
    const config = () => {
      try { return JSON.parse(document.getElementById('application_config').dataset.config); } catch (e) { return {}; }
    };
    const steamLang = () => config().LANGUAGE || window.g_strLanguage || 'english';
    // ── the games ──
    const games = new Map();
    let tagNames = {};
    const learnTags = async () => {
      const key = 'gd-tags-' + steamLang();
      try { const kept = JSON.parse(sessionStorage.getItem(key) || 'null'); if (kept) { tagNames = kept; return; } } catch (e) { /* asked anew */ }
      const list = await (await fetch('/tagdata/populartags/' + steamLang(), { credentials: 'same-origin', ...inTime(2500) })).json();
      tagNames = Object.fromEntries(list.map(t => [t.tagid, t.name]));
      try { sessionStorage.setItem(key, JSON.stringify(tagNames)); } catch (e) { /* not kept */ }
    };
    // a price as the store writes it: with its own formatter where the page has one
    const money = (cents, text) => {
      const f = (window.GStoreItemData || {}).fnFormatCurrency;
      if (cents != null && typeof f === 'function') { try { const s = f(Number(cents)); if (s) return s; } catch (e) { /* the API's text */ } }
      return text || '';
    };
    // the score Steam itself shows: by the reviews in the reader's language, or by all when those are few
    const verdict = rv => [].concat((rv || {}).summary_language_specific || []).find(x => x && x.review_score) || (rv || {}).summary_filtered || {};
    const gameOf = s => {
      const a = s.assets || {}, r = verdict(s.reviews), info = s.basic_info || {}, rel = s.release || {}, bp = s.best_purchase_option;
      const at = n => (n && a.asset_url_format ? FILES + a.asset_url_format.replace('${FILENAME}', n) : '');
      const day = rel.steam_release_date ? new Date(rel.steam_release_date * 1000) : null;
      const pct = !bp || bp.hide_discount_pct_for_compliance || bp.price_cannot_be_displayed_as_discount ? 0 : bp.discount_pct || 0;
      return {
        id: String(s.appid), name: s.name || '', path: s.store_url_path || 'app/' + s.appid, type: s.type || 0,
        tagids: (s.tagids || []).slice(0, 8), descs: s.content_descriptorids || [],
        label: r.review_score_label || '', score: r.review_score || 0, pct: r.percent_positive || 0, n: r.review_count || 0,
        year: day ? day.getFullYear() : 0, out: rel.steam_release_date || 0, soon: rel.is_coming_soon ? 1 : 0, dev: ((info.developers || [])[0] || {}).name || '', desc: info.short_description || '',
        hero: at(a.library_hero_2x || a.library_hero) || at(a.raw_page_background) || at(a.main_capsule_2x || a.main_capsule),
        wide: at(a.main_capsule_2x || a.main_capsule), poster: at(a.library_capsule_2x || a.library_capsule), small: at(a.small_capsule_2x || a.small_capsule || a.header),
        shots: (((s.screenshots || {}).all_ages_screenshots) || []).slice(0, 4).map(x => FILES + x.filename),
        off: pct, was: pct ? money(bp.original_price_in_cents, bp.formatted_original_price) : '',
        now: bp ? money(bp.final_price_in_cents, bp.formatted_final_price) : '', free: s.is_free ? 1 : 0,
        mine: owned(s.appid) ? 1 : 0, wished: has(D().s_rgWishlist, s.appid) ? 1 : 0,
      };
    };
    // the store's API, forty games to a question; one that fails is asked once more
    const learn = async (ids, shots) => {
      const want = uniq(ids).filter(id => !games.has(id) || (shots && !games.get(id).shots.length));
      const c = config(), parts = [];
      for (let i = 0; i < want.length; i += 40) parts.push(want.slice(i, i + 40));
      await Promise.all(parts.map(async part => {
        const input = {
          ids: part.map(appid => ({ appid: +appid })), context: { language: steamLang(), country_code: c.COUNTRY || 'US' },
          data_request: { include_assets: true, include_release: true, include_reviews: true, include_basic_info: true, include_tag_count: 8, include_screenshots: !!shots },
        };
        const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input));
        const get = () => fetch(url, inTime(3000)).then(r => { if (!r.ok) throw new Error('GetItems ' + r.status); return r.json(); });
        const j = await get().catch(e => { if (e.name === 'TimeoutError') throw e; return pause(400).then(get); });
        for (const s of j.response.store_items || []) if (s.appid && s.name) games.set(String(s.appid), gameOf(s));
      }));
    };
    // ── the small pieces ──
    const img = (src, eager) => `<img src="${esc(src)}" alt=""${eager ? '' : ' loading="lazy"'} decoding="async">`;
    const link = g => HOST + esc(g.path) + '/';
    const price = (g, T, big) => {
      const c = `gd-fr-price${big ? ' gd-big' : ''}`;
      if (g.mine) return `<span class="${c}"><i class="gd-quiet">${esc(T.have)}</i></span>`;
      if (!g.now) return `<span class="${c}"><i class="gd-quiet">${esc(g.free ? T.free : g.soon ? T.tba : '')}</i></span>`;
      return `<span class="${c}">${g.off ? `<b>-${g.off}%</b><s>${esc(g.was)}</s>` : ''}<i>${esc(g.now)}</i></span>`;
    };
    const tagsOf = (g, n) => g.tagids.map(t => tagNames[t]).filter(Boolean).slice(0, n);
    const chips = (g, n) => tagsOf(g, n).map(t => `<span class="gd-fr-tag">${esc(t)}</span>`).join('');
    // the reviews, the year and the maker, in a line
    const facts = (g, T, locale) => {
      const tone = g.score >= 7 ? 'gd-good' : g.score >= 5 ? 'gd-mid' : 'gd-bad';
      const said = g.score ? `<b class="${tone}">${esc(g.label)}</b><span>${esc(fill(T.of, { p: g.pct, n: g.n.toLocaleString(locale) }))}</span>` : g.label ? `<span>${esc(g.label)}</span>` : '';
      const rest = [g.soon ? T.tba : g.year || '', g.dev].filter(Boolean).map(x => `<span>${esc(x)}</span>`);
      return [said, ...rest].filter(Boolean).join('<span>·</span>');
    };
    return { HOST, here, esc, pause, uniq, fill, inTime, D, has, owned, config, steamLang, games, learnTags, learn, img, link, price, tagsOf, chips, facts };
  })();
  /* The Activity page of the community (/id/<name>/home, and «My Activity» beside it; switch
     «Community: activity», css/options/activity-steam.css → --gd-activity). The one community page
     the theme draws; profiles and everything else there stay as Steam has them.
     Steam's feed is a list of days, a day to a request, each a list of blocks. The theme reads the
     blocks into events (who, what, which games) and draws those: a scene with the game most active
     in the last seven days, then the days as mosaics, or the same events by game or by friend.
     Steam's page stays in the document, folded away: a rating presses Steam's own button, and
     comments, screenshots and reviews open Steam's own block in a sheet over the page and put it
     back after. The status form is Steam's too, moved whole. A block the theme cannot read is told
     in Steam's own words, so nothing goes missing.
     Steam loads older days by the height of its list, which is nothing while it is folded: the
     theme holds the address of the next day and asks for it itself. A day it has asked for is read
     asleep, outside the page, its scripts not run; a block goes into the page and its scripts run
     when it is rated or opened (`wake`). Steam's comments start up post by post, and a week of
     some hundreds of friends' posts stood the page still until the theme gave up (#54).
     The page is drawn from what is there, a second or two after it is opened at the latest, and
     the days still on their way join it. Should its sheet not come, Steam's page is back. */
  const activity = () => {
    const at = /^\/(?:id|profiles)\/[^/]+\/(home|myactivity)\/?$/.exec(location.pathname);
    const off = () => getComputedStyle(root).getPropertyValue('--gd-activity').trim() === 'steam';
    const { here, esc, pause, uniq, fill, inTime, games, learn, img } = shop;
    if (!at || !here) return;
    // the switch was turned while the page stood: it is drawn anew by whoever it belongs to now
    const born = off();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && off() !== born) location.reload(); });
    if (born) return;
    const mine = at[1] === 'myactivity', ME = location.origin + location.pathname.replace(/\/[^/]+\/?$/, '');
    const WEEK = 7 * 86400, RARE = 10;

    // Theme language. Names, statuses, achievements and Steam's own sentences come in Steam's.
    // A friend's sentence is in the present tense where the past would need to know their gender.
    // Forms after a number stand as Intl.PluralRules counts them: one | other, or one | few | many.
    const TEXT = {
      en: { title: 'Activity', mine: 'My activity', set: 'Feed settings', more: 'More', find: 'Find friends or players', bar: 'Your pages',
        top: 'Most active among your friends this week', topMine: 'Your most active game this week', store: 'In the store', hub: 'Community hub',
        now: 'Playing now', online: 'Online', events: 'Upcoming events', all: 'All', own: 'New games', ach: 'Achievements', play: 'First launch',
        wish: 'Wishlists', pal: 'New friends', shop: 'Workshop', shot: 'Screenshots', review: 'Reviews', status: 'Statuses',
        day: 'By day', game: 'By game', man: 'By friend', lOwn: 'New game', lPlay: 'First launch', lWish: 'On a wishlist', lFav: 'In favorites',
        dOwn: 'got it', dPlay: 'started it', dWish: 'wants it', dAch: 'earned {n} achievement|earned {n} achievements', dOne: 'earned it', dAll: 'earned them',
        dShop: 'made a workshop item|made {n} workshop items', dShot: 'took a screenshot|took {n} screenshots', dFav: 'liked it', dYes: 'recommends it', dNo: 'does not recommend it', dSay: 'posted a status',
        ownMany: 'got {n} game|got {n} games', wishMany: 'wants {n} game|wants {n} games', nFriend: '{n} friend|{n} friends', nOwn: '{n} new game|{n} new games',
        nAch: '{n} achievement|{n} achievements', nWish: '{n} wished|{n} wished', rest: 'and {n} more', of: '{p} of players', rarest: 'Rarest', some: 'Achievements',
        rate: 'Rate up', say: 'Comment', open: 'Open', close: 'Close', spoiler: 'Possible spoilers', adult: 'Adult content', older: 'Show an earlier week', since: 'Since {d}',
        none: 'Nothing here yet.', wait: 'Loading earlier days…', fail: 'Could not load earlier days. Try again' },
      uk: { title: 'Активність', mine: 'Моя активність', set: 'Налаштування стрічки', more: 'Ще', find: 'Знайти друзів чи гравців', bar: 'Твої сторінки',
        top: 'Найактивніша гра серед друзів за тиждень', topMine: 'Твоя найактивніша гра за тиждень', store: 'У крамниці', hub: 'Центр спільноти',
        now: 'Грають зараз', online: 'У мережі', events: 'Найближчі події', all: 'Усе', own: 'Нові ігри', ach: 'Досягнення', play: 'Перший запуск',
        wish: 'Списки бажань', pal: 'Нові друзі', shop: 'Майстерня', shot: 'Скриншоти', review: 'Огляди', status: 'Статуси',
        day: 'За днями', game: 'За іграми', man: 'За друзями', lOwn: 'Нова гра', lPlay: 'Перший запуск', lWish: 'У списку бажань', lFav: 'В улюбленому',
        dOwn: 'тепер має її', dPlay: 'грає вперше', dWish: 'хоче її', dAch: 'здобуває {n} досягнення|здобуває {n} досягнення|здобуває {n} досягнень', dOne: 'здобуває його', dAll: 'здобуває їх',
        dShop: 'публікує роботу в Майстерні|публікує {n} роботи в Майстерні|публікує {n} робіт у Майстерні', dShot: 'ділиться {n} скриншотом|ділиться {n} скриншотами|ділиться {n} скриншотами', dFav: 'додає в улюблене', dYes: 'радить її', dNo: 'не радить її', dSay: 'ділиться статусом',
        ownMany: 'має {n} нову гру|має {n} нові гри|має {n} нових ігор', wishMany: 'хоче {n} гру|хоче {n} гри|хоче {n} ігор', nFriend: '{n} друг|{n} друзі|{n} друзів', nOwn: '{n} нова гра|{n} нові гри|{n} нових ігор',
        nAch: '{n} досягнення|{n} досягнення|{n} досягнень', nWish: '{n} у бажаннях|{n} у бажаннях|{n} у бажаннях', rest: 'і ще {n}', of: '{p} гравців', rarest: 'Найрідкісніше', some: 'Досягнення',
        rate: 'Подобається', say: 'Коментар', open: 'Відкрити', close: 'Закрити', spoiler: 'Можливі спойлери', adult: 'Вміст для дорослих', older: 'Показати попередній тиждень', since: 'З {d}',
        none: 'Поки що тут порожньо.', wait: 'Завантажую попередні дні…', fail: 'Не вдалося завантажити попередні дні. Спробувати ще раз' },
      fr: { title: 'Activité', mine: 'Mon activité', set: 'Réglages du flux', more: 'Plus', find: 'Trouver des amis ou des joueurs', bar: 'Vos pages',
        top: 'Le jeu le plus actif chez vos amis cette semaine', topMine: 'Votre jeu le plus actif cette semaine', store: 'Dans le magasin', hub: 'Hub de la communauté',
        now: 'En jeu', online: 'En ligne', events: 'Événements à venir', all: 'Tout', own: 'Nouveaux jeux', ach: 'Succès', play: 'Premier lancement',
        wish: 'Listes de souhaits', pal: 'Nouveaux amis', shop: 'Workshop', shot: 'Captures d’écran', review: 'Évaluations', status: 'Statuts',
        day: 'Par jour', game: 'Par jeu', man: 'Par ami', lOwn: 'Nouveau jeu', lPlay: 'Premier lancement', lWish: 'Sur une liste de souhaits', lFav: 'En favori',
        dOwn: 'l’a maintenant', dPlay: 'y joue pour la première fois', dWish: 'le veut', dAch: 'obtient {n} succès|obtient {n} succès', dOne: 'l’obtient', dAll: 'les obtient',
        dShop: 'publie un objet du Workshop|publie {n} objets du Workshop', dShot: 'publie une capture d’écran|publie {n} captures d’écran', dFav: 'l’ajoute à ses favoris', dYes: 'le recommande', dNo: 'ne le recommande pas', dSay: 'publie un statut',
        ownMany: 'a {n} nouveau jeu|a {n} nouveaux jeux', wishMany: 'veut {n} jeu|veut {n} jeux', nFriend: '{n} ami|{n} amis', nOwn: '{n} nouveau jeu|{n} nouveaux jeux',
        nAch: '{n} succès|{n} succès', nWish: '{n} souhaité|{n} souhaités', rest: 'et {n} de plus', of: '{p} des joueurs', rarest: 'Le plus rare', some: 'Succès',
        rate: 'J’aime', say: 'Commenter', open: 'Ouvrir', close: 'Fermer', spoiler: 'Spoilers possibles', adult: 'Contenu pour adultes', older: 'Afficher la semaine précédente', since: 'Depuis le {d}',
        none: 'Rien ici pour le moment.', wait: 'Chargement des jours précédents…', fail: 'Impossible de charger les jours précédents. Réessayer' },
      es: { title: 'Actividad', mine: 'Mi actividad', set: 'Ajustes del canal', more: 'Más', find: 'Buscar amigos o jugadores', bar: 'Tus páginas',
        top: 'El juego más activo entre tus amigos esta semana', topMine: 'Tu juego más activo esta semana', store: 'En la tienda', hub: 'Punto de encuentro',
        now: 'Jugando ahora', online: 'En línea', events: 'Próximos eventos', all: 'Todo', own: 'Juegos nuevos', ach: 'Logros', play: 'Primera partida',
        wish: 'Listas de deseados', pal: 'Nuevos amigos', shop: 'Workshop', shot: 'Capturas', review: 'Reseñas', status: 'Estados',
        day: 'Por día', game: 'Por juego', man: 'Por amigo', lOwn: 'Juego nuevo', lPlay: 'Primera partida', lWish: 'En una lista de deseados', lFav: 'En favoritos',
        dOwn: 'ya lo tiene', dPlay: 'lo juega por primera vez', dWish: 'lo quiere', dAch: 'consigue {n} logro|consigue {n} logros', dOne: 'lo consigue', dAll: 'los consigue',
        dShop: 'publica un artículo de Workshop|publica {n} artículos de Workshop', dShot: 'publica una captura|publica {n} capturas', dFav: 'lo añade a favoritos', dYes: 'lo recomienda', dNo: 'no lo recomienda', dSay: 'publica un estado',
        ownMany: 'tiene {n} juego nuevo|tiene {n} juegos nuevos', wishMany: 'quiere {n} juego|quiere {n} juegos', nFriend: '{n} amigo|{n} amigos', nOwn: '{n} juego nuevo|{n} juegos nuevos',
        nAch: '{n} logro|{n} logros', nWish: '{n} deseado|{n} deseados', rest: 'y {n} más', of: '{p} de los jugadores', rarest: 'El más raro', some: 'Logros',
        rate: 'Me gusta', say: 'Comentar', open: 'Abrir', close: 'Cerrar', spoiler: 'Posibles spoilers', adult: 'Contenido para adultos', older: 'Mostrar la semana anterior', since: 'Desde el {d}',
        none: 'Todavía no hay nada aquí.', wait: 'Cargando días anteriores…', fail: 'No se pudieron cargar los días anteriores. Reintentar' },
      it: { title: 'Attività', mine: 'La mia attività', set: 'Impostazioni del feed', more: 'Altro', find: 'Trova amici o giocatori', bar: 'Le tue pagine',
        top: 'Il gioco più attivo tra i tuoi amici questa settimana', topMine: 'Il tuo gioco più attivo questa settimana', store: 'Nel Negozio', hub: 'Hub della Comunità',
        now: 'In gioco ora', online: 'Online', events: 'Prossimi eventi', all: 'Tutto', own: 'Nuovi giochi', ach: 'Achievement', play: 'Primo avvio',
        wish: 'Liste dei desideri', pal: 'Nuovi amici', shop: 'Workshop', shot: 'Screenshot', review: 'Recensioni', status: 'Stati',
        day: 'Per giorno', game: 'Per gioco', man: 'Per amico', lOwn: 'Nuovo gioco', lPlay: 'Primo avvio', lWish: 'In una lista dei desideri', lFav: 'Tra i preferiti',
        dOwn: 'ora ce l’ha', dPlay: 'ci gioca per la prima volta', dWish: 'lo vuole', dAch: 'ottiene {n} achievement|ottiene {n} achievement', dOne: 'lo ottiene', dAll: 'li ottiene',
        dShop: 'pubblica un oggetto del Workshop|pubblica {n} oggetti del Workshop', dShot: 'pubblica uno screenshot|pubblica {n} screenshot', dFav: 'lo aggiunge ai preferiti', dYes: 'lo consiglia', dNo: 'non lo consiglia', dSay: 'pubblica uno stato',
        ownMany: 'ha {n} nuovo gioco|ha {n} nuovi giochi', wishMany: 'vuole {n} gioco|vuole {n} giochi', nFriend: '{n} amico|{n} amici', nOwn: '{n} nuovo gioco|{n} nuovi giochi',
        nAch: '{n} achievement|{n} achievement', nWish: '{n} desiderato|{n} desiderati', rest: 'e altri {n}', of: '{p} dei giocatori', rarest: 'Il più raro', some: 'Achievement',
        rate: 'Mi piace', say: 'Commenta', open: 'Apri', close: 'Chiudi', spoiler: 'Possibili spoiler', adult: 'Contenuti per adulti', older: 'Mostra la settimana precedente', since: 'Dal {d}',
        none: 'Qui per ora non c’è nulla.', wait: 'Carico i giorni precedenti…', fail: 'Impossibile caricare i giorni precedenti. Riprova' },
    };
    let T = TEXT.en, locale = LOCALE.en, plural = null, listOf = null;
    const count = (key, n) => {
      const forms = T[key].split('|'), rule = plural.select(n);
      const i = rule === 'one' ? 0 : forms.length > 2 && rule !== 'few' ? 2 : 1;
      return fill(forms[Math.min(i, forms.length - 1)], { n: n.toLocaleString(locale) });
    };
    const and = list => (list.length < 2 ? list.join('') : listOf.format(list));
    const pct = p => `${p < 10 ? (Math.round(p * 10) / 10).toLocaleString(locale) : Math.round(p)}%`;

    // ── reading Steam's feed ──
    // What a line tells is known by its shape: the pictures of achievements, the links to games,
    // to people. Three kinds look the same (a wish and a first launch, a new friend and someone
    // followed), and these are told apart by a word, in the languages Steam speaks. A line with
    // none of the words is shown as Steam wrote it.
    const WISH = /wish|бажа|жела|желан|souhait|dese[oa]|desider|desej|wunsch|życze|přán|kívánság|dorin|επιθυμ|istek|ønske|önske|toive|verlang|keinginan|ウィッシュ|ほしい|찜|愿望|願望|อยาก|ước/i;
    const FIRST = /first|вперше|перший|впервые|первый|първи|première|primera|primeira|prima|ersten|pierwszy|poprvé|először|πρώτη|ilk |første|första|ensimmäi|eerst|pertama|初めて|처음|首次|第一次|ครั้งแรก|lần đầu/i;
    const PALS = /friend|друз|друж|прия|ami|amig|amic|freund|znajom|přátel|barát|prieten|φίλ|arkadaş|venn|vän|ystäv|kaver|vriend|teman|フレンド|친구|好友|เพื่อน|bạn/i;
    const people = new Map(), names = new Map(), days = new Map(), evs = [];
    const appOf = a => (/\/app\/(\d+)/.exec((a && a.getAttribute('href')) || '') || [])[1] || '';
    const picOf = i => /https:\/\/avatars[^\s"]+?\.(?:jpg|png)/.exec(`${i.getAttribute('srcset') || ''} ${i.getAttribute('src') || ''}`);
    const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
    const person = a => {
      const key = (/\/(?:id|profiles)\/([^/?#]+)\/?(?:[?#].*)?$/.exec(a.getAttribute('href') || '') || [])[1];
      if (!key) return null;
      if (!people.has(key)) people.set(key, { key, name: '', href: a.href, pic: '', id: '' });
      const p = people.get(key), text = clean(a.textContent), tag = a.matches('[data-miniprofile]') ? a : a.querySelector('[data-miniprofile]');
      if (text) p.name = text;
      if (tag) p.id = tag.getAttribute('data-miniprofile');
      for (const i of a.querySelectorAll('img')) { const m = picOf(i); if (m) p.pic = m[0].replace(/(_medium|_full)?\.jpg$/, '_medium.jpg'); }
      return p;
    };
    const folk = box => uniq([...box.querySelectorAll('a')].filter(a => !appOf(a)).map(person).filter(Boolean));
    const appsIn = box => uniq([...box.querySelectorAll('a')].map(a => { const id = appOf(a), n = clean(a.textContent); if (id && n) names.set(id, n); return id; }).filter(Boolean));
    // a sentence without what its links say
    const wordsOf = box => { const c = box.cloneNode(true); for (const a of c.querySelectorAll('a')) a.remove(); return clean(c.textContent); };
    const readLine = line => {
      const s = line.querySelector(':scope > span');
      if (!s) return null;
      const face = line.querySelector('.blotter_rollup_avatar a');
      if (face) person(face);
      const apps = appsIn(s), who = folk(s), words = wordsOf(s);
      const ach = [...line.querySelectorAll(':scope > img[title]')].map(i => { const [n, ...d] = i.title.split('\n'); return { pic: i.src, name: clean(n), desc: clean(d.join(' ')), p: null }; });
      if (!who.length) return null;
      if (ach.length && apps.length) return { k: 'ach', who, apps, ach };
      if (apps.length && WISH.test(words)) return { k: 'wish', who, apps };
      if (apps.length && FIRST.test(words)) return { k: 'play', who, apps };
      if (!apps.length && who.length > 1 && PALS.test(words)) return { k: 'pal', who, apps };
      return { k: 'other', who, apps, said: s };
    };
    const adult = e => !!(e && (e.closest('.has_adult_content') || e.querySelector('.has_adult_content')));
    // a status taken back is only hidden
    const gone = b => { const s = b.querySelector('.blotter_userstatus'); return !!s && s.style.display === 'none'; };
    const readBlock = block => {
      if (gone(block)) return [];
      const head = block.querySelector('.blotter_author_block'), roll = block.querySelector('.blotter_daily_rollup');
      if (roll) return [...roll.querySelectorAll('.blotter_daily_rollup_line')].map(readLine).filter(Boolean);
      if (!head) return clean(block.textContent) ? [{ k: 'other', who: [], apps: [], said: block, block }] : [];
      const who = folk(head).slice(0, 1), apps = appsIn(head), q = sel => block.querySelector(sel);
      const own = q('.blotter_gamepurchase'), file = q('.blotter_workshopitempublished'), shot = q('.blotter_screenshot'), review = q('.blotter_recommendation'), status = q('.blotter_userstatus');
      if (own) {
        const inside = q('.blotter_gamepurchase_content'), told = +(/\d+/.exec(wordsOf(head)) || [0])[0];
        let all = uniq([...apps, ...(inside ? appsIn(inside) : [])]);
        // three of many have a picture; the line under them names every one
        if (told > all.length) all = uniq([...all, ...[...block.querySelectorAll('.blotter_gamepurchase_details')].flatMap(appsIn)]);
        // a pack of games has a name and a page, and no game of its own
        const pack = !all.length && [...head.querySelectorAll('a')].find(a => /steampowered\.com/.test(a.href));
        if (pack) { const id = 'pack:' + pack.href, pic = inside && inside.querySelector('img'); games.set(id, bare(id, clean(pack.textContent), pack.href, pic ? pic.src : '')); all.push(id); }
        return all.length ? [{ k: 'own', who, apps: all, n: Math.max(all.length, told), block }] : [{ k: 'other', who, apps, said: head, block }];
      }
      if (file) {
        const fav = !apps.length, name = q('.blotter_workshopitem_title') || q('.dynamiclink_name'), pic = q('.blotter_workshopitem_preview img') || q('.dynamiclink_preview');
        const id = file.getAttribute('data-appid') || '', kind = q('.dynamiclink_type');
        const src = pic ? pic.src.replace(/imw=\d+/, 'imw=512').replace(/imh=\d+/, 'imh=288') : '';
        return [{ k: fav ? 'fav' : 'shop', who, apps: id && id !== '0' ? [id] : apps, name: clean(name && name.textContent), kind: clean(kind && kind.textContent), pic: adult(pic) ? '' : src, veil: adult(pic) ? 'adult' : '', block }];
      }
      if (shot) {
        const pic = q('[id^="ss_gallery"]'), cover = q('.ss_spoiler_cover'), more = [...block.querySelectorAll('.highlight_strip_scroll img')];
        const veil = adult(pic) ? 'adult' : cover && cover.style.display !== 'none' ? 'spoiler' : '';
        return [{ k: 'shot', who, apps, n: Math.max(1, more.length), pic: pic ? pic.src : '', veil, name: clean((q('.blotter_screenshot_title') || {}).textContent), block }];
      }
      if (review) {
        const thumb = q('.vote_header .thumb img, .thumb img'), text = q('.apphub_CardTextContent');
        const said = text && text.cloneNode(true);
        if (said) for (const e of said.querySelectorAll('.date_posted, .early_access_review')) e.remove();
        return [{ k: 'review', who, apps, good: !(thumb && /thumbsDown/i.test(thumb.src)), hours: clean((q('.hours') || {}).textContent), text: clean(said && said.textContent), block }];
      }
      if (status) return [{ k: 'status', who, apps, text: clean((q('.blotter_userstatus_content') || {}).textContent), block }];
      const pic = [...block.querySelectorAll('img')].find(i => !picOf(i) && !i.closest('.blotter_author_block, .commentthread_area') && i.getAttribute('src'));
      return [{ k: 'other', who, apps, said: head, pic: pic && !adult(pic) ? pic.src : '', block }];
    };
    // a game the store's API does not know: taken off the store, or a pack
    const bare = (id, name, href, pic) => ({ id, name, href, poster: '', wide: pic || '', hero: '', small: pic || '', descs: [] });
    const G = id => games.get(id) || bare(id, names.get(id) || '…', '', '');
    // nobody's feed puts pictures for adults only on this page (3 and 4 among Steam's content
    // descriptors): such a game keeps its name, without its art
    const fine = g => !(g.descs || []).some(d => d === 3 || d === 4);
    // the days that were asked for, asleep: the day's time → its blocks, wherever each is by now
    const asleep = new Map();
    const dayOf = el => +(/\d+$/.exec(el.id) || [0])[0];
    // reads the days that are new or have changed, in Steam's list and asleep; gives these days
    const read = () => {
      const news = [], all = new Map(asleep);
      for (const d of document.querySelectorAll('#blotter_content .blotter_day')) all.set(dayOf(d), { el: d, blocks: [...d.querySelectorAll('.blotter_block')] });
      for (const [ts, { el: d, blocks }] of all) {
        if (!ts) continue;
        const was = days.get(ts), sign = blocks.map(b => ['.blotter_author_block', '.blotter_daily_rollup', '.blotter_userstatus_content'].map(k => { const x = b.querySelector(k); return x ? clean(x.textContent).length : 0; }).join('.') + (gone(b) ? '-' : '')).join();
        if (was && was.el === d && was.sign === sign) continue;
        const list = blocks.flatMap(b => { try { return readBlock(b); } catch (e) { return []; } });
        for (const e of list) { e.ts = ts; e.i = evs.push(e) - 1; }
        const now = { ts, el: d, sign, evs: list, fresh: true };
        days.set(ts, now);
        news.push(now);
      }
      return news;
    };
    const inOrder = () => [...days.values()].sort((a, b) => b.ts - a.ts);

    // ── older days ──
    let next = '', origin = '', busy = false, broken = false;
    const startOf = u => +(/[?&]start=(\d+)/.exec(u || '') || [])[1] || 0;
    const hold = () => { if (window.g_BlotterNextLoadURL) { next = window.g_BlotterNextLoadURL; origin = origin || next; window.g_BlotterNextLoadURL = null; } };
    const ask = url => fetch(url, { credentials: 'same-origin', headers: { 'X-Requested-With': 'XMLHttpRequest' }, ...inTime(20000) })
      .then(r => { if (!r.ok) throw new Error('feed ' + r.status); return r.json(); });
    const put = html => {
      const t = document.createElement('template');
      t.innerHTML = html;
      // what your preferences hide is marked as Steam's own script marks it in the page
      try { window.LoadUGCWithNoBlur(); for (const e of t.content.querySelectorAll('[data-descids]')) window.ApplyAdultContentPreferencesHelper(window.$J(e), window.g_ContentDescriptorPreferences, false); } catch (e) { /* `adult` goes by the descriptors then */ }
      for (const el of t.content.querySelectorAll('.blotter_day')) asleep.set(dayOf(el), { el, blocks: [...el.querySelectorAll('.blotter_block')] });
    };
    // A block that slept goes into Steam's list, and its scripts run there as Steam runs them.
    const wake = b => {
      if (b.ownerDocument === document) return;
      const list = document.getElementById('blotter_content'), scripts = [...b.querySelectorAll('script')].map(x => { x.remove(); return x.textContent; });
      let seat = list.querySelector(':scope > .gd-ac-woken');
      if (!seat) { seat = document.createElement('div'); seat.className = 'gd-ac-woken'; list.append(seat); }
      seat.append(b);
      for (const x of scripts) { try { window.$J.globalEval(x); } catch (e) { /* the block stays as it came */ } }
      try { window.Blotter_AddHighlightSliders(); } catch (e) { /* no strip of screenshots */ }
    };
    // The days stand a day apart, so several are asked for at once; the answers name the day that
    // follows each, and only that chain is followed.
    const older = async (n, came) => {
      const from = startOf(next), asked = new Map();
      for (let i = 0; from && i < n; i++) {
        const s = from - i * 86400;
        asked.set(s, ask(next.replace(/([?&]start=)\d+/, '$1' + s)).catch(() => null));
      }
      for (let i = 0; next && i < n; i++) {
        const s = startOf(next), j = await (asked.get(s) || ask(next).catch(() => null));
        if (!j) { broken = true; return; }
        broken = false;
        // the end of the feed is a day that says no
        if (!j.success) { next = ''; return; }
        if (j.blotter_html && !days.has(s)) put(j.blotter_html);
        next = j.next_request || '';
        if (came) came();
      }
    };
    // How rare each achievement is, from Steam's open statistics; the picture's file is its key.
    // A game is asked about once, and kept for the session.
    const shares = new Map();
    const share = id => {
      if (!shares.has(id)) {
        shares.set(id, (async () => {
          const key = 'gd-rare-' + id;
          try { const kept = JSON.parse(sessionStorage.getItem(key) || 'null'); if (kept) return kept; } catch (e) { /* asked anew */ }
          const j = await (await fetch(`https://api.steampowered.com/IPlayerService/GetGameAchievements/v1/?appid=${id}&language=english`, inTime(4000))).json();
          const by = {};
          for (const a of (j.response || {}).achievements || []) by[(a.icon || '').replace(/^.*\/|\..*$/g, '')] = +a.player_percent_unlocked;
          try { sessionStorage.setItem(key, JSON.stringify(by)); } catch (e) { /* not kept */ }
          return by;
        })().catch(() => { shares.delete(id); return {}; }));
      }
      return shares.get(id);
    };
    const rate = list => Promise.all(uniq(list.filter(e => e.k === 'ach').map(e => e.apps[0])).slice(0, 60).map(async id => {
      const by = await share(id);
      for (const e of list) if (e.k === 'ach' && e.apps[0] === id) for (const a of e.ach) { const p = by[a.pic.replace(/^.*\/|\.[^.]*$/g, '')]; if (p != null) a.p = p; }
    }));
    // What the new days need before they can be drawn: the games, and the shares if they are quick.
    // Games that are late put their pictures in when they come (`redo`).
    const equip = async () => {
      const mine = [...days.values()].filter(d => d.fresh), list = mine.flatMap(d => d.evs);
      for (const d of mine) d.fresh = false;
      const want = uniq(list.flatMap(e => e.apps)).filter(id => /^\d+$/.test(id) && !games.has(id));
      let there = !want.length;
      const known = learn(want).catch(() => {}).then(() => { there = true; });
      await Promise.race([Promise.all([known, Promise.race([rate(list), pause(1500)])]), pause(2500)]);
      const lost = uniq(list.flatMap(e => e.who)).filter(p => !p.pic && p.id && !p.asked).slice(0, 16);
      if (lost.length) {
        await Promise.race([pause(900), Promise.all(lost.map(async p => {
          p.asked = true;
          try { const j = await (await fetch(`/miniprofile/${p.id}/json`, inTime(2000))).json(); p.pic = (j.avatar_url || '').replace(/(_medium|_full)?\.jpg$/, '_medium.jpg'); } catch (e) { /* its letter */ }
        }))]);
      }
      for (const d of mine) d.ready = true;
      if (!there) known.then(() => { if (box) redo(mine); });
    };

    // ── the small pieces ──
    let box = null, view = 'day', only = '';
    const q = sel => box.querySelector(sel);
    const ICONS = {
      own: 'M5 8h14l-1 12H6L5 8zm4 0V6.500a3 3 0 0 1 6 0V8', play: 'M8 5.500v13l10.500-6.500z', ach: 'M8 4h8v5a4 4 0 0 1-8 0V4zm0 1.500H4.500V7A3.500 3.500 0 0 0 8 10.500M16 5.500h3.500V7a3.500 3.500 0 0 1-3.500 3.500M12 13v4m-3.500 3h7',
      wish: 'M12 4.500l2.300 4.800 5.200.7-3.800 3.600.9 5.200-4.600-2.500-4.600 2.500.9-5.200-3.800-3.600 5.200-.7z', shop: 'M14.500 6.500a4 4 0 0 0-5.200 5.200L4 17l3 3 5.300-5.300a4 4 0 0 0 5.200-5.200L15 12l-3-3z',
      shot: 'M4 8h4l1.500-2.500h5L16 8h4v11H4zm8 8.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600z', review: 'M5 4h14v16l-7-3.500L5 20z', up: 'M7 11v8H4v-8zm0 0l4-7c1.500 0 2.300 1 2 2.500L12.500 10H18c1.200 0 2 1 1.700 2.200l-1.300 5.300c-.2.900-1 1.500-1.900 1.500H7',
      down: 'M7 13V5H4v8zm0 0l4 7c1.500 0 2.300-1 2-2.500L12.500 14H18c1.200 0 2-1 1.700-2.200l-1.300-5.300C18.200 5.600 17.400 5 16.500 5H7', say: 'M4 5h16v11h-9l-4 4v-4H4z', status: 'M4 5h16v11h-9l-4 4v-4H4z', fav: 'M12 19.500l-7-7a4.300 4.300 0 0 1 7-5 4.300 4.300 0 0 1 7 5z', find: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zm5-1.500L20 20', drop: 'M6 9l6 6 6-6', shut: 'M6 6l12 12M18 6L6 18',
    };
    const icon = k => `<svg class="gd-ac-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;
    const mini = p => (/^\d+$/.test(p.id) ? ` data-miniprofile="${p.id}"` : '');
    const face = (p, s) => `<a class="gd-ac-face" style="--s:${s}px" href="${esc(p.href)}"${mini(p)} data-l="${esc([...(p.name || p.key)][0].toUpperCase())}" tabindex="-1" aria-hidden="true">${p.pic ? img(p.pic) : `<i>${esc([...(p.name || p.key)][0].toUpperCase())}</i>`}</a>`;
    const nameOf = p => `<a class="gd-ac-name" href="${esc(p.href)}"${mini(p)}>${esc(p.name || p.key)}</a>`;
    const faces = (list, s, n) => `<span class="gd-ac-faces" title="${esc(list.map(p => p.name).join(', '))}">${list.slice(0, n).map(p => face(p, s)).join('')}${list.length > n ? `<u>+${list.length - n}</u>` : ''}</span>`;
    const link = g => esc(g.href || (/^\d+$/.test(g.id) ? `https://store.steampowered.com/app/${g.id}/` : '#'));
    const pictureOf = g => (fine(g) ? g.poster || g.wide : '');
    const cover = (g, eager) => `<a class="gd-ac-cover" href="${link(g)}" title="${esc(g.name)}" aria-label="${esc(g.name)}">${pictureOf(g) ? img(pictureOf(g), eager) : `<i>${esc([...g.name][0])}</i>`}</a>`;
    const wideOf = g => (fine(g) ? g.hero || g.wide : '');
    const band = g => (wideOf(g) ? `<div class="gd-ac-band">${img(wideOf(g))}</div>` : '<div class="gd-ac-band gd-none"></div>');
    const spare = g => (wideOf(g) ? band(g) : '');
    const heading = g => `<h4><a href="${link(g)}">${esc(g.name)}</a></h4>`;
    const rarest = list => [...list].sort((a, b) => (a.p == null ? 101 : a.p) - (b.p == null ? 101 : b.p));
    const rare = a => a.p != null && a.p < RARE;
    const share1 = a => (a.p != null ? `<q>${esc(fill(T.of, { p: pct(a.p) }))}</q>` : '');
    const awards = (list, n, s, p, g) => {
      const o = rarest(list), href = p && g ? `${p.href}/stats/${g.id}/achievements/` : '';
      const one = a => `<img class="${rare(a) ? 'gd-rare' : ''}" src="${esc(a.pic)}" alt="${esc(a.name)}" title="${esc([a.name, a.desc, a.p != null ? fill(T.of, { p: pct(a.p) }) : ''].filter(Boolean).join('\n'))}" loading="lazy">`;
      return `<a class="gd-ac-awards" style="--s:${s}px"${href ? ` href="${esc(href)}"` : ''}>${o.slice(0, n).map(one).join('')}${o.length > n ? `<u>+${o.length - n}</u>` : ''}</a>`;
    };
    // what Steam's block says of its ratings and comments now
    const tally = e => {
      const v = e.block.querySelector('.blotter_voters_names'), c = e.block.querySelector('[id$="_totalcount"]'), b = e.block.querySelector('[id^="vote_up_"], [id^="RecommendationVoteUpBtn"]');
      const voters = v ? v.querySelectorAll('a').length : 0;
      return { up: v ? Math.max(voters, +(/\d+/.exec(wordsOf(v).replace(/(\d)[\s.,\u00a0](?=\d{3})/g, '$1')) || [0])[0]) : 0, say: c ? +c.textContent.replace(/\D+/g, '') || 0 : 0, on: !!b && /(^|\s)(active|btn_active)(\s|$)/.test(b.className), can: !!b, talk: !!c };
    };
    const acts = (e, small) => {
      const t = tally(e);
      return `<span class="gd-ac-acts${small ? ' gd-small' : ''}" data-ev="${e.i}">` +
        (t.can ? `<button data-do="rate" aria-pressed="${t.on}" title="${esc(T.rate)}" aria-label="${esc(T.rate)}">${icon('up')}<span>${t.up || (small ? '' : esc(T.rate))}</span></button>` : '') +
        (t.talk ? `<button data-do="talk" title="${esc(T.say)}" aria-label="${esc(T.say)}">${icon('say')}<span>${t.say || (small ? '' : esc(T.say))}</span></button>` : '') + '</span>';
    };
    const recount = list => {
      for (const a of list) {
        const e = evs[+a.dataset.ev], t = document.createElement('template');
        t.innerHTML = acts(e, a.classList.contains('gd-small'));
        if (a.isEqualNode(t.content.firstChild)) continue;
        const had = a.contains(document.activeElement) && document.activeElement.dataset.do;
        a.replaceWith(t.content);
        if (had) { const b = box.querySelector(`.gd-ac-acts[data-ev="${e.i}"] [data-do="${had}"]`); if (b) b.focus({ preventScroll: true }); }
      }
    };
    const day = (ts, o) => new Date((ts + 43200) * 1000).toLocaleDateString(locale, o);
    const ago = ts => Math.round((new Date().setHours(12, 0, 0, 0) / 1000 - ts - 43200) / 86400);
    const big = s => s.charAt(0).toLocaleUpperCase(locale) + s.slice(1);
    const relative = n => big(new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-n, 'day'));
    const when = ts => (ago(ts) < 2 && ago(ts) >= 0 ? relative(ago(ts)) : day(ts, { day: 'numeric', month: 'short' }));
    const by = (p, text, tail) => `<div class="gd-ac-by">${face(p, 30)}<span>${nameOf(p)} ${text}</span>${tail || ''}</div>`;

    // The games a row has no room for are a press away (`spread`). The button names them in its
    // title, and `rows` keeps the row whole: whose it is, what is said of it, its games, and how
    // many more there are that Steam counts and does not name.
    const rows = new Map();
    const others = (key, p, text, list, from, left) => {
      const names = list.slice(from).map(x => G(x.id).name).join(', ');
      rows.set(key, { p, text, list, lost: left - (list.length - from) });
      return `<button class="gd-ac-over" data-games="${esc(key)}" aria-haspopup="dialog" title="${esc(names)}" aria-label="${esc(`+${left}: ${names}`)}">+${left}</button>`;
    };

    // ── the tiles ──
    const ORDER = ['wish', 'own', 'play', 'ach'];
    const SAYS = { own: 'dOwn', play: 'dPlay', wish: 'dWish' };
    // one person's lines about one game, in one sentence
    const did = x => and(ORDER.filter(k => x.k.has(k)).map(k => (k === 'ach' ? count('dAch', x.ach.length) : T[SAYS[k]])));
    const passes = e => !only || e.k === only || (only === 'shop' && e.k === 'fav');
    // A day's events as tiles: what several lines tell of one game comes together, and one
    // person's many games at once, new friends and works for one game are a tile each.
    const tilesOf = d => {
      const out = [], at = new Map(), one = (key, make) => { if (!at.has(key)) { const t = make(); at.set(key, t); out.push(t); } return at.get(key); };
      for (const e of d.evs) {
        if (!passes(e)) continue;
        const p = e.who[0];
        if (e.k === 'pal') one('pal', () => ({ k: 'pal', rows: [] })).rows.push(e.who);
        else if (e.k === 'shop') one(`shop ${p && p.key} ${e.apps[0]}`, () => ({ k: 'shop', p, evs: [] })).evs.push(e);
        else if (!p || !SAYS[e.k] && e.k !== 'ach') out.push({ k: e.k, p, e });
        else if (e.apps.length > 2) out.push({ k: 'many', p, e });
        else {
          for (const id of e.apps) {
            const t = one('game ' + id, () => ({ k: 'game', g: G(id), men: new Map() }));
            if (!t.men.has(p)) t.men.set(p, { p, k: new Set(), ach: [], own: null });
            const x = t.men.get(p);
            x.k.add(e.k);
            if (e.ach) { const have = new Set(x.ach.map(a => a.pic)); x.ach.push(...e.ach.filter(a => !have.has(a.pic))); }
            if (e.k === 'own') x.own = e;
          }
        }
      }
      return out;
    };
    const opens = e => `data-ev="${e.i}" data-do="open"`;
    const veil = e => (e.veil ? `<span class="gd-ac-veil">${esc(T[e.veil])}</span>` : '');
    const DRAW = {
      many: t => {
        const own = t.e.k === 'own', all = t.e.apps, n = Math.max(t.e.n || 0, all.length), says = esc(count(own ? 'ownMany' : 'wishMany', n));
        // a single game more takes the place its "+1" would
        const most = own ? 5 : 6, shown = all.slice(0, n === most + 1 ? n : most), left = n - shown.length;
        const more = left < 1 ? '' : all.length > shown.length ? others('e' + t.e.i, t.p, says, all.map(id => ({ id })), shown.length, left) : `<u class="gd-ac-over">+${left}</u>`;
        return `<article class="gd-ac-tile gd-many"><div class="gd-ac-covers">${shown.map(id => cover(G(id))).join('')}${more}</div>${by(t.p, says, own ? acts(t.e) : '')}</article>`;
      },
      pal: t => `<article class="gd-ac-tile gd-pal"><h5>${esc(T.pal)}</h5>${t.rows.map(r => `<div>${faces(r, 30, 4)}<span>${and(r.map(nameOf))}</span></div>`).join('')}</article>`,
      game: t => {
        const men = [...t.men.values()], ach = men.flatMap(x => x.ach), owners = men.filter(x => x.own), g = t.g;
        if (owners.length || men.length > 1 || ach.length > 2) {
          return `<article class="gd-ac-tile gd-game">${band(g)}<div class="gd-ac-in"><div class="gd-ac-title">${heading(g)}${owners.length === 1 ? acts(owners[0].own) : ''}</div>` + men.map(x => {
            const best = x.ach.length ? rarest(x.ach)[0] : null;
            return by(x.p, esc(did(x)), x.own && owners.length > 1 ? acts(x.own, true) : '') + (x.ach.length ? awards(x.ach, 6, 42, x.p, g) : '') + (best && rare(best) ? `<p><b>${esc(best.name)}</b>${share1(best)}</p>` : '');
          }).join('') + '</div></article>';
        }
        const x = men[0];
        if (ach.length) {
          const best = rarest(ach)[0];
          return `<article class="gd-ac-tile gd-line">${spare(g)}${awards([best], 1, 60, x.p, g)}<div><h5>${esc(best.name)}${ach.length > 1 ? ` <small>${esc(fill(T.rest, { n: ach.length - 1 }))}</small>` : ''}</h5><p><a href="${link(g)}">${esc(g.name)}</a>${rare(best) ? share1(best) : ''}</p>${by(x.p, esc(x.k.size > 1 ? did(x) : ach.length > 1 ? T.dAll : T.dOne))}</div></article>`;
        }
        return `<article class="gd-ac-tile gd-line">${spare(g)}${cover(g)}<div><h5><a href="${link(g)}">${esc(g.name)}</a></h5><p>${esc(x.k.has('play') ? T.lPlay : T.lWish)}</p>${by(x.p, esc(did(x)))}</div></article>`;
      },
      shop: t => {
        const g = t.evs[0].apps[0] && G(t.evs[0].apps[0]);
        return `<article class="gd-ac-tile gd-work"><div class="gd-ac-shots">${t.evs.slice(0, 3).map(e => `<button class="gd-ac-shot" ${opens(e)} title="${esc(e.name)}" aria-label="${esc(e.name || T.open)}">${e.pic ? img(e.pic) : ''}${veil(e)}</button>`).join('')}</div><div class="gd-ac-in"><h5>${esc(t.evs[0].name || T.shop)}${t.evs.length > 1 ? ` <small>${esc(fill(T.rest, { n: t.evs.length - 1 }))}</small>` : ''}</h5>${g ? `<p><a href="${link(g)}">${esc(g.name)}</a></p>` : ''}${by(t.p, esc(count('dShop', t.evs.length)), t.evs.length === 1 ? acts(t.evs[0], true) : '')}</div></article>`;
      },
      fav: ({ p, e }) => `<article class="gd-ac-tile gd-line"><button class="gd-ac-shot gd-square" ${opens(e)} aria-label="${esc(e.name || T.open)}">${e.pic ? img(e.pic) : ''}${veil(e)}</button><div><h5>${esc(e.name)}</h5><p>${esc(e.kind || T.lFav)}</p>${by(p, esc(T.dFav))}</div></article>`,
      shot: ({ p, e }) => {
        const g = e.apps[0] && G(e.apps[0]);
        return `<article class="gd-ac-tile gd-work"><div class="gd-ac-shots"><button class="gd-ac-shot" ${opens(e)} aria-label="${esc(e.name || T.open)}">${e.pic && !e.veil ? img(e.pic) : ''}${veil(e)}${e.n > 1 ? `<span class="gd-ac-n">${e.n}</span>` : ''}</button></div><div class="gd-ac-in"><h5>${g ? `<a href="${link(g)}">${esc(g.name)}</a>` : esc(T.shot)}</h5>${e.name ? `<p>${esc(e.name)}</p>` : ''}${by(p, esc(count('dShot', e.n)), acts(e, true))}</div></article>`;
      },
      review: ({ p, e }) => {
        const g = e.apps[0] && G(e.apps[0]);
        return `<article class="gd-ac-tile gd-game gd-review">${g ? band(g) : ''}<div class="gd-ac-in">${g ? `<div class="gd-ac-title">${heading(g)}</div>` : ''}<div class="gd-ac-verdict ${e.good ? 'gd-good' : 'gd-bad'}">${icon(e.good ? 'up' : 'down')}<span>${esc(e.hours)}</span></div>${e.text ? `<button class="gd-ac-text" ${opens(e)}>${esc(e.text)}</button>` : ''}${by(p, esc(e.good ? T.dYes : T.dNo), acts(e, true))}</div></article>`;
      },
      status: ({ p, e }) => `<article class="gd-ac-tile gd-status"><button class="gd-ac-text" ${opens(e)}>${esc(e.text)}</button>${by(p, esc(T.dSay), acts(e, true))}</article>`,
      // in Steam's words: its sentence, with its links
      other: ({ p, e }) => {
        const g = e.apps[0] && G(e.apps[0]), say = [];
        const walk = n => { for (const c of n.childNodes) { if (c.nodeType === 3) say.push(esc(c.nodeValue)); else if (c.nodeType === 1 && !/^(IMG|PICTURE|SCRIPT|STYLE)$/.test(c.tagName)) { if (c.tagName === 'A' && /^https?:/.test(c.href) && clean(c.textContent)) say.push(`<a href="${esc(c.href)}">${esc(clean(c.textContent))}</a>`); else walk(c); } } };
        walk(e.said);
        const text = say.join(' ').replace(/\s+/g, ' ').replace(/ (?=[.,;:!?])/g, '').trim();
        return `<article class="gd-ac-tile gd-line">${g ? cover(g) : p ? face(p, 48) : ''}<div><p class="gd-ac-said">${text}</p>${e.block ? `<button class="gd-ac-quiet" ${opens(e)}>${esc(T.open)}</button>` : ''}</div></article>`;
      },
    };
    const tile = t => { try { return DRAW[t.k](t); } catch (e) { return ''; } };

    // ── the three views ──
    const columns = () => { const w = q('.gd-ac-feed').clientWidth; return w >= 1180 ? 3 : w >= 740 ? 2 : 1; };
    // Tiles of different heights in columns that end level: each goes to the shortest column, and
    // what is left over is taken up by the art; a column of small tiles alone gets its art for that
    // (gd-tall). A day of small tiles alone stands in even rows.
    // All the days are measured in one go: a layout for each of them took a second.
    const group = (cls, k) => { const e = document.createElement('div'); e.className = cls; if (k) e.style.setProperty('--n', k); return e; };
    const fit = mosaics => {
      const wide = columns(), rest = [];
      for (const m of mosaics) {
        const list = m.gdTiles || (m.gdTiles = [...m.querySelectorAll('.gd-ac-tile')]), n = Math.min(wide, list.length), keep = m.hasAttribute('data-keep');
        if (!n) continue;
        m.className = 'gd-ac-mosaic' + (n === 1 && wide > 1 ? ' gd-one' : '');
        m.style.setProperty('--n', n);
        if (!keep && list.every(t => t.matches('.gd-line, .gd-pal'))) {
          const rows = Math.ceil(list.length / n), least = Math.floor(list.length / rows), over = list.length % rows, out = [];
          for (let k = 0, from = 0; k < rows; k++) { const c = least + (k < over ? 1 : 0), row = group('gd-ac-row', c); row.append(...list.slice(from, from += c)); out.push(row); }
          m.classList.add('gd-rows');
          m.replaceChildren(...out);
          continue;
        }
        for (const t of list) t.classList.remove('gd-tall');
        const first = group('gd-ac-col');
        first.append(...list);
        m.replaceChildren(first);
        rest.push({ m, list, n, keep });
      }
      for (const r of rest) r.tall = new Map(r.list.map(t => [t, t.offsetHeight]));
      for (const { m, list, n, keep, tall } of rest) {
        const cols = [];
        for (let k = 0; k < n; k++) cols.push({ h: 0, e: group('gd-ac-col') });
        for (const t of keep ? list : [...list].sort((a, b) => tall.get(b) - tall.get(a))) { const c = cols.reduce((a, b) => (b.h < a.h - 1 ? b : a)); c.e.append(t); c.h += tall.get(t) + 14; }
        const most = Math.max(...cols.map(c => c.h));
        for (const c of cols) {
          const own = [...c.e.children], line = most - c.h > 70 && !own.some(t => t.matches('.gd-game, .gd-work')) && own.find(t => t.matches('.gd-line') && t.querySelector(':scope > .gd-ac-band'));
          if (line) line.classList.add('gd-tall');
        }
        m.replaceChildren(...cols.map(c => c.e));
      }
    };
    const section = d => {
      const tiles = tilesOf(d);
      if (!tiles.length) return '';
      const who = uniq(tiles.flatMap(t => (t.k === 'pal' ? t.rows.flat() : t.men ? [...t.men.keys()] : [t.p]))).filter(Boolean), n = ago(d.ts);
      return `<section class="gd-ac-day" data-ts="${d.ts}"><header><b>${day(d.ts, { day: 'numeric' }).replace(/\D+/g, '')}</b><h2>${esc(n >= 0 && n < 2 ? relative(n) : big(day(d.ts, { weekday: 'long' })))}<small>${esc(big(new Intl.DateTimeFormat(locale, { month: 'long' }).format(new Date((d.ts + 43200) * 1000))))}</small></h2>${mine ? '' : faces(who, 28, 7)}</header><div class="gd-ac-mosaic">${tiles.map(tile).join('')}</div></section>`;
    };
    // the events of games, flat: one game, one person, one day to each
    const flat = list => list.filter(e => e.who[0] && e.k !== 'other' && passes(e)).flatMap(e => e.apps.map(id => ({ e, k: e.k, p: e.who[0], g: G(id), ts: e.ts, ach: e.ach || [] })));
    const gather = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
    const byGame = list => [...gather(list, x => x.g.id).values()].map(l => ({ g: l[0].g, list: l, men: uniq(l.map(x => x.p)), last: Math.max(...l.map(x => x.ts)) }))
      .sort((a, b) => b.men.length - a.men.length || b.list.length - a.list.length || b.last - a.last);
    const EXTRA = { shop: n => count('dShop', n), shot: n => count('dShot', n), review: (n, l) => (l[0].e.good ? T.dYes : T.dNo), fav: () => T.dFav, status: () => T.dSay };
    // one person and one game, over all the days
    const story = (list, s, n) => {
      const p = list[0].p, x = { p, k: new Set(list.map(e => e.k)), ach: [] }, have = new Set();
      for (const a of list.flatMap(e => e.ach)) if (!have.has(a.pic)) { have.add(a.pic); x.ach.push(a); }
      const parts = [did(x), ...Object.keys(EXTRA).filter(k => x.k.has(k)).map(k => { const l = list.filter(e => e.k === k); return EXTRA[k](l.reduce((a, e) => a + (e.e.n || 1), 0), l); })].filter(Boolean);
      if (!parts.length) return '';
      return `<div class="gd-ac-ev">${face(p, s)}<span>${nameOf(p)} ${esc(and(parts))}<small>${esc(when(Math.max(...list.map(e => e.ts))))}</small></span>${x.ach.length ? awards(x.ach, n, s, p, list[0].g) : ''}</div>`;
    };
    const stories = (r, s, n, most) => { const all = [...gather(r.list, x => x.p.key).values()]; return all.slice(0, most).map(l => story(l, s, n)).join('') + (all.length > most ? `<div class="gd-ac-rest">${faces(uniq(all.slice(most).map(l => l[0].p)), 26, 8)}</div>` : ''); };
    const gamesView = list => `<div class="gd-ac-mosaic" data-keep>${byGame(list).slice(0, 60).map(r => `<article class="gd-ac-tile gd-card">${band(r.g)}<div class="gd-ac-in"><div class="gd-ac-head">${cover(r.g)}<div>${heading(r.g)}${r.men.length > 1 ? `<small>${esc(count('nFriend', r.men.length))}</small>` : ''}</div></div>${stories(r, 34, 3, 4)}</div></article>`).join('')}</div>`;
    const friendsView = list => {
      const rank = { ach: 0, play: 1, own: 2, review: 3, shot: 4, shop: 5, fav: 6, wish: 7, status: 8 }, sign = { play: 'lPlay', own: 'lOwn', wish: 'lWish', shop: 'shop', fav: 'lFav', shot: 'shot', review: 'review', status: 'status' };
      const men = [...gather(list, x => x.p.key).values()].map(l => ({ p: l[0].p, l, games: [...gather(l, x => x.g.id).values()] })).sort((a, b) => b.games.length - a.games.length || b.l.length - a.l.length);
      return men.map(m => {
        const have = new Set(), ach = m.l.flatMap(x => x.ach).filter(a => !have.has(a.pic) && have.add(a.pic)), best = ach.length ? rarest(ach)[0] : null, n = k => uniq(m.l.filter(x => x.k === k).map(x => x.g.id)).length;
        const sum = [n('own') && count('nOwn', n('own')), ach.length && count('nAch', ach.length), n('wish') && count('nWish', n('wish'))].filter(Boolean);
        const order = m.games.map(l => ({ g: l[0].g, ks: uniq(l.map(x => x.k)).sort((a, b) => rank[a] - rank[b]), ach: new Set(l.flatMap(x => x.ach).map(a => a.pic)).size })).sort((a, b) => rank[a.ks[0]] - rank[b.ks[0]])
          .map(r => ({ id: r.g.id, mark: r.ks.filter(k => ICONS[k]).map(k => icon(k) + (k === 'ach' ? `<span>${r.ach}</span>` : '')).join('') + (r.ks.length < 2 && !r.ach ? esc(T[sign[r.ks[0]]] || '') : '') }));
        const most = order.length > 17 ? 16 : 17;
        return `<section class="gd-ac-man"><div class="gd-ac-who">${face(m.p, 72)}<h3>${nameOf(m.p)}</h3><p>${sum.map(esc).join('<br>')}</p></div><div class="gd-ac-games">${order.slice(0, most).map(r => `<div>${cover(G(r.id))}<small>${r.mark}</small></div>`).join('')}${order.length > most ? others('p' + m.p.key, m.p, sum.map(esc).join(' · '), order, most, order.length - most) : ''}</div>` +
          (best ? `<div class="gd-ac-best"><small>${esc(best.p != null && best.p < 20 ? T.rarest : T.some)}</small>${best.p != null && best.p < 20 ? `<div>${awards([best], 1, 56)}<span><b>${esc(best.name)}</b><small>${esc(fill(T.of, { p: pct(best.p) }))}</small></span></div>` : awards(ach, 4, 48)}</div>` : '') + '</section>';
      }).join('');
    };
    const KINDS = ['own', 'ach', 'play', 'wish', 'pal', 'shop', 'shot', 'review', 'status'];
    const pills = () => {
      const have = new Set([...days.values()].flatMap(d => d.evs.map(e => (e.k === 'fav' ? 'shop' : e.k))));
      const one = (k, t) => `<button data-kind="${k}" aria-pressed="${only === k}">${esc(t)}</button>`;
      q('.gd-ac-kinds').innerHTML = one('', T.all) + KINDS.filter(k => have.has(k)).map(k => one(k, T[k])).join('');
      for (const b of q('.gd-ac-views').children) b.setAttribute('aria-pressed', String(b.dataset.view === view));
    };
    // By day the page takes the days in as it is scrolled, some forty tiles at a time.
    let drawn = new Set();
    const AT_ONCE = 40;
    const undrawn = () => inOrder().filter(d => d.ready && !drawn.has(d.ts));
    const draw = () => {
      const feed = q('.gd-ac-feed'), all = inOrder().filter(d => d.ready);
      pills();
      feed.className = 'gd-ac-feed gd-by-' + view;
      drawn = new Set();
      if (view === 'day') { feed.replaceChildren(); grow(); } else {
        const list = flat(all.flatMap(d => d.evs));
        feed.innerHTML = list.length ? `<p class="gd-ac-since">${esc(fill(T.since, { d: day(all[all.length - 1].ts, { day: 'numeric', month: 'long' }) }))}</p>` + (view === 'game' ? gamesView(list) : friendsView(list)) : '';
      }
      if (!feed.children.length && !next && !busy && !undrawn().length) feed.innerHTML = `<p class="gd-ac-none">${esc(T.none)}</p>`;
      if (view !== 'day') fit(feed.querySelectorAll('.gd-ac-mosaic'));
      foot();
    };
    // a day in its place among the days that stand; its mosaic, to be fitted
    const seatDay = d => {
      const feed = q('.gd-ac-feed'), old = feed.querySelector(`:scope > [data-ts="${d.ts}"]`), t = document.createElement('template');
      t.innerHTML = section(d);
      const e = t.content.firstElementChild;
      drawn.add(d.ts);
      if (!e) { if (old) old.remove(); return null; }
      if (old) old.replaceWith(e); else feed.insertBefore(e, [...feed.children].find(x => +x.dataset.ts < d.ts) || null);
      return e.querySelector('.gd-ac-mosaic');
    };
    // the next days, under the ones that stand
    const grow = () => {
      const fresh = [];
      let n = 0;
      for (const d of undrawn()) {
        const m = seatDay(d);
        if (!m) continue;
        fresh.push(m);
        if ((n += m.querySelectorAll('.gd-ac-tile').length) >= AT_ONCE) break;
      }
      fit(fresh);
      pills();
      foot();
      return fresh.length;
    };
    // Days that say something else now: each is drawn anew where it stands, and the page stays
    // where it was scrolled to.
    const redo = list => {
      if (view !== 'day') { const y = scrollY; draw(); scrollTo(0, y); return; }
      const stay = [...q('.gd-ac-feed').children].find(x => x.getBoundingClientRect().bottom > 0), ts = stay && stay.dataset.ts, was = stay && stay.getBoundingClientRect().top;
      fit(list.filter(d => drawn.has(d.ts) || d.ts > Math.max(0, ...drawn)).map(seatDay).filter(Boolean));
      const now = ts && q(`.gd-ac-feed > [data-ts="${ts}"]`);
      if (now && was < 0) scrollBy(0, now.getBoundingClientRect().top - was);
      pills();
      foot();
    };
    const foot = () => {
      const b = q('.gd-ac-older');
      b.hidden = !next;
      b.disabled = busy;
      b.textContent = busy ? T.wait : broken ? T.fail : T.older;
      b.classList.toggle('gd-silent', view === 'day' && !broken && !busy && dry < 3);
    };
    // By day the page goes on as it is scrolled, two days at a time; if a filter finds nothing for
    // a while, or the other views stand, a week more is a button away.
    let dry = 0;
    const load = async n => {
      if (busy || !next) return;
      busy = true;
      foot();
      try { await older(n); read(); await equip(); } catch (e) { broken = true; }
      busy = false;
      if (!box) return;
      if (view === 'day') { dry = grow() ? 0 : dry + 1; foot(); } else draw();
      near();
    };
    const near = () => {
      if (view !== 'day' || !box || q('.gd-ac-page').getBoundingClientRect().bottom > innerHeight + 900) return;
      // a day at a time, and the page is let breathe between them
      if (undrawn().length) { grow(); requestAnimationFrame(near); } else if (!busy && !broken && next && dry < 3) load(2);
    };

    // ── the scene ──
    let scenes = [], shown = '', turn = 0;
    const pictures = new Map();
    // loaded once, with CORS, so that the accent is read off the very image that is shown
    const picture = g => {
      if (!pictures.has(g.id)) {
        pictures.set(g.id, new Promise(done => {
          const p = new Image();
          p.crossOrigin = 'anonymous';
          p.alt = '';
          p.onload = () => done(p);
          p.onerror = () => { pictures.delete(g.id); done(null); };
          p.src = g.hero;
        }));
      }
      return pictures.get(g.id);
    };
    const show = async (r, still) => {
      const my = still ? turn : ++turn, g = r.g;
      shown = g.id;
      for (const b of box.querySelectorAll('.gd-ac-next button')) b.setAttribute('aria-pressed', String(b.dataset.app === shown));
      const p = await Promise.race([picture(g), pause(1500)]);
      if (my !== turn || !box) return;
      const s = q('.gd-ac-scene');
      s.innerHTML = `${cover(g, true)}<div><p>${esc(mine ? T.topMine : T.top)}</p><h1>${esc(g.name)}</h1>${stories(r, 34, 5, 3)}<div class="gd-ac-go"><a href="${link(g)}">${esc(T.store)}</a><a href="${location.origin}/app/${g.id}">${esc(T.hub)}</a></div></div>`;
      if (still) return;
      s.classList.remove('gd-in');
      void s.offsetWidth;
      s.classList.add('gd-in');
      const wear = pic => {
        if (!pic || my !== turn || !box) return;
        const art = q('.gd-ac-art');
        pic.className = 'gd-in';
        art.append(pic);
        const c = accentLocked() ? null : accentFrom(pic);
        if (c) { root.style.setProperty('--gd-accent', c.accent); root.style.setProperty('--gd-accent-ink', c.ink); }
        setTimeout(() => { if (my === turn) for (const old of [...art.children]) if (old !== pic) old.remove(); }, 600);
      };
      if (p) wear(p); else picture(g).then(wear);
    };
    const stage = same => {
      const from = Date.now() / 1000 - WEEK - 43200;
      scenes = byGame(flat([...days.values()].filter(d => d.ts >= from).flatMap(d => d.evs)).filter(x => SAYS[x.k] || EXTRA[x.k] || x.k === 'ach')).filter(r => r.g.hero && r.g.poster && fine(r.g)).slice(0, 5);
      box.classList.toggle('gd-bare', !scenes.length);
      if (!scenes.length) return null;
      q('.gd-ac-next').innerHTML = scenes.length > 1 ? scenes.map(r => `<div><button data-app="${r.g.id}" aria-pressed="false" title="${esc(r.g.name)}" aria-label="${esc(r.g.name)}">${img(r.g.poster, true)}</button>${mine ? '' : faces(r.men, 22, 3)}</div>`).join('') : '';
      // the week has come in, and the same game leads it: its picture stays, its people are told anew
      return show(scenes[0], scenes[0].g.id === same);
    };

    // ── who is in a game, who is online ──
    // Steam's feed does not say it; the friends page does, and is asked when the page is drawn and
    // when it is looked at again after a while.
    let asked = 0;
    const live = async () => {
      if (mine || Date.now() - asked < 180000) return;
      asked = Date.now();
      const doc = new DOMParser().parseFromString(await (await fetch(ME + '/friends/', { credentials: 'same-origin', ...inTime(8000) })).text(), 'text/html');
      const some = sel => [...doc.querySelectorAll('.friend_block_v2' + sel)].map(b => {
        const a = b.querySelector('a[href]'), pic = b.querySelector('.player_avatar img'), body = b.querySelector('.friend_block_content'), small = b.querySelector('.friend_small_text'), m = pic && picOf(pic);
        const name = body && [...body.childNodes].find(n => n.nodeType === 3 && n.nodeValue.trim());
        const lines = small ? [...small.childNodes].map(n => clean(n.textContent)).filter(Boolean) : [];
        return { key: b.id, name: clean(name && name.nodeValue), href: a ? a.href : '#', id: b.getAttribute('data-miniprofile') || '', pic: m ? m[0].replace(/(_medium|_full)?\.jpg$/, '_medium.jpg') : '', game: lines[lines.length - 1] || '' };
      }).filter(p => p.name);
      if (!box) return;
      const playing = some('.in-game'), online = some('.online'), text = clean((document.querySelector('.profile_link_block_text_friends') || {}).textContent);
      const all = text ? `<a class="gd-ac-quiet" href="steam://open/friends/">${esc(text)}</a>` : '';
      const row = q('.gd-ac-now');
      row.innerHTML = (playing.length ? `<h2>${esc(T.now)}</h2>${playing.slice(0, 6).map(p => `<div class="gd-ac-player">${face(p, 34)}<span>${nameOf(p)}<small>${esc(p.game)}</small></span></div>`).join('')}${playing.length > 6 ? faces(playing.slice(6), 34, 6) : ''}` : '') +
        (online.length ? `<h2>${esc(T.online)}</h2>${faces(online, 34, 12)}` : '') + (playing.length || online.length ? all : '');
      row.hidden = !row.children.length;
    };

    // ── a sheet over the page: a block of Steam's, or all the games of a row ──
    // `back` finds who takes the focus again if `from` has been drawn anew; `leave` is run first.
    let sheet = null;
    const shut = () => {
      if (!sheet) return;
      const { over, from, back, leave } = sheet;
      sheet = null;
      if (leave) leave();
      over.remove();
      const to = from && from.isConnected ? from : box.querySelector(back);
      if (to) to.focus({ preventScroll: true });
      again();
    };
    const lay = (name, from, back, leave) => {
      const over = document.createElement('div');
      over.className = 'gd-ac-sheet';
      over.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${esc(name)}" tabindex="-1"><button class="gd-ac-shut" aria-label="${esc(T.close)}" title="${esc(T.close)}">${icon('shut')}</button></div>`;
      box.append(over);
      sheet = { over, from, back, leave };
      over.addEventListener('click', ev => { if (ev.target === over || ev.target.closest('.gd-ac-shut')) shut(); });
      over.addEventListener('keydown', ev => {
        if (ev.key !== 'Tab') return;
        const all = [...over.querySelectorAll('a[href], button, textarea, input, [tabindex="0"]')].filter(x => x.offsetParent && x.tabIndex >= 0), a = document.activeElement;
        const last = all[all.length - 1];
        if (ev.shiftKey && (a === all[0] || a === over.firstElementChild)) { ev.preventDefault(); last.focus(); } else if (!ev.shiftKey && a === last) { ev.preventDefault(); all[0].focus(); }
      });
      return over.firstElementChild;
    };
    const open = (e, from, talk) => {
      if (!e || !e.block || sheet) return;
      wake(e.block);
      const seat = document.createComment('gd'), its = `.gd-ac-acts[data-ev="${e.i}"]`;
      e.block.replaceWith(seat);
      const card = lay((e.who[0] || {}).name || T.open, from, `${its} [data-do="${from ? from.dataset.do : ''}"]`, () => { seat.replaceWith(e.block); recount(box.querySelectorAll(its)); });
      card.append(e.block);
      // a strip of screenshots measures itself; it was folded away until now
      try { window.$J(e.block).find('.highlight_strip_scroll').each(function () { const s = window.$J(this).data('slider'); if (s) s.UpdateRanges(); }); } catch (x) { /* it stays as it was */ }
      const field = talk && e.block.querySelector('textarea.commentthread_textarea');
      (field || card).focus({ preventScroll: true });
    };
    const spread = (key, from) => {
      const r = rows.get(key);
      if (!r || sheet) return;
      const one = x => { const g = G(x.id); return `<div>${cover(g)}${x.mark ? `<small>${x.mark}</small>` : ''}<a href="${link(g)}" tabindex="-1" aria-hidden="true">${esc(g.name)}</a></div>`; };
      const card = lay(r.p.name, from, `[data-games="${CSS.escape(key)}"]`);
      card.insertAdjacentHTML('beforeend', by(r.p, r.text) + `<div class="gd-ac-games">${r.list.map(one).join('')}${r.lost > 0 ? `<u class="gd-ac-over">+${r.lost}</u>` : ''}</div>`);
      card.focus({ preventScroll: true });
    };

    // Steam's list changes by itself: a status was posted or taken back, a rating or a comment has
    // arrived. A moment later the days that say something else are read again.
    let due = 0;
    const again = () => {
      clearTimeout(due);
      due = setTimeout(async () => {
        if (!box || busy || sheet) return;
        const news = read();
        if (news.length) { await equip(); if (box) redo(news); } else recount(box.querySelectorAll('.gd-ac-acts'));
      }, 150);
    };
    // Steam's script brings a post's comments into view once the post is rated. Under the theme's
    // page they lie folded at the page's foot, so each rating threw the page down there, and older
    // days came in after it. In the sheet they are in sight, and the sheet scrolls by itself.
    const steamsScroll = window.ScrollToIfNotInView;
    window.ScrollToIfNotInView = function (what, ...how) {
      const e = typeof what === 'string' ? document.getElementById(what) : what && what.jquery ? what[0] : what;
      if (box && e && e.closest && e.closest('#ModalContentContainer')) return undefined;
      if (box && sheet && e && sheet.over.contains(e)) { e.scrollIntoView({ block: 'nearest' }); return undefined; }
      return steamsScroll ? steamsScroll.call(this, what, ...how) : undefined;
    };

    // ── the frame ──
    const frame = () => {
      const menu = [...document.querySelectorAll('#friendactivity_right_column .profile_menu_item a')].map(a => [a.href, clean(a.textContent)]).filter(x => x[1]);
      const part = re => menu.filter(m => re.test(m[0]));
      const FRONT = /\/(games|friends|groups|inventory|tradeoffers|screenshots)\/?$/, events = document.querySelector('.blotter_eventsblock_sublinks a');
      const main = part(FRONT), rest = [...menu.filter(m => !FRONT.test(m[0])), ...(events ? [[events.href, clean(events.textContent)]] : [])];
      const item = ([href, text]) => `<a href="${esc(href)}">${esc(text)}</a>`;
      const soon = uniq([...document.querySelectorAll('.blotter_eventsblock_content a[href]')].filter(a => clean(a.textContent)).map(a => item([a.href, clean(a.textContent)]))).slice(0, 4);
      return `<div class="gd-ac-all"><div class="gd-ac-art" aria-hidden="true"></div><div class="gd-ac-page">` +
        `<nav class="gd-ac-bar" aria-label="${esc(T.bar)}"><a href="${esc(ME)}/home/"${mine ? '' : ' aria-current="page"'}>${esc(T.title)}</a><a href="${esc(ME)}/myactivity"${mine ? ' aria-current="page"' : ''}>${esc(T.mine)}</a><a href="${esc(ME)}/blotteredit">${esc(T.set)}</a><i></i>` +
        `<span class="gd-ac-links">${main.map(item).join('')}</span><span class="gd-ac-more"><button aria-expanded="false" aria-haspopup="true">${esc(T.more)}${icon('drop')}</button><span class="gd-ac-menu" hidden>${rest.map(item).join('')}</span></span>` +
        `<form action="${location.origin}/search/users/" method="get" role="search">${icon('find')}<input name="text" type="search" autocomplete="off" placeholder="${esc(T.find)}" aria-label="${esc(T.find)}"></form></nav>` +
        `<div class="gd-ac-top"><section class="gd-ac-scene"></section><div class="gd-ac-next"></div></div>` +
        (soon.length ? `<div class="gd-ac-soon"><h2>${esc(T.events)}</h2>${soon.join('')}</div>` : '') +
        `<div class="gd-ac-now" hidden></div>` +
        `<div class="gd-ac-pills"><div class="gd-ac-kinds" role="group"></div><div class="gd-ac-views" role="group">${['day', 'game', ...(mine ? [] : ['man'])].map(v => `<button data-view="${v}" aria-pressed="false">${esc(T[v])}</button>`).join('')}</div></div>` +
        `<div class="gd-ac-post"></div><div class="gd-ac-feed"></div><button class="gd-ac-older" hidden></button></div></div>`;
    };
    // the links that do not fit the bar go into its menu
    const pack = () => {
      const bar = q('.gd-ac-bar'), links = q('.gd-ac-links'), menu = q('.gd-ac-menu');
      for (const a of [...menu.querySelectorAll('[data-in]')]) { a.removeAttribute('data-in'); links.append(a); }
      const moved = [];
      while (links.lastElementChild && bar.scrollWidth > bar.clientWidth + 1) { const a = links.lastElementChild; a.setAttribute('data-in', ''); moved.unshift(a); a.remove(); }
      menu.prepend(...moved);
    };
    const drop = on => { const b = q('.gd-ac-more button'); b.setAttribute('aria-expanded', String(on)); q('.gd-ac-menu').hidden = !on; };
    const listen = () => {
      box.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!ev.target.closest('.gd-ac-more')) drop(false);
        if (!b || ev.target.closest('.gd-ac-sheet, .gd-ac-post')) return;
        const e = evs[+(b.dataset.ev || (b.closest('[data-ev]') || { dataset: {} }).dataset.ev)];
        if (b.dataset.do === 'rate') {
          const steams = e.block.querySelector('[id^="vote_up_"], [id^="RecommendationVoteUpBtn"]');
          if (steams && b.getAttribute('aria-pressed') !== 'true') { wake(e.block); pause(0).then(() => steams.click()); }
        } else if (b.dataset.do) open(e, b, b.dataset.do === 'talk');
        else if (b.dataset.games) spread(b.dataset.games, b);
        else if (b.dataset.app) { const r = scenes.find(x => x.g.id === b.dataset.app); if (r && r.g.id !== shown) show(r); }
        else if (b.dataset.kind != null) { only = b.dataset.kind; dry = 0; draw(); near(); const k = q(`.gd-ac-kinds [data-kind="${only}"]`); if (k) k.focus({ preventScroll: true }); }
        else if (b.dataset.view) { view = b.dataset.view; dry = 0; try { localStorage.setItem('gd-activity-view', view); } catch (x) { /* not kept */ } draw(); near(); }
        else if (b.matches('.gd-ac-older')) { broken = false; dry = 0; load(7); }
        else if (b.closest('.gd-ac-more')) drop(b.getAttribute('aria-expanded') !== 'true');
      });
      box.addEventListener('pointerover', ev => { const b = ev.target.closest('.gd-ac-next button'), r = b && scenes.find(x => x.g.id === b.dataset.app); if (r) picture(r.g); });
      document.addEventListener('keydown', ev => { if (ev.key !== 'Escape' || !box) return; if (sheet) shut(); else drop(false); });
      // a picture that is not there leaves the letter, or nothing
      box.addEventListener('error', ev => {
        const i = ev.target, a = i.tagName === 'IMG' && i.closest('.gd-ac-cover, .gd-ac-face');
        if (a) { const e = document.createElement('i'); e.textContent = a.dataset.l || [...(a.title || '·')][0]; i.replaceWith(e); } else if (i.tagName === 'IMG' && i.closest('.gd-ac-band, .gd-ac-shot')) i.remove();
      }, true);
      addEventListener('scroll', near, { passive: true });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) live().catch(() => {}); });
      let wide = columns(), width = 0;
      new ResizeObserver(() => {
        if (!box || box.clientWidth === width) return;
        width = box.clientWidth;
        pack();
        if (columns() !== wide) { wide = columns(); fit(box.querySelectorAll('.gd-ac-mosaic')); }
      }).observe(box);
      new MutationObserver(again).observe(document.getElementById('blotter_content'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    };

    // ── from nothing to the page ──
    const steams = window.Blotter_InfiniteScrollingCheckForMoreContent;
    let late = false;
    root.classList.add('gd-feed-wait');
    // Steam's loader would run to the end of the feed while its list has no height
    window.Blotter_InfiniteScrollingCheckForMoreContent = () => { if (late && steams) steams(); };
    const giveUp = () => {
      late = true;
      if (box) { box.remove(); box = null; }
      const form = document.getElementById('blotter_statuspost_form'), list = document.getElementById('blotter_content');
      if (form && list && !list.contains(form)) list.prepend(form);
      root.classList.remove('gd-feed-wait', 'gd-feed');
      root.style.removeProperty('--gd-accent');
      root.style.removeProperty('--gd-accent-ink');
      // Steam's list has none of the days that sleep: it goes on from where it stood
      if (origin) { window.g_BlotterNextLoadURL = origin; addEventListener('scroll', window.Blotter_InfiniteScrollingCheckForMoreContent); }
    };
    // Twelve looks, half a second apart, and not six seconds by the clock: Steam's own start of a
    // long first day can hold the page for longer than that, and nothing is wrong with it then.
    let looks = 0;
    const waiting = setInterval(() => { if (++looks > 12) { clearInterval(waiting); giveUp(); } }, 500);
    const sheetReady = new Promise((done, fail) => {
      let n = 0;
      const add = () => {
        const base = findBase();
        if (!base) { if (++n > 40) fail(new Error('no sheet')); else setTimeout(add, 100); return; }
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = base + 'community/activity.css';
        l.addEventListener('load', done, { once: true });
        // refused in a page's first moments (see the store's parts below): asked for again
        l.addEventListener('error', () => { l.remove(); if (++n > 8) fail(new Error('no sheet')); else setTimeout(add, 400); }, { once: true });
        (document.head || root).append(l);
      };
      add();
    });
    (async () => {
      const steamsPage = document.getElementById('ModalContentContainer'), list = document.getElementById('blotter_content');
      if (!steamsPage || !list) throw new Error('another page');
      T = TEXT[lang()]; locale = LOCALE[lang()]; plural = new Intl.PluralRules(locale); listOf = new Intl.ListFormat(locale, { type: 'conjunction' });
      try { const v = localStorage.getItem('gd-activity-view'); if (['day', 'game', 'man'].includes(v) && !(mine && v === 'man')) view = v; } catch (e) { /* by day */ }
      // Steam may have asked for a day already; its answer brings the next address
      for (let i = 0; i < 30 && !window.g_BlotterNextLoadURL; i++) await pause(50);
      hold();
      read();
      const oldest = Math.min(...days.keys(), Date.now() / 1000), left = Math.min(7, Math.round((oldest - (Date.now() / 1000 - WEEK)) / 86400));
      let week = null;
      if (left > 0 && next) {
        busy = true;
        // each day that comes after the page has been drawn joins it, and the scene once all have
        const join = async () => { const news = read(); await equip(); if (box && news.length) { if (view === 'day') near(); else draw(); pills(); } };
        week = older(left, () => { if (box) join().catch(() => {}); }).catch(() => {}).then(() => { busy = false; });
        await Promise.race([week, pause(1500)]);
      }
      const whole = !busy;
      read();
      await Promise.all([equip(), sheetReady]);
      if (late) return;
      box = document.createElement('main');
      box.className = 'gd-ac' + (calm() ? ' gd-calm' : '');
      box.innerHTML = frame();
      steamsPage.before(box);
      const form = document.getElementById('blotter_statuspost_form');
      if (form) q('.gd-ac-post').append(form); else q('.gd-ac-post').remove();
      root.classList.add('gd-feed');
      root.classList.remove('gd-feed-wait');
      clearInterval(waiting);
      listen();
      pack();
      const first = stage();
      draw();
      live().catch(() => {});
      await first;
      near();
      if (whole) return;
      await week;
      read();
      await equip();
      if (!box) return;
      const top = shown, chosen = scenes[0] && shown !== scenes[0].g.id;
      if (chosen) { foot(); near(); return; }
      stage(top);
      if (view === 'day') { foot(); near(); } else draw();
    })().catch(() => { clearInterval(waiting); giveUp(); });
  };
  // ── end of the Activity page ──

  // ── what a page asks the main window, and a game's pictures ──
  // A game's page asks the main window for the game's logo (see storeAssets), and the answer can
  // come back only by the one seat a web view has for its window's messages: SteamClient.
  // BrowserView.RegisterForMessageFromParent holds one listener, a second takes the first one's
  // place, and taking the second off does not bring the first back. Steam's own code sits there
  // where it needs to: GamepadInput (Big Picture), Checkout (PayPal's answer), PinnedView (the
  // overlay). On a game's page in the desktop client nothing does: no script of the page names
  // it, and the theme runs before the store's own application. So there, and only there, the
  // theme stands in front of the seat. What Steam registers later goes through it and gets every
  // message as before; the theme hears only its own answer, and only while it waits for one.
  // Its relay stays seated once it has sat: taking it off would leave the seat empty.
  // A page reached by a link (not the view's first page, not loaded anew) cannot take the seat
  // at all: the client says "Unknown method" for as long as it is open, to Steam's own code as
  // much as to the theme. A blank frame of the page's own can, and a frame shares the page's
  // seat; so on such a page the theme asks from a hidden frame, taken away a second after the
  // answer.
  const seat = (() => {
    const ua = navigator.userAgent || '';
    const shop = location.hostname === 'store.steampowered.com' && /^\/app\/\d+/.test(location.pathname);
    const hub = location.hostname === 'steamcommunity.com' && /^\/app\/\d+\/?$/.test(location.pathname);
    if (!shop && !hub) return null;
    if (!/Valve Steam Client/.test(ua) || /Valve Steam (Tenfoot|GameOverlay)/.test(ua)) return null;
    let B = null;
    try { B = window.SteamClient && window.SteamClient.BrowserView; } catch (e) { return null; }
    if (!B || typeof B.RegisterForMessageFromParent !== 'function' || typeof B.PostMessageToParent !== 'function') return null;
    const own = B.RegisterForMessageFromParent;
    let steam = null, mine = null, seated = false;
    const relay = (...a) => {
      if (mine) { try { mine(...a); } catch (e) { /* the theme's part never stops Steam's */ } }
      if (steam) return steam(...a);
      return undefined;
    };
    // Where the client refuses the page the seat ("Unknown method", above), the theme sits in a
    // frame; if the frame's client is not there yet either, nothing is seated, and the caller
    // tries again a moment later.
    const sit = () => { own.call(B, relay); seated = true; };
    let frame = null, framed = false, leaving = 0;
    const frameRelay = (...a) => { if (mine) { try { mine(...a); } catch (e) { /* only the theme listens here */ } } };
    const sitInFrame = () => {
      if (!frame) {
        frame = document.createElement('iframe');
        frame.setAttribute('aria-hidden', 'true');
        frame.tabIndex = -1;
        frame.style.cssText = 'display:none';
        (document.body || root).append(frame);
      }
      const w = frame.contentWindow;
      const FB = w && w.SteamClient && w.SteamClient.BrowserView;
      if (!FB || typeof FB.RegisterForMessageFromParent !== 'function') throw new Error('no client in the frame yet');
      FB.RegisterForMessageFromParent(frameRelay);
      framed = true;
    };
    try {
      B.RegisterForMessageFromParent = function (fn) {
        const was = steam;
        steam = fn;
        try { sit(); } catch (e) { steam = was; throw e; }
        return { unregister() { if (steam === fn) steam = null; } };
      };
    } catch (e) { return null; }
    if (B.RegisterForMessageFromParent === own) return null;
    return {
      // where the theme hears from: 'page', 'frame', or '' when it cannot yet
      listen(fn) {
        clearTimeout(leaving);
        if (!seated && !framed) {
          try { sit(); } catch (e) {
            try { sitInFrame(); } catch (e2) { return ''; }
          }
        }
        mine = fn;
        return seated ? 'page' : 'frame';
      },
      // The frame goes a second later, never inside its own message: taking a frame away while
      // the client is still in its listener kills the page, and Steam loads it anew (measured).
      // A question asked within that second keeps it.
      done() {
        mine = null;
        clearTimeout(leaving);
        if (frame) leaving = setTimeout(() => { frame.remove(); frame = null; framed = false; }, 1000);
      },
      post(msg, args) { B.PostMessageToParent(msg, args); },
    };
  })();
  // A game's pictures as the store has them now. Newer games keep each picture in a folder of
  // its own, named by a hash (…/apps/<id>/<hash>/library_hero.jpg), and what is left at the
  // plain address is an older picture or nothing (#46). The store's own API lists the current
  // ones; it is asked once per game and the answer kept for the session. Now and then the
  // question fails at once, with no answer at all (measured: in 25 ms, and fine half a second
  // later), so it is asked a second time. If both fail, or the answer takes longer than a second
  // and a half, the plain addresses stand; an answer that comes later is kept for the next visit.
  const storeAssets = id => {
    const dir = `https://shared.steamstatic.com/store_item_assets/steam/apps/${id}/`;
    const plain = { hero: dir + 'library_hero.jpg', logo: dir + 'logo.png', capsule: dir + 'library_600x900_2x.jpg', header: dir + 'header.jpg', wide: dir + 'capsule_616x353.jpg', parent: 0 };
    const key = 'gd-assets-' + id;
    try {
      const kept = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (kept && kept.hero && 'parent' in kept) return Promise.resolve(kept);
    } catch (e) { /* asked anew */ }
    const input = { ids: [{ appid: +id }], context: { language: 'english', country_code: 'US' }, data_request: { include_assets: true, include_screenshots: true } };
    const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input));
    const get = () => fetch(url).then(r => { if (!r.ok) throw new Error('GetItems ' + r.status); return r.json(); });
    const ask = get()
      .catch(() => new Promise(res => setTimeout(res, 400)).then(get))
      .then(j => {
        const item = j.response.store_items[0], a = item.assets;
        const at = n => n ? 'https://shared.steamstatic.com/store_item_assets/' + a.asset_url_format.replace('${FILENAME}', n) : '';
        const shot = ((item.screenshots || {}).all_ages_screenshots || [])[0];
        const got = {
          hero: at(a.library_hero) || plain.hero,
          logo: at(a.library_logo) || plain.logo,
          capsule: at(a.library_capsule_2x || a.library_capsule) || plain.capsule,
          header: at(a.header) || plain.header,
          // for what has no library pictures (a DLC, a soundtrack): the store's wide picture of
          // it, its page's background, its first screenshot, and the game it belongs to
          wide: at(a.main_capsule) || plain.wide,
          back: at(a.raw_page_background),
          shot: shot ? 'https://shared.steamstatic.com/store_item_assets/' + shot.filename : '',
          parent: (item.related_items || {}).parent_appid || 0,
          stamp: a.last_modified || 0,
        };
        try { sessionStorage.setItem(key, JSON.stringify(got)); } catch (e) { /* not kept */ }
        return got;
      });
    return Promise.race([ask, new Promise(res => setTimeout(() => res(plain), 1500))]).catch(() => plain);
  };
  // A game's logo. The store's answer above has none, and the plain logo.png holds whatever logo
  // the game had before its pictures moved to hashed folders: an out-of-date one for about half
  // the games, nothing for others. The client knows the current one, for any game, owned or not:
  // the page asks the main window (desk there) and waits up to four seconds for its answer.
  // The answer is kept in localStorage (gd-app-logos, the 400 last games) for as long as the
  // store's stamp on the game's pictures stays the same, so a game is asked about once.
  const LOGOS = 'gd-app-logos';
  const keptLogos = () => { try { const v = JSON.parse(localStorage.getItem(LOGOS) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const keptLogo = (id, stamp) => {
    const e = keptLogos().find(x => Array.isArray(x) && x[0] === id);
    return e && (!stamp || !e[2] || e[2] === stamp) ? String(e[1] || '') : '';
  };
  const keepLogo = (id, url, stamp) => {
    try {
      const list = keptLogos().filter(x => !Array.isArray(x) || x[0] !== id);
      list.push([id, url, stamp || 0]);
      localStorage.setItem(LOGOS, JSON.stringify(list.slice(-400)));
    } catch (e) { /* asked again next time */ }
  };
  // A question to the main window, answered there by `desk`. They go one at a time, as the seat
  // hears for one: the next waits for the answer, or for the end of the wait. `read` takes the
  // answer out of what the window sends, or gives undefined when it is not the one asked for.
  const askMain = (() => {
    const line = [];
    let busy = false;
    const next = () => {
      const q = busy ? null : line.shift();
      if (!q) return;
      busy = true;
      put(q, v => { busy = false; q.done(v); next(); });
    };
    const put = ({ topic, args, read }, done) => {
      let over = false, t = 0, tries = 0;
      const end = v => {
        if (over) return;
        over = true;
        clearTimeout(t);
        seat.done();
        done(v);
      };
      const hear = (msg, said) => {
        if (msg !== topic) return;
        let a = null;
        try { a = JSON.parse(said); } catch (e) { return; }
        const v = a ? read(a) : undefined;
        if (v !== undefined) end(v);
      };
      // The question goes once the theme is seated (tried a quarter of a second apart, for three
      // seconds), after the page has loaded. A frame's listener reaches the client a moment after
      // it sits down: asked at once, the answer comes back before it and is lost (measured; half a
      // second later it arrives). So from a frame the question waits 0.6 s, and goes once more
      // 1.5 s later if nothing has come. Four seconds without an answer end the wait.
      const go = () => {
        if (over) return;
        const from = seat.listen(hear);
        if (!from) {
          if (++tries < 12) t = setTimeout(go, 250); else end(null);
          return;
        }
        const ask = () => {
          if (over) return;
          try { seat.post(topic + '?', JSON.stringify(args)); } catch (e) { end(null); }
        };
        const first = from === 'frame' ? 600 : 0;
        t = setTimeout(() => end(null), first + 4000);
        setTimeout(ask, first);
        setTimeout(ask, first + 1500);
      };
      if (document.readyState === 'complete') go();
      else {
        let gone = false;
        const once = () => { if (!gone) { gone = true; go(); } };
        addEventListener('load', once, { once: true });
        setTimeout(once, 8000);
      }
    };
    return (topic, args, read) => new Promise(done => {
      if (!seat) { done(null); return; }
      line.push({ topic, args, read, done });
      next();
    });
  })();
  // the logo's address; '' leaves the plain one
  const askLogo = id => askMain('GlassDusk.logo', { appid: Number(id) }, a =>
    (String(a.appid) !== id ? undefined : typeof a.logo === 'string' && /^https:\/\//.test(a.logo) ? a.logo : '')).then(u => u || '');
  // What this PC is made of, for the requirements on a game's page (gameParts): the client knows,
  // a page does not. Asked once in ten minutes at most, as the room on the disks changes.
  const askPc = () => {
    const KEY = 'gd-pc';
    try {
      const kept = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (kept && kept.pc && Date.now() - kept.at < 600000) return Promise.resolve(kept.pc);
    } catch (e) { /* asked anew */ }
    return askMain('GlassDusk.pc', {}, a => (typeof a.os === 'string' ? a : undefined)).then(pc => {
      if (pc) try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), pc })); } catch (e) { /* not kept */ }
      return pc;
    });
  };
  // A logo as the poster shows it. Logo files often carry wide clear margins: the picture is
  // cut to what is drawn in it, so that the logo stands at its full size beside the cover. Some
  // logos come with a soft glow that runs out to the picture's edge (Hades II's current one
  // does): over the scene that edge then shows as a line. When an edge of the logo is mostly glow
  // (neither clear nor solid), the glow is faded out toward every edge; what is solid stays as it
  // is. The logo comes with CORS, so it can be read; the result is a blob of the page's own, with
  // its proportions. Anything that fails leaves the logo as it came.
  const shaped = img => new Promise(done => {
    try {
      const w0 = img.naturalWidth, h0 = img.naturalHeight;
      if (!w0 || !h0 || w0 * h0 > 4e6) { done(null); return; }
      const c0 = document.createElement('canvas');
      c0.width = w0; c0.height = h0;
      const g0 = c0.getContext('2d', { willReadFrequently: true });
      g0.drawImage(img, 0, 0);
      const d0 = g0.getImageData(0, 0, w0, h0).data;
      let top = h0, left = w0, right = -1, bottom = -1;
      for (let y = 0; y < h0; y++) {
        for (let x = 0; x < w0; x++) {
          if (d0[(y * w0 + x) * 4 + 3] > 8) {
            if (y < top) top = y;
            if (y > bottom) bottom = y;
            if (x < left) left = x;
            if (x > right) right = x;
          }
        }
      }
      if (right < 0) { done(null); return; }
      const w = right - left + 1, h = bottom - top + 1;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(c0, left, top, w, h, 0, 0, w, h);
      const px = g.getImageData(0, 0, w, h), d = px.data;
      const alpha = (x, y) => d[(y * w + x) * 4 + 3];
      const glowy = (n, at) => {
        let soft = 0;
        for (let i = 0; i < n; i++) { const a = at(i); if (a > 4 && a < 160) soft++; }
        return soft / n >= .3;
      };
      if (glowy(w, x => alpha(x, 0)) || glowy(w, x => alpha(x, h - 1)) ||
          glowy(h, y => alpha(0, y)) || glowy(h, y => alpha(w - 1, y))) {
        const band = Math.max(8, Math.round(Math.min(w, h) * .14));
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
            if (edge >= band) continue;
            const i = (y * w + x) * 4 + 3, a = d[i];
            if (!a) continue;
            let f = edge / band;
            f = f * f * (3 - 2 * f);
            const k = Math.min(1, Math.max(0, (a - 110) / 110));
            d[i] = Math.round(a * (f + (1 - f) * k));
          }
        }
        g.putImageData(px, 0, 0);
      }
      c.toBlob(b => done(b ? { url: URL.createObjectURL(b), ratio: w / h } : null), 'image/png');
    } catch (e) { done(null); }
  });
  // ── end of the questions ──

  // ── the rest of the community, and the profile ──
  /* Their looks are all in css/community/pages.css, which skin.json attaches by address to the pages
     that are dressed (switch «Community: pages»), so this runs where that sheet is and nowhere else.
     Here is what a sheet cannot do: the bar with the pages of the same menu of Steam's, in Steam's
     own words, and the library's covers for the games of the community's home.
     Your own profile's pages get your menu, all the others (another person's too) the community's.
     The newer pages (the market, the games) have no menu of Steam's to read, so the
     words are kept from the last page that had one. */
  const community = () => {
    const { here, esc, uniq, games, learn } = shop;
    const sheet = document.querySelector('link[href*="/css/community/pages.css"]');
    if (!here || !sheet) return;
    // a few old pages (a forum's search, somebody's posts) come without the client's mark, and every sheet here asks for it
    const client = () => { if (document.querySelector('body:not(.chromeless) .pagecontent')) root.classList.add('DesktopUI'); };
    client();
    // Which of the newer pages this is, said before anything is measured: said later, the whole page
    // is worked out a second time (75 ms on the market). True for a game's Workshop.
    const kindOf = all => {
      const shop = /^\/app\/\d+\/workshop(\/|$)|^\/workshop\/(browse|about)(\/|$)/.test(location.pathname);
      all.toggleAttribute('data-gd-market', /^\/market(\/|$)/.test(location.pathname));
      all.toggleAttribute('data-gd-shop', shop);
      return shop;
    };
    const page = document.getElementById('CommunityTemplate');
    if (page) kindOf(page);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', client, { once: true });
    let known = false;
    const dressed = () => known || (known = getComputedStyle(root).getPropertyValue('--gd-community').trim() === 'theme');
    const clean = s => String(s || '').replace(/\s+/g, ' ').trim(), KEY = 'gd-community-menus';
    const FIND = { en: 'Find friends or players', uk: 'Знайти друзів чи гравців', fr: 'Trouver des amis ou des joueurs', es: 'Buscar amigos o jugadores', it: 'Trova amici o giocatori' };

    const menus = () => {
      const read = name => [...document.querySelectorAll(`#global_header .submenu_${name} a[href]`)].map(a => [a.href, clean(a.textContent)]).filter(x => x[1] && new URL(x[0]).host === location.host);
      const now = { all: read('Community'), own: read('Profile') };
      if (now.all.length) { try { localStorage.setItem(KEY, JSON.stringify(now)); } catch (e) { /* not kept */ } return now; }
      try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
    };
    // Your own profile's address. Steam writes it nowhere on most pages, but /my/ leads to it.
    // Asked once and kept; asked again (once a session) if a profile's address is not the one kept.
    const mine = async path => {
      const K = 'gd-community-me', who = String(window.g_steamID || ''), low = s => String(s || '').toLowerCase();
      if (who && !/^[1-9]\d+$/.test(who)) return false;
      if (who && low(path) === '/profiles/' + who) return true;
      let kept = {};
      try { kept = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { /* nothing kept */ }
      // the newer pages do not say who is looking: what is kept is taken at its word there
      const same = kept.path && (!who || kept.who === who);
      if (same && low(kept.path) === low(path)) return true;
      if (same && sessionStorage.getItem(K)) return false;
      const to = (/^\/(?:id|profiles)\/[^/]+/.exec(new URL((await fetch('/my/', { method: 'HEAD' })).url).pathname) || [])[0];
      if (!to) return false;
      try { localStorage.setItem(K, JSON.stringify({ who: who || kept.who, path: to })); sessionStorage.setItem(K, '1'); } catch (e) { /* not kept */ }
      return low(to) === low(path);
    };
    // which of the menu's pages this one belongs to
    const PART = [[/^(home|myactivity|blotteredit)$/, 'home'], [/^(friends|following|followingallfriends|followinggroups)$/, 'friends'], [/^(games|recommended|reviews|followedgames|achievements|stats)$/, 'games'], [/^groups$/, 'groups'],
      [/^(screenshots|images|videos|myworkshopfiles|guides)$/, 'screenshots'], [/^(badges|gamecards)$/, 'badges'], [/^(inventory|tradeoffers|inventoryhistory|tradehistory)$/, 'inventory'], [/^(edit|allcomments)?$/, '']];
    const bar = async () => {
      const m = menus(), at = /^(\/(?:id|profiles)\/[^/]+)(?:\/([^/]*))?/.exec(location.pathname);
      if (!m) return;
      const own = !!at && await mine(at[1]).catch(() => false);
      const list = own ? m.own : m.all, sub = at && (PART.find(p => p[0].test(at[2] || '')) || [])[1];
      const live = /[?&]subsection=broadcasts\b/.test(location.search);
      const current = href => {
        const u = new URL(href), p = u.pathname.replace(/\/$/, '');
        if (at) return own && p === (sub ? '/my/' + sub : '/my') && sub != null;
        if (!p) return location.pathname === '/' && /broadcasts/.test(u.search) === live;
        return location.pathname === p || location.pathname.startsWith(p + '/');
      };
      const find = esc(FIND[lang()]), nav = document.createElement('nav');
      nav.className = 'gd-cb';
      nav.innerHTML = list.map(([href, text]) => `<a href="${esc(href)}"${current(href) ? ' aria-current="page"' : ''}>${esc(text)}</a>`).join('') +
        `<form action="${location.origin}/search/users/" method="get" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.4 15.4 20 20"/></svg><input name="text" type="search" autocomplete="off" placeholder="${find}" aria-label="${find}"></form>`;
      const was = document.querySelector('.gd-cb');
      if (was) { if (was.innerHTML !== nav.innerHTML) was.replaceWith(nav); return; }
      const page = document.getElementById('responsive_page_template_content') || document.getElementById('ig_bottom') || document.body;
      page.prepend(nav);
    };

    // the community's home: the games you played and the hubs you opened, as covers
    const covers = async () => {
      const cards = [...document.querySelectorAll('.community_home_app_shortcuts .appHubShortcut')].map(e => [e, (/\/app\/(\d+)/.exec((e.querySelector('a[href*="/app/"]') || {}).href) || [])[1]]).filter(c => c[1]);
      if (!cards.length) return;
      await learn(uniq(cards.map(c => c[1])));
      for (const [e, id] of cards) {
        const g = games.get(id);
        if (!g || !g.poster) continue;
        e.style.setProperty('--gd-cover', `url("${encodeURI(g.poster)}")`);
        e.setAttribute('data-gd-cover', '');
      }
    };
    // the badges and the forums: the game stands behind its row
    const art = async () => {
      const rows = [...document.querySelectorAll('.badge_row, a.recent_game_discussion')].map(e => [e, (/\/(?:gamecards|app)\/(\d+)/.exec(e.href || (e.querySelector('a[href*="/gamecards/"]') || {}).href || location.pathname) || [])[1]]).filter(r => r[1]);
      if (!rows.length) return;
      await learn(uniq(rows.map(r => r[1])));
      for (const [e, id] of rows) {
        const g = games.get(id), src = g && (g.hero || g.wide);
        if (src) e.style.setProperty('--gd-art', `url("${encodeURI(src)}")`);
      }
    };
    // A game's hub, and whatever stands under it (a topic, a guide, a picture, an item of the
    // Workshop): the game's art behind the head and its colour for the accent. The address names
    // the game on the hub's own pages; on the others the way to the store does.
    const hub = async () => {
      if (/^\/(?:id|profiles|market|groups)(?:\/|$)/.test(location.pathname)) return;
      const way = document.querySelector('.apphub_OtherSiteInfo a[href*="/app/"], #CommunityTemplate a[href*="store.steampowered.com/app/"]');
      const id = (/^\/(?:app|games)\/(\d+)/.exec(location.pathname) || /[?&]appid=(\d+)/.exec(location.search) || /\/app\/(\d+)/.exec((way || {}).href) || [])[1];
      if (!id) return;
      await learn([id]);
      const g = games.get(id), src = g && (g.hero || g.wide);
      if (!src) return;
      const p = new Image();
      p.crossOrigin = 'anonymous';
      p.onload = () => {
        root.style.setProperty('--gd-hub-art', `url("${encodeURI(src)}")`);
        root.classList.add('gd-hub-art');
        const c = accentLocked() ? null : accentFrom(p);
        if (c) { root.style.setProperty('--gd-accent', c.accent); root.style.setProperty('--gd-accent-ink', c.ink); }
      };
      p.src = src;
    };
    // Pictures are asked for in the size of Steam's narrow page; the theme shows them larger.
    const larger = () => {
      for (const i of document.querySelectorAll('#highlight_player_area img.workshopItemPreviewImageEnlargeable')) i.src = i.src.replace(/imw=\d+&imh=\d+/, 'imw=1280&imh=720');
      const one = document.getElementById('ActualMedia');
      // whole, without the black bars that made it 16:9
      if (one && /[?&]imw=1024&/.test(one.src)) one.src = one.src.replace(/imw=\d+&imh=\d+/, 'imw=1600&imh=1600').replace('letterbox=true', 'letterbox=false');
    };
    // The cards of a hub's section, for the sheet: what kind they are, what shape the pictures are,
    // and which titles are blank (Steam writes one all the same).
    const hubCards = () => {
      const all = document.getElementById('AppHubCards');
      if (!all) return;
      const mark = () => {
        for (const t of all.querySelectorAll('.apphub_CardContentTitle:not([data-gd-bare])')) if (!clean(t.textContent)) t.setAttribute('data-gd-bare', '');
        for (const c of all.querySelectorAll('.apphub_Card:not([data-gd-seen])')) {
          c.setAttribute('data-gd-seen', '');
          const i = c.querySelector('.apphub_CardContentPreviewImage'), w = i && +i.getAttribute('width'), h = i && +i.getAttribute('height');
          // a video's thumbnail is 4:3 with black bars above and below the picture
          if (w && h && !/ytimg|youtube/.test(i.src)) c.style.setProperty('--gd-r', String(Math.round(Math.min(2.7, Math.max(.72, w / h)) * 1000) / 1000));
        }
        const has = k => !!all.querySelector(k), news = has('.Announcement_Card'), said = has('.apphub_UserReviewCardContent'), seen = has('.apphub_Card.ugc, .Broadcast_Card');
        if (!all.querySelector('[data-gd-first]')) all.querySelector('.apphub_Card')?.setAttribute('data-gd-first', '');
        all.setAttribute('data-gd-cards', news + said + seen > 1 ? 'home' : news ? 'news' : said ? 'reviews' : 'pictures');
        root.classList.toggle('gd-wall', /^\/app\/\d+\/?$/.test(location.pathname));
      };
      mark();
      new MutationObserver(mark).observe(all, { childList: true });
    };
    // Steam sorts a hub's new cards into rows one by one, and after each asks the page for a size:
    // each time the whole page is worked out anew, which with a hundred cards on it took seconds.
    // Here the block of new cards is off the page while that lasts, where the same work costs
    // nothing, and comes back in one piece.
    // Before that Steam waits for every picture and moves a bar after each, the whole page again;
    // one slow file held everything under «Loading». The page's code gives the size of nearly all of
    // them, so the cards stand at once and the pictures come into them. Only one of an unknown
    // shape is waited for, a second at most.
    const shape = i => {
      const w = i.naturalWidth || +i.getAttribute('width'), h = i.naturalHeight || +i.getAttribute('height');
      return i.naturalWidth || (w && h) ? [w, h] : /ytimg|youtube/.test(i.src) ? [480, 360] : null;
    };
    const swift = () => {
      const own = window.ShowAppHubCards, wait = window.WaitForContentToLoad;
      if (typeof own !== 'function' || own.gd) return;
      if (typeof wait === 'function' && typeof window.ShowContent === 'function') window.WaitForContentToLoad = function (page) {
        const box = dressed() && document.getElementById(`page${page}`);
        if (!box) return wait.apply(this, arguments);
        let shown = false;
        const show = () => { if (!shown) { shown = true; window.ShowContent(page); } };
        const late = [...box.querySelectorAll('img.apphub_CardContentPreviewImage')].filter(i => !shape(i) && !i.complete);
        if (!late.length) { show(); return; }
        Promise.all(late.map(i => new Promise(done => { i.addEventListener('load', done, { once: true }); i.addEventListener('error', done, { once: true }); }))).then(show);
        setTimeout(show, 1000);
      };
      const fast = function (id, ...rest) {
        const box = typeof id === 'string' && dressed() ? document.getElementById(id) : null;
        if (!box) return own.call(this, id, ...rest);
        const seat = document.createComment(''), fx = window.$J && window.$J.fx, off = fx && fx.off;
        // the size Steam falls back on for a picture that has none yet
        for (const i of box.querySelectorAll('img.apphub_CardContentPreviewImage')) if (!i.preloadImage) { const [width, height] = shape(i) || [512, 288]; i.preloadImage = { width, height }; }
        box.replaceWith(seat);
        // nor do they fade in one after another: that was the whole page again with every frame
        if (fx) fx.off = true;
        try { return own.call(this, box, ...rest); } finally { if (fx) fx.off = off; seat.replaceWith(box); }
      };
      fast.gd = true;
      window.ShowAppHubCards = fast;
    };
    swift();
    // the capture phase at the window: before Steam's own, which begins to lay the cards out
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', swift, { capture: true, once: true });
    // The first page of a game's hub (html.gd-hubfront, css/community/front.css). Steam's is one long
    // wall of everything; here the game stands on top as it does on its store page, then what is
    // new in every section the game has, and after that the wall with all the rest.
    // Every card is Steam's own element, only moved: Steam opens it by one listener on the whole
    // document, and its votes, its author and its warnings find it wherever it stands. The cards
    // are taken once Steam has laid them out in its rows (it waits for the pictures, and gives the
    // links in them their way out). More cards come from Steam's own loader.
    const front = () => {
      const id = (/^\/app\/(\d+)\/?$/.exec(location.pathname) || [])[1];
      const head = document.querySelector('.apphub_HomeHeaderContent'), page = document.getElementById('AppHubContent'), all = document.getElementById('AppHubCards');
      if (!id || !head || !page || !all || /[?&]searchText=[^&]/.test(location.search)) return;
      const W = { en: ['See all', 'Everything else'], uk: ['Усі', 'Усе інше'], fr: ['Tout voir', 'Tout le reste'], es: ['Ver todo', 'Todo lo demás'], it: ['Vedi tutto', 'Tutto il resto'] }[lang()];
      const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(Boolean)); return e; };
      const load = (src, cors) => new Promise((done, fail) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => done(i); i.onerror = fail; i.src = src; });

      // ── the game ──
      const figures = make('div', 'gd-hf-figures'), ways = make('div', 'gd-hf-ways'), name = head.querySelector('.apphub_AppDetails');
      // «45,928 In-Game», «20,821 in Group Chat», «Follow»: a number stands large over its words,
      // and what can be pressed goes to the buttons
      for (const e of head.querySelectorAll('.apphub_Stats .apphub_NumInApp, .apphub_Stats .apphub_Chat')) {
        const said = clean(e.textContent), num = (/\d(?:[\d.,'’\s]*\d)?/.exec(said) || [])[0], way = e.querySelector('a');
        if (num) figures.append(make('div', e.matches('.apphub_NumInApp') ? 'gd-hf-now' : '', make('b', '', num), make('span', '', clean(said.replace(num, ' ').replace(/^[\s:]+|[\s:]+$/g, '')))));
        if (way) ways.append(way);
      }
      const friends = head.querySelector('.apphub_recentFriendsArea'), stats = document.getElementById('statsselect'), store = head.querySelector('.apphub_OtherSiteInfo');
      if (friends) figures.append(friends);
      if (store) ways.prepend(...store.querySelectorAll('a'));
      if (stats) ways.append(stats.parentElement);
      const cover = make('div', 'gd-hf-cover'), links = document.querySelector('.apphub_HomeHeader > .social_links');
      head.prepend(make('div', 'gd-hf-scene', cover, make('div', 'gd-hf-about', name, figures, ways), links));
      root.classList.add('gd-hubfront');
      learn([id]).then(() => load((games.get(id) || {}).poster || '')).then(i => { i.alt = ''; cover.append(i); }).catch(() => cover.remove());
      // the logo in place of the name: the one the client has now (see askLogo), as on the store page
      const logo = async () => {
        const early = keptLogo(id, 0) ? null : askLogo(id), art = await storeAssets(id);
        let url = keptLogo(id, art.stamp);
        if (!url) { url = await (early || askLogo(id)); if (url) keepLogo(id, url, art.stamp); }
        for (const u of uniq([url, art.logo].filter(Boolean))) {
          const cut = await load(u, true).then(shaped).catch(() => null), i = await load(cut ? cut.url : u).catch(() => null);
          if (!i) continue;
          i.className = 'gd-hf-logo';
          i.alt = clean((name.querySelector('.apphub_AppName') || {}).textContent);
          i.style.setProperty('--gd-logo-r', String(Math.round(i.naturalWidth / (i.naturalHeight || 1) * 1000) / 1000));
          name.append(i);
          return;
        }
      };
      if (name) logo().catch(() => { /* the name in letters */ });

      // ── what is new, by kind ──
      const kind = c => (c.matches('.Announcement_Card') ? 'news' : c.querySelector('.apphub_CardContentMain.discussion') ? 'talk' : c.querySelector('.apphub_UserReviewCardContent') ? 'said'
        : c.querySelector('.apphub_CardContentGuideTitle') ? 'guide' : !c.matches('.ugc') ? '' : c.querySelector('.apphub_CardBG.workshop') ? 'shop' : c.querySelector('.apphub_CardContentPlayVideoIcon') ? 'film' : 'pics');
      // what Steam may cover with a warning stays in the wall
      const plain = c => ![c, ...c.querySelectorAll('[data-descids]')].some(e => /\d/.test(e.getAttribute('data-descids') || ''));
      const tab = end => [...document.querySelectorAll('.apphub_sectionTabs a[href]')].find(a => a.pathname.endsWith(`/${end}/`));
      const dress = c => {
        const k = kind(c), i = c.querySelector('.apphub_CardContentPreviewImage');
        c.setAttribute('data-gd-kind', k);
        const cut = () => { const [w, h] = shape(i) || []; if (w) c.style.setProperty('--gd-q', String(Math.round(Math.min(1.9, Math.max(.85, w / h)) * 1000) / 1000)); };
        if (i && k !== 'film') { if (shape(i)) cut(); else i.addEventListener('load', cut, { once: true }); }
        for (const e of c.querySelectorAll('.review_award_aggregated')) if (clean(e.textContent) === '0') e.setAttribute('data-gd-none', '');
        // a piece of news: its first picture goes on top
        const shot = k === 'news' && [...c.querySelectorAll('.apphub_CardTextContent img')].find(x => !x.matches('.emoticon'));
        if (shot) { const p = make('img', 'gd-hf-shot'); p.alt = ''; p.decoding = 'async'; p.onerror = () => p.remove(); p.src = shot.src; c.prepend(p); }
        return c;
      };
      const parts = cards => {
        const take = (k, least, most) => { const l = cards.filter(c => c.getAttribute('data-gd-kind') === k && plain(c)).slice(0, most); return l.length < least ? [] : l; };
        // a heading in Steam's word for the section, and the way there
        const part = (k, l, ...ends) => {
          const to = ends.map(tab).filter(Boolean);
          if (!l.length || (ends.length && !to.length)) return null;
          const tongue = document.documentElement.lang || 'en', words = to.map((a, n) => { const w = clean(a.textContent); return n && !/^de/.test(tongue) ? w.charAt(0).toLocaleLowerCase(tongue) + w.slice(1) : w; });
          let title = words.join(', ');
          try { title = new Intl.ListFormat(tongue, { type: 'conjunction' }).format(words); } catch (e) { /* by commas */ }
          const more = to.length && make('a', '', W[0]);
          if (more) { more.href = to[0].href; more.setAttribute('aria-label', `${title}: ${W[0]}`); }
          const s = make('section', `gd-hf-part gd-hf-${k}`, to.length ? make('h2', '', title, more) : null, make('div', 'gd-hf-set', ...l));
          s.style.setProperty('--gd-n', String(l.length));
          return s;
        };
        // one large picture and the others in twos: an odd number of them
        let pics = take('pics', 3, 9);
        if (pics.length % 2 === 0) pics = pics.slice(0, -1);
        const lists = [part('talk', take('talk', 2, 5), 'discussions'), part('guide', take('guide', 2, 5), 'guides'), part('said', take('said', 2, 3), 'reviews')].filter(Boolean);
        return make('div', 'gd-hf', part('news', take('news', 1, 3)), part('pics', pics, 'screenshots', 'images'), lists.length ? make('div', 'gd-hf-lists', ...lists) : null,
          part('shop', take('shop', 3, 5), 'workshop'), part('film', take('film', 3, 4), 'videos'));
      };

      // ── the wall ──
      // Columns of the theme's own: a new card goes under the shortest one, so what is on the screen
      // never moves when more come.
      const wall = make('div', 'gd-hf-wall'), end = make('div', 'gd-hf-end');
      let cols = [], held = [], set = false;
      const lay = l => {
        // all of them measured at once, out of sight, in a column of the same width
        const gauge = make('div', 'gd-hf-gauge', ...l);
        gauge.style.width = `${cols[0].offsetWidth}px`;
        wall.append(gauge);
        const tall = cols.map(c => c.offsetHeight), size = l.map(c => c.offsetHeight), into = cols.map(() => []);
        // and the browser is told the height, so that a card off the screen need not be worked out
        // (content-visibility in the sheet) and still takes its place to the pixel
        l.forEach((c, i) => { const n = tall.indexOf(Math.min(...tall)); into[n].push(c); tall[n] += size[i] + 16; c.style.containIntrinsicBlockSize = `auto ${size[i]}px`; });
        gauge.remove();
        into.forEach((g, n) => cols[n].append(...g));
      };
      const columns = () => {
        const n = Math.max(1, Math.min(4, Math.floor((wall.clientWidth + 16) / 316)));
        if (n === cols.length || (cols.length && !wall.clientWidth)) return;
        cols = Array.from({ length: n }, () => make('div'));
        wall.replaceChildren(...cols);
        lay(held);
      };
      // Steam asks for more by the page's height; here earlier, before the end is on the screen
      const near = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting) && typeof window.CheckForMoreContent === 'function') window.CheckForMoreContent(); }, { rootMargin: '0px 0px 900px' });
      // Coming back, Steam goes to the place it wrote into the address, but before the cards are in
      // theirs: gone to again once they are, unless the page has been touched since
      const back = +(/[#&]scrollTop=(\d+)/.exec(location.hash) || [])[1] || 0;
      let stay = !back;
      if (back) for (const e of ['wheel', 'pointerdown', 'keydown']) addEventListener(e, () => { stay = true; }, { once: true, passive: true });
      const place = last => { if (stay || document.body.offsetHeight - innerHeight < back) return; scrollTo(0, back); stay = last; };
      const sweep = () => {
        const cards = [...all.querySelectorAll('.apphub_CardRow > .apphub_Card')].map(dress);
        if (!cards.length) return;
        if (!set) {
          set = true;
          const said = document.querySelector('.apphub_HomeHeader .apphub_AllContentText'), box = parts(cards);
          page.prepend(box, make('h2', 'gd-hf-rest', W[1], said), wall, end);
          columns();
          new ResizeObserver(columns).observe(wall);
        }
        const rest = cards.filter(c => c.closest('.apphub_CardRow'));
        held.push(...rest);
        lay(rest);
        // looked at anew: an end that has not left the screen would not be told of again
        near.unobserve(end);
        setTimeout(() => near.observe(end), 60);
        if (!stay) { setTimeout(place, 120, false); setTimeout(place, 900, true); }
      };
      sweep();
      new MutationObserver(sweep).observe(all, { childList: true, subtree: true });
    };
    // The newer pages (the market, a profile's games) have hashes for classes, new ones with every
    // build of Steam's. The few parts a sheet cannot name are found here by what they are, and marked.
    const newer = () => {
      const all = document.getElementById('CommunityTemplate');
      if (!all) return () => {};
      let strip = null;
      const find = () => [...all.querySelectorAll('div')].find(d => d.childElementCount > 1 && d.offsetWidth > 700 && !d.firstElementChild.childElementCount && d.firstElementChild.offsetHeight < 12) || null;
      // what a block is; its ground, if it had one before, goes
      const place = (e, v) => { if (e && e.getAttribute('data-gd-place') !== v) { e.setAttribute('data-gd-place', v); e.removeAttribute('data-gd-part'); } };
      const css = e => getComputedStyle(e), px = v => (/px$/.test(v) ? parseFloat(v) : 0);
      const mark = () => {
        if (!strip || !strip.isConnected) strip = find();
        const shop = kindOf(all);
        if (!strip) return;
        // the thin line over the page, and whose games these are
        place(strip.firstElementChild, 'lid');
        const who = strip.children[1];
        if (who && who.matches('div') && [...who.children].some(d => d.matches('div') && [...d.children].some(a => a.matches('a.Focusable')))) place(who, 'who');
        // a game's Workshop: the hub's sections, the way to the store and the Workshop's own menu
        if (shop) {
          place(strip.querySelector('a[href*="store.steampowered.com/app/"]'), 'store');
          const talk = strip.querySelector('a[href*="/app/"][href$="/discussions/"]'), row = talk && talk.parentElement.parentElement;
          if (row) {
            place(row, 'sections');
            place(row.parentElement, 'top');
            const most = Math.max(...[...row.children].map(d => d.classList.length));
            for (const d of row.children) d.toggleAttribute('data-gd-on', d.classList.length === most);
          }
          const menu = [...strip.querySelectorAll('.Panel > a[href$="/workshop/"]')].map(a => a.parentElement).find(d => d.childElementCount > 2);
          if (menu) {
            place(menu, 'menu');
            const ways = [...menu.children].filter(d => d.matches('a, .Panel')), most = d => [...d.classList].filter(c => !/^gp|focus/i.test(c)).length;
            // the open one has a class more than its like
            for (const d of ways) d.toggleAttribute('data-gd-on', ways.some(o => o !== d && o.tagName === d.tagName && most(d) > most(o)));
          }
          // and the orders of its list: names in a row, the open one has a class more
          const name = [...strip.querySelectorAll('.Panel')].find(d => !d.childElementCount && d.offsetHeight > 27 && d.offsetHeight < 42 && d.parentElement.childElementCount > 2 && [...d.parentElement.children].every(o => o.matches('.Panel') && !o.childElementCount));
          if (name) {
            place(name.parentElement, 'tabs');
            const all = [...name.parentElement.children], most = Math.max(...all.map(d => d.classList.length));
            for (const d of all) d.toggleAttribute('data-gd-on', d.classList.length === most && all.some(o => o.classList.length < most));
          }
        }
        const tabs = all.querySelector('a[href*="/games/?tab="]');
        if (tabs) {
          place(tabs.parentElement, 'tabs');
          // the open one has a class the others lack
          const most = Math.max(...[...tabs.parentElement.children].map(a => a.classList.length));
          for (const a of tabs.parentElement.children) a.toggleAttribute('data-gd-on', a.classList.length === most);
        }
        // what a game's Workshop has: headings in Steam's blue, by the number and not by its variable
        if (shop && /\/about(\/|$)/.test(location.pathname)) for (const e of strip.querySelectorAll('div, span')) if (e.childElementCount < 2 && css(e).color === 'rgb(26, 159, 255)') e.setAttribute('data-gd-part', 'note');
        // Everything is measured first and marked after: a mark between two measurements would have
        // the whole page laid out again, and a list of games is thousands of elements long.
        const put = new Map(), wide = new Map(), flat = [], bare = [];
        const part = e => put.get(e) || e.getAttribute('data-gd-part');
        const within = (e, kinds) => { for (let p = e.parentElement; p && p !== strip; p = p.parentElement) if (kinds.includes(part(p))) return true; return false; };
        const framed = e => { for (let p = e.parentElement; p && p !== strip; p = p.parentElement) if (wide.has(p) || p.hasAttribute('data-gd-wide')) return true; return false; };
        // The rows of a long list come a few at a time, by the hundred in the end. Their look is all
        // in the sheet, so the walk does not go into them; on a game's achievements it only finds
        // the rows that name a group.
        const feats = /\/(achievements|stats)\//.test(location.pathname), ROW = '.Panel[style*="height"] > div[style*="top"]';
        const walk = document.createTreeWalker(strip, NodeFilter.SHOW_ELEMENT, { acceptNode: e => {
          // the order of the list is chosen by names without a ground
          if (e.tagName === 'BUTTON' && !e.hasAttribute('data-gd-bare') && !/DialogButton/.test(e.className) && !e.querySelector('svg, img')) bare.push(e);
          if (e.tagName !== 'DIV') return NodeFilter.FILTER_SKIP;
          if (e.matches(ROW)) {
            if (feats) for (const row of e.children) if (!row.hasAttribute('data-gd-part') && row.offsetHeight >= 20 && row.offsetHeight < 45) put.set(row, 'title');
            return NodeFilter.FILTER_REJECT;
          }
          return e.matches('[data-gd-part], [data-gd-place]:not([data-gd-place=who])') ? NodeFilter.FILTER_SKIP : NodeFilter.FILTER_ACCEPT;
        } });
        for (let e = walk.nextNode(); e; e = walk.nextNode()) {
          const w = e.offsetWidth;
          if (w < 240) continue;
          const c = css(e), h = e.offsetHeight, max = px(c.maxWidth), round = px(c.borderTopLeftRadius);
          const ground = c.backgroundColor !== 'rgba(0, 0, 0, 0)', picture = c.backgroundImage !== 'none';
          if (w < 900) {
            if (w >= 700 && /gradient/.test(c.backgroundImage) && !/url\(/.test(c.backgroundImage)) put.set(e, 'plain');
            else if (h >= 50 && round < 8 && ground && !e.closest('a')) put.set(e, 'box');
            // the filters beside the items
            else if (shop && w <= 340 && h > 260 && picture) put.set(e, 'panel');
            else if (shop && w < 420 && h > 33 && h < 50 && ground && e.matches('.Panel')) put.set(e, 'pick');
            continue;
          }
          // colour laid across the page by an element that has none itself
          for (const p of ['::before', '::after']) {
            const l = getComputedStyle(e, p);
            if (l.content !== 'none' && px(l.width) >= 900 && (l.backgroundImage !== 'none' || l.backgroundColor !== 'rgba(0, 0, 0, 0)')) flat.push(e);
          }
          const held = framed(e);
          if (max >= 900 && max <= (shop ? 1700 : 1320)) wide.set(e, held ? 'in' : '');
          if (within(e, ['panel'])) continue;
          // a band across the whole window: the page has one ground
          if (w >= strip.offsetWidth - 40 && (picture || ground)) { put.set(e, 'plain'); continue; }
          if (/url\(/.test(c.backgroundImage) || h < 30) continue;
          if (round >= 10 && (picture || ground)) put.set(e, 'panel');
          else if (/gradient/.test(c.backgroundImage)) put.set(e, 'plain');
          else if (h >= 200 && ground) put.set(e, 'panel');
          // a low one: a strip of controls, or a row of a list that stands right on the next
          else if (h >= 34 && round < 10 && ground && !e.closest('a') && !within(e, ['bar'])) put.set(e, 'bar');
          // filters beside their results run to the window's edges: as wide as the rest instead
          else if (e.childElementCount === 2 && w > 1520 && !held) {
            const side = e.firstElementChild.offsetWidth;
            if (side >= 240 && side <= 360 && e.lastElementChild.offsetWidth > 900) wide.set(e, '');
          }
        }
        for (const [e, v] of put) e.setAttribute('data-gd-part', v);
        // Marked here and not found by `:has(> [class*=…])`: with [class] or [style] in a `:has()`
        // any change of a class or a style anywhere has the whole page worked out anew.
        for (const e of strip.querySelectorAll('.Panel > [class*="aspectratio_"]')) e.parentElement.setAttribute('data-gd-tile', '');
        for (const e of strip.querySelectorAll('div > [style*="--origin-x"] + a[href$="/market/"]')) e.parentElement.setAttribute('data-gd-hero', '');
        for (const [e, v] of wide) e.setAttribute('data-gd-wide', v);
        for (const e of flat) e.setAttribute('data-gd-flat', '');
        for (const e of bare) e.setAttribute('data-gd-bare', '');
        // whose achievements: the face, the name and the way here
        strip.toggleAttribute('data-gd-feats', feats);
        if (feats && !strip.querySelector('[data-gd-place=head]')) {
          const face = strip.querySelector('a[href*="steamcommunity.com/id/"] img, a[href*="steamcommunity.com/profiles/"] img');
          const head = face && face.closest('a').parentElement;
          if (head && head.childElementCount > 1) place(head, 'head');
        }
        for (const e of strip.querySelectorAll('img:not([data-gd-part])')) if (e.offsetWidth > 1320) e.setAttribute('data-gd-part', 'band');
        // links drawn as buttons share the buttons' first class
        const kinds = new Set([...strip.querySelectorAll('button[class]')].map(b => b.classList[0]).filter(k => k && k !== 'Focusable'));
        for (const a of strip.querySelectorAll('a[class]:not([data-gd-btn])')) if (kinds.has(a.classList[0])) a.setAttribute('data-gd-btn', '');
      };
      mark();
      let due = 0;
      new MutationObserver(() => { if (!due) due = setTimeout(() => { due = 0; mark(); }, 120); }).observe(all, { childList: true, subtree: true });
      // another page in the same document: Steam keeps some of the elements, and the marks with them
      return () => {
        for (const n of ['part', 'place', 'wide', 'on', 'btn', 'flat', 'feats', 'bare', 'tile', 'hero']) for (const e of all.querySelectorAll(`[data-gd-${n}]`)) e.removeAttribute(`data-gd-${n}`);
        strip = null;
        mark();
      };
    };
    // From one newer page to another Steam goes without loading a document: the address changes and
    // the page is drawn in place. The bar and the marks follow. A page the theme does not dress is
    // loaded anew, so that it comes as Steam draws it.
    const NEWER = /^\/market(?:\/|$)|^\/(?:id|profiles)\/[^/]+\/(?:games|achievements|stats)(?:\/|$)|^\/(?:stats\/[^/]+\/)?achievements(?:\/|$)|^\/app\/\d+\/workshop(?:\/|$)|^\/workshop\/(?:browse|about)(?:\/|$)/;
    const follow = again => {
      let path = location.pathname;
      const moved = () => {
        if (location.pathname === path) return;
        path = location.pathname;
        if (document.getElementById('CommunityTemplate') && !NEWER.test(path)) { location.reload(); return; }
        bar().catch(() => { /* the bar stays as it was */ });
        try { again(); } catch (e) { /* Steam's own arrangement */ }
      };
      try { window.navigation.addEventListener('currententrychange', () => setTimeout(moved, 60)); } catch (e) { window.addEventListener('popstate', () => setTimeout(moved, 60)); }
    };
    // the sheet brings others in, and the script can be here before them
    const start = () => {
      // a card of a hub opens its page over the hub, in a frame: no bar there, only the game's accent
      if (root.classList.contains('in_modal')) { root.classList.add('gd-com'); hub().catch(() => { /* the Colors tab's accent */ }); return; }
      // the bar's place stays free until it is in
      bar().catch(() => { /* the page stands without the bar */ }).then(() => root.classList.add('gd-com'));
      hubCards();
      try { front(); } catch (e) { /* the wall alone */ }
      let again = () => {};
      try { again = newer(); } catch (e) { /* Steam's own arrangement */ }
      follow(again);
      covers().catch(() => { /* the games' icons stay */ });
      art().catch(() => { /* plain cards */ });
      hub().catch(() => { /* the dusk alone, the Colors tab's accent */ });
      larger();
    };
    if (dressed()) start(); else sheet.addEventListener('load', start, { once: true });
  };
  // ── end of the community ──

  // The Activity page the theme draws itself; the rest it dresses in place (see `community`).
  // Nothing below is for the community.
  if (/(^|\.)steamcommunity\.com$/.test(location.hostname)) { activity(); community(); return; }
  const webHost = /(^|\.)steampowered\.com$/.test(location.hostname);
  if (webHost) {
    // «Store: game page → Steam» (css/options/app-steam.css): a game's page keeps Steam's layout,
    // in the theme's colours, over the game's art out of focus
    const plainApp = () => getComputedStyle(root).getPropertyValue('--gd-app-page').trim() === 'steam';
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
        ['charts', /^\/charts/], ['account', /^\/account/], ['points', /^\/points/], ['cart', /^\/cart/],
        ['app', /^\/app\/\d+/], ['front', /^\/$/], ['search', /^\/search\/?$/]];
      const PARTS = [
        ['calendar', () => page === 'calendar'],
        ['charts', () => page === 'charts'],
        ['recommender', () => page === 'recommender'],
        ['account', () => page === 'account'],
        ['points', () => page === 'points'],
        ['cart', () => page === 'cart'],
        ['wishlist', () => page === 'wishlist'],
        ['app', () => page === 'app'],
        ['front', () => page === 'front' && front.wanted()],
        ['search', () => page === 'search' && cat.wanted()],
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
      // The store menu strip is the panel whose navigation holds the search form. It is looked for
      // from the form up: a search for the panel itself needs `:has()`.
      let stripSeen = false;
      const takeStrips = () => {
        for (const form of document.querySelectorAll('form[role=search]')) {
          const nav = form.closest('[role=navigation]');
          const strip = nav && nav.parentElement;
          if (!strip || !strip.classList.contains('Panel') || strip.hasAttribute('data-gd-strip')) continue;
          stripSeen = true;
          strip.setAttribute('data-gd-strip', '');
          markStrip(strip);
          new MutationObserver(() => markStrip(strip)).observe(strip, { childList: true, subtree: true });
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
        ['rv', '[data-gd-rv-pop] div:has(> [style*="--pct-left"])', 'data-gd-rv-track'],   // the playtime slider's line
        ['ctn', 'div:not(.Panel) > .Panel.Focusable', 'data-gd-rv-card'],     // a review
        ['ctn', '.Panel.Focusable > div > div:empty:last-child:not(:only-child)', 'data-gd-rv-fade'],   // the fade over a long one
        ['ctn', 'button.Focusable:not(.DialogButton)', 'data-gd-rv-chip'],    // the active-filter chip
        ['rv', 'div:has(> div > [role=img])', 'data-gd-rv-graph'],            // the graph
        ['rv', '[data-gd-rv-graph] > div + div', 'data-gd-rv-recent'],        // its recent months
        ['rv', '[data-gd-rv-graph] > svg', 'data-gd-rv-wedge'],               // the wedge between the two
        ['rv', 'div:has(> div:only-child > div + div.Focusable + span)', 'data-gd-rv-score'],   // the score boxes
        ['rv', 'div:has(> span + div.Focusable > span)', 'data-gd-rv-score'],
        ['rv', 'div:has(> [data-gd-rv-score]) > div:empty', 'data-gd-rv-rule'],  // the lines either side of them
        ['rv', '[role=list] [role=button] > .Panel > div > .Panel', 'data-gd-rv-inner'],         // a card's inside
        ['rv', '[data-gd-rv-inner] a > .Focusable', 'data-gd-rv-thumbwrap'],  // its head: thumb and verdict
        // the thumb, known by the svg in it: while the head is hovered Steam slips a screen-wide
        // tooltip layer, a plain div as well, in front of it, and that one stays unpainted (#23)
        ['rv', '[data-gd-rv-thumbwrap] > div:not([class*=" "]):has(> svg)', 'data-gd-rv-thumb'],
        // the reviewer's PC. First children are skipped: the date row, a long review's text and the
        // "found this helpful" lines have the same shape and come first in their parent; the specs do not (#33)
        ['rv', '[data-gd-rv-inner] .Panel.Focusable > div:not(.Panel):not(.Focusable):not(:first-child):has(> div + div)', 'data-gd-rv-specs'],
      ];
      // The lists of reviews, for the columns: in Steam's wide column the friends' (when there are
      // any) and the most helpful, in the narrow one the recent. The card that opens each column is
      // marked once the columns stand, and anew when the list gets other cards or another width: so
      // "Read more" makes its own column longer and moves nothing across.
      const pinned = new WeakMap();
      const pin = list => {
        const cards = [...list.children], tops = cards.filter(c => c.hasAttribute('data-gd-rv-top')).length;
        if (!list.clientWidth || pinned.get(list) === `${cards.length}/${list.clientWidth}/${tops}`) return;
        for (const c of cards) c.removeAttribute('data-gd-rv-top');
        const at = cards.map(c => c.getBoundingClientRect().left);
        const top = cards.filter((c, i) => i > 0 && at[i] > at[i - 1] + 1);
        for (const c of top) c.setAttribute('data-gd-rv-top', '');
        pinned.set(list, `${cards.length}/${list.clientWidth}/${top.length}`);
      };
      const listSizes = new ResizeObserver(all => requestAnimationFrame(() => { for (const e of all) pin(e.target); }));
      const markColumns = rv => {
        const lists = [...rv.querySelectorAll('[role=list]')].filter(l => l.querySelector('[data-gd-rv-inner]'));
        // a list stands in a section under its title, the sections in Steam's columns
        const columnOf = l => l.parentElement.parentElement;
        const cols = [...new Set(lists.map(columnOf))], sec = cols.length === 2 && cols[0].parentElement;
        if (!sec || cols[1].parentElement !== sec) return;
        sec.setAttribute('data-gd-rv-sec', '');
        for (const c of cols) c.setAttribute('data-gd-rv-part', '');
        for (const l of lists) {
          for (const c of l.children) if (!c.hasAttribute('data-gd-rv-item')) c.setAttribute('data-gd-rv-item', '');
          if (l.hasAttribute('data-gd-rv-list')) { pin(l); continue; }
          l.setAttribute('data-gd-rv-list', columnOf(l) === cols[1] ? 'recent' : 'helpful');
          listSizes.observe(l);
        }
      };
      const markReviews = ctn => {
        const rv = ctn.querySelector('[data-featuretarget=appreviews]');
        for (const [where, shape, attr] of RV_MARKS) {
          const from = where === 'ctn' ? ctn : rv;
          if (from) for (const e of from.querySelectorAll(shape + ':not([' + attr + '])')) e.setAttribute(attr, '');
        }
        if (rv) markColumns(rv);
      };
      let base = '';   // the theme's css folder (findBase)
      const parts = {}, tries = {};
      // a part that has loaded: what the script builds on a page waits for its sheet, so it is
      // never drawn bare
      const ready = name => !!(parts[name] && parts[name].hasAttribute('data-gd-ready'));
      let page = '', last = 0, queued = 0;
      /* The store's front page (switch «Store: front page», css/options/front-steam.css →
         --gd-front): a scene with one game, sections of covers that put their games on it, a shelf
         of deals, a mosaic of lists. Steam's own page changes with every sale, so the theme takes
         no block of it apart. What the lists hold comes from where it always is: your wishlist,
         your recommendations and your tags from the page's own data (GDynamicStore), Steam's
         picks from GHomepage, the best sellers, the new, the coming and the discounted from the
         store's search, asked as the page of results asks it, and each game's pictures, reviews
         and price from the store's API (GetItems), as for a game's page. What you own, ignore or
         have asked Steam not to show is left out. The answers are kept for ten minutes, so coming
         back to the page draws it at once.
         Steam's page stays in the document, folded away, and a button at the end unfolds it. If
         the lists cannot be had, the page is left as Steam draws it. In Big Picture and in the
         overlay it always is: there it is made for a controller, and the game needs the machine. */
      const front = (() => {
        const { HOST, here, esc, pause, uniq, fill, inTime, D, has, owned, config, steamLang, games, learnTags, learn, img, link, price, tagsOf, chips, facts } = shop;
        const KEY = 'gd-front', DATA = 'gd-front-data', FRESH = 600000;
        // Theme language; Steam's own words (prices, the review verdict, tags, "Under 80₴") come in Steam's.
        const TEXT = {
          en: { foryou: 'For you', wish: 'Your wishlist', deals: 'Deals', top: 'Top sellers', fresh: 'New', soon: 'Upcoming',
            cheap: 'Low prices', aslist: 'Open as a list', mydeals: 'Deals for you', popular: 'New and popular', all: 'See all',
            queue: 'Your discovery queue', queued: 'Games picked for you, one by one', start: 'Start', played: 'Because you played {g}',
            rec: 'Recommended for you', view: 'View game', open: 'View', wished: 'On your wishlist', have: 'In library', free: 'Free',
            tba: 'Coming soon', of: '{p}% of {n}', back: 'Back', on: 'Forward', none: 'Nothing here right now.',
            rest: 'Show the rest of Steam’s page', less: 'Hide the rest of Steam’s page' },
          uk: { foryou: 'Для тебе', wish: 'Список бажань', deals: 'Знижки', top: 'Лідери продажів', fresh: 'Новинки', soon: 'Скоро',
            cheap: 'Недорого', aslist: 'Відкрити списком', mydeals: 'Знижки для тебе', popular: 'Нове й популярне', all: 'Усі',
            queue: 'Твоя черга відкриттів', queued: 'Ігри, підібрані для тебе, одна за одною', start: 'Почати', played: 'Якщо подобається {g}',
            rec: 'Радимо тобі', view: 'До гри', open: 'Відкрити', wished: 'У списку бажань', have: 'У бібліотеці', free: 'Безкоштовно',
            tba: 'Скоро', of: '{p}% з {n}', back: 'Назад', on: 'Далі', none: 'Зараз тут порожньо.',
            rest: 'Показати решту сторінки Steam', less: 'Сховати решту сторінки Steam' },
          fr: { foryou: 'Pour vous', wish: 'Liste de souhaits', deals: 'Promotions', top: 'Meilleures ventes', fresh: 'Nouveautés', soon: 'À venir',
            cheap: 'Petits prix', aslist: 'Ouvrir en liste', mydeals: 'Promotions pour vous', popular: 'Nouveautés populaires', all: 'Tout voir',
            queue: 'Votre liste de découvertes', queued: 'Des jeux choisis pour vous, un par un', start: 'Commencer', played: 'Parce que vous avez joué à {g}',
            rec: 'Recommandés pour vous', view: 'Voir le jeu', open: 'Voir', wished: 'Dans vos souhaits', have: 'Dans la bibliothèque', free: 'Gratuit',
            tba: 'Bientôt', of: '{p} % sur {n}', back: 'Précédent', on: 'Suivant', none: 'Rien ici pour le moment.',
            rest: 'Afficher le reste de la page de Steam', less: 'Masquer le reste de la page de Steam' },
          es: { foryou: 'Para ti', wish: 'Lista de deseados', deals: 'Ofertas', top: 'Más vendidos', fresh: 'Novedades', soon: 'Próximamente',
            cheap: 'Precios bajos', aslist: 'Abrir como lista', mydeals: 'Ofertas para ti', popular: 'Nuevo y popular', all: 'Ver todo',
            queue: 'Tu lista de descubrimientos', queued: 'Juegos elegidos para ti, uno a uno', start: 'Empezar', played: 'Porque jugaste a {g}',
            rec: 'Recomendados para ti', view: 'Ver el juego', open: 'Ver', wished: 'En tu lista de deseados', have: 'En la biblioteca', free: 'Gratis',
            tba: 'Próximamente', of: '{p} % de {n}', back: 'Atrás', on: 'Adelante', none: 'Ahora no hay nada aquí.',
            rest: 'Mostrar el resto de la página de Steam', less: 'Ocultar el resto de la página de Steam' },
          it: { foryou: 'Per te', wish: 'Lista dei desideri', deals: 'Offerte', top: 'I più venduti', fresh: 'Novità', soon: 'In arrivo',
            cheap: 'Prezzi bassi', aslist: 'Apri come elenco', mydeals: 'Offerte per te', popular: 'Nuovi e popolari', all: 'Vedi tutto',
            queue: 'La tua coda di scoperta', queued: 'Giochi scelti per te, uno alla volta', start: 'Inizia', played: 'Perché hai giocato a {g}',
            rec: 'Consigliati per te', view: 'Vai al gioco', open: 'Apri', wished: 'Nella lista dei desideri', have: 'Nella libreria', free: 'Gratis',
            tba: 'In arrivo', of: '{p}% su {n}', back: 'Indietro', on: 'Avanti', none: 'Qui per ora non c’è nulla.',
            rest: 'Mostra il resto della pagina di Steam', less: 'Nascondi il resto della pagina di Steam' },
        };
        // what the store's search is asked for; ut1 is Steam's own "under a small sum", in every currency
        const QUERY = {
          deals: 'specials=1', top: 'filter=topsellers', fresh: 'filter=popularnew&sort_by=Released_DESC',
          soon: 'filter=popularcomingsoon', cheap: 'filter=ut1&category1=998&specials=1',
        };
        const SECTIONS = ['foryou', 'wish', 'deals', 'top', 'fresh', 'soon', 'ninety', 'cheap'];
        const off = () => getComputedStyle(root).getPropertyValue('--gd-front').trim() === 'steam';
        // ── what the page knows ──
        const H = () => window.GHomepage || {};
        const known = id => ((window.GStoreItemData || {}).rgAppData || {})[id] || null;
        const cut = id => { const k = known(id), m = k && /data-discount="(\d+)"/.exec(k.discount_block || ''); return m ? +m[1] : 0; };
        const picks = key => ((H().oDisplayLists || {})[key] || []).map(x => String(x.appid || '')).filter(Boolean);
        const appids = list => (list || []).map(x => String((x && x.appid) || x || '')).filter(x => /^\d+$/.test(x));

        const search = async (query, n) => {
          const get = () => fetch(`/search/results/?query&start=0&count=${n}&infinite=1&${query}`, { credentials: 'same-origin', ...inTime(2500) })
            .then(r => { if (!r.ok) throw new Error('search ' + r.status); return r.json(); });
          const j = await get().catch(e => { if (e.name === 'TimeoutError') throw e; return pause(400).then(get); });
          const doc = new DOMParser().parseFromString(j.results_html || '', 'text/html');
          return uniq([...doc.querySelectorAll('a[data-ds-appid]')].map(a => a.dataset.dsAppid).filter(id => /^\d+$/.test(id)));
        };

        // ── the lists: ids first, then the games that may stand in them ──
        let lists = {}, words = {};
        // what Steam keeps from you, by your own word, the theme keeps too
        // and nothing for adults only, which Steam lets among the new and the coming (3 and 4 among
        // its content descriptors, 9130 and 24904 among the players' tags); «See all» holds everything
        const allowed = g => g && !has(D().s_rgIgnoredApps, g.id) && !g.descs.some(d => d === 3 || d === 4) && !g.tagids.some(t => t === 9130 || t === 24904) &&
          !g.tagids.some(t => has(D().s_rgExcludedTags, t)) && !g.descs.some(d => has(D().s_rgExcludedDescIDs, d));
        // over the whole width of the page, and among covers: a game proper, with art of its own
        const showable = g => allowed(g) && !g.mine && !g.type && g.poster && g.hero;
        // in a list with prices: what can be had where you are
        const listed = g => allowed(g) && g.small && (g.now || g.free || g.soon || g.mine);
        const of = (key, test = allowed) => (lists[key] || []).map(id => games.get(id)).filter(g => g && test(g));
        const first = async () => {
          const wish = Object.keys(D().s_rgWishlist || {}), rec = appids(D().s_rgRecommendedApps).filter(id => !owned(id));
          const best = uniq([...picks('main_cluster'), ...picks('heros')]).filter(id => !owned(id));
          const wishCut = wish.filter(id => cut(id)).sort((a, b) => cut(b) - cut(a));
          const [top, fresh, deals, cheap] = await Promise.all([search(QUERY.top, 50), search(QUERY.fresh, 50), search(QUERY.deals, 40), search(QUERY.cheap, 40), learnTags()].map(p => p.catch(() => [])));
          const mixed = [];
          for (let i = 0; i < 16; i++) mixed.push(best[i], rec[i]);
          const played = uniq([...appids(H().rgRecommendedByDeepDiveApps), ...appids(H().rgRecommendedBySteamLabsApps)]).filter(id => !owned(id));
          lists = {
            foryou: uniq([...wishCut.slice(0, 16), ...mixed].filter(Boolean)).slice(0, 44),
            deals: uniq([...wishCut.slice(0, 16), ...rec.filter(id => cut(id)).slice(0, 12), ...picks('sale_tier1').filter(id => !owned(id)).slice(0, 10), ...deals]).slice(0, 48),
            top, fresh, cheap: cheap.filter(id => !owned(id)),
            played: (played.length > 5 ? played : rec.slice(16)).slice(0, 16),
          };
          const ninety = picks('special_deals').filter(id => !owned(id));
          if (ninety.length > 5) lists.ninety = ninety.slice(0, 20);
          const focus = String(H().recommendedByDeepDiveFocusedApp || '');
          const title = sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
          words = { ninety: title('#featured_special_deals .home_section_title'), cheap: title('#sale_under10_area .home_section_title'), played: '' };
          if (!words.ninety) delete lists.ninety;
          // a list or a part of the games that did not come leaves a gap, not the page without them all
          await Promise.allSettled([
            learn(lists.deals.slice(0, 24), true),
            learn(uniq([...lists.foryou, ...top.slice(0, 20), ...fresh.slice(0, 32), ...lists.cheap.slice(0, 16), ...lists.played, ...(focus && played.length > 5 ? [focus] : [])]).filter(id => !lists.deals.slice(0, 24).includes(id))),
          ]);
          // of the wishlist's games on sale, the newest open the page; the rest stand first among
          // the deals, the best known in front
          const wished = lists.deals.filter(id => wishCut.includes(id) && games.has(id)), by = key => (a, b) => games.get(b)[key] - games.get(a)[key];
          const newest = [...wished].sort(by('out')).slice(0, 4);
          lists.foryou = uniq([...newest, ...lists.foryou.filter(id => !wishCut.includes(id)), ...lists.foryou]);
          lists.deals = uniq([...wished.sort(by('n')), ...lists.deals]);
          if (played.length > 5) words.played = (known(focus) || games.get(focus) || {}).name || '';
        };
        // a section opened for the first time fetches the games it is still missing
        const loading = {};
        const load = key => loading[key] || (loading[key] = (async () => {
          if (key === 'wish') {
            const ids = Object.keys(D().s_rgWishlist || {}).slice(-400);
            await learn(ids);
            const shown = ids.map(id => games.get(id)).filter(Boolean);
            // the discounted first, then what is out, then what is still to come
            shown.sort((a, b) => b.off - a.off || a.soon - b.soon || b.n - a.n);
            lists.wish = shown.map(g => g.id);
          } else {
            if (!lists[key] && QUERY[key]) lists[key] = (await search(QUERY[key], 30)).slice(0, 24);
            await learn(lists[key] || []);
          }
          keep();
        })().catch(e => { delete loading[key]; throw e; }));

        // ── kept for ten minutes ──
        const keep = () => {
          try {
            const used = uniq(Object.entries(lists).flatMap(([k, ids]) => (k === 'wish' ? ids.slice(0, 40) : ids)));
                        sessionStorage.setItem(DATA, JSON.stringify({ at: born, by: stamp(), lists, words, tags: genres, games: used.map(id => games.get(id)).filter(Boolean) }));
          } catch (e) { /* not kept */ }
        };
        const stamp = () => [5, steamLang(), config().COUNTRY || ''].join();
        let born = 0, genres = [];
        const recall = () => {
          try {
            const k = JSON.parse(sessionStorage.getItem(DATA) || 'null');
            if (!k || k.by !== stamp() || Date.now() - k.at > FRESH) return false;
            for (const g of k.games) games.set(g.id, g);
            lists = k.lists; words = k.words; genres = k.tags; born = k.at;
            return true;
          } catch (e) { return false; }
        };

        // ── drawing ──
        let T = TEXT.en;
        const tile = g => `<a class="gd-fr-tile" href="${link(g)}" title="${esc(g.name)}" aria-label="${esc(g.name)}">${img(g.poster)}${price(g, T)}</a>`;
        const row = (g, i) => `<a class="gd-fr-row" href="${link(g)}"><u>${i + 1}</u>${img(g.small)}<span class="gd-fr-name"><b>${esc(g.name)}</b><small>${esc(tagsOf(g, 2).join(' · '))}</small></span>${price(g, T)}</a>`;
        const ARROW = { back: 'M8 2 3.5 6 8 10', on: 'M4 2l4.5 4L4 10' };
        const arrow = way => `<button class="gd-fr-arrow" data-way="${way}" aria-label="${esc(T[way])}"><svg viewBox="0 0 12 12"><path d="${ARROW[way]}"/></svg></button>`;
        const head = (title, all, shelf) => `<div class="gd-fr-head"><h2>${esc(title)}</h2>${shelf ? arrow('back') + arrow('on') : ''}${all ? `<a class="gd-fr-all" href="${HOST}${esc(all)}">${esc(T.all)}</a>` : ''}</div>`;
        const openTile = g => `<a class="gd-fr-open" href="${link(g)}">${img(g.poster)}<span class="gd-fr-page"><h3>${esc(g.name)}</h3><span class="gd-fr-tags">${chips(g, 3)}</span><p>${esc(g.desc)}</p>` +
          `<span class="gd-fr-shots">${g.shots.slice(0, 3).map(s => img(s.replace(/\.(\d+x\d+\.)?jpg/, '.600x338.jpg'))).join('')}</span><span class="gd-fr-foot">${price(g, T, true)}<span class="gd-fr-go">${esc(T.open)}</span></span></span></a>`;
        const pane = (area, title, all, body) => (body ? `<section class="gd-fr-pane" style="grid-area:${area}">${head(title, all)}${body}</section>` : '');
        const ALL = { foryou: 'recommender/', wish: 'wishlist/', deals: 'search/?specials=1', top: 'search/?filter=topsellers', fresh: 'search/?filter=popularnew&sort_by=Released_DESC',
          soon: 'search/?filter=popularcomingsoon', ninety: 'sale/special_deals', cheap: 'search/?filter=ut1&category1=998&specials=1' };
        const nameOf = key => words[key] || T[key];

        const scene = g => {
          return `<a class="gd-fr-cover" href="${link(g)}" tabindex="-1" aria-hidden="true">${img(g.poster, true)}</a><div class="gd-fr-text"><h1>${esc(g.name)}</h1>` +
            `<div class="gd-fr-line">${facts(g, T, LOCALE[lang()])}</div><p>${esc(g.desc)}</p>` +
            `<div class="gd-fr-line">${chips(g, 4)}${g.wished ? `<span class="gd-fr-tag gd-mine">${esc(T.wished)}</span>` : ''}</div>` +
            `<div class="gd-fr-buy">${price(g, T, true)}<a class="gd-fr-go" href="${link(g)}">${esc(T.view)}</a></div></div>`;
        };
        const page = () => {
          const strip = of('foryou', showable).slice(0, 12);
          const deals = of('deals', g => showable(g) && g.off && !strip.includes(g)), open = deals.find(g => g.shots.length > 2);
          const shelf = deals.filter(g => g !== open).slice(0, 14);
          const queue = uniq([...of('played', showable), ...of('foryou', showable).slice(12)]).slice(0, 3);
          const played = of('played', g => showable(g) && !strip.includes(g)).slice(0, 14);
          const top = of('top', listed).slice(0, 8), fresh = of('fresh', listed).slice(0, 8);
          const cheap = of('cheap', g => showable(g) && g.off).slice(0, 4);
          return `<div class="gd-fr-art" aria-hidden="true"></div><div class="gd-fr-in">` +
            `<section class="gd-fr-scene"></section>` +
            `<div class="gd-fr-pills" role="group">${SECTIONS.filter(k => (k === 'ninety' ? lists.ninety : k === 'wish' ? wishes : true)).map(k => `<button class="gd-fr-pill" data-key="${k}" aria-pressed="false">${esc(nameOf(k))}</button>`).join('')}<a class="gd-fr-aslist">${esc(T.aslist)}</a></div>` +
            `<div class="gd-fr-strip"></div>` +
            (shelf.length > 3 ? `<section>${head(T.mydeals, ALL.deals, true)}<div class="gd-fr-shelf${open ? ' gd-tall' : ''}">${open ? openTile(open) : ''}${shelf.map(tile).join('')}</div></section>` : '') +
            `<div class="gd-fr-grid">${pane('top', T.top, ALL.top, top.map(row).join(''))}${pane('fresh', T.popular, ALL.fresh, fresh.map(row).join(''))}` +
            `<a class="gd-fr-pane gd-fr-queue" style="grid-area:queue" href="${HOST}explore/"><span class="gd-fr-fan">${queue.map(g => img(g.poster)).join('')}</span><span class="gd-fr-over"><b>${esc(T.queue)}</b><span>${esc(T.queued)}</span><span class="gd-fr-go">${esc(T.start)}</span></span></a>` +
            pane('more', nameOf('cheap'), ALL.cheap, cheap.length ? `<div class="gd-fr-four">${cheap.map(tile).join('')}</div>` : '') +
            (genres.length ? `<nav class="gd-fr-pane gd-fr-tagrow" style="grid-area:tags">${genres.map(([id, name]) => `<a class="gd-fr-genre" href="${HOST}search/?tags=${id}">${esc(name)}</a>`).join('')}</nav>` : '') + '</div>' +
            (played.length > 5 ? `<section>${head(words.played ? fill(T.played, { g: words.played }) : T.rec, 'recommender/', true)}<div class="gd-fr-shelf">${played.map(tile).join('')}</div></section>` : '') +
            `<button class="gd-fr-rest" aria-expanded="false">${esc(T.rest)}</button></div>`;
        };

        // ── the scene and its strip ──
        let box = null, state = '', turn = 0, shown = '', section = '', wishes = 0;
        const q = sel => box.querySelector(sel);
        // The picture is loaded once, with CORS, so that the accent can be read off the very image
        // that is shown.
        const pictures = new Map();
        const picture = g => {
          if (!pictures.has(g.id)) {
            pictures.set(g.id, new Promise(done => {
              const p = new Image();
              p.crossOrigin = 'anonymous';
              p.alt = '';
              p.onload = () => done(p);
              p.onerror = () => { pictures.delete(g.id); done(null); };
              p.src = g.hero;
            }));
          }
          return pictures.get(g.id);
        };
        const wear = p => {
          const c = p && !accentLocked() ? accentFrom(p) : null;
          if (!c) return;
          root.style.setProperty('--gd-accent', c.accent);
          root.style.setProperty('--gd-accent-ink', c.ink);
        };
        const mark = () => {
          for (const a of q('.gd-fr-strip').children) {
            if (a.dataset.app === shown) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
          }
        };
        // The game that comes on stage: marked in the strip at once, and shown, words, art and
        // accent together, when its picture is there, or after a second and a half without it.
        const show = async g => {
          const my = ++turn;
          shown = g.id;
          mark();
          const p = await Promise.race([picture(g), pause(1500)]);
          if (my !== turn || !box) return;
          const scenery = q('.gd-fr-scene');
          scenery.innerHTML = scene(g);
          scenery.classList.remove('gd-in');
          void scenery.offsetWidth;
          scenery.classList.add('gd-in');
          const put = pic => {
            if (!pic || my !== turn || !box) return;
            const art = q('.gd-fr-art');
            pic.className = 'gd-in';
            art.append(pic);
            wear(pic);
            // the picture under the new one goes once it is covered
            setTimeout(() => { if (my === turn) for (const old of [...art.children]) if (old !== pic) old.remove(); }, 600);
          };
          if (p) put(p); else picture(g).then(put);
        };
        const pick = async key => {
          section = key;
          for (const b of box.querySelectorAll('.gd-fr-pill')) b.setAttribute('aria-pressed', String(b.dataset.key === key));
          q('.gd-fr-aslist').href = HOST + ALL[key];
          const strip = q('.gd-fr-strip');
          strip.classList.add('gd-busy');
          try { await load(key); } catch (e) { /* what there is, is shown */ }
          if (section !== key || !box) return;
          const list = of(key, showable).slice(0, 12);
          strip.classList.remove('gd-busy');
          strip.innerHTML = list.length ? list.map(g => `<a href="${link(g)}" data-app="${g.id}" title="${esc(g.name)}" aria-label="${esc(g.name)}">${img(g.poster, true)}</a>`).join('') : `<div class="gd-fr-none">${esc(T.none)}</div>`;
          if (list.length && !list.some(g => g.id === shown)) await show(list[0]); else mark();
        };
        const slide = shelf => {
          const [back, on] = shelf.parentElement.querySelectorAll('.gd-fr-arrow');
          back.disabled = shelf.scrollLeft < 4;
          on.disabled = shelf.scrollLeft > shelf.scrollWidth - shelf.clientWidth - 4;
        };
        const listen = () => {
          box.addEventListener('click', e => {
            const pill = e.target.closest('.gd-fr-pill'), step = e.target.closest('.gd-fr-arrow'), cover = e.target.closest('.gd-fr-strip > a');
            if (pill) { if (pill.dataset.key !== section) pick(pill.dataset.key); }
            else if (step) {
              const shelf = step.closest('section').querySelector('.gd-fr-shelf');
              shelf.scrollBy({ left: (step.dataset.way === 'on' ? 1 : -1) * shelf.parentElement.clientWidth * .8, behavior: calm() ? 'auto' : 'smooth' });
            } else if (cover) {
              // a cover puts its game on the scene; pressed again, or with a key that opens
              // another tab, it leads to the game as any link does
              if (cover.dataset.app === shown || e.ctrlKey || e.shiftKey || e.metaKey) return;
              e.preventDefault();
              show(games.get(cover.dataset.app));
            } else if (e.target.closest('.gd-fr-rest')) unfold();
          });
          // what is pointed at is fetched ahead of the click
          box.addEventListener('pointerover', e => {
            const pill = e.target.closest('.gd-fr-pill'), cover = e.target.closest('.gd-fr-strip > a');
            if (pill) load(pill.dataset.key).catch(() => {}); else if (cover) picture(games.get(cover.dataset.app));
          });
          // a cover whose picture is not there leaves its place to the next
          box.addEventListener('error', e => {
            const a = e.target.tagName === 'IMG' && e.target.closest('.gd-fr-tile, .gd-fr-strip > a');
            if (a && a.dataset.app !== shown) a.remove();
          }, true);
          for (const shelf of box.querySelectorAll('.gd-fr-shelf')) {
            slide(shelf);
            shelf.addEventListener('scroll', () => slide(shelf), { passive: true });
          }
        };
        // Steam's own page, under the theme's. Its carousels hear of the new size as of a window's.
        const videos = play => {
          for (const v of document.querySelectorAll('.home_page_body_ctn video')) {
            if (!play) v.pause(); else if (v.autoplay) { v.muted = true; v.play().catch(() => {}); }
          }
        };
        const unfold = () => {
          const all = root.classList.toggle('gd-front-all'), b = q('.gd-fr-rest');
          b.textContent = all ? T.less : T.rest;
          b.setAttribute('aria-expanded', String(all));
          videos(all);
          if (all) dispatchEvent(new Event('resize'));
        };

        // ── from nothing to the page ──
        let waiting = 0, late = false;
        // Steam's page is folded away before the theme's is there only if the theme drew one the
        // last time. If nothing has been drawn in five seconds, it is back, and it stays: a page
        // is not taken from under someone who has begun to read it.
        const early = () => {
          if (!here || state || off()) return;
          state = 'waiting';
          let was = '';
          try { was = localStorage.getItem(KEY); } catch (e) { /* as the first time */ }
          if (was === '1') root.classList.add('gd-front-wait');
          late = false;
          waiting = setTimeout(() => { late = true; root.classList.remove('gd-front-wait'); }, 5000);
        };
        const data = async () => {
          for (let i = 0; i < 50; i++) {
            if (D().m_bLoadComplete && (H().bUserDataReady || H().oDisplayLists)) break;
            await pause(100);
          }
          born = Date.now();
          genres = (D().s_rgRecommendedTags || []).slice(0, 12).map(t => [t.tagid, t.name]);
          await first();
          keep();
        };
        const build = async () => {
          state = 'building';
          try {
            if (recall()) await learnTags().catch(() => {}); else await data();
            const steams = document.querySelector('.home_page_body_ctn');
            if (state !== 'building' || !steams) return;
            if (late) throw new Error('too late');
            if (of('foryou', showable).length < 6 && of('top').length < 6) throw new Error('nothing to show');
            T = TEXT[lang()];
            wishes = Object.keys(D().s_rgWishlist || {}).length || (lists.wish || []).length;
            box = document.createElement('main');
            box.className = 'gd-fr' + (calm() ? ' gd-calm' : '');
            box.innerHTML = page();
            const start = of('foryou', showable).length > 5 ? 'foryou' : 'top';
            steams.before(box);
            listen();
            root.classList.add('gd-front');
            root.classList.remove('gd-front-wait');
            videos(false);
            state = 'done';
            try { localStorage.setItem(KEY, '1'); } catch (e) { /* the first time again */ }
            await pick(start);
          } catch (e) {
            if (box) { box.remove(); box = null; }
            root.classList.remove('gd-front', 'gd-front-wait');
            state = 'failed';
          } finally { clearTimeout(waiting); }
        };
        const stop = () => {
          if (!state) return;
          clearTimeout(waiting);
          if (box) { box.remove(); box = null; root.style.removeProperty('--gd-accent'); root.style.removeProperty('--gd-accent-ink'); }
          root.classList.remove('gd-front', 'gd-front-wait', 'gd-front-all');
          state = '';
        };
        const tick = () => {
          if (off()) { if (state) { stop(); try { localStorage.removeItem(KEY); } catch (e) { /* no matter */ } } return; }
          if (here && (state === '' || state === 'waiting')) build();
        };
        return { early, tick, stop, wanted: () => here && !off() };
      })();
      /* The search as a catalogue (switch «Store: search», css/options/search-steam.css →
         --gd-search): the kind of games over the art of the first of them, a table of what is found,
         and beside it the game under the pointer. The page stays Steam's own: its rows, its filters,
         its sort and its endless list are all where Steam's scripts look for them. The theme writes
         into each row what the row already knows (its tags, the share of good reviews) and adds
         buttons that press Steam's own controls: the common filters, the sort in the table's
         heads. «Filters» puts Steam's column of them in the place of the game. Table or covers,
         as it was left the last time.
         html.gd-cat stands with the page, html.gd-cat-covers and html.gd-cat-filters by the
         buttons, html.gd-cat-wait until all of it is there (css/webkit.css). */
      const cat = (() => {
        const { here, esc, D, config, games, learn, img, price, facts } = shop;
        const TEXT = {
          en: { game: 'Game', reviews: 'Reviews', released: 'Released', price: 'Price', table: 'Table', covers: 'Covers', filters: 'Filters', all: 'All games',
            sale: 'On sale', unowned: 'Not in library', unwished: 'Not on wishlist', paid: 'No free games',
            view: 'View game', have: 'In library', free: 'Free', tba: 'Coming soon', of: '{p}% of {n}' },
          uk: { game: 'Гра', reviews: 'Відгуки', released: 'Вихід', price: 'Ціна', table: 'Таблиця', covers: 'Обкладинки', filters: 'Фільтри', all: 'Усі ігри',
            sale: 'Зі знижкою', unowned: 'Немає в бібліотеці', unwished: 'Немає у списку бажань', paid: 'Без безкоштовних',
            view: 'До гри', have: 'У бібліотеці', free: 'Безкоштовно', tba: 'Скоро', of: '{p}% з {n}' },
          fr: { game: 'Jeu', reviews: 'Évaluations', released: 'Sortie', price: 'Prix', table: 'Tableau', covers: 'Jaquettes', filters: 'Filtres', all: 'Tous les jeux',
            sale: 'En promotion', unowned: 'Pas dans la bibliothèque', unwished: 'Pas dans vos souhaits', paid: 'Sans jeux gratuits',
            view: 'Voir le jeu', have: 'Dans la bibliothèque', free: 'Gratuit', tba: 'Bientôt', of: '{p} % sur {n}' },
          es: { game: 'Juego', reviews: 'Reseñas', released: 'Lanzamiento', price: 'Precio', table: 'Tabla', covers: 'Portadas', filters: 'Filtros', all: 'Todos los juegos',
            sale: 'En oferta', unowned: 'No en la biblioteca', unwished: 'No en deseados', paid: 'Sin juegos gratis',
            view: 'Ver el juego', have: 'En la biblioteca', free: 'Gratis', tba: 'Próximamente', of: '{p} % de {n}' },
          it: { game: 'Gioco', reviews: 'Recensioni', released: 'Uscita', price: 'Prezzo', table: 'Tabella', covers: 'Copertine', filters: 'Filtri', all: 'Tutti i giochi',
            sale: 'In offerta', unowned: 'Non nella libreria', unwished: 'Non nei desideri', paid: 'Senza giochi gratis',
            view: 'Vai al gioco', have: 'Nella libreria', free: 'Gratis', tba: 'In arrivo', of: '{p}% su {n}' },
        };
        // the theme's button → Steam's own control ([data-param], [data-value])
        const QUICK = [['sale', 'specials', '__toggle'], ['unowned', 'hide', 'hide_owned'], ['unwished', 'hide', 'hide_wishlist'], ['paid', 'hidef2p', '__toggle']];
        // a head of the table → the sorts it goes through, by the names of Steam's own list
        const HEADS = [['game', 'Name_ASC'], ['reviews', 'Reviews_DESC'], ['released', 'Released_DESC'], ['price', 'Price_ASC', 'Price_DESC']];
        const KEY = 'gd-cat';
        const off = () => getComputedStyle(root).getPropertyValue('--gd-search').trim() === 'steam';
        const q = sel => document.querySelector(sel);
        const control = (param, value) => q(`#additional_search_options span.tab_filter_control_include[data-param="${param}"][data-value="${value}"]`);
        const covers = () => root.classList.contains('gd-cat-covers');
        let state = '', T = TEXT.en, top = null, bar = null, cols = null, see = null, watch = null, tags = null, waiting = 0, seen = '', first = '', timer = 0, due = 0;

        // ── the rows ──
        const appOf = row => (/^\d+$/.test(row.dataset.dsAppid || '') ? row.dataset.dsAppid : '');
        // Steam lists every tag in its filters, so their names are at hand
        const tagName = id => {
          if (!tags) {
            tags = {};
            for (const r of document.querySelectorAll('#TagFilter_Container .tab_filter_control_row')) tags[r.dataset.value] = (r.dataset.loc || '').trim();
          }
          return tags[id];
        };
        const tagsOf = row => { try { return JSON.parse(row.dataset.dsTagids || '[]').map(tagName).filter(Boolean); } catch (e) { return []; } };
        const dress = row => {
          row.setAttribute('data-gd-cat', '');
          const score = row.querySelector('.search_review_summary');
          // "Very Positive<br>89% of the 409,838 user reviews…": the only share in it, in any language
          const pct = score && /(\d{1,3})\s*%|%\s*(\d{1,3})/.exec((score.dataset.tooltipHtml || '').replace(/^.*?<br>/, ''));
          if (pct) score.textContent = (pct[1] || pct[2]) + '%';
          const name = row.querySelector('.search_name');
          if (name) {
            const small = document.createElement('small');
            small.className = 'gd-cat-tags';
            small.textContent = tagsOf(row).slice(0, 3).join(' · ');
            name.append(small);
          }
          // 1 169,00₴ → 1 169₴
          for (const p of row.querySelectorAll('.discount_original_price, .discount_final_price')) {
            if (!p.children.length) p.textContent = p.textContent.replace(/[.,]00(?=\D*$)/, '');
          }
        };
        // upright covers, for the rows that have none yet
        const addCovers = async () => {
          const rows = [...document.querySelectorAll('.search_result_row[data-gd-cat]:not([data-gd-cover])')];
          if (!rows.length) return;
          for (const r of rows) r.setAttribute('data-gd-cover', '');
          try { await learn(rows.map(appOf).filter(Boolean)); } catch (e) { /* Steam's wide pictures stay */ }
          for (const r of rows) {
            const g = games.get(appOf(r)), box = r.querySelector('.search_capsule');
            if (!g || !g.poster || !box || box.querySelector('.gd-cat-poster')) continue;
            box.insertAdjacentHTML('beforeend', img(g.poster).replace('<img ', '<img class="gd-cat-poster" '));
            box.lastElementChild.addEventListener('error', e => e.target.remove(), { once: true });
          }
        };

        // ── the game beside the table ──
        const roomy = () => !!see && see.offsetParent !== null;
        const bare = row => {
          const t = row.querySelector('.title'), i = row.querySelector('.search_capsule img'), p = row.querySelector('.discount_block');
          return `<a href="${esc(row.href)}">${i ? img(i.src, true) : ''}</a><div class="gd-cat-text"><h3>${esc(t ? t.textContent : '')}</h3><div class="gd-cat-foot">${p ? `<span class="gd-cat-price">${esc((p.querySelector('.discount_final_price') || {}).textContent || '')}</span>` : ''}<a class="gd-cat-go" href="${esc(row.href)}">${esc(T.view)}</a></div></div>`;
        };
        const card = (g, row) => {
          const to = esc(row.href);
          // until the large picture is here, the row's own small one, which has loaded already
          const small = row.querySelector('.search_capsule img'), under = small ? ` style="background-image:url(&quot;${esc(small.currentSrc || small.src)}&quot;)"` : '';
          return `<a href="${to}" tabindex="-1" aria-hidden="true">${img(g.wide || g.hero, true).replace('<img', () => `<img${under}`)}</a><div class="gd-cat-text"><h3>${esc(g.name)}</h3><div class="gd-cat-line">${facts(g, T, LOCALE[lang()])}</div>` +
            `<div class="gd-cat-chips">${tagsOf(row).slice(0, 4).map(t => `<span>${esc(t)}</span>`).join('')}</div><p>${esc(g.desc)}</p>` +
            `<div class="gd-cat-shots">${g.shots.map(s => img(s.replace(/\.(\d+x\d+\.)?jpg/, '.600x338.jpg'), true)).join('')}</div>` +
            `<div class="gd-cat-foot">${price(g, T, true)}<a class="gd-cat-go" href="${to}">${esc(T.view)}</a></div></div>`;
        };
        const show = async row => {
          const id = appOf(row), my = ++due;
          for (const r of document.querySelectorAll('.search_result_row[data-gd-on]')) if (r !== row) r.removeAttribute('data-gd-on');
          row.setAttribute('data-gd-on', '');
          if (id && !(games.has(id) && games.get(id).shots.length)) {
            // with the rows that follow, as the pointer goes down the list
            const rows = [...document.querySelectorAll('.search_result_row')], at = rows.indexOf(row);
            try { await learn(rows.slice(at, at + 20).map(appOf).filter(Boolean), true); } catch (e) { /* what the row says */ }
          }
          if (my !== due || !see) return;
          const g = games.get(id);
          if (seen === row.href) return;
          seen = row.href;
          see.innerHTML = g ? card(g, row) : bare(row);
        };
        // the art over the page and the accent, from the first game found that has art
        const stage = async () => {
          const rows = [...document.querySelectorAll('.search_result_row')].filter(r => r.offsetParent).slice(0, 12);
          const key = rows.map(appOf).join();
          if (!key || key === first) return;
          first = key;
          try { await learn(rows.map(appOf).filter(Boolean), true); } catch (e) { return; }
          if (first !== key || !top) return;
          if (rows[0].isConnected) show(rows[0]);
          const g = rows.map(r => games.get(appOf(r))).find(x => x && x.hero && !x.type && !x.descs.some(d => d === 3 || d === 4) && !x.tagids.some(t => t === 9130 || t === 24904));
          if (!g) return;
          const p = new Image();
          p.crossOrigin = 'anonymous';
          p.alt = '';
          p.className = 'gd-in';
          p.onload = () => {
            if (first !== key || !top) return;
            const art = top.querySelector('.gd-cat-art');
            art.append(p);
            setTimeout(() => { for (const old of [...art.children]) if (old !== p && old !== art.lastElementChild) old.remove(); }, 600);
            const c = accentLocked() ? null : accentFrom(p);
            if (c) { root.style.setProperty('--gd-accent', c.accent); root.style.setProperty('--gd-accent-ink', c.ink); }
          };
          p.src = g.hero;
        };

        // ── what Steam's controls say now ──
        const sortNow = () => (q('#sort_by') || {}).value || '';
        const sync = () => {
          if (!bar) return;
          for (const b of bar.querySelectorAll('[data-quick]')) {
            const [, param, value] = QUICK.find(x => x[0] === b.dataset.quick), c = control(param, value);
            b.hidden = !c;
            if (c) b.setAttribute('aria-pressed', String(c.classList.contains('checked')));
          }
          // how many of the others are on; the languages of the account are always there
          const quick = new Set(QUICK.map(x => x[1] + x[2]));
          const n = [...document.querySelectorAll('#additional_search_options .tab_filter_control_row.checked')]
            .filter(r => r.dataset.param !== 'supportedlang' && r.dataset.param !== 'tags' && r.dataset.value !== 'hide_ignored' && !quick.has(r.dataset.param + r.dataset.value)).length;
          const rest = bar.querySelector('[data-filters]'), label = T.filters + (n ? ` · ${n}` : '');
          if (rest.textContent !== label) rest.textContent = label;
          const sort = sortNow();
          for (const b of cols.querySelectorAll('button')) {
            const on = HEADS.find(h => h[0] === b.dataset.head).indexOf(sort, 1);
            if (on > 0) b.setAttribute('data-gd-sort', /_ASC$/.test(sort) ? 'up' : 'down'); else b.removeAttribute('data-gd-sort');
          }
          // Steam's own name for the page (Top Sellers, Specials); without one, what is looked for
          const said = q('.page_header_ctn.search h2'), chips = [...document.querySelectorAll('.termcontainer .tag_dynamic .label')].map(e => e.textContent.trim()).filter(Boolean);
          const title = (said && said.textContent.trim()) || chips.slice(0, 3).join(' · ') || T.all, h1 = top.querySelector('h1');
          if (h1.textContent !== title) h1.textContent = title;
        };
        // Steam's list of rows has changed: more of them, or others
        const refresh = () => {
          timer = 0;
          if (state !== 'done') return;
          for (const r of document.querySelectorAll('.search_result_row:not([data-gd-cat])')) dress(r);
          sync();
          stage();
          if (covers()) addCovers();
        };
        const press = e => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.quick) {
            const [, param, value] = QUICK.find(x => x[0] === b.dataset.quick), c = control(param, value);
            if (c) c.click();
            sync();
          } else if (b.dataset.head) {
            const [, ...sorts] = HEADS.find(h => h[0] === b.dataset.head), next = sorts[sorts.indexOf(sortNow()) + 1] || '_ASC';
            const item = document.getElementById(next);
            if (item) item.click();
          } else if (b.dataset.view) {
            root.classList.toggle('gd-cat-covers', b.dataset.view === 'covers');
            try { localStorage.setItem(KEY, b.dataset.view); } catch (err) { /* until the page is left */ }
            views();
            if (covers()) addCovers();
          } else if ('filters' in b.dataset) {
            b.setAttribute('aria-pressed', String(root.classList.toggle('gd-cat-filters')));
          }
        };
        const views = () => { for (const b of top.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', String((b.dataset.view === 'covers') === covers())); };
        const point = e => {
          const row = e.target.closest && e.target.closest('.search_result_row');
          if (!row || !roomy() || row.hasAttribute('data-gd-on')) return;
          clearTimeout(point.wait);
          point.wait = setTimeout(() => { if (row.isConnected) show(row); }, e.type === 'focusin' ? 0 : 90);
        };

        // ── from Steam's page to the theme's, and back ──
        const early = () => {
          if (!here || state || off()) return;
          state = 'waiting';
          root.classList.add('gd-cat-wait');
          waiting = setTimeout(() => root.classList.remove('gd-cat-wait'), 2500);
        };
        const build = () => {
          const head = q('.page_header_ctn.search'), form = q('#advsearchform'), found = q('#search_results'), content = form && form.querySelector('.page_content');
          if (!head || !content || !found || !q('#additional_search_options')) return;
          state = 'done';
          clearTimeout(waiting);
          T = TEXT[lang()];
          tags = null; seen = first = '';
          top = document.createElement('div');
          top.className = 'gd-cat-top' + (calm() ? ' gd-calm' : '');
          top.innerHTML = `<div class="gd-cat-art" aria-hidden="true"></div><div class="gd-cat-title"><h1></h1><div class="gd-cat-views" role="group"><button type="button" data-view="table">${esc(T.table)}</button><button type="button" data-view="covers">${esc(T.covers)}</button></div></div>`;
          bar = document.createElement('div');
          bar.className = 'gd-cat-bar';
          bar.innerHTML = QUICK.map(x => `<button type="button" data-quick="${x[0]}">${esc(T[x[0]])}</button>`).join('') + `<button type="button" data-filters aria-pressed="false">${esc(T.filters)}</button>`;
          cols = document.createElement('div');
          cols.className = 'gd-cat-cols';
          cols.innerHTML = HEADS.map(h => `<button type="button" data-head="${h[0]}">${esc(T[h[0]])}</button>`).join('');
          see = document.createElement('aside');
          see.className = 'gd-cat-see' + (calm() ? ' gd-calm' : '');
          let kept = '';
          try { kept = localStorage.getItem(KEY); } catch (e) { /* the table */ }
          root.classList.toggle('gd-cat-covers', kept === 'covers');
          head.before(top);
          content.prepend(bar, cols);
          content.append(see);
          for (const e of [top, bar, cols]) e.addEventListener('click', press);
          found.addEventListener('pointerover', point);
          found.addEventListener('focusin', point);
          root.classList.add('gd-cat');
          root.classList.remove('gd-cat-wait');
          views();
          refresh();
          watch = new MutationObserver(() => { if (!timer) timer = setTimeout(refresh, 40); });
          watch.observe(found, { childList: true, subtree: true });
          q('#additional_search_options').addEventListener('click', () => setTimeout(sync, 0));
          watch.observe(q('.termcontainer') || head, { childList: true });
        };
        const stop = () => {
          if (!state) return;
          clearTimeout(waiting);
          if (state === 'done') {
            watch.disconnect();
            for (const e of [top, bar, cols, see]) e.remove();
            // and the rows as Steam wrote them
            for (const e of document.querySelectorAll('.gd-cat-tags, .gd-cat-poster')) e.remove();
            for (const e of document.querySelectorAll('.search_result_row[data-gd-cat] .search_review_summary')) e.textContent = '';
            for (const e of document.querySelectorAll('.search_result_row[data-gd-cat]')) for (const n of ['data-gd-cat', 'data-gd-on', 'data-gd-cover']) e.removeAttribute(n);
            top = bar = cols = see = null;
            root.style.removeProperty('--gd-accent');
            root.style.removeProperty('--gd-accent-ink');
          }
          root.classList.remove('gd-cat', 'gd-cat-wait', 'gd-cat-covers', 'gd-cat-filters');
          state = '';
        };
        const tick = () => {
          if (off()) { stop(); return; }
          if (here && state !== 'done') build();
        };
        return { early, tick, stop, wanted: () => here && !off() };
      })();
      /* The wishlist as a shelf of covers (switch «Store: wishlist», css/options/wishlist-*.css →
         --gd-wishlist): a switch over the list between Steam's list and the shelf. Steam has
         fetched all the list shows for every game on it — name, price, covers, reviews, tags —
         and keeps it in the page's query cache; the shelf reads it there, in the order the list
         holds right now, sort, filters and search included, so nothing is fetched twice. Add to
         Cart and remove stay Steam's own: for a game pointed at on the shelf the list is asked to
         draw that game's row as well, out of sight, and the shelf shows and presses that row's
         buttons. The cache and the list are reached through React's internals; should Steam
         change those, the switch does not show and the list is left as it is.
         The shelf's rules are in css/store/wishlist.css, and it is built once that has loaded. */
      const shelf = (() => {
        const ROW = '[data-rfd-draggable-id^="WishlistItem-"]';
        const KEY = 'gd-wishlist-view';
        const ASSETS = 'https://shared.akamai.steamstatic.com/store_item_assets/';
        const KINDS = ['default_info', 'include_assets', 'include_reviews', 'include_release', 'top_tags'];
        // Theme language; Steam's own words (prices, the review verdict, tags, Add to Cart) come in Steam's.
        const TEXT = {
          en: { list: 'List', shelf: 'Shelf', out: 'Released', soon: 'Coming', tba: 'Coming soon', none: 'Not for sale',
            reviews: { one: 'review', other: 'reviews' } },
          uk: { list: 'Список', shelf: 'Полиця', out: 'Вийшла', soon: 'Вийде', tba: 'Скоро', none: 'Не продається',
            reviews: { one: 'відгук', few: 'відгуки', many: 'відгуків', other: 'відгуку' } },
          fr: { list: 'Liste', shelf: 'Étagère', out: 'Sortie', soon: 'Sortie prévue', tba: 'Bientôt', none: 'Pas en vente',
            reviews: { one: 'évaluation', other: 'évaluations' } },
          es: { list: 'Lista', shelf: 'Estante', out: 'Lanzamiento', soon: 'Saldrá', tba: 'Próximamente', none: 'No disponible',
            reviews: { one: 'reseña', other: 'reseñas' } },
          it: { list: 'Elenco', shelf: 'Scaffale', out: 'Uscito', soon: 'In uscita', tba: 'Prossimamente', none: 'Non in vendita',
            reviews: { one: 'recensione', other: 'recensioni' } },
        };
        const setting = () => getComputedStyle(root).getPropertyValue('--gd-wishlist').trim() || 'last';
        const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
        const cssUrl = u => (u ? `url("${String(u).replace(/["\\\n]/g, '')}")` : 'none');
        const pause = ms => new Promise(r => setTimeout(r, ms));

        // ── React: the list's props and the page's query client ──
        const fiberOf = el => { const k = Object.keys(el).find(n => n.startsWith('__reactFiber$')); return k ? el[k] : null; };
        // A fiber read off an element can be the copy React drew the time before last (a search
        // showed the order from before it); the one on screen is found walking down from the root
        // along the same path.
        const onScreen = f => {
          const path = [];
          for (let x = f; x; x = x.return) path.push(x);
          const top = path[path.length - 1];
          let cur = top && top.stateNode && top.stateNode.current;
          for (let i = path.length - 2; i >= 0 && cur; i--) {
            let next = null;
            for (let c = cur.child; c; c = c.sibling) if (c === path[i] || c === path[i].alternate) { next = c; break; }
            cur = next;
          }
          return cur || null;
        };
        let client = null, listFiber = null;
        const reach = () => {
          const row = document.querySelector(ROW);
          if (row) {
            let list = null;
            for (let f = fiberOf(row); f && !(list && client); f = f.return) {
              const p = f.memoizedProps;
              if (!p) continue;
              if (!list && typeof p.renderItem === 'function' && p.virtualizer) list = f;
              if (!client && p.client && typeof p.client.getQueryCache === 'function') client = p.client;
            }
            if (list) listFiber = list;
          }
          const f = listFiber && client ? onScreen(listFiber) : null;
          return f && f.memoizedProps && typeof f.memoizedProps.renderItem === 'function' ? f.memoizedProps : null;
        };
        const order = p => {
          const n = typeof p.nRows === 'number' ? p.nRows : p.virtualizer.options.count;
          const ids = [];
          for (let i = 0; i < n; i++) { const e = p.renderItem(i); if (e && e.key != null) ids.push(String(e.key)); }
          return ids;
        };
        // Steam's list, the block the shelf goes in front of: the parent of the block as tall as all its rows
        const listOuter = () => {
          const marked = document.querySelector('[data-gd-wl-list]');
          if (marked) return marked;
          const row = document.querySelector(ROW);
          for (let e = row && row.parentElement; e && e !== document.body; e = e.parentElement) {
            if (e.style.position === 'relative' && e.style.height && e.parentElement) {
              e.parentElement.setAttribute('data-gd-wl-list', '');
              return e.parentElement;
            }
          }
          return null;
        };

        // ── a game on the shelf ──
        const when = (rl, loc, T) => {
          if (!rl) return '';
          const d = rl.steam_release_date ? new Date(rl.steam_release_date * 1000) : null;
          switch (rl.is_coming_soon ? rl.coming_soon_display : '') {
            case 'date_year': return d ? String(d.getFullYear()) : T.tba;
            case 'date_month': return d ? d.toLocaleDateString(loc, { month: 'long', year: 'numeric' }) : T.tba;
            case 'date_quarter': return d ? `Q${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}` : T.tba;
            case 'text_tba': case 'text_comingsoon': return rl.custom_release_date_message || T.tba;
          }
          return d ? d.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' }) : (rl.custom_release_date_message || '');
        };
        const makeTile = (id, [d, a, rv, rl, tg], T, loc, tags) => {
          d = d || {};
          const file = f => (a && a.asset_url_format && f ? ASSETS + a.asset_url_format.replace('${FILENAME}', f) : '');
          const cover = file(a && (a.library_capsule || a.library_capsule_2x)), head = file(a && a.header);
          const href = 'https://store.steampowered.com/' + (d.store_url_path || 'app/' + id);
          const date = when(rl, loc, T), soon = !!(rl && rl.is_coming_soon);
          const bp = d.best_purchase_option;
          let price;
          if (bp) {
            const pct = bp.hide_discount_pct_for_compliance || bp.price_cannot_be_displayed_as_discount ? 0
              : (bp.combined_discount_pct || bp.discount_pct || 0);
            const was = bp.formatted_price_before_bundle_discount || bp.formatted_original_price;
            price = (pct ? `<span class="gd-shelf-pct">-${pct}%</span>` + (was ? `<s>${esc(was)}</s>` : '') : '') +
              `<span>${esc(bp.formatted_final_price)}</span>`;
          } else {
            price = `<span class="gd-shelf-note">${esc(soon ? date || T.tba : T.none)}</span>`;
          }
          const info = [];
          if (date) info.push(`<div><b>${esc(soon ? T.soon : T.out)}</b> ${esc(date)}</div>`);
          // the score Steam itself shows: by the reviews in the reader's language, or by all when those are few
          const sum = rv && ([].concat(rv.summary_language_specific || []).find(x => x && x.review_score) || rv.summary_filtered);
          if (sum && sum.review_score_label) {
            const n = Number(sum.review_count) || 0;
            const word = T.reviews[new Intl.PluralRules(loc).select(n)] || T.reviews.other;
            info.push(`<div><b>${esc(sum.review_score_label)}</b>${n ? ' · ' + esc(n.toLocaleString(loc)) + ' ' + esc(word) : ''}</div>`);
          }
          const names = (Array.isArray(tg) ? tg : []).slice(0, 3).map(t => tags[t.tagid]).filter(Boolean);
          if (names.length) info.push(`<div class="gd-shelf-tags">${names.map(n => `<span>${esc(n)}</span>`).join('')}</div>`);
          info.push('<div class="gd-shelf-acts"></div>');
          const t = document.createElement('div');
          t.className = 'gd-shelf-tile';
          t.dataset.app = id;
          t.innerHTML =
            `<span class="gd-shelf-glow" style="--gd-c:${esc(cssUrl(cover || head))}"></span>` +
            `<div class="gd-shelf-art${cover ? '' : ' gd-wide'}" data-head="${esc(head)}" style="--gd-c:${esc(cssUrl(head))}">` +
            `<a class="gd-shelf-cover" href="${esc(href)}" tabindex="-1"><img loading="lazy" decoding="async" alt="" src="${esc(cover || head)}"></a>` +
            `<div class="gd-shelf-info">${info.join('')}</div></div>` +
            `<div class="gd-shelf-price">${price}</div>` +
            `<a class="gd-shelf-name" href="${esc(href)}">${esc(d.name || '')}</a>`;
          return t;
        };

        // ── rows of the list drawn on request, out of sight ──
        // Steam fetches a game's details only once its row has been drawn, so the shelf has the
        // list draw the rows of games it has nothing for yet, a batch at a time (`need`); and the
        // buttons of a game pointed at on the shelf are those of its row (`want`).
        let want = -1, need = new Set(), patched = null;
        const redraw = v => { try { v.options.onChange(v, false); } catch (e) { /* drawn with the list's next change */ } };
        const drawRows = v => {
          if (patched !== v) {
            const own = v.getVirtualItems;
            v.getVirtualItems = function () {
              const items = own.apply(this, arguments);
              if (mode !== 'shelf' || (want < 0 && !need.size)) return items;
              const have = new Set(items.map(x => x.index)), add = [];
              for (const i of want >= 0 ? [want, ...need] : need) {
                const m = this.measurementsCache && this.measurementsCache[i];
                if (m && !have.has(i)) { have.add(i); add.push(m); }
              }
              return add.length ? items.concat(add) : items;
            };
            patched = v;
          }
          redraw(v);
        };
        const drawRow = (v, i) => { want = i; drawRows(v); };
        const BATCH = 48, asked = new Map();
        const rowOf = id => document.querySelector(`[data-rfd-draggable-id^="WishlistItem-${id}-"] .Panel[role=button]`);
        // the price block is the card's last but one, the date added and "remove" its last
        const buttonsOf = card => {
          const price = card.children[card.children.length - 2], tail = card.lastElementChild;
          return {
            buy: price && price.querySelector('button[type=button]'),
            cart: price && price.querySelector('a[href*="/cart"]'),
            drop: tail && tail.querySelector('button'),
          };
        };
        const rowFor = async t => {
          let card = rowOf(t.dataset.app);
          const p = card ? null : reach();
          if (p && p.virtualizer) {
            drawRow(p.virtualizer, Number(t.dataset.i));
            for (let k = 0; k < 8 && !card; k++) { await pause(60); card = rowOf(t.dataset.app); }
          }
          return card;
        };
        const offer = async t => {
          const card = await rowFor(t);
          const acts = t.querySelector('.gd-shelf-acts');
          if (!card || !acts || !t.isConnected) return;
          // a row drawn just now may still be waiting for its price
          let found = buttonsOf(card);
          for (let k = 0; k < 10 && !found.buy && !found.cart && !t.dataset.ready; k++) { await pause(150); found = buttonsOf(card); }
          const { buy, cart, drop } = found;
          const out = [];
          const make = (tag, cls, text, act) => {
            const b = document.createElement(tag);
            b.className = cls; b.textContent = text;
            // no type="button": the theme's rule for Augmented Steam's buttons over the list would take them
            if (tag === 'button') b.dataset.act = act; else b.href = act;
            return b;
          };
          if (buy && buy.textContent.trim()) out.push(make('button', 'gd-buy', buy.textContent.trim(), 'buy'));
          else if (cart && cart.textContent.trim()) out.push(make('a', 'gd-incart', cart.textContent.trim(), cart.href));
          if (drop && drop.textContent.trim()) out.push(make('button', 'gd-drop', drop.textContent.trim(), 'drop'));
          acts.replaceChildren(...out);
        };

        // ── the switch and the shelf ──
        let bar = null, box = null, mode = '', lastProps = null, dirty = true, watched = null, hovered = null, hoverTimer = 0;
        const tiles = new Map();
        const on = () => mode === 'shelf';
        const fill = p => {
          if (p === lastProps && !dirty) return;
          lastProps = p; dirty = false;
          const ids = p ? order(p) : [];
          const l = lang(), T = TEXT[l], loc = LOCALE[l];
          const cache = new Map();
          let tags = {};
          for (const q of client.getQueryCache().getAll()) {
            const k = q.queryKey;
            if (k[0] === 'StoreItem') cache.set(k[1] + '|' + k[2], q.state);
            else if (k[0] === 'LocalizedTagNames' && q.state.data) tags = q.state.data;
          }
          const missing = [];
          const kids = ids.map((id, i) => {
            const states = KINDS.map(kind => cache.get('app_' + id + '|' + kind));
            const got = states.map(st => st && st.data);
            // fetched, or given up on by Steam: what the list knows of the game is all there is
            const ready = states[0] && states[0].status !== 'pending' && states[1] && states[1].status !== 'pending';
            if (!ready) missing.push(i);
            let tile = tiles.get(id);
            if (!tile || tile.got.some((x, j) => x !== got[j])) {
              const old = tile && tile.el;
              tile = { el: makeTile(id, got, T, loc, tags), got };
              tiles.set(id, tile);
              if (old && old === hovered) { hovered = tile.el; setTimeout(() => offer(tile.el), 0); }
            }
            if (ready) tile.el.dataset.ready = '1';
            tile.el.dataset.i = i;
            return tile.el;
          });
          if (box.children.length !== kids.length || kids.some((k, i) => box.children[i] !== k)) box.replaceChildren(...kids);
          // the next batch of games to have fetched; a row that brings nothing in six seconds is let be
          const now = Date.now();
          const next = new Set(missing.filter(i => now - (asked.get(ids[i]) || now) < 6000).slice(0, BATCH));
          for (const i of next) if (!asked.has(ids[i])) asked.set(ids[i], now);
          if ([...next].join() !== [...need].join() && p && p.virtualizer) { need = next; drawRows(p.virtualizer); }
        };
        const setMode = (v, chosen) => {
          mode = v;
          root.classList.toggle('gd-wl-shelf', v === 'shelf');
          for (const b of bar.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === v));
          if (chosen) {
            if (setting() === 'last') try { localStorage.setItem(KEY, v); } catch (e) { /* not remembered */ }
            if (bar.getBoundingClientRect().top < 0) {
              const sc = document.getElementById('StoreTemplate');
              if (sc) sc.scrollTop = 0;
              scrollTo(0, 0);
            }
          }
          if (v === 'shelf') fill(reach()); else { want = -1; need = new Set(); }
        };
        const build = () => {
          const T = TEXT[lang()];
          bar = document.createElement('div');
          bar.className = 'gd-shelf-switch';
          bar.setAttribute('role', 'group');
          bar.innerHTML = `<button data-v="list">${esc(T.list)}</button><button data-v="shelf">${esc(T.shelf)}</button>`;
          bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.v, true); });
          box = document.createElement('div');
          box.className = 'gd-shelf';
          // no upright cover after all: the wide one
          box.addEventListener('error', e => {
            const img = e.target, art = img.tagName === 'IMG' && img.closest('.gd-shelf-art');
            const head = art && art.dataset.head;
            if (!head || img.src === head) return;
            img.src = head;
            art.classList.add('gd-wide');
            const glow = art.parentElement.querySelector('.gd-shelf-glow');
            if (glow) glow.style.setProperty('--gd-c', cssUrl(head));
          }, true);
          box.addEventListener('pointerover', e => {
            const t = e.target.closest('.gd-shelf-tile');
            if (!t || t === hovered) return;
            hovered = t;
            clearTimeout(hoverTimer);
            hoverTimer = setTimeout(() => offer(t), 120);
          });
          box.addEventListener('focusin', e => { const t = e.target.closest('.gd-shelf-tile'); if (t && t !== hovered) { hovered = t; offer(t); } });
          box.addEventListener('pointerleave', () => { hovered = null; clearTimeout(hoverTimer); });
          box.addEventListener('click', async e => {
            const b = e.target.closest('.gd-shelf-acts > button');
            if (!b) return;
            e.preventDefault();
            const t = b.closest('.gd-shelf-tile');
            const card = await rowFor(t);
            const own = card && buttonsOf(card)[b.dataset.act];
            if (own) own.click();
            setTimeout(() => { if (t.isConnected && t === hovered) offer(t); }, 900);
          });
        };
        const stop = () => {
          if (bar) { bar.remove(); box.remove(); bar = box = null; }
          root.classList.remove('gd-wl-shelf');
          mode = ''; want = -1; need = new Set(); lastProps = null; dirty = true; hovered = null;
          tiles.clear(); asked.clear();
        };
        // The shelf goes in front of Steam's list. The switch goes first among Steam's buttons over
        // the list (Options, Sort by, share), in their row and at their size; without that row it
        // stands on its own over the shelf.
        const place = outer => {
          if (box.nextSibling !== outer) outer.before(box);
          const group = [...outer.parentElement.querySelectorAll(':scope > div > input ~ div')].find(d => d.querySelector(':scope > button'));
          bar.classList.toggle('gd-loose', !group);
          if (group) { if (group.firstElementChild !== bar) group.prepend(bar); }
          else if (bar.nextSibling !== box) box.before(bar);
        };
        const tick = () => {
          if (setting() === 'off') { stop(); return; }
          const p = reach();
          if (!bar && !p) return;                 // not reached: Steam's list as it is
          const outer = listOuter();
          if (!outer) return;
          if (!bar) {
            build();
            place(outer);
            const w = setting();
            let v = w === 'list' || w === 'shelf' ? w : 'list';
            if (w === 'last') try { if (localStorage.getItem(KEY) === 'shelf') v = 'shelf'; } catch (e) { /* the list */ }
            setMode(v, false);
          } else place(outer);
          if (client && watched !== client) {
            watched = client;
            client.getQueryCache().subscribe(e => {
              if (e && e.type === 'updated' && e.query && e.query.queryKey[0] === 'StoreItem') { dirty = true; if (mode === 'shelf') soon(); }
            });
          }
          if (mode === 'shelf') fill(p);
        };
        // Under the pointer a card of the list takes on its game's art (css/store/wishlist.css): the
        // picture is handed to it as the pointer comes in.
        let lit = null;
        document.addEventListener('pointerover', e => {
          if (page !== 'wishlist' || !e.target.closest) return;
          const card = e.target.closest(ROW + ' > .Panel[role=button]');
          if (!card || card === lit) return;
          lit = card;
          const img = card.querySelector('a[href*="/app/"] img');
          if (img && img.currentSrc) card.style.setProperty('--gd-wl-art', cssUrl(img.currentSrc));
        }, { passive: true });
        return { tick, stop, on };
      })();
      /* A game's page (css/store/app.css): the poster at the foot of the scene, and the bar with the
         price that comes up once Steam's own price has scrolled away. Both are built once that
         sheet has loaded; the bar is taken down on any other page. */
      const gamePage = (() => {
        let poster = null, facts = null, bar = null, watch = null, held = null, waiting = null, galRow = null, galWatch = null;
        const el = (tag, cls, words) => { const e = document.createElement(tag); if (cls) e.className = cls; if (words) e.textContent = words; return e; };
        // the box to buy (or play) the game from: the first that is not a demo's, in the poster
        // once it has moved there. A free game's box (Play Game) stands bare, with no wrapper.
        // Steam puts a playtest over the game itself; its box counts only where there is no other.
        const buyBox = () => {
          const all = [...document.querySelectorAll('.gd-info .game_area_purchase_game, #game_area_purchase .game_area_purchase_game')].filter(b => !b.classList.contains('demo_above_purchase'));
          return all.find(b => !b.querySelector('.game_pt_note')) || all[0] || document.querySelector('.game_area_purchase_game');
        };
        // Steam's label, as Steam words it in the page's language, without its colon
        const label = e => (e ? e.textContent : '').replace(/[:\s]+$/, '').trim();
        // The poster: the game's tall cover, and beside it what tells the game at a glance, moved
        // there out of Steam's panel: the breadcrumbs and Community Hub, the logo, the description,
        // the reviews, the date, the maker, the tags and the purchase box. Steam's elements are
        // moved, not copied: what Steam's scripts hold on to stays theirs and works.
        // HLTB for Steam keeps its times next to the breadcrumbs, in Steam's title row, and puts
        // them back there at once if they are moved (measured: back within 40 ms, every time). So
        // the title row moves whole, and the sheet sets what is in it where it belongs: the
        // breadcrumbs and Community Hub on top, the times among the facts.
        // It waits for the art of the scene (html.gd-app-art): a page without any keeps Steam's top.
        const buildPoster = () => {
          const title = document.querySelector('.page_title_area');
          const glance = document.querySelector('#game_highlights .glance_ctn');
          if (!title || !glance || !title.parentElement) return;
          poster = el('div', 'gd-poster');
          const cover = el('div', 'gd-cover');
          cover.setAttribute('aria-hidden', 'true');
          const info = el('div', 'gd-info');
          poster.append(cover, info);
          title.before(poster);
          info.append(title);
          const mark = el('div', 'gd-mark');
          mark.setAttribute('aria-hidden', 'true');
          info.append(mark);
          const about = glance.querySelector('.game_description_snippet');
          if (about) info.append(about);
          facts = el('div', 'gd-facts');
          const fact = (name, value) => { const f = el('div', 'gd-fact'); f.append(el('small', '', name), value); facts.append(f); };
          // the reviews over all time: the last of Steam's rows (the first is the last thirty
          // days). SteamDB's extension puts a row of its own under them, with no verdict in it:
          // taken for the last one, it left the poster without reviews.
          const rows = [...glance.querySelectorAll('#userReviews .user_reviews_summary_row')].filter(r => r.querySelector('.game_review_summary'));
          const rv = rows[rows.length - 1];
          const verdict = rv && rv.querySelector('.game_review_summary');
          if (verdict) {
            const a = el('a');
            a.href = rv.getAttribute('href') || '#app_reviews_hash';
            a.append(verdict.cloneNode(true));
            const n = (rv.textContent.match(/\(([\d.,\s\u00a0\u202f]+)\)/) || [])[1];
            if (n) a.append(el('em', '', n.trim()));
            fact(label(rv.querySelector('.subtitle')), a);
          }
          const date = glance.querySelector('.release_date .date');
          if (date) fact(label(glance.querySelector('.release_date .subtitle')), el('span', '', date.textContent.trim()));
          const devs = glance.querySelector('#developers_list');
          if (devs) {
            const v = devs.cloneNode(true);
            v.removeAttribute('id');
            v.className = '';
            fact(label(devs.parentElement.querySelector('.subtitle')), v);
          }
          if (facts.children.length) info.append(facts);
          const tags = glance.querySelector('.glance_tags_ctn');
          if (tags) info.append(tags);
          // a DLC: the game it needs, in Steam's words and with Steam's link, over the price; the
          // notice that says the same over the purchase boxes goes (html.gd-app-needs)
          const needs = glance.querySelector('.glance_details');
          if (needs && needs.querySelector('a[href*="/app/"]')) {
            info.append(needs);
            root.classList.add('gd-app-needs');
          }
          const box = buyBox();
          if (box) info.append(box.closest('.game_area_purchase_game_wrapper') || box);
          root.classList.add('gd-app-poster');
        };
        // SteamDB's extension adds its rating to Steam's panel a moment after the page has loaded.
        // The poster has taken the panel's place, so the rating joins the facts, after the reviews.
        const addRating = () => {
          if (!facts || facts.querySelector('.steamdb_rating')) return;
          const mark = document.querySelector('#userReviews .steamdb_rating');
          const row = mark && mark.closest('.user_reviews_summary_row');
          if (!row) return;
          const f = el('div', 'gd-fact'), a = el('a');
          a.href = row.href || '#app_reviews_hash';
          a.append(mark.cloneNode(true));
          f.append(el('small', '', label(row.querySelector('.subtitle'))), a);
          const first = facts.firstElementChild;
          if (first && first.querySelector('.game_review_summary')) first.after(f);
          else facts.prepend(f);
          if (!facts.isConnected) poster.querySelector('.gd-info').append(facts);
        };
        // The gallery under the poster, as one wide frame (css/store/app.css). Steam draws it under
        // hashed class names that change with its updates, so its pieces are found by what they are
        // and marked: the slides' stage (relative, clipping, its slides laid over it), the row of
        // thumbnails (the one that scrolls sideways, every child a picture), the strip that holds
        // it, and Steam's scroll bar right after it. The thumbnail on show carries a class that no
        // other one has: that one is marked data-gd-on, anew whenever Steam moves it.
        const pickThumb = () => {
          if (!galRow) return;
          const thumbs = [...galRow.children];
          const n = {};
          for (const t of thumbs) for (const c of t.classList) n[c] = (n[c] || 0) + 1;
          for (const t of thumbs) t.toggleAttribute('data-gd-on', thumbs.length > 1 && [...t.classList].some(c => n[c] === 1));
        };
        const markGallery = () => {
          const gal = document.querySelector('.gamehighlight_desktopcarousel');
          if (!gal || (galRow && galRow.isConnected && gal.querySelector('[data-gd-gal=stage]'))) return;
          const divs = [...gal.querySelectorAll('div')];
          const row = divs.find(d => d.children.length && /^(auto|scroll)$/.test(getComputedStyle(d).overflowX) && [...d.children].every(c => c.querySelector('img')));
          const strip = row && row.parentElement;
          const stage = divs.find(d => {
            if (!d.firstElementChild || (strip && strip.contains(d))) return false;
            const s = getComputedStyle(d);
            return s.position === 'relative' && s.overflow === 'hidden' && getComputedStyle(d.firstElementChild).position === 'absolute';
          });
          if (!row || !stage) return;
          stage.setAttribute('data-gd-gal', 'stage');
          strip.setAttribute('data-gd-gal', 'strip');
          row.setAttribute('data-gd-gal', 'row');
          if (row.nextElementSibling) row.nextElementSibling.setAttribute('data-gd-gal', 'arrows');
          galRow = row;
          if (galWatch) galWatch.disconnect();
          galWatch = new MutationObserver(pickThumb);
          galWatch.observe(row, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
          pickThumb();
        };
        // The bar: the game's name, the offer, the price and a button, read off the first purchase
        // box. The button presses Steam's own and wears its words: nothing is bought from the bar
        // that Steam's button would not buy. Steam redraws that box after the page has loaded; the
        // bar is then read anew, and the button always looks for Steam's at the moment it is pressed.
        const ownButton = box => box && (box.querySelector('.btn_addtocart a') || box.querySelector('a.btn_addtocart') ||
          box.querySelector('.game_purchase_action a.btn_green_steamui'));
        const dropBar = () => {
          if (watch) { watch.disconnect(); watch = null; }
          if (bar) { bar.remove(); bar = null; }
          held = null;
        };
        const buildBar = () => {
          const box = buyBox();
          const own = ownButton(box);
          if (!own) return;
          held = box;
          const text = (sel, from) => { const e = (from || box).querySelector(sel); return e ? e.textContent.trim() : ''; };
          bar = el('div', 'gd-buybar');
          const title = el('span', 'gd-bb-t');
          title.append(el('b', '', text('#appHubAppName', document)), el('small', '', text('.game_purchase_discount_countdown')));
          bar.append(el('span', 'gd-bb-art'), title);
          const pct = text('.discount_pct');
          if (pct) bar.append(el('span', 'gd-bb-pct', pct));
          const price = el('span', 'gd-bb-p');
          const was = text('.discount_original_price');
          if (was) price.append(el('s', '', was));
          price.append(el('b', '', text('.discount_final_price') || text('.game_purchase_price')));
          const go = el('button', '', own.textContent.trim());
          go.type = 'button';
          go.addEventListener('click', () => { const b = ownButton(buyBox()); if (b) b.click(); });
          bar.append(price, go);
          document.body.appendChild(bar);
          // Up while the box is wholly above the screen. The watched area runs on without end below
          // the screen, so a jump past the box (Home, a link) still counts as the box coming back;
          // the latest word counts, as several can come at once in a fast scroll.
          watch = new IntersectionObserver(list => {
            if (bar) bar.classList.toggle('gd-up', !list[list.length - 1].isIntersecting);
          }, { rootMargin: '0px 0px 1000000px 0px' });
          watch.observe(box);
        };
        const tick = () => {
          if (!poster) {
            if (root.classList.contains('gd-app-art')) buildPoster();
            // the art is still on its way: its class on <html> brings the next look
            else if (!waiting && !root.classList.contains('gd-app-bare')) {
              waiting = new MutationObserver(() => {
                if (!root.classList.contains('gd-app-art') && !root.classList.contains('gd-app-bare')) return;
                waiting.disconnect();
                soon();
              });
              waiting.observe(root, { attributes: true, attributeFilter: ['class'] });
            }
          }
          if (poster) { addRating(); markGallery(); }
          if (bar && !(held && held.isConnected && held === buyBox())) dropBar();
          if (!bar) buildBar();
        };
        const stop = () => {
          if (waiting) { waiting.disconnect(); waiting = null; }
          if (galWatch) { galWatch.disconnect(); galWatch = null; }
          galRow = null;
          dropBar();
        };
        return { tick, stop };
      })();
      /* A game's page below the gallery, told over: the passport (one card in the right column for
         what Steam spreads over ten), the scoreboard over the reviews with the reviews in columns,
         and the system requirements as a table, with this PC on a card beside it. The looks are in
         css/store/app.css and css/store/reviews.css.
         What they say is read off Steam's own blocks, in Steam's words and the page's language.
         A block that has been told over is marked data-gd-told and hidden by the sheet; one that
         could not be read is left as Steam drew it. Nothing here goes by an English word: blocks
         are known by their ids and mounts, the rows of the requirements by their order and what
         stands in them. */
      const gameParts = (() => {
        // the theme's own words, in its language; {n} and the like are filled in
        const TEXT = {
          en: { inAll: '{n} in all', noLang: 'Not supported', also: 'Also', points: 'Points Shop items', all: 'Show all', fold: 'Show less',
            fullPad: 'Full controller support', partPad: 'Partial controller support',
            good: 'positive of {n}', mine: 'in your languages', of: '{p} of {n}', reviews: { one: '{n} review', other: '{n} reviews' },
            days: 'Last 30 days', allLangs: 'All languages', month: 'Reviews by month', week: 'Reviews by week', up: 'positive', down: 'negative',
            pc: 'This PC', rec: 'Recommended', min: 'Minimum', no: 'Below minimum', met: 'Meets the minimum', eye: 'Not compared',
            checked: '{a} of {b} parts checked', allRec: 'all at Recommended', someMin: 'some only at Minimum', someNo: 'some below Minimum', allMet: 'all at Minimum or above',
            blind: 'Nothing here can be checked by numbers: compare by eye.', note: 'Named processors and graphics cards are listed, not compared.',
            os: 'System', cpu: 'Processor', ram: 'Memory', gpu: 'Graphics', version: 'Version {n}', gb: 'GB', ghz: 'GHz',
            cores: { one: '{n} core', other: '{n} cores' }, threads: { one: '{n} thread', other: '{n} threads' }, vram: '{n} GB video memory',
            space: 'Space', needs: 'the game needs {n} GB', free: '{n} GB free', def: 'default' },
          uk: { inAll: 'усього {n}', noLang: 'Не підтримується', also: 'Також', points: 'предмети за жетони', all: 'Показати все', fold: 'Згорнути',
            fullPad: 'Повна підтримка контролерів', partPad: 'Часткова підтримка контролерів',
            good: 'схвальних із {n}', mine: 'вашими мовами', of: '{p} із {n}', reviews: { one: '{n} відгуку', other: '{n} відгуків' },
            days: 'Останні 30 днів', allLangs: 'Усіма мовами', month: 'Відгуки за місяцями', week: 'Відгуки за тижнями', up: 'схвальні', down: 'несхвальні',
            pc: 'Цей ПК', rec: 'Рекомендовані', min: 'Мінімальні', no: 'Нижче мінімальних', met: 'Мінімальним відповідає', eye: 'Не порівнюється',
            checked: 'перевірено {a} із {b}', allRec: 'усе на рівні рекомендованих', someMin: 'щось лише на рівні мінімальних', someNo: 'щось нижче мінімальних', allMet: 'усе не нижче мінімальних',
            blind: 'Тут нічого не перевірити за числами: порівняйте на око.', note: 'Названі процесори й відеокарти показано, але не порівняно.',
            os: 'Система', cpu: 'Процесор', ram: 'Пам’ять', gpu: 'Відеокарта', version: 'Версія {n}', gb: 'ГБ', ghz: 'ГГц',
            cores: { one: '{n} ядро', few: '{n} ядра', many: '{n} ядер', other: '{n} ядра' }, threads: { one: '{n} потік', few: '{n} потоки', many: '{n} потоків', other: '{n} потоку' }, vram: '{n} ГБ відеопам’яті',
            space: 'Місце', needs: 'грі треба {n} ГБ', free: 'вільно {n} ГБ', def: 'основний' },
          fr: { inAll: '{n} en tout', noLang: 'Non pris en charge', also: 'Aussi', points: 'articles à points', all: 'Tout afficher', fold: 'Réduire',
            fullPad: 'Compatibilité manette complète', partPad: 'Compatibilité manette partielle',
            good: 'positives sur {n}', mine: 'dans vos langues', of: '{p} sur {n}', reviews: { one: '{n} évaluation', other: '{n} évaluations' },
            days: '30 derniers jours', allLangs: 'Toutes les langues', month: 'Évaluations par mois', week: 'Évaluations par semaine', up: 'positives', down: 'négatives',
            pc: 'Ce PC', rec: 'Recommandée', min: 'Minimale', no: 'Sous le minimum', met: 'Atteint le minimum', eye: 'Non comparé',
            checked: '{a} éléments sur {b} vérifiés', allRec: 'tous au niveau recommandé', someMin: 'certains au minimum seulement', someNo: 'certains sous le minimum', allMet: 'tous au moins au minimum',
            blind: 'Rien ici ne se vérifie par les chiffres : comparez à l’œil.', note: 'Les processeurs et cartes graphiques nommés sont indiqués, pas comparés.',
            os: 'Système', cpu: 'Processeur', ram: 'Mémoire', gpu: 'Graphismes', version: 'Version {n}', gb: 'Go', ghz: 'GHz',
            cores: { one: '{n} cœur', other: '{n} cœurs' }, threads: { one: '{n} thread', other: '{n} threads' }, vram: '{n} Go de mémoire vidéo',
            space: 'Espace', needs: 'le jeu demande {n} Go', free: '{n} Go libres', def: 'par défaut' },
          es: { inAll: '{n} en total', noLang: 'No disponible', also: 'También', points: 'artículos de puntos', all: 'Mostrar todo', fold: 'Mostrar menos',
            fullPad: 'Compatibilidad total con mando', partPad: 'Compatibilidad parcial con mando',
            good: 'positivas de {n}', mine: 'en tus idiomas', of: '{p} de {n}', reviews: { one: '{n} reseña', other: '{n} reseñas' },
            days: 'Últimos 30 días', allLangs: 'Todos los idiomas', month: 'Reseñas por mes', week: 'Reseñas por semana', up: 'positivas', down: 'negativas',
            pc: 'Este PC', rec: 'Recomendado', min: 'Mínimo', no: 'Por debajo del mínimo', met: 'Cumple el mínimo', eye: 'Sin comparar',
            checked: '{a} de {b} componentes comprobados', allRec: 'todos en lo recomendado', someMin: 'algunos solo en el mínimo', someNo: 'algunos por debajo del mínimo', allMet: 'todos en el mínimo o más',
            blind: 'Aquí nada se puede comprobar con números: compara a ojo.', note: 'Los procesadores y tarjetas gráficas con nombre se muestran, no se comparan.',
            os: 'Sistema', cpu: 'Procesador', ram: 'Memoria', gpu: 'Gráficos', version: 'Versión {n}', gb: 'GB', ghz: 'GHz',
            cores: { one: '{n} núcleo', other: '{n} núcleos' }, threads: { one: '{n} hilo', other: '{n} hilos' }, vram: '{n} GB de memoria de vídeo',
            space: 'Espacio', needs: 'el juego necesita {n} GB', free: '{n} GB libres', def: 'principal' },
          it: { inAll: '{n} in tutto', noLang: 'Non supportata', also: 'Anche', points: 'articoli a punti', all: 'Mostra tutto', fold: 'Mostra meno',
            fullPad: 'Supporto completo per i controller', partPad: 'Supporto parziale per i controller',
            good: 'positive su {n}', mine: 'nelle tue lingue', of: '{p} su {n}', reviews: { one: '{n} recensione', other: '{n} recensioni' },
            days: 'Ultimi 30 giorni', allLangs: 'Tutte le lingue', month: 'Recensioni per mese', week: 'Recensioni per settimana', up: 'positive', down: 'negative',
            pc: 'Questo PC', rec: 'Consigliati', min: 'Minimi', no: 'Sotto il minimo', met: 'Raggiunge il minimo', eye: 'Non confrontato',
            checked: '{a} componenti su {b} verificati', allRec: 'tutti al livello consigliato', someMin: 'alcuni solo al minimo', someNo: 'alcuni sotto il minimo', allMet: 'tutti almeno al minimo',
            blind: 'Qui nulla si può verificare con i numeri: confronta a occhio.', note: 'I processori e le schede video con un nome sono elencati, non confrontati.',
            os: 'Sistema', cpu: 'Processore', ram: 'Memoria', gpu: 'Scheda video', version: 'Versione {n}', gb: 'GB', ghz: 'GHz',
            cores: { one: '{n} core', other: '{n} core' }, threads: { one: '{n} thread', other: '{n} thread' }, vram: '{n} GB di memoria video',
            space: 'Spazio', needs: 'il gioco richiede {n} GB', free: '{n} GB liberi', def: 'predefinito' },
        };
        const words = () => TEXT[lang()];
        const fill = (s, v) => s.replace(/\{(\w)\}/g, (m, k) => (k in v ? v[k] : m));
        const num = n => Number(n).toLocaleString(LOCALE[lang()], { maximumFractionDigits: 1 });
        const many = (forms, n) => fill(forms[new Intl.PluralRules(LOCALE[lang()]).select(n)] || forms.other, { n: num(n) });
        const day = (at, how) => new Date(at * 1000).toLocaleDateString(LOCALE[lang()], { ...how, timeZone: 'UTC' });
        // an element with its class and what goes in it: elements, strings; anything empty is left out
        const node = (tag, cls, ...kids) => {
          const e = document.createElement(tag);
          if (cls) e.className = cls;
          e.append(...kids.flat(Infinity).filter(Boolean));
          return e;
        };
        const link = (cls, from, ...kids) => {
          const a = node('a', cls, ...kids);
          a.setAttribute('href', (from && from.getAttribute('href')) || '#');
          return a;
        };
        const pic = (cls, src) => { const i = node('img', cls); i.src = src; i.alt = ''; return i; };
        const say = e => (e ? e.textContent : '').replace(/\s+/g, ' ').trim();
        const bare = e => say(e).replace(/[\s:\uff1a]+$/, '');            // a label of Steam's without its colon
        // the first words of a block: Steam's newer pieces have no names, but their order holds
        const firstWords = e => {
          if (!e) return '';
          const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
          while (w.nextNode()) { const s = w.currentNode.data.trim(); if (s) return s; }
          return '';
        };
        const numbersIn = s => (s.match(/\d(?:[\d.,\u00a0\u202f\u2009 ]*\d)?/g) || []).map(x => Number(x.replace(/\D/g, '')));
        const mounted = name => document.querySelector(`[data-featuretarget="${name}"]`);

        // ── the passport ──

        // The languages of the page's table: what each has, under Steam's own headings.
        const readLangs = table => {
          const [head, ...rows] = table ? table.querySelectorAll('tr') : [];
          if (!head) return null;
          const has = [...head.children].slice(1).map(bare);
          return { has, rows: rows.map(r => {
            const [name, ...cells] = r.children;
            const on = cells.length === has.length;
            return { name: say(name), on: has.map((h, i) => on && !!say(cells[i])), none: on ? '' : say(cells[0]) || words().noLang };
          }).filter(r => r.name) };
        };
        // Which of them are the player's: the languages the client asks pages for, by their names in
        // the page's language. The table writes some with a country ("Portuguese - Brazil").
        const mineOf = (rows, tags, page) => {
          const out = [];
          let tongue = null, land = null;
          try {
            tongue = new Intl.DisplayNames([page || 'en'], { type: 'language' });
            land = new Intl.DisplayNames([page || 'en'], { type: 'region' });
          } catch (e) { return out; }
          const low = s => String(s || '').toLocaleLowerCase(page || 'en');
          const seen = new Set();
          for (const tag of tags) {
            try {
              const l = new Intl.Locale(tag).maximize();
              const own = low(tongue.of(l.language));
              const rough = rows.filter(r => low(r.name).includes(own));
              const row = rough.length < 2 ? rough[0] :
                rough.find(r => low(r.name) === low(tongue.of(l.language + '-' + l.script))) ||
                rough.find(r => low(r.name).includes(low(land.of(l.region)))) || rough[0];
              const name = row ? row.name : tongue.of(l.language);
              if (seen.has(name)) continue;
              seen.add(name);
              out.push({ name, row });
            } catch (e) { /* not a language it knows */ }
          }
          return out.slice(0, 4);
        };
        // The details (Title, Genre, Developer…): Steam's labels in bold, each with what follows it.
        // The game's name is left out: it is on the poster.
        const readFacts = box => {
          const out = [];
          let now = null;
          const walk = from => {
            for (const n of from.childNodes) {
              if (n.nodeName === 'B') { now = { label: bare(n), value: [] }; out.push(now); }
              else if (n.nodeType === 1 && n.classList.contains('dev_row')) { walk(n); now = null; }
              else if (n.nodeName === 'BR') now = null;
              else if (now) now.value.push(n.cloneNode(true));
            }
          };
          walk(box);
          const told = out.map(f => ({ label: f.label, value: node('dd', 'gd-ps-dd', f.value) })).filter(f => f.label && say(f.value));
          return told.length > 1 ? told.slice(1) : told;
        };
        // What the passport is told from. Steam fills some of it in later, and draws some anew.
        const SOURCES = ['#category_block', '#languageTable', '[data-featuretarget=achievements]', '#achievement_block', '#apppage_metacritic_block',
          '[data-featuretarget=game-rating-block]', '#appDetailsUnderlinedLinks', '#awardsTable'];
        const sign = () => SOURCES.map(s => { const e = document.querySelector(s); return e ? say(e).length + '.' + e.querySelectorAll('a, img').length : ''; }).join('|');
        let pass = null, signed = '';
        const buildPass = () => {
          const side = document.querySelector('.rightcol.game_meta_data');
          if (!side) return;
          const T = words(), told = new Set(), next = node('div', 'gd-pass');
          const part = (cls, ...kids) => { const s = node('section', 'gd-ps-part ' + cls, ...kids); if (s.childNodes.length) next.append(s); return s; };
          const title = (text, aside) => node('div', 'gd-ps-h', text, aside && node('small', '', aside));

          // what the game can do, the controllers, and the notices (a EULA, the anti-cheat), which are moved here
          const cat = document.querySelector('#category_block');
          const accBox = mounted('store-sidebar-accessibility-info'), padBox = mounted('store-sidebar-controller-support-info');
          if (cat) {
            const feats = node('div', 'gd-ps-feats');
            for (const a of cat.querySelectorAll('a.game_area_details_specs_ctn')) {
              const img = a.querySelector('img'), name = say(a.querySelector('.label') || a);
              const f = link('gd-ps-feat', a, img ? pic('gd-ps-ico', img.src) : '', node('span', 'gd-ps-cut', name));
              f.title = name;
              feats.append(f);
            }
            const list = accBox ? [...accBox.querySelectorAll('li')].filter(li => say(li) && !li.querySelector('li')) : [];   // grouped by kind
            const acc = list.length ? node('details', 'gd-ps-acc', node('summary', 'gd-ps-feat', firstWords(accBox.querySelector('summary') || accBox)),
              node('div', 'gd-ps-accs', list.map(li => { const a = li.querySelector('a'); return a ? link('gd-chip', a, say(li)) : node('span', 'gd-chip', say(li)); }))) : '';
            let pads = '';
            if (padBox) {
              let p = {};
              try { p = JSON.parse(padBox.getAttribute('data-props')) || {}; } catch (e) { /* Steam's words alone */ }
              const kind = p.bFullXboxControllerSupport ? T.fullPad : p.bPartialXboxControllerSupport ? T.partPad : '';
              const said = kind ? firstWords(padBox) || kind : say(padBox) && firstWords(padBox);
              // the pads the player has, as Steam shows them; with none known, the ones the game takes
              const own = p.bHasXbox || p.bHasPS4 || p.bHasPS5;
              const xbox = own ? p.bHasXbox : kind, ps = own ? p.bHasPS4 || p.bHasPS5 : p.bPS4ControllerSupport || p.bPS5ControllerSupport;
              if (said) pads = node('div', 'gd-ps-pads', node('b', 'gd-ps-b', said), kind && xbox && node('span', 'gd-chip', 'Xbox'), ps && node('span', 'gd-chip', 'PlayStation'));
            }
            const known = e => e === padBox || e.classList.contains('game_area_features_list_ctn');
            const notes = [...document.querySelectorAll('#category_block > *, .gd-ps-notes > *')].filter(e => !known(e) && say(e));
            part('', feats.childNodes.length ? feats : '', acc, pads, notes.length ? node('div', 'gd-ps-notes', notes) : '');
            told.add(cat);
            const over = cat.previousElementSibling;
            if (over && over.classList.contains('responsive_block_header')) told.add(over);
          }

          // the languages: the player's own in full, the others by name
          const table = document.querySelector('#languageTable'), langs = readLangs(table);
          if (langs && langs.rows.length) {
            const own = mineOf(langs.rows, navigator.languages || [], root.lang);
            if (!own.length) own.push({ name: langs.rows[0].name, row: langs.rows[0] });
            const grid = node('div', 'gd-ps-langs');
            for (const { name, row } of own) {
              grid.append(node('span', 'gd-ps-lang', name), row && !row.none
                ? node('span', 'gd-ps-has', langs.has.map((h, i) => node('span', row.on[i] ? 'gd-ps-on' : 'gd-ps-off', h)))
                : node('span', 'gd-ps-none', row ? row.none : (langs.rows.find(r => r.none) || {}).none || T.noLang));
            }
            const shown = new Set(own.map(o => o.row));
            const rest = langs.rows.filter(r => !shown.has(r) && !r.none);
            const more = rest.length ? node('div', 'gd-ps-more', T.also + ' ', rest.map((r, i) => [i ? ' · ' : '',
              r.on[1] ? node('span', 'gd-ps-voiced', `${r.name} (${langs.has[1].toLocaleLowerCase()})`) : r.name])) : '';
            part('', title(bare(document.querySelector('#LanguagesHeader')), fill(T.inAll, { n: num(langs.rows.filter(r => !r.none).length) })), grid, more);
            told.add(table.closest('.block') || table);
          }

          // the numbers: achievements, Metacritic, the Points Shop
          const tile = (n, name, from, tone) => link('gd-ps-num' + (tone ? ' gd-tone-' + tone : ''), from, node('b', 'gd-ps-n', n), node('small', 'gd-ps-of', name));
          const tiles = [];
          const ach = mounted('achievements'), achLink = ach && ach.querySelector('a[aria-label]');
          const achN = achLink ? Math.max(0, ...numbersIn(achLink.getAttribute('aria-label'))) : 0;
          if (achN) { tiles.push(tile(num(achN), firstWords(achLink), achLink)); told.add(ach); }
          const meta = document.querySelector('#apppage_metacritic_block'), score = meta && Number(say(meta.querySelector('.score')));
          if (score) { tiles.push(tile(num(score), 'Metacritic', meta.querySelector('#game_area_metalink a'), score >= 75 ? 'good' : score >= 50 ? 'mid' : 'bad')); told.add(meta); }
          const shop = document.querySelector('#achievement_block'), shopLink = shop && shop.querySelector('.communitylink_achivement_plusmore');
          const shopN = shopLink ? Math.max(0, ...numbersIn(say(shopLink))) : 0;
          if (shopN) { tiles.push(tile(num(shopN), T.points, shopLink)); told.add(shop); }
          part('gd-ps-nums', tiles);

          // the age rating
          const rate = mounted('game-rating-block'), mark = rate && rate.querySelector('img');
          if (rate && say(rate)) {
            const lines = [];
            const w = document.createTreeWalker(rate, NodeFilter.SHOW_TEXT);
            while (w.nextNode()) if (w.currentNode.data.trim() && !w.currentNode.parentElement.closest('.ratings_title')) lines.push(node('div', '', w.currentNode.data.trim()));
            const badge = mark && pic('gd-ps-badge', mark.src);
            if (badge) badge.alt = mark.alt;
            part('gd-ps-rate', badge, node('div', '', lines));
            told.add(rate);
          }

          // the details and the links under them
          const about = document.querySelector('#appDetailsUnderlinedLinks');
          if (about) {
            const facts = about.querySelector('#genresAndManufacturer');
            const list = facts ? readFacts(facts) : [];
            if (list.length) part('', node('dl', 'gd-ps-facts', list.map(f => [node('dt', 'gd-ps-dt', f.label), f.value])));
            part('gd-ps-links', [...about.querySelectorAll('a.linkbar')].map(a => {
              const svg = a.querySelector('svg'), name = say(a);
              const to = /[?&]u=https?(?::|%3A)(?:\/|%2F){2}(?:www\.)?([^%/&]+)/i.exec(a.getAttribute('href') || '');
              const c = link('gd-chip', a, svg ? svg.cloneNode(true) : '', name || (!svg && to ? to[1] : ''));
              c.title = name || (to ? to[1] : '');
              return c;
            }).filter(c => c.childNodes.length));
            told.add(about);
          }

          // the awards: Steam's by name, and the pictures the developer put there, folded
          const awards = document.querySelector('#awardsTable');
          if (awards) {
            const list = [...awards.querySelectorAll('a[class*=steamawards]')].map(a => {
              const t = a.querySelector('.award_title');
              // "Labor of Love <span>Award</span>": the last word is Steam's flourish
              const name = t ? [...t.childNodes].filter(n => n.nodeName !== 'SPAN').map(n => (n.nodeName === 'BR' ? ' ' : n.textContent)).join('').replace(/\s+/g, ' ').trim() : '';
              const line = [say(a.querySelector('[class*=_winner]')), [say(a.querySelector('[class*=awardstitle]')), say(a.querySelector('[class*=_year]'))].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
              const img = a.querySelector('img');
              return name ? link('gd-ps-award', a, img ? pic('gd-ps-cup', img.src) : '', node('span', '', node('b', 'gd-ps-b', name), line)) : '';
            }).filter(Boolean);
            const shots = [...awards.querySelectorAll('img.bb_img')];
            if (list.length || shots.length) {
              const s = part('', title(bare(awards.querySelector('.block_title'))), list.length ? node('div', 'gd-ps-awards', list) : '');
              if (shots.length) {
                const box = node('div', 'gd-ps-shots', shots.map(i => pic('gd-ps-shot', i.src)));
                const more = node('button', 'gd-chip', T.all);
                more.type = 'button';
                more.addEventListener('click', () => { more.textContent = box.classList.toggle('gd-open') ? T.fold : T.all; });
                // one or two may fit whole: then there is nothing to unfold
                const whole = () => box.classList.toggle('gd-whole', !box.classList.contains('gd-open') && box.scrollHeight <= box.clientHeight + 2);
                for (const i of box.children) i.addEventListener('load', whole);
                s.append(box, more);
              }
              told.add(awards);
            }
          }

          // Embed and Report, Steam's own buttons, moved here
          const tools = [...document.querySelectorAll('#shareEmbedRow > a, .gd-ps-foot > a')];
          if (tools.length) {
            next.append(node('div', 'gd-ps-foot', tools));
            const row = document.querySelector('#shareEmbedRow');
            if (row) told.add(row);
          }

          if (!next.childNodes.length) { signed = sign(); return; }
          if (pass && pass.isConnected) pass.replaceWith(next);
          else {
            const first = [...side.children].find(e => told.has(e));
            if (first) first.before(next); else side.prepend(next);
          }
          pass = next;
          for (const e of document.querySelectorAll('[data-gd-told=pass]')) if (!told.has(e)) e.removeAttribute('data-gd-told');
          for (const e of told) e.setAttribute('data-gd-told', 'pass');
          signed = sign();
        };

        // ── the scoreboard ──

        // The two rows of the glance: the last thirty days, and all time (a game with few recent
        // reviews has the second alone). Steam writes the numbers in each row's tooltip, in words
        // and order that change with the language ("97% of the 1,640…", "%98…", "1,640件中97%"):
        // the percentage is the number by the sign, the count the largest other one.
        const readScore = doc => {
          const all = [...doc.querySelectorAll('#userReviews a.user_reviews_summary_row')].map(r => {
            const tip = (r.getAttribute('data-tooltip-html') || '').replace(/<[^>]*>/g, ' ');
            const p = /(\d{1,3})\s*%|%\s*(\d{1,3})/.exec(tip);
            const v = r.querySelector('.game_review_summary');
            if (!p || !v) return null;
            const left = numbersIn(tip.replace(p[0], ' | '));
            const thirty = left.indexOf(30);
            if (left.length > 1 && thirty >= 0) left.splice(thirty, 1);
            const n = Math.max(0, ...left);
            return n ? { pct: Number(p[1] || p[2]), n, verdict: say(v), tone: /negative/.test(v.className) ? 'bad' : /mixed/.test(v.className) ? 'mid' : 'good' } : null;
          });
          return { main: all[all.length - 1] || null, recent: all.length > 1 ? all[0] : null };
        };
        let board = null, history = null;
        const meter = (pct, cls) => { const i = node('i', 'gd-rb-fill'); i.style.width = pct + '%'; return node('div', 'gd-rb-meter' + (cls || ''), i); };
        const drawHistory = data => {
          const T = words(), all = (data && data.rollups) || [], last = (data && data.recent) || [];
          const chart = board.querySelector('.gd-rb-chart'), spark = board.querySelector('.gd-rb-spark');
          const tip = (when, r) => `${when}: ${num(r.recommendations_up)} ${T.up} · ${num(r.recommendations_down)} ${T.down}`;
          if (chart && all.length > 1) {
            // the bad ones hang under the line, on the same scale, in a quarter of the height
            const DOWN = 26;
            const most = Math.max(1, ...all.map(r => Math.max(r.recommendations_up, r.recommendations_down * 100 / DOWN)));
            const month = r => day(r.date, { month: 'short', year: 'numeric' });
            const key = (cls, name) => node('span', '', node('i', 'gd-rb-key ' + cls), name);
            const bars = node('div', 'gd-rb-bars' + (all.length > 80 ? ' gd-dense' : ''), all.map(r => {
              const up = node('i', 'gd-rb-up'), down = node('i', 'gd-rb-down');
              up.style.height = r.recommendations_up / most * 100 + '%';
              down.style.height = Math.min(100, r.recommendations_down / most * 100 * 100 / DOWN) + '%';
              const c = node('div', 'gd-rb-bar', up, node('i', 'gd-rb-axis'), down);
              c.title = tip(data.rollup_type === 'week' ? day(r.date, { day: 'numeric', month: 'short', year: 'numeric' }) : month(r), r);
              return c;
            }));
            chart.replaceChildren(
              node('div', 'gd-rb-h', data.rollup_type === 'week' ? T.week : T.month, node('span', 'gd-rb-keys', key('gd-rb-up', T.up), key('gd-rb-down', T.down))),
              bars,
              node('div', 'gd-rb-ticks', [all[0], all[all.length >> 1], all[all.length - 1]].map(r => node('span', '', month(r)))));
          } else if (chart) { chart.remove(); board.classList.add('gd-short'); }
          if (spark && last.length) {
            const most = Math.max(1, ...last.map(r => r.recommendations_up + r.recommendations_down));
            spark.replaceChildren(...last.map(r => {
              const n = r.recommendations_up + r.recommendations_down;
              const i = node('i', 'gd-rb-day' + (n && r.recommendations_down / n > .3 ? ' gd-bad' : ''));
              i.style.height = Math.max(2, n / most * 100) + '%';
              i.title = tip(day(r.date, { day: 'numeric', month: 'short' }), r);
              return i;
            }));
          } else if (spark) spark.remove();
        };
        const buildBoard = (row, rv) => {
          const T = words(), { main, recent } = readScore(document);
          if (!main) return false;
          const pct = p => p + '%';
          // Steam's row of scores says how many reviews there are in every language: the first of
          // its boxes after the one for the player's own languages
          const every = [...rv.querySelectorAll('[data-gd-rv-score]')][1];
          const everyN = every ? Math.max(0, ...numbersIn(say(every))) : 0;
          const everyV = every && every.querySelector('.Focusable');
          board = node('div', 'gd-rb',
            node('div', 'gd-rb-now',
              node('div', 'gd-rb-big',
                node('div', 'gd-rb-pct', String(main.pct), node('small', 'gd-rb-sign', '%')),
                node('div', 'gd-rb-says', node('b', 'gd-rb-verdict gd-tone-' + main.tone, main.verdict),
                  node('span', 'gd-rb-of', fill(T.good, { n: many(T.reviews, main.n) }) + (everyN > main.n ? ' ' + T.mine : '')))),
              meter(main.pct),
              recent && node('div', 'gd-rb-row', T.days + ' · ', node('b', 'gd-rb-b', pct(recent.pct)), ' ' + fill(T.of, { p: '', n: num(recent.n) }).trim() + ' · ',
                node('span', 'gd-rb-b gd-tone-' + recent.tone, recent.verdict), meter(recent.pct, ' gd-thin'), node('div', 'gd-rb-spark')),
              everyN > main.n && node('div', 'gd-rb-all', T.allLangs + ' · ', node('b', 'gd-rb-n', many(T.reviews, everyN)), everyV && say(everyV) ? ' · ' + say(everyV) : '')),
            node('div', 'gd-rb-chart'));
          board.gdTones = new Map([main, recent].filter(Boolean).map(r => [r.verdict, r.tone]));
          if (!history) {
            history = fetch(`/appreviewhistogram/${appOfPage()}?l=english&review_score_preference=0`, { credentials: 'same-origin' })
              .then(r => r.json()).then(j => (j && j.results) || null).catch(() => null);
          }
          const mine = board;
          history.then(d => { if (board === mine) drawHistory(d); });
          return true;
        };
        const placeBoard = () => {
          const rv = document.querySelector('[data-gd-appreviews]'), rule = rv && rv.querySelector('[data-gd-rv-rule]');
          const row = rule && rule.parentElement;
          if (!row) return;
          if (!board && !buildBoard(row, rv)) return;
          if (board.nextElementSibling !== row) row.before(board);
          if (!row.hasAttribute('data-gd-told')) row.setAttribute('data-gd-told', 'score');
          // the verdict where the reviews name it again, in its own colour and not Steam's blue
          for (const e of rv.querySelectorAll('.Focusable > span:only-child:not([data-gd-tone])')) {
            const tone = board.gdTones.get(say(e));
            if (tone) e.setAttribute('data-gd-tone', tone);
          }
        };

        // ── the system requirements ──

        // One column of Steam's: its heading, the labelled rows, and the lines without a label.
        const readColumn = c => {
          const rows = new Map(), notes = [];
          for (const li of c.querySelectorAll('li')) {
            const b = li.querySelector('strong');
            const text = say(li);
            if (!b) { if (text) notes.push(text); continue; }
            const value = text.slice(say(b).length).trim();
            if (value) rows.set(bare(b).replace(/\s*\*$/, ''), { label: bare(b), value });
          }
          return { head: bare(c.querySelector('strong')), rows, notes };
        };
        const readNeeds = box => {
          const cols = [...box.querySelectorAll('.game_area_sys_req_leftCol, .game_area_sys_req_rightCol, .game_area_sys_req_full')].map(readColumn).filter(c => c.rows.size);
          if (!cols.length) return null;
          const [min, rec] = cols;
          const keys = [...min.rows.keys()];
          if (rec) [...rec.rows.keys()].forEach((k, i, all) => { if (!keys.includes(k)) keys.splice(i ? keys.indexOf(all[i - 1]) + 1 : 0, 0, k); });
          const rows = keys.map(k => { const a = min.rows.get(k), b = rec && rec.rows.get(k); return { label: (a || b).label, min: a ? a.value : '', rec: b ? b.value : '' }; });
          return { heads: cols.slice(0, 2).map(c => c.head), rows, notes: [...new Set(cols.flatMap(c => c.notes))] };
        };
        // An amount in gigabytes, in the unit of any of Steam's languages.
        const gbOf = s => {
          const m = /(\d+(?:[.,]\d+)?)\s*(?:([GMTГМТ])\s?[BБ]|([GMT])o(?![a-z]))/.exec(s || '') || /(\d+(?:[.,]\d+)?)\s*([gmt])b/i.exec(s || '');
          if (!m) return 0;
          const u = (m[2] || m[3]).toUpperCase();
          return Number(m[1].replace(',', '.')) * (/[TТ]/.test(u) ? 1024 : /[MМ]/.test(u) ? 1 / 1024 : 1);
        };
        // Which row is which. The labels are in Steam's language; their order is not: the system, the
        // processor, the memory, the graphics, DirectX, then the storage. The memory is the first
        // amount, the storage the last that opens its row, and a graphics card's own memory is
        // neither. (Checked against the English labels of fifty games, and across ten languages.)
        const CARD = /geforce|gtx|rtx|radeon|\brx\s?\d|\bu?hd\s?(?:graphics|\d{3})|\b(?:iris|arc)\b|nvidia|vram|video|graphics|opengl|shader|vulkan|metal|\bgpu\b|\bati\b|directx/i;
        const CHIP = /[gm]hz|\bcores?\b|intel|\bamd\b|ryzen|athlon|cpu|processor|\bm[1-5]\b/i;
        const rolesOf = rows => {
          const at = {}, text = r => r.min || r.rec;
          const amount = r => gbOf(text(r)) > 0 && !CARD.test(text(r));
          const place = r => rows.indexOf(r);
          if (rows[0] && (/windows/i.test(text(rows[0])) || !(CHIP.test(text(rows[0])) || gbOf(text(rows[0]))))) at.os = rows[0];
          at.dx = rows.find(r => /directx/i.test(r.label));
          const from = at.os ? 1 : 0, sized = rows.filter((r, i) => i >= from && r !== at.dx && amount(r));
          const opens = sized.filter(r => /^\d/.test(text(r)));
          const card = rows.find((r, i) => i > from && r !== at.dx && r !== sized[0] && CARD.test(text(r)));
          // one amount alone is the memory if the graphics or DirectX come after it; two that end in
          // the same words ("… available space", a soundtrack's) are both room on the disk
          const later = card || at.dx, tail = r => text(r).replace(/^.*?\d[\d.,]*\s*[^\d\s]+\s*/, '');
          const twice = sized.length > 1 && tail(sized[0]) && tail(sized[0]) === tail(sized[sized.length - 1]) && !/ram/i.test(tail(sized[0]));
          if (!twice && (sized.length > 1 || (sized[0] && later && place(sized[0]) < place(later)))) at.ram = sized[0];
          const last = list => list.filter(r => r !== at.ram).pop();
          at.disk = last(opens) || last(sized);
          const upTo = at.ram ? place(at.ram) : card ? place(card) : at.dx ? place(at.dx) : at.disk ? place(at.disk) : rows.length;
          if (upTo > from) at.cpu = rows[from];
          const next = at.ram && rows[place(at.ram) + 1];
          at.gpu = card && card !== at.cpu ? card : next && next !== at.dx && next !== at.disk ? next : undefined;
          return at;
        };
        // Is a requirement met by this PC? true, false, or null when its text cannot be checked by
        // numbers. A processor or a graphics card given by name is never judged.
        const NAMED = /\bi[3579][\s-]|\bcore[\s™®-]*(?:2\s*(?:duo|quad|extreme)|i\d|ultra)|snapdragon|ryzen|threadripper|\bfx[\s-]?\d|phenom|athlon|pentium|celeron|xeon|\bm[1-5]\b/i;
        const CORES = { single: 1, dual: 2, quad: 4, hexa: 6, six: 6, octa: 8, eight: 8 };
        const familyOf = os => (/windows/i.test(os) ? 'win' : /mac|os x|darwin/i.test(os) ? 'mac' : 'linux');
        const winOf = s => { const m = /win(?:dows)?\s*(?:®|\(r\)|™)?\s*(\d+)/i.exec(s); return m ? Number(m[1]) : /windows\s*(?:xp|vista|2000)/i.test(s) ? 5 : 0; };
        const CHECK = {
          os: (s, pc) => { const v = winOf(s), own = winOf(pc.os); return v && own && v < 1000 ? own >= v : null; },
          cpu: (s, pc) => {
            if (NAMED.test(s)) return null;
            const c = /(single|dual|quad|hexa|six|octa|eight)[\s-]*core/i.exec(s) || /(\d+)[\s-]*(?:\w+\s)?cores?\b/i.exec(s);
            const want = c ? CORES[c[1].toLowerCase()] || Number(c[1]) : 0;
            const hz = /(\d+(?:[.,]\d+)?)\s*ghz/i.exec(s), ghz = hz ? Number(hz[1].replace(',', '.')) : 0;
            if (want && pc.cores && pc.cores < want) return false;
            // a newer processor does more at a lower clock: a slower one is not called short
            if (ghz && !(pc.hz / 1e9 >= ghz - .05)) return null;
            return want || ghz ? true : null;
          },
          ram: (s, pc) => { const g = gbOf(s); return g && pc.ramMB ? pc.ramMB / 1024 >= g - .6 : null; },
          dx: (s, pc) => { const v = /(\d+)/.exec(s); return v && winOf(pc.os) >= 10 ? Number(v[1]) <= 12 : null; },
        };
        // How far this PC goes for one row: 'rec', 'min', 'no', or '' where nothing can be said. A
        // recommended part that cannot be checked is not called "only at Minimum". `single`: the
        // game gives one list of requirements.
        const levelOf = (role, row, pc, single) => {
          if (!row || !CHECK[role]) return '';
          const rec = row.rec ? CHECK[role](row.rec, pc) : null, min = row.min ? CHECK[role](row.min, pc) : null;
          if (rec === true) return 'rec';
          if (min === false) return 'no';
          if (!row.rec) return min !== true ? '' : single ? 'min' : 'rec';
          return rec === false && (min === true || !row.min) ? 'min' : '';
        };
        const drawNeeds = needs => node('table', 'gd-rq-table',
          node('thead', '', node('tr', '', node('th', 'gd-rq-th'), needs.heads.map(h => node('th', 'gd-rq-th', h)))),
          node('tbody', '', needs.rows.map(r => node('tr', 'gd-rq-row', node('td', 'gd-rq-td', r.label),
            [r.min, r.rec].slice(0, needs.heads.length).map(v => node('td', 'gd-rq-td', v || '—'))))));
        const drawPc = (needs, pc, foreign) => {
          const T = words(), at = rolesOf(needs.rows), single = needs.heads.length < 2;
          // a game for another system (Proton): its system and DirectX say nothing about this PC
          const level = role => (foreign && (role === 'os' || role === 'dx') ? '' : levelOf(role, at[role], pc, single));
          const PARTS = ['os', 'cpu', 'ram', 'gpu', ...(at.dx && !foreign && winOf(pc.os) >= 10 ? ['dx'] : [])];
          const lv = Object.fromEntries(PARTS.map(p => [p, level(p)]));
          const got = PARTS.filter(p => lv[p]), to = PARTS.filter(p => at[p]).length;
          if (!to) return null;               // a soundtrack: room on the disk and nothing else
          const worst = got.some(p => lv[p] === 'no') ? 'no' : got.some(p => lv[p] === 'min') ? 'min' : got.length ? 'rec' : '';
          const tone = l => (l === 'no' ? 'bad' : l === 'min' && !single ? 'mid' : 'good');
          const name = l => (l === 'min' && single ? T.met : T[l]);
          const short = s => String(s || '').replace(/\((?:R|TM)\)/gi, '').replace(/\s+\d+-Core Processor$|\s+@.*$|\s+with Radeon.*$/i, '').replace(/\s+CPU\b/i, '').replace(/^(?:NVIDIA|AMD|Intel)\s+(?=GeForce|Radeon)/, '').replace(/\s+/g, ' ').trim();
          const gb = n => `${num(Math.round(n))} ${T.gb}`;
          const what = {
            os: [pc.os], ram: [gb(pc.ramMB / 1024)], dx: [fill(T.version, { n: 12 })],
            cpu: [short(pc.cpu), [pc.cores && many(T.cores, pc.cores), pc.threads && many(T.threads, pc.threads), pc.hz && `${num(pc.hz / 1e9)} ${T.ghz}`].filter(Boolean).join(' · ')],
            gpu: [short(pc.gpu), pc.vramMB >= 512 ? fill(T.vram, { n: num(Math.round(pc.vramMB / 1024)) }) : ''],
          };
          const title = { os: T.os, cpu: T.cpu, ram: T.ram, gpu: T.gpu, dx: 'DirectX' };
          const parts = PARTS.filter(p => what[p][0]).map(p => {
            const dot = node('i', 'gd-pc-dot' + (lv[p] ? ' gd-tone-' + tone(lv[p]) : ''));
            dot.title = lv[p] ? name(lv[p]) : T.eye;
            return node('li', 'gd-pc-part', node('span', 'gd-pc-name', title[p]), node('b', 'gd-pc-what', what[p][0], what[p][1] && node('small', 'gd-pc-sub', what[p][1])), dot);
          });
          const why = !worst ? T.blind : fill(T.checked, { a: got.length, b: to }) + ' · ' + (worst === 'no' ? T.someNo : single ? T.allMet : worst === 'min' ? T.someMin : T.allRec);
          const card = node('aside', 'gd-pc', node('div', 'gd-pc-side', node('div', 'gd-pc-eye', T.pc),
            worst && node('div', 'gd-pc-verdict gd-tone-' + tone(worst), name(worst)), node('p', 'gd-pc-why', why), node('ul', 'gd-pc-parts', parts)));
          const disks = (pc.disks || []).filter(d => d.drive && d.free > 0);
          if (disks.length) {
            const GB = 1073741824, need = at.disk ? gbOf(at.disk.rec) || gbOf(at.disk.min) : 0, most = Math.max(...disks.map(d => d.free));
            card.append(node('div', 'gd-pc-side', node('div', 'gd-pc-eye gd-pc-space', T.space + (need ? ' · ' + fill(T.needs, { n: num(need < 1 ? need : Math.round(need)) }) : '')),
              node('ul', 'gd-pc-disks', disks.sort((a, b) => b.def - a.def || a.drive.localeCompare(b.drive)).slice(0, 6).map(d => {
                const room = node('i', 'gd-pc-room'), wants = need && node('i', 'gd-pc-wants');
                room.style.width = d.free / most * 100 + '%';
                if (wants) wants.style.width = Math.min(100, need * GB / most * 100) + '%';
                return node('li', 'gd-pc-disk' + (need && d.free < need * GB ? ' gd-short' : ''), node('span', 'gd-pc-drive', d.drive, d.def && node('small', '', T.def)),
                  node('div', 'gd-pc-bar', room, wants), node('b', 'gd-pc-free', fill(T.free, { n: num(Math.round(d.free / GB)) })));
              }))));
          }
          card.append(node('p', 'gd-pc-note', T.note));
          return card;
        };
        // The table and the card need more width than Steam's left column has. They take the right
        // column's too, when it has ended above them. The column itself is as tall as the page, so
        // what counts is where its last piece ends.
        let fold = null, sizes = null, seen = new Set(), fitting = 0;
        const fit = () => {
          fitting = 0;
          const side = document.querySelector('.rightcol.game_meta_data');
          if (!fold || !fold.isConnected || !side) return;
          const ends = [...side.children].map(e => e.getBoundingClientRect()).filter(b => b.height > 0).map(b => b.bottom);
          const at = fold.getBoundingClientRect(), col = side.getBoundingClientRect();
          const wide = Math.max(0, ...ends) + 24 < at.top && col.left > at.left + 300;
          const w = wide ? Math.round(col.right - at.left) + 'px' : '';
          if (fold.style.getPropertyValue('--gd-rq-w') === w) return;
          fold.toggleAttribute('data-gd-wide', wide);
          if (wide) { fold.style.setProperty('--gd-rq-w', w); fold.style.setProperty('--gd-rq-side', Math.round(col.width) + 'px'); }
          else { fold.style.removeProperty('--gd-rq-w'); fold.style.removeProperty('--gd-rq-side'); }
        };
        const refit = () => { if (!fitting) fitting = requestAnimationFrame(fit); };
        const watchSizes = () => {
          if (!sizes) sizes = new ResizeObserver(refit);
          const side = document.querySelector('.rightcol.game_meta_data');
          for (const e of [document.querySelector('.leftcol.game_description_column'), side, ...(side ? side.children : [])]) {
            if (e && !seen.has(e)) { seen.add(e); sizes.observe(e); }
          }
        };
        const buildNeeds = () => {
          const sys = document.querySelector('.sys_req');
          const boxes = sys ? [...sys.querySelectorAll('.game_area_sys_req')].filter(b => !b.querySelector('.gd-rq')) : [];
          if (!boxes.length || sys.hasAttribute('data-gd-rq')) return;
          sys.setAttribute('data-gd-rq', '');
          const made = [];
          for (const box of boxes) {
            const needs = readNeeds(box);
            if (!needs || needs.rows.length < 2) continue;      // free text: Steam's own stays
            const grid = node('div', 'gd-rq-grid', drawNeeds(needs));
            box.append(node('div', 'gd-rq', needs.notes.length ? node('p', 'gd-rq-notes', needs.notes.join(' · ')) : '', grid));
            box.setAttribute('data-gd-rq-told', '');
            made.push({ os: box.getAttribute('data-os') || 'win', needs, grid });
          }
          if (!made.length) return;
          fold = sys.closest('.game_page_autocollapse_ctn') || sys;
          fold.setAttribute('data-gd-rq-fold', '');
          fit();
          askPc().then(pc => {
            if (!pc || !pc.os) return;
            const family = familyOf(pc.os);
            const own = made.find(m => m.os === family) || (family === 'linux' && made.find(m => m.os === 'win'));
            if (!own) return;
            const card = drawPc(own.needs, pc, own.os !== family);
            if (!card) return;
            own.grid.append(card);
            own.grid.classList.add('gd-two');
            refit();
          });
        };

        const tick = () => {
          if (signed !== sign() || (pass && !pass.isConnected)) buildPass();
          if (ready('reviews')) placeBoard();
          buildNeeds();
          watchSizes();
        };
        const stop = () => {
          if (sizes) { sizes.disconnect(); sizes = null; }
          seen = new Set();
        };
        return { tick, stop };
      })();
      // The wishlist is a virtual list: its height is worked out from a fixed row height. An
      // extension that adds to a row (Allkeyshop's prices) makes the rows taller than that, they
      // run past the end of the list, and the footer, which follows the list, lies over the last
      // games. It only matters with the footer on screen, so only then is it measured.
      const fitFooter = () => {
        const foot = document.getElementById('footer');
        if (!foot) return;
        // with the shelf on, the list is folded away and the footer follows the shelf
        if (page !== 'wishlist' || shelf.on()) { if (foot.style.marginTop) foot.style.marginTop = ''; return; }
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
        takeStrips();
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
        if (page === 'front') front.early();
        if (page === 'search') cat.early();
        if (!base) base = findBase();
        if (base) {
          for (const [name, wanted] of PARTS) {
            const want = wanted();
            if (want && !parts[name] && (tries[name] || 0) < 5) {
              const link = document.createElement('link');
              link.rel = 'stylesheet';
              link.href = base + 'store/' + name + '.css';
              link.setAttribute('data-gd-part', name);
              link.addEventListener('load', () => { link.setAttribute('data-gd-ready', ''); soon(); }, { once: true });
              // A sheet refused is asked for again, a few times, later each time. In a page's first
              // moments in a new tab the page's own security policy still holds and keeps out every
              // file of the theme's, until Millennium lifts it.
              link.addEventListener('error', () => {
                if (parts[name] !== link) return;
                link.remove();
                delete parts[name];
                tries[name] = (tries[name] || 0) + 1;
                setTimeout(soon, 1000 * tries[name]);
              }, { once: true });
              (document.head || root).appendChild(link);
              parts[name] = link;
            } else if (!want && parts[name]) {
              parts[name].remove();
              delete parts[name];
            }
          }
        }
        if (page !== 'wishlist') shelf.stop();
        else if (ready('wishlist')) shelf.tick();   // css/store/wishlist.css holds the shelf's look
        if (page !== 'front') front.stop();
        else if (ready('front') || !front.wanted()) front.tick();   // css/store/front.css holds its look
        if (page !== 'search') cat.stop();
        else if (ready('search') || !cat.wanted()) cat.tick();   // css/store/search.css holds its look
        if (page === 'app' && ready('app') && !plainApp()) { gamePage.tick(); gameParts.tick(); }
        else { gamePage.stop(); gameParts.stop(); }
        fitFooter();
      };
      // ProtonDB's panel comes over the purchase boxes, which on a page with a poster is far below
      // the price. There it joins the facts, after HLTB for Steam's times (css/store/app.css). The
      // plugin finds its panel by its id wherever it stands, and a new one is moved the same way.
      const takeProton = () => {
        const info = document.querySelector('.gd-info'), panel = info && document.getElementById('protondb-badge');
        if (panel && panel.parentElement !== info) info.append(panel);
      };
      // at most four times a second while the page keeps changing, and once more after it settles
      const soon = () => {
        if (queued) return;
        queued = setTimeout(mark, Math.max(0, 250 - (performance.now() - last)));
      };
      mark();
      // Until the store menu strip is there, it is looked for on every change, at once, and not
      // with the rest a quarter of a second later: its look waits for its mark, and in between
      // Steam's blue band and buttons showed (#36).
      new MutationObserver(() => { if (!stripSeen) takeStrips(); hideDashes('hltb-store-data', '.hltb-store-row span'); takeProton(); soon(); }).observe(root, { childList: true, subtree: true });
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
    // view all reach the page that way. So the theme does not listen for it (it stands in that
    // seat on a game's page only, to ask for the logo and this PC's parts: see `seat`).
    const appOfPage = () => (location.pathname.match(/\/app\/(\d+)/) || [])[1] || '';
    const appid = appOfPage();
    if (appid) {
      // the plain address at once, for the blurred ground; the current picture, if it differs, a
      // moment later. The accent is taken once, from the picture that stays.
      const plainHero = `https://shared.steamstatic.com/store_item_assets/steam/apps/${appid}/library_hero.jpg`;
      root.style.setProperty('--gd-art', `url("${plainHero}")`);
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
      const tint = url => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const picked = accentFrom(img);
          if (picked) { own = [picked.accent, picked.ink]; wear(); }
        };
        img.src = url;
      };
      // asked at once when the game has no logo kept at all, not after the store's answer
      const early = keptLogo(appid, 0) ? null : askLogo(appid);
      storeAssets(appid).then(art => {
        if (art.hero !== plainHero) root.style.setProperty('--gd-art', `url("${art.hero}")`);
        // css/store/app.css draws the scene and the poster only over art that is there. A DLC has
        // no library pictures, nor have soundtracks and some old games: their scene is the art of
        // the game they belong to, else their page's own background or their first screenshot, and
        // their cover is the store's wide picture (gd-app-wide). With none of these the page keeps
        // Steam's top. The cover and the logo come in once they have loaded; a logo that does not
        // load leaves the plain one to try.
        const there = url => new Promise(res => {
          if (!url) { res(''); return; }
          const pic = new Image();
          pic.onload = () => res(url);
          pic.onerror = () => res('');
          pic.src = url;
        });
        (async () => {
          let scene = await there(art.hero);
          if (!scene) {
            const game = art.parent ? await storeAssets(String(art.parent)) : null;
            scene = await there(game && game.hero) || await there(art.back) || await there(art.shot);
            if (!scene) { root.classList.add('gd-app-bare'); return; }
            root.style.setProperty('--gd-art', `url("${scene}")`);
            tint(scene);
          }
          if (!plainApp()) root.classList.add('gd-app-art');
        })();
        (async () => {
          // portrait.png is no cover: Steam makes one of the wide picture and a blur above and below
          const tall = /\/portrait\.png/.test(art.capsule) ? '' : await there(art.capsule), pic = tall || await there(art.wide) || await there(art.header);
          if (!pic || plainApp()) return;
          root.style.setProperty('--gd-app-capsule', `url("${pic}")`);
          root.classList.toggle('gd-app-wide', !tall);
          root.classList.add('gd-app-cover');
        })();
        // read with CORS first, to be cut and for the glow (see `shaped`); a picture that will
        // not come that way is asked for once more as a plain one
        const showLogo = (url, plain) => {
          const logo = new Image();
          if (!plain) logo.crossOrigin = 'anonymous';
          const wear = (u, ratio) => {
            if (plainApp()) return;
            root.style.setProperty('--gd-app-logo', `url("${u}")`);
            if (ratio > 0) root.style.setProperty('--gd-app-logo-ratio', String(Math.round(ratio * 1000) / 1000));
            root.classList.add('gd-app-logo');
          };
          const natural = () => logo.naturalWidth / (logo.naturalHeight || 1);
          logo.onload = () => {
            if (plain) wear(url, natural());
            else shaped(logo).then(s => { if (s) wear(s.url, s.ratio); else wear(url, natural()); });
          };
          logo.onerror = () => {
            if (!plain) showLogo(url, true);
            else if (url !== art.logo) showLogo(art.logo);
          };
          logo.src = url;
        };
        const kept = keptLogo(appid, art.stamp);
        if (kept) showLogo(kept);
        else {
          (early || askLogo(appid)).then(url => {
            if (url) keepLogo(appid, url, art.stamp);
            showLogo(url || art.logo);
          });
        }
        tint(art.hero);
      });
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
  // The answers to a game's store page and its hub (askMain there). They ask for the game's logo: the client's
  // details for the game name the current one, and the client fetches them for any game. And the
  // store page asks what this PC is made of, for the system requirements: the system, the processor, the
  // memory, the graphics card and the room on the disks Steam installs to, and nothing that names
  // the PC or its owner. Only those pages are answered, and the second question only on the store.
  // The page is in the main window's web view, and that view hears it ('message': its listeners add
  // up, unlike the page's seat) and carries the answer back. Listened for from the main window
  // only, on the view it has now; taken off when the window goes.
  let deskView = null, deskHear = null;
  const pcParts = async o => {
    const pc = { os: '', disks: [] };
    try {
      const s = await o.SteamClient.System.GetSystemInfo();
      Object.assign(pc, { os: s.sOSName || '', cpu: (s.sCPUName || '').trim(), hz: s.nCPUHz || 0, cores: s.nCPUPhysicalCores || 0,
        threads: s.nCPULogicalCores || 0, ramMB: s.nSystemRAMSizeMB || 0, gpu: s.sVideoCardName || '', vramMB: s.nVideoRAMSizeMB || 0 });
    } catch (e) { /* no such call in this client: no card */ }
    try {
      for (const f of await o.SteamClient.InstallFolder.GetInstallFolders()) {
        const at = String(f.strDriveName || '');
        const drive = /^[a-z]:/i.test(at) ? at.slice(0, 2).toUpperCase() : (at.split('/').filter(Boolean).pop() || at).slice(0, 10);
        if (f.bIsMounted === false || !drive || pc.disks.some(d => d.drive === drive)) continue;
        pc.disks.push({ drive, free: Number(f.nFreeSpace) || 0, def: !!f.bIsDefaultFolder });
      }
    } catch (e) { /* the parts without the disks */ }
    return pc;
  };
  const desk = () => {
    if (!isMain) return;
    let o = null, view = null;
    try { o = shared(); view = o && o.MainWindowBrowserManager && o.MainWindowBrowserManager.m_browser; } catch (e) { return; }
    if (!view || view === deskView || typeof view.on !== 'function') return;
    if (deskView) { try { deskView.off('message', deskHear); } catch (e) { /* gone with its page */ } }
    deskView = view;
    const answer = (topic, what) => { try { view.PostMessage(topic, JSON.stringify(what)); } catch (e) { /* the view has gone */ } };
    const tellLogo = args => {
      let id = 0;
      try { id = Number(JSON.parse(args).appid); } catch (e) { return; }
      if (!(id > 0)) return;
      const s = o.appDetailsStore;
      const send = () => {
        let file = '';
        try { file = s.GetAppDetails(id).libraryAssets.strLogoImage || ''; } catch (e) { /* not known */ }
        answer('GlassDusk.logo', { appid: id, logo: !file ? '' : /^https:\/\//.test(file) ? file : `${CDN(id)}/${file}` });
      };
      let ask = null;
      try { if (!s.GetAppDetails(id)) ask = s.RequestAppDetails(id); } catch (e) { /* no such store: nothing to tell */ }
      if (!ask) { send(); return; }
      Promise.race([ask, new Promise(r => setTimeout(r, 3500))]).then(send, send);
    };
    deskHear = (msg, args, from) => {
      const store = /^https:\/\/store\.steampowered\.com\/app\//.test(from || '');
      if (!store && !/^https:\/\/steamcommunity\.com\/app\/\d+\/?(?:[?#]|$)/.test(from || '')) return;
      if (msg === 'GlassDusk.logo?') tellLogo(args);
      else if (store && msg === 'GlassDusk.pc?') pcParts(o).then(pc => answer('GlassDusk.pc', pc));
    };
    try { view.on('message', deskHear); } catch (e) { deskView = null; }
  };
  addEventListener('pagehide', () => {
    if (deskView) { try { deskView.off('message', deskHear); } catch (e) { /* already gone */ } }
    deskView = null;
  });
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

  // Two parts of the main window's frame that are asked for several times on every change of the
  // page. Each is looked for once and kept while it stands: the search goes through the page.
  const kept = look => { let e = null; return () => (e && e.isConnected ? e : (e = look())); };
  const libraryPart = kept(() => document.querySelector('.LocalContentContainer'));
  const webPart = kept(() => document.querySelector('.BrowserWrapper'));

  // The game page's hero, whichever file Steam settled on — custom art included.
  // While Steam is still trying candidates the element is not decoded yet; the
  // ground then stays put instead of flashing to the library's art.
  // By the address first: there are few pictures, while a search by those names tries every
  // element of the page, on every change of it.
  const heroElement = () => [...document.images]
    .find(i => /library_hero\.(jpg|png)|\/customimages\/\d+_hero\./.test(i.src) && i.matches('.Header img, .HeaderBackgroundImage img'));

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
    const lc = libraryPart(), web = webPart();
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

  /* ═════════════ the theme's sheets, with plain classes ═════════════ */

  // Since the client of 16 December 2026 Millennium writes every class of the theme as a list of
  // names: `.PlayBar` arrives as `:is(.PlayBar, .hash)`. The browser files a rule under the class it
  // ends in and tries it only on elements of that class; a rule that ends in such a list cannot be
  // filed, and is tried on every element there is. With several hundred of them the main window
  // needed 146 ms to work out its styles where 24 would do, and a long list (a game's
  // achievements) scrolled at 45 frames a second instead of 80; in Big Picture a step along the
  // carousel held a frame for up to 79 ms, now 49. So here, in those two windows, each sheet is
  // read as Millennium serves it, its lists are opened (`.PlayBar, .hash`), and it takes the place
  // of its <link>, which stays where it is, switched off. The weight of a rule does not change: a
  // list of classes weighs what one class does. A sheet that cannot be read stays as it is.
  const openLists = (() => {
    // the stretches of a selector between the characters `at` names, brackets and quotes stepped over
    const cut = (s, at) => {
      const o = [];
      let depth = 0, quote = '', from = 0;
      for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (c === '\\') i++;
        else if (quote) { if (c === quote) quote = ''; }
        else if (c === '"' || c === "'") quote = c;
        else if (c === '(' || c === '[') depth++;
        else if (c === ')' || c === ']') depth--;
        else if (!depth && at.test(c)) { o.push([from, i]); from = i + 1; }
      }
      o.push([from, s.length]);
      return o;
    };
    const COMMA = /,/, STEP = /[\s>+~]/, CLASS = /^\.[\w-]+$/, KEY = /[.#][\w-]/;
    const parts = s => cut(s, COMMA).map(([a, b]) => s.slice(a, b).trim());
    const shut = (s, i) => { for (let depth = 0; i < s.length; i++) { if (s[i] === '(') depth++; else if (s[i] === ')' && !--depth) return i; } return -1; };
    // the first list in one step of a selector, if it names classes alone: where it stands, the names
    const listIn = step => {
      const at = step.indexOf(':is('), end = at < 0 ? -1 : shut(step, at + 3);
      if (end < 0 || step.slice(0, at).includes('(')) return null;
      const names = [];
      const take = s => { for (const x of parts(s)) { if (x.startsWith(':is(') && shut(x, 3) === x.length - 1) take(x.slice(4, -1)); else names.push(x); } };
      take(step.slice(at + 4, end));
      return names.every(x => CLASS.test(x)) ? { at, end: end + 1, names: [...new Set(names)] } : null;
    };
    // a step without what stands in brackets: is there a class or an id to file it under?
    const filed = step => { let o = '', depth = 0; for (const c of step) { if (c === '(' || c === '[') depth++; if (!depth) o += c; if (c === ')' || c === ']') depth--; } return KEY.test(o); };
    const open = sel => {
      const steps = cut(sel, STEP).filter(([a, b]) => b > a), last = steps.pop();
      if (!last || filed(sel.slice(...last))) return [sel];
      let from = last[0], list = listIn(sel.slice(...last));
      // it ends in a tag: with one plain class above it the browser passes most elements by
      if (!list) {
        for (const [a, b] of steps) {
          if (filed(sel.slice(a, b))) return [sel];
          const l = listIn(sel.slice(a, b));
          if (l && (!list || l.names.length < list.names.length)) { list = l; from = a; }
        }
      }
      return list ? list.names.map(n => sel.slice(0, from + list.at) + n + sel.slice(from + list.end)) : [sel];
    };
    const selector = s => (s.includes(':is(') ? parts(s).flatMap(open).join(', ') : s);
    // the sheet's text: only what stands before a `{` changes, the declarations stay letter for letter
    return css => {
      let out = '', from = 0;
      for (let i = 0; i < css.length; i++) {
        const c = css[i];
        if (c === '\\') i++;
        else if (c === '/' && css[i + 1] === '*') { const end = css.indexOf('*/', i + 2); out += css.slice(from, i); i = end < 0 ? css.length : end + 1; from = i + 1; }
        else if (c === '"' || c === "'") { for (i++; i < css.length && css[i] !== c; i++) if (css[i] === '\\') i++; }
        else if (c === '(' && /url$/i.test(css.slice(i - 3, i)) && !/["']/.test(css[i + 1])) i = css.indexOf(')', i);
        else if (c === '{' || c === '}' || c === ';') {
          const before = css.slice(from, i);
          out += (c === '{' && !before.trim().startsWith('@') ? selector(before.trim()) : before) + c;
          from = i + 1;
        }
      }
      return out + css.slice(from);
    };
  })();
  const plainSheets = () => {
    const taken = new Map();   // the <link> → the <style> in its place
    const take = async link => {
      taken.set(link, null);
      try {
        const answer = await fetch(link.href);
        if (!answer.ok) return;
        const css = openLists(await answer.text())
          .replace(/url\(\s*(['"]?)(?!data:|[a-z]+:\/\/|#)([^'")]+)\1\s*\)/gi, (m, q, at) => `url("${new URL(at, link.href)}")`);
        if (!link.isConnected || !css.trim()) return;
        const style = document.createElement('style');
        style.dataset.gdSheet = link.href.replace(/^.*\/css\//, '');
        style.textContent = css;
        link.after(style);
        link.media = 'not all';
        taken.set(link, style);
      } catch (e) { /* the sheet as Millennium serves it */ }
    };
    const look = () => {
      // Millennium takes its links away when the theme or a setting changes, and brings new ones
      for (const [link, style] of taken) if (!link.isConnected) { if (style) style.remove(); taken.delete(link); }
      // the sheet that is this window's alone tells the theme's folder
      const own = document.querySelector(`link[rel=stylesheet][href*="/css/${isMain ? 'steam' : 'bigpicture'}.css"]`);
      if (!own) return;
      const base = own.href.replace(/css\/(steam|bigpicture)\.css.*$/, 'css/');
      for (const link of document.querySelectorAll('link[rel=stylesheet]')) if (link.href.startsWith(base) && !taken.has(link)) take(link);
    };
    new MutationObserver(look).observe(document.head, { childList: true });
    look();
  };
  // here and not further down: for Big Picture the script ends with the next block
  if ((isMain || isGamepad) && document.head) plainSheets();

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
    new MutationObserver(hideStrip).observe(root, { childList: true, subtree: true });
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
    const lc = libraryPart(), web = webPart();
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
      // tucked away beside the store (pinned), the list has no width: what is there is not Steam's setting
      if (w > 0 && !(mode === 'pinned' && root.classList.contains('gd-ll-tucked'))) root.style.setProperty('--gd-list-w', w + 'px');
    }
    const o = shared();
    if (mode === 'rail' && o) slRail(o);
  };

  /* ═════════════ the game list tucked away ═════════════ */

  // Switch «Game list: hide button» (css/options/list-tuck.css → --gd-list-tuck): a button on the game
  // list's inner edge tucks the list away, and brings it back (#37). Marks on
  // <html>: gd-ll-on while the switch is on, gd-ll-tucked while the list is away, kept between
  // sessions; gd-ll-hint for a moment after it goes; gd-near on the button while the pointer is
  // about it (#53). Steam may build the list anew; the button goes back on it.
  const llKept = () => { try { return localStorage.getItem('gd-ll-tucked') === '1'; } catch (e) { return false; } };
  let llOn = false, llHint = 0;
  const llNear = e => {
    const btn = document.getElementById('gd-ll-toggle');
    if (!btn) return;
    const b = btn.getBoundingClientRect();
    btn.classList.toggle('gd-near', e.type !== 'pointerleave' && Math.abs(e.clientX - b.x - b.width / 2) < 64 && Math.abs(e.clientY - b.y - b.height / 2) < 130);
  };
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
        const l = btn.parentElement;
        if (away && l) root.style.setProperty('--gd-ll-w', l.offsetWidth + 'px');
        root.classList.toggle('gd-ll-tucked', away);
        btn.classList.remove('gd-near');
        root.classList.toggle('gd-ll-hint', away);
        clearTimeout(llHint);
        if (away) llHint = setTimeout(() => root.classList.remove('gd-ll-hint'), 1800);
        try { localStorage.setItem('gd-ll-tucked', away ? '1' : '0'); } catch (err) { /* not kept */ }
      });
    }
    if (btn.parentElement !== list) {
      list.appendChild(btn);
      list.addEventListener('pointermove', llNear, { passive: true });
      list.addEventListener('pointerleave', llNear, { passive: true });
    }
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

  // ── «Game page: layout → Horizon» (css/options/page-horizon.css) ──
  // Two things there are beyond CSS. The mirror under the art: the picture and the logo are painted
  // upside down on a small canvas, once for each picture. Drawn out to the page's width it is soft
  // by itself, so there is no filter to be worked out anew as the page scrolls. And the line: how far
  // along it the achievements are, for a label cannot be placed by a neighbour's share in per cent.
  const MIRROR_W = 400;
  const rootSays = name => getComputedStyle(root).getPropertyValue(name).trim();
  // The art's hues for a finished line («Horizon: finished line → Art colours»): up to three beside
  // the accent, the strongest ones, 40° or more apart, in the order of the wheel.
  const huesOf = (hero, logo) => {
    const c = document.createElement('canvas');
    c.width = 160; c.height = 80;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    let data;
    try {
      ctx.drawImage(hero, 0, 0, 160, 52);
      if (logo) ctx.drawImage(logo, 0, 52, 50, 28);
      data = ctx.getImageData(0, 0, 160, 80).data;
    } catch (e) { return null; }
    const wheel = new Array(36).fill(0);
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const [h, s, v] = rgb2hsv(data[i], data[i + 1], data[i + 2]);
      if (s >= .45 && v >= .35) wheel[Math.floor(h * 36) % 36] += s * s * v * v;
    }
    const best = Math.max(...wheel);
    if (!best) return null;
    const apart = (a, z) => Math.abs(((a - z + 540) % 360) - 180);
    const ranked = wheel.map((w, i) => [w, i * 10 + 5]).sort((a, z) => z[0] - a[0]);
    const first = ranked[0][1], rest = [];
    for (const [w, h] of ranked) {
      if (w > best * .006 && rest.length < 3 && apart(h, first) >= 40 && rest.every(r => apart(h, r) >= 40)) rest.push(h);
    }
    if (!rest.length) return null;   // a picture of one colour: the accent's two do it better
    const one = ['var(--gd-accent, var(--gd-house))', ...rest.map(h => (h - first + 360) % 360).sort((a, z) => a - z).map(h => `hsl(${(h + first) % 360} 82% 62%)`)];
    return `linear-gradient(90deg, ${[...one, ...one, ...one, ...one, one[0]].join(', ')})`;
  };
  const paintMirror = (cap, hero, logo) => {
    const at = cap.getBoundingClientRect();
    if (!at.width || !at.height) return null;
    const k = MIRROR_W / at.width, c = document.createElement('canvas');
    c.width = MIRROR_W; c.height = Math.round(at.height * k);
    const ctx = c.getContext('2d');
    ctx.filter = 'blur(1.1px) brightness(.82) saturate(1.2)';
    ctx.translate(0, c.height);
    ctx.scale(1, -1);
    const h = hero.getBoundingClientRect();
    ctx.drawImage(hero, (h.left - at.left) * k, (h.top - at.top) * k, h.width * k, h.height * k);
    if (logo) {   // it stands at the foot of its box, in the middle, as large as it fits
      const l = logo.getBoundingClientRect(), f = Math.min(l.width / logo.naturalWidth, l.height / logo.naturalHeight);
      const w = logo.naturalWidth * f, t = logo.naturalHeight * f;
      ctx.globalAlpha = .75;
      ctx.drawImage(logo, (l.left - at.left + (l.width - w) / 2) * k, (l.bottom - at.top - t) * k, w * k, t * k);
    }
    return c;
  };
  const set = (el, name, value) => { if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value); };
  const mark = (el, cls, on) => { if (el.classList.contains(cls) !== on) el.classList.toggle(cls, on); };
  // «Game page: layout → Dock» (css/options/page-dock.css). Play stands in the middle of the bar, over
  // the row of numbers, so what there is no room for on its left and right is taken out here: on the
  // left Last Played goes first and Achievements last, on the right Space Required first, then the
  // tiles of plugins from the last one. Counted again only when the row's width or words change.
  const dockFit = () => {
    if (rootSays('--gd-page') !== 'dock') return;
    const bar = document.querySelector('.AppDetailsMain .AppDetailsOverviewPanel .Container.InPage');
    const row = bar && bar.querySelector('.GameStatsSection'), play = bar && bar.querySelector('.PlayButtonContainer');
    if (!row || !play) return;
    const key = [row.clientWidth, play.offsetWidth, row.textContent].join('|');
    if (row.gdFit === key) return;
    row.gdFit = key;
    const all = [...row.children];
    for (const e of all) mark(e, 'gd-out', false);
    const seen = all.filter(e => e.offsetWidth).map(e => ({ e, w: e.offsetWidth + 8, side: getComputedStyle(e).order }));
    const r = row.getBoundingClientRect(), p = play.getBoundingClientRect();
    const fit = (tiles, room) => {
      let wide = tiles.reduce((n, x) => n + x.w, 0);
      for (const x of tiles) { if (wide <= room) break; mark(x.e, 'gd-out', true); wide -= x.w; }
    };
    fit(seen.filter(x => x.side === '0'), p.left - r.left - 8);
    fit([...seen.filter(x => x.side === '7'), ...seen.filter(x => x.side === '6').reverse()], r.right - p.right - 8);
  };
  const horizon = () => {
    let glass = document.getElementById('gd-mirror');
    const cap = rootSays('--gd-page') === 'horizon' && document.querySelector('.AppDetailsMain .Header .TopCapsule');
    if (!cap) { if (glass) glass.remove(); return; }

    const tile = document.querySelector('.AppDetailsMain .AppDetailsOverviewPanel .Container.InPage .MiniAchievements');
    const bar = tile && tile.querySelector('[role=progressbar]');
    const far = bar ? Math.min(1, Math.max(0, Number(bar.getAttribute('aria-valuenow')) / 100 || 0)) : 0;
    const done = far === 1, past = far >= .5 && !done;
    if (tile) {
      set(tile, '--gd-far', String(done ? 0 : far));
      set(tile, '--gd-past', past ? '1' : '0');
      set(tile, '--gd-lean', String(done ? 0 : past ? (far - .5) * 2 : far * 2));   // the label stays on its own side of Play
      mark(tile, 'gd-done', done);
    }

    const hero = cap.querySelector('.HeaderBackgroundImage .ImgContainer .ImgSrc');
    const logo = [...cap.querySelectorAll('.TitleLogo')].find(i => i.naturalWidth && i.offsetWidth && i.offsetHeight) || null;
    if (!hero || !hero.naturalWidth) { if (glass) glass.remove(); return; }   // no art, or not here yet: the next tick looks again
    // the logo may have its picture before it has its size, so the size is in the key too
    const key = [hero.src, logo ? [logo.src, logo.offsetWidth, logo.offsetHeight] : '', Math.round(cap.clientWidth / 40)].join('|');
    if (!glass || glass.gdKey !== key || glass.parentElement !== cap.parentElement) {
      const c = paintMirror(cap, hero, logo);
      if (!c) return;
      if (glass) glass.remove();
      glass = document.createElement('div');
      glass.id = 'gd-mirror';
      glass.gdKey = key;
      const light = document.createElement('b');
      light.appendChild(document.createElement('i'));
      glass.append(c, light);
      cap.parentElement.appendChild(glass);
    }
    mark(glass, 'gd-done', done);
    const wantHues = done && rootSays('--gd-line') === 'art';
    if (wantHues && glass.gdHues === undefined) glass.gdHues = huesOf(hero, logo);
    for (const el of [tile, glass]) {
      if (!el) continue;
      const on = wantHues && !!glass.gdHues;
      if (on) set(el, '--gd-run-art', glass.gdHues);
      mark(el, 'gd-hues', on);
    }
  };

  const tick = () => {
    hideStrip();
    mountLayer();
    fixReclassAnimation();
    if (signIn()) return;
    try { storeList(); } catch (e) { /* the list beside the store is a bonus */ }
    try { friendsPanel(); } catch (e) { /* the plugin keeps its own place */ }
    try { listTuck(); } catch (e) { /* the list stays where it is */ }
    try { pinButton(); } catch (e) { /* the pin is a bonus */ }
    try { dockFit(); } catch (e) { /* the row as it came */ }
    try { horizon(); } catch (e) { /* the page keeps its line, without the mirror */ }
    try { desk(); } catch (e) { /* store pages keep the plain logo */ }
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
  const observer = new MutationObserver(() => { hideStrip(); soon(); });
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
