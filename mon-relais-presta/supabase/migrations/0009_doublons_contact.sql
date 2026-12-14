-- =====================================================================
-- Mon Relais Presta — éviter les demandes en double, et contacter un membre
-- À exécuter dans Supabase → SQL Editor, AVANT de fusionner la mise à jour.
-- =====================================================================

-- ---------- Comparaison des coordonnées (sans jamais les dévoiler) ----------
-- Téléphone : chiffres seuls, « +33 6… » et « 06… » reconnus comme identiques
create or replace function public.normaliser_tel(p text)
returns text language sql immutable as $$
  select case
    when x ~ '^33[1-9][0-9]{8}$' then '0' || substr(x, 3)
    when x ~ '^0033[1-9][0-9]{8}$' then '0' || substr(x, 5)
    else x end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as x) t;
$$;

-- Nom : minuscules, lettres seules (« Julie & Tom » = « julie tom »)
create or replace function public.normaliser_nom(p text)
returns text language sql immutable as $$
  select regexp_replace(lower(coalesce(p, '')), '[^a-zà-ÿ]', '', 'g');
$$;

-- Demandes déjà déposées pour le même mariage (même date) :
--  • « memes_maries » : même téléphone, e-mail ou nom des mariés → sans doute un doublon
--  • sinon, même date dans le même département → à titre d'information
-- Ne renvoie jamais les coordonnées : seulement la demande, son auteur et le critère.
create or replace function public.doublons_demande(
  p_date date, p_departement text,
  p_nom text default '', p_telephone text default '', p_email text default '',
  p_exclure uuid default null, p_groupe uuid default null
) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_tel text := normaliser_tel(p_telephone);
  v_email text := lower(trim(coalesce(p_email, '')));
  v_nom text := normaliser_nom(p_nom);
begin
  perform exiger_membre();
  if p_date is null then return '[]'; end if;
  return (
    select coalesce(jsonb_agg(x order by (x->>'memes_maries')::boolean desc, x->>'cree_le'), '[]') from (
      select jsonb_build_object(
        'id', d.id, 'metier_id', d.metier_id, 'lieu', d.lieu, 'departement', d.departement,
        'statut', d.statut, 'cree_le', d.cree_le,
        'auteur', jsonb_build_object('id', a.id, 'nom', a.nom, 'entreprise', a.entreprise),
        'je_suis_auteur', d.auteur_id = auth.uid(),
        'memes_maries', m.critere is not null,
        'critere', m.critere
      ) as x
      from demandes d
      join membres a on a.id = d.auteur_id
      left join coordonnees c on c.demande_id = d.id
      cross join lateral (select case
          when length(v_tel) >= 9 and normaliser_tel(c.telephone) = v_tel then 'le même téléphone'
          when v_email <> '' and lower(c.email) = v_email then 'le même e-mail'
          when length(v_nom) >= 4 and normaliser_nom(c.nom) = v_nom then 'le même nom'
        end as critere) m
      where d.date_mariage = p_date
        and d.statut in ('ouverte', 'transmise', 'signee', 'non_signee')
        and (p_exclure is null or d.id <> p_exclure)
        and (p_groupe is null or d.groupe_id <> p_groupe)
        and (m.critere is not null or d.departement = p_departement)
    ) t
  );
end $$;

-- ---------- Contacter un membre ----------
-- Le message part par e-mail ; le destinataire peut répondre directement
-- (l'adresse de l'expéditeur lui est alors communiquée, l'expéditeur en est prévenu).
create or replace function public.contacter_membre(p_membre uuid, p_message text, p_demande uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform exiger_membre();
  if p_membre = auth.uid() then
    raise exception 'Vous ne pouvez pas vous écrire à vous-même.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from membres where id = p_membre and statut = 'valide') then
    raise exception 'Ce membre n''est pas joignable.' using errcode = 'P0001';
  end if;
  if length(trim(coalesce(p_message, ''))) < 5 or length(p_message) > 1500 then
    raise exception 'Le message doit faire entre 5 et 1 500 caractères.' using errcode = 'P0001';
  end if;
  -- Garde-fou contre les envois en masse
  if (select count(*) from evenements where type = 'message' and membre_id = auth.uid()
      and cree_le > now() - interval '24 hours') >= 20 then
    raise exception 'Vous avez envoyé beaucoup de messages aujourd''hui : réessayez demain.' using errcode = 'P0001';
  end if;
  insert into evenements (type, demande_id, membre_id, donnees)
  values ('message', p_demande, auth.uid(),
          jsonb_build_object('destinataire', p_membre, 'message', trim(p_message)));
end $$;

revoke execute on function public.doublons_demande(date, text, text, text, text, uuid, uuid),
  public.contacter_membre(uuid, text, uuid) from public, anon;
grant execute on function public.doublons_demande(date, text, text, text, text, uuid, uuid),
  public.contacter_membre(uuid, text, uuid) to authenticated;
grant select on public.coordonnees to service_role;
