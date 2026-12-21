# NORIA — Guide d'installation on-premise

Ce guide s'adresse à l'équipe informatique de l'entreprise cliente. Il installe NORIA **sur les serveurs de l'entreprise** :
l'application, la base PostgreSQL (avec pgvector), les fichiers et, en option, les modèles d'IA restent dans votre infrastructure.

## 1. Prérequis

| Élément | Minimum (100 collaborateurs) | Avec IA locale |
|---|---|---|
| Serveur | Linux x86_64, 2 vCPU, 4 Go RAM | 8 vCPU, 32 Go RAM, ou un GPU NVIDIA 16 Go+ |
| Disque | 20 Go + volume des documents | + 20 à 50 Go pour les modèles |
| Logiciels | Docker 24+ et Docker Compose v2 | idem (+ NVIDIA Container Toolkit si GPU) |
| Réseau | Un nom DNS interne (ex. `noria.entreprise.local`) et un certificat HTTPS | — |

## 2. Installation

```bash
# 1. Récupérer le livrable NORIA (archive ou dépôt fourni par l'éditeur)
cd noria

# 2. Configurer l'instance
cp deploy/noria.env.example deploy/noria.env
openssl rand -base64 48        # → valeur de APP_SECRET
#   éditez deploy/noria.env : APP_SECRET, APP_URL, SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD, moteur IA, SSO

# 3. Mot de passe PostgreSQL (fichier .env lu par docker compose)
echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)" > .env

# 4. Démarrer
docker compose up -d --build                    # NORIA + PostgreSQL
# ou, avec l'IA locale :
docker compose --profile local-ai up -d --build
```

Au premier démarrage, NORIA crée les tables (migrations automatiques) et le compte super administrateur.
Vérifiez : `curl http://localhost:3000/api/health` doit répondre `{"status":"ok"}`.

Placez ensuite NORIA derrière le reverse proxy HTTPS de l'entreprise (Nginx, Traefik, F5…) en pointant vers le port 3000.
Si vous servez NORIA en HTTP simple sur un réseau interne, mettez une URL `http://…` dans `APP_URL` : les cookies
de session sont alors émis sans l'attribut `Secure`.

## 3. Moteur d'IA

### Option A — IA locale (aucune donnée ne sort)

```bash
docker compose exec ollama ollama pull qwen2.5:7b-instruct   # modèle de conversation (exemple)
docker compose exec ollama ollama pull bge-m3                # modèle d'embeddings (1024 dimensions)
```

Dans `deploy/noria.env` : `OPENAI_BASE_URL=http://ollama:11434/v1` et `OPENAI_API_KEY` vide.
Puis, dans NORIA → **AI Settings** : modèle de conversation `qwen2.5:7b-instruct`, modèle d'embeddings `bge-m3`,
**Tester la connexion**, puis **Knowledge Base → Réindexer tout**.

Les modèles d'embeddings de 768 ou 1024 dimensions sont acceptés (NORIA stocke des vecteurs de 1536 dimensions et complète
les plus petits par des zéros, ce qui ne change pas la similarité cosinus). Choisissez la taille du modèle de conversation
selon le matériel : un modèle 7-8B tourne sur CPU mais lentement ; un GPU est recommandé au-delà de quelques utilisateurs
simultanés.

### Option B — Fournisseur externe

