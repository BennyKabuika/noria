/**
 * Content of the dedicated solution pages (/solutions/[slug]): one per team, one per sector.
 * Team pages reuse the label, uses and documents of the landing "teams" section; sector pages carry their own.
 * Demo questions and answers are examples built on fictitious documents (the page says so).
 */
import { type AnswerType, type SectorIcon, copy } from "@/content/landing";
import type { Lang } from "@/lib/i18n";

type Demo = { q: string; a: string; type: AnswerType; src: string };
type Pair = { title: string; text: string };

type Base = {
  slug: string;
  title: string;
  sub: string;
  /** Played in turn by the animated demo. `src` starts with a document name from `docs` to light it up. */
  demo: Demo[];
  outcomes: Pair[];
  /** Three alternating rows: validation, unanswered questions, access. */
  rows: [Pair, Pair, Pair];
  gaps: string[];
  /** Visibility options shown on the access row; the second one is selected. */
  scope: string[];
};
type Raw = (Base & { kind: "team"; team: string }) | (Base & { kind: "sector"; sector: SectorIcon; uses: Pair[]; docs: string[] });

export type Solution = Base & { kind: "team" | "sector"; label: string; uses: Pair[]; docs: string[] };

const fr: Raw[] = [
  {
    kind: "team",
    team: "rh",
    slug: "rh",
    title: "Les réponses RH, sans file d'attente.",
    sub: "Congés, télétravail, avantages : NORIA répond à partir de vos accords et politiques validés, en citant l'article exact. Vos équipes RH gardent leur temps pour ce qui demande vraiment un humain.",
    demo: [
      { q: "Combien de jours de congés puis-je reporter sur l'année prochaine ?", a: "Jusqu'à 5 jours ouvrés, à poser avant le 31 mars, avec l'accord de votre manager.", type: "rule", src: "Accords d'entreprise · Art. 6 · p. 4" },
      { q: "Combien de jours ai-je pour un déménagement ?", a: "1 jour de congé exceptionnel par an, sur présentation d'un justificatif de domicile.", type: "rule", src: "Règlement intérieur · §3.2 · p. 7" },
      { q: "La mutuelle rembourse-t-elle les lunettes de mon fils ?", a: "Aucun document validé ne détaille ce remboursement. Votre question est transmise à l'équipe RH, qui vous répondra directement.", type: "none", src: "Transmis à l'équipe RH" },
    ],
    outcomes: [
      { title: "Moins de sollicitations répétitives", text: "Les questions courantes trouvent leur réponse sans passer par la boîte mail des RH." },
      { title: "Une seule version de la règle", text: "Chacun lit la même réponse, tirée du même document validé et à jour." },
      { title: "Des contenus qui s'améliorent", text: "Les questions sans réponse montrent quels documents rédiger ou clarifier." },
    ],
    rows: [
      { title: "Vous décidez de ce qui fait foi", text: "Un accord importé reste en brouillon tant qu'un administrateur ne l'a pas approuvé. Une nouvelle version repasse en validation, l'ancienne reste dans l'historique." },
      { title: "Voyez ce que les salariés cherchent", text: "Chaque question restée sans réponse remonte dans le tableau de bord, avec son nombre d'occurrences. Vous savez quoi documenter en priorité." },
      { title: "Les sujets confidentiels le restent", text: "Un document peut être visible par tous, réservé aux RH ou aux administrateurs. NORIA n'utilise que ce que la personne a le droit de lire." },
    ],
    gaps: ["Prime de cooptation : montant et conditions", "Don de jours de repos à un collègue", "Congé de proche aidant"],
    scope: ["Tous", "RH", "Managers", "Admins"],
  },
  {
    kind: "team",
    team: "onboarding",
    slug: "integration",
    title: "Un premier mois sans question « bête ».",
    sub: "Badge, matériel, outils, interlocuteurs : NORIA transforme votre livret d'accueil en conversation. Le nouvel arrivant trouve seul, à toute heure, et son manager n'est plus le seul point d'entrée.",
    demo: [
      { q: "Je commence lundi : comment se passe le premier jour ?", a: "Accueil à 9 h au siège : remise du badge, puis de l'ordinateur par le service informatique, et déjeuner avec votre manager.", type: "rule", src: "Livret d'accueil · Jour 1 · p. 2" },
      { q: "Qui contacter pour une question sur ma paie ?", a: "Le service paie, via le formulaire « Paie » de l'intranet. En cas d'urgence, votre correspondant RH indiqué dans l'organigramme.", type: "rule", src: "Organigramme · Fonctions support · p. 3" },
      { q: "Que veut dire « exigence bienveillante » dans nos valeurs ?", a: "Viser un haut niveau de qualité en aidant chacun à y arriver : on dit clairement ce qui ne va pas, et on propose son aide.", type: "info", src: "Charte des valeurs · Valeur 2 · p. 1" },
    ],
    outcomes: [
      { title: "Autonomes plus vite", text: "Les réponses aux questions du premier mois sont disponibles dès le premier jour." },
      { title: "Des managers moins sollicités", text: "Les questions pratiques ne passent plus toutes par le manager ou le voisin de bureau." },
      { title: "La culture, expliquée", text: "Les valeurs et les façons de travailler sont racontées avec vos mots, pas avec des généralités." },
    ],
    rows: [
      { title: "Un livret d'accueil qui reste juste", text: "Mettez à jour le livret et faites-le valider : NORIA répond aussitôt avec la nouvelle version, et plus jamais avec l'ancienne." },
      { title: "Repérez ce qui manque à l'accueil", text: "Si dix nouveaux arrivants posent la même question sans réponse, vous le voyez, et vous savez quoi ajouter au parcours." },
      { title: "Chacun voit ce qui le concerne", text: "Les informations propres à un site ou à un département ne s'affichent qu'aux personnes concernées." },
    ],
    gaps: ["Parking : places pour les nouveaux arrivants", "Délai pour recevoir la carte de mutuelle", "Entretien de mi-période d'essai"],
    scope: ["Tous", "Site de Lyon", "Managers", "Admins"],
  },
  {
    kind: "team",
    team: "managers",
    slug: "managers",
    title: "La bonne procédure, au moment où le manager en a besoin.",
    sub: "Entretiens annuels, recrutements, absences, situations délicates : NORIA donne au manager la procédure à jour et les bons interlocuteurs, sources à l'appui, sans interprétation personnelle.",
    demo: [
      { q: "Quand dois-je avoir terminé les entretiens annuels ?", a: "Avant le 15 février. La grille est signée par vous et votre collaborateur, puis déposée dans l'outil RH.", type: "rule", src: "Procédure d'entretien · §2 · p. 2" },
      { q: "Je veux recruter un CDD de 6 mois : quelles validations ?", a: "Celle de votre directeur de pôle, puis du contrôle de gestion pour le budget. Comptez 10 jours ouvrés avant la publication de l'offre.", type: "rule", src: "Processus de recrutement · Étape 1 · p. 1" },
      { q: "Un collaborateur me confie des difficultés personnelles, que faire ?", a: "Le guide recommande d'écouter sans chercher à tout résoudre seul, puis d'orienter vers les RH ou le service d'écoute, en respectant la confidentialité.", type: "reco", src: "Guide du manager · Accompagner · p. 9" },
    ],
    outcomes: [
      { title: "La même règle dans toutes les équipes", text: "Deux managers, une seule réponse : celle des documents validés, pas celle de l'habitude locale." },
      { title: "Moins d'erreurs de procédure", text: "Délais, signatures, validations : les étapes sont moins souvent oubliées quand la procédure répond." },
      { title: "Plus de temps pour l'équipe", text: "Moins de temps à chercher la règle, plus de temps pour l'appliquer avec discernement." },
    ],
    rows: [
      { title: "Une seule version des procédures", text: "Quand les RH publient la nouvelle campagne d'entretiens, l'ancienne procédure est archivée : personne ne répond avec le calendrier de l'an dernier." },
      { title: "Voyez où les managers bloquent", text: "Les questions récurrentes sans réponse indiquent les procédures à écrire ou à simplifier." },
      { title: "Un guide réservé aux managers", text: "Le guide du manager peut n'être visible que des managers, tandis que la charte éthique reste ouverte à tous." },
    ],
    gaps: ["Rupture conventionnelle : étapes et délais", "Augmentation hors campagne annuelle", "Retour après un arrêt maladie long"],
    scope: ["Tous", "Managers", "RH", "Admins"],
  },
  {
    kind: "team",
    team: "finance",
    slug: "finance",
    title: "Moins de notes de frais refusées. Moins d'allers-retours.",
    sub: "Plafonds, justificatifs, seuils de validation, délégations : NORIA répond avec la politique de l'entreprise et cite l'article. Les budgets non publiés restent réservés aux bons profils.",
    demo: [
      { q: "Quel est le plafond pour un dîner avec un client ?", a: "40 € HT par convive, justificatif et nom des invités obligatoires. Au-delà, validation de votre directeur de pôle.", type: "rule", src: "Politique voyages et frais · §4 · p. 2" },
      { q: "À partir de quel montant faut-il trois devis ?", a: "À partir de 5 000 € HT. Entre 1 000 et 5 000 € HT, deux devis suffisent.", type: "rule", src: "Procédure achats · Seuils · p. 3" },
      { q: "Qui peut signer un bon de commande de 30 000 € ?", a: "Le directeur financier ou le directeur général, selon les délégations en vigueur.", type: "rule", src: "Délégations de signature · Annexe 1 · p. 5" },
    ],
    outcomes: [
      { title: "Des dépenses conformes du premier coup", text: "Les collaborateurs connaissent la règle avant de dépenser, pas au moment du refus." },
      { title: "Moins de questions à la comptabilité", text: "Plafonds, délais et justificatifs ne passent plus par la boîte mail de l'équipe finance." },
      { title: "Des seuils respectés", text: "Devis, validations et délégations sont expliqués à chaque demandeur, de la même façon." },
    ],
    rows: [
      { title: "La politique validée, et seulement elle", text: "Le brouillon de la future politique de frais n'est jamais utilisé. Le jour où il est approuvé, NORIA applique la nouvelle version." },
      { title: "Voyez les zones grises", text: "Les questions sans réponse révèlent les cas que la politique ne couvre pas encore." },
      { title: "Les chiffres sensibles restent à la finance", text: "Budgets, prévisions et grilles internes peuvent être réservés au département finance : NORIA ne les cite à personne d'autre." },
    ],
    gaps: ["Frais kilométriques en véhicule électrique", "Remboursement d'un abonnement de coworking", "Achat avec une carte personnelle à l'étranger"],
    scope: ["Tous", "Finance", "Direction", "Admins"],
  },
  {
    kind: "team",
    team: "it",
    slug: "informatique",
    title: "Le premier niveau de support, disponible tout le temps.",
    sub: "Mot de passe, VPN, matériel, demandes d'accès, incident de sécurité : NORIA répond avec vos procédures validées avant même qu'un ticket ne soit ouvert. Votre équipe se concentre sur ce qui demande un technicien.",
    demo: [
      { q: "Mon VPN ne se connecte plus depuis ce matin, que faire ?", a: "Redémarrez le client VPN, puis vérifiez que votre mot de passe n'a pas expiré. Si l'erreur persiste, ouvrez un ticket « Accès distant ».", type: "rule", src: "Procédures support · VPN · p. 4" },
      { q: "J'ai oublié mon ordinateur portable dans le train.", a: "Appelez tout de suite le support au 4400 pour bloquer l'appareil, puis déclarez la perte à votre manager sous 24 h.", type: "rule", src: "Politique de sécurité · Incidents · p. 6" },
      { q: "Puis-je installer un logiciel de retouche photo gratuit ?", a: "Non : seuls les logiciels du catalogue interne sont autorisés. Vous pouvez demander l'ajout d'un logiciel depuis le portail.", type: "rule", src: "Charte informatique · Art. 5 · p. 3" },
    ],
    outcomes: [
      { title: "Moins de tickets simples", text: "Les demandes courantes trouvent leur réponse en libre-service, avant d'arriver au support." },
      { title: "Les bons réflexes de sécurité", text: "Perte, vol ou courriel suspect : chacun suit les étapes dans le bon ordre." },
      { title: "Une documentation qui progresse", text: "Les questions sans réponse montrent quelles procédures manquent ou prêtent à confusion." },
    ],
    rows: [
      { title: "Des procédures fiables", text: "Seules les procédures approuvées par l'équipe informatique servent aux réponses. Une procédure obsolète est archivée, pas oubliée." },
      { title: "Repérez les demandes qui reviennent", text: "Le tableau de bord montre les sujets les plus demandés et ceux qui restent sans réponse : de quoi prioriser la documentation." },
      { title: "Les modes opératoires restent internes", text: "Les procédures d'administration peuvent être réservées à l'équipe informatique, les procédures utilisateurs restant ouvertes à tous." },
    ],
    gaps: ["Double authentification sur un nouveau téléphone", "Accès au dossier partagé d'un autre service", "Écran supplémentaire pour le télétravail"],
    scope: ["Tous", "Informatique", "Managers", "Admins"],
  },
  {
    kind: "team",
    team: "compliance",
    slug: "juridique",
    title: "Des règles de conduite connues de tous.",
    sub: "Cadeaux, conflits d'intérêts, données personnelles, alerte : NORIA répond avec votre code de conduite et vos politiques validées. Chaque document a sa version et sa date d'effet, chaque action sensible est journalisée.",
    demo: [
      { q: "Un fournisseur m'invite à un match de foot, puis-je accepter ?", a: "Seulement si la valeur est inférieure à 150 € et après déclaration à votre manager. Pendant un appel d'offres, toute invitation est refusée.", type: "rule", src: "Politique anticorruption · §3 · p. 4" },
      { q: "Puis-je envoyer un fichier clients à un prestataire ?", a: "Seulement si un contrat avec clause de protection des données est signé, et via l'espace d'échange sécurisé, jamais par courriel.", type: "rule", src: "Politique RGPD · Transferts · p. 7" },
      { q: "Comment signaler un comportement contraire à l'éthique ?", a: "Par la plateforme d'alerte, de façon confidentielle, ou auprès du référent éthique. Aucune sanction ne peut viser un lanceur d'alerte de bonne foi.", type: "rule", src: "Procédure d'alerte · §1 · p. 1" },
    ],
    outcomes: [
      { title: "Des règles comprises", text: "La politique devient une réponse claire à une question concrète, plutôt qu'un PDF de quarante pages." },
      { title: "Moins de situations à risque", text: "Les collaborateurs vérifient avant d'agir, pas après." },
      { title: "Une traçabilité complète", text: "Versions, dates d'effet et journal d'audit : vous savez quelle règle s'appliquait, et quand." },
    ],
    rows: [
      { title: "Versions et dates d'effet", text: "Chaque nouvelle version d'une politique repasse en validation. L'historique reste consultable, avec la date d'entrée en vigueur de chaque version." },
      { title: "Détectez les zones de risque", text: "Les questions sans réponse révèlent les situations que vos politiques ne couvrent pas encore." },
      { title: "Des dossiers sensibles bien gardés", text: "Les procédures d'enquête interne ou les analyses juridiques peuvent être réservées à l'équipe conformité." },
    ],
    gaps: ["Cadeaux de fin d'année à un client public", "IA externe et données clients", "Mandat électif et conflit d'intérêts"],
    scope: ["Tous", "Conformité", "Direction", "Admins"],
  },
  {
    kind: "sector",
    sector: "factory",
    slug: "industrie",
    title: "Les consignes du site, accessibles depuis l'atelier.",
    sub: "Sécurité, qualité, maintenance, règles propres à chaque site : NORIA répond avec vos procédures validées, sur un poste partagé ou un téléphone. Installé sur vos serveurs, il fonctionne aussi sur un réseau isolé.",
    demo: [
      { q: "Quels équipements de protection pour la zone de peinture ?", a: "Masque à cartouche A2P2, combinaison jetable, gants nitrile et lunettes étanches. Les cartouches sont changées chaque semaine.", type: "rule", src: "Consignes de sécurité · Zone C · p. 3" },
      { q: "Un chariot a heurté un rack, que dois-je faire ?", a: "Balisez la zone, ne déchargez pas le rack, prévenez le chef d'équipe et déclarez l'incident dans l'outil HSE avant la fin du poste.", type: "rule", src: "Procédure incidents · §2 · p. 2" },
      { q: "Quelle tolérance pour les pièces de la série B ?", a: "± 0,05 mm sur le diamètre intérieur, avec le contrôle d'une pièce sur vingt, consigné sur la fiche de suivi.", type: "rule", src: "Manuel qualité · Série B · p. 11" },
    ],
    uses: [
      { title: "Sécurité au poste", text: "Équipements de protection, consignes par zone, conduite à tenir en cas d'accident." },
      { title: "Qualité", text: "Tolérances, contrôles et traitement des non-conformités, selon le manuel en vigueur." },
      { title: "Règles de site", text: "Chaque site a ses consignes : NORIA répond avec celles du bon site." },
      { title: "Intérimaires", text: "Les règles essentielles disponibles dès le premier poste, sans attendre une formation." },
    ],
    docs: ["Consignes de sécurité", "Procédure incidents", "Manuel qualité", "Plan de prévention"],
    outcomes: [
      { title: "Les consignes au bon endroit", text: "Plus besoin de chercher le classeur ou d'attendre le chef d'équipe pour une règle écrite." },
      { title: "Une seule version des procédures", text: "Un manuel qualité mis à jour remplace l'ancien partout, le jour même." },
      { title: "Des intérimaires opérationnels", text: "Les règles du site sont expliquées dès l'arrivée, avec des mots simples." },
    ],
    rows: [
      { title: "Des procédures validées par le HSE et la qualité", text: "Une consigne n'est utilisée qu'une fois approuvée. Une nouvelle version repasse en validation, l'ancienne est archivée." },
      { title: "Voyez ce que demande le terrain", text: "Les questions sans réponse indiquent les consignes manquantes ou mal comprises dans les ateliers." },
      { title: "Chaque site, ses consignes", text: "Un document peut être limité à un site ou à un département : chacun reçoit la règle qui s'applique chez lui." },
    ],
    gaps: ["Consignes en cas de canicule dans l'entrepôt", "Habilitation nécessaire pour la nacelle", "Tri des déchets de solvants"],
    scope: ["Tous", "Site de Lyon", "Qualité", "Admins"],
  },
  {
    kind: "sector",
    sector: "health",
    slug: "sante",
    title: "Les protocoles de l'établissement, sans que rien n'en sorte.",
    sub: "Protocoles, hygiène, organisation des services, ressources humaines : NORIA répond avec vos documents validés. Avec l'IA locale, les questions et les documents restent dans votre établissement.",
    demo: [
      { q: "Quelle conduite tenir après un accident d'exposition au sang ?", a: "Nettoyez à l'eau et au savon, rincez, puis désinfectez pendant 5 minutes. Contactez le médecin référent dans l'heure et déclarez l'accident.", type: "rule", src: "Protocole AES · Étapes · p. 1" },
      { q: "Comment demander un échange de planning ?", a: "Au moins 15 jours à l'avance, par le formulaire du cadre de santé, avec l'accord du collègue concerné.", type: "rule", src: "Organisation des services · Plannings · p. 4" },
      { q: "Puis-je photographier une plaie avec mon téléphone personnel ?", a: "Non. Utilisez uniquement la tablette du service et versez la photo au dossier du patient.", type: "rule", src: "Charte informatique · Données de santé · p. 2" },
    ],
    uses: [
      { title: "Protocoles", text: "Hygiène, accidents d'exposition, circuit du médicament : la version en vigueur." },
      { title: "Organisation", text: "Plannings, remplacements, astreintes et interlocuteurs de chaque service." },
      { title: "Nouveaux soignants", text: "Les règles de l'établissement accessibles dès la première garde, intérimaires compris." },
      { title: "Données de santé", text: "Ce qui est permis, ou non, avec les données des patients." },
    ],
    docs: ["Protocole AES", "Organisation des services", "Règles d'hygiène", "Charte informatique"],
    outcomes: [
      { title: "Des protocoles à jour, partout", text: "Fini la version imprimée périmée au fond d'un tiroir : la réponse vient du protocole validé." },
      { title: "Moins d'interruptions pour les cadres", text: "Les questions d'organisation trouvent leur réponse sans passer par le cadre de santé." },
      { title: "Des données qui restent chez vous", text: "Installation sur vos serveurs et IA locale : rien ne quitte l'établissement." },
    ],
    rows: [
      { title: "Des protocoles validés par les bonnes personnes", text: "Un protocole importé reste en attente jusqu'à sa validation. Chaque révision repasse par le même circuit." },
      { title: "Voyez les questions des équipes", text: "Les questions sans réponse indiquent quels protocoles rédiger ou clarifier." },
      { title: "Des documents par service", text: "Un protocole de réanimation peut être réservé au service concerné, tandis que les règles d'hygiène restent ouvertes à tous." },
    ],
    gaps: ["Conduite à tenir en cas de fugue d'un résident", "Remplacement de nuit d'un collègue absent", "Conservation des médicaments au froid"],
    scope: ["Tous", "Soins", "Cadres", "Admins"],
  },
  {
    kind: "sector",
    sector: "bank",
    slug: "banque-assurance",
    title: "Déontologie et conformité, à chaque question.",
    sub: "Règles de conduite, connaissance client, conflits d'intérêts, procédures internes : NORIA répond avec vos documents validés. Quand rien ne répond, il le dit et oriente vers la conformité.",
    demo: [
      { q: "Puis-je accepter l'invitation d'un fournisseur à un match ?", a: "Seulement si la valeur est inférieure à 150 € et après déclaration au déontologue. Pendant une mise en concurrence, toute invitation est refusée.", type: "rule", src: "Code de déontologie · §4 · p. 6" },
      { q: "Quels justificatifs pour ouvrir un compte professionnel ?", a: "Extrait Kbis de moins de 3 mois, pièce d'identité du dirigeant, statuts signés et justificatif d'adresse du siège.", type: "rule", src: "Procédure connaissance client · Entreprises · p. 3" },
      { q: "Un client me demande conseil pour le placement de sa belle-mère.", a: "Aucun document validé ne traite ce cas. Votre question est transmise au service conformité.", type: "none", src: "Transmis au service conformité" },
    ],
    uses: [
      { title: "Déontologie", text: "Cadeaux, invitations, opérations personnelles : la règle applicable." },
      { title: "Connaissance client", text: "Pièces à demander, vigilance renforcée, circuits de validation." },
      { title: "Procédures internes", text: "Opérations courantes et exceptions, expliquées étape par étape." },
      { title: "Traçabilité", text: "Versions des documents, dates d'effet et journal d'audit." },
    ],
    docs: ["Code de déontologie", "Procédure connaissance client", "Politique conflits d'intérêts", "Procédures internes"],
    outcomes: [
      { title: "Une conformité appliquée", text: "Les règles sont consultées au moment où la question se pose, pas seulement lors de la formation annuelle." },
      { title: "Des réponses homogènes en agence", text: "Chaque conseiller reçoit la même réponse, tirée de la même procédure." },
      { title: "Le doute remonte", text: "Quand aucun document ne répond, NORIA le dit et oriente vers la conformité au lieu d'improviser." },
    ],
    rows: [
      { title: "Des procédures validées par la conformité", text: "Rien n'est utilisé avant approbation. Chaque version garde sa date d'effet, pour savoir quelle règle s'appliquait à quel moment." },
      { title: "Repérez les cas non couverts", text: "Les questions sans réponse signalent les situations à documenter avant qu'elles ne deviennent un risque." },
      { title: "Des documents réservés", text: "Les procédures de contrôle interne peuvent être réservées aux équipes conformité et audit." },
    ],
    gaps: ["Opérations sur titres d'un proche", "Clients résidant à l'étranger : pièces requises", "Réclamation reçue sur un réseau social"],
    scope: ["Tous", "Conformité", "Agences", "Admins"],
  },
  {
    kind: "sector",
    sector: "store",
    slug: "commerce",
    title: "La même réponse dans chaque agence, chaque magasin.",
    sub: "Caisse, retours, promotions, relation client : NORIA répond avec les règles du réseau, quelle que soit l'ancienneté de la personne au comptoir.",
    demo: [
      { q: "Comment traiter un retour client sans ticket de caisse ?", a: "Échange ou avoir uniquement, jamais de remboursement, après avoir retrouvé la vente par carte bancaire ou carte de fidélité.", type: "rule", src: "Procédures magasin · Retours · p. 5" },
      { q: "La remise de 20 % s'applique-t-elle aux articles soldés ?", a: "Non : les remises ne se cumulent pas, sauf mention contraire sur l'affiche de l'opération.", type: "rule", src: "Guide des opérations commerciales · §2 · p. 1" },
      { q: "Un client devient agressif en caisse, que faire ?", a: "Le guide recommande de garder une voix calme, de proposer de poursuivre l'échange à l'écart et d'appeler le responsable du magasin.", type: "reco", src: "Guide relation client · Situations tendues · p. 8" },
    ],
    uses: [
      { title: "Caisse", text: "Retours, remboursements, moyens de paiement, clôture." },
      { title: "Opérations commerciales", text: "Conditions des promotions, cumul des remises, dates de validité." },
      { title: "Relation client", text: "Réclamations, situations tendues, gestes commerciaux autorisés." },
      { title: "Saisonniers", text: "Les règles du réseau disponibles dès le premier jour de contrat." },
    ],
    docs: ["Procédures magasin", "Guide des opérations commerciales", "Guide relation client", "Règlement intérieur"],
    outcomes: [
      { title: "Une expérience client cohérente", text: "Le client reçoit la même réponse dans chaque point de vente." },
      { title: "Des équipes autonomes", text: "Les vendeurs trouvent la règle sans appeler le siège ni le responsable." },
      { title: "Des saisonniers opérationnels", text: "Les procédures essentielles sont accessibles dès la première journée." },
    ],
    rows: [
      { title: "Le siège publie, le réseau applique", text: "Une procédure validée par le siège s'applique aussitôt dans tout le réseau. L'ancienne version est archivée." },
      { title: "Voyez ce que demandent les points de vente", text: "Les questions récurrentes sans réponse montrent quelles procédures clarifier en priorité." },
      { title: "Des règles par région", text: "Les règles propres à une région ou à un format de magasin ne sont visibles que là où elles s'appliquent." },
    ],
    gaps: ["Retour en magasin d'un achat en ligne", "Paiement en plusieurs fois au-delà de 1 000 €", "Horaires des dimanches de décembre"],
    scope: ["Tous", "Région Ouest", "Responsables", "Admins"],
  },
  {
    kind: "sector",
    sector: "public",
    slug: "secteur-public",
    title: "Un assistant pour vos agents, hébergé où vous le décidez.",
    sub: "Carrière, congés, commande publique, procédures internes : NORIA répond avec vos documents validés. Installé sur vos serveurs avec des modèles open source, il n'envoie aucune donnée à l'extérieur.",
    demo: [
      { q: "Quelles sont les conditions d'un congé de formation ?", a: "Trois ans de services effectifs, une demande au moins 90 jours avant le début de la formation et l'accord de l'autorité territoriale.", type: "rule", src: "Guide du personnel · Formation · p. 12" },
      { q: "À partir de quel montant faut-il mettre en concurrence ?", a: "À partir de 40 000 € HT, la procédure interne impose au moins trois devis et la validation du service de la commande publique.", type: "rule", src: "Guide de la commande publique · Seuils · p. 2" },
      { q: "Puis-je exercer une activité d'auto-entrepreneur en plus de mon poste ?", a: "Seulement après déclaration et autorisation de votre autorité hiérarchique, avec le formulaire « Cumul d'activités ».", type: "rule", src: "Guide du personnel · Cumul · p. 18" },
    ],
    uses: [
      { title: "Carrière", text: "Congés, formation, temps partiel, cumul d'activités." },
      { title: "Commande publique", text: "Seuils, procédures, pièces à fournir, circuits de validation." },
      { title: "Procédures internes", text: "Courriers, délégations de signature, organisation des services." },
      { title: "Accueil des agents", text: "Les règles de la collectivité accessibles dès la prise de poste." },
    ],
    docs: ["Guide du personnel", "Guide de la commande publique", "Règlement intérieur", "Charte informatique"],
    outcomes: [
      { title: "Des agents mieux informés", text: "Les réponses sur la carrière sont disponibles sans solliciter le service RH." },
      { title: "Des procédures respectées", text: "Les seuils et les circuits de validation sont rappelés à chaque demande." },
      { title: "La maîtrise de vos données", text: "Vos serveurs, des modèles open source, aucune donnée transmise à l'extérieur." },
    ],
    rows: [
      { title: "Les documents validés par vos services", text: "Une note importée n'est utilisée qu'après approbation. Les versions successives restent consultables avec leur date d'effet." },
      { title: "Repérez les questions récurrentes", text: "Les questions sans réponse indiquent les notes de service à rédiger ou à mettre à jour." },
      { title: "Des documents par direction", text: "Chaque direction peut réserver ses procédures à ses propres agents." },
    ],
    gaps: ["Télétravail en cas de pic de pollution", "Frais de déplacement pendant une formation", "Compte épargne-temps : plafond annuel"],
    scope: ["Tous", "Direction des finances", "Encadrement", "Admins"],
  },
  {
    kind: "sector",
    sector: "consulting",
    slug: "conseil",
    title: "Des consultants autonomes, même loin du siège.",
    sub: "Frais de mission, méthodes, modèles, confidentialité : NORIA répond avec les documents du cabinet, chez le client comme au bureau.",
    demo: [
      { q: "Quelles dépenses sont refacturables en mission ?", a: "Transport, hébergement et repas, dans la limite des plafonds du contrat client. Les frais de représentation ne le sont jamais.", type: "rule", src: "Politique de frais de mission · §3 · p. 2" },
      { q: "Où trouver le modèle de compte rendu de comité de pilotage ?", a: "Dans la bibliothèque méthodes, dossier « Gouvernance ». Utilisez la version 2026 : la précédente est archivée.", type: "rule", src: "Guide méthodologique · Modèles · p. 4" },
      { q: "Puis-je utiliser un outil d'IA externe avec les données d'un client ?", a: "Non, sauf accord écrit du client et validation de l'associé responsable de la mission.", type: "rule", src: "Charte de confidentialité · Données clients · p. 3" },
    ],
    uses: [
      { title: "Missions", text: "Refacturation, déplacements et règles propres à chaque client." },
      { title: "Méthodes", text: "Modèles, livrables types et bonnes pratiques du cabinet." },
      { title: "Confidentialité", text: "Ce qui peut sortir du cabinet, ou non, et dans quelles conditions." },
      { title: "Jeunes consultants", text: "Autonomes sur les règles internes dès les premières semaines." },
    ],
    docs: ["Politique de frais de mission", "Guide méthodologique", "Charte de confidentialité", "Livret d'accueil"],
    outcomes: [
      { title: "Moins de temps non facturable", text: "Les consultants trouvent la règle ou le modèle sans interrompre un associé." },
      { title: "Des pratiques homogènes", text: "Chaque mission suit les mêmes méthodes, issues des mêmes documents validés." },
      { title: "La confidentialité respectée", text: "Les règles sur les données clients sont rappelées au moment où la question se pose." },
    ],
    rows: [
      { title: "Une bibliothèque méthodes validée", text: "Seuls les modèles et guides approuvés servent aux réponses. Les anciennes versions sont archivées." },
      { title: "Voyez ce qui manque aux consultants", text: "Les questions sans réponse montrent quels guides ou modèles ajouter à la bibliothèque." },
      { title: "Des documents par practice", text: "Les méthodes d'une practice peuvent être réservées à ses consultants." },
    ],
    gaps: ["Frais de garde d'enfant pendant un déplacement", "Journée de formation interne : facturable ?", "Modèle de lettre de mission en anglais"],
    scope: ["Tous", "Practice Finance", "Associés", "Admins"],
  },
];

