/* DIOREA GROUP — aperçu de personnalisation, partagé par le site et le tableau de bord.
   Chaque support : photo vierge (images/atelier/), cadrage, puis zone d'impression en pixels
   de la photo : centre x/y, largeur l, hauteur t, inclinaison r, couleurs possibles e. */
(function () {
  const SUP = {
    tapis: { n: "Tapis", mot: /tapis/, w: 1097, h: 1200, v: "100 250 997 872", x: 640, y: 692, l: 640, t: 170, r: -22, e: ["or", "choco", "bord"] },
    tasse: { n: "Tasse", mot: /tasse|mug/, w: 960, h: 1200, v: "0 400 868 760", x: 512, y: 745, l: 310, t: 190, r: 0, e: ["choco", "bord", "or"] },
    thermos: { n: "Thermos", mot: /thermo/, w: 1097, h: 1200, v: "0 60 1097 1020", x: 575, y: 620, l: 215, t: 330, r: 0, e: ["or", "blanc"] },
    casquette: { n: "Casquette", mot: /casquette/, w: 1200, h: 1200, v: "80 0 895 783", x: 535, y: 345, l: 400, t: 190, r: 3, e: ["blanc", "or"] },
    tote: { n: "Tote bag", mot: /tote?.?bag/, w: 901, h: 1200, v: "0 330 901 788", x: 470, y: 775, l: 270, t: 270, r: 0, e: ["choco", "bord", "or"] },
  };
  const ENC = {
    or: ["Or", "url(#g-or)", "linear-gradient(#f8dfa6,#b57c2c)"],
    blanc: ["Blanc", "#f7f3ee", "#f7f3ee"],
    choco: ["Chocolat", "#3a1808", "#3a1808"],
    bord: ["Bordeaux", "#7a1530", "#7a1530"],
  };
  const STY = {
    script: ["Manuscrit", '"Great Vibes",cursive', 400],
    elegant: ["Élégant", '"Playfair Display",serif', 600],
    net: ["Moderne", '"DM Sans",sans-serif', 700],
    sport: ["Sport", "Anton,sans-serif", 400],
  };
  const a = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const imageSure = (s) => typeof s === "string" && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s);

  /* Une commande vient d'un visiteur : on ne garde que des valeurs connues */
  function valider(v) {
    if (!v || !a(SUP, v.sup) || !a(STY, v.sty) || !a(ENC, v.enc)) return null;
    return { sup: v.sup, sty: v.sty, enc: v.enc, im: imageSure(v.im) ? v.im : "" };
  }
  const photo = (sup) => "images/atelier/" + sup + ".jpg?v=1";
  function vue(sup) {
    const s = SUP[sup];
    return `<svg viewBox="${s.v}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="${photo(sup)}" width="${s.w}" height="${s.h}"/><g class="pose"><image class="visuel" preserveAspectRatio="xMidYMid meet"/><text class="mot" text-anchor="middle" dominant-baseline="central"></text></g></svg>`;
  }
  /* Pose le texte t et/ou l'image v.im sur le support (l'élément doit être affiché pour être mesuré) */
  function poser(g, v, t, largeur) {
    const s = SUP[v.sup], m = g.querySelector(".mot"), i = g.querySelector(".visuel"), l = largeur || s.l;
    g.setAttribute("transform", `translate(${s.x} ${s.y}) rotate(${s.r})`);
    const hl = v.im ? s.t * (t ? 0.62 : 1) : 0, ht = s.t - hl;
    if (v.im) {
      i.setAttribute("href", v.im); i.setAttribute("x", -l / 2); i.setAttribute("width", l);
      i.setAttribute("y", -s.t / 2); i.setAttribute("height", hl);
    }
    i.style.display = v.im ? "" : "none";
    m.textContent = t;
    // Or plus soutenu sur les supports clairs
    m.setAttribute("fill", v.enc === "or" && s.e.includes("choco") ? "url(#g-or2)" : ENC[v.enc][1]);
    m.setAttribute("y", v.im ? s.t / 2 - ht / 2 : 0);
    m.style.fontFamily = STY[v.sty][1]; m.style.fontWeight = STY[v.sty][2]; m.style.fontSize = "100px";
    if (t) {
      const w = m.getComputedTextLength() || t.length * 48;
      m.style.fontSize = Math.min((100 * l) / w, ht * (v.sty === "script" ? 1.05 : 0.8)) + "px";
    }
  }
  document.body.insertAdjacentHTML("afterbegin", '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="g-or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8dfa6"/><stop offset=".5" stop-color="#d9a552"/><stop offset="1" stop-color="#b57c2c"/></linearGradient><linearGradient id="g-or2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cf9726"/><stop offset=".5" stop-color="#a8700f"/><stop offset="1" stop-color="#875506"/></linearGradient></defs></svg>');
  window.DioreaAtelier = { SUP, ENC, STY, valider, photo, vue, poser };
})();
