-- =====================================================================
-- Mon Espace Mariés — sous-étapes particulières selon le nom de l'étape
-- (robe, costume, coiffure et maquillage, cérémonie laïque…)
-- À exécuter après 0005_responsable_etapes.sql
-- =====================================================================

-- Un « cas » : des mots qui le reconnaissent dans le nom d'une étape, et ses sous-étapes,
-- qui remplacent les sous-étapes de recherche ou s'y ajoutent
create table if not exists public.modele_cas (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(nom) between 1 and 120),
  mots_cles text[] not null default '{}',
  remplace boolean not null default true,
  ordre int not null default 0
);
alter table public.modele_cas enable row level security;
drop policy if exists "modèle cas" on public.modele_cas;
create policy "modèle cas" on public.modele_cas for all to authenticated using (est_admin()) with check (est_admin());
revoke all on public.modele_cas from anon;
grant select, insert, update, delete on public.modele_cas to authenticated;
grant all on public.modele_cas to service_role;

-- Sous-étapes types : sans cas = sous-étapes de toute « Recherche … »
alter table public.modele_sous_etapes add column if not exists cas_id uuid references public.modele_cas (id) on delete cascade;

-- Cas qui correspondent au nom d'une étape (majuscules ignorées)
create or replace function public.cas_etape(p_nom text)
returns setof public.modele_cas language sql stable security definer set search_path = public as $$
  select c.* from modele_cas c
  where exists (select 1 from unnest(c.mots_cles) m where trim(m) <> '' and lower(p_nom) like '%' || lower(trim(m)) || '%')
  order by c.ordre;
$$;

-- Nouvelle étape : sous-étapes de recherche (sauf si un cas les remplace), puis celles des cas
create or replace function public.ajouter_sous_etapes()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_remplace boolean;
begin
  if new.parent_id is not null then
    return new;
  end if;
  select coalesce(bool_or(remplace), false) into v_remplace from cas_etape(new.nom);
  if new.nom ilike 'recherche %' and not v_remplace then
    insert into etapes (couple_id, parent_id, nom, ordre)
    select new.couple_id, new.id, m.nom, m.ordre from modele_sous_etapes m where m.cas_id is null order by m.ordre;
  end if;
  insert into etapes (couple_id, parent_id, nom, ordre)
  select new.couple_id, new.id, s.nom, 100 + row_number() over (order by c.ordre, s.ordre)
  from cas_etape(new.nom) c join modele_sous_etapes s on s.cas_id = c.id;
  return new;
end $$;

-- Mise à jour des dossiers en cours :
--  - cas qui s'ajoutent : sous-étapes manquantes ajoutées ;
--  - cas qui remplacent : sous-étapes de recherche remplacées, seulement si aucune n'a encore avancé
--    (rien n'est touché sur une étape où quelque chose est déjà coché).
create or replace function public.appliquer_sous_etapes_particulieres()
returns int language plpgsql security definer set search_path = public as $$
declare
  e record;
  c record;
  n int := 0;
  v_generiques text[] := array(select nom from modele_sous_etapes where cas_id is null);
begin
  for e in select * from etapes where parent_id is null loop
    for c in select * from cas_etape(e.nom) loop
      if c.remplace then
        if exists (select 1 from etapes s join modele_sous_etapes m on m.cas_id = c.id and m.nom = s.nom where s.parent_id = e.id) then
          continue;  -- déjà en place
        end if;
        if exists (select 1 from etapes s where s.parent_id = e.id and s.nom = any (v_generiques) and s.statut <> 'pas_commence') then
          continue;  -- déjà avancé : on ne touche à rien
        end if;
        delete from etapes s where s.parent_id = e.id and s.nom = any (v_generiques);
      end if;
      insert into etapes (couple_id, parent_id, nom, ordre)
      select e.couple_id, e.id, m.nom, 100 + m.ordre from modele_sous_etapes m
      where m.cas_id = c.id and not exists (select 1 from etapes s where s.parent_id = e.id and s.nom = m.nom)
      order by m.ordre;
      if found then n := n + 1; end if;
    end loop;
  end loop;
  return n;
end $$;

revoke execute on function public.cas_etape, public.appliquer_sous_etapes_particulieres from public, anon, authenticated;
grant execute on function public.appliquer_sous_etapes_particulieres to service_role;

-- Les 4 cas de départ (modifiables dans Administration › Modèles types)
do $$
declare v uuid;
begin
  if exists (select 1 from modele_cas) then return; end if;

  insert into modele_cas (nom, mots_cles, remplace, ordre) values ('Coiffure et maquillage', '{coiff,maquill}', false, 1) returning id into v;
  insert into modele_sous_etapes (nom, ordre, cas_id) values ('Essai coiffure et maquillage réalisé', 1, v);

  insert into modele_cas (nom, mots_cles, remplace, ordre) values ('Robe de mariée', '{robe}', true, 2) returning id into v;
  insert into modele_sous_etapes (nom, ordre, cas_id) values
    ('Premiers essais', 1, v), ('Commande de la robe', 2, v), ('Essais et retouches', 3, v),
    ('Dernier essayage', 4, v), ('Récupération de la robe', 5, v);

  insert into modele_cas (nom, mots_cles, remplace, ordre) values ('Costume', '{costume}', true, 3) returning id into v;
  insert into modele_sous_etapes (nom, ordre, cas_id) values
    ('Premiers essais', 1, v), ('Commande du costume', 2, v), ('Essais et retouches', 3, v),
    ('Dernier essayage', 4, v), ('Récupération du costume', 5, v);

  insert into modele_cas (nom, mots_cles, remplace, ordre) values ('Cérémonie laïque', '{laïque,laique}', true, 4) returning id into v;
  insert into modele_sous_etapes (nom, ordre, cas_id) values
    ('Envoi des questionnaires de préparation', 1, v), ('Préparation du déroulé de la cérémonie', 2, v),
    ('Écriture de la cérémonie laïque', 3, v), ('Achat des accessoires de cérémonie laïque', 4, v);
end $$;

-- Dossiers en cours mis à jour tout de suite
select public.appliquer_sous_etapes_particulieres() as etapes_mises_a_jour;
