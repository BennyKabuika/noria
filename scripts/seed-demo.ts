/**
 * Demo workspace for local development: a fictitious company ("Maison Verdier") with departments, people,
 * values, identity and real documents in every validation status.
 *
 *   1. stop the dev server (the embedded database only accepts one process at a time)
 *   2. npx tsx --conditions=react-server --env-file=.env.local scripts/seed-demo.ts
 *   3. restart the dev server: the worker extracts and indexes the documents
 *
 * Running it again deletes the demo company (and only it) and recreates it.
 * No conversation is invented: answers only come from the assistant once an AI provider is configured.
 * Login details are written to .env.local (never committed), not printed.
 */
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { saveFile, deleteCompanyFiles } from "@/lib/storage";

const SLUG = "maison-verdier-demo";
const DOMAIN = "maison-verdier.example"; // reserved domain: never a real mailbox
const days = (n: number) => new Date(Date.now() - n * 86_400_000);
const isoDay = (n: number) => days(n).toISOString().slice(0, 10);

const DEPARTMENTS = [
  { key: "dir", name: "Direction générale", description: "Stratégie, arbitrages et représentation de l'entreprise.", managerName: "Hélène Verdier" },
  { key: "rh", name: "Ressources humaines", description: "Recrutement, paie, formation, relations sociales.", managerName: "Camille Roussel" },
  { key: "fin", name: "Finance et achats", description: "Comptabilité, contrôle de gestion, achats.", managerName: "Thomas Nguyen" },
  { key: "it", name: "Informatique", description: "Postes de travail, réseau, sécurité, outils internes.", managerName: "Sofia Benali" },
  { key: "prod", name: "Production", description: "Atelier de fabrication, qualité, maintenance.", managerName: "Marc Lefèvre" },
  { key: "com", name: "Commercial", description: "Ventes aux professionnels, showroom, service client.", managerName: "Julie Moreau" },
] as const;
type Dep = (typeof DEPARTMENTS)[number]["key"];

const PEOPLE: { name: string; local: string; dep: Dep; title: string; role?: "admin"; login?: "admin" | "employee" }[] = [
  { name: "Camille Roussel", local: "admin", dep: "rh", title: "Directrice des ressources humaines", role: "admin", login: "admin" },
  { name: "Lucas Martin", local: "employe", dep: "prod", title: "Technicien d'atelier", login: "employee" },
  { name: "Hélène Verdier", local: "helene.verdier", dep: "dir", title: "Directrice générale", role: "admin" },
  { name: "Thomas Nguyen", local: "thomas.nguyen", dep: "fin", title: "Responsable administratif et financier" },
  { name: "Sofia Benali", local: "sofia.benali", dep: "it", title: "Responsable informatique" },
  { name: "Marc Lefèvre", local: "marc.lefevre", dep: "prod", title: "Chef d'atelier" },
  { name: "Julie Moreau", local: "julie.moreau", dep: "com", title: "Directrice commerciale" },
  { name: "Inès Garnier", local: "ines.garnier", dep: "rh", title: "Chargée de recrutement" },
  { name: "Antoine Dubois", local: "antoine.dubois", dep: "com", title: "Commercial grands comptes" },
  { name: "Léa Fontaine", local: "lea.fontaine", dep: "fin", title: "Comptable" },
  { name: "Karim Haddad", local: "karim.haddad", dep: "prod", title: "Responsable qualité" },
  { name: "Emma Laurent", local: "emma.laurent", dep: "com", title: "Conseillère showroom" },
];

const VALUES = [
  { name: "Le travail bien fait", description: "Chaque meuble sort de l'atelier comme si nous l'achetions nous-mêmes." },
  { name: "Exigence bienveillante", description: "Viser haut, dire clairement ce qui ne va pas, et aider chacun à progresser." },
  { name: "Responsabilité", description: "Bois certifié, chutes valorisées, sécurité de chacun avant les délais." },
  { name: "Esprit d'équipe", description: "L'atelier, les bureaux et le showroom travaillent pour le même client." },
];

type Doc = {
  name: string;
  category: string;
  status: "approved" | "pending" | "draft";
  owner: Dep;
  scope?: "all" | "departments" | "admins";
  allowed?: Dep[];
  effective?: number; // days ago
  age: number; // days since upload
  description: string;
  file: string;
  text: string;
};

