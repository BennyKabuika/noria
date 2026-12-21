import type { BadgeTone } from "@/components/ui";

export const DOC_CATEGORIES: Record<string, string> = {
  vision_strategy: "Vision et stratégie",
  values_ethics: "Valeurs et éthique",
  hr: "Ressources humaines",
  internal_policies: "Politiques internes",
  operations: "Procédures opérationnelles",
  customer_service: "Service client",
  finance_admin: "Finance et administration",
  it_security: "Informatique et sécurité",
  other: "Autres documents",
};

export const DOC_STATUSES: Record<string, { label: string; tone: BadgeTone }> = {
  draft: { label: "Brouillon", tone: "gray" },
  pending: { label: "En attente de validation", tone: "amber" },
  approved: { label: "Approuvé", tone: "green" },
  archived: { label: "Archivé", tone: "gray" },
};

export const INDEX_STATUSES: Record<string, { label: string; tone: BadgeTone }> = {
  pending: { label: "Non indexé", tone: "gray" },
  queued: { label: "En file d'attente", tone: "blue" },
  processing: { label: "Indexation…", tone: "blue" },
  indexed: { label: "Indexé", tone: "green" },
  failed: { label: "Échec", tone: "red" },
};

export const ACCESS_SCOPES: Record<string, string> = {
  all: "Tous les collaborateurs",
  departments: "Départements sélectionnés",
  admins: "Direction / accès confidentiel",
};

export const ANSWER_TYPES: Record<string, { label: string; tone: BadgeTone }> = {
  official_rule: { label: "Règle officielle", tone: "green" },
  general_info: { label: "Information générale", tone: "blue" },
  recommendation: { label: "Recommandation", tone: "violet" },
  unverified: { label: "Information non vérifiée", tone: "amber" },
  not_found: { label: "Information indisponible", tone: "gray" },
  escalation: { label: "Validation humaine requise", tone: "red" },
};

export const INDUSTRIES = [
  "Technologie & logiciels",
  "Services financiers",
  "Santé",
  "Industrie & production",
  "Commerce & distribution",
  "Conseil & services professionnels",
  "Éducation & formation",
  "Énergie & environnement",
  "Transport & logistique",
  "Secteur public & ONG",
  "Médias & communication",
  "Hôtellerie & tourisme",
  "Immobilier & construction",
  "Autre",
];

export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"];

export const LANGUAGES: Record<string, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
  de: "Deutsch",
  pt: "Português",
  it: "Italiano",
  nl: "Nederlands",
};

export const ALLOWED_EXTENSIONS = ["pdf", "docx", "txt", "md", "csv", "xlsx"];
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export const SUGGESTED_QUESTIONS = [
  "Quelle est la vision de notre entreprise ?",
  "Quelles sont nos valeurs fondamentales ?",
  "Quelle est notre politique de télétravail ?",
  "Comment demander un congé ?",
  "Comment gérer une réclamation client ?",
  "Quelle procédure dois-je suivre pour demander du matériel ?",
  "Quel comportement est attendu de moi envers les clients ?",
];
