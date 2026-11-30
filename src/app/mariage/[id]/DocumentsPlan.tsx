"use client";
// Plans reçus en PDF ou en photo (ex. plan fait par la mariée) : ajout,
// visibilité pour les intervenants, suppression.
import { useRef, useState } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Carte } from "@/components/ui/Carte";
import { messageErreur } from "@/lib/erreurs";
import {
  TYPES_ACCEPTES,
  ajouterDocument,
  changerVisibilite,
  supprimerDocument,
  type DocumentPlan,
} from "@/lib/documentsPlan";

export const estImage = (d: { type_mime: string }) => d.type_mime.startsWith("image/");

const VISIBILITES: { valeur: DocumentPlan["visibilite"]; texte: string }[] = [
  { valeur: "tous", texte: "Tous les intervenants qui voient le plan" },
  { valeur: "coordination", texte: "Seulement la coordination" },
];

export function ListeDocuments({
  documents,
  modifiable,
  onChange,
}: {
  documents: DocumentPlan[];
  modifiable: boolean;
  onChange: () => void;
}) {
  const [confirmer, setConfirmer] = useState<string | null>(null);
  const [erreur, setErreur] = useState("");
  if (!documents.length) return null;
  return (
    <ul className="mt-3 flex flex-col gap-3">
      {documents.map((d) => (
        <li key={d.id}>
          <Carte className="p-3">
            <a href={d.url ?? "#"} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">
              {estImage(d) && d.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={d.url} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-or-clair/40" />
              ) : (
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-creme text-3xl ring-1 ring-or-clair/40" aria-hidden>
                  📄
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{d.nom}</span>
                <span className="block text-sm text-or-fonce underline underline-offset-4">Ouvrir</span>
              </span>
            </a>
            {modifiable && (
              <div className="mt-3 flex flex-col gap-2">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-encre-doux">Visible dans les liens par :</span>
                  <select
                    value={d.visibilite}
                    onChange={async (e) => {
                      try {
                        await changerVisibilite(d.id, e.target.value as DocumentPlan["visibilite"]);
                        onChange();
                      } catch (err) {
                        setErreur(messageErreur(err as Error));
                      }
                    }}
                    className="min-h-[44px] rounded-xl bg-blanc px-3 ring-1 ring-or-clair"
                  >
                    {VISIBILITES.map((v) => (
                      <option key={v.valeur} value={v.valeur}>{v.texte}</option>
                    ))}
                  </select>
                </label>
                {confirmer === d.id ? (
                  <div className="flex gap-2">
                    <Bouton
                      variante="danger"
                      className="flex-1"
                      onClick={async () => {
                        try {
                          await supprimerDocument(d);
                          setConfirmer(null);
                          onChange();
                        } catch (err) {
                          setErreur(messageErreur(err as Error));
                        }
                      }}
                    >
                      Supprimer
                    </Bouton>
                    <Bouton variante="secondaire" className="flex-1" onClick={() => setConfirmer(null)}>
                      Annuler
                    </Bouton>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmer(d.id)} className="min-h-[40px] self-start text-sm text-alerte underline underline-offset-4">
                    Supprimer ce fichier
                  </button>
                )}
              </div>
            )}
          </Carte>
        </li>
      ))}
      {erreur && <p className="text-sm text-alerte">{erreur}</p>}
    </ul>
  );
}

export function AjoutDocument({ mariageId, onAjoute }: { mariageId: string; onAjoute: () => void }) {
  const champ = useRef<HTMLInputElement>(null);
  const [fichier, setFichier] = useState<File | null>(null);
  const [visibilite, setVisibilite] = useState<DocumentPlan["visibilite"]>("tous");
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState("");
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-encre-doux">
        Le plan fait par les mariés ou par le lieu, en PDF ou en photo (20 Mo au plus). Il apparaîtra dans l&apos;onglet
        « Plan de salle » des liens de vos intervenants.
      </p>
      <input
        ref={champ}
        type="file"
        accept={TYPES_ACCEPTES}
        className="hidden"
        onChange={(e) => {
          setErreur("");
          setFichier(e.target.files?.[0] ?? null);
        }}
      />
      <Bouton variante="secondaire" onClick={() => champ.current?.click()}>
        {fichier ? `📄 ${fichier.name}` : "Choisir le fichier"}
      </Bouton>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-medium">Qui pourra le voir ?</legend>
        {VISIBILITES.map((v) => (
          <label key={v.valeur} className="flex min-h-[44px] items-center gap-3 rounded-2xl bg-blanc px-4 ring-1 ring-or-clair/60">
            <input
              type="radio"
              name="visibilite"
              checked={visibilite === v.valeur}
              onChange={() => setVisibilite(v.valeur)}
              className="h-5 w-5 accent-[#A07E5E]"
            />
            <span className="text-sm">{v.texte}</span>
          </label>
        ))}
        <p className="text-xs text-encre-doux">
          Si le document contient les noms des invités, choisissez plutôt « Seulement la coordination » (le traiteur,
          par exemple, n&apos;en a pas besoin).
        </p>
      </fieldset>
      {erreur && <p className="text-sm text-alerte">{erreur}</p>}
      <Bouton
        disabled={!fichier || enCours}
        onClick={async () => {
          if (!fichier) return;
          setEnCours(true);
          setErreur("");
          try {
            await ajouterDocument(mariageId, fichier, visibilite);
            onAjoute();
          } catch (e) {
            setErreur(messageErreur(e as Error));
            setEnCours(false);
          }
        }}
      >
        {enCours ? "Envoi en cours…" : "Ajouter"}
      </Bouton>
    </div>
  );
}
