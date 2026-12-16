(function () {
  const S = window.DioreaStore;
  const $ = (id) => document.getElementById(id);
  const STATUS = { nouveau: "Nouveau", en_cours: "En cours", traite: "Traité", annule: "Annulé" };
  const AUTH_KEY = "diorea.auth";
  let currentTab = "overview";

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const icons = () => window.lucide && lucide.createIcons();
  const fmtDate = (iso) => new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2200);
  }
  function pill(cls, text) { return el("span", "pill " + cls, text); }

  /* ---------- Connexion ---------- */
  function checkAuth() {
    const ok = sessionStorage.getItem(AUTH_KEY) === "1";
    $("login").hidden = ok; $("app").hidden = !ok;
    if (ok) renderAll();
  }
  $("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if ($("login-pin").value === S.getSettings().pin) { sessionStorage.setItem(AUTH_KEY, "1"); checkAuth(); }
    else $("login-error").textContent = "Code incorrect.";
  });
  $("logout").addEventListener("click", () => { sessionStorage.removeItem(AUTH_KEY); location.reload(); });

  /* ---------- Onglets ---------- */
  function goTab(tab) {
    currentTab = tab;
    document.querySelectorAll(".side .tab[data-tab]").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    document.querySelectorAll(".tab-view").forEach((s) => (s.hidden = s.id !== "tab-" + tab));
    window.scrollTo(0, 0);
  }
  document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => goTab(b.dataset.tab)));
  document.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => goTab(b.dataset.goto)));

  /* ---------- Vue d'ensemble ---------- */
  function renderOverview() {
    const reqs = S.getRequests(), prods = S.getProducts();
    const newCount = reqs.filter((r) => r.status === "nouveau").length;
    const orders = reqs.filter((r) => r.type === "commande");
    const weekAgo = Date.now() - 7 * 864e5;
    $("kpi-total").textContent = reqs.length;
    $("kpi-total-s").textContent = reqs.filter((r) => new Date(r.created_at) > weekAgo).length + " cette semaine";
    $("kpi-new").textContent = newCount;
    $("kpi-orders").textContent = orders.length;
    $("kpi-orders-s").textContent = S.money(orders.filter((o) => o.status !== "annule").reduce((a, o) => a + (o.total || 0), 0)) + " estimés";
    $("kpi-products").textContent = prods.filter((p) => p.visible !== false).length;
    $("kpi-products-s").textContent = prods.length + " au total";
    $("badge-new").textContent = newCount; $("badge-new").hidden = newCount === 0;

    // Graphique : 14 derniers jours
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      days.push({ d, n: 0 });
    }
    reqs.forEach((r) => {
      const t = new Date(r.created_at); t.setHours(0, 0, 0, 0);
      const day = days.find((x) => x.d.getTime() === t.getTime());
      if (day) day.n++;
    });
    const max = Math.max(1, ...days.map((x) => x.n));
    const chart = $("chart-days"); chart.replaceChildren();
    days.forEach((x) => {
      const col = el("div", "flex-1 flex flex-col justify-end items-center h-full");
      col.title = x.d.toLocaleDateString("fr-FR") + " : " + x.n + " demande(s)";
      if (x.n) col.append(el("span", "text-[10px] muted mb-1", x.n));
      const bar = el("div", "w-full rounded-t-md");
      bar.style.height = Math.max(3, (x.n / max) * 85) + "%";
      bar.style.background = x.n ? "linear-gradient(180deg,#e9dfd2,#68483a)" : "#ffffff12";
      col.append(bar); chart.append(col);
    });
    $("chart-days-labels").replaceChildren(
      el("span", null, days[0].d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })),
      el("span", null, "Aujourd’hui")
    );

    // Top produits
    const counts = {};
    reqs.forEach((r) => {
      const names = r.items ? r.items.map((i) => i.name) : [r.product || "—"];
      names.forEach((n) => (counts[n] = (counts[n] || 0) + 1));
    });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const tp = $("chart-products"); tp.replaceChildren();
    if (!top.length) tp.append(el("p", "muted text-sm py-6", "Pas encore de données."));
    const tmax = Math.max(1, ...top.map((t) => t[1]));
    top.forEach(([name, n]) => {
      const row = el("div", "bar-row");
      const label = el("span", "truncate", name); label.title = name;
      const track = el("div", "bar-track"), fill = el("div", "bar-fill");
      fill.style.width = (n / tmax) * 100 + "%"; track.append(fill);
      row.append(label, track, el("span", "muted text-right", n));
      tp.append(row);
    });

    // Dernières demandes
    const recent = $("recent"); recent.replaceChildren();
    if (!reqs.length) recent.append(el("p", "muted text-sm py-4", "Aucune demande pour l’instant. Elles apparaîtront ici dès qu’un client remplira le formulaire du site."));
    reqs.slice(0, 5).forEach((r) => {
      const row = el("button", "w-full flex justify-between items-center gap-3 py-3 border-b line text-left hover:bg-white/5 px-2 rounded");
      const left = el("div");
      left.append(el("p", "font-semibold text-sm", r.name), el("p", "muted text-xs", (r.product || "").slice(0, 70)));
      const right = el("div", "flex gap-2 items-center shrink-0");
      right.append(el("span", "muted text-xs", fmtDate(r.created_at)), pill(r.status, STATUS[r.status]));
      row.append(left, right); row.onclick = () => openRequest(r.id);
      recent.append(row);
    });
  }

  /* ---------- Demandes ---------- */
  function filteredRequests() {
    const q = $("req-search").value.trim().toLowerCase(), t = $("req-type").value, s = $("req-status").value;
    return S.getRequests().filter((r) =>
      (!t || r.type === t) && (!s || r.status === s) &&
      `${r.name} ${r.email} ${r.phone} ${r.product} ${r.id}`.toLowerCase().includes(q));
  }
  function renderRequests() {
    const list = filteredRequests(), body = $("req-rows");
    body.replaceChildren();
    list.forEach((r) => {
      const tr = el("tr", "clickable");
      const client = el("td"); client.append(el("div", "font-semibold", r.name), el("div", "muted text-xs", r.email));
      const type = el("td"); type.append(pill(r.type, r.type === "commande" ? "Commande" : "Devis"));
      const status = el("td"); status.append(pill(r.status, STATUS[r.status]));
      const prod = el("td", null, (r.product || "").slice(0, 60));
      tr.append(el("td", "muted", fmtDate(r.created_at)), client, prod, type, status, el("td", null, r.total ? S.money(r.total) : "—"));
      tr.onclick = () => openRequest(r.id);
      body.append(tr);
    });
    $("req-empty").hidden = list.length > 0;
  }
  ["req-search", "req-type", "req-status"].forEach((id) => $(id).addEventListener("input", renderRequests));

  function updateRequest(id, patch) {
    const list = S.getRequests().map((r) => (r.id === id ? { ...r, ...patch } : r));
    S.saveRequests(list);
  }

  function openDrawer(build) {
    const d = $("drawer"); d.replaceChildren(); build(d);
    $("drawer-bg").hidden = false; icons();
  }
  function closeDrawer() { $("drawer-bg").hidden = true; }
  $("drawer-bg").addEventListener("click", (e) => { if (e.target.id === "drawer-bg") closeDrawer(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

  function openRequest(id) {
    const r = S.getRequests().find((x) => x.id === id);
    if (!r) return;
    openDrawer((d) => {
      const head = el("div", "flex justify-between items-start mb-4");
      const h = el("div"); h.append(el("p", "eyebrow", r.type === "commande" ? "COMMANDE" : "DEMANDE DE DEVIS"), el("h2", "serif text-3xl mt-2", r.name));
      const x = el("button", "iconbtn"); x.innerHTML = '<i data-lucide="x" width="18"></i>'; x.onclick = closeDrawer; x.setAttribute("aria-label", "Fermer");
      head.append(h, x); d.append(head);
      d.append(el("p", "muted text-xs mb-4", "Réf. " + r.id + " · " + new Date(r.created_at).toLocaleString("fr-FR")));

      const st = el("div", "mb-5"); st.append(el("label", "label", "Statut"));
      const sel = el("select", "field");
      Object.entries(STATUS).forEach(([k, v]) => { const o = el("option", null, v); o.value = k; sel.append(o); });
      sel.value = r.status;
      sel.onchange = () => { updateRequest(r.id, { status: sel.value }); toast("Statut mis à jour"); };
      st.append(sel); d.append(st);

      const actions = el("div", "flex flex-wrap gap-2 mb-2");
      const phone = (r.phone || "").replace(/\D/g, "");
      if (phone) {
        const wa = el("a", "secondary !py-2 !min-h-0"); wa.href = "https://wa.me/" + phone + "?text=" + encodeURIComponent("Bonjour " + r.name + ", merci pour votre demande chez DIOREA GROUP ("+ (r.product||"") +"). ");
        wa.target = "_blank"; wa.innerHTML = '<i data-lucide="message-circle" width="15"></i> WhatsApp'; actions.append(wa);
      }
      if (r.email) {
        const m = el("a", "secondary !py-2 !min-h-0"); m.href = "mailto:" + r.email + "?subject=" + encodeURIComponent("Votre demande DIOREA GROUP — " + r.id);
        m.innerHTML = '<i data-lucide="mail" width="15"></i> E-mail'; actions.append(m);
      }
      d.append(actions);

      const dl = el("dl", "dl");
      const add = (k, v) => { if (v) { dl.append(el("dt", null, k), el("dd", null, v)); } };
      add("E-mail", r.email); add("Téléphone", r.phone); add("Produit / service", r.product); add("Quantité", r.quantity);
      if (r.items) add("Articles", r.items.map((i) => `${i.name} × ${i.quantity} — ${S.money(i.price * i.quantity)}`).join("\n") + "\nTotal : " + S.money(r.total));
      add("Besoin", r.description); add("Personnalisation", r.customization);
      d.append(dl);

      const notesWrap = el("div", "mt-6"); notesWrap.append(el("label", "label", "Notes internes"));
      const notes = el("textarea", "field min-h-24"); notes.value = r.notes || "";
      notes.onchange = () => { updateRequest(r.id, { notes: notes.value }); toast("Note enregistrée"); };
      notesWrap.append(notes); d.append(notesWrap);

      const del = el("button", "text-sm text-red-300 underline mt-8", "Supprimer cette demande");
      del.onclick = () => { if (confirm("Supprimer définitivement cette demande ?")) { S.saveRequests(S.getRequests().filter((x) => x.id !== r.id)); closeDrawer(); toast("Demande supprimée"); } };
      d.append(del);
    });
  }

  $("export-csv").addEventListener("click", () => {
    const rows = filteredRequests();
    const cols = ["id", "created_at", "type", "status", "name", "email", "phone", "product", "quantity", "total", "description", "customization", "notes"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = "﻿" + cols.join(";") + "\n" + rows.map((r) => cols.map((c) => esc(r[c])).join(";")).join("\n");
    download("demandes-diorea.csv", csv, "text/csv");
  });

  /* ---------- Produits ---------- */
  function renderProducts() {
    const body = $("prod-rows"); body.replaceChildren();
    S.getProducts().forEach((p) => {
      const tr = el("tr");
      const imgTd = el("td"); const img = el("img", "thumb-sm"); img.src = p.image || ""; img.alt = ""; imgTd.append(img);
      const vis = el("td"); const chk = el("input"); chk.type = "checkbox"; chk.checked = p.visible !== false; chk.className = "w-4 h-4 accent-[#b5a493]";
      chk.setAttribute("aria-label", "Visible sur le site : " + p.name);
      chk.onchange = () => { saveProduct({ ...p, visible: chk.checked }); toast(chk.checked ? "Produit affiché" : "Produit masqué"); };
      vis.append(chk);
      const act = el("td"); const edit = el("button", "underline text-[#e9dfd2]", "Modifier"); edit.onclick = () => openProductEditor(p.id); act.append(edit);
      tr.append(imgTd, el("td", "font-semibold", p.name), el("td", null, S.CATEGORIES[p.category]),
        el("td", null, p.mode === "direct" ? "Achat direct" : "Sur devis"), el("td", null, p.mode === "direct" ? S.money(p.price) : "—"), vis, act);
      body.append(tr);
    });
  }
  function saveProduct(p) {
    const list = S.getProducts();
    const i = list.findIndex((x) => x.id === p.id);
    if (i >= 0) list[i] = p; else list.push(p);
    S.saveProducts(list);
  }

  /* Réduit la photo (1200 px max, JPEG) pour qu'elle tienne dans le navigateur */
  function compressImage(f, max = 1200, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(f), img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
      img.src = url;
    });
  }

  function openProductEditor(id) {
    const existing = S.getProducts().find((p) => p.id === id);
    const p = existing || { id: S.uid("prod"), name: "", category: "impression", mode: "quote", price: 0, tagline: "", description: "", options: "", image: "", alt: "", visible: true };
    openDrawer((d) => {
      const head = el("div", "flex justify-between items-start mb-6");
      head.append(el("h2", "serif text-3xl", existing ? "Modifier le produit" : "Nouveau produit"));
      const x = el("button", "iconbtn"); x.innerHTML = '<i data-lucide="x" width="18"></i>'; x.onclick = closeDrawer; x.setAttribute("aria-label", "Fermer");
      head.append(x); d.append(head);

      const form = el("form", "grid gap-4");
      const field = (key, label, type = "text", opts) => {
        const w = el("div"); const l = el("label", "label", label); l.htmlFor = "pf-" + key;
        let input;
        if (type === "select") { input = el("select", "field"); opts.forEach(([v, t]) => { const o = el("option", null, t); o.value = v; input.append(o); }); }
        else if (type === "textarea") input = el("textarea", "field min-h-20");
        else { input = el("input", "field"); input.type = type; }
        input.id = "pf-" + key; input.name = key; input.value = p[key] ?? "";
        w.append(l, input); form.append(w); return input;
      };
      const name = field("name", "Nom *"); name.required = true; name.maxLength = 120;
      field("category", "Catégorie", "select", Object.entries(S.CATEGORIES));
      const mode = field("mode", "Mode de vente", "select", [["quote", "Sur devis"], ["direct", "Achat direct (avec prix)"]]);
      const price = field("price", "Prix (FCFA)", "number"); price.min = 0; price.step = 1;
      field("tagline", "Accroche courte");
      field("description", "Description", "textarea");
      field("options", "Caractéristiques & options", "textarea");
      // Image : depuis l'ordinateur / le téléphone, ou par lien
      const imgWrap = el("div"); imgWrap.append(el("span", "label", "Photo du produit"));
      const image = el("input"); image.type = "hidden"; image.name = "image"; image.value = p.image || "";
      const preview = el("img", "w-full rounded-xl aspect-[4/3] object-cover bg-[#332822]"); preview.alt = "Aperçu de la photo"; preview.src = p.image || "";
      const pick = el("label", "secondary w-full mt-3 cursor-pointer");
      pick.innerHTML = '<i data-lucide="image-plus" width="16"></i> Choisir une photo sur mon appareil';
      const file = el("input"); file.type = "file"; file.accept = "image/*"; file.hidden = true; pick.append(file);
      const imgMsg = el("p", "muted text-xs mt-2");
      const link = el("input", "field mt-3"); link.placeholder = "… ou collez un lien / images/nom.jpg";
      link.value = (p.image || "").startsWith("data:") ? "" : (p.image || "");
      link.oninput = () => { image.value = link.value.trim(); preview.src = image.value; imgMsg.textContent = ""; };
      file.onchange = async () => {
        const f = file.files[0]; if (!f) return;
        imgMsg.textContent = "Préparation de la photo…";
        try {
          image.value = await compressImage(f);
          preview.src = image.value; link.value = "";
          imgMsg.textContent = "Photo importée (" + Math.round(image.value.length * 0.75 / 1024) + " Ko) : « " + f.name + " ».";
        } catch (e) { imgMsg.textContent = "Impossible de lire cette image. Essayez un JPG ou un PNG."; }
        file.value = "";
      };
      imgWrap.append(image, preview, pick, imgMsg, link);
      form.append(imgWrap);
      field("alt", "Description de l’image (accessibilité)");
      const syncPrice = () => { price.disabled = mode.value !== "direct"; };
      mode.onchange = syncPrice; syncPrice();

      const msg = el("p", "text-sm text-red-300");
      const save = el("button", "primary", "Enregistrer"); save.type = "submit";
      form.append(msg, save);
      form.onsubmit = (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        const pr = Number(price.value);
        if (data.mode === "direct" && !(pr > 0)) { msg.textContent = "Indiquez un prix positif pour l’achat direct."; return; }
        try { saveProduct({ ...p, ...data, price: data.mode === "direct" ? pr : 0 }); }
        catch (err) { msg.textContent = "Mémoire du navigateur pleine : supprimez des photos ou utilisez des images plus légères."; return; }
        closeDrawer(); toast("Produit enregistré");
      };
      d.append(form);

      if (existing) {
        const del = el("button", "text-sm text-red-300 underline mt-8", "Supprimer ce produit");
        del.onclick = () => { if (confirm("Supprimer « " + p.name + " » ?")) { S.saveProducts(S.getProducts().filter((x) => x.id !== p.id)); closeDrawer(); toast("Produit supprimé"); } };
        d.append(del);
      }
    });
  }
  $("add-product").addEventListener("click", () => openProductEditor(null));
  $("reset-products").addEventListener("click", () => {
    if (confirm("Remplacer tous les produits par ceux d’origine ?")) { S.resetProducts(); toast("Produits restaurés"); }
  });

  /* ---------- Réglages ---------- */
  function renderSettings() {
    const s = S.getSettings();
    $("set-tiktok").value = s.tiktok; $("set-instagram").value = s.instagram;
    $("set-whatsapp").value = s.whatsapp; $("set-email").value = s.email; $("set-pin").value = s.pin;
  }
  $("settings-form").addEventListener("submit", (e) => {
    e.preventDefault();
    S.saveSettings({
      tiktok: $("set-tiktok").value.trim().replace(/^@/, ""),
      instagram: $("set-instagram").value.trim().replace(/^@/, ""),
      whatsapp: $("set-whatsapp").value.replace(/\D/g, ""),
      email: $("set-email").value.trim(),
      pin: $("set-pin").value.trim(),
    });
    toast("Réglages enregistrés");
  });

  function download(name, content, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = name; a.click(); URL.revokeObjectURL(a.href);
  }
  $("backup-export").addEventListener("click", () => {
    const data = { products: S.getProducts(), requests: S.getRequests(), settings: S.getSettings(), exported_at: new Date().toISOString() };
    download("diorea-sauvegarde.json", JSON.stringify(data, null, 2), "application/json");
  });
  $("backup-import").addEventListener("change", async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.products) || !Array.isArray(data.requests)) throw new Error();
      if (!confirm("Remplacer les données actuelles par cette sauvegarde ?")) return;
      S.saveProducts(data.products); S.saveRequests(data.requests);
      if (data.settings) S.saveSettings(data.settings);
      toast("Sauvegarde importée");
    } catch { toast("Fichier invalide"); }
    e.target.value = "";
  });

  /* ---------- Rendu global ---------- */
  function renderAll() { renderOverview(); renderRequests(); renderProducts(); renderSettings(); icons(); }
  window.addEventListener("diorea:change", () => { if (!$("app").hidden) { renderOverview(); renderRequests(); renderProducts(); icons(); } });

  document.addEventListener("DOMContentLoaded", () => { icons(); checkAuth(); });
})();