const en: Raw[] = [
  {
    kind: "team",
    team: "rh",
    slug: "rh",
    title: "HR answers, without the queue.",
    sub: "Leave, remote work, benefits: NORIA answers from your approved agreements and policies, citing the exact article. Your HR team keeps its time for what really needs a person.",
    demo: [
      { q: "How many days of leave can I carry over to next year?", a: "Up to 5 working days, to be taken before 31 March, with your manager's approval.", type: "rule", src: "Collective agreements · Art. 6 · p. 4" },
      { q: "How many days off do I get when I move house?", a: "1 day of special leave per year, on presentation of proof of address.", type: "rule", src: "Company rules · §3.2 · p. 7" },
      { q: "Does our health plan cover my son's glasses?", a: "No approved document covers this reimbursement. Your question has been passed to the HR team, who will reply directly.", type: "none", src: "Passed to the HR team" },
    ],
    outcomes: [
      { title: "Fewer repeat requests", text: "Everyday questions get answered without going through the HR inbox." },
      { title: "One version of the rule", text: "Everyone reads the same answer, drawn from the same approved, up-to-date document." },
      { title: "Content that gets better", text: "Unanswered questions show which documents to write or clarify." },
    ],
    rows: [
      { title: "You decide what is authoritative", text: "An imported agreement stays a draft until an admin approves it. A new version goes back through approval; the old one stays in the history." },
      { title: "See what employees look for", text: "Every unanswered question shows up on the dashboard with how often it was asked, so you know what to document first." },
      { title: "Confidential topics stay confidential", text: "A document can be visible to everyone, to HR only or to admins only. NORIA only uses what the person is allowed to read." },
    ],
    gaps: ["Referral bonus: amount and conditions", "Donating rest days to a colleague", "Carer's leave"],
    scope: ["Everyone", "HR", "Managers", "Admins"],
  },
  {
    kind: "team",
    team: "onboarding",
    slug: "integration",
    title: "A first month without “silly” questions.",
    sub: "Badge, equipment, tools, contacts: NORIA turns your welcome booklet into a conversation. New hires find answers on their own, at any hour, and their manager is no longer the only way in.",
    demo: [
      { q: "I start on Monday: what happens on the first day?", a: "Welcome at 9 am at head office: you get your badge, then your laptop from IT, and lunch with your manager.", type: "rule", src: "Welcome guide · Day 1 · p. 2" },
      { q: "Who do I contact about my payslip?", a: "The payroll team, through the “Payroll” form on the intranet. If it's urgent, your HR contact listed in the org chart.", type: "rule", src: "Org chart · Support functions · p. 3" },
      { q: "What does “demanding and kind” mean in our values?", a: "Aiming high while helping everyone get there: we say clearly what isn't working, and we offer help.", type: "info", src: "Values charter · Value 2 · p. 1" },
    ],
    outcomes: [
      { title: "Up to speed sooner", text: "Answers to first-month questions are there from day one." },
      { title: "Fewer interruptions for managers", text: "Practical questions no longer all go to the manager or the person at the next desk." },
      { title: "Culture, explained", text: "Your values and ways of working are told in your own words, not in generalities." },
    ],
    rows: [
      { title: "A welcome booklet that stays right", text: "Update the booklet and have it approved: NORIA answers with the new version straight away, and never with the old one again." },
      { title: "Spot what onboarding is missing", text: "If ten new hires ask the same unanswered question, you see it, and you know what to add." },
      { title: "Everyone sees what applies to them", text: "Information specific to a site or a department only shows for the people concerned." },
    ],
    gaps: ["Parking spaces for new joiners", "When the health insurance card arrives", "Mid-probation review"],
    scope: ["Everyone", "Lyon site", "Managers", "Admins"],
  },
  {
    kind: "team",
    team: "managers",
    slug: "managers",
    title: "The right procedure, when the manager needs it.",
    sub: "Annual reviews, hiring, absences, delicate situations: NORIA gives managers the current procedure and the right contacts, with sources, and no personal interpretation.",
    demo: [
      { q: "When do I need to finish annual reviews?", a: "By 15 February. The form is signed by you and your team member, then uploaded to the HR tool.", type: "rule", src: "Review procedure · §2 · p. 2" },
      { q: "I want to hire on a 6-month contract: what approvals do I need?", a: "Your division head's, then financial control's for the budget. Allow 10 working days before the job ad goes live.", type: "rule", src: "Hiring process · Step 1 · p. 1" },
      { q: "A team member told me about personal difficulties. What should I do?", a: "The guide recommends listening without trying to solve everything yourself, then pointing them to HR or the support line, keeping it confidential.", type: "reco", src: "Manager handbook · Support · p. 9" },
    ],
    outcomes: [
      { title: "The same rule in every team", text: "Two managers, one answer: the one from approved documents, not local habit." },
      { title: "Fewer procedural mistakes", text: "Deadlines, signatures, approvals: steps get missed less often when the procedure answers." },
      { title: "More time for the team", text: "Less time looking for the rule, more time applying it with judgement." },
    ],
    rows: [
      { title: "One version of each procedure", text: "When HR publishes the new review cycle, the old procedure is archived: nobody answers with last year's calendar." },
      { title: "See where managers get stuck", text: "Recurring unanswered questions point to procedures to write or simplify." },
      { title: "A guide for managers only", text: "The manager's guide can be visible to managers only, while the ethics charter stays open to everyone." },
    ],
    gaps: ["Mutual termination: steps and timing", "Raise outside the annual cycle", "Return after long sick leave"],
    scope: ["Everyone", "Managers", "HR", "Admins"],
  },
  {
    kind: "team",
    team: "finance",
    slug: "finance",
    title: "Fewer rejected expense claims. Less back and forth.",
    sub: "Limits, receipts, approval thresholds, delegations: NORIA answers with company policy and cites the article. Unpublished budgets stay limited to the right people.",
    demo: [
      { q: "What is the limit for dinner with a client?", a: "€40 excl. VAT per person, with the receipt and guests' names. Above that, your division head must approve.", type: "rule", src: "Travel & expenses policy · §4 · p. 2" },
      { q: "From what amount do I need three quotes?", a: "From €5,000 excl. VAT. Between €1,000 and €5,000, two quotes are enough.", type: "rule", src: "Purchasing procedure · Thresholds · p. 3" },
      { q: "Who can sign a €30,000 purchase order?", a: "The CFO or the CEO, under the delegations in force.", type: "rule", src: "Signing authority · Appendix 1 · p. 5" },
    ],
    outcomes: [
      { title: "Compliant spending, first time", text: "Employees know the rule before they spend, not when the claim is rejected." },
      { title: "Fewer questions for accounting", text: "Limits, deadlines and receipts no longer go through the finance inbox." },
      { title: "Thresholds respected", text: "Quotes, approvals and delegations are explained to every requester the same way." },
    ],
    rows: [
      { title: "The approved policy, and only that", text: "The draft of next year's expense policy is never used. The day it is approved, NORIA applies the new version." },
      { title: "See the grey areas", text: "Unanswered questions reveal the cases the policy doesn't cover yet." },
      { title: "Sensitive figures stay in finance", text: "Budgets, forecasts and internal grids can be limited to the finance department: NORIA never quotes them to anyone else." },
    ],
    gaps: ["Mileage allowance for an electric car", "Refund of a coworking membership", "Purchase on a personal card abroad"],
    scope: ["Everyone", "Finance", "Leadership", "Admins"],
  },
  {
    kind: "team",
    team: "it",
    slug: "informatique",
    title: "First-line IT support, available all the time.",
    sub: "Passwords, VPN, equipment, access requests, security incidents: NORIA answers with your approved procedures before a ticket is even opened. Your team focuses on what needs a technician.",
    demo: [
      { q: "My VPN hasn't connected since this morning. What do I do?", a: "Restart the VPN client, then check your password hasn't expired. If the error persists, open a “Remote access” ticket.", type: "rule", src: "Support procedures · VPN · p. 4" },
      { q: "I left my laptop on the train.", a: "Call the support line on 4400 right away to lock the device, then report the loss to your manager within 24 hours.", type: "rule", src: "Security policy · Incidents · p. 6" },
      { q: "Can I install a free photo editing app?", a: "No: only software from the internal catalogue is allowed. You can request a new app through the portal.", type: "rule", src: "IT policy · Art. 5 · p. 3" },
    ],
    outcomes: [
      { title: "Fewer simple tickets", text: "Everyday requests get answered through self-service, before they reach support." },
      { title: "The right security reflexes", text: "Loss, theft or a suspicious email: everyone follows the steps in the right order." },
      { title: "Documentation that improves", text: "Unanswered questions show which procedures are missing or unclear." },
    ],
    rows: [
      { title: "Procedures you can trust", text: "Only procedures approved by the IT team are used in answers. An outdated procedure is archived, not forgotten." },
      { title: "Spot recurring requests", text: "The dashboard shows the most asked topics and the ones still unanswered, so you can prioritise documentation." },
      { title: "Admin runbooks stay internal", text: "Administration procedures can be limited to the IT team, while user procedures stay open to everyone." },
    ],
    gaps: ["Two-factor authentication on a new phone", "Access to another team's shared folder", "Extra monitor for remote work"],
    scope: ["Everyone", "IT", "Managers", "Admins"],
  },
  {
    kind: "team",
    team: "compliance",
    slug: "juridique",
    title: "Rules of conduct everyone knows.",
    sub: "Gifts, conflicts of interest, personal data, whistleblowing: NORIA answers with your code of conduct and approved policies. Each document has its version and effective date, and sensitive actions are logged.",
    demo: [
      { q: "A supplier invited me to a football match. Can I accept?", a: "Only if it is worth less than €150 and after telling your manager. During a tender, all invitations are declined.", type: "rule", src: "Anti-corruption policy · §3 · p. 4" },
      { q: "Can I send a customer file to a contractor?", a: "Only if a contract with a data protection clause is signed, and through the secure exchange space, never by email.", type: "rule", src: "GDPR policy · Transfers · p. 7" },
      { q: "How do I report unethical behaviour?", a: "Through the whistleblowing platform, confidentially, or to the ethics officer. No sanction can target a whistleblower acting in good faith.", type: "rule", src: "Whistleblowing procedure · §1 · p. 1" },
    ],
    outcomes: [
      { title: "Rules people understand", text: "The policy becomes a clear answer to a concrete question, rather than a forty-page PDF." },
      { title: "Fewer risky situations", text: "Employees check before acting, not after." },
      { title: "Full traceability", text: "Versions, effective dates and an audit log: you know which rule applied, and when." },
    ],
    rows: [
      { title: "Versions and effective dates", text: "Each new version of a policy goes back through approval. The history stays available, with the date each version took effect." },
      { title: "Detect areas of risk", text: "Unanswered questions reveal situations your policies don't cover yet." },
      { title: "Sensitive files, well kept", text: "Internal investigation procedures and legal analyses can be limited to the compliance team." },
    ],
    gaps: ["Year-end gifts to a public-sector client", "External AI tools and customer data", "Elected office and conflicts of interest"],
    scope: ["Everyone", "Compliance", "Leadership", "Admins"],
  },
  {
    kind: "sector",
    sector: "factory",
    slug: "industrie",
    title: "Site instructions, available from the shop floor.",
    sub: "Safety, quality, maintenance, site-specific rules: NORIA answers with your approved procedures, on a shared terminal or a phone. Installed on your servers, it also runs on an isolated network.",
    demo: [
      { q: "What protective equipment for the paint area?", a: "A2P2 cartridge mask, disposable coveralls, nitrile gloves and sealed goggles. Cartridges are changed every week.", type: "rule", src: "Safety instructions · Zone C · p. 3" },
      { q: "A forklift hit a rack. What do I do?", a: "Cordon off the area, don't unload the rack, tell the team leader and report the incident in the HSE tool before the end of the shift.", type: "rule", src: "Incident procedure · §2 · p. 2" },
      { q: "What tolerance for B-series parts?", a: "± 0.05 mm on the inner diameter, checking one part in twenty, recorded on the tracking sheet.", type: "rule", src: "Quality manual · B series · p. 11" },
    ],
    uses: [
      { title: "Workstation safety", text: "Protective equipment, zone instructions, what to do after an accident." },
      { title: "Quality", text: "Tolerances, inspections and non-conformities, per the current manual." },
      { title: "Site rules", text: "Each site has its own instructions: NORIA answers with the right site's." },
      { title: "Temporary staff", text: "The essential rules available from the first shift, without waiting for training." },
    ],
    docs: ["Safety instructions", "Incident procedure", "Quality manual", "Prevention plan"],
    outcomes: [
      { title: "Instructions where they're needed", text: "No more hunting for the binder or waiting for the team leader to find a written rule." },
      { title: "One version of each procedure", text: "An updated quality manual replaces the old one everywhere, the same day." },
      { title: "Temporary staff up to speed", text: "Site rules are explained from day one, in plain words." },
    ],
    rows: [
      { title: "Procedures approved by HSE and quality", text: "An instruction is only used once approved. A new version goes back through approval; the old one is archived." },
      { title: "See what the floor is asking", text: "Unanswered questions point to missing or misunderstood instructions in the workshops." },
      { title: "Each site, its own rules", text: "A document can be limited to one site or department, so everyone gets the rule that applies where they work." },
    ],
    gaps: ["Heatwave instructions for the warehouse", "Certification needed for the aerial lift", "Sorting solvent waste"],
    scope: ["Everyone", "Lyon site", "Quality", "Admins"],
  },
  {
    kind: "sector",
    sector: "health",
    slug: "sante",
    title: "Your facility's protocols, with nothing leaving the building.",
    sub: "Protocols, hygiene, ward organisation, HR: NORIA answers with your approved documents. With local AI, questions and documents stay inside your facility.",
    demo: [
      { q: "What to do after a needlestick injury?", a: "Wash with soap and water, rinse, then disinfect for 5 minutes. Contact the referring doctor within the hour and report the incident.", type: "rule", src: "Blood exposure protocol · Steps · p. 1" },
      { q: "How do I request a shift swap?", a: "At least 15 days in advance, through the nurse manager's form, with the agreement of the colleague involved.", type: "rule", src: "Ward organisation · Rotas · p. 4" },
      { q: "Can I photograph a wound with my personal phone?", a: "No. Only use the ward tablet, and add the photo to the patient's record.", type: "rule", src: "IT charter · Health data · p. 2" },
    ],
    uses: [
      { title: "Protocols", text: "Hygiene, exposure incidents, medication circuit: the version in force." },
      { title: "Organisation", text: "Rotas, cover, on-call duty and each ward's contacts." },
      { title: "New clinical staff", text: "Facility rules available from the first shift, agency staff included." },
      { title: "Health data", text: "What is and isn't allowed with patient data." },
    ],
    docs: ["Blood exposure protocol", "Ward organisation", "Hygiene rules", "IT charter"],
    outcomes: [
      { title: "Current protocols, everywhere", text: "No more outdated printout in a drawer: the answer comes from the approved protocol." },
      { title: "Fewer interruptions for managers", text: "Organisation questions get answered without going through the nurse manager." },
      { title: "Data that stays with you", text: "Installed on your servers with local AI: nothing leaves the facility." },
    ],
    rows: [
      { title: "Protocols approved by the right people", text: "An imported protocol stays pending until it is approved. Every revision goes through the same circuit." },
      { title: "See what teams are asking", text: "Unanswered questions show which protocols to write or clarify." },
      { title: "Documents by ward", text: "An intensive care protocol can be limited to that ward, while hygiene rules stay open to everyone." },
    ],
    gaps: ["What to do when a resident goes missing", "Night cover for an absent colleague", "Storing refrigerated medication"],
    scope: ["Everyone", "Clinical", "Managers", "Admins"],
  },
  {
    kind: "sector",
    sector: "bank",
    slug: "banque-assurance",
    title: "Ethics and compliance, with every question.",
    sub: "Rules of conduct, know-your-customer, conflicts of interest, internal procedures: NORIA answers with your approved documents. When nothing answers, it says so and points to compliance.",
    demo: [
      { q: "Can I accept a supplier's invitation to a match?", a: "Only if it is worth less than €150 and after declaring it to the ethics officer. During a tender, all invitations are declined.", type: "rule", src: "Code of ethics · §4 · p. 6" },
      { q: "What documents do I need to open a business account?", a: "A company registration extract under 3 months old, the director's ID, signed articles and proof of the registered address.", type: "rule", src: "Know-your-customer procedure · Businesses · p. 3" },
      { q: "A client wants advice on investing for their mother-in-law.", a: "No approved document covers this case. Your question has been passed to the compliance team.", type: "none", src: "Passed to compliance" },
    ],
    uses: [
      { title: "Ethics", text: "Gifts, invitations, personal dealing: the rule that applies." },
      { title: "Know your customer", text: "Documents to request, enhanced due diligence, approval circuits." },
      { title: "Internal procedures", text: "Everyday operations and exceptions, explained step by step." },
      { title: "Traceability", text: "Document versions, effective dates and audit log." },
    ],
    docs: ["Code of ethics", "Know-your-customer procedure", "Conflicts of interest policy", "Internal procedures"],
    outcomes: [
      { title: "Compliance in practice", text: "Rules are checked when the question comes up, not only during annual training." },
      { title: "Consistent answers in branches", text: "Every adviser gets the same answer, from the same procedure." },
      { title: "Doubt gets escalated", text: "When no document answers, NORIA says so and points to compliance instead of improvising." },
    ],
    rows: [
      { title: "Procedures approved by compliance", text: "Nothing is used before approval. Each version keeps its effective date, so you know which rule applied when." },
      { title: "Spot uncovered cases", text: "Unanswered questions flag situations to document before they become a risk." },
      { title: "Restricted documents", text: "Internal control procedures can be limited to the compliance and audit teams." },
    ],
    gaps: ["Securities trades by a relative", "Clients living abroad: required documents", "Complaint received on social media"],
    scope: ["Everyone", "Compliance", "Branches", "Admins"],
  },
  {
    kind: "sector",
    sector: "store",
    slug: "commerce",
    title: "The same answer in every branch and every store.",
    sub: "Tills, returns, promotions, customer service: NORIA answers with the network's rules, however long the person at the counter has been there.",
    demo: [
      { q: "How do I handle a return without a receipt?", a: "Exchange or store credit only, never a refund, after finding the sale by bank card or loyalty card.", type: "rule", src: "Store procedures · Returns · p. 5" },
      { q: "Does the 20% discount apply to sale items?", a: "No: discounts can't be combined unless the campaign poster says otherwise.", type: "rule", src: "Promotions guide · §2 · p. 1" },
      { q: "A customer is getting aggressive at the till. What do I do?", a: "The guide recommends keeping a calm voice, offering to continue the conversation to one side and calling the store manager.", type: "reco", src: "Customer service guide · Tense situations · p. 8" },
    ],
    uses: [
      { title: "Tills", text: "Returns, refunds, payment methods, closing." },
      { title: "Promotions", text: "Campaign conditions, combined discounts, validity dates." },
      { title: "Customer service", text: "Complaints, tense situations, allowed goodwill gestures." },
      { title: "Seasonal staff", text: "Network rules available from the first day of the contract." },
    ],
    docs: ["Store procedures", "Promotions guide", "Customer service guide", "Company rules"],
    outcomes: [
      { title: "A consistent customer experience", text: "Customers get the same answer in every store." },
      { title: "Self-sufficient teams", text: "Sales staff find the rule without calling head office or their manager." },
      { title: "Seasonal staff up to speed", text: "Essential procedures are available from the first day." },
    ],
    rows: [
      { title: "Head office publishes, the network applies", text: "A procedure approved by head office applies across the network straight away. The old version is archived." },
      { title: "See what stores are asking", text: "Recurring unanswered questions show which procedures to clarify first." },
      { title: "Rules by region", text: "Rules specific to a region or store format are only visible where they apply." },
    ],
    gaps: ["In-store return of an online order", "Instalment payments over €1,000", "Opening hours on December Sundays"],
    scope: ["Everyone", "West region", "Store managers", "Admins"],
  },
  {
    kind: "sector",
    sector: "public",
    slug: "secteur-public",
    title: "An assistant for your staff, hosted where you decide.",
    sub: "Careers, leave, public procurement, internal procedures: NORIA answers with your approved documents. Installed on your servers with open-source models, it sends no data outside.",
    demo: [
      { q: "What are the conditions for training leave?", a: "Three years of actual service, a request at least 90 days before the training starts, and your authority's approval.", type: "rule", src: "Staff handbook · Training · p. 12" },
      { q: "From what amount must we run a competitive process?", a: "From €40,000 excl. VAT, the internal procedure requires at least three quotes and approval from the procurement team.", type: "rule", src: "Procurement guide · Thresholds · p. 2" },
      { q: "Can I run a side business on top of my job?", a: "Only after declaring it and getting your line authority's approval, using the “Secondary activity” form.", type: "rule", src: "Staff handbook · Secondary activity · p. 18" },
    ],
    uses: [
      { title: "Careers", text: "Leave, training, part-time work, secondary activities." },
      { title: "Procurement", text: "Thresholds, procedures, required documents, approval circuits." },
      { title: "Internal procedures", text: "Letters, signing authority, department organisation." },
      { title: "New staff", text: "The organisation's rules available from the first day." },
    ],
    docs: ["Staff handbook", "Procurement guide", "Company rules", "IT charter"],
    outcomes: [
      { title: "Better-informed staff", text: "Career answers are available without asking HR." },
      { title: "Procedures followed", text: "Thresholds and approval circuits are recalled with every request." },
      { title: "Control over your data", text: "Your servers, open-source models, no data sent outside." },
    ],
    rows: [
      { title: "Documents approved by your departments", text: "An imported memo is only used once approved. Successive versions stay available with their effective dates." },
      { title: "Spot recurring questions", text: "Unanswered questions show which internal memos to write or update." },
      { title: "Documents by department", text: "Each department can limit its procedures to its own staff." },
    ],
    gaps: ["Remote work during pollution alerts", "Travel expenses during training", "Time savings account: yearly cap"],
    scope: ["Everyone", "Finance department", "Line managers", "Admins"],
  },
  {
    kind: "sector",
    sector: "consulting",
    slug: "conseil",
    title: "Self-sufficient consultants, even far from the office.",
    sub: "Engagement expenses, methods, templates, confidentiality: NORIA answers with the firm's documents, at the client's site as well as in the office.",
    demo: [
      { q: "Which expenses can be billed to the client?", a: "Travel, accommodation and meals, within the limits of the client contract. Entertainment costs never are.", type: "rule", src: "Engagement expense policy · §3 · p. 2" },
      { q: "Where's the steering committee minutes template?", a: "In the methods library, “Governance” folder. Use the 2026 version: the previous one is archived.", type: "rule", src: "Methods guide · Templates · p. 4" },
      { q: "Can I use an external AI tool with client data?", a: "No, unless the client agrees in writing and the engagement partner approves.", type: "rule", src: "Confidentiality charter · Client data · p. 3" },
    ],
    uses: [
      { title: "Engagements", text: "Rebilling, travel and client-specific rules." },
      { title: "Methods", text: "Templates, standard deliverables and the firm's good practice." },
      { title: "Confidentiality", text: "What can leave the firm, or not, and under what conditions." },
      { title: "Junior consultants", text: "Up to speed on internal rules within their first weeks." },
    ],
    docs: ["Engagement expense policy", "Methods guide", "Confidentiality charter", "Welcome booklet"],
    outcomes: [
      { title: "Less non-billable time", text: "Consultants find the rule or the template without interrupting a partner." },
      { title: "Consistent practice", text: "Every engagement follows the same methods, from the same approved documents." },
      { title: "Confidentiality respected", text: "Client data rules are recalled when the question comes up." },
    ],
    rows: [
      { title: "An approved methods library", text: "Only approved templates and guides are used in answers. Old versions are archived." },
      { title: "See what consultants are missing", text: "Unanswered questions show which guides or templates to add to the library." },
      { title: "Documents by practice", text: "A practice's methods can be limited to its own consultants." },
    ],
    gaps: ["Childcare costs during a business trip", "Is internal training time billable?", "Engagement letter template in English"],
    scope: ["Everyone", "Finance practice", "Partners", "Admins"],
  },
];

