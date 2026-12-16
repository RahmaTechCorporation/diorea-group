(function () {
  const S = window.DioreaStore;
  const $ = (id) => document.getElementById(id);
  const cart = {};
  let products = [];
  let activeProduct = null, activeFilter = "all", requestType = "devis";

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
  function renderProducts() {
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
        el("span", "product-action inline-block", "Découvrir le produit ↗")
      );
      btn.append(img, body);
      btn.onclick = () => openProduct(p.id);
      art.append(btn);
      grid.append(art);
    });
    updateResults();
  }

  function setFilter(category) {
    activeFilter = category;
    $("catalog-heading").textContent = category === "all" ? "Toutes les créations" : S.CATEGORIES[category];
    $("catalog-description").textContent = category === "all"
      ? "Explorez nos univers. Visuels et références présentés à titre d’exemple."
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
    document.querySelectorAll(".product-card").forEach((card) => {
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
    $("detail-image").src = p.image || "";
    $("detail-image").alt = p.alt || p.name;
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

  /* ---------- Panier ---------- */
  function updateCart() {
    Object.keys(cart).forEach((id) => { if (!byId(id) || byId(id).mode !== "direct") delete cart[id]; });
    const totalCount = Object.values(cart).reduce((a, b) => a + b, 0);
    $("cart-count").textContent = totalCount;
    $("cart-count").hidden = totalCount === 0;
    const wrap = $("cart-items");
    wrap.replaceChildren();
    let total = 0;
    Object.entries(cart).forEach(([id, quantity]) => {
      const p = byId(id);
      total += p.price * quantity;
      const row = el("div", "cart-row");
      const left = el("div");
      left.append(el("h2", "serif text-xl", p.name), el("p", "muted text-sm mt-1", S.money(p.price) + " / pièce"));
      const right = el("div", "flex items-center gap-5 flex-wrap");
      const qty = el("div", "qty");
      const minus = el("button", null, "−"); minus.type = "button"; minus.setAttribute("aria-label", "Diminuer la quantité de " + p.name);
      const plus = el("button", null, "+"); plus.type = "button"; plus.setAttribute("aria-label", "Augmenter la quantité de " + p.name);
      minus.onclick = () => { if (cart[id] > 1) cart[id]--; else delete cart[id]; updateCart(); };
      plus.onclick = () => { if (cart[id] < 99) cart[id]++; updateCart(); };
      qty.append(minus, el("span", null, quantity), plus);
      const remove = el("button", "muted underline text-sm", "Supprimer");
      remove.type = "button"; remove.onclick = () => { delete cart[id]; updateCart(); };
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
      record.items = Object.entries(cart).map(([id, q]) => ({ id, name: byId(id).name, price: byId(id).price, quantity: q }));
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
    $("menu-toggle").addEventListener("click", () => {
      const m = $("mobile-menu"); m.hidden = !m.hidden;
      $("menu-toggle").setAttribute("aria-expanded", String(!m.hidden));
    });
    $("detail-action").addEventListener("click", () => {
      const p = byId(activeProduct);
      if (!p) return;
      if (p.mode !== "direct") { openQuote("devis", p.name); return; }
      cart[p.id] = (cart[p.id] || 0) + 1;
      updateCart();
      $("detail-feedback").textContent = "Article ajouté au panier.";
    });
    $("checkout-button").addEventListener("click", () => {
      const summary = Object.entries(cart).map(([id, q]) => `${byId(id).name} × ${q}`).join(", ");
      const total = updateCart();
      openQuote("commande", summary);
      $("request-quantity").value = String(Object.values(cart).reduce((a, b) => a + b, 0));
      $("request-description").value = "Demande de commande du panier. Total estimé : " + S.money(total) + ".";
    });
    $("quote-form").addEventListener("submit", submitRequest);

    // Mise à jour en direct si le tableau de bord modifie les produits ou réglages
    window.addEventListener("diorea:change", (e) => {
      if (e.detail.key.includes("products")) loadProducts();
      if (e.detail.key.includes("settings")) loadSettings();
    });
  });
})();