const DOCS: Doc[] = [
  {
    name: "Règlement intérieur",
    category: "internal_policies",
    status: "approved",
    owner: "rh",
    effective: 400,
    age: 410,
    description: "Règles générales de vie dans l'entreprise, hygiène, sécurité et discipline.",
    file: "reglement-interieur.md",
    text: `# Règlement intérieur — Maison Verdier

## 1. Champ d'application
Le présent règlement s'applique à l'ensemble des salariés, intérimaires et stagiaires, sur le site de Lyon-Gerland (atelier, bureaux et showroom).

## 2. Horaires
Les horaires collectifs sont affichés dans chaque service. À l'atelier, le travail est organisé en deux équipes : 6 h – 13 h 30 et 13 h 30 – 21 h. Les bureaux sont ouverts de 8 h 30 à 18 h.

## 3. Absences
Toute absence doit être signalée au responsable direct avant 9 h 30, sauf cas de force majeure. Un justificatif est transmis aux ressources humaines sous 48 heures.

## 4. Congés pour événements familiaux
- Mariage ou PACS du salarié : 4 jours ouvrés.
- Naissance ou adoption : 3 jours ouvrés.
- Déménagement : 1 jour par an, sur justificatif de domicile.
- Décès d'un parent proche : 3 jours ouvrés.

## 5. Sécurité
Les équipements de protection individuelle fournis sont obligatoires dans les zones signalées. Il est interdit de neutraliser un dispositif de sécurité d'une machine.

## 6. Usage des locaux
L'introduction et la consommation d'alcool sont interdites, sauf autorisation de la direction pour un événement interne.`,
  },
  {
    name: "Accord télétravail",
    category: "hr",
    status: "approved",
    owner: "rh",
    effective: 220,
    age: 230,
    description: "Accord d'entreprise sur le télétravail des fonctions administratives et commerciales.",
    file: "accord-teletravail.md",
    text: `# Accord d'entreprise relatif au télétravail

## Article 1 — Salariés concernés
Le télétravail est ouvert aux salariés des services administratifs, commerciaux et informatiques ayant au moins 3 mois d'ancienneté. Les postes de l'atelier et du showroom n'y sont pas éligibles.

## Article 2 — Nombre de jours
Le télétravail est possible jusqu'à 2 jours par semaine, non reportables d'une semaine sur l'autre. Le lundi est un jour de présence commun pour toutes les équipes.

## Article 3 — Demande
La demande se fait dans l'outil RH. Le manager répond sous 15 jours. Un refus est motivé par écrit.

## Article 4 — Équipement
L'entreprise fournit un ordinateur portable, un écran et un casque. Une indemnité forfaitaire de 2,50 € par jour télétravaillé est versée avec la paie, dans la limite de 20 € par mois.

## Article 5 — Droit à la déconnexion
Aucun courriel n'est attendu en dehors de la plage 8 h 30 – 18 h 30.`,
  },
  {
    name: "Accord congés payés",
    category: "hr",
    status: "approved",
    owner: "rh",
    effective: 300,
    age: 310,
    description: "Acquisition, pose et report des congés payés et des RTT.",
    file: "accord-conges.md",
    text: `# Accord sur les congés payés

## Article 1 — Acquisition
Chaque salarié acquiert 2,08 jours ouvrés de congés par mois de travail effectif, soit 25 jours par an.

## Article 2 — Pose
Les demandes sont faites dans l'outil RH au moins 4 semaines à l'avance pour une absence de plus d'une semaine. L'atelier ferme trois semaines en août : ces congés sont imposés.

## Article 3 — Report
Jusqu'à 5 jours ouvrés peuvent être reportés sur l'année suivante, avec l'accord du manager. Ils doivent être posés avant le 31 mars, faute de quoi ils sont perdus.

## Article 4 — Ancienneté
Un jour supplémentaire est accordé après 5 ans d'ancienneté, deux jours après 10 ans.`,
  },
  {
    name: "Politique voyages et frais",
    category: "finance_admin",
    status: "approved",
    owner: "fin",
    effective: 150,
    age: 160,
    description: "Plafonds, justificatifs et circuit de remboursement des frais professionnels.",
    file: "politique-frais.md",
    text: `# Politique voyages et notes de frais

## 1. Principe
Les dépenses doivent être nécessaires à l'activité et engagées au meilleur coût. Tout remboursement exige un justificatif original.

## 2. Transport
- Train en 2de classe ; 1re classe autorisée pour un trajet de plus de 3 heures.
- Avion uniquement si le trajet en train dépasse 5 heures.
- Indemnités kilométriques selon le barème fiscal en vigueur.

## 3. Hébergement
Plafond de 110 € par nuit à Paris et 90 € en région, petit-déjeuner compris.

## 4. Repas
- Repas seul en déplacement : 25 € TTC.
- Repas avec un client : 40 € HT par convive, avec le nom des invités. Au-delà, validation du directeur de service.

## 5. Délais
Les notes de frais sont saisies dans l'outil de dépenses avant le 5 du mois suivant. Elles sont remboursées avec la paie.`,
  },
  {
    name: "Procédure achats",
    category: "finance_admin",
    status: "approved",
    owner: "fin",
    effective: 120,
    age: 125,
    description: "Seuils de mise en concurrence et circuit de validation des commandes.",
    file: "procedure-achats.md",
    text: `# Procédure achats

## 1. Seuils de mise en concurrence
- Moins de 1 000 € HT : un devis suffit.
- De 1 000 à 5 000 € HT : deux devis.
- Plus de 5 000 € HT : trois devis et une note de choix.

## 2. Validation
Toute commande est saisie dans l'outil achats. Elle est validée par le responsable de service jusqu'à 5 000 € HT, par le responsable administratif et financier jusqu'à 25 000 € HT, et par la direction générale au-delà.

## 3. Fournisseurs de bois
Seuls les fournisseurs référencés et certifiés FSC ou PEFC peuvent être utilisés pour le bois massif et les panneaux.`,
  },
  {
    name: "Charte informatique",
    category: "it_security",
    status: "approved",
    owner: "it",
    effective: 200,
    age: 205,
    description: "Usage du matériel, des comptes et des données ; conduite à tenir en cas d'incident.",
    file: "charte-informatique.md",
    text: `# Charte informatique

## 1. Comptes et mots de passe
Chaque compte est personnel. Le mot de passe compte au moins 12 caractères et la double authentification est obligatoire sur la messagerie.

## 2. Logiciels
Seuls les logiciels du catalogue interne peuvent être installés. Une demande d'ajout se fait via le portail informatique.

## 3. Perte ou vol de matériel
Prévenir immédiatement le support au poste 4400 pour bloquer l'appareil, puis déclarer la perte à son manager sous 24 heures.

## 4. Courriels suspects
Ne pas cliquer, ne pas répondre. Transférer le message à securite@maison-verdier.example puis le supprimer.

## 5. VPN
En cas d'échec de connexion, redémarrer le client VPN puis vérifier que le mot de passe n'a pas expiré. Si l'erreur persiste, ouvrir un ticket « Accès distant ».`,
  },
  {
    name: "Consignes de sécurité atelier",
    category: "operations",
    status: "approved",
    owner: "prod",
    scope: "departments",
    allowed: ["prod", "dir"],
    effective: 90,
    age: 95,
    description: "Équipements de protection et conduite à tenir par zone de l'atelier. Réservé à la production.",
    file: "consignes-securite-atelier.md",
    text: `# Consignes de sécurité — atelier

## Zone A — Débit et usinage
Chaussures de sécurité, lunettes et protections auditives obligatoires. Cheveux attachés, aucun bijou.

## Zone B — Assemblage
Chaussures de sécurité et gants anti-coupure pour la manipulation des panneaux.

## Zone C — Finition et vernis
Masque à cartouche A2P2, combinaison jetable, gants nitrile et lunettes étanches. Les cartouches sont changées chaque lundi.

## En cas d'accident
Alerter le sauveteur secouriste de l'équipe, prévenir le chef d'atelier, puis déclarer l'accident dans l'outil HSE avant la fin du poste.`,
  },
  {
    name: "Livret d'accueil",
    category: "values_ethics",
    status: "approved",
    owner: "rh",
    effective: 60,
    age: 62,
    description: "Premiers jours, interlocuteurs, outils et culture de l'entreprise.",
    file: "livret-accueil.md",
    text: `# Bienvenue chez Maison Verdier

## Qui sommes-nous ?
Depuis 1987, nous fabriquons à Lyon des meubles en bois massif pour les hôtels, les bureaux et les particuliers. 140 personnes, un atelier, un showroom.

## Votre premier jour
Accueil à 9 h à la réception du siège : remise du badge, puis de l'ordinateur par le service informatique, visite de l'atelier et déjeuner avec votre manager.

## Vos interlocuteurs
- Paie et absences : service RH, formulaire « Paie » de l'intranet.
- Matériel et accès : support informatique, poste 4400.
- Sécurité à l'atelier : Karim Haddad, responsable qualité.

## Nos valeurs
Le travail bien fait, l'exigence bienveillante, la responsabilité et l'esprit d'équipe.`,
  },
  {
    name: "Politique d'intéressement 2027",
    category: "hr",
    status: "pending",
    owner: "rh",
    scope: "admins",
    age: 4,
    description: "Projet d'accord d'intéressement, en attente de validation par la direction.",
    file: "interessement-2027.md",
    text: `# Projet d'accord d'intéressement 2027

## Formule
L'intéressement est égal à 5 % du résultat d'exploitation au-delà d'un seuil de 3 % de marge.

## Répartition
50 % proportionnellement au salaire, 50 % de façon uniforme.

## Calendrier
Versement en avril de l'année suivante. Les salariés peuvent placer leur prime sur le plan d'épargne d'entreprise.`,
  },
  {
    name: "Procédure retours clients",
    category: "customer_service",
    status: "draft",
    owner: "com",
    age: 1,
    description: "Brouillon : traitement des retours et réclamations au showroom.",
    file: "procedure-retours.md",
    text: `# Procédure retours clients (brouillon)

## Retour sous 14 jours
Le client peut retourner un article non personnalisé dans son emballage d'origine. Remboursement sous 14 jours sur le moyen de paiement initial.

## Réclamation qualité
Photographier le défaut, ouvrir une fiche dans l'outil qualité et prévenir le responsable qualité. Une réponse est apportée au client sous 5 jours ouvrés.

## À compléter
Conditions pour les meubles sur mesure, prise en charge du transport.`,
  },
];

