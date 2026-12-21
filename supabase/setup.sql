create table if not exists public.terrain_maps (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  image_path text not null,
  created_at timestamptz not null default now(),
  unique (owner_id, image_path)
);

alter table public.terrain_maps enable row level security;
grant select, insert, delete on public.terrain_maps to authenticated;

drop policy if exists "Users can read their terrain maps" on public.terrain_maps;
create policy "Users can read their terrain maps"
  on public.terrain_maps for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "Users can create their terrain maps" on public.terrain_maps;
create policy "Users can create their terrain maps"
  on public.terrain_maps for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Users can delete their terrain maps" on public.terrain_maps;
create policy "Users can delete their terrain maps"
  on public.terrain_maps for delete to authenticated
  using ((select auth.uid()) = owner_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('fieldcraft-maps', 'fieldcraft-maps', false, 20971520, array['image/png']),
  ('fieldcraft-site', 'fieldcraft-site', true, 10485760, null)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can read their map images" on storage.objects;
create policy "Users can read their map images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'fieldcraft-maps'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users can upload their map images" on storage.objects;
create policy "Users can upload their map images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fieldcraft-maps'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users can delete their map images" on storage.objects;
create policy "Users can delete their map images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'fieldcraft-maps'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Fieldcraft site files are public" on storage.objects;
create policy "Fieldcraft site files are public"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'fieldcraft-site');
