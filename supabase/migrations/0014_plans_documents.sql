-- =====================================================================
-- Ma Coordo : plan de salle reçu en PDF ou en photo
-- Le fichier est rangé dans un espace privé (coordo-plans/<id du mariage>/…)
-- et transmis aux intervenants dans leur lien.
-- À coller dans Supabase : SQL Editor > New query > Run
-- (uniquement des ajouts)
-- =====================================================================

-- 1. Espace de stockage privé (20 Mo par fichier : PDF ou photo)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('coordo-plans', 'coordo-plans', false, 20971520,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

-- Id du mariage d'après le dossier du fichier (null si le chemin est invalide)
create or replace function public.mariage_du_fichier_plan(p_nom text)
returns uuid language plpgsql immutable set search_path = public as $$
begin
  return split_part(p_nom, '/', 1)::uuid;
exception when others then
  return null;
end $$;

drop policy if exists "coordo plans : lire" on storage.objects;
create policy "coordo plans : lire" on storage.objects for select to authenticated
  using (bucket_id = 'coordo-plans' and public.est_proprietaire(public.mariage_du_fichier_plan(name)));
drop policy if exists "coordo plans : déposer" on storage.objects;
create policy "coordo plans : déposer" on storage.objects for insert to authenticated
  with check (bucket_id = 'coordo-plans' and public.est_proprietaire(public.mariage_du_fichier_plan(name)));
drop policy if exists "coordo plans : supprimer" on storage.objects;
create policy "coordo plans : supprimer" on storage.objects for delete to authenticated
  using (bucket_id = 'coordo-plans' and public.est_proprietaire(public.mariage_du_fichier_plan(name)));

-- 2. Liste des fichiers d'un mariage
create table if not exists public.plans_documents (
  id uuid primary key default gen_random_uuid(),
  mariage_id uuid not null references public.mariages (id) on delete cascade,
  nom text not null check (char_length(nom) between 1 and 200),
  chemin text not null unique,
  type_mime text not null,
  taille int,
  -- 'tous' : tous les intervenants qui voient le plan ; 'coordination' : seulement la coordination
  visibilite text not null default 'tous' check (visibilite in ('tous', 'coordination')),
  url text,               -- lien signé (longue durée) transmis aux intervenants
  url_expire timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists plans_documents_mariage on public.plans_documents (mariage_id);
alter table public.plans_documents enable row level security;
revoke all on public.plans_documents from anon;
drop policy if exists "documents de ses mariages" on public.plans_documents;
create policy "documents de ses mariages" on public.plans_documents
  for all to authenticated
  using (public.est_proprietaire(mariage_id))
  with check (public.est_proprietaire(mariage_id));

-- Les liens des intervenants se mettent à jour quand un fichier change
drop trigger if exists temps_reel_plans_documents on public.plans_documents;
create trigger temps_reel_plans_documents after insert or update or delete on public.plans_documents
  for each row execute function public.prevenir_ecrans();

-- 3. Ce que voit un intervenant grâce à son lien
create or replace function public.documents_intervenant(p_jeton text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_int public.intervenants;
  v_vue text;
begin
  select * into v_int from public.intervenants where jeton = p_jeton;
  if not found then
    return '[]'::jsonb;
  end if;
  v_vue := coalesce(v_int.vue_plan, public.vue_plan_auto(v_int.role, v_int.categorie, v_int.acces_coordination));
  if v_vue = 'aucune' then
    return '[]'::jsonb;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'nom', d.nom, 'type_mime', d.type_mime, 'url', d.url,
      'created_at', d.created_at) order by d.created_at)
    from public.plans_documents d
    where d.mariage_id = v_int.mariage_id and d.url is not null and d.url_expire > now()
      and (d.visibilite = 'tous' or v_vue = 'coordination')), '[]'::jsonb);
end;
$$;
revoke all on function public.documents_intervenant(text) from public;
grant execute on function public.documents_intervenant(text) to anon, authenticated;
