/**
 * GDPR templates. They are starting points written for an on-premise deployment and must be reviewed
 * by the customer's DPO / legal counsel before signature or distribution.
 */
export const LEGAL_DOCS = {
  dpa: {
    title: "Accord de traitement des données (DPA)",
    subtitle: "Modèle — article 28 du RGPD — installation on-premise",
    body: `## 1. Objet
Le présent accord encadre les traitements de données personnelles réalisés par **l'Éditeur de NORIA** (le « Sous-traitant ») pour le compte de **l'Entreprise cliente** (le « Responsable de traitement ») dans le cadre de la fourniture, de l'installation et de la maintenance de la plateforme NORIA.

## 2. Nature de l'installation
- NORIA est installée **sur l'infrastructure du Responsable de traitement** (serveurs propres ou cloud privé choisi par lui).
- Les données (comptes, documents, conversations, journaux) sont stockées **exclusivement** dans la base PostgreSQL et le volume de fichiers de cette infrastructure.
- Le Sous-traitant n'accède aux données que **ponctuellement**, sur demande écrite du Responsable de traitement (support, mise à jour), et de préférence en accès accompagné.

## 3. Données et personnes concernées
- **Personnes concernées :** collaborateurs et administrateurs de l'Entreprise.
- **Catégories de données :** identité professionnelle (nom, e-mail, poste, département), données de connexion, questions posées à l'assistant et réponses, documents internes importés, journal d'audit.
- **Données sensibles :** aucune n'est requise. L'Entreprise s'engage à ne pas importer de données de santé ou de catégories particulières sans analyse d'impact (AIPD).

## 4. Finalités
Fournir un assistant interne répondant aux questions des collaborateurs à partir des documents validés de l'Entreprise ; administrer les comptes ; assurer la sécurité et la traçabilité.

## 5. Moteur d'intelligence artificielle
- **Mode local (recommandé) :** les modèles s'exécutent sur l'infrastructure de l'Entreprise (Ollama ou équivalent). Aucune donnée ne quitte le périmètre.
- **Mode fournisseur externe :** si l'Entreprise configure un fournisseur (OpenAI, Azure OpenAI, Mistral…), elle conclut directement le contrat avec ce fournisseur, qui devient son sous-traitant. Sont transmis : la question, les extraits de documents pertinents et les consignes de l'assistant ; lors de l'indexation, le texte des documents. L'Entreprise vérifie la localisation des données et l'encadrement des transferts hors UE (clauses contractuelles types, Data Privacy Framework).

## 6. Obligations du Sous-traitant
- Traiter les données uniquement sur instruction documentée du Responsable de traitement.
- Garantir la confidentialité des personnes intervenant sur l'installation.
- Fournir un logiciel intégrant : isolation des données par entreprise, chiffrement des clés API (AES-256-GCM), sessions signées, contrôle des permissions côté serveur, journal d'audit, export et suppression des données.
- Notifier toute violation de données dont il aurait connaissance **sous 48 heures**.
- Aider le Responsable de traitement à répondre aux demandes d'exercice des droits.
- Ne recourir à aucun sous-traitant ultérieur sans autorisation écrite préalable.

## 7. Obligations du Responsable de traitement
- Héberger et sécuriser l'infrastructure (réseau, sauvegardes, mises à jour du système, HTTPS).
- Informer les collaborateurs (modèle de notice fourni) et définir la durée de conservation des conversations.
- Valider les documents avant leur utilisation par l'assistant.

## 8. Durées de conservation
- Conversations : durée paramétrée par l'Entreprise dans NORIA (suppression automatique).
- Journal d'audit : 12 mois.
- Comptes : jusqu'à suppression par l'administrateur. La suppression de l'espace efface toutes les données.

## 9. Fin du contrat
À la fin du contrat, l'Entreprise conserve la maîtrise de ses données (installées chez elle). Le Sous-traitant supprime toute copie éventuellement détenue dans le cadre du support et en atteste par écrit.

## 10. Signatures
Fait en deux exemplaires.

**Pour l'Entreprise** — nom, fonction, date, signature

**Pour l'Éditeur** — nom, fonction, date, signature`,
  },
  notice: {
    title: "Notice d'information des collaborateurs",
    subtitle: "Modèle — articles 13 et 14 du RGPD — à compléter et diffuser avant l'ouverture",
    body: `## Qu'est-ce que NORIA ?
NORIA est l'assistant interne de l'entreprise. Il répond à vos questions à partir des documents officiels validés par l'entreprise (règlement intérieur, politiques RH, procédures…) et cite systématiquement ses sources.

## Responsable du traitement
**[Nom de l'entreprise]**, [adresse]. Délégué à la protection des données : **[contact DPO]**.

## Données traitées
- Votre identité professionnelle : nom, e-mail, poste, département.
- Vos connexions (date, méthode).
- Les questions que vous posez et les réponses de l'assistant.
- Vos signalements de réponses incorrectes.

## Finalités et base légale
- Vous donner un accès rapide à l'information interne — **intérêt légitime** de l'entreprise.
- Sécuriser l'outil et tracer les actions sensibles — **obligation de sécurité**.

Les conversations **ne servent pas à évaluer** les collaborateurs. Les administrateurs voient des statistiques globales (questions fréquentes, sujets sans réponse) et les réponses signalées comme incorrectes.

## Où sont vos données ?
NORIA est hébergée sur **[les serveurs de l'entreprise / cloud privé, pays]**. Le moteur d'IA est **[local : aucune donnée ne quitte l'entreprise / fournisseur externe : nom et pays]**.

## Durée de conservation
Conversations : **[durée]**, puis suppression automatique. Journal de sécurité : 12 mois.

## Vos droits
Vous pouvez accéder à vos données et les télécharger à tout moment depuis **Privacy & Data → Télécharger mes données**, et supprimer vos conversations depuis l'historique. Pour la rectification, l'effacement de votre compte, l'opposition ou la limitation, contactez **[contact]**. Vous pouvez introduire une réclamation auprès de la CNIL (www.cnil.fr).`,
  },
} as const;

export type LegalDocId = keyof typeof LEGAL_DOCS;