export const solutionsUi = {
  fr: {
    solutions: "Solutions",
    byTeam: "Par équipe",
    bySector: "Par secteur",
    demoCta: "Voir la démo",
    sample: "Exemple avec des documents fictifs",
    ask: "Posez votre question…",
    searching: "Recherche dans les documents validés",
    docsPanel: "Documents validés",
    approved: "Approuvé",
    outcomesTitle: "Ce que NORIA change au quotidien",
    usesTitle: "Les questions que NORIA prend en charge",
    validation: { title: "Base de connaissances", statuses: ["Approuvé", "En attente", "Brouillon"], approve: "Approuver" },
    gaps: { title: "Questions sans réponse", period: "30 derniers jours", unit: "demandes" },
    access: { title: "Visibilité du document", who: "Qui peut le consulter" },
    docsTitle: "Les documents à importer en premier",
    docsText: "Commencez par ceux-là. Chacun passe en validation avant de faire foi.",
    costLink: "Estimez vos gains",
    related: "Autres solutions",
    more: "Voir la page dédiée",
  },
  en: {
    solutions: "Solutions",
    byTeam: "By team",
    bySector: "By industry",
    demoCta: "Watch the demo",
    sample: "Example with fictitious documents",
    ask: "Ask a question…",
    searching: "Searching approved documents",
    docsPanel: "Approved documents",
    approved: "Approved",
    outcomesTitle: "What NORIA changes day to day",
    usesTitle: "The questions NORIA handles",
    validation: { title: "Knowledge base", statuses: ["Approved", "Pending", "Draft"], approve: "Approve" },
    gaps: { title: "Unanswered questions", period: "Last 30 days", unit: "asks" },
    access: { title: "Document visibility", who: "Who can read it" },
    docsTitle: "The documents to import first",
    docsText: "Start with these. Each one goes through approval before it becomes authoritative.",
    costLink: "Estimate your savings",
    related: "Other solutions",
    more: "See the dedicated page",
  },
} satisfies Record<Lang, unknown>;

