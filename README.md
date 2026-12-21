# NORIA — Your Company's Intelligence

Assistant IA interne pour les entreprises, **installé sur leurs propres serveurs** (on-premise) : chaque organisation
dispose de son assistant, alimenté par son identité institutionnelle et ses documents validés (architecture RAG).
L'application reste multi-entreprises (une instance peut héberger plusieurs espaces isolés).

**Installation chez un client : voir [docs/INSTALLATION-ON-PREMISE.md](docs/INSTALLATION-ON-PREMISE.md)** (Docker,
PostgreSQL/pgvector, IA locale Ollama, SSO Microsoft 365 / Google Workspace, sauvegardes, RGPD).

Identité visuelle : `public/brand/` (logo, logo blanc, symbole, icône d'application, wordmark) et
`src/components/brand.tsx` (composants React, palette `#101b35` `#244b78` `#35c6d9` `#e9f4f8`).

## Stack

- **Next.js 16** (App Router, Server Actions, Route Handlers) · **TypeScript** · **Tailwind CSS 4**
- **PostgreSQL + pgvector** via **Drizzle ORM** (migrations SQL dans `drizzle/`)
  - sans `DATABASE_URL` : PostgreSQL embarqué (**PGlite + pgvector**) dans `.data/pglite` — aucune installation requise
- **OpenAI API** ou tout fournisseur compatible OpenAI (Mistral, Azure, Ollama, vLLM…) : chat + embeddings
- Auth : bcrypt + JWT (jose) en cookie httpOnly, vérification en base à chaque requête ;
  **SSO OpenID Connect** Microsoft 365 (Entra ID) et Google Workspace (state, nonce, PKCE, vérification JWKS)
- **File de tâches PostgreSQL** (`jobs`, `FOR UPDATE SKIP LOCKED`) : extraction, indexation, purge RGPD en arrière-plan
- **Docker** : `Dockerfile` (build standalone, utilisateur non-root, healthcheck `/api/health`) + `docker-compose.yml`

## Démarrage

```bash
npm install
cp .env.example .env.local   # puis renseignez APP_SECRET (32+ caractères)
npm run dev                  # http://localhost:3000
```

1. Créez un espace sur `/signup` → assistant d'intégration en 5 étapes.
2. Renseignez une clé API dans **AI Settings** (ou `OPENAI_API_KEY` côté serveur), puis « Tester la connexion ».
3. Importez des documents, **validez-les** (un import n'est jamais approuvé automatiquement), posez vos questions.

Le super administrateur est créé au premier démarrage à partir de `SUPERADMIN_EMAIL` / `SUPERADMIN_PASSWORD` → `/superadmin`.

Production : `docker compose up -d` (voir le guide on-premise), ou `DATABASE_URL=postgres://…` (extension `vector`
disponible) puis `npm run build && npm start`.
Les migrations sont appliquées automatiquement au démarrage.

## Architecture

```
src/
  db/schema.ts          Tables multi-tenant (Companies, Users, Departments, Roles, Permissions, CompanyProfiles,
                        CompanyValues, Documents, DocumentVersions, DocumentChunks, KnowledgeEmbeddings,
                        Conversations, Messages, AIConfigurations, AuditLogs)
  lib/auth.ts           Session, rôles (superadmin / admin / employee) et permissions fines
  lib/documents.ts      Import + filtre d'accès serveur (entreprise, statut, département, confidentialité)
  lib/extract.ts        Extraction PDF (pdfjs), DOCX (mammoth), TXT/MD, CSV, XLSX (exceljs)
  lib/chunk.ts          Découpage en passages avec détection de sections et pages
  lib/indexing.ts       Passages → embeddings → pgvector (réindexation sans réentraînement)
  lib/rag.ts            Recherche vectorielle filtrée + prompt système (identité, valeurs, règles)
  app/api/chat          Streaming NDJSON : passages → LLM → type de réponse + sources citées
  app/api/documents     Upload, nouvelles versions, téléchargement contrôlé
  app/app/*             Overview, AI Assistant, Knowledge Base, Company Identity, Employees,
                        Departments, AI Settings, Analytics, Settings
  app/onboarding        Intégration guidée en 5 étapes
  app/superadmin        Console plateforme (entreprises, offres, suspension, statistiques globales)
```

### Moteur RAG

1. Import → extraction → découpage (section, page) → embeddings (1536 dims) → `knowledge_embeddings`.
2. Question → embedding → recherche cosinus **après** filtrage serveur des droits (entreprise, statut approuvé,
   département, documents confidentiels).
3. Le modèle reçoit le prompt système (identité, valeurs, organisation, règles de comportement), l'historique,
   les passages numérotés et la question.
4. Il classe sa réponse : règle officielle, information générale, recommandation, information non vérifiée,
   information indisponible, validation humaine requise — et cite ses sources `[n]` (document, section, page).

### Sécurité

- Isolation par `company_id` sur toutes les requêtes, à partir de la session serveur uniquement.
- Clés API chiffrées AES-256-GCM (dérivées de `APP_SECRET`), jamais envoyées au navigateur.
- Journal d'audit des actions importantes (conservé 1 an) ; limitation des tentatives de connexion.
- SSO : domaines e-mail déclarés par entreprise, création automatique des comptes optionnelle, SSO imposable aux
  collaborateurs (les administrateurs gardent un accès de secours).

### RGPD

- Page **Privacy & Data** : localisation des données, mode IA (local / fournisseur externe) et liste précise de ce qui est
  transmis, export JSON des données de chaque collaborateur (`/api/privacy/export`).
- Durée de conservation des conversations paramétrable, purge automatique quotidienne.
- Modèles de **DPA** (art. 28) et de **notice d'information** des collaborateurs : `/legal/dpa`, `/legal/notice`.
- Suppression : document (fichiers + index), collaborateur, conversation, espace entier (cascade).

### Automatisations (n8n)

Settings → webhook : NORIA envoie un `POST` JSON signé HMAC-SHA256 (`X-Noria-Signature`) pour chaque événement
(`document.uploaded`, `document.approved`, `employee.invited`, `answer.reported`, …).

### Limites connues du MVP

- Pas d'envoi d'e-mail : les liens d'invitation sont à partager manuellement (ou via un workflow n8n).
- Pas d'OCR pour les PDF scannés.
- Stockage des fichiers sur disque (`STORAGE_DIR`, volume Docker `/data`) — adapté à l'on-premise ; S3 à prévoir pour le cloud.
- SSO : SAML et synchronisation d'annuaire (SCIM) non implémentés ; les départements ne sont pas importés depuis l'annuaire.
- Abonnements / facturation : à venir.
- Intégrations Teams / Slack / Notion / SharePoint (priorité 4) non implémentées.

### Vidéo de démonstration

`public/video/noria-demo.mp4` (1080p, 60 i/s, ~1 min) est générée depuis `video/` : la composition `video/compose.html`
est une animation pilotée par le temps, capturée image par image dans Chrome, avec une bande-son synthétisée.

```bash
cd video && npm install
node render.mjs --events && python3 audio.py   # repères sonores + bande-son
node render.mjs                                # images → out/noria-demo-silent.mp4
./finalize.sh                                  # son + encodage web + affiche → public/video/
```

Le logo 3D animé du fond du hero (`public/video/noria-logo-loop.{webm,mp4}`, boucle de 12 s sans raccord) vient de
`video/logo-loop.html` : `node render.mjs --comp logo-loop.html --name noria-logo-loop`, puis encodage WebM/MP4.
La version du mode clair (`noria-logo-loop-light.*`) : `node render.mjs --comp "logo-loop.html#light" --name noria-logo-loop-light`.

## Espace de démonstration

`npm run seed:demo` crée l'entreprise fictive « Maison Verdier » : 6 départements, 12 personnes, valeurs, identité,
10 documents (approuvés, en attente, brouillon ; dont un réservé à la production et un réservé aux administrateurs).
Arrêtez d'abord `npm run dev` (la base embarquée n'accepte qu'un processus), puis relancez-le : le worker extrait et
indexe les documents. Les identifiants sont écrits en commentaire dans `.env.local`. Relancer le script recrée l'espace.
Aucune conversation n'est inventée : l'assistant répond une fois un fournisseur d'IA configuré.
