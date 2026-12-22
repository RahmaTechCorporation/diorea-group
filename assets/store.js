/* DIOREA GROUP — stockage partagé entre le site et le tableau de bord.
   Les données sont enregistrées dans le navigateur (localStorage).
   Pour recevoir les demandes de tous les visiteurs, branchez un backend
   (voir README.md). */
(function () {
  /* Rayons de la boutique (champ « category » des produits) */
  const CATEGORIES = {
    textile: "Textile",
    objets: "Objets et cadeaux",
    papier: "Cartes et étiquettes",
    event: "Sachets événement",
    goodies: "Goodies entreprise",
    bijoux: "Bijoux et montres",
  };
  /* Texte sans accents ni majuscules, pour chercher et classer */
  const plat = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  /* Les produits créés avant les rayons gardent leur ancienne catégorie : on déduit le rayon du nom */
  function rayonOf(p) {
    if (Object.prototype.hasOwnProperty.call(CATEGORIES, p.category)) return p.category;
    const n = plat(p.name);
    if (/polo|casquette|tote?.?bag|t-?shirt|veste|tablier/.test(n)) return "textile";
    if (/bijou|montre|manchette|bracelet|collier|bague/.test(n)) return "bijoux";
    if (/carte|etiquette|papeterie|flyer|affiche/.test(n)) return "papier";
    if (/sachet|packaging|pochette/.test(n)) return "event";
    return /goodie/.test(n) ? "goodies" : "objets";
  }
  /* Un produit peut aussi apparaître dans « Goodies entreprise » */
  function rayonsOf(p) {
    const r = rayonOf(p), g = r === "textile" || /gourde|thermo|tasse|mug|porte.?cle|stylo|carnet|carte.? de visite/.test(plat(p.name));
    return g && r !== "goodies" ? [r, "goodies"] : [r];
  }
  /* Photos d'exemple (banque d'images) : le produit reste masqué du site jusqu'à sa vraie photo */
  const isSample = (p) => !p.image || p.image.includes("images.pexels.com");
  /* Prix utilisable : un achat direct sous 100 FCFA est presque sûrement une erreur de saisie */
  const prixDe = (p) => (p.mode === "direct" && p.price >= 100 ? p.price : 0);

  const DEFAULT_PRODUCTS = [
    { id: "cartes", name: "Cartes & supports imprimés", category: "impression", mode: "quote", price: 0, tagline: "Votre identité, sur papier.", description: "Une proposition de supports imprimés à adapter à votre identité et à vos usages.", options: "Format, papier, finition et quantité à préciser lors de la demande.", image: "https://images.pexels.com/photos/8489947/pexels-photo-8489947.jpeg", alt: "Carte de visite vierge sur une pierre sombre", visible: true },
    { id: "tote", name: "Tote bag personnalisé", category: "personnalisation", mode: "quote", price: 0, tagline: "Un support à votre image.", description: "Un support textile à imaginer pour un événement, une marque ou un cadeau.", options: "Visuel, couleur, emplacement et quantité à préciser.", image: "https://images.pexels.com/photos/4068320/pexels-photo-4068320.jpeg", alt: "Tote bag noir minimaliste tenu à la main", visible: true },
    { id: "montre", name: "Montre de sélection", category: "accessoires", mode: "direct", price: 45000, tagline: "Une élégance discrète.", description: "Une présentation illustrative d’un accessoire au style sobre et contemporain.", options: "Modèle et disponibilité à confirmer avant toute commande.", image: "https://images.pexels.com/photos/19810831/pexels-photo-19810831.jpeg", alt: "Montre à cadran noir et détails rose doré sur fond sombre", visible: true },
    { id: "bouteille", name: "Bouteilles personnalisées", category: "personnalisation", mode: "quote", price: 0, tagline: "Le détail qui signe l’événement.", description: "Des bouteilles et étiquettes pensées pour vos événements et votre identité.", options: "Contenance, visuel, couleur et quantité à préciser.", image: "https://images.pexels.com/photos/39204553/pexels-photo-39204553.jpeg", alt: "Bouteilles d’eau personnalisées sur une table de mariage", visible: true },
    { id: "packaging", name: "Packaging sur mesure", category: "branding", mode: "quote", price: 0, tagline: "Une première impression soignée.", description: "Une présentation de solutions de conditionnement et d’identité visuelle.", options: "Support, dimensions, finition et quantité à préciser.", image: "https://images.pexels.com/photos/5556285/pexels-photo-5556285.jpeg", alt: "Sac cadeau noir avec papier de soie blanc", visible: true },
    { id: "manchette", name: "Boutons de manchette", category: "accessoires", mode: "quote", price: 0, tagline: "Le soin du détail.", description: "Une piste élégante pour une sélection d’accessoires.", options: "Modèle et disponibilité à confirmer.", image: "https://images.pexels.com/photos/39076769/pexels-photo-39076769.jpeg", alt: "Boutons de manchette argentés sur une surface sombre texturée", visible: true },
    { id: "toile", name: "Toiles & tableaux", category: "impression", mode: "quote", price: 0, tagline: "Vos images, mises en scène.", description: "Une façon de mettre vos images et créations en valeur.", options: "Dimensions, support et finition à préciser.", image: "https://images.pexels.com/photos/3705931/pexels-photo-3705931.jpeg", alt: "Composition abstraite aux nuances sombres et claires", visible: true },
    { id: "invitation", name: "Papeterie événementielle", category: "branding", mode: "quote", price: 0, tagline: "Des instants à annoncer avec soin.", description: "Des supports pour accompagner un mariage ou un événement.", options: "Texte, format, papier et quantité à préciser.", image: "https://images.pexels.com/photos/13106764/pexels-photo-13106764.jpeg", alt: "Invitation de mariage avec enveloppe noire et sceau de cire", visible: true },
  ];

  const DEFAULT_SETTINGS = {
    whatsapp: "221709362524", // indicatif pays, sans + ni espaces
    tiktok: "dior_designer", // nom du compte TikTok, sans @
    instagram: "",     // ex. diorea.group
    email: "",         // ex. contact@diorea.com
    pin: "1234",       // code d'accès au tableau de bord (à changer)
  };

  const emit = (key) => window.dispatchEvent(new CustomEvent("diorea:change", { detail: { key } }));
  const uid = (prefix) => prefix + "-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

  /* Réduit une photo (1200 px max, JPEG) avant de l'enregistrer */
  function compressImage(file, max = 1200, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error("image"))), "image/jpeg", quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
      img.src = url;
    });
  }
  const blobToDataUrl = (blob) => new Promise((res, rej) => {
    const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob);
  });

  /* ================= Mode local (navigateur) ================= */
  const KEYS = { products: "diorea.products.v1", requests: "diorea.requests.v1", settings: "diorea.settings.v1" };
  function read(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : structuredClone(fallback); }
    catch (e) { return structuredClone(fallback); }
  }
  function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); emit(key); }

  const local = {
    remote: false,
    async getProducts() { return read(KEYS.products, DEFAULT_PRODUCTS); },
    async saveProduct(p) {
      const list = read(KEYS.products, DEFAULT_PRODUCTS);
      const i = list.findIndex((x) => x.id === p.id);
      if (i >= 0) list[i] = p; else list.push(p);
      write(KEYS.products, list);
    },
    async deleteProduct(id) { write(KEYS.products, read(KEYS.products, DEFAULT_PRODUCTS).filter((x) => x.id !== id)); },
    async replaceProducts(list) { write(KEYS.products, list); },
    async getRequests() { return read(KEYS.requests, []); },
    async getRequest(id) { return read(KEYS.requests, []).find((r) => r.id === id); },
    async addRequest(record) {
      const full = { id: uid("REQ"), status: "nouveau", created_at: new Date().toISOString(), ...record };
      const list = read(KEYS.requests, []); list.unshift(full); write(KEYS.requests, list);
      return full;
    },
    async updateRequest(id, patch) { write(KEYS.requests, read(KEYS.requests, []).map((r) => (r.id === id ? { ...r, ...patch } : r))); },
    async deleteRequest(id) { write(KEYS.requests, read(KEYS.requests, []).filter((r) => r.id !== id)); },
    async replaceRequests(list) { write(KEYS.requests, list); },
    async getSettings() { return { ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) }; },
    async saveSettings(s) { write(KEYS.settings, s); },
    async uploadImage(file) { return blobToDataUrl(await compressImage(file)); },
    // Connexion par code (mode local uniquement)
    async isLoggedIn() { return sessionStorage.getItem("diorea.auth") === "1"; },
    async login(_email, pin) {
      const ok = pin === (await local.getSettings()).pin;
      if (ok) sessionStorage.setItem("diorea.auth", "1");
      return ok ? null : "Code incorrect.";
    },
    async logout() { sessionStorage.removeItem("diorea.auth"); },
  };
  window.addEventListener("storage", (e) => { if (Object.values(KEYS).includes(e.key)) emit(e.key); });

  /* ================= Mode en ligne (Supabase) ================= */
  const cfg = window.DIOREA_CONFIG || {};
  const sb = cfg.supabaseUrl && cfg.supabaseKey && window.supabase
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey) : null;

  const check = ({ data, error }) => {
    if (!error) return data;
    if (/variants/.test(error.message)) throw new Error("la base n’a pas encore la colonne des couleurs : exécutez supabase/add-colors.sql dans Supabase");
    throw new Error(error.message);
  };
  const PRODUCT_COLS = ["id", "name", "category", "mode", "price", "tagline", "description", "options", "image", "alt", "visible", "position", "variants"];
  const pick = (o, cols) => Object.fromEntries(cols.filter((c) => c in o).map((c) => [c, o[c]]));

  const remote = sb && {
    remote: true,
    async getProducts() { return check(await sb.from("products").select("*").order("position").order("created_at")); },
    async saveProduct(p) {
      const row = pick({ ...p, price: Number(p.price) || 0 }, PRODUCT_COLS);
      check(await sb.from("products").upsert(row)); emit("products");
    },
    async deleteProduct(id) { check(await sb.from("products").delete().eq("id", id)); emit("products"); },
    async replaceProducts(list) {
      check(await sb.from("products").upsert(list.map((p, i) => pick({ position: i, ...p }, PRODUCT_COLS)))); emit("products");
    },
    // La liste ne charge pas « items » (il peut contenir les logos des clients) ; complet = sauvegarde
    async getRequests(complet) {
      const cols = complet ? "*" : "id,type,status,name,email,phone,product,quantity,description,customization,total,notes,created_at";
      return check(await sb.from("requests").select(cols).order("created_at", { ascending: false }));
    },
    async getRequest(id) { return check(await sb.from("requests").select("*").eq("id", id))[0]; },
    async addRequest(record) {
      // Le visiteur ne peut pas relire la table : l'identifiant est créé ici
      const full = { id: uid("REQ"), ...record };
      check(await sb.from("requests").insert(full));
      return full;
    },
    async updateRequest(id, patch) { check(await sb.from("requests").update(patch).eq("id", id)); emit("requests"); },
    async deleteRequest(id) { check(await sb.from("requests").delete().eq("id", id)); emit("requests"); },
    async replaceRequests(list) { check(await sb.from("requests").upsert(list)); emit("requests"); },
    async getSettings() {
      const rows = check(await sb.from("settings").select("tiktok,instagram,whatsapp,email").eq("id", 1));
      return { ...DEFAULT_SETTINGS, pin: "", ...(rows[0] || {}) };
    },
    async saveSettings(s) {
      check(await sb.from("settings").upsert({ id: 1, tiktok: s.tiktok, instagram: s.instagram, whatsapp: s.whatsapp, email: s.email }));
      emit("settings");
    },
    async uploadImage(file) {
      const blob = await compressImage(file);
      const path = "produits/" + uid("img").toLowerCase() + ".jpg";
      check(await sb.storage.from("photos").upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" }));
      return sb.storage.from("photos").getPublicUrl(path).data.publicUrl;
    },
    async isLoggedIn() { return !!(await sb.auth.getSession()).data.session; },
    async login(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      return error ? "E-mail ou mot de passe incorrect." : null;
    },
    async logout() { await sb.auth.signOut(); },
  };

  window.DioreaStore = {
    CATEGORIES,
    plat, rayonOf, rayonsOf, isSample, prixDe,
    // Base configurée mais injoignable : ne jamais faire croire qu’une commande est partie
    offline: !!(cfg.supabaseUrl && cfg.supabaseKey && !remote),
    DEFAULT_PRODUCTS,
    money: (n) => new Intl.NumberFormat("fr-FR").format(n || 0) + " FCFA",
    uid,
    ...(remote || local),
  };
})();