OpenAI, Azure OpenAI, Mistral ou tout service compatible avec l'API OpenAI. Renseignez la clé (et l'URL pour Azure/Mistral)
soit dans `deploy/noria.env` (clé de l'instance), soit par entreprise dans **AI Settings** (chiffrée en base).
La page **Privacy & Data** affiche alors aux collaborateurs ce qui est transmis au fournisseur.

## 4. SSO — Microsoft 365 (Entra ID)

1. Portail Azure → **Microsoft Entra ID → Inscriptions d'applications → Nouvelle inscription**.
   - Nom : `NORIA` · Comptes : *Cet annuaire uniquement*.
   - URI de redirection (Web) : `https://noria.entreprise.local/api/auth/sso/microsoft/callback`.
2. **Certificats et secrets** → nouveau secret client.
3. Dans `deploy/noria.env` : `MICROSOFT_TENANT_ID` (ID de l'annuaire), `MICROSOFT_CLIENT_ID` (ID d'application),
   `MICROSOFT_CLIENT_SECRET`. Redémarrez : `docker compose up -d`.

## 5. SSO — Google Workspace

1. Google Cloud Console → **API et services → Identifiants → Créer un ID client OAuth** (application Web).
   - Écran de consentement : type **Interne** (réservé à votre organisation Workspace).
   - URI de redirection : `https://noria.entreprise.local/api/auth/sso/google/callback`.
2. Dans `deploy/noria.env` : `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_ALLOWED_DOMAINS=entreprise.com`.

## 6. Activer le SSO dans NORIA

Connecté en administrateur de l'entreprise → **Settings → Authentification unique** :

- **Domaines e-mail** : `entreprise.com` (un domaine ne peut appartenir qu'à un seul espace).
- **Création automatique des comptes** : tout collaborateur du domaine peut se connecter sans invitation (rôle collaborateur).
  Sinon, seuls les collaborateurs invités peuvent se connecter.
- **Imposer le SSO** : la connexion par mot de passe est refusée aux collaborateurs. Les administrateurs gardent leur
  mot de passe comme accès de secours.

Contrôles appliqués à chaque connexion : `state`, `nonce` et PKCE, signature du jeton vérifiée avec les clés publiques
du fournisseur, audience, émetteur, annuaire Microsoft attendu, domaine Workspace autorisé, domaine e-mail déclaré par
l'entreprise. Un compte NORIA existant ne peut être relié qu'à une seule identité SSO.

## 7. Tâches en arrière-plan

L'import d'un document rend la main immédiatement ; l'extraction du texte et le calcul des embeddings sont faits par la
file de tâches (table `jobs`, verrouillage `FOR UPDATE SKIP LOCKED`, 3 tentatives avec délai croissant). La même file
purge chaque jour les conversations dépassant la durée de conservation choisie (**Privacy & Data**) et les journaux
d'audit de plus d'un an.

Par défaut, le conteneur web traite la file (`NORIA_WORKER=on`). Pour une charge importante, lancez un second conteneur
identique dédié au traitement et mettez `NORIA_WORKER=off` sur les conteneurs web.

## 8. Sauvegardes

```bash
# Base de données (à planifier chaque nuit)
docker compose exec -T db pg_dump -U noria -Fc noria > noria-$(date +%F).dump
# Fichiers des documents
docker run --rm -v noria_noria-files:/data -v "$PWD":/backup alpine tar czf /backup/noria-files-$(date +%F).tgz -C /data .
```

Restauration : `docker compose exec -T db pg_restore -U noria -d noria --clean < noria-AAAA-MM-JJ.dump`.
Conservez aussi `deploy/noria.env` (le `APP_SECRET` est nécessaire pour déchiffrer les clés API stockées).

## 9. Mises à jour

```bash
# Nouvelle version livrée par l'éditeur
docker compose pull            # ou : docker compose build
docker compose up -d           # les migrations s'appliquent au démarrage
```

Faites une sauvegarde avant chaque mise à jour.

## 10. Conformité RGPD

- Les données restent sur l'infrastructure de l'entreprise (indiquez son emplacement dans `NORIA_DATA_LOCATION`).
- Modèles fournis dans l'application (**Privacy & Data → Documents de conformité**) : accord de traitement (DPA, art. 28)
  et notice d'information des collaborateurs. Faites-les relire par votre DPO.
- Droits des personnes : export JSON par chaque collaborateur, suppression des conversations, suppression des comptes par
  l'administrateur, suppression complète de l'espace.
- Inscrivez NORIA au registre des traitements. Si vous importez des données sensibles (santé, etc.), réalisez une AIPD.
