"use client";
// Plan de salle reçu en PDF ou en photo (Ma Coordo) : rangé dans un espace
// privé, transmis aux intervenants par un lien signé de longue durée.
import { supabaseNavigateur } from "@/lib/supabase/navigateur";

const ESPACE = "coordo-plans";
const DUREE = 365 * 24 * 3600; // lien valable un an, renouvelé automatiquement
export const TAILLE_MAX = 20 * 1024 * 1024;
export const TYPES_ACCEPTES = "application/pdf,image/jpeg,image/png,image/webp,image/heic";

export type DocumentPlan = {
  id: string;
  mariage_id: string;
  nom: string;
  chemin: string;
  type_mime: string;
  taille: number | null;
  visibilite: "tous" | "coordination";
  url: string | null;
  url_expire: string | null;
  created_at: string;
};

const sb = () => supabaseNavigateur();

async function lienSigne(chemin: string) {
  const { data, error } = await sb().storage.from(ESPACE).createSignedUrl(chemin, DUREE);
  if (error) throw error;
  return { url: data.signedUrl, url_expire: new Date(Date.now() + DUREE * 1000).toISOString() };
}

export async function listerDocuments(mariageId: string): Promise<DocumentPlan[]> {
  const { data, error } = await sb().from("plans_documents").select("*").eq("mariage_id", mariageId).order("created_at");
  if (error) throw error;
  const docs = data as DocumentPlan[];
  // Lien bientôt expiré (moins de 60 jours) : on le renouvelle
  const bientot = Date.now() + 60 * 24 * 3600 * 1000;
  for (const d of docs) {
    if (!d.url_expire || new Date(d.url_expire).getTime() < bientot) {
      try {
        const l = await lienSigne(d.chemin);
        await sb().from("plans_documents").update(l).eq("id", d.id);
        Object.assign(d, l);
      } catch {
        // on réessaiera à la prochaine ouverture
      }
    }
  }
  return docs;
}

export async function ajouterDocument(mariageId: string, fichier: File, visibilite: DocumentPlan["visibilite"]) {
  if (fichier.size > TAILLE_MAX) throw new Error("Ce fichier est trop lourd (20 Mo au plus).");
  const extension = (fichier.name.split(".").pop() ?? "").toLowerCase().replace(/[^a-z0-9]/g, "") || "pdf";
  const chemin = `${mariageId}/${crypto.randomUUID()}.${extension}`;
  const envoi = await sb().storage.from(ESPACE).upload(chemin, fichier, { contentType: fichier.type || undefined, upsert: false });
  if (envoi.error) throw envoi.error;
  const l = await lienSigne(chemin);
  const { error } = await sb().from("plans_documents").insert({
    mariage_id: mariageId,
    nom: fichier.name.slice(0, 200) || "Plan",
    chemin,
    type_mime: fichier.type || "application/pdf",
    taille: fichier.size,
    visibilite,
    ...l,
  });
  if (error) {
    await sb().storage.from(ESPACE).remove([chemin]);
    throw error;
  }
}

export async function changerVisibilite(id: string, visibilite: DocumentPlan["visibilite"]) {
  const { error } = await sb().from("plans_documents").update({ visibilite }).eq("id", id);
  if (error) throw error;
}

export async function renommerDocument(id: string, nom: string) {
  const { error } = await sb().from("plans_documents").update({ nom: nom.trim().slice(0, 200) }).eq("id", id);
  if (error) throw error;
}

export async function supprimerDocument(d: DocumentPlan) {
  await sb().storage.from(ESPACE).remove([d.chemin]);
  const { error } = await sb().from("plans_documents").delete().eq("id", d.id);
  if (error) throw error;
}
