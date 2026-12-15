/* DIOREA GROUP — stockage partagé entre le site et le tableau de bord.
   Les données sont enregistrées dans le navigateur (localStorage).
   Pour recevoir les demandes de tous les visiteurs, branchez un backend
   (voir README.md). */
(function () {
  const KEYS = {
    products: "diorea.products.v1",
    requests: "diorea.requests.v1",
    settings: "diorea.settings.v1",
  };

  const CATEGORIES = {
    impression: "Impression",
    personnalisation: "Personnalisation",
    accessoires: "Accessoires",
    branding: "Branding & événementiel",
  };

  const CATEGORY_DESCRIPTIONS = {
    impression: "Supports imprimés, étiquettes, papeterie et toiles : des formats à imaginer selon votre projet.",
    personnalisation: "Bouteilles, tote bags, pochettes et objets : explorez les possibilités sur mesure.",
    accessoires: "Montres, bijoux et détails de style, présentés dans un univers sobre et raffiné.",
    branding: "Identité, packaging, cadeaux et événements : donnez une forme singulière à votre message.",
  };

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
    whatsapp: "",      // ex. 221770000000 (indicatif pays, sans + ni espaces)
    tiktok: "dior_designer", // nom du compte TikTok, sans @
    instagram: "",     // ex. diorea.group
    email: "",         // ex. contact@diorea.com
    pin: "1234",       // code d'accès au tableau de bord (à changer)
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch (e) {
      return structuredClone(fallback);
    }
  }
  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("diorea:change", { detail: { key } }));
  }
  function uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  window.DioreaStore = {
    CATEGORIES,
    CATEGORY_DESCRIPTIONS,
    money: (n) => new Intl.NumberFormat("fr-FR").format(n || 0) + " FCFA",
    uid,

    getProducts: () => read(KEYS.products, DEFAULT_PRODUCTS),
    saveProducts: (list) => write(KEYS.products, list),
    resetProducts: () => write(KEYS.products, DEFAULT_PRODUCTS),

    getRequests: () => read(KEYS.requests, []),
    saveRequests: (list) => write(KEYS.requests, list),
    addRequest(record) {
      const list = read(KEYS.requests, []);
      const full = { id: uid("REQ"), status: "nouveau", created_at: new Date().toISOString(), ...record };
      list.unshift(full);
      write(KEYS.requests, list);
      return full;
    },

    getSettings: () => ({ ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) }),
    saveSettings: (s) => write(KEYS.settings, s),
  };

  // Synchronise les onglets ouverts (site + tableau de bord)
  window.addEventListener("storage", (e) => {
    if (Object.values(KEYS).includes(e.key)) {
      window.dispatchEvent(new CustomEvent("diorea:change", { detail: { key: e.key } }));
    }
  });
})();
