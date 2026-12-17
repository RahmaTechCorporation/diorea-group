-- Correctif 2 : reconnaissance de l'administrateur plus robuste
-- (par l'identifiant du compte connecté, et plus seulement par l'e-mail du jeton)
-- puis affichage d'un diagnostic. À exécuter une fois dans SQL Editor.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
       or lower(a.email) = (select lower(u.email) from auth.users u where u.id = auth.uid())
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "photos_admin_select" on storage.objects;
create policy "photos_admin_select" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.is_admin());

-- Diagnostic (résultat affiché en bas)
select 'admin (table admins)' as quoi, email as valeur from public.admins
union all
select 'compte (Authentication)', email || case when email_confirmed_at is null then '  ⚠️ NON CONFIRMÉ' else '  ✓ confirmé' end from auth.users
union all
select 'règle photos', policyname || ' — ' || cmd from pg_policies where schemaname = 'storage' and tablename = 'objects'
union all
select 'dossier photos', id || case when public then ' (public)' else ' (privé)' end from storage.buckets where id = 'photos';
