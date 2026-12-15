/* Break-a-Fast: shared site logic (layout, cart, product cards, modal) */
(function () {
  const C = window.BAF_CONFIG;
  const P = window.BAF_PRODUCTS || [];

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "GH₵" + Number(n).toLocaleString("en-GH", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  const waLink = (text) => "https://wa.me/" + C.whatsappIntl + (text ? "?text=" + encodeURIComponent(text) : "");
  const telLink = (n) => "tel:" + n.replace(/\s/g, "");

  const SPRING_SVG =
    '<svg viewBox="0 0 120 80" aria-hidden="true"><g transform="rotate(-18 60 40)">' +
    '<rect x="14" y="22" width="78" height="20" rx="10" fill="#d98a2b"/><rect x="14" y="22" width="78" height="20" rx="10" fill="url(#g)" opacity=".35"/>' +
    '<path d="M24 26c8 4 16-4 24 0s16-4 24 0 12-3 16 0" stroke="#a85d12" stroke-width="2" fill="none"/></g>' +
    '<g transform="rotate(10 64 52)"><rect x="26" y="44" width="78" height="20" rx="10" fill="#e9a043"/>' +
    '<path d="M36 48c8 4 16-4 24 0s16-4 24 0 12-3 16 0" stroke="#b8681a" stroke-width="2" fill="none"/></g>' +
    '<defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient></defs></svg>';

  const productMedia = (p, cls = "") =>
    p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" class="${cls}">` : `<div class="art-spring ${cls}" role="img" aria-label="${esc(p.name)}">${SPRING_SVG}</div>`;

  /* ---------- cart ---------- */
  const CART_KEY = "baf_cart_v1";
  const Cart = {
    items() { return store.get(CART_KEY, []); },
    save(items) { store.set(CART_KEY, items); updateCartCount(); document.dispatchEvent(new CustomEvent("cart:change")); },
    add(productId, optionIndex, flavour, qty) {
      const items = this.items();
      const key = [productId, optionIndex, flavour || ""].join("|");
      const found = items.find((i) => i.key === key);
      if (found) found.qty = Math.min(99, found.qty + qty);
      else items.push({ key, productId, optionIndex, flavour: flavour || "", qty });
      this.save(items);
    },
    setQty(key, qty) {
      let items = this.items();
      const it = items.find((i) => i.key === key);
      if (!it) return;
      if (qty <= 0) items = items.filter((i) => i.key !== key);
      else it.qty = Math.min(99, qty);
      this.save(items);
    },
    remove(key) { this.save(this.items().filter((i) => i.key !== key)); },
    clear() { this.save([]); },
    detailed() {
      return this.items()
        .map((i) => {
          const p = P.find((x) => x.id === i.productId);
          if (!p || !p.options[i.optionIndex]) return null;
          const o = p.options[i.optionIndex];
          return { ...i, product: p, option: o, unit: o.price, line: o.price * i.qty };
        })
        .filter(Boolean);
    },
    count() { return this.items().reduce((s, i) => s + i.qty, 0); },
    total() { return this.detailed().reduce((s, i) => s + i.line, 0); }
  };

  function updateCartCount() {
    $$(".cart-count").forEach((el) => (el.textContent = Cart.count()));
  }

  /* ---------- layout (header / footer) ---------- */
  const NAV = [
    ["index.html", "Home"],
    ["menu.html", "Menu"],
    ["events.html", "Events & Catering"],
    ["request.html", "Request a bake"],
    ["about.html", "About"],
    ["contact.html", "Contact"],
    ["track.html", "Track order"]
  ];
  function currentPage() {
    const f = location.pathname.split("/").pop() || "index.html";
    return f.includes(".") ? f : "index.html";
  }
  function renderLayout() {
    const cur = currentPage();
    const links = NAV.map(([h, t]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ""}>${t}</a>`).join("");
    const header = document.createElement("header");
    header.className = "site-header";
    header.innerHTML = `
      <div class="wrap">
        <a class="brand" href="index.html" aria-label="${esc(C.businessName)} home">
          <img src="assets/img/logo-sm.jpg" alt="" width="44" height="44">
          <span>Break-a-Fast<small>Bistro &amp; Bar</small></span>
        </a>
        <nav class="nav" aria-label="Main">${links}</nav>
        <div class="header-actions">
          <a class="cart-btn" href="checkout.html" aria-label="View cart">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.3a2 2 0 0 0 2 1.7h8.2a2 2 0 0 0 2-1.6L22 7H6"/></svg>
            <span class="cart-count">0</span>
          </a>
          <button class="menu-toggle" aria-label="Open menu" aria-expanded="false">
            <svg width="26" height="26" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          </button>
        </div>
      </div>
      <nav class="mobile-nav" aria-label="Mobile">${links}<a href="checkout.html">Cart &amp; Checkout</a></nav>`;
    document.body.prepend(header);
    const skip = document.createElement("a");
    skip.className = "skip"; skip.href = "#main"; skip.textContent = "Skip to content";
    document.body.prepend(skip);

    const t = $(".menu-toggle", header), mn = $(".mobile-nav", header);
    t.addEventListener("click", () => {
      const open = mn.classList.toggle("open");
      t.setAttribute("aria-expanded", open);
    });

    const footer = document.createElement("footer");
    footer.className = "site-footer";
    footer.innerHTML = `
      <div class="wrap">
        <div class="cols">
          <div>
            <h3>${esc(C.businessName)}</h3>
            <p class="script" style="color:var(--gold);font-size:1.1rem">${esc(C.tagline)}</p>
            <p class="small">Handcrafted cinnamon rolls, frozen spring rolls, breakfast &amp; lunch packs, and event catering, made with love and served with joy.</p>
          </div>
          <div>
            <h3>Explore</h3>
            <ul>${NAV.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join("")}<li><a href="checkout.html">Cart &amp; Checkout</a></li></ul>
          </div>
          <div>
            <h3>Order &amp; Enquiries</h3>
            <ul>
              <li>📞 <a href="${telLink(C.phone)}">${esc(C.phone)}</a> / <a href="${telLink(C.altPhone)}">${esc(C.altPhone)}</a></li>
              <li>💬 <a href="${waLink()}" target="_blank" rel="noopener">WhatsApp ${esc(C.phone)}</a></li>
              <li>📸 <a href="https://instagram.com/${esc(C.instagram)}" target="_blank" rel="noopener">@${esc(C.instagram)}</a></li>
              <li>💳 Telecel Cash · MTN MoMo · Bank transfer</li>
              ${isStandalone() ? "" : `<li>📲 <a href="#" data-install>Install the Break-a-Fast app</a></li>`}
            </ul>
          </div>
        </div>
        <div class="copy-line">© ${new Date().getFullYear()} ${esc(C.businessName)}. Good rolls, good mood. · <a href="terms.html">Terms &amp; Conditions</a> · <a href="credits.html">Photo credits</a></div>
      </div>`;
    document.body.appendChild(footer);

    if (!document.body.classList.contains("no-float")) {
      const wa = document.createElement("a");
      wa.className = "wa-float";
      wa.href = waLink("Hello Break-a-Fast! I'd like to make an enquiry.");
      wa.target = "_blank"; wa.rel = "noopener";
      wa.setAttribute("aria-label", "Chat with us on WhatsApp");
      wa.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3z"/></svg>';
      document.body.appendChild(wa);
    }
    updateCartCount();
  }

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(html) {
    let el = $(".toast");
    if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.innerHTML = html;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3500);
  }

  /* ---------- product cards ---------- */
  function productCard(p) {
    const chips = p.options.map((o) => `<span class="price-chip">${esc(o.label)} · <b>${money(o.price)}</b></span>`).join("");
    return `
      <article class="card product-card" data-cat="${esc(p.category)}">
        <div class="thumb" data-open="${esc(p.id)}" role="button" tabindex="0" aria-label="View ${esc(p.name)}">
          ${productMedia(p)}
          ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ""}
        </div>
        <div class="card-body">
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.short)}</p>
          ${p.flavours ? `<p class="small"><b>${esc(p.flavourLabel || "Flavours")}:</b> ${p.flavours.map(esc).join(", ")}</p>` : ""}
          <div class="price-row">${chips}</div>
          <div class="card-actions">
            <button class="btn btn-orange btn-sm" data-open="${esc(p.id)}">Choose &amp; add to cart</button>
          </div>
        </div>
      </article>`;
  }
  function bindProductOpeners(root = document) {
    $$("[data-open]", root).forEach((el) => {
      if (el.dataset.bound) return;
      el.dataset.bound = "1";
      el.addEventListener("click", () => openProduct(el.dataset.open));
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openProduct(el.dataset.open); } });
    });
  }

  /* ---------- product detail modal ---------- */
  let lastFocus;
  function openProduct(id) {
    const p = P.find((x) => x.id === id);
    if (!p) return;
    lastFocus = document.activeElement;
    let m = $("#product-modal");
    if (!m) {
      m = document.createElement("div");
      m.id = "product-modal"; m.className = "modal";
      m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", "pd-title");
      document.body.appendChild(m);
      m.addEventListener("click", (e) => { if (e.target === m) closeProduct(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && m.classList.contains("open")) closeProduct(); });
    }
    const gallery = p.gallery || (p.image ? [p.image] : []);
    m.innerHTML = `
      <div class="modal-panel">
        <button class="modal-close" aria-label="Close">×</button>
        <div class="pd">
          <div class="pd-media">
            ${p.image ? `<img class="main" src="${esc(gallery[0])}" alt="${esc(p.name)}">` : productMedia(p)}
            ${gallery.length > 1 ? `<div class="pd-thumbs">${gallery.map((g, i) => `<img src="${esc(g)}" alt="${esc(p.flavours ? p.flavours[i] : "")}" class="${i === 0 ? "active" : ""}" data-i="${i}">`).join("")}</div>` : ""}
          </div>
          <form class="pd-info">
            <h2 id="pd-title">${esc(p.name)}</h2>
            <p class="muted">${esc(p.description)}</p>
            ${p.flavours ? `<fieldset class="opt-group"><legend>Choose ${esc((p.flavourLabel || "flavour").toLowerCase())}</legend><div class="opts">
              ${p.flavours.map((f, i) => `<label><input type="radio" name="flavour" value="${esc(f)}" ${i === 0 ? "checked" : ""}><span>${esc(f)}</span></label>`).join("")}
            </div></fieldset>` : ""}
            <fieldset class="opt-group"><legend>Package</legend><div class="opts">
              ${p.options.map((o, i) => `<label><input type="radio" name="opt" value="${i}" ${i === 0 ? "checked" : ""}><span>${esc(o.label)} · ${money(o.price)}</span></label>`).join("")}
            </div></fieldset>
            <fieldset class="opt-group"><legend>Quantity</legend>
              <div class="qty"><button type="button" data-d="-1" aria-label="Decrease">−</button><input name="qty" type="number" min="1" max="99" value="1" aria-label="Quantity"><button type="button" data-d="1" aria-label="Increase">+</button></div>
            </fieldset>
            <p style="display:flex;justify-content:space-between;align-items:center;margin:4px 0 14px"><span class="muted">Total</span><span class="pd-total">${money(p.options[0].price)}</span></p>
            <button class="btn btn-block" type="submit">Add to cart</button>
          </form>
        </div>
      </div>`;
    const form = $("form", m);
    const qtyIn = $("input[name=qty]", form);
    const recalc = () => {
      const o = p.options[+form.opt.value];
      const q = Math.max(1, Math.min(99, parseInt(qtyIn.value, 10) || 1));
      $(".pd-total", m).textContent = money(o.price * q);
    };
    $$(".qty button", form).forEach((b) => b.addEventListener("click", () => { qtyIn.value = Math.max(1, Math.min(99, (parseInt(qtyIn.value, 10) || 1) + +b.dataset.d)); recalc(); }));
    form.addEventListener("input", recalc);
    // flavour <-> gallery sync
    $$(".pd-thumbs img", m).forEach((t) => t.addEventListener("click", () => {
      $(".main", m).src = t.src;
      $$(".pd-thumbs img", m).forEach((x) => x.classList.toggle("active", x === t));
      if (p.flavours && p.flavours[t.dataset.i]) { const r = form.querySelector(`input[name=flavour][value="${CSS.escape(p.flavours[t.dataset.i])}"]`); if (r) r.checked = true; }
    }));
    if (p.gallery && p.flavours) {
      $$("input[name=flavour]", form).forEach((r, i) => r.addEventListener("change", () => {
        if (p.gallery[i]) { $(".main", m).src = p.gallery[i]; $$(".pd-thumbs img", m).forEach((x, j) => x.classList.toggle("active", i === j)); }
      }));
    }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = Math.max(1, Math.min(99, parseInt(qtyIn.value, 10) || 1));
      const fl = form.flavour ? form.flavour.value : "";
      Cart.add(p.id, +form.opt.value, fl, q);
      closeProduct();
      toast(`Added to cart ✓ <a href="checkout.html">View cart (${Cart.count()})</a>`);
    });
    $(".modal-close", m).addEventListener("click", closeProduct);
    m.classList.add("open");
    document.body.style.overflow = "hidden";
    $(".modal-close", m).focus();
  }
  function closeProduct() {
    const m = $("#product-modal");
    if (m) m.classList.remove("open");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }

  /* ---------- clipboard ---------- */
  async function copyText(text, btn) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (_) {}
      ta.remove();
    }
    if (btn) { const o = btn.textContent; btn.textContent = "Copied ✓"; setTimeout(() => (btn.textContent = o), 1600); }
  }

  /* ---------- order server calls (main server, then backup) ---------- */
  // Tries the main server; if it can't be reached at all (network/DNS error or timeout),
  // retries the same request on the backup. Server answers like 400 are returned as-is.
  async function api(path, options = {}, timeoutMs = 90000) {
    const bases = [C.apiBase, C.apiFallback].filter(Boolean);
    let lastErr;
    for (let i = 0; i < bases.length; i++) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), i === 0 && bases.length > 1 ? 12000 : timeoutMs);
      try {
        const r = await fetch(bases[i] + path, { ...options, signal: ctrl.signal });
        clearTimeout(t);
        if (r.status >= 500 && i < bases.length - 1) { lastErr = new Error("Server error"); continue; }
        return r;
      } catch (e) {
        clearTimeout(t);
        lastErr = e;
      }
    }
    throw lastErr || new Error("Could not reach the order server.");
  }
  const wake = () => [C.apiBase, C.apiFallback].filter(Boolean).forEach((b) => fetch(b + "/health").catch(() => {}));

  // Scroll to #section once dynamic content exists (QR codes link straight to sections)
  function jumpToHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    if (id === "local-bar" || id === "menu-section") { const ms = document.getElementById("menu-section"); if (ms) ms.hidden = false; }
    // re-align a few times while photos and fonts load, unless the visitor has started scrolling
    let userMoved = false;
    const stop = () => (userMoved = true);
    ["touchstart", "wheel", "keydown"].forEach((ev) => window.addEventListener(ev, stop, { once: true, passive: true }));
    const go = () => { if (!userMoved) el.scrollIntoView({ block: "start" }); };
    [50, 400, 1000, 2000].forEach((t) => setTimeout(go, t));
    window.addEventListener("load", go, { once: true });
  }

  /* ---------- Day / Month / Year picker (Ghana order: DD MM YYYY) ----------
     Turns <input type="date"> into a hidden ISO field + three dropdowns,
     so every phone shows day first, whatever its region setting. */
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function dayMonthYear(input, yearsAhead = 2) {
    if (input.dataset.dmy) return;
    input.dataset.dmy = "1";
    const pad = (n) => String(n).padStart(2, "0");
    const start = input.min || new Date().toISOString().slice(0, 10);
    const y0 = +start.slice(0, 4);
    const box = document.createElement("div");
    box.className = "dmy";
    box.innerHTML = `
      <select aria-label="Day" id="${input.id}-d">${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join("")}</select>
      <select aria-label="Month">${MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join("")}</select>
      <select aria-label="Year">${Array.from({ length: yearsAhead + 1 }, (_, i) => `<option>${y0 + i}</option>`).join("")}</select>`;
    input.type = "hidden";
    input.after(box);
    const lab = document.querySelector(`label[for="${input.id}"]`);
    if (lab) lab.htmlFor = input.id + "-d";
    const [d, m, y] = box.querySelectorAll("select");
    const set = (iso) => { d.value = +iso.slice(8, 10); m.value = +iso.slice(5, 7); y.value = iso.slice(0, 4); };
    set(input.value || start);
    const sync = () => {
      const last = new Date(Date.UTC(+y.value, +m.value, 0)).getUTCDate();
      if (+d.value > last) d.value = last;
      input.value = `${y.value}-${pad(m.value)}-${pad(d.value)}`;
      // show the error straight away if the date is earlier than allowed
      box.closest(".field")?.classList.toggle("invalid", !!input.min && input.value < input.min);
      input.dispatchEvent(new Event("change", { bubbles: true }));
    };
    [d, m, y].forEach((s) => s.addEventListener("change", sync));
    input.setDate = (iso) => { set(iso); sync(); };
    sync();
  }

  // Bring a field with an error into view and put the cursor in its first visible control
  // (works for hidden inputs such as the Day/Month/Year date picker).
  function focusField(el) {
    const field = el.closest(".field") || el;
    field.scrollIntoView({ block: "center", behavior: "smooth" });
    const ctl = [...field.querySelectorAll("input, select, textarea")].find((c) => c.type !== "hidden" && c.offsetParent !== null);
    if (ctl) setTimeout(() => ctl.focus({ preventScroll: true }), 350);
  }

  /* ---------- install as an app (Add to Home Screen) ---------- */
  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const inAppBrowser = /FBAN|FBAV|Instagram|WhatsApp|Snapchat|Line\/|TikTok|; wv\)/.test(ua);
  const iosSafari = isIOS && !/CriOS|FxiOS|EdgiOS|GSA\//.test(ua) && !inAppBrowser;
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; maybeOfferInstall(); });
  window.addEventListener("appinstalled", () => { store.set("baf_installed", 1); closeInstall(); toast("✅ Break-a-Fast is now on your home screen."); });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));

  const DISMISS_KEY = "baf_install_later";
  const recentlyDismissed = () => Date.now() - store.get(DISMISS_KEY, 0) < 3 * 864e5;   // ask again after 3 days
  function closeInstall() { const b = document.getElementById("install-pop"); if (b) b.remove(); }
  function installPop(html) {
    closeInstall();
    const b = document.createElement("div");
    b.id = "install-pop"; b.className = "install-pop"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Install the Break-a-Fast app");
    b.innerHTML = `<button class="ip-x" type="button" aria-label="Close">×</button><img src="assets/img/app/icon-192.png" alt="" width="52" height="52"><div class="ip-body">${html}</div>`;
    document.body.appendChild(b);
    requestAnimationFrame(() => b.classList.add("show"));
    b.querySelector(".ip-x").addEventListener("click", () => { store.set(DISMISS_KEY, Date.now()); closeInstall(); });
    return b;
  }
  function showInstall(manual) {
    if (isStandalone()) return toast("You're already using the Break-a-Fast app.");
    if (installEvt) {
      const b = installPop(`<b>Get the Break-a-Fast app</b><span>Order faster and track your orders from your home screen. Free, no app store needed.</span><div class="ip-btns"><button class="btn btn-sm" type="button" id="ip-go">Install app</button><button class="btn btn-sm btn-ghost" type="button" id="ip-later">Not now</button></div>`);
      b.querySelector("#ip-go").addEventListener("click", async () => {
        const e = installEvt; installEvt = null; closeInstall();
        try { e.prompt(); const r = await e.userChoice; if (r && r.outcome !== "accepted") store.set(DISMISS_KEY, Date.now()); } catch (err) {}
      });
      b.querySelector("#ip-later").addEventListener("click", () => { store.set(DISMISS_KEY, Date.now()); closeInstall(); });
    } else if (iosSafari) {
      const b = installPop(`<b>Add Break-a-Fast to your home screen</b><span>1. Tap the <b>Share</b> button <svg width="16" height="18" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-3px" aria-hidden="true"><path d="M8 13V1M4 5l4-4 4 4M3 9H1v10h14V9h-2"/></svg> at the bottom of Safari.<br>2. Scroll down and tap <b>Add to Home Screen</b>.<br>3. Tap <b>Add</b>.</span><div class="ip-btns"><button class="btn btn-sm btn-ghost" type="button" id="ip-later">Got it</button></div>`);
      b.classList.add("ios");
      b.querySelector("#ip-later").addEventListener("click", () => { store.set(DISMISS_KEY, Date.now()); closeInstall(); });
    } else if (manual) {
      const how = inAppBrowser
        ? `This page is open inside another app. Tap <b>⋮</b> or <b>…</b> and choose <b>Open in Chrome</b> (or <b>Open in Safari</b> on iPhone), then tap <b>Install app</b> there.`
        : isIOS ? `Open <b>break-a-fast.onrender.com</b> in <b>Safari</b>, tap <b>Share</b>, then <b>Add to Home Screen</b>.`
        : `Open the browser menu <b>⋮</b> and tap <b>Install app</b> or <b>Add to Home screen</b>.`;
      const b = installPop(`<b>Install the Break-a-Fast app</b><span>${how}</span><div class="ip-btns"><button class="btn btn-sm btn-ghost" type="button" id="ip-later">OK</button></div>`);
      b.querySelector("#ip-later").addEventListener("click", closeInstall);
    }
  }
  function maybeOfferInstall() {
    if (isStandalone() || recentlyDismissed() || store.get("baf_installed", 0)) return;
    if (document.body.classList.contains("no-float")) return;   // don't interrupt checkout / payment pages
    if (!installEvt && !iosSafari) return;
    setTimeout(() => { if (!document.getElementById("install-pop") && !isStandalone()) showInstall(false); }, 2500);
  }

  /* ---------- seasonal looks (dates in config.festive and config.valentine) ---------- */
  function seasonNow() {
    const t = new Date().toISOString().slice(0, 10);
    const inWin = (F) => !!(F && F.on && t >= F.from && t <= F.until);
    return inWin(C.festive) ? "xmas" : inWin(C.valentine) ? "val" : inWin(C.easter) ? "easter" : "";
  }
  // Easter Sunday for a year (Gregorian calendar), as YYYY-MM-DD
  function easterDate(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return `${y}-${String(mo).padStart(2, "0")}-${String(da).padStart(2, "0")}`;
  }
  function festive() {
    const season = seasonNow();
    if (!season) return;
    const today = new Date().toISOString().slice(0, 10), md = today.slice(5);
    const yr = +today.slice(0, 4), dayMs = 864e5, T = Date.parse(today);
    const daysTo = (iso) => Math.round((Date.parse(iso) - T) / dayMs);
    const nice = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    const notice = (C.orderHours && C.orderHours.minNoticeDays) || 3;
    const orderByFor = (iso, what) => { const by = new Date(Date.parse(iso) - notice * dayMs).toISOString().slice(0, 10); return today <= by ? `Order by <b>${nice(by)}</b> for ${what}` : ""; };
    const card = (ic, t, d, href, btn) => `<a class="fx-card" href="${href}"><span class="fx-ic">${ic}</span><b>${t}</b><span>${d}</span><span class="fx-go">${btn} →</span></a>`;
    let S;
    if (season === "xmas") {
      const xmas = md >= "12-01" && md <= "12-25";
      const greet = xmas ? "Merry Christmas" : "Happy New Year";
      let count = "", orderBy = "";
      if (xmas) {
        const xd = yr + "-12-25", n = daysTo(xd);
        count = n === 0 ? "It's Christmas Day! 🎅" : n === 1 ? "Christmas is tomorrow! 🎅" : `<b class="fx-num">${n}</b> days to Christmas`;
        orderBy = orderByFor(xd, "Christmas");
      } else if (md >= "12-26") {
        const nd = (yr + 1) + "-01-01", n = daysTo(nd);
        count = md === "12-31" ? "New Year's Eve! 🎆" : `<b class="fx-num">${n}</b> days to ${yr + 1}`;
        orderBy = orderByFor(nd, "New Year's Day");
      } else count = `Welcome to ${yr}! 🎆`;
      S = {
        cls: "festive", icon: "🎄", greet, count, orderBy, id: "festive", link: "festive treats",
        badge: xmas ? `<svg class="fx-hat" viewBox="0 0 64 52" aria-hidden="true"><path d="M6 40 C14 14 34 2 52 10 C58 13 60 22 56 30 L50 24 C44 18 32 22 24 40 Z" fill="#d42b2b"/><path d="M52 10 C60 14 62 24 57 31" fill="none" stroke="#a51d1d" stroke-width="2"/><rect x="2" y="36" width="34" height="11" rx="5.5" fill="#fff"/><circle cx="57" cy="32" r="6" fill="#fff"/></svg>` : "",
        wa: `Hello Break-a-Fast! ${greet}! 🎄 I'd like to place a festive order.`,
        foot: "🎄 Season's greetings from all of us at Break-a-Fast. Thank you for a wonderful year! ✨",
        sky: ["✦", "❄", "✧", "★", "❅"], fireworks: md === "12-31" || md === "01-01",
        gift: { icon: "🎁", label: "This order is a gift", tag: "festive season", to: "Who is it for? (e.g. Auntie Ama)", msg: "Short gift message (e.g. Merry Christmas! Love, Kofi)" },
        eyebrow: "🎄 Festive Season · Breakfast · Brunch · Local Bar", stamp: greet + "! 🎁",
        h2: `Festive treats for the season <span aria-hidden="true">🎄✨</span>`,
        intro: `Celebrate ${xmas ? "Christmas and the New Year" : "the New Year"} with something handmade. Order early: festive dates fill up fast.`,
        cards: [
          card("🎁", "Cinnamon roll gift boxes", "Strawberry, Oreo, Biscoff, Blueberry and Classic: a sweet gift for family, friends and colleagues.", "menu.html#cinnamon", "Order a box"),
          card("🍳", "Family festive breakfast", "Breakfast and lunch packs for the holidays, delivered or ready for pick-up.", "menu.html#breakfast", "See packs"),
          card("🎉", "End-of-year parties", "Catering for office parties, church programmes and family get-togethers, 20 to 500 guests.", "events.html", "Plan an event"),
          card("🎂", "Festive bakes on request", "Christmas cake, fruit cake, festive cookies, tea bread: if it can be baked, we can make it.", "request.html?item=" + encodeURIComponent("Christmas cake"), "Request a bake")
        ]
      };
    } else if (season === "easter") {
      const ed = easterDate(yr), n = daysTo(ed);
      const count = n === 2 ? "It's Good Friday 🙏" : n === 1 ? "Easter is tomorrow! 🐣" : n === 0 ? "It's Easter Sunday! 🌷" : n === -1 ? "Happy Easter Monday! 🌷" : n < 0 ? "Hope you had a joyful Easter! 🌷" : `<b class="fx-num">${n}</b> days to Easter`;
      S = {
        cls: "festive easter", icon: "🐣", greet: "Happy Easter", count, orderBy: n >= 0 ? orderByFor(ed, "Easter") : "", id: "easter", link: "Easter treats",
        badge: `<svg class="fx-ears" viewBox="0 0 40 34" aria-hidden="true"><ellipse cx="12" cy="15" rx="6" ry="14" transform="rotate(-14 12 15)" fill="#fff" stroke="#e7d6f2" stroke-width="1.5"/><ellipse cx="12" cy="16" rx="2.8" ry="10" transform="rotate(-14 12 16)" fill="#f7a8c4"/><ellipse cx="28" cy="15" rx="6" ry="14" transform="rotate(14 28 15)" fill="#fff" stroke="#e7d6f2" stroke-width="1.5"/><ellipse cx="28" cy="16" rx="2.8" ry="10" transform="rotate(14 28 16)" fill="#f7a8c4"/></svg>`,
        wa: "Hello Break-a-Fast! Happy Easter! 🐣 I'd like to place an Easter order.",
        foot: "🐣 Happy Easter from all of us at Break-a-Fast. Wishing you joy and new beginnings! 🌷",
        sky: ["✿", "❀", "✦", "🌼", "✧"], fireworks: false,
        gift: { icon: "🐣", label: "This order is an Easter gift", tag: "Easter", to: "Who is it for? (e.g. Grandma)", msg: "Short message (e.g. Happy Easter! Love, Ama)" },
        eyebrow: "🐣 Easter Season · Breakfast · Brunch · Local Bar", stamp: "Happy Easter! 🐣",
        h2: `Easter treats for the family <span aria-hidden="true">🐣🌷</span>`,
        intro: "Make the Easter weekend sweeter with something handmade, for family, church or friends. Order early: the holiday weekend fills up fast.",
        cards: [
          card("🧺", "Easter cinnamon boxes", "Strawberry, Oreo, Biscoff, Blueberry and Classic rolls: a sweet Easter gift or treat for the family.", "menu.html#cinnamon", "Order a box"),
          card("🍳", "Easter family brunch", "Breakfast and lunch packs for the long weekend, delivered or ready for pick-up.", "menu.html#breakfast", "See packs"),
          card("⛪", "Church, picnics & gatherings", "Catering for Easter programmes, family get-togethers and picnics, 20 to 500 guests.", "events.html", "Plan an event"),
          card("🥚", "Easter bakes on request", "Hot cross buns, Easter cake, egg-shaped cookies, bunny cupcakes: tell us your idea and we'll bake it.", "request.html?item=" + encodeURIComponent("Hot cross buns"), "Request a bake")
        ]
      };
    } else {
      const vd = yr + "-02-14", n = daysTo(vd);
      const count = n === 0 ? "It's Valentine's Day! 💖" : n === 1 ? "Valentine's Day is tomorrow! 💘" : n < 0 ? "Hope your Valentine's was sweet! 💕" : `<b class="fx-num">${n}</b> days to Valentine's Day`;
      S = {
        cls: "festive valentine", icon: "💝", greet: n < 0 ? "Thank you for the love" : "Happy Valentine's", count, orderBy: n >= 0 ? orderByFor(vd, "Valentine's Day") : "", id: "valentine", link: "Valentine treats",
        badge: `<svg class="fx-heart" viewBox="0 0 32 30" aria-hidden="true"><path d="M16 29 C6 21 1 15 1 9 A7.5 7.5 0 0 1 16 6 A7.5 7.5 0 0 1 31 9 C31 15 26 21 16 29 Z" fill="#e2335a" stroke="#fff" stroke-width="2"/></svg>`,
        wa: "Hello Break-a-Fast! 💝 I'd like to order a Valentine's treat for someone special.",
        foot: "💝 Baked with love by Break-a-Fast. Happy Valentine's to you and yours! 💕",
        sky: ["♥", "❤", "✦", "♡", "💕"], fireworks: false,
        gift: { icon: "💝", label: "This is for someone special", tag: "Valentine's", to: "Who is it for? (e.g. Esi)", msg: "Love note (e.g. Happy Valentine's, my love! – Kwame)" },
        eyebrow: "💝 Valentine's Season · Breakfast · Brunch · Local Bar", stamp: "Be mine! 💝",
        h2: `Valentine treats, made with love <span aria-hidden="true">💝✨</span>`,
        intro: "Surprise your partner, your bestie, your mum or the whole office. We deliver with your love note. Order early: Valentine's dates fill up fast.",
        cards: [
          card("💝", "Valentine cinnamon box", "A box of soft, gooey rolls (Strawberry is the favourite!) with your love note, delivered to their door.", "menu.html#cinnamon", "Order a box"),
          card("🥞", "Breakfast in bed", "Surprise them with a breakfast pack on Valentine's morning, delivered or ready for pick-up.", "menu.html#breakfast", "See packs"),
          card("🎂", "Heart cakes & red velvet", "Heart-shaped cakes, red velvet cupcakes, love cookies: tell us your idea and we'll bake it.", "request.html?item=" + encodeURIComponent("Heart-shaped cake"), "Request a bake"),
          card("🥂", "Valentine's dinners & parties", "Couples' dinners, singles' brunches and office Valentine's celebrations: we cater it all.", "events.html", "Plan an event")
        ]
      };
    }
    document.body.className += " " + S.cls;
    const header = $(".site-header");
    if (header) {
      // string of lights under the header
      const lights = document.createElement("div");
      lights.className = "fx-lights"; lights.setAttribute("aria-hidden", "true");
      lights.innerHTML = Array.from({ length: 40 }, (_, i) => `<i style="--d:${(i % 7) * 0.35}s"></i>`).join("");
      header.appendChild(lights);
      // greeting ribbon
      if (store.get("baf_fx_ribbon_closed", "") !== today) {
        const rib = document.createElement("div");
        rib.className = "fx-ribbon";
        rib.innerHTML = `<div class="wrap"><span class="fx-r1">${S.icon} <b class="fx-hi">${S.greet}<span class="fx-long"> from Break-a-Fast</span>!</b> <span class="fx-count">${S.count}</span></span>
          <span class="fx-r2">${S.orderBy ? `<span>${S.orderBy}</span>` : ""}<a href="${$(".hero") ? "#" + S.id : "index.html#" + S.id}">${S.orderBy ? S.link[0].toUpperCase() + S.link.slice(1) : "See " + S.link} →</a></span></div>
          <button class="fx-close" type="button" aria-label="Hide this banner for today">×</button>`;
        header.insertAdjacentElement("afterend", rib);
        rib.querySelector(".fx-close").addEventListener("click", () => { store.set("baf_fx_ribbon_closed", today); rib.remove(); });
      }
      // a little something on the logo (Santa hat / heart)
      const brand = $(".brand");
      if (brand && S.badge) brand.insertAdjacentHTML("afterbegin", S.badge);
      // seasonal greeting on the WhatsApp button
      const wf = $(".wa-float");
      if (wf) wf.href = waLink(S.wa);
      // footer greeting
      const foot = $(".site-footer .copy-line");
      if (foot) foot.insertAdjacentHTML("beforebegin", `<p class="fx-foot">${S.foot}</p>`);
    }
    // gentle falling sparkles / hearts (not on checkout/payment pages, not for people who turn off motion)
    if (!document.body.classList.contains("no-float") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const sky = document.createElement("div");
      sky.className = "fx-sky"; sky.setAttribute("aria-hidden", "true");
      sky.innerHTML = Array.from({ length: window.innerWidth < 700 ? 12 : 22 }, (_, i) => `<span style="left:${(i * 4.6 + (i % 3) * 1.7) % 100}%;--t:${9 + (i % 6) * 2}s;--dl:-${(i * 1.3) % 14}s;--s:${0.7 + (i % 4) * 0.25}rem">${S.sky[i % S.sky.length]}</span>`).join("");
      if (S.fireworks) sky.insertAdjacentHTML("beforeend", Array.from({ length: 5 }, (_, i) => `<b class="fx-fw" style="left:${12 + i * 19}%;top:${14 + (i % 3) * 12}%;--dl:${i * 0.9}s;--c:${["#f2b53a", "#e23b3b", "#3fa7ff", "#2fbf5a", "#ff7ad9"][i]}">${Array.from({ length: 12 }, (_, k) => `<i style="--a:${k * 30}deg"></i>`).join("")}</b>`).join(""));
      document.body.appendChild(sky);
    }
    // checkout: "this is a gift" helper (adds a gift line to the order notes)
    const notes = $("#f-notes"), G = S.gift;
    if (notes && !$("#fx-gift")) {
      notes.closest(".field").insertAdjacentHTML("beforebegin", `<div class="field fx-gift" id="fx-gift">
        <label class="check"><input type="checkbox" id="fx-g-on"> <span>${G.icon} <b>${G.label}</b> <small class="muted">(${G.tag})</small></span></label>
        <div id="fx-g-box" hidden style="display:grid;gap:8px;margin-top:8px">
          <input id="fx-g-to" maxlength="40" placeholder="${G.to}">
          <input id="fx-g-msg" maxlength="120" placeholder="${G.msg}">
          <div class="hint">This is added to your order notes so we see it with your order.</div>
        </div></div>`);
      const on = $("#fx-g-on"), box = $("#fx-g-box"), to = $("#fx-g-to"), msg = $("#fx-g-msg");
      const merge = () => {
        const base = notes.value.replace(/\n?(?:🎁|💝|🐣) GIFT[^\n]*$/u, "");
        const line = on.checked && (to.value.trim() || msg.value.trim()) ? `${G.icon} GIFT${to.value.trim() ? " for " + to.value.trim() : ""}${msg.value.trim() ? ': "' + msg.value.trim() + '"' : ""}` : "";
        notes.value = (base + (line ? (base ? "\n" : "") + line : "")).slice(0, 300);
        notes.dispatchEvent(new Event("input", { bubbles: true }));
      };
      on.addEventListener("change", () => { box.hidden = !on.checked; merge(); if (on.checked) to.focus(); });
      [to, msg].forEach((i) => i.addEventListener("input", merge));
      const m = notes.value.match(/(?:🎁|💝|🐣) GIFT(?: for ([^:]*))?(?:: "(.*)")?$/u);
      if (m) { on.checked = true; box.hidden = false; to.value = m[1] || ""; msg.value = m[2] || ""; }
    }

    // home page: seasonal touches + treats section
    const hero = $(".hero");
    if (hero) {
      const eb = $(".hero .eyebrow"); if (eb) eb.innerHTML = S.eyebrow;
      const st = $(".hero .stamp"); if (st) st.textContent = S.stamp;
      const sec = document.createElement("section");
      sec.className = "section fx-section"; sec.id = S.id;
      sec.innerHTML = `<div class="wrap">
        <h2 class="center">${S.h2}</h2>
        <p class="center muted" style="max-width:620px;margin:6px auto 22px">${S.intro}</p>
        <div class="fx-cards">${S.cards.join("")}</div></div>`;
      hero.insertAdjacentElement("afterend", sec);
    }
  }

  function festiveOn() { return !!seasonNow(); }
  function celebrate(key) {
    const season = seasonNow();
    if (!season || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (key) { if (store.get("baf_fx_done_" + key, 0)) return; store.set("baf_fx_done_" + key, 1); }
    const box = document.createElement("div"); box.className = "fx-confetti"; box.setAttribute("aria-hidden", "true");
    const cols = season === "val" ? ["#e2335a", "#ff7aa2", "#b3123f", "#ffc2d4", "#f2b53a", "#fff"] : season === "easter" ? ["#f7d34a", "#b98ce0", "#7fd3a8", "#f7a8c4", "#8cc8f2", "#fff"] : ["#e23b3b", "#2fbf5a", "#f2b53a", "#3fa7ff", "#ff7ad9", "#fff"];
    box.innerHTML = Array.from({ length: 70 }, (_, i) => season === "val" && i % 3 === 0
      ? `<i class="h" style="left:${(i * 37) % 100}%;color:${cols[i % cols.length]};--x:${((i * 53) % 120) - 60}px;--r:${((i * 47) % 90) - 45}deg;--t:${2.4 + (i % 5) * 0.35}s;--dl:${(i % 10) * 0.06}s">♥</i>`
      : `<i${season === "easter" && i % 3 === 1 ? ' class="egg"' : ""} style="left:${(i * 37) % 100}%;background:${cols[i % cols.length]};--x:${((i * 53) % 120) - 60}px;--r:${(i * 47) % 720}deg;--t:${2.2 + (i % 5) * 0.35}s;--dl:${(i % 10) * 0.06}s"></i>`).join("");
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 5000);
  }

  /* ---------- public API ---------- */
  window.BAF = { celebrate, festiveOn, showInstall, $, $$, esc, money, store, waLink, telLink, Cart, productCard, productMedia, bindProductOpeners, openProduct, toast, copyText, api, wake, jumpToHash, dayMonthYear, focusField, config: C, products: P };

  document.addEventListener("DOMContentLoaded", () => {
    renderLayout();
    try { festive(); } catch (e) { /* decoration only */ }
    if (iosSafari) maybeOfferInstall();
    $$("[data-install]").forEach((el) => el.addEventListener("click", (e) => { e.preventDefault(); showInstall(true); }));
    // Fill any [data-cfg] placeholders with config values (phone numbers, etc.)
    $$("[data-cfg]").forEach((el) => {
      const v = el.dataset.cfg.split(".").reduce((o, k) => (o ? o[k] : ""), C);
      el.textContent = v;
    });
    $$("[data-wa]").forEach((el) => (el.href = waLink(el.dataset.wa)));
    $$("[data-products]").forEach((el) => {
      const filter = el.dataset.products;
      const list = filter === "featured" ? P.filter((p) => p.featured) : P.filter((p) => p.category === filter);
      el.innerHTML = list.map(productCard).join("");
    });
    bindProductOpeners();
    jumpToHash();
    const q = new URLSearchParams(location.search).get("product");
    if (q) openProduct(q);
  });
})();
