-- =====================================================================
--  DIOREA GROUP — installation de la base de données Supabase
--  À coller dans Supabase → SQL Editor → New query → Run (une seule fois).
--  ⚠️ Remplacez VOTRE-EMAIL@exemple.com (dernière ligne) par l'e-mail du
--     compte administrateur que vous créerez dans Authentication → Users.
-- =====================================================================

-- ---------- Administrateurs ----------
create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;
-- (aucune règle : personne ne peut lire/modifier cette table depuis le site)

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
       or lower(a.email) = (select lower(u.email) from auth.users u where u.id = auth.uid())
  );
$$;

-- ---------- Produits ----------
create table if not exists public.products (
  id          text primary key,
  name        text not null,
  category    text not null default 'impression',
  mode        text not null default 'quote' check (mode in ('quote','direct')),
  price       integer not null default 0 check (price >= 0),
  tagline     text default '',
  description text default '',
  options     text default '',
  image       text default '',
  alt         text default '',
  visible     boolean not null default true,
  position    integer not null default 0,
  variants    jsonb not null default '[]'::jsonb,  -- couleurs : [{name, hex, image}]
  created_at  timestamptz not null default now()
);
alter table public.products enable row level security;
drop policy if exists "products_read"  on public.products;
drop policy if exists "products_admin" on public.products;
create policy "products_read"  on public.products for select using (visible or public.is_admin());
create policy "products_admin" on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- Demandes de devis / commandes ----------
create table if not exists public.requests (
  id            text primary key,
  type          text not null default 'devis' check (type in ('devis','commande')),
  status        text not null default 'nouveau' check (status in ('nouveau','en_cours','traite','annule')),
  name          text not null check (char_length(name) <= 100),
  email         text not null check (char_length(email) <= 160),
  phone         text default '' check (char_length(phone) <= 40),
  product       text default '' check (char_length(product) <= 300),
  quantity      text default '' check (char_length(quantity) <= 50),
  description   text default '' check (char_length(description) <= 2200),
  customization text default '' check (char_length(customization) <= 1200),
  items         jsonb,
  total         integer,
  notes         text,
  created_at    timestamptz not null default now()
);
alter table public.requests enable row level security;
drop policy if exists "requests_insert" on public.requests;
drop policy if exists "requests_admin"  on public.requests;
-- Les visiteurs peuvent seulement ENVOYER une demande (pas la lire)
create policy "requests_insert" on public.requests for insert to anon, authenticated
  with check (status = 'nouveau' and notes is null);
-- L'administrateur peut tout voir et modifier
create policy "requests_admin" on public.requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- Réglages (réseaux sociaux, WhatsApp) ----------
create table if not exists public.settings (
  id        integer primary key default 1 check (id = 1),
  tiktok    text default '',
  instagram text default '',
  whatsapp  text default '',
  email     text default ''
);
alter table public.settings enable row level security;
drop policy if exists "settings_read"  on public.settings;
drop policy if exists "settings_admin" on public.settings;
create policy "settings_read"  on public.settings for select using (true);
create policy "settings_admin" on public.settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- Photos (stockage) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "photos_admin_select" on storage.objects;
drop policy if exists "photos_admin_insert" on storage.objects;
drop policy if exists "photos_admin_update" on storage.objects;
drop policy if exists "photos_admin_delete" on storage.objects;
-- Lecture nécessaire : Supabase relit le fichier juste après l'envoi
create policy "photos_admin_select" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.is_admin());
create policy "photos_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.is_admin());
create policy "photos_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and public.is_admin());
create policy "photos_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and public.is_admin());

-- ---------- Accès de l'API (nécessaire si « Grant API access » est décoché) ----------
grant usage on schema public to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant select on public.products, public.settings to anon, authenticated;
grant insert on public.requests to anon, authenticated;
grant select, insert, update, delete on public.products, public.requests, public.settings to authenticated;
-- (la table admins reste inaccessible depuis le site)

-- ---------- Données de départ ----------
insert into public.settings (id, tiktok, whatsapp) values (1, 'dior_designer', '221709362524')
on conflict (id) do nothing;

insert into public.products (id, name, category, mode, price, tagline, description, options, image, alt, visible, position) values
  ('cartes', 'Cartes & supports imprimés', 'impression', 'quote', 0, 'Votre identité, sur papier.', 'Une proposition de supports imprimés à adapter à votre identité et à vos usages.', 'Format, papier, finition et quantité à préciser lors de la demande.', 'https://images.pexels.com/photos/8489947/pexels-photo-8489947.jpeg', 'Carte de visite vierge sur une pierre sombre', true, 0),
  ('tote', 'Tote bag personnalisé', 'personnalisation', 'quote', 0, 'Un support à votre image.', 'Un support textile à imaginer pour un événement, une marque ou un cadeau.', 'Visuel, couleur, emplacement et quantité à préciser.', 'https://images.pexels.com/photos/4068320/pexels-photo-4068320.jpeg', 'Tote bag noir minimaliste tenu à la main', true, 1),
  ('montre', 'Montre de sélection', 'accessoires', 'direct', 45000, 'Une élégance discrète.', 'Une présentation illustrative d’un accessoire au style sobre et contemporain.', 'Modèle et disponibilité à confirmer avant toute commande.', 'https://images.pexels.com/photos/19810831/pexels-photo-19810831.jpeg', 'Montre à cadran noir et détails rose doré sur fond sombre', true, 2),
  ('bouteille', 'Bouteilles personnalisées', 'personnalisation', 'quote', 0, 'Le détail qui signe l’événement.', 'Des bouteilles et étiquettes pensées pour vos événements et votre identité.', 'Contenance, visuel, couleur et quantité à préciser.', 'https://images.pexels.com/photos/39204553/pexels-photo-39204553.jpeg', 'Bouteilles d’eau personnalisées sur une table de mariage', true, 3),
  ('packaging', 'Packaging sur mesure', 'branding', 'quote', 0, 'Une première impression soignée.', 'Une présentation de solutions de conditionnement et d’identité visuelle.', 'Support, dimensions, finition et quantité à préciser.', 'https://images.pexels.com/photos/5556285/pexels-photo-5556285.jpeg', 'Sac cadeau noir avec papier de soie blanc', true, 4),
  ('manchette', 'Boutons de manchette', 'accessoires', 'quote', 0, 'Le soin du détail.', 'Une piste élégante pour une sélection d’accessoires.', 'Modèle et disponibilité à confirmer.', 'https://images.pexels.com/photos/39076769/pexels-photo-39076769.jpeg', 'Boutons de manchette argentés sur une surface sombre texturée', true, 5),
  ('toile', 'Toiles & tableaux', 'impression', 'quote', 0, 'Vos images, mises en scène.', 'Une façon de mettre vos images et créations en valeur.', 'Dimensions, support et finition à préciser.', 'https://images.pexels.com/photos/3705931/pexels-photo-3705931.jpeg', 'Composition abstraite aux nuances sombres et claires', true, 6),
  ('invitation', 'Papeterie événementielle', 'branding', 'quote', 0, 'Des instants à annoncer avec soin.', 'Des supports pour accompagner un mariage ou un événement.', 'Texte, format, papier et quantité à préciser.', 'https://images.pexels.com/photos/13106764/pexels-photo-13106764.jpeg', 'Invitation de mariage avec enveloppe noire et sceau de cire', true, 7)
on conflict (id) do nothing;

-- ---------- VOTRE COMPTE ADMINISTRATEUR ----------
insert into public.admins (email) values ('VOTRE-EMAIL@exemple.com')
on conflict (email) do nothing;
