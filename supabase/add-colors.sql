-- Mise à jour : couleurs des produits (à exécuter une fois dans SQL Editor)
alter table public.products
  add column if not exists variants jsonb not null default '[]'::jsonb;
-- Chaque couleur : {"name": "Noir", "hex": "#111111", "image": "https://…"}
