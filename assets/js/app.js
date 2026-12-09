/* PLMun Reservation & Borrowing - shared helpers (loaded on every page) */
const App = (() => {
  const ROOT = document.currentScript.src.replace(/assets\/js\/app\.js.*$/, '');

  // ---- loading screens ----
  //  * changing page (opening a page, clicking a link): the small "Please wait..." card with the green pulsar
  //  * logging in / logging out: the full screen with the logo, "PLMUN Reservation System", "Loading, please wait..." and a green loading bar
  const BRAND_FLAG = 'plm_brand_splash';
  const brandFlag = {   // lets the page that opens right after login / logout keep showing the logo screen
    set() { try { sessionStorage.setItem(BRAND_FLAG, '1'); } catch (e) {} },
    take() { try { const v = sessionStorage.getItem(BRAND_FLAG); sessionStorage.removeItem(BRAND_FLAG); return !!v; } catch (e) { return false; } },
  };
  (() => {
    const css = document.createElement('style');
    css.textContent = `
      .plm-cover{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#f8f4ea;transition:opacity .3s ease,visibility .3s}
      .plm-cover.off{opacity:0;visibility:hidden;pointer-events:none}
      .plm-cover.soft{background:rgba(248,244,234,.6);cursor:progress}
      .plm-cover .pw{display:flex;align-items:center;gap:14px;background:#fff;border-radius:14px;padding:14px 24px 14px 18px;box-shadow:0 8px 30px rgba(0,0,0,.18);font:600 14px/1.2 system-ui,sans-serif;color:#1a4d2e}
      .plm-cover img{width:96px;height:96px;object-fit:contain;margin-bottom:6px}
      .plm-cover h2{margin:0;font:800 22px/1.2 "Bricolage Grotesque",system-ui,sans-serif;color:#1a4d2e;letter-spacing:.01em;text-align:center}
      .plm-cover p{margin:0 0 14px;font:500 14px/1.2 system-ui,sans-serif;color:#5b6b5f;letter-spacing:.03em;text-align:center}
      .plm-cover l-zoomies{display:block}
      l-zoomies:not(:defined){display:block;width:120px;height:5px;border-radius:5px;background:linear-gradient(#1a4d2e,#1a4d2e) no-repeat -60% 0/35% 100%,rgba(26,77,46,.15);animation:plmBar 1.4s linear infinite}
      @keyframes plmBar{to{background-position:160% 0,0 0}}`;
    document.head.append(css);
    // the ldrs "zoomies" bar (auto-registers itself once loaded; a plain CSS bar shows until then)
    const lib = document.createElement('script');
    lib.type = 'module'; lib.src = 'https://cdn.jsdelivr.net/npm/ldrs@1.0.2/dist/auto/zoomies.js';
    document.head.append(lib);
  })();
  /** kind 'page' = small "Please wait..." card, 'brand' = logo + title + loading text + loading bar */
  const makeCover = (kind, extra = '') => {
    const el = document.createElement('div');
    el.className = 'plm-cover ' + extra; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = kind === 'brand'
      ? '<img src="' + ROOT + 'assets/img/logo.png" alt=""><h2>PLMun Equipment Reservation &amp; Borrowing (SEERBMS)</h2><p>Loading, please wait…</p>'
        + '<l-zoomies size="120" stroke="5" bg-opacity="0.15" speed="1.4" color="#1a4d2e"></l-zoomies>'
      : '<div class="pw"><span class="plm-pulsar" style="--uib-size:36px"></span><span>Please wait…</span></div>';
    return el;
  };
  // Full-screen logo loader (logo + site name, then the loading bar). It shows:
  //  * whenever the site is opened (the first page of a visit),
  //  * on index.html (the start / login page), Create account and Forgot password every time they load,
  //  * right after logging in / out.
  // Plain page-to-page navigation shows no loading screen.
  const loader = (() => {
    const afterAuth = brandFlag.take();
    let opened = false;
    try { opened = !!sessionStorage.getItem('plm_opened'); sessionStorage.setItem('plm_opened', '1'); } catch (e) {}
    const path = location.pathname;
    const atStart = (!/\/pages\//.test(path) && /(^|\/)(index\.html?)?$/.test(path))   // index.html / site root
      || /\/pages\/auth\/(signup|forgot-password)\//.test(path);                        // create account + forgot password
    if (!(afterAuth || atStart || !opened)) return { hide() {} };
    const el = makeCover('brand');
    document.body.prepend(el);
    const t0 = Date.now(), MIN = 1600;   // stay long enough for the logo and the loading bar to be seen
    let gone = false;
    const hide = () => {
      if (gone) return; gone = true;
      setTimeout(() => { el.classList.add('off'); setTimeout(() => el.remove(), 500); }, Math.max(0, MIN - (Date.now() - t0)));
    };
    setTimeout(hide, 8000);   // safety net: never trap the visitor behind the loader
    return { hide };
  })();
  // shown the moment a link to another page is clicked, until the new page takes over
  const pageWait = (() => {
    let el;
    return {
      show() { if (!el) { el = makeCover('page', 'soft off'); document.body.append(el); } void el.offsetWidth; el.classList.remove('off'); setTimeout(() => el && el.classList.add('off'), 8000); },
      hide() { if (el) el.classList.add('off'); },
    };
  })();
  // Clicking "Forgot password?" or "Create one" (and the like) shows the logo + "Loading, please wait..." screen while the next page opens.
  // It hides itself when the browser comes back to this page, and after 8 s at most, so it can never get stuck.
  // Dashboard / sidebar navigation is not affected (those links do not match).
  (() => {
    let el, t;
    const show = () => {
      if (!el) { el = makeCover('brand', 'off'); el.style.zIndex = 9600; document.body.append(el); }
      void el.offsetWidth; el.classList.remove('off');
      clearTimeout(t); t = setTimeout(hide, 8000);
    };
    const hide = () => { clearTimeout(t); if (el) el.classList.add('off'); };
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target || a.hasAttribute('download')) return;
      let u; try { u = new URL(a.href, location.href); } catch (er) { return; }
      if (u.origin !== location.origin && u.protocol !== 'file:') return;
      const toAuth = /\/pages\/auth\/(forgot-password|signup)\/[^/]*$/.test(u.pathname);
      const toLogin = /\/pages\/auth\//.test(location.pathname) && !/\/pages\//.test(u.pathname) && /(^|\/)(index\.html?)?$/.test(u.pathname);   // "Log in" link on the sign-up / forgot-password pages
      if (!(toAuth || toLogin) || (u.pathname === location.pathname && u.search === location.search)) return;
      show();
      // navigate explicitly too, so the tap always works on phones (some mobile browsers drop the default action of small links)
      e.preventDefault();
      setTimeout(() => { location.href = a.href; }, 30);
    });
    addEventListener('pageshow', hide);
  })();
  // page key -> folder under pages/ (the file is <folder-name>/<folder-name>.html)
  const ROUTES = {
    login: 'auth/login', signup: 'auth/signup', 'forgot-password': 'auth/forgot-password',
    home: 'client/dashboard', catalog: 'client/catalog', 'equipment-details': 'client/equipment-details', reserve: 'client/reserve',
    'my-reservations': 'client/my-reservations', 'my-penalties': 'client/my-penalties', reviews: 'client/reviews',
    'admin-dashboard': 'admin/dashboard', 'admin-reservations': 'admin/reservations', 'admin-borrowing': 'admin/borrowing',
    'admin-returns': 'admin/returns', 'admin-penalties': 'admin/penalties', 'admin-inventory': 'admin/inventory', 'admin-users': 'admin/users',
  };
  // api file -> module folder under api/
  const API = {
    'auth.php': 'auth', 'users.php': 'auth',
    'reservations.php': 'booking', 'reviews.php': 'booking',
    'equipment.php': 'inventory', 'categories.php': 'inventory',
    'borrowings.php': 'borrowing',
    'returns.php': 'returns', 'penalties.php': 'returns',
    'analytics.php': 'analytics', 'overview.php': 'analytics',
    'chat.php': 'chat',
  };
  const url = (page, qs = '') => { if (page === 'login') return `${ROOT}index.html${qs}`; const r = ROUTES[page] || page; return `${ROOT}pages/${r}/${r.split('/').pop()}.html${qs}`; };
  const asset = p => ROOT + p;

  // ---- which backend? real PHP + MySQL when available, otherwise the in-browser one (assets/js/localapi.js) ----
  const loadScript = src => new Promise(ok => { const el = document.createElement('script'); el.src = src; el.onload = () => ok(true); el.onerror = () => ok(false); document.head.append(el); });
  let backendP;
  const backend = () => backendP || (backendP = (async () => {
    await loadScript(ROOT + 'assets/js/site-config.js');
    const mode = (window.PLMUN_CONFIG || {}).backend || 'auto';
    let local = mode === 'local';
    if (mode === 'auto') {
      local = /\.github\.io$/.test(location.hostname) || location.protocol === 'file:';
      if (!local) {
        try { const r = await fetch(ROOT + 'api/auth/auth.php?action=me', { credentials: 'same-origin' }); JSON.parse(await r.text()); }
        catch (e) { local = true; }   // the server did not answer with JSON, so it cannot run PHP
      }
    }
    if (!local) return null;
    await loadScript(ROOT + 'assets/js/localapi.js');
    return window.LocalAPI || null;
  })());
  const isLocal = () => backend().then(b => !!b);

  // ---- busy indicator: pressing a button that talks to the server shows a "Please wait..." card so the app never looks frozen.
  //      Logging in / out shows the logo screen instead. ----
  const wait = (() => {
    const css = document.createElement('style');
    css.textContent = '#plmunWait{position:fixed;inset:0;z-index:9000;display:none;align-items:center;justify-content:center;background:rgba(248,244,234,.55);cursor:progress}'
      + '#plmunWait.on{display:flex}'
      + '#plmunWait .pw{display:flex;align-items:center;gap:14px;background:#fff;border-radius:14px;padding:14px 24px 14px 18px;box-shadow:0 8px 30px rgba(0,0,0,.18);font:600 14px/1.2 system-ui,sans-serif;color:#1a4d2e}'
      + '#plmunBar{position:fixed;top:0;left:0;height:3px;width:0;z-index:9001;background:#f4c95d;opacity:0;transition:width .6s ease,opacity .3s}'
      + '#plmunBar.on{opacity:1;width:80%}';
    document.head.append(css);
    let box, bar, brandBox, wShown = 0, rShown = 0, bShown = 0;
    const make = () => {
      if (box) return;
      box = document.createElement('div'); box.id = 'plmunWait'; box.setAttribute('role', 'status');
      box.innerHTML = '<div class="pw"><span class="plm-pulsar" style="--uib-size:36px"></span><span>Please wait…</span></div>';
      bar = document.createElement('div'); bar.id = 'plmunBar';
      brandBox = makeCover('brand', 'off'); brandBox.style.zIndex = 9500;
      document.body.append(box, bar, brandBox);
    };
    const paint = () => { box.classList.toggle('on', wShown > 0 && !bShown); bar.classList.toggle('on', rShown > 0); brandBox.classList.toggle('off', !(bShown > 0)); };
    // a request only counts as "slow" after a short delay, so quick actions never flash the spinner
    return (write, brand) => {
      make();
      let shown = false, over = false;
      const bump = d => { if (brand) bShown += d; else if (write) wShown += d; else rShown += d; paint(); };
      const t = setTimeout(() => { if (over) return; shown = true; bump(1); }, write ? 150 : 500);
      return keep => {
        over = true; clearTimeout(t);
        if (keep && brand) { if (!shown) bump(1); setTimeout(() => bump(-1), 10000); return; }   // stay up until the next page opens
        if (shown) bump(-1);
      };
    };
  })();

  async function apiCall(path, { method = 'GET', body, form } = {}) {
    const opt = { method, credentials: 'same-origin', headers: {} };
    if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); opt.method = method === 'GET' ? 'POST' : method; }
    if (form) { opt.body = form; opt.method = 'POST'; }
    const local = await backend();
    if (local) {   // no PHP server (e.g. GitHub Pages): use the in-browser backend
      const [file, query = ''] = path.split('?');
      try { return await local.call(file, query, { method: opt.method, body, form }); }
      catch (e) { if (!e.status) { console.error(e); e.message = e.message || 'Something went wrong.'; } throw e; }
    }
    let res, j;
    try { const file = path.split('?')[0]; res = await fetch(`${ROOT}api/${API[file] ? API[file] + '/' : ''}${path}`, opt); j = await res.json(); }
    catch (e) { throw new Error('Cannot reach the server. If you use XAMPP, make sure Apache and MySQL are running and open the site through http://localhost/.'); }
    if (!res.ok || j.ok === false) { const err = new Error(j.error || 'Something went wrong.'); err.status = res.status; throw err; }
    return j;
  }
  const api = async (path, o = {}) => {
    const brand = /auth\.php\?action=(login|logout)(&|$)/.test(path);   // these two show the logo screen
    const done = wait(!!(o.body || o.form) || (o.method && o.method !== 'GET'), brand);
    let ok = false;
    try { const r = await apiCall(path, o); ok = true; return r; }
    finally { done(ok && brand); if (ok && brand) brandFlag.set(); }
  };
  const post = (path, body) => api(path, { method: 'POST', body });

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dt = s => s ? new Date(String(s).replace(' ', 'T')) : null;
  const date = s => s ? dt(s + (String(s).length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
  const time = t => { if (!t) return ''; const [h, m] = t.split(':'); const H = +h; return `${H % 12 || 12}:${m} ${H < 12 ? 'AM' : 'PM'}`; };
  const datetime = s => s ? `${date(s.slice(0, 10))}, ${time(s.slice(11, 16))}` : '—';
  const badge = v => `<span class="badge b-${esc(String(v).split(' ')[0])}">${esc(v)}</span>`;
  const stars = n => { n = Math.round(n); return `<span class="stars" aria-label="${n} out of 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`; };
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

  // Product photos live in assets/img/ (an uploaded photo from the Inventory page always wins over these).
  const PHOTOS = [[/chair/i, 'icon_chairs.png'], [/table/i, 'icon_table.png'], [/loud|speaker|pa /i, 'icon_speaker.png'], [/mic/i, 'icon_microphone.png'],
    [/project/i, 'icon_projector.png'], [/cord|extension|power/i, 'icon_extension.png']];
  const CAT = { Audio: 'icon_speaker.png', Visual: 'icon_projector.png', Furniture: 'icon_chairs.png', Electrical: 'icon_extension.png' };
  const iconSrc = e => asset('assets/img/' + ((PHOTOS.find(([r]) => r.test(e.equipment_name)) || [0, CAT[e.category_name] || 'logo.png'])[1]));
  const icon = e => `<img class="stock" src="${iconSrc(e)}" alt="${esc(e.equipment_name)}">`;
  const picture = e => e.image ? `<img src="${/^data:/.test(e.image) ? e.image : asset(esc(e.image))}" alt="${esc(e.equipment_name)}">` : icon(e);
  const thumb = (e, h = 150) => `<div class="thumb" style="height:${h}px">${picture(e)}</div>`;

  // ---- cart: saved per account. It stays in this browser after logging out and, when the site is online, is also saved
  //      in the database so the same items are waiting after signing in again (even on another phone or computer). ----
  const cart = (() => {
    let owner = null, pushing = null, again = false;
    const K = o => 'plm_cart_' + o, KAT = o => 'plm_cart_at_' + o, KDIRTY = o => 'plm_cart_dirty_' + o;
    const SYNCED = o => 'plm_cart_synced_' + o, NOCLOUD = 'plm_cart_nocloud';
    const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
    const ss = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} }, del: k => { try { sessionStorage.removeItem(k); } catch (e) {} } };
    const read = (o = owner) => { if (!o) return []; try { const v = JSON.parse(ls.get(K(o)) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
    const write = (items, at = Date.now(), o = owner) => { ls.set(K(o), JSON.stringify(items)); ls.set(KAT(o), String(at)); };
    // photos uploaded from the Inventory page are big data: links; the online copy keeps only the small fields
    const slim = c => c.map(i => ({ id: i.id, name: i.name, cat: i.cat, qty: i.qty, ...(i.image && !/^data:/.test(i.image) ? { image: i.image } : {}) }));

    async function push() {   // upload this account's cart; remembers "not uploaded yet" until it succeeds
      if (!owner || ss.get(NOCLOUD) || !(await isLocal())) return;
      if (pushing) { again = true; return pushing; }
      const o = owner;
      pushing = (async () => {
        try {
          do {
            again = false;
            try { await apiCall('cart.php', { method: 'POST', body: { items: slim(read(o)), at: +ls.get(KAT(o)) || Date.now() } }); if (!again) ls.del(KDIRTY(o)); }
            catch (e) { if (e && e.status === 404) ss.set(NOCLOUD, '1'); break; }   // 404 = the online cart is not set up in the database yet
          } while (again);
        } finally { pushing = null; }
      })();
      return pushing;
    }
    return {
      get() { return read(); },
      set(c) { if (!owner) return; write(c); ls.set(KDIRTY(owner), '1'); paintCart(); push(); },
      add(e, qty = 1) { const c = this.get(), f = c.find(x => x.id === e.equipment_id);
        if (f) f.qty += qty; else c.push({ id: e.equipment_id, name: e.equipment_name, cat: e.category_name, image: e.image || null, qty }); this.set(c); },
      remove(id) { this.set(this.get().filter(x => x.id !== id)); },
      clear() { this.set([]); },
      count() { return this.get().reduce((a, x) => a + x.qty, 0); },
      // called once the signed-in person is known: picks this person's cart and brings it up to date with the database
      async attach(uid) {
        owner = uid; if (!owner) return;
        const old = ls.get('plm_cart');   // cart saved by an earlier version of the site (one cart for the whole browser)
        if (old != null) { ls.del('plm_cart'); try { const v = JSON.parse(old); if (Array.isArray(v) && v.length && !read().length) { write(v); ls.set(KDIRTY(owner), '1'); } } catch (e) {} }
        try {
          if (!(await isLocal()) || ss.get(NOCLOUD)) return;
          if (ls.get(KDIRTY(owner))) { await push(); return; }   // changes made here that the database has not received yet
          if (ss.get(SYNCED(owner))) return;                       // already refreshed in this browser tab
          const r = await apiCall('cart.php'), remote = r && r.cart;
          ss.set(SYNCED(owner), '1');
          const mine = read();
          if (remote && Array.isArray(remote.items)) {
            if (!mine.length || +remote.at > (+ls.get(KAT(owner)) || 0)) {
              const keep = new Map(mine.map(i => [i.id, i]));   // keep the photos this browser already knows about
              write(remote.items.map(i => ({ ...i, image: i.image || (keep.get(i.id) || {}).image || null })), +remote.at || Date.now());
            } else if (mine.length) { ls.set(KDIRTY(owner), '1'); await push(); }
          } else if (mine.length) { ls.set(KDIRTY(owner), '1'); await push(); }   // nothing online yet: upload what is here
        } catch (e) { if (e && e.status === 404) ss.set(NOCLOUD, '1'); }
      },
      // before logging out: make sure the database has the latest cart (the login token stops working right after)
      async flush() { if (owner && ls.get(KDIRTY(owner))) await Promise.race([push(), new Promise(ok => setTimeout(ok, 4000))]); },
      signOut() { if (owner) ss.del(SYNCED(owner)); owner = null; },   // the items stay saved for the next login
    };
  })();
  const paintCart = () => { const el = document.getElementById('cartPip'); if (el) { const n = cart.count(); el.textContent = n; el.hidden = !n; } };

  // ---- ui bits ----
  let tt;
  function toast(msg, bad) {
    document.querySelector('.toast')?.remove();
    const t = Object.assign(document.createElement('div'), { className: 'toast' + (bad ? ' bad' : ''), textContent: msg });
    t.setAttribute('role', 'status'); document.body.append(t); clearTimeout(tt); tt = setTimeout(() => t.remove(), 3200);
  }
  function modal(title, html, { wide = false } = {}) {
    const v = document.createElement('div'); v.className = 'veil';
    v.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><div class="modal-head"><h3>${esc(title)}</h3><button class="x" aria-label="Close">×</button></div><div class="mb">${html}</div></div>`;
    const close = () => v.remove();
    v.querySelector('.x').onclick = close; v.onmousedown = e => { if (e.target === v) close(); };
    document.body.append(v); return { el: v.querySelector('.mb'), close };
  }
  /** Equipment popup: photo, specs and every review. Used by the client catalog and the admin inventory.
   *  opts: { admin, win: {date,start,end}, onAdd(equipment, qty), onEdit(equipment) } */
  async function equipmentModal(id, { admin = false, win = null, onAdd, onEdit } = {}) {
    const m = modal('Equipment details', '<div class="loading" role="status"><span class="plm-pulsar"></span>Loading…</div>', { wide: true });
    const title = m.el.closest('.modal').querySelector('h3');
    try {
      const qs = new URLSearchParams({ id });
      if (win && win.date && win.start && win.end) { qs.set('date', win.date); qs.set('start', win.start); qs.set('end', win.end); }
      const { equipment: e, reviews, summary: sm } = await api('equipment.php?' + qs);
      title.textContent = e.equipment_name;
      const total = +sm.total, free = e.window_checked ? e.available : (e.reservable ? +e.in_stock : 0);
      const bars = [5, 4, 3, 2, 1].map(n => `<div class="bar"><span>${n}★</span><i><b style="width:${total ? sm['s' + n] / total * 100 : 0}%"></b></i><span>${sm['s' + n] || 0}</span></div>`).join('');
      const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
      const specs = admin
        ? `<div class="spec"><small>In stock</small><b>${e.quantity_available} units</b></div><div class="spec"><small>Condition</small><b>${badge(e.condition_status)}</b></div>
           <div class="spec"><small>Status</small><b>${badge(e.availability_status)}</b></div><div class="spec"><small>Units loaned</small><b>${e.total_released}</b></div>
           <div class="spec"><small>Incidents</small><b>${e.incidents}</b></div><div class="spec"><small>Category</small><b>${esc(e.category_name)}</b></div>`
        : `<div class="spec"><small>${e.window_checked ? 'Free for your time' : 'In stock'}</small><b>${free} unit${free === 1 ? '' : 's'}</b></div><div class="spec"><small>Condition</small><b>${badge(e.condition_status)}</b></div>
           <div class="spec"><small>Status</small><b>${badge(e.reservable ? 'Available' : e.availability_status)}</b></div><div class="spec"><small>Times borrowed</small><b>${e.total_released}</b></div>`;
      const buy = admin ? `<div class="buyrow"><button class="btn" id="eqEdit">Edit equipment</button></div>`
        : free > 0 && onAdd ? `<div class="buyrow"><div class="qty"><button type="button" id="eqM" aria-label="Less">−</button><input type="number" id="eqN" min="1" max="${free}" value="1" aria-label="Quantity"><button type="button" id="eqP" aria-label="More">+</button></div>
            <button class="btn gold" id="eqAdd">Add to request</button></div>`
        : `<div class="warn">${e.reservable ? 'None free for the time you picked.' : 'This item can’t be reserved right now.'}</div>`;
      m.el.innerHTML = `<div class="eqv"><div class="eqv-pic">${thumb(e, 250)}</div>
        <div class="eqv-info"><p class="muted small" style="margin:0">${esc(e.category_name)}</p><h2 style="margin:2px 0 6px">${esc(e.equipment_name)}</h2>
          <p class="eqv-rate">${total ? `${stars(sm.avg)} <b>${Number(sm.avg).toFixed(1)}</b> <span class="muted small">· ${total} review${total === 1 ? '' : 's'}</span>` : '<span class="muted small">No reviews yet</span>'}</p>
          <p>${esc(e.description || 'No description yet.')}</p><div class="specs">${specs}</div>${buy}</div></div>
        <h3 class="eqv-h">Reviews from borrowers</h3>
        ${total ? `<div class="eqv-sum"><div class="eqv-big"><b>${Number(sm.avg).toFixed(1)}</b>${stars(sm.avg)}<small class="muted">${total} review${total === 1 ? '' : 's'}</small></div><div class="eqv-bars">${bars}</div></div>` : ''}
        <div class="eqv-revs">${reviews.map(r => `<article class="rv"><span class="av">${esc(initials(r.full_name))}</span><div><div class="rv-top"><b>${esc(r.full_name)}</b><span class="muted small">${esc(r.user_type)} · ${date(r.review_date.slice(0, 10))}</span></div>
            ${stars(r.rating)}<p>${esc(r.comment || 'No comment left.')}</p><small class="muted">For event: ${esc(r.event_name)}</small></div></article>`).join('')
          || '<div class="empty"><b>No reviews for this item yet</b>Borrowers can review it after they borrow it.</div>'}</div>
        ${admin ? '' : `<p class="small" style="margin:14px 0 0"><a href="${url('equipment-details', '?id=' + e.equipment_id)}">Open full page →</a></p>`}`;
      if (admin) m.el.querySelector('#eqEdit').onclick = () => { m.close(); onEdit && onEdit(e); };
      else if (free > 0 && onAdd) {
        const n = m.el.querySelector('#eqN');
        m.el.querySelector('#eqM').onclick = () => n.value = Math.max(1, +n.value - 1);
        m.el.querySelector('#eqP').onclick = () => n.value = Math.min(free, +n.value + 1);
        m.el.querySelector('#eqAdd').onclick = () => { const q = Math.min(Math.max(1, +n.value || 1), free); onAdd(e, q); m.close(); };
      }
    } catch (err) { m.el.innerHTML = `<div class="empty"><b>${esc(err.message)}</b></div>`; }
    return m;
  }
  const busy = async (btn, fn) => { btn.disabled = true; try { return await fn(); } finally { btn.disabled = false; } };

  const I = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
  const IC = {
    dash: I('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
    cat: I('<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>'),
    res: I('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M9 15l2 2 4-4"/>'),
    mine: I('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3h6v3H9zM9 13l2 2 4-4"/>'),
    pen: I('<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17v.5"/>'),
    star: I('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
    send: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    back: I('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    users: I('<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 8M22 21c0-3-2-5-4-5.5"/>'),
    out: I('<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>'),
    bell: I('<path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 21a2 2 0 01-3.4 0"/>'),
    cal: I('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>'),
    check: I('<path d="M20 6L9 17l-5-5"/>'),
    people: I('<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.5a3.5 3.5 0 010 7M22 20c0-3-2-4.8-4-5.3"/>'),
    clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    chart: I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    pie: I('<path d="M12 3v9h9"/><path d="M20.5 15A9 9 0 1112 3"/>'),
    ret: I('<path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5"/>'),
    bars: I('<path d="M3 20h18M7 20V9M12 20V4M17 20v-8"/>'),
    truck: I('<path d="M2 6h12v10H2zM14 9h4l4 3.5V16h-8"/><circle cx="6.5" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/>'),
    clip: I('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 14l2 2 4-4"/>'),
  };
  // client pages: links in the top bar
  const USER_NAV = [['home', 'Home', IC.dash], ['catalog', 'Catalog', IC.cat], ['reserve', 'Reserve', IC.res], ['my-reservations', 'My Reservations', IC.mine], ['my-penalties', 'Penalties', IC.pen], ['reviews', 'Reviews', IC.star]];
  // admin pages: flat sidebar
  const ADMIN_NAV = [
    ['admin-dashboard', 'Dashboard', IC.bars], ['admin-reservations', 'Reservations', IC.cal], ['admin-borrowing', 'Borrowing & Dispatch', IC.truck],
    ['admin-returns', 'Returns & Inspections', IC.clip], ['admin-penalties', 'Penalties', IC.pen], ['admin-inventory', 'Inventory', IC.cat], ['admin-users', 'Users', IC.users],
  ];
  const MODULES = [
    { n: 1, title: 'Client Booking & Interactive Catalog', desc: 'Browse the catalog, check live availability and submit a request.' },
    { n: 2, title: 'Digital Borrowing & Dispatching', desc: 'Approved requests are released with a digital dispatch record.' },
    { n: 3, title: 'Smart Returning, Inspection & Penalty', desc: 'Item-by-item inspection with automatic late, damage and loss fees.' },
    { n: 4, title: 'Advanced Inventory & Asset Life-Cycle', desc: 'Stock, condition, maintenance and retirement of every asset.' },
    { n: 5, title: 'Operational Analytics & Revenue Intelligence', desc: 'Trends, top equipment and penalty revenue at a glance.' },
  ];

  async function initPage({ need = 'user', active = '' } = {}) {
    let user = null;
    try { user = (await api('auth.php?action=me')).user; } catch (e) { toast(e.message, true); }
    const go = p => location.replace(url(p));
    const note = ((window.PLMUN_CONFIG || {}).demoNotice || '').trim();   // optional "demo" label, set in site-config.js
    if (note && !document.getElementById('demoNote')) {
      const n = Object.assign(document.createElement('div'), { id: 'demoNote', textContent: note });
      n.style.cssText = 'position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:50;font:600 12px/1 system-ui,sans-serif;background:#0e3a23;color:#f4c95d;padding:6px 12px;border-radius:99px;opacity:.9;pointer-events:none;max-width:90vw;text-align:center';
      document.body.append(n);
    }
    if (need === 'guest') { if (user) go(user.role === 'admin' ? 'admin-dashboard' : 'home'); return user; }
    if (!user) { go('login'); return new Promise(() => {}); }
    if (need === 'admin' && user.role !== 'admin') { go('home'); return new Promise(() => {}); }
    if (need === 'user' && user.role === 'admin') { go('admin-dashboard'); return new Promise(() => {}); }

    if (user.role === 'user') await cart.attach(user.id);   // load this person's saved request items
    const logout = async () => { try { await cart.flush(); } catch (e) {} await post('auth.php?action=logout', {}); cart.signOut(); go('login'); };
    const isAdmin = user.role === 'admin';
    const link = ([p, l, ic]) => `<a class="nl ${p === active ? 'on' : ''}" href="${url(p)}">${ic}<span>${l}</span>${p === 'reserve' ? '<span class="pip" id="cartPip" hidden>0</span>' : ''}${p === 'my-penalties' && user.unpaid > 0 ? '<span class="pip red">!</span>' : ''}</a>`;
    const nav = document.getElementById('nav');
    let menu; // the element that opens/closes on small screens

    if (isAdmin) {
      // ----- admin: left sidebar -----
      document.body.classList.add('app', 'app-admin');
      const side = menu = document.createElement('aside');
      side.className = 'side';
      side.setAttribute('aria-label', 'Main navigation');
      side.innerHTML = `<a class="brand" href="${url('admin-dashboard')}"><img src="${asset('assets/img/logo.png')}" alt="PLMun logo"><div><b>PLMun Equipment Reservation &amp; Borrowing<span class="tag">ADMIN</span></b><span>Property Office</span></div></a>
        ${ADMIN_NAV.map(link).join('')}<div class="sp"></div>
        <div class="me"><b>${esc(user.name)}</b>${esc(user.email)}</div><button class="out" id="outBtn">Log out</button>`;
      const mbar = document.createElement('header');
      mbar.className = 'mbar';
      mbar.innerHTML = `<button class="burger" id="burger" aria-label="Open menu">☰</button><a class="brand" href="${url('admin-dashboard')}"><img src="${asset('assets/img/logo.png')}" alt=""><div><b>PLMun Equipment Reservation &amp; Borrowing<span class="tag">ADMIN</span></b></div></a>
        <div class="macct"><button class="out" id="outBtn2">Log out</button></div>
        <nav class="mnav" aria-label="Pages">${ADMIN_NAV.map(link).join('')}</nav>`;
      const main = document.createElement('div');
      main.className = 'main';
      main.append(mbar);
      [...document.body.children].forEach(el => { if (el !== nav && el.tagName !== 'SCRIPT') main.append(el); });
      nav.replaceWith(side);
      side.after(main);
      mbar.querySelector('.mnav .nl.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });   // phones: bring the current tab into view
    } else {
      // ----- client: top navigation bar -----
      document.body.classList.add('app', 'app-user');
      const top = menu = document.createElement('header');
      top.className = 'topnav';
      top.innerHTML = `<div class="topnav-in">
        <a class="brand" href="${url('home')}"><img src="${asset('assets/img/logo.png')}" alt="PLMun logo"><div><b>Pamantasan ng Lungsod ng Muntinlupa</b><span>Reservation &amp; Borrowing</span></div></a>
        <nav class="links" aria-label="Main navigation">${USER_NAV.map(link).join('')}</nav>
        <div class="acct"><div class="who">${esc(user.first_name || user.name)}<small>${esc(user.type)}</small></div><button class="out" id="outBtn">Log out</button></div></div>`;
      nav.replaceWith(top);
    }
    if (isAdmin) {
      const desk = matchMedia('(min-width:981px)');
      document.body.classList.toggle('nav-open', desk.matches);   // sidebar open on desktop at load; phones use the scrolling row instead
      desk.addEventListener?.('change', e => document.body.classList.toggle('nav-open', e.matches));
    }
    document.getElementById('burger')?.addEventListener('click', () => document.body.classList.toggle('nav-open'));
    document.body.addEventListener('click', e => {   // click outside closes the drawer (on desktop admin the panel pushes the page, so it stays)
      const pushMode = isAdmin && !matchMedia('(max-width:980px)').matches;
      if (!pushMode && document.body.classList.contains('nav-open') && !menu.contains(e.target) && e.target.id !== 'burger') document.body.classList.remove('nav-open');
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('nav-open'); });
    document.querySelectorAll('#outBtn,#outBtn2').forEach(b => { b.onclick = logout; });

    // ----- idle timeout: 15 minutes without activity -> log out and go to the login page -----
    const IDLE_MS = 15 * 60 * 1000, IDLE_KEY = 'plm_last_active';
    let idleT, idleDone = false;
    const stamp = () => { try { localStorage.setItem(IDLE_KEY, String(Date.now())); } catch (e) {} };
    const lastActive = () => { try { return +localStorage.getItem(IDLE_KEY) || 0; } catch (e) { return 0; } };
    const idleOut = async () => {
      if (idleDone) return; idleDone = true;
      try { await cart.flush(); } catch (e) {}
      try { await post('auth.php?action=logout', {}); } catch (e) {}
      try { cart.signOut(); } catch (e) {}
      location.replace(url('login', '?timeout=1'));
    };
    const idleCheck = () => {   // also counts activity in other open tabs (shared localStorage stamp)
      const left = IDLE_MS - (Date.now() - Math.max(lastActive(), lastSeen));
      if (left <= 0) idleOut(); else idleT = setTimeout(idleCheck, left + 50);
    };
    let lastSeen = Date.now(), lastWrite = 0;
    const activity = () => { lastSeen = Date.now(); if (lastSeen - lastWrite > 5000) { lastWrite = lastSeen; stamp(); } };
    stamp();
    ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click', 'wheel'].forEach(ev => addEventListener(ev, activity, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { clearTimeout(idleT); idleCheck(); } });   // timers freeze in sleeping tabs: re-check on return
    idleCheck();
    paintCart();

    const foot = document.getElementById('foot');
    if (foot) foot.innerHTML = `<b>Pamantasan ng Lungsod ng Muntinlupa</b> · Smart Event Equipment Reservation and Borrowing Management System with Operational Analytics`;
    // chat assistant (logged-in pages only)
    document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: asset('assets/css/chatbot.css') }));
    document.head.append(Object.assign(document.createElement('script'), { src: asset('assets/js/chatbot.js'), defer: true }));
    return user;
  }
  // ---- penalty receipt: preview, print / save as PDF, download. Works for Unpaid, Paid and Waived penalties. ----
  const RC = {
    Unpaid: { title: 'Penalty Statement', tone: '#b3261e', tint: '#fdeceb', stamp: 'UNPAID' },
    Paid:   { title: 'Payment Receipt',   tone: '#1a7a43', tint: '#e8f5ec', stamp: 'PAID' },
    Waived: { title: 'Waiver Receipt',    tone: '#8a5d00', tint: '#fff4d6', stamp: 'WAIVED' },
  };
  let logoP;
  const logoData = () => logoP || (logoP = fetch(asset('assets/img/logo.png')).then(r => r.blob())
    .then(b => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(''); f.readAsDataURL(b); })).catch(() => ''));
  const refNo = p => 'PLM-PEN-' + String(p.penalty_id).padStart(6, '0');
  function receiptHTML(p, logo) {
    const st = RC[p.penalty_status] || RC.Unpaid, status = RC[p.penalty_status] ? p.penalty_status : 'Unpaid';
    const amt = Number(p.amount) || 0, paid = status === 'Paid' ? amt : 0, waived = status === 'Waived' ? amt : 0, due = status === 'Unpaid' ? amt : 0;
    const when = p.settled_at ? datetime(p.settled_at) : '', by = p.settled_by ? esc(p.settled_by) : '';
    const line = (l, v) => `<tr><th>${l}</th><td>${v}</td></tr>`;
    const banner = status === 'Unpaid'
      ? `<b>Outstanding balance: ${money(due)}.</b> Please settle this in person at the Property Office. This statement is not proof of payment.`
      : status === 'Paid'
        ? `<b>Paid in full${when ? ' on ' + esc(when) : ''}.</b> Balance remaining: ${money(0)}.`
        : `<b>Fee waived${when ? ' on ' + esc(when) : ''}.</b> The Property Office waived ${money(waived)}. Nothing is payable for this penalty.`;
    const sign = l => `<div class="sig"><span></span>${l}</div>`;
    const settle = status === 'Unpaid'
      ? `<h3>How to settle</h3><p>Go to the PLMun Property Office and show this statement or quote reference <b>${refNo(p)}</b>. Penalties are paid in person. Until this balance is settled, new reservations stay blocked.</p>
         <div class="office"><b>For office use</b><div class="sigs">${sign('Amount received')}${sign('O.R. no. / date')}${sign('Property Office signature')}</div></div>`
      : status === 'Paid'
        ? `<h3>Payment details</h3><table class="kv">${line('Status', 'PAID')}${line('Amount paid', money(paid))}${line('Date paid', when ? esc(when) : 'Recorded by the Property Office')}${line('Received by', by || 'Property Office')}</table>
           <div class="office"><div class="sigs">${sign('Property Office signature')}</div></div>`
        : `<h3>Waiver details</h3><table class="kv">${line('Status', 'WAIVED (no payment required)')}${line('Amount waived', money(waived))}${line('Date waived', when ? esc(when) : 'Recorded by the Property Office')}${line('Waived by', by || 'Property Office')}</table>
           <p>This receipt is proof that the fee above was waived by the Property Office and is not collectible.</p>
           <div class="office"><div class="sigs">${sign('Authorized signature')}</div></div>`;
    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${refNo(p)} - ${st.title}</title><style>
      @page{size:A4;margin:12mm}*{box-sizing:border-box}
      body{margin:0;background:#f3efe3;font:14px/1.45 Arial,Helvetica,sans-serif;color:#1f2a24;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      .sheet{position:relative;max-width:760px;margin:0 auto;background:#fff;padding:30px 34px;overflow:hidden}
      header{display:flex;align-items:center;gap:14px;border-bottom:3px solid #1a4d2e;padding-bottom:14px}
      header img{width:64px;height:64px;object-fit:contain}header h1{margin:0;font:700 17px/1.2 Georgia,serif;color:#1a4d2e}header p{margin:2px 0 0;color:#5b6b5f;font-size:12px}
      .bar{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin:18px 0 12px}.bar h2{margin:0;font:700 24px/1.1 Georgia,serif}.bar span{color:#5b6b5f;font-size:12px}
      .pill{border:2px solid ${st.tone};color:${st.tone};background:${st.tint};border-radius:8px;padding:6px 16px;font-weight:800;letter-spacing:.12em;font-size:16px;white-space:nowrap}
      .banner{background:${st.tint};border-left:5px solid ${st.tone};padding:11px 14px;border-radius:6px;margin-bottom:16px}
      .two{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:14px}
      h3{margin:16px 0 6px;font-size:12px;letter-spacing:.09em;text-transform:uppercase;color:#5b6b5f}
      .two h3{margin-top:0}table{width:100%;border-collapse:collapse}.kv th{width:38%;text-align:left;font-weight:600;color:#5b6b5f;padding:5px 0;vertical-align:top}.kv td{padding:5px 0}
      .items th,.items td{border:1px solid #e3dcc6;padding:7px 10px;text-align:left;vertical-align:top}.items th{background:#faf6ea;width:34%;font-weight:600}
      .sumrow{display:flex;align-items:center;gap:18px;margin-top:14px}.stampwrap{flex:1;text-align:center}.tot{width:62%;margin:0}.tot td{padding:6px 10px;border-bottom:1px solid #e3dcc6}.tot td:last-child{text-align:right;white-space:nowrap}
      .tot tr.due td{font-weight:800;font-size:16px;border-top:2px solid #1f2a24;border-bottom:0;color:${status === 'Unpaid' ? st.tone : '#1f2a24'}}
      .office{margin-top:14px}.sigs{display:flex;gap:22px;margin-top:26px}.sig{flex:1;max-width:280px;font-size:11px;color:#5b6b5f;text-align:center}.sig span{display:block;border-bottom:1px solid #1f2a24;height:24px;margin-bottom:4px}
      .stamp{display:inline-block;transform:rotate(-9deg);border:5px double ${st.tone};color:${st.tone};border-radius:12px;padding:4px 22px;font:800 38px/1.1 Arial,sans-serif;letter-spacing:.08em;opacity:.85}
      footer{margin-top:22px;border-top:1px solid #e3dcc6;padding-top:10px;color:#5b6b5f;font-size:11px;display:flex;justify-content:space-between;gap:12px}
      @media(max-width:560px){.sheet{padding:18px}.two{grid-template-columns:1fr}.sumrow{flex-direction:column}.tot{width:100%}.stamp{font-size:30px}.sigs{flex-direction:column}}
      @media print{body{background:#fff}.sheet{max-width:none;padding:0}}
    </style></head><body><div class="sheet">
      <header>${logo ? `<img src="${logo}" alt="">` : ''}<div><h1>Pamantasan ng Lungsod ng Muntinlupa</h1><p>Property Office &middot; Equipment Reservation &amp; Borrowing</p></div></header>
      <div class="bar"><div><h2>${st.title}</h2><span>Reference no. <b>${refNo(p)}</b> &middot; Issued ${esc(datetime(new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 19).replace('T', ' ')))}</span></div><div class="pill">${st.stamp}</div></div>
      <div class="banner">${banner}</div>
      <div class="two"><div><h3>Billed to</h3><table class="kv">${line('Name', esc(p.full_name || '—'))}${p.id_number ? line('ID number', esc(p.id_number)) : ''}${line('E-mail', esc(p.email || '—'))}</table></div>
        <div><h3>Reservation</h3><table class="kv">${line('Event', esc(p.event_name || '—'))}${line('Event date', p.event_date ? esc(date(p.event_date)) : '—')}${line('Borrowing no.', '#' + esc(p.borrowing_id))}</table></div></div>
      <h3>Penalty</h3>
      <table class="items">${line('Type', esc(p.penalty_type || '—'))}${line('Reason', esc(p.reason || '—'))}${line('Date assessed', esc(datetime(p.assessed_at)))}</table>
      <div class="sumrow"><div class="stampwrap"><div class="stamp">${st.stamp}</div></div><table class="tot"><tr><td>Amount assessed</td><td>${money(amt)}</td></tr><tr><td>Less: paid</td><td>${money(paid)}</td></tr><tr><td>Less: waived</td><td>${money(waived)}</td></tr>
        <tr class="due"><td>${status === 'Unpaid' ? 'Balance to pay at the office' : 'Balance due'}</td><td>${money(due)}</td></tr></table></div>
      ${settle}
      <footer><span>Generated electronically by the PLMun Reservation System. Keep this for your records.</span><span>${refNo(p)}</span></footer>
    </div></body></html>`;
  }
  /** Opens a receipt preview for one penalty row (as returned by penalties.php) with Print / Save as PDF and Download. */
  async function receipt(p) {
    const st = RC[p.penalty_status] || RC.Unpaid;
    const m = modal(`${st.title} · ${refNo(p)}`, `<div class="loading" role="status"><span class="plm-pulsar"></span>Preparing receipt…</div>`, { wide: true });
    const html = receiptHTML(p, await logoData());
    m.el.innerHTML = `<iframe title="Receipt preview" style="display:block;width:100%;height:min(62vh,640px);border:1px solid #e3dcc6;border-radius:10px;background:#fff"></iframe>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><button class="btn" id="rcPrint">Print / Save as PDF</button><button class="btn ghost" id="rcDl">Download copy (.html)</button></div>
      <p class="muted small" style="margin:10px 0 0">To get a PDF, press <b>Print / Save as PDF</b> and choose “Save as PDF” as the printer.</p>`;
    const fr = m.el.querySelector('iframe'); fr.srcdoc = html;
    m.el.querySelector('#rcPrint').onclick = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { toast('Printing is not available in this browser. Use Download instead.', true); } };
    m.el.querySelector('#rcDl').onclick = () => {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([html], { type: 'text/html' })), download: `${refNo(p)}-${String(p.penalty_status).toLowerCase()}-receipt.html` });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    };
  }
  // hides the loading screen once the page frame is ready (a redirect keeps it up until the next page opens)
  const init = async opts => { try { return await initPage(opts); } finally { loader.hide(); } };
  return { ROOT, IC, MODULES, url, asset, api, post, esc, money, date, time, datetime, badge, stars, today, icon, iconSrc, picture, thumb, cart, toast, modal, equipmentModal, busy, init, dt, receipt, pageWait };
})();

/* Show/hide eye on every password box (login, sign-up ...). Runs once the page's inputs exist. */
(() => {
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.9 17.9A10.1 10.1 0 0112 19C5.6 19 2 12 2 12a18 18 0 014.1-5M9.9 5.2A9.7 9.7 0 0112 5c6.4 0 10 7 10 7a18 18 0 01-2.2 3.2M1 1l22 22"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/></svg>';
  const wire = () => document.querySelectorAll('input[type=password]').forEach(inp => {
    if (inp.closest('.pw-wrap')) return;
    const wrap = document.createElement('div'); wrap.className = 'pw-wrap';
    inp.replaceWith(wrap); wrap.append(inp);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pw-eye'; b.innerHTML = EYE; b.setAttribute('aria-label', 'Show password'); b.setAttribute('aria-pressed', 'false');
    b.onclick = () => {
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      b.innerHTML = show ? EYE_OFF : EYE;
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); b.setAttribute('aria-pressed', String(show));
      inp.focus();
    };
    wrap.append(b);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  // (no "Please wait..." card when switching pages; loading cards remain for login/logout, form submits and saves)
  addEventListener('pageshow', e => { if (e.persisted) App.pageWait.hide(); });   // coming back with the Back button
})();