function writeEnvLocal(lines: Record<string, string>) {
  const file = path.join(process.cwd(), ".env.local");
  const start = "# --- Demo workspace (scripts/seed-demo.ts) ---";
  const end = "# --- end demo workspace ---";
  let s = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const a = s.indexOf(start);
  if (a > -1) s = s.slice(0, a) + s.slice(s.indexOf(end, a) + end.length + 1);
  const block = [start, ...Object.entries(lines).map(([k, v]) => `# ${k}=${v}`), end].join("\n");
  fs.writeFileSync(file, s.replace(/\n*$/, "\n\n") + block + "\n");
}

async function main() {
  const db = await getDb();

  // Remove a previous demo company (cascade) and its files.
  const old = await db.query.companies.findFirst({ where: eq(schema.companies.slug, SLUG) });
  if (old) {
    await db.delete(schema.companies).where(eq(schema.companies.id, old.id));
    await deleteCompanyFiles(old.id);
  }
  const emails = PEOPLE.map((p) => `${p.local}@${DOMAIN}`);
  await db.delete(schema.users).where(inArray(schema.users.email, emails));

  const password = `Verdier-${randomBytes(4).toString("hex")}`;
  const hash = await bcrypt.hash(password, 12);

  const [company] = await db
    .insert(schema.companies)
    .values({
      name: "Maison Verdier",
      slug: SLUG,
      industry: "Fabrication de meubles",
      description: "Fabricant lyonnais de meubles en bois massif pour l'hôtellerie, les bureaux et les particuliers.",
      size: "100-249",
      country: "France",
      language: "fr",
      website: "https://maison-verdier.example",
      onboardingStep: 5,
      onboardingCompleted: true,
      retentionDays: 365,
      createdAt: days(420),
    })
    .returning();
  const cid = company.id;

  await db.insert(schema.companyProfiles).values({
    companyId: cid,
    vision: "Être la référence française du meuble durable fabriqué en atelier.",
    mission: "Concevoir et fabriquer des meubles solides, réparables et beaux, avec du bois issu de forêts gérées durablement.",
    philosophy: "Mieux vaut un meuble qui dure trente ans que trois meubles qui en durent dix.",
    culture: "Une entreprise familiale où l'atelier et les bureaux se parlent tous les jours. Les décisions se prennent au plus près du terrain.",
    expectedBehaviors: "Signaler un problème dès qu'on le voit, respecter les consignes de sécurité sans exception, aider un collègue avant qu'il ne le demande.",
    ethics: "Aucun cadeau de plus de 150 € accepté d'un fournisseur. Tout conflit d'intérêts est déclaré à la direction.",
    communicationStyle: "Simple, direct et chaleureux. On vouvoie les clients, on tutoie les collègues.",
    generalPolicies: "Les règles officielles sont celles des documents approuvés dans NORIA. En cas de doute, demander aux RH.",
    validationCircuits: "Documents RH validés par la DRH, documents financiers par le RAF, consignes de sécurité par le chef d'atelier et le responsable qualité.",
    responsibilities: "Chaque responsable de service tient à jour les documents de son périmètre.",
  });
  await db.insert(schema.companyValues).values(VALUES.map((v, i) => ({ companyId: cid, position: i, ...v })));
  await db.insert(schema.aiConfigurations).values({
    companyId: cid,
    assistantName: "Noria",
    tone: "chaleureux et précis",
    formality: "tutoiement",
    behaviorRules: "Toujours citer la source. Si aucun document approuvé ne répond, le dire et orienter vers le bon service.",
    limits: "Ne jamais donner d'avis médical ou juridique personnel.",
  });

  const depIds = {} as Record<Dep, string>;
  for (const d of DEPARTMENTS) {
    const [row] = await db
      .insert(schema.departments)
      .values({ companyId: cid, name: d.name, description: d.description, managerName: d.managerName, createdAt: days(415) })
      .returning({ id: schema.departments.id });
    depIds[d.key] = row.id;
  }

  const userIds: Record<string, string> = {};
  for (const [i, p] of PEOPLE.entries()) {
    const [row] = await db
      .insert(schema.users)
      .values({
        companyId: cid,
        email: `${p.local}@${DOMAIN}`,
        name: p.name,
        passwordHash: p.login ? hash : null,
        platformRole: p.role ?? "employee",
        departmentId: depIds[p.dep],
        jobTitle: p.title,
        lastLoginAt: p.login ? null : days(1 + (i % 9)),
        createdAt: days(410 - i * 20),
      })
      .returning({ id: schema.users.id });
    userIds[p.local] = row.id;
  }
  const admin = userIds["admin"];
  await db.insert(schema.permissions).values([
    { companyId: cid, userId: userIds["marc.lefevre"], permission: "kb.manage" },
    { companyId: cid, userId: userIds["thomas.nguyen"], permission: "analytics.view" },
  ]);

  for (const d of DOCS) {
    const created = days(d.age);
    const [doc] = await db
      .insert(schema.documents)
      .values({
        companyId: cid,
        name: d.name,
        category: d.category,
        description: d.description,
        status: d.status,
        effectiveDate: d.effective != null ? isoDay(d.effective) : null,
        ownerDepartmentId: depIds[d.owner],
        accessScope: d.scope ?? "all",
        allowedDepartmentIds: (d.allowed ?? []).map((k) => depIds[k]),
        indexStatus: "queued",
        approvedBy: d.status === "approved" ? admin : null,
        approvedAt: d.status === "approved" ? days(Math.max(d.age - 3, 0)) : null,
        createdBy: admin,
        createdAt: created,
        updatedAt: created,
      })
      .returning({ id: schema.documents.id });
    const buffer = Buffer.from(d.text, "utf8");
    const storagePath = await saveFile(cid, doc.id, 1, d.file, buffer);
    const [ver] = await db
      .insert(schema.documentVersions)
      .values({
        companyId: cid,
        documentId: doc.id,
        version: 1,
        fileName: d.file,
        mimeType: "text/markdown",
        sizeBytes: buffer.length,
        storagePath,
        uploadedBy: admin,
        note: "Version initiale",
        createdAt: created,
      })
      .returning({ id: schema.documentVersions.id });
    await db.insert(schema.auditLogs).values({
      companyId: cid,
      userId: admin,
      action: "document.uploaded",
      targetType: "document",
      targetId: doc.id,
      metadata: { name: d.name, fileName: d.file },
      createdAt: created,
    });
    if (d.status === "approved")
      await db.insert(schema.auditLogs).values({
        companyId: cid,
        userId: admin,
        action: "document.approved",
        targetType: "document",
        targetId: doc.id,
        metadata: { name: d.name },
        createdAt: days(Math.max(d.age - 3, 0)),
      });
    // Same path as a real upload: the worker extracts the text and builds the index in the background.
    await db.insert(schema.jobs).values({ type: "document.ingest", companyId: cid, payload: { documentId: doc.id, versionId: ver.id } });
  }
  await db.insert(schema.auditLogs).values({ companyId: cid, userId: admin, action: "company.created", targetType: "company", targetId: cid, createdAt: days(420) });

  writeEnvLocal({
    DEMO_ADMIN_EMAIL: `admin@${DOMAIN}`,
    DEMO_EMPLOYEE_EMAIL: `employe@${DOMAIN}`,
    DEMO_PASSWORD: password,
  });
  console.log(`Demo workspace ready: ${PEOPLE.length} people, ${DOCS.length} documents. Login details written to .env.local.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