export type SolutionsUi = (typeof solutionsUi)["fr"];

const raw: Record<Lang, Raw[]> = { fr, en };

export function getSolutions(lang: Lang): Solution[] {
  const t = copy[lang];
  return raw[lang].map((r) => {
    if (r.kind === "team") {
      const team = t.teams.items.find((x) => x.id === r.team);
      if (!team) throw new Error(`Unknown team ${r.team}`);
      const { team: _team, ...rest } = r;
      void _team;
      return { ...rest, label: team.label, uses: team.uses, docs: team.docs };
    }
    const sector = t.sectors.items.find((x) => x.icon === r.sector);
    if (!sector) throw new Error(`Unknown sector ${r.sector}`);
    const { sector: _sector, ...rest } = r;
    void _sector;
    return { ...rest, label: sector.name };
  });
}

export function getSolution(lang: Lang, slug: string): Solution | undefined {
  return getSolutions(lang).find((s) => s.slug === slug);
}

/** Path of a team's page, from its id in the landing content. */
export function teamHref(id: string) {
  const r = fr.find((x) => x.kind === "team" && x.team === id);
  return r ? `/solutions/${r.slug}` : "/#equipes";
}

/** Path of a sector's page, from its icon key in the landing content. */
export function sectorHref(icon: string) {
  const r = fr.find((x) => x.kind === "sector" && x.sector === icon);
  return r ? `/solutions/${r.slug}` : "/#secteurs";
}

