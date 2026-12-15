# DIOREA GROUP — Site vitrine & tableau de bord

Site statique (HTML/CSS/JS, sans serveur) prêt pour **GitHub Pages**.

| Page | Rôle |
|---|---|
| `index.html` | Site public : accueil, catalogue, fiches produits, panier, demande de devis |
| `dashboard.html` | Tableau de bord : statistiques, demandes clients, gestion des produits, réglages |

## Mettre en ligne avec GitHub Pages
1. Sur GitHub : **Settings → Pages**.
2. *Source* : **Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. Le site sera disponible sur `https://<votre-compte>.github.io/<nom-du-repo>/`
   et le tableau de bord sur `.../dashboard.html`.

## Tableau de bord
- Code d’accès par défaut : **1234** → à changer dans **Réglages**.
- Vue d’ensemble : nombre de demandes, commandes, graphique sur 14 jours, produits les plus demandés.
- Demandes : recherche, filtres, changement de statut (nouveau / en cours / traité / annulé),
  notes internes, réponse par WhatsApp ou e-mail, export CSV.
- Produits : ajout, modification, suppression, masquer/afficher, prix, image (URL).
- Réglages : TikTok, Instagram, WhatsApp, e-mail, code d’accès, sauvegarde/import JSON.

## ⚠️ Limite importante
GitHub Pages ne fournit pas de base de données. Les données sont enregistrées **dans le navigateur**
(localStorage) : les produits modifiés et les demandes ne sont visibles que sur l’appareil où ils ont été saisis,
et le code d’accès n’est pas une vraie sécurité.

Solution en place : en renseignant votre **numéro WhatsApp** dans Réglages, chaque client voit un bouton
« Envoyer aussi par WhatsApp » après sa demande — vous la recevez directement sur votre téléphone.

Pour centraliser toutes les demandes de tous les visiteurs dans le tableau de bord, il faudra brancher
un service de base de données (ex. Supabase ou Firebase) — le fichier `assets/store.js` est le seul à modifier.

## Structure
```
index.html          site public
dashboard.html      tableau de bord
assets/style.css    styles
assets/store.js     données (produits par défaut, demandes, réglages)
assets/site.js      logique du site
assets/dashboard.js logique du tableau de bord
```
