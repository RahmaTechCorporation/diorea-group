-- Correctif : autorise l'administrateur à relire les photos qu'il envoie
-- (Supabase relit le fichier juste après l'envoi). À exécuter une fois dans SQL Editor.
drop policy if exists "photos_admin_select" on storage.objects;
create policy "photos_admin_select" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.is_admin());
