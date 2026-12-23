/* DIOREA GROUP — site public : ouverture, atelier de personnalisation, boutique, commandes */
(function () {
const S = window.DioreaStore, { SUP, ENC, STY, photo, vue, poser: poseDans, valider } = window.DioreaAtelier;
const $ = (i) => document.getElementById(i), plat = S.plat;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const fcfa = (n) => n.toLocaleString("fr-FR").replace(/\s/g, "\u00a0") + "\u00a0FCFA";
const calme = matchMedia("(prefers-reduced-motion:reduce)").matches;
const rejouer = (e, c) => { e.classList.remove(c); void e.getBoundingClientRect(); e.classList.add(c); };
const nomDe = (p) => p.name.trim().replace(/\s*\.$/, "");
const prixTxt = (p) => (S.prixDe(p) ? fcfa(S.prixDe(p)) : p.mode === "direct" ? "Prix à confirmer" : "Sur devis");
const couleurs = (p) => (Array.isArray(p.variants) ? p.variants.filter((v) => v && v.name) : []);
const teinte = (h) => (/^#[0-9a-f]{3,8}$/i.test(h || "") ? h : "#888");
const trait = (d, t) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const UNIVERS = {
  impression: ["01 / L’ATELIER", "Impression", "Des supports imprimés pour donner vie à vos idées.", '<path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8"/><path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z"/><path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1"/>'],
  personnalisation: ["02 / SUR MESURE", "Personnalisation", "Des créations uniques, pensées selon vos envies.", '<path d="M15.707 21.293a1 1 0 0 1-1.414 0l-1.586-1.586a1 1 0 0 1 0-1.414l5.586-5.586a1 1 0 0 1 1.414 0l1.586 1.586a1 1 0 0 1 0 1.414z"/><path d="m18 13-1.375-6.874a1 1 0 0 0-.746-.776L3.235 2.028a1 1 0 0 0-1.207 1.207L5.35 15.879a1 1 0 0 0 .776.746L13 18"/><path d="m2.3 2.3 7.286 7.286"/><circle cx="11" cy="11" r="2"/>'],
  accessoires: ["03 / LA SÉLECTION", "Accessoires", "Des pièces et des objets qui affirment votre style.", '<path d="M12 10v2.2l1.6 1"/><path d="m16.13 7.66-.81-4.05a2 2 0 0 0-2-1.61h-2.68a2 2 0 0 0-2 1.61l-.78 4.05"/><path d="m7.88 16.36.8 4a2 2 0 0 0 2 1.61h2.72a2 2 0 0 0 2-1.61l.81-4.05"/><circle cx="12" cy="12" r="6"/>'],
  branding: ["04 / VOTRE IMAGE", "Branding & événementiel", "Des solutions personnalisées pour votre marque et vos événements.", '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/>'],
};

/* Dans quels univers ranger un produit, d'après son rayon et son nom */
function univers(p) {
  const n = plat(p.name), r = S.rayonsOf(p), u = new Set();
  if (r.includes("textile") || r.includes("papier") || /tasse|mug|gourde|coque|toile|affiche/.test(n)) u.add("impression");
  if (r.includes("textile") || r.includes("objets")) u.add("personnalisation");
  if (r.includes("bijoux") || /casquette|tote?.?bag|coque|portefeuille|porte.?cle|pochette/.test(n)) u.add("accessoires");
  if (r.includes("goodies") || r.includes("event") || r.includes("papier")) u.add("branding");
  return u;
}

let produits = [], charge = false, reglages = {}, besoin = "", rayon = "", mot = "", logo = "";
let E = { sup: "tapis", texte: "Aminata", sty: "script", enc: "or", art: [] };
try {
  const o = JSON.parse(localStorage.getItem("diorea-selection"));
  if (o && valider({ ...o, im: "" })) E = { ...E, ...o, texte: String(o.texte || "").slice(0, 26), art: Array.isArray(o.art) ? o.art : [] };
} catch (e) { /* stockage indisponible */ }
const garder = () => { try { localStorage.setItem("diorea-selection", JSON.stringify(E)); } catch (e) { /* plein ou bloqué */ } };
const par = (id) => produits.find((p) => p.id === id);
const duSup = (s) => produits.find((p) => SUP[s].mot.test(plat(p.name)));
/* Une fois le catalogue chargé, seuls les objets réellement vendus sont proposés */
const supports = () => { const l = Object.keys(SUP).filter((k) => duSup(k)); return l.length ? l : Object.keys(SUP); };
const wa = (t) => "https://wa.me/" + String(reglages.whatsapp || "221709362524").replace(/\D/g, "") + (t ? "?text=" + encodeURIComponent(t) : "");

/* ---------- Atelier ---------- */
function atelier() {
  if (!supports().includes(E.sup)) E.sup = supports()[0];
  const s = SUP[E.sup], p = duSup(E.sup);
  if (!s.e.includes(E.enc)) E.enc = s.e[0];
  $("objets").innerHTML = supports().map((k) => `<button type="button" data-k="${k}" aria-pressed="${k === E.sup}"><span style="background-image:url(${photo(k)});background-position:center"></span>${SUP[k].n}</button>`).join("");
  $("styles").innerHTML = Object.entries(STY).map(([k, o]) => `<button type="button" data-k="${k}" aria-pressed="${k === E.sty}" style='font-family:${o[1]};font-weight:${o[2]}'>${o[0]}</button>`).join("");
  $("encres").innerHTML = s.e.map((k) => `<button type="button" data-k="${k}" aria-pressed="${k === E.enc}" aria-label="${ENC[k][0]}" title="${ENC[k][0]}" style="background:${ENC[k][2]}"></button>`).join("");
  $("prix").textContent = p ? prixTxt(p) : "";
  $("ajout").disabled = !p;
  $("scene").setAttribute("viewBox", s.v);
  const f = $("fond"); f.setAttribute("width", s.w); f.setAttribute("height", s.h); f.setAttribute("href", photo(E.sup));
  poser(); garder();
}
function poser() {
  const t = E.texte.trim();
  $("sc-t").textContent = `${SUP[E.sup].n} avec le texte « ${t} »`;
  poseDans($("pose"), { ...E, im: logo }, t);
}
const choix = (id, cle) => $(id).addEventListener("click", (e) => {
  const b = e.target.closest("[data-k]"); if (!b) return;
  E[cle] = b.dataset.k; atelier(); rejouer($("pose").querySelector(".mot"), "ecrit");
  $(id).querySelector(`[data-k=${b.dataset.k}]`)?.focus();
});
choix("objets", "sup"); choix("styles", "sty"); choix("encres", "enc");
$("texte").value = E.texte;
$("texte").addEventListener("input", (e) => { E.texte = e.target.value; poser(); garder(); });

/* L'image du client est réduite puis jointe à la commande */
function reduire(img) {
  const k = Math.min(1, 480 / Math.max(img.width, img.height)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  const x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height);
  const webp = c.toDataURL("image/webp", 0.82);
  if (webp.startsWith("data:image/webp")) return webp;
  // Safari : JPEG si l'image est opaque, PNG pour garder un fond transparent
  const d = x.getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return c.toDataURL("image/png");
  return c.toDataURL("image/jpeg", 0.82);
}
$("logo-f").addEventListener("change", (e) => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  const u = URL.createObjectURL(f), i = new Image();
  i.onload = () => { logo = reduire(i); URL.revokeObjectURL(u); $("logo-x").hidden = false; $("fich-t").textContent = "Changer d’image"; poser(); };
  i.onerror = () => { URL.revokeObjectURL(u); $("fich-t").textContent = "Image illisible, essayez une autre"; };
  i.src = u;
});
$("logo-x").addEventListener("click", () => { logo = ""; $("logo-x").hidden = true; $("fich-t").textContent = "Ajouter mon logo ou ma photo"; poser(); });
$("ajout").addEventListener("click", () => {
  const p = duSup(E.sup); if (!p) return;
  ajouter({ id: p.id, q: 1, c: "", t: E.texte.trim(), s: [STY[E.sty][0], ENC[E.enc][0], logo ? "avec image" : ""].filter(Boolean).join(", "), v: { sup: E.sup, sty: E.sty, enc: E.enc, im: logo } });
});

/* ---------- Boutique ---------- */
function boutique() {
  $("besoins").innerHTML = Object.entries(UNIVERS).map(([k, [num, nom, txt, ic]]) =>
    `<button type="button" data-k="${k}" aria-pressed="${k === besoin}"><span class="u-ic">${trait(ic, 24)}</span><span class="u-tx"><small>${num}</small><strong>${esc(nom)}</strong><span>${txt}</span></span><span class="u-fl">${trait('<path d="M7 7h10v10"/><path d="M7 17 17 7"/>', 20)}</span></button>`).join("");
  // Un rayon apparaît dès qu'il contient un produit
  const r = Object.entries(S.CATEGORIES).filter(([k]) => produits.some((p) => S.rayonsOf(p).includes(k)));
  $("rayons").innerHTML = r.length ? [["", "Tout"], ...r].map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="${k === rayon}">${esc(n)}</button>`).join("") : "";
  lister();
}
const cle = (s) => plat(s).replace(/s\b/g, "");
function lister() {
  if (!charge) return;
  const l = produits.filter((p) => (!besoin || univers(p).has(besoin)) && (!rayon || S.rayonsOf(p).includes(rayon)) &&
    cle([p.name, p.tagline, p.description, ...S.rayonsOf(p).map((k) => S.CATEGORIES[k])].join(" ")).includes(cle(mot.trim())));
  $("rien").hidden = !!l.length;
  $("rien").textContent = produits.length ? "Aucun produit trouvé. Essayez un autre mot ou un autre rayon." : "Le catalogue ne s’affiche pas pour le moment. Écrivez-nous sur WhatsApp.";
  $("grille").innerHTML = l.map((p) => `<button type="button" class="carte" data-k="${esc(p.id)}"><div><img src="${esc(p.image)}" alt="${esc(p.alt || "")}" loading="lazy"></div><h3>${esc(nomDe(p))}</h3><p>${prixTxt(p)}</p>${couleurs(p).length ? `<span class="points" aria-label="${couleurs(p).length} couleurs">${couleurs(p).slice(0, 8).map((c) => `<span style="background:${teinte(c.hex)}"></span>`).join("")}</span>` : ""}</button>`).join("") +
    '<button type="button" class="carte plus" data-devis><span><b>Une autre envie ?</b>Cartes de visite, étiquettes, sachets, goodies, bijoux, montres, boutons de manchette.</span><span class="btn or">Demander un devis</span></button>';
}
$("besoins").addEventListener("click", (e) => {
  const b = e.target.closest("[data-k]"); if (!b) return;
  const k = b.dataset.k; besoin = besoin === k ? "" : k; boutique();
  $("besoins").querySelector(`[data-k=${k}]`).focus({ preventScroll: true });
  if (besoin) document.querySelector(".outils").scrollIntoView({ behavior: calme ? "auto" : "smooth" });
  if (!calme) [...$("grille").children].forEach((c, i) => { c.style.setProperty("--i", i % 5); c.classList.add("monte"); });
});
$("rayons").addEventListener("click", (e) => {
  const b = e.target.closest("[data-k]"); if (!b) return;
  rayon = b.dataset.k; const x = $("rayons").scrollLeft; boutique(); $("rayons").scrollLeft = x;
  $("rayons").querySelector(`[data-k="${rayon}"]`).focus({ preventScroll: true });
});
$("cherche").addEventListener("input", (e) => { mot = e.target.value; lister(); });
$("grille").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) fiche(par(b.dataset.k)); });

/* ---------- Fiche produit ---------- */
function fiche(p) {
  let q = 1, avec = true, ci = 0;
  const d = $("produit"), cs = couleurs(p), libre = S.rayonOf(p) === "bijoux", sup = Object.keys(SUP).find((k) => SUP[k].mot.test(plat(p.name)));
  const vues = cs.length ? cs.map((c) => ({ src: c.image || p.image, alt: nomDe(p) + ", " + c.name })) : [{ src: p.image, alt: p.alt || nomDe(p) }];
  const opts = String(p.options || "").split("\n").map((o) => o.trim()).filter(Boolean);
  d.innerHTML = `<button class="fermer" type="button" data-fermer aria-label="Fermer">×</button><div class="fiche">
  <div class="gal" style="padding:0;display:block"><div id="f-g"${cs.length > 1 ? ' tabindex="0" role="group" aria-label="Photos par couleur"' : ""}>${vues.map((v) => `<img src="${esc(v.src)}" alt="${esc(v.alt)}">`).join("")}</div>${cs.length > 1 ? '<button type="button" class="av" data-pas="-1" aria-label="Couleur précédente">‹</button><button type="button" class="ap" data-pas="1" aria-label="Couleur suivante">›</button>' : ""}</div>
  <div><h2>${esc(nomDe(p))}</h2><b style="font-size:20px">${prixTxt(p)}</b><p style="white-space:pre-line">${esc(String(p.description || "").trim())}</p>${opts.length ? `<ul>${opts.map((o) => `<li>${esc(o)}</li>`).join("")}</ul>` : ""}
  ${cs.length ? `<div>Couleur : <b id="f-cn"></b><div class="teintes" role="radiogroup" aria-label="Choisir une couleur">${cs.map((c, i) => `<button type="button" role="radio" data-c="${i}" aria-label="${esc(c.name)}" title="${esc(c.name)}" style="background:${teinte(c.hex)}"></button>`).join("")}</div></div>` : ""}
  ${libre ? '<div class="rayons" role="group" aria-label="Personnalisation"><button type="button" data-l="1" aria-pressed="true">Avec personnalisation</button><button type="button" data-l="" aria-pressed="false">Sans personnalisation</button></div>' : ""}
  <div id="f-z"><label for="f-t">Texte à inscrire (facultatif)</label><input class="champ" id="f-t" maxlength="60" autocomplete="off"></div>
  <div class="act"><span class="qte"><button type="button" data-q="-1" aria-label="Moins">−</button><span id="f-q">1</span><button type="button" data-q="1" aria-label="Plus">+</button></span><button type="button" class="btn plein" id="f-a">Ajouter</button></div>
  ${sup ? '<button type="button" class="btn trait" id="f-e">Voir mon texte sur l’objet</button>' : ""}</div></div>`;
  const g = $("f-g");
  const couleur = (i) => { ci = i; if (!cs.length) return; $("f-cn").textContent = cs[i].name; d.querySelectorAll("[data-c]").forEach((b, n) => b.setAttribute("aria-checked", n === i)); };
  const aller = (i) => { i = (i + vues.length) % vues.length; couleur(i); g.scrollTo({ left: i * g.clientWidth, behavior: calme ? "auto" : "smooth" }); };
  couleur(0);
  d.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => aller(+b.dataset.c)));
  d.querySelectorAll("[data-pas]").forEach((b) => (b.onclick = () => aller(ci + +b.dataset.pas)));
  g.onkeydown = (e) => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s && cs.length > 1) { e.preventDefault(); aller(ci + s); } };
  let tg; g.onscroll = () => { clearTimeout(tg); tg = setTimeout(() => couleur(Math.min(vues.length - 1, Math.round(g.scrollLeft / (g.clientWidth || 1)))), 120); };
  d.querySelectorAll("[data-q]").forEach((b) => (b.onclick = () => { q = Math.min(999, Math.max(1, q + +b.dataset.q)); $("f-q").textContent = q; }));
  d.querySelectorAll("[data-l]").forEach((b) => (b.onclick = () => { avec = !!b.dataset.l; d.querySelectorAll("[data-l]").forEach((x) => x.setAttribute("aria-pressed", x === b)); $("f-z").hidden = !avec; }));
  $("f-a").onclick = () => {
    const t = avec ? $("f-t").value.trim() : ""; d.close();
    ajouter({ id: p.id, q, c: cs.length ? cs[ci].name : "", t, s: libre ? (avec ? "Avec personnalisation" : "Sans personnalisation") : "", v: null });
  };
  if (sup) $("f-e").onclick = () => {
    const t = $("f-t").value.trim().slice(0, 26); if (t) { E.texte = t; $("texte").value = t; }
    E.sup = sup; d.close(); atelier(); $("atelier").scrollIntoView();
  };
  d.showModal(); d.scrollTop = 0;
}

/* ---------- Sélection ---------- */
const prixArt = (a) => (par(a.id) ? S.prixDe(par(a.id)) : 0);
const somme = (l) => l.reduce((x, a) => x + a.q * prixArt(a), 0);
const totalTxt = (l) => (somme(l) ? fcfa(somme(l)) + (l.some((a) => !prixArt(a)) ? ", hors prix à confirmer" : "") : "Prix à confirmer");
const poserTout = () => $("arts").querySelectorAll("[data-v]").forEach((e) => { const a = E.art[e.dataset.v]; poseDans(e.querySelector(".pose"), a.v, a.t); });
function ajouter(n) {
  const a = E.art.find((a) => a.id === n.id && a.c === n.c && a.t === n.t && a.s === n.s && (a.v?.im || "") === (n.v?.im || ""));
  if (a) a.q = Math.min(999, a.q + n.q); else E.art.push(n);
  panier(); rejouer($("nb"), "bat"); $("panier").showModal(); poserTout();
}
function panier() {
  if (charge && produits.length) E.art = E.art.filter((a) => a && par(a.id)).map((a) => ({ ...a, q: Math.min(999, Math.max(1, parseInt(a.q) || 1)), t: String(a.t || ""), s: String(a.s || ""), c: String(a.c || ""), v: a.v ? valider(a.v) : null }));
  garder();
  const pret = E.art.filter((a) => par(a.id)), n = pret.reduce((x, a) => x + a.q, 0);
  $("nb").textContent = n; $("envoi").style.display = n ? "" : "none";
  $("arts").innerHTML = E.art.map((a, i) => {
    const p = par(a.id); if (!p) return "";
    const pr = prixArt(a);
    return `<div class="art"${a.v ? ` data-v="${i}"` : ""}>${a.v ? vue(a.v.sup) : `<img src="${esc(couleurs(p).find((c) => c.name === a.c)?.image || p.image)}" alt="">`}<div><b>${esc(nomDe(p))}</b><br>${a.c ? `Couleur : ${esc(a.c)}<br>` : ""}${a.t ? `« ${esc(a.t)} »<br>` : ""}${a.s ? `<small>${esc(a.s)}</small><br>` : ""}${pr ? fcfa(pr * a.q) : prixTxt(p)}<div class="ligne"><span class="qte"><button type="button" data-i="${i}" data-q="-1" aria-label="Moins">−</button><span>${a.q}</span><button type="button" data-i="${i}" data-q="1" aria-label="Plus">+</button></span><button type="button" class="oter" data-i="${i}" data-q="0">Retirer</button></div></div></div>`;
  }).join("") || "<p>Votre sélection est vide. Choisissez un objet et écrivez votre premier nom.</p>";
  $("total").innerHTML = n ? `Total estimé<br><b>${somme(pret) ? fcfa(somme(pret)) : "À confirmer"}</b>${somme(pret) && pret.some((a) => !prixArt(a)) ? "<br><small>Hors articles dont le prix est à confirmer.</small>" : ""}` : "";
  poserTout();
}
$("arts").addEventListener("click", (e) => {
  const b = e.target.closest("[data-i]"); if (!b) return;
  const a = E.art[b.dataset.i], q = +b.dataset.q; a.q = Math.min(999, a.q + q);
  if (!q || a.q < 1) E.art.splice(b.dataset.i, 1);
  panier();
});
$("ouvrir").onclick = () => { $("panier").showModal(); poserTout(); };
$("envoi").onclick = () => coord("commande", E.art.filter((a) => par(a.id)));
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-devis]")) return coord("devis", []);
  if (e.target.closest("[data-fermer]") || e.target.matches("dialog")) e.target.closest("dialog").close();
});

/* ---------- Commande ou devis : enregistré dans la base, visible dans le tableau de bord ---------- */
function coord(type, arts) {
  const d = $("coord"), dev = type === "devis", projet = dev && !arts.length;
  if ($("panier").open) $("panier").close();
  d.innerHTML = `<div><button class="fermer" type="button" data-fermer aria-label="Fermer">×</button><h2>${dev ? "Votre devis" : "Votre commande"}</h2>
  <p>${projet ? "Décrivez votre idée, DIOREA vous répond avec une proposition." : `${arts.reduce((x, a) => x + a.q, 0)} article(s), ${totalTxt(arts)}. Aucun paiement en ligne.`}</p>
  <form><div><label for="k-n">Votre nom</label><input class="champ" id="k-n" required maxlength="100" autocomplete="name"></div>
  <div><label for="k-p">Votre téléphone ou WhatsApp</label><input class="champ" id="k-p" type="tel" required maxlength="40" pattern="[+0-9 .\\(\\)\\-]{7,}" title="Un numéro d’au moins 7 chiffres" autocomplete="tel"></div>
  <div><label for="k-d">${projet ? "Votre projet" : "Une précision ? (facultatif)"}</label><textarea class="champ" id="k-d" maxlength="1800"${projet ? ' required placeholder="Produit, quantité, texte, couleurs, date souhaitée"' : ""}></textarea></div>
  <p class="err" role="alert" hidden></p><button class="btn or">${dev ? "Envoyer la demande" : "Confirmer la commande"}</button></form></div>`;
  d.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const nom = $("k-n").value.trim(), tel = $("k-p").value.trim(), note = $("k-d").value.trim(), btn = d.querySelector(".btn"), err = d.querySelector(".err");
    if (!nom || (projet && !note)) { err.textContent = "Remplissez votre nom" + (projet ? " et votre projet." : "."); err.hidden = false; return; }
    const lib = (a) => nomDe(par(a.id)) + (a.c ? " — " + a.c : "");
    const rec = {
      type, name: nom, email: "", phone: tel,
      product: (projet ? "Projet sur mesure" : arts.map((a) => `${lib(a)} × ${a.q}`).join(", ")).slice(0, 300),
      quantity: projet ? "" : String(arts.reduce((x, a) => x + a.q, 0)),
      description: note || (dev ? "Devis demandé depuis le site." : "Commande passée depuis le site."),
      customization: arts.filter((a) => a.t || a.s).map((a) => `${lib(a)} : ${[a.t && `« ${a.t} »`, a.s].filter(Boolean).join(", ")}`).join("\n").slice(0, 1200),
    };
    if (arts.length) {
      rec.items = arts.map((a) => ({ id: a.id, name: lib(a), color: a.c, price: prixArt(a), quantity: a.q, text: a.t, style: a.s, v: a.v }));
      rec.total = somme(arts) || null;
    }
    const detail = (ref) => `Bonjour DIOREA GROUP, je suis ${nom}. ${ref ? `Je viens d’envoyer ${dev ? "une demande de devis" : "une commande"} (${ref})` : `Je souhaite ${dev ? "un devis" : "commander"}`} :\n` +
      (projet ? note : arts.map((a) => `- ${a.q} x ${lib(a)}${a.t ? ` « ${a.t} »` : ""}${a.s ? ` (${a.s})` : ""}`).join("\n") + `\nTotal estimé : ${totalTxt(arts)}` + (note ? `\n${note}` : ""));
    btn.disabled = true; btn.textContent = "Envoi en cours…"; err.hidden = true;
    let fait;
    try { if (S.offline) throw new Error("base injoignable"); fait = await S.addRequest(rec); }
    catch (x) {
      console.warn(x); btn.disabled = false; btn.textContent = "Réessayer";
      err.innerHTML = `L’envoi n’a pas marché. Réessayez, ou <a target="_blank" rel="noopener" href="${esc(wa(detail("")))}">envoyez votre demande sur WhatsApp</a>.`; err.hidden = false; return;
    }
    if (!dev) { E.art = []; } panier();
    const image = arts.some((a) => a.v?.im);
    d.innerHTML = `<div><button class="fermer" type="button" data-fermer aria-label="Fermer">×</button><h2>${dev ? "Demande enregistrée" : "Commande enregistrée"}</h2><p>Merci ${esc(nom)}. Votre référence est <b>${esc(fait.id)}</b>. DIOREA vous contacte pour confirmer le visuel, le prix et le délai.</p>${image ? "<p>Pour une belle impression, envoyez aussi votre image d’origine sur WhatsApp.</p>" : ""}<a class="btn or" target="_blank" rel="noopener" href="${esc(wa(detail(fait.id)))}">Prévenir aussi sur WhatsApp</a></div>`;
  };
  d.showModal();
}

/* ---------- Budget entreprise ---------- */
let vu = 0, anim = 0;
function articles() {
  const l = produits.filter((p) => S.prixDe(p) && S.rayonsOf(p).includes("goodies")).sort((a, b) => /polo/.test(plat(b.name)) - /polo/.test(plat(a.name)));
  $("equipes").hidden = charge && !l.length;
  $("c-art").innerHTML = l.map((p) => `<option value="${esc(p.id)}">${esc(nomDe(p))} (${prixTxt(p)})</option>`).join("");
  if (l.length) calc();
}
function calc() {
  const p = par($("c-art").value); if (!p) return;
  const q = +$("c-q").value, but = S.prixDe(p) * q, de = vu || but, t0 = performance.now();
  $("c-n").textContent = q; cancelAnimationFrame(anim);
  const pas = (t) => {
    const k = calme ? 1 : Math.min(1, Math.max(0, t - t0) / 350);
    vu = Math.round((de + (but - de) * k) / 500) * 500; $("c-t").textContent = fcfa(k < 1 ? vu : but);
    if (k < 1) anim = requestAnimationFrame(pas); else vu = but;
  };
  pas(t0 + (vu ? 0 : 350));
}
$("c-art").onchange = $("c-q").oninput = calc;
$("c-devis").onclick = () => { if (par($("c-art").value)) coord("devis", [{ id: $("c-art").value, q: +$("c-q").value, c: "", t: "", s: "", v: null }]); };

/* ---------- Ouverture : les objets s'ouvrent tour à tour et le nom s'écrit dessus ---------- */
const SCENES = [["tapis", "Aminata", "script", "or"], ["tasse", "Fatou & Ibrahima", "script", "bord"], ["thermos", "Moussa", "elegant", "or"], ["casquette", "TERANGA", "sport", "blanc"], ["tote", "Maison Awa", "elegant", "choco"]].map(([sup, t, sty, enc]) => ({ sup, t, sty, enc, im: "" }));
let act = 0, marche = !calme, visible = true, nomO = "", tic = 0;
$("pans").innerHTML = SCENES.map((v, i) => `<button type="button" class="pan" data-i="${i}" aria-label="${SUP[v.sup].n}" aria-pressed="${!i}">${vue(v.sup)}</button>`).join("");
const pans = [...$("pans").children];
function cadrer() {
  pans.forEach((p, i) => {
    const v = SCENES[i], s = SUP[v.sup], g = p.querySelector("svg"), W = g.clientWidth, H = g.clientHeight; if (!H) return;
    const a = W / H; let vh = Math.min(s.h, +s.v.split(" ")[3]), vw = vh * a; if (vw > s.w) { vw = s.w; vh = vw / a; }
    const b = (c, t, m) => Math.max(0, Math.min(m - t, c - t / 2));
    g.setAttribute("viewBox", [b(s.x, vw, s.w), b(s.y, vh, s.h), vw, vh].join(" "));
    poseDans(p.querySelector(".pose"), v, nomO || v.t, Math.min(s.l, vw * 0.8));
  });
}
function montrer(i) { act = i; pans.forEach((p, n) => p.setAttribute("aria-pressed", n === i)); rejouer(pans[i].querySelector(".mot"), "ecrit"); }
const suite = (d = 3600) => { clearTimeout(tic); if (marche) tic = setTimeout(() => { if (visible && !document.hidden && !document.querySelector("dialog[open]")) montrer((act + 1) % SCENES.length); suite(); }, d); };
const regler = (m) => { marche = m; $("pause").textContent = m ? "Mettre en pause" : "Relancer l’animation"; suite(); };
$("pans").addEventListener("click", (e) => { const b = e.target.closest(".pan"); if (b) { regler(false); montrer(+b.dataset.i); } });
$("pause").onclick = () => regler(!marche);
if (calme) { $("pause").textContent = "Relancer l’animation"; $("revoir").hidden = true; }
$("ouv-t").addEventListener("input", (e) => { nomO = e.target.value.trim(); cadrer(); });
$("ouv-f").onsubmit = (e) => {
  e.preventDefault(); const v = SCENES[act];
  Object.assign(E, { sup: v.sup, sty: v.sty, enc: v.enc, texte: nomO || v.t }); $("texte").value = E.texte;
  regler(false); atelier(); $("atelier").scrollIntoView(); rejouer($("pose").querySelector(".mot"), "ecrit");
};
new IntersectionObserver(([x]) => (visible = x.isIntersecting)).observe($("accueil"));
// Sur téléphone, le bouton WhatsApp n'apparaît qu'après l'atelier pour ne pas couvrir les champs
$("wa").classList.add("cache");
addEventListener("scroll", () => $("wa").classList.toggle("cache", $("boutique").getBoundingClientRect().top > innerHeight * 0.6), { passive: true });
addEventListener("resize", cadrer);
const rideau = $("rideau"), racine = document.documentElement;
const lancer = () => {
  if (calme) return;
  try { sessionStorage.setItem("diorea-vu", "1"); } catch (e) { /* navigation privée */ }
  scrollTo(0, 0); racine.classList.add("ouvre"); rejouer(rideau, "go"); setTimeout(() => montrer(0), 2250); suite(6000);
};
const finir = () => { racine.classList.remove("ouvre"); rideau.classList.remove("go"); };
rideau.onclick = finir;
rideau.addEventListener("animationend", (e) => { if (e.animationName === "leve") finir(); });
$("revoir").onclick = lancer;

/* Apparition douce au défilement : tout reste visible sans cette fonction */
const oeil = calme ? null : new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { oeil.unobserve(x.target); if (x.boundingClientRect.top > innerHeight * 0.45) x.target.classList.add("monte"); } }));
const surveiller = (sel) => oeil && document.querySelectorAll(sel).forEach((e) => { e.style.setProperty("--i", e.matches(".calc") ? 0 : [...e.parentNode.children].indexOf(e) % 5); oeil.observe(e); });

/* ---------- Données ---------- */
function liens() {
  const s = reglages, nu = (x) => encodeURIComponent(String(x).replace(/^@/, "")), l = [];
  if (s.tiktok) l.push(["TikTok @" + s.tiktok.replace(/^@/, ""), "https://www.tiktok.com/@" + nu(s.tiktok)]);
  if (s.instagram) l.push(["Instagram @" + s.instagram.replace(/^@/, ""), "https://www.instagram.com/" + nu(s.instagram)]);
  l.push(["WhatsApp", wa()]);
  if (s.email) l.push([s.email, "mailto:" + s.email]);
  $("liens").innerHTML = l.map(([n, h]) => `<a href="${esc(h)}" target="_blank" rel="noopener">${esc(n)}</a>`).join("");
  $("wa").href = wa("Bonjour DIOREA GROUP, je souhaite passer une commande.");
}
async function chargerReglages() { try { reglages = await S.getSettings(); } catch (e) { console.warn(e); } liens(); }
async function chargerProduits() {
  try { produits = (await S.getProducts()).filter((p) => p.visible !== false && !S.isSample(p)); }
  catch (e) { console.warn(e); produits = []; }
  produits.sort((a, b) => (a.position || 0) - (b.position || 0) || String(b.created_at || "").localeCompare(String(a.created_at || "")));
  charge = true; atelier(); boutique(); panier(); articles(); surveiller("#besoins button,.grille .carte");
}
addEventListener("diorea:change", (e) => { if (e.detail.key.includes("products")) chargerProduits(); if (e.detail.key.includes("settings")) chargerReglages(); });

atelier(); boutique(); panier(); liens(); cadrer(); surveiller(".etapes li,.calc");
chargerReglages(); chargerProduits();
if (racine.classList.contains("ouvre")) Promise.race([document.fonts?.ready, new Promise((f) => setTimeout(f, 900))]).then(lancer); else suite();
const ajuster = () => { poser(); cadrer(); };
document.fonts?.ready.then(ajuster);
document.fonts?.addEventListener?.("loadingdone", ajuster);
})();