/** Photo of each solution page (public/images/solutions/<slug>.jpg), from Unsplash (free licence), with its author. */
export const solutionPhotos: Record<string, { by: string; alt: { fr: string; en: string } }> = {
  rh: { by: "Christina @ wocintechchat.com", alt: { fr: "Deux collègues en discussion autour d'une table", en: "Two colleagues talking at a table" } },
  integration: { by: "The Jopwell Collection", alt: { fr: "Un collaborateur dans un bureau, une tablette à la main", en: "An employee in an office holding a tablet" } },
  managers: { by: "Campaign Creators", alt: { fr: "Un manager présente devant son équipe en réunion", en: "A manager presenting to their team in a meeting" } },
  finance: { by: "Centre for Ageing Better", alt: { fr: "Une collaboratrice remplit un document à son bureau", en: "An employee filling in a form at her desk" } },
  informatique: { by: "BaljkanN4", alt: { fr: "Une technicienne du support avec un casque, devant son poste", en: "A support technician with a headset at her desk" } },
  juridique: { by: "Gabrielle Henderson", alt: { fr: "Signature d'un document entre deux personnes", en: "Two people signing a document" } },
  industrie: { by: "Sam Moghadam", alt: { fr: "Un opérateur sur une machine dans une usine", en: "An operator working a machine in a factory" } },
  sante: { by: "Hush Naidoo Jade Photography", alt: { fr: "Une soignante pousse une couveuse dans un couloir d'hôpital", en: "A nurse pushing an incubator down a hospital corridor" } },
  "banque-assurance": { by: "Docusign", alt: { fr: "Un conseiller et son client devant un ordinateur", en: "An adviser and a client looking at a laptop" } },
  commerce: { by: "Clay Banks", alt: { fr: "Un vendeur sert une cliente au comptoir", en: "A shop assistant serving a customer at the counter" } },
  "secteur-public": { by: "Gabriele Romano", alt: { fr: "La façade d'un hôtel de ville", en: "The front of a town hall" } },
  conseil: { by: "Kaleidico", alt: { fr: "Deux consultants travaillent devant un tableau blanc", en: "Two consultants working at a whiteboard" } },
};
