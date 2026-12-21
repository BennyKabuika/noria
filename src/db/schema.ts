import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  vector,
  index,
  uniqueIndex,
  date,
  real,
} from "drizzle-orm/pg-core";

/**
 * NORIA — multi-tenant schema.
 * Every tenant-owned table carries `company_id`; every query in src/lib/* filters on it
 * using the company id taken from the server-side session, never from the client.
 */

export const EMBEDDING_DIMENSIONS = 1536;

const id = () => uuid("id").primaryKey().defaultRandom();
const companyId = () =>
  uuid("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" });
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const companies = pgTable("companies", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logo: text("logo"), // data URL (small images only)
  industry: text("industry"),
  description: text("description"),
  size: text("size"),
  country: text("country"),
  language: text("language").notNull().default("fr"),
  website: text("website"),
  plan: text("plan").notNull().default("trial"), // trial | starter | business | enterprise
  status: text("status").notNull().default("active"), // active | suspended
  onboardingStep: integer("onboarding_step").notNull().default(1),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  // SSO: e-mail domains owned by the company, auto-creation of accounts, password login disabled for employees.
  ssoDomains: jsonb("sso_domains").$type<string[]>().notNull().default([]),
  ssoAutoProvision: boolean("sso_auto_provision").notNull().default(false),
  ssoEnforced: boolean("sso_enforced").notNull().default(false),
  // GDPR: conversations older than N days are purged automatically (null = kept).
  retentionDays: integer("retention_days"),
  webhookUrl: text("webhook_url"),
  webhookSecret: text("webhook_secret"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const departments = pgTable(
  "departments",
  {
    id: id(),
    companyId: companyId(),
    name: text("name").notNull(),
    description: text("description"),
    managerName: text("manager_name"),
    managerUserId: uuid("manager_user_id"),
    createdAt: createdAt(),
  },
  (t) => [index("departments_company_idx").on(t.companyId)],
);

/** Organisational roles (job functions) — distinct from the platform role on users. */
export const roles = pgTable(
  "roles",
  {
    id: id(),
    companyId: companyId(),
    title: text("title").notNull(),
    departmentId: uuid("department_id").references(() => departments.id, { onDelete: "set null" }),
    responsibilities: text("responsibilities"),
    createdAt: createdAt(),
  },
  (t) => [index("roles_company_idx").on(t.companyId)],
);

export const users = pgTable(
  "users",
  {
    id: id(),
    // null only for NORIA super administrators
    companyId: uuid("company_id").references(() => companies.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash"),
    platformRole: text("platform_role").notNull().default("employee"), // superadmin | admin | employee
    departmentId: uuid("department_id").references(() => departments.id, { onDelete: "set null" }),
    jobRoleId: uuid("job_role_id").references(() => roles.id, { onDelete: "set null" }),
    jobTitle: text("job_title"),
    active: boolean("active").notNull().default(true),
    ssoProvider: text("sso_provider"), // microsoft | google
    ssoSubject: text("sso_subject"),
    inviteToken: text("invite_token"),
    inviteExpiresAt: timestamp("invite_expires_at", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("users_email_uq").on(t.email),
    index("users_company_idx").on(t.companyId),
    index("users_invite_idx").on(t.inviteToken),
    uniqueIndex("users_sso_uq").on(t.ssoProvider, t.ssoSubject),
  ],
);

/** Fine-grained grants given to a user on top of their platform role. */
export const permissions = pgTable(
  "permissions",
  {
    id: id(),
    companyId: companyId(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    permission: text("permission").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("permissions_user_perm_uq").on(t.userId, t.permission)],
);

export const companyProfiles = pgTable("company_profiles", {
  id: id(),
  companyId: companyId().unique(),
  vision: text("vision"),
  mission: text("mission"),
  philosophy: text("philosophy"),
  culture: text("culture"),
  expectedBehaviors: text("expected_behaviors"),
  ethics: text("ethics"),
  communicationStyle: text("communication_style"),
  generalPolicies: text("general_policies"),
  validationCircuits: text("validation_circuits"),
  responsibilities: text("responsibilities"),
  updatedAt: updatedAt(),
});

export const companyValues = pgTable(
  "company_values",
  {
    id: id(),
    companyId: companyId(),
    name: text("name").notNull(),
    description: text("description"),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("values_company_idx").on(t.companyId)],
);

export const documents = pgTable(
  "documents",
  {
    id: id(),
    companyId: companyId(),
    name: text("name").notNull(),
    category: text("category").notNull().default("other"),
    description: text("description"),
    status: text("status").notNull().default("draft"), // draft | pending | approved | archived
    effectiveDate: date("effective_date"),
    version: integer("version").notNull().default(1),
    ownerDepartmentId: uuid("owner_department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    accessScope: text("access_scope").notNull().default("all"), // all | departments | admins
    allowedDepartmentIds: jsonb("allowed_department_ids").$type<string[]>().notNull().default([]),
    indexStatus: text("index_status").notNull().default("pending"), // pending | processing | indexed | failed
    indexError: text("index_error"),
    chunkCount: integer("chunk_count").notNull().default(0),
    approvedBy: uuid("approved_by"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdBy: uuid("created_by"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("documents_company_idx").on(t.companyId)],
);

export const documentVersions = pgTable(
  "document_versions",
  {
    id: id(),
    companyId: companyId(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type"),
    sizeBytes: integer("size_bytes").notNull().default(0),
    storagePath: text("storage_path").notNull(),
    extractedText: text("extracted_text"),
    pageCount: integer("page_count"),
    uploadedBy: uuid("uploaded_by"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [index("docver_document_idx").on(t.documentId)],
);

export const documentChunks = pgTable(
  "document_chunks",
  {
    id: id(),
    companyId: companyId(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    versionId: uuid("version_id").references(() => documentVersions.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    content: text("content").notNull(),
    section: text("section"),
    page: integer("page"),
    tokenEstimate: integer("token_estimate").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("chunks_doc_idx").on(t.documentId), index("chunks_company_idx").on(t.companyId)],
);

export const knowledgeEmbeddings = pgTable(
  "knowledge_embeddings",
  {
    id: id(),
    companyId: companyId(),
    chunkId: uuid("chunk_id")
      .notNull()
      .references(() => documentChunks.id, { onDelete: "cascade" })
      .unique(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    model: text("model").notNull(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("emb_company_idx").on(t.companyId),
    index("emb_hnsw_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ],
);

export const conversations = pgTable(
  "conversations",
  {
    id: id(),
    companyId: companyId(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("Nouvelle conversation"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("conv_user_idx").on(t.userId), index("conv_company_idx").on(t.companyId)],
);

export type MessageSource = {
  index: number;
  documentId: string;
  documentName: string;
  category: string;
  status: string;
  version: number;
  section: string | null;
  page: number | null;
  excerpt: string;
  score: number;
};

export const messages = pgTable(
  "messages",
  {
    id: id(),
    companyId: companyId(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // user | assistant
    content: text("content").notNull(),
    answerType: text("answer_type"), // official_rule | general_info | recommendation | unverified | not_found | escalation
    sources: jsonb("sources").$type<MessageSource[]>().notNull().default([]),
    model: text("model"),
    latencyMs: integer("latency_ms"),
    topScore: real("top_score"),
    feedback: text("feedback"), // up | down
    feedbackComment: text("feedback_comment"),
    error: text("error"),
    createdAt: createdAt(),
  },
  (t) => [index("msg_conv_idx").on(t.conversationId), index("msg_company_idx").on(t.companyId)],
);

export const aiConfigurations = pgTable("ai_configurations", {
  id: id(),
  companyId: companyId().unique(),
  assistantName: text("assistant_name").notNull().default("Noria"),
  tone: text("tone").notNull().default("professionnel et bienveillant"),
  style: text("style").notNull().default("clair, structuré et concis"),
  formality: text("formality").notNull().default("vouvoiement"),
  language: text("language").notNull().default("fr"),
  behaviorRules: text("behavior_rules"),
  limits: text("limits"),
  allowedTopics: text("allowed_topics"),
  customInstructions: text("custom_instructions"),
  provider: text("provider").notNull().default("openai"),
  baseUrl: text("base_url"),
  apiKeyEncrypted: text("api_key_encrypted"),
  chatModel: text("chat_model").notNull().default("gpt-4o-mini"),
  embeddingModel: text("embedding_model").notNull().default("text-embedding-3-small"),
  // Embeddings can use their own endpoint (e.g. Groq for chat + Mistral for embeddings).
  // "same" = chat endpoint ; "mistral" / "gemini" = fixed endpoints ; "compatible" = any OpenAI-compatible URL.
  embeddingProvider: text("embedding_provider").notNull().default("same"),
  embeddingBaseUrl: text("embedding_base_url"),
  embeddingApiKeyEncrypted: text("embedding_api_key_encrypted"),
  temperature: real("temperature").notNull().default(0.2),
  topK: integer("top_k").notNull().default(6),
  minScore: real("min_score").notNull().default(0.25),
  includeUnapproved: boolean("include_unapproved").notNull().default(false),
  updatedAt: updatedAt(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    companyId: uuid("company_id").references(() => companies.id, { onDelete: "cascade" }),
    userId: uuid("user_id"),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    ip: text("ip"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_company_idx").on(t.companyId)],
);

/** Background job queue (PostgreSQL, FOR UPDATE SKIP LOCKED). */
export const jobs = pgTable(
  "jobs",
  {
    id: id(),
    companyId: uuid("company_id").references(() => companies.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // document.ingest | document.reindex | retention.purge
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    status: text("status").notNull().default("queued"), // queued | running | done | failed
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(3),
    runAfter: timestamp("run_after", { withTimezone: true }).notNull().defaultNow(),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("jobs_status_idx").on(t.status, t.runAfter)],
);

export type Company = typeof companies.$inferSelect;
export type User = typeof users.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type AIConfiguration = typeof aiConfigurations.$inferSelect;
export type CompanyProfile = typeof companyProfiles.$inferSelect;
