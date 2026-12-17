(function () {
  const S = window.DioreaStore;
  const $ = (id) => document.getElementById(id);
  const cart = {};
  let products = [];
  let activeProduct = null, activeColor = "", activeFilter = "all", requestType = "devis";
  const variantsOf = (p) => (Array.isArray(p.variants) ? p.variants.filter((v) => v && v.name) : []);
  // Panier : une ligne par produit ET par couleur (clé « id|couleur »)
  const keyOf = (id, color) => id + "|" + (color || "");
  const splitKey = (k) => { const i = k.indexOf("|"); return { id: k.slice(0, i), color: k.slice(i + 1) }; };
  const label = (name, color) => name + (color ? " — " + color : "");

  const byId = (id) => products.find((p) => p.id === id);
  const visible = () => products.filter((p) => p.visible !== false);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function icons() { if (window.lucide) lucide.createIcons(); }

  function show(view) {
    document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== view + "-view"));
    document.querySelectorAll("[data-nav]").forEach((b) => b.classList.toggle("on", b.dataset.nav === view));
    $("mobile-menu").hidden = true;
    $("menu-toggle").setAttribute("aria-expanded", "false");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- Réseaux sociaux ---------- */
  let settings = {};
  async function loadSettings() {
    try { settings = await S.getSettings(); } catch (e) { console.warn(e); }
    renderSocial();
  }
  async function loadProducts() {
    try { products = await S.getProducts(); }
    catch (e) { console.warn(e); products = S.DEFAULT_PRODUCTS; }
    renderProducts(); updateCart();
  }
  function renderSocial() {
    const s = settings;
    const links = [];
    if (s.tiktok) links.push({ icon: "music-2", label: "TikTok", href: "https://www.tiktok.com/@" + s.tiktok.replace(/^@/, "") });
    if (s.instagram) links.push({ icon: "instagram", label: "Instagram", href: "https://www.instagram.com/" + s.instagram.replace(/^@/, "") });
    if (s.whatsapp) links.push({ icon: "message-circle", label: "WhatsApp", href: "https://wa.me/" + s.whatsapp.replace(/\D/g, "") });
    if (s.email) links.push({ icon: "mail", label: "E-mail", href: "mailto:" + s.email });

    const strip = $("social-strip");
    strip.replaceChildren();
    links.forEach((l) => {
      const a = el("a");
      a.href = l.href; a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = `<i data-lucide="${l.icon}" width="16"></i>`;
      a.append(" " + l.label);
      strip.append(a);
    });
    const contact = el("button", null);
    contact.innerHTML = '<span><i data-lucide="send" width="16"></i> Demande de devis</span>';
    contact.onclick = () => openQuote();
    strip.append(contact);

    const tk = (s.tiktok || "").replace(/^@/, "");
    const tkBox = document.querySelector(".dk-tk");
    if (tkBox) {
      tkBox.hidden = !tk;
      if (tk) {
        $("tk-name").textContent = "@" + tk;
        $("tk-handle").href = $("tk-videos").href = "https://www.tiktok.com/@" + tk;
      }
    }
    const wa = $("wa-float");
    if (wa) {
      wa.hidden = !s.whatsapp;
      if (s.whatsapp) wa.href = "https://wa.me/" + s.whatsapp.replace(/\D/g, "") + "?text=" + encodeURIComponent("Bonjour DIOREA GROUP, je souhaite passer une commande.");
    }

    const foot = $("footer-links");
    foot.querySelectorAll("a").forEach((a) => a.remove());
    links.forEach((l) => {
      const a = el("a", null, l.label);
      a.href = l.href; a.target = "_blank"; a.rel = "noopener";
      foot.append(a);
    });
    icons();
  }

  /* ---------- Catalogue ---------- */
  /* Accueil : 4 créations, en priorité celles qui ont une vraie photo (envoyée depuis le tableau de bord) */
  const isRealPhoto = (src) => !!src && (src.includes("/storage/v1/object/public/") || src.startsWith("data:"));
  function renderFeatured() {
    const box = $("featured");
    if (!box) return;
    const list = visible().filter((p) => p.image);
    const real = list.filter((p) => isRealPhoto(p.image))
      .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
    const pick = real.concat(list.filter((p) => !real.includes(p))).slice(0, 4);
    box.replaceChildren();
    pick.forEach((p) => {
      const b = el("button", "dk-card");
      b.type = "button";
      const im = el("span", "dk-card-im");
      const img = el("img"); img.loading = "lazy"; img.src = p.image; img.alt = p.alt || p.name;
      const badge = el("span", "dk-badge" + (p.mode === "direct" ? "" : " q"), p.mode === "direct" ? "Achat direct" : "Sur devis");
      im.append(img, badge);
      const bd = el("span", "dk-card-bd");
      bd.append(el("b", null, p.name.trim()), el("small", null, p.mode === "direct" ? S.money(p.price) : "Sur devis"), colorDots(p), el("span", "dk-see", "Voir le produit →"));
      b.append(im, bd);
      b.onclick = () => openProduct(p.id);
      box.append(b);
    });
  }

  function renderProducts() {
    renderFeatured();
    const grid = $("products");
    grid.replaceChildren();
    visible().forEach((p) => {
      const art = el("article", "product-card");
      art.dataset.product = p.id;
      const btn = el("button", "block w-full text-left");
      const img = el("img");
      img.loading = "lazy"; img.src = p.image || ""; img.alt = p.alt || p.name;
      const body = el("div", "product-body");
      body.append(
        el("span", "eyebrow", `${S.CATEGORIES[p.category] || p.category} · ${p.mode === "direct" ? S.money(p.price) : "SUR DEVIS"}`),
        el("h3", null, p.name),
        el("p", "muted text-sm", p.tagline || ""),
        colorDots(p),
        el("span", "product-action inline-block", "Découvrir le produit ↗")
      );
      btn.append(img, body);
      btn.onclick = () => openProduct(p.id);
      art.append(btn);
      grid.append(art);
    });
    updateResults();
  }

  function colorDots(p) {
    const vs = variantsOf(p), d = el("div", "dots");
    if (!vs.length) return d;
    vs.slice(0, 8).forEach((v) => { const dot = el("span"); dot.style.background = v.hex || "#888"; dot.title = v.name; d.append(dot); });
    if (vs.length > 8) d.append(el("small", "muted text-xs", "+" + (vs.length - 8)));
    d.setAttribute("aria-label", vs.length + " couleurs : " + vs.map((v) => v.name).join(", "));
    return d;
  }

  function setFilter(category) {
    activeFilter = category;
    $("catalog-heading").textContent = category === "all" ? "Toutes les créations" : S.CATEGORIES[category];
    $("catalog-description").textContent = category === "all"
      ? "Explorez nos univers et nos créations."
      : S.CATEGORY_DESCRIPTIONS[category];
    document.querySelectorAll(".filter").forEach((b) => b.classList.toggle("active", b.dataset.filter === category));
    updateResults();
  }
  function filterCatalog(category = "all") {
    $("catalog-search").value = "";
    setFilter(category);
    show("catalog");
  }
  function updateResults() {
    const term = $("catalog-search").value.trim().toLocaleLowerCase("fr");
    let count = 0;
    $("products").querySelectorAll(".product-card").forEach((card) => {
      const p = byId(card.dataset.product);
      const ok = p && (activeFilter === "all" || p.category === activeFilter) &&
        `${p.name} ${p.description} ${p.tagline} ${S.CATEGORIES[p.category]}`.toLocaleLowerCase("fr").includes(term);
      card.hidden = !ok;
      if (ok) count++;
    });
    $("no-results").hidden = count > 0;
  }

  /* ---------- Fiche produit ---------- */
  function openProduct(id) {
    const p = byId(id);
    if (!p) return;
    activeProduct = id;
    renderGallery(p);
    $("detail-category").textContent = (S.CATEGORIES[p.category] || "") + " / " + (p.mode === "direct" ? "ACHAT DIRECT" : "SUR DEVIS");
    $("detail-title").textContent = p.name;
    $("detail-description").textContent = p.description;
    $("detail-options").textContent = p.options;
    $("detail-price").hidden = p.mode !== "direct";
    $("detail-price").textContent = p.mode === "direct" ? S.money(p.price) : "";
    $("detail-action").textContent = p.mode === "direct" ? "Ajouter au panier" : "Demander un devis";
    $("detail-feedback").textContent = "";
    show("detail");
  }

  function renderGallery(p) {
    const vs = variantsOf(p), gal = $("detail-gallery");
    const slides = vs.length ? vs.map((v) => ({ src: v.image || p.image, alt: p.name + " — " + v.name }))
                             : [{ src: p.image, alt: p.alt || p.name }];
    gal.replaceChildren(...slides.map((sl) => { const i = el("img"); i.src = sl.src || ""; i.alt = sl.alt; return i; }));
    gal.scrollLeft = 0;
    $("gal-prev").hidden = $("gal-next").hidden = slides.length < 2;
    const sw = $("detail-colors");
    sw.replaceChildren();
    $("detail-colors-wrap").hidden = !vs.length;
    vs.forEach((v, i) => {
      const b = el("button", "swatch"); b.type = "button";
      b.setAttribute("role", "radio"); b.setAttribute("aria-label", v.name); b.title = v.name;
      const dot = el("span"); dot.style.background = v.hex || "#888"; b.append(dot);
      b.onclick = () => { selectColor(i); goSlide(i); };
      sw.append(b);
    });
    selectColor(0);
  }
  function selectColor(i) {
    const vs = variantsOf(byId(activeProduct) || {});
    activeColor = vs[i] ? vs[i].name : "";
    $("detail-color-name").textContent = activeColor;
    $("detail-colors").querySelectorAll(".swatch").forEach((b, j) => b.setAttribute("aria-checked", String(j === i)));
  }
  const slideIndex = () => { const g = $("detail-gallery"); return Math.round(g.scrollLeft / (g.clientWidth || 1)); };
  function goSlide(i) {
    const g = $("detail-gallery"), n = g.children.length;
    if (!n) return;
    i = (i + n) % n;
    g.scrollTo({ left: i * g.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  /* ---------- Panier ---------- */
  function updateCart() {
    Object.keys(cart).forEach((k) => { const p = byId(splitKey(k).id); if (!p || p.mode !== "direct") delete cart[k]; });
    const totalCount = Object.values(cart).reduce((a, b) => a + b, 0);
    $("cart-count").textContent = totalCount;
    $("cart-count").hidden = totalCount === 0;
    const wrap = $("cart-items");
    wrap.replaceChildren();
    let total = 0;
    Object.entries(cart).forEach(([key, quantity]) => {
      const { id, color } = splitKey(key), p = byId(id);
      total += p.price * quantity;
      const row = el("div", "cart-row");
      const left = el("div");
      left.append(el("h2", "serif text-xl", p.name), el("p", "muted text-sm mt-1", (color ? "Couleur : " + color + " · " : "") + S.money(p.price) + " / pièce"));
      const right = el("div", "flex items-center gap-5 flex-wrap");
      const qty = el("div", "qty");
      const minus = el("button", null, "−"); minus.type = "button"; minus.setAttribute("aria-label", "Diminuer la quantité de " + p.name);
      const plus = el("button", null, "+"); plus.type = "button"; plus.setAttribute("aria-label", "Augmenter la quantité de " + p.name);
      minus.onclick = () => { if (cart[key] > 1) cart[key]--; else delete cart[key]; updateCart(); };
      plus.onclick = () => { if (cart[key] < 99) cart[key]++; updateCart(); };
      qty.append(minus, el("span", null, quantity), plus);
      const remove = el("button", "muted underline text-sm", "Supprimer");
      remove.type = "button"; remove.onclick = () => { delete cart[key]; updateCart(); };
      right.append(qty, remove);
      row.append(left, right);
      wrap.append(row);
    });
    $("cart-empty").hidden = totalCount > 0;
    $("cart-summary").hidden = totalCount === 0;
    $("cart-total").textContent = S.money(total);
    return total;
  }

  /* ---------- Devis / commande ---------- */
  function openQuote(type = "devis", product = "") {
    requestType = type;
    $("quote-form").reset();
    $("request-product").value = product;
    $("request-message").textContent = "";
    $("whatsapp-follow").hidden = true;
    show("quote");
  }

  async function submitRequest(event) {
    event.preventDefault();
    const f = event.currentTarget;
    const v = (n) => f.elements[n].value.trim();
    const reference = v("reference");
    const record = {
      type: requestType,
      name: v("name"), email: v("email"), phone: v("phone"),
      product: v("product"), quantity: v("quantity"),
      description: v("description") + (reference ? "\nRéférence : " + reference : ""),
      customization: v("customization"),
    };
    if (requestType === "commande") {
      record.items = Object.entries(cart).map(([k, q]) => { const { id, color } = splitKey(k); return { id, name: label(byId(id).name, color), color, price: byId(id).price, quantity: q }; });
      record.total = record.items.reduce((a, i) => a + i.price * i.quantity, 0);
    }
    let saved;
    const btn = $("submit-request");
    btn.disabled = true; $("request-message").textContent = "Envoi en cours…";
    try { saved = await S.addRequest(record); }
    catch (e) { console.warn(e); $("request-message").textContent = "Impossible d’envoyer la demande. Vérifiez votre connexion et réessayez."; btn.disabled = false; return; }
    btn.disabled = false;

    $("request-message").textContent = "Merci ! Votre demande a bien été enregistrée (réf. " + saved.id + ").";
    const s = settings;
    if (s.whatsapp) {
      const text = `Bonjour DIOREA GROUP, voici ma demande (${saved.id}) :\n` +
        `Type : ${record.type}\nNom : ${record.name}\nProduit : ${record.product}\n` +
        (record.quantity ? `Quantité : ${record.quantity}\n` : "") +
        `Besoin : ${record.description}` + (record.customization ? `\nPersonnalisation : ${record.customization}` : "");
      const a = $("whatsapp-follow");
      a.href = "https://wa.me/" + s.whatsapp.replace(/\D/g, "") + "?text=" + encodeURIComponent(text);
      a.hidden = false;
    }
    f.reset();
    if (requestType === "commande") { Object.keys(cart).forEach((id) => delete cart[id]); updateCart(); }
  }

  /* ---------- Initialisation ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    $("year").textContent = new Date().getFullYear();
    renderSocial();
    loadSettings();
    loadProducts();
    icons();

    document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
      const t = b.dataset.go;
      if (t === "catalog") filterCatalog();
      else if (t === "quote") openQuote();
      else show(t);
    }));
    document.querySelectorAll("[data-category]").forEach((b) => b.addEventListener("click", () => filterCatalog(b.dataset.category)));
    document.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => setFilter(b.dataset.filter)));
    $("catalog-search").addEventListener("input", updateResults);
    const searchCatalog = (term) => {
      filterCatalog();
      $("catalog-search").value = term || "";
      updateResults();
      setTimeout(() => $("catalog-search").focus(), 350);
    };
    document.querySelectorAll("[data-search]").forEach((b) => b.addEventListener("click", () => searchCatalog("")));
    const hs = $("home-search");
    if (hs) hs.addEventListener("submit", (e) => { e.preventDefault(); searchCatalog($("home-search-input").value.trim()); });
    document.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => {
      show("home");
      setTimeout(() => { const t = $(b.dataset.goto); if (t) t.scrollIntoView({ behavior: "smooth", block: "center" }); }, 60);
    }));
    $("menu-toggle").addEventListener("click", () => {
      const m = $("mobile-menu"); m.hidden = !m.hidden;
      $("menu-toggle").setAttribute("aria-expanded", String(!m.hidden));
    });
    $("detail-action").addEventListener("click", () => {
      const p = byId(activeProduct);
      if (!p) return;
      if (p.mode !== "direct") { openQuote("devis", label(p.name, activeColor)); return; }
      const k = keyOf(p.id, activeColor);
      cart[k] = (cart[k] || 0) + 1;
      updateCart();
      $("detail-feedback").textContent = "Article ajouté au panier.";
    });
    $("checkout-button").addEventListener("click", () => {
      const summary = Object.entries(cart).map(([k, q]) => { const { id, color } = splitKey(k); return `${label(byId(id).name, color)} × ${q}`; }).join(", ");
      const total = updateCart();
      openQuote("commande", summary);
      $("request-quantity").value = String(Object.values(cart).reduce((a, b) => a + b, 0));
      $("request-description").value = "Demande de commande du panier. Total estimé : " + S.money(total) + ".";
    });
    $("quote-form").addEventListener("submit", submitRequest);
    $("gal-prev").addEventListener("click", () => goSlide(slideIndex() - 1));
    $("gal-next").addEventListener("click", () => goSlide(slideIndex() + 1));
    $("detail-gallery").addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); goSlide(slideIndex() - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); goSlide(slideIndex() + 1); }
    });
    // Faire glisser la photo change aussi la couleur sélectionnée
    let scrollT;
    $("detail-gallery").addEventListener("scroll", () => {
      clearTimeout(scrollT);
      scrollT = setTimeout(() => { if (variantsOf(byId(activeProduct) || {}).length) selectColor(slideIndex()); }, 80);
    });

    // Mise à jour en direct si le tableau de bord modifie les produits ou réglages
    window.addEventListener("diorea:change", (e) => {
      if (e.detail.key.includes("products")) loadProducts();
      if (e.detail.key.includes("settings")) loadSettings();
    });
  });
})();
