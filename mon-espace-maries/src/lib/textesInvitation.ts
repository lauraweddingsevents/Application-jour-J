// Texte de l'e-mail d'invitation envoyé aux mariés quand Laura ouvre leur espace.
// Adapté à la langue du couple et à sa formule (en Coordination, les mariés tiennent
// eux-mêmes le rétroplanning, le budget et les prestataires).
import type { Langue } from "./calculs";
import type { Formule } from "./types";

export type Invitation = {
  sujet: string;
  titre: string;
  intro: string[];
  mot: { texte: string[]; signature: string };            // le mot de Laura, en tête
  liste: { titre: string; texte: string }[];
  fin: string[];
  installation: { titre: string; blocs: { titre: string; etapes: string[] }[]; notifications: string };
  bouton: string;
};

export function texteInvitation(langue: Langue, formule: Formule, prenom: string): Invitation {
  const coordination = formule !== "complete";
  if (langue === "en") {
    return {
      sujet: "Your wedding space is ready",
      titre: `Welcome to your wedding space, ${prenom}!`,
      mot: {
        texte: [
          "Dear couple,",
          "This wedding space is a new tool that I have created and set up myself, to make planning your wedding easier and to give you a clear view of your file. It is brand new and comes at no extra cost: I hope you will enjoy it.",
          "Please do not hesitate to share your feedback on the app and its interface, so that I can keep improving it.",
        ],
        signature: "Laura",
      },
      intro: [
        "Your private space is ready. It brings together everything about your wedding planning, on your phone as well as on your computer.",
        "Here is what you can do in it:",
      ],
      liste: [
        {
          titre: "Timeline",
          texte: coordination
            ? "Every step of your planning with its progress. Add your own steps and sub-steps, and update their status as you go: Laura follows your progress in real time."
            : "Every step of your planning and its progress, kept up to date by Laura.",
        },
        {
          titre: "Budget",
          texte: coordination
            ? "Fill in your expense items with the estimated and actual amounts, and reorder them as you like: differences and totals are calculated automatically, to the cent."
            : "The budget prepared by Laura: estimated, actual and difference for each item.",
        },
        {
          titre: "Payments",
          texte: "The payment schedule for Laura's services. After each bank transfer, tap “I've made my transfer”: Laura is notified and confirms it once received.",
        },
        {
          titre: "Documents",
          texte: coordination
            ? "Upload your signed quotes and contracts: Laura reviews them and leaves you a comment."
            : "The documents shared by Laura: contract, summaries, comparisons…",
        },
        {
          titre: "Suppliers",
          texte: coordination ? "Add your suppliers and their contact details, with the status of each contract." : "Your suppliers' contact details and the status of each contract.",
        },
        { titre: "Appointments and to-do list", texte: "Your upcoming appointments (you can add your own) and the small tasks Laura gives you, with a reminder before each deadline." },
        { titre: "Questionnaire for two", texte: "Each of you answers separately, then you discover your answers side by side, with Laura's view." },
        { titre: "Loved ones", texte: "Your witnesses and the people involved on the day, at a glance." },
        { titre: "Wedding day schedule", texte: "The programme of your day, updated live by Laura." },
        { titre: "Album", texte: "A QR code to place on the tables: your guests share their photos and videos, and you discover them the day after the wedding." },
      ],
      fin: [
        "To sign in, simply enter this email address: you will receive a sign-in link, no password needed. Each of you has your own access.",
      ],
      installation: {
        titre: "Install the app on your phone",
        blocs: [
          {
            titre: "On iPhone",
            etapes: [
              "Open the link below in Safari.",
              "Tap the Share button (the square with an arrow) at the bottom of the screen.",
              "Choose “Add to Home Screen”, then “Add”.",
              "From now on, open your space from the “EM” icon on your home screen.",
            ],
          },
          {
            titre: "On Android",
            etapes: [
              "Open the link below in Chrome.",
              "Tap the menu ⋮ at the top right.",
              "Choose “Install app” (or “Add to Home screen”), then confirm.",
              "From now on, open your space from the “EM” icon on your home screen.",
            ],
          },
        ],
        notifications: "To receive notifications (reminders, new appointments, confirmed payments): open the app from its icon, tap the bell, then “Turn on for this phone”.",
      },
      bouton: "Open my wedding space",
    };
  }
  return {
    sujet: "Votre espace mariés est prêt",
    titre: `Bienvenue dans votre espace mariés, ${prenom} !`,
    mot: {
      texte: [
        "Chers mariés,",
        "Cet espace mariés est un nouvel outil créé et mis en place par mes soins, pour vous faciliter l'organisation de votre mariage et pour que vous ayez une vue sur votre dossier. Il est donc tout nouveau, et sans frais supplémentaires : j'espère qu'il vous plaira.",
        "N'hésitez pas à me faire un retour sur cette application et cette interface, dans le but de l'améliorer.",
      ],
      signature: "Laura",
    },
    intro: [
      "Votre espace privé est prêt. Vous y retrouvez toute l'organisation de votre mariage, sur téléphone comme sur ordinateur.",
      "Voici ce que vous pouvez y faire :",
    ],
    liste: [
      {
        titre: "Rétroplanning",
        texte: coordination
          ? "Toutes les étapes de votre organisation et leur avancée. Ajoutez vos propres étapes et sous-étapes, et mettez à jour leur statut au fil de vos démarches : Laura suit votre avancée en temps réel."
          : "Toutes les étapes de votre organisation et leur avancée, tenues à jour par Laura.",
      },
      {
        titre: "Budget",
        texte: coordination
          ? "Renseignez vos postes de dépenses, avec le montant estimé et le montant réel, et classez-les comme vous le souhaitez : les écarts et les totaux se calculent tout seuls, au centime près."
          : "Le budget établi par Laura : estimé, réel et écart pour chaque poste.",
      },
      {
        titre: "Paiements",
        texte: "L'échéancier de la prestation de Laura. Après chaque virement, touchez « J'ai fait mon virement » : Laura est prévenue et le confirme à réception.",
      },
      {
        titre: "Documents",
        texte: coordination
          ? "Déposez vos devis et contrats signés : Laura les relit et vous laisse un commentaire."
          : "Les documents partagés par Laura : contrat, récapitulatifs, comparatifs…",
      },
      {
        titre: "Prestataires",
        texte: coordination ? "Ajoutez vos prestataires et leurs coordonnées, avec l'état de chaque contrat." : "Les coordonnées de vos prestataires et l'état de chaque contrat.",
      },
      { titre: "Rendez-vous et À faire", texte: "Vos prochains rendez-vous (vous pouvez ajouter les vôtres) et les petites missions confiées par Laura, avec un rappel avant chaque date butoir." },
      { titre: "Questionnaire à deux", texte: "Chacun répond de son côté, puis vous découvrez vos réponses côte à côte, avec l'avis de Laura." },
      { titre: "Proches", texte: "Vos témoins et les proches impliqués le jour J, en un coup d'œil." },
      { titre: "Déroulé du jour J", texte: "Le programme de votre journée, mis à jour en direct par Laura." },
      { titre: "Album", texte: "Un QR code à poser sur les tables : vos invités partagent leurs photos et vidéos, que vous découvrez le lendemain du mariage." },
    ],
    fin: [
      "Pour vous connecter, saisissez simplement cette adresse e-mail : vous recevrez un lien de connexion, sans mot de passe. Chacun de vous a son propre accès.",
    ],
    installation: {
      titre: "Installer l'appli sur votre téléphone",
      blocs: [
        {
          titre: "Sur iPhone",
          etapes: [
            "Ouvrez le lien ci-dessous avec Safari.",
            "Touchez le bouton Partager (le carré avec une flèche), en bas de l'écran.",
            "Choisissez « Sur l'écran d'accueil », puis « Ajouter ».",
            "Ouvrez désormais votre espace depuis l'icône « EM » de votre écran d'accueil.",
          ],
        },
        {
          titre: "Sur Android",
          etapes: [
            "Ouvrez le lien ci-dessous avec Chrome.",
            "Touchez le menu ⋮ en haut à droite.",
            "Choisissez « Installer l'application » (ou « Ajouter à l'écran d'accueil »), puis confirmez.",
            "Ouvrez désormais votre espace depuis l'icône « EM » de votre écran d'accueil.",
          ],
        },
      ],
      notifications: "Pour recevoir les notifications (rappels, nouveaux rendez-vous, paiements confirmés) : ouvrez l'appli depuis son icône, touchez la cloche, puis « Activer sur ce téléphone ».",
    },
    bouton: "Ouvrir mon espace mariés",
  };
}
