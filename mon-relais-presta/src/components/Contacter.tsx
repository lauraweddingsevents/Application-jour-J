"use client";
import { useState } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Carte } from "@/components/ui/Carte";
import { ZoneTexte } from "@/components/ui/ZoneTexte";
import { supabaseNavigateur } from "@/lib/supabase/navigateur";
import { messageErreur } from "@/lib/erreurs";
import { notifier } from "@/lib/notifier";

// Écrire à un membre : le message part par e-mail, il peut répondre directement
export function Contacter({
  membreId,
  nom,
  demandeId,
  texteBouton,
  messageInitial = "",
  variante = "secondaire",
}: {
  membreId: string;
  nom: string;
  demandeId?: string;
  texteBouton?: string;
  messageInitial?: string;
  variante?: "secondaire" | "discret";
}) {
  const [ouvert, setOuvert] = useState(false);
  const [message, setMessage] = useState(messageInitial);
  const [etat, setEtat] = useState<"saisie" | "envoi" | "envoye">("saisie");
  const [erreur, setErreur] = useState("");

  if (etat === "envoye")
    return (
      <p className="rounded-2xl bg-succes/10 p-3 text-center text-sm text-succes">
        ✓ Message envoyé à {nom}. Sa réponse arrivera dans votre boîte mail.
      </p>
    );
  if (!ouvert)
    return (
      <Bouton type="button" variante={variante} onClick={() => setOuvert(true)}>
        ✉️ {texteBouton ?? `Contacter ${nom}`}
      </Bouton>
    );
  return (
    <Carte className="flex flex-col gap-3 ring-2 ring-or-clair">
      <h2 className="font-medium">Écrire à {nom}</h2>
      <ZoneTexte id={`message-${membreId}`} libelle="Votre message" maxLength={1500} rows={4}
        value={message} onChange={(e) => setMessage(e.target.value)} />
      <p className="text-xs text-encre-doux">
        Le message lui est envoyé par e-mail. Votre adresse e-mail lui est communiquée pour qu&apos;il puisse vous répondre.
      </p>
      {erreur && <p className="text-sm text-alerte">{erreur}</p>}
      <Bouton
        type="button"
        disabled={message.trim().length < 5 || etat === "envoi"}
        onClick={async () => {
          setEtat("envoi");
          setErreur("");
          const { error } = await supabaseNavigateur().rpc("contacter_membre", {
            p_membre: membreId,
            p_message: message,
            p_demande: demandeId ?? null,
          });
          if (error) {
            setErreur(messageErreur(error));
            return setEtat("saisie");
          }
          notifier();
          setEtat("envoye");
        }}
      >
        {etat === "envoi" ? "Envoi…" : "Envoyer"}
      </Bouton>
      <Bouton type="button" variante="discret" onClick={() => setOuvert(false)}>Annuler</Bouton>
    </Carte>
  );
}
