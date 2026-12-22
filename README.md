# DIOREA GROUP — Site vitrine & tableau de bord

Site statique (HTML/CSS/JS, sans serveur) prêt pour **GitHub Pages**.

| Page | Rôle |
|---|---|
| `index.html` | Site public : ouverture animée, atelier de personnalisation, boutique, sélection, commande et devis |
| (adresse privée) | Tableau de bord : statistiques, demandes clients, gestion des produits, réglages |

## Mettre en ligne avec GitHub Pages
1. Sur GitHub : **Settings → Pages**.
2. *Source* : **Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. Le site sera disponible sur `https://<votre-compte>.github.io/<nom-du-repo>/`
   et le tableau de bord à une adresse privée, communiquée uniquement à l’équipe (aucun lien ne pointe vers elle depuis le site).

## Tableau de bord
- Mode navigateur : code **1234** (à changer dans Réglages). Mode Supabase : e-mail + mot de passe administrateur.
- Vue d’ensemble : nombre de demandes, commandes, graphique sur 14 jours, produits les plus demandés.
- Demandes : recherche, filtres, changement de statut (nouveau / en cours / traité / annulé),
  notes internes, réponse par WhatsApp ou e-mail, export CSV.
- Chaque commande montre l’objet tel que le client l’a composé (texte, écriture, couleur, image).
- Un produit sans vraie photo (photo d’exemple) reste masqué du site ; un prix sous 100 FCFA s’affiche « Prix à confirmer ».
- Produits : rayon, ajout, modification, suppression, masquer/afficher, prix, image (URL).
- Réglages : TikTok, Instagram, WhatsApp, e-mail, code d’accès, sauvegarde/import JSON.

## Base de données en ligne (Supabase) — pour que tout soit public
Sans configuration, le site fonctionne en **mode navigateur** : les données restent sur l'appareil.
Pour que produits, photos, réglages et demandes soient partagés avec tous les visiteurs :

1. Créez un compte gratuit sur https://supabase.com puis un **New project** (région : Europe).
2. **SQL Editor → New query** : collez tout le fichier `supabase/setup.sql`,
   remplacez `VOTRE-EMAIL@exemple.com` (dernière ligne) par votre e-mail, puis **Run**.
3. **Authentication → Users → Add user → Create new user** : même e-mail + un mot de passe solide
   (cochez « Auto Confirm User »).
4. **Authentication → Sign In / Providers** : désactivez **« Allow new users to sign up »**.
5. **Project Settings → API** : copiez *Project URL* et la clé *anon / publishable*
   dans `assets/config.js` (jamais la clé *service_role / secret*).

Le tableau de bord demande alors l'e-mail et le mot de passe administrateur.
Seul l'e-mail inscrit dans la table `admins` peut modifier les données ; les visiteurs peuvent
seulement voir les produits et envoyer une demande.

## Structure
```
index.html          site public
gestion-….html     tableau de bord (adresse privée)
assets/site.css     styles du site public
assets/style.css    styles du tableau de bord
assets/atelier.js   aperçu de personnalisation (supports, écritures, couleurs), partagé
images/atelier/     photos vierges des supports
assets/config.js    connexion Supabase (URL + clé publique)
assets/store.js     données : mode navigateur ou Supabase
supabase/setup.sql  création des tables, règles de sécurité et stockage des photos
assets/site.js      logique du site
assets/dashboard.js logique du tableau de bord
```
