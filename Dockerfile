# NORIA — on-premise image
# Build:  docker build -t noria:latest .
FROM node:20-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:20-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# A build-time secret is only needed to satisfy config checks; the real one is injected at runtime.
RUN APP_SECRET=build-time-placeholder-secret-not-used-at-runtime npm run build

FROM node:20-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    STORAGE_DIR=/data/storage
RUN groupadd --system noria && useradd --system --gid noria --home /app noria \
 && mkdir -p /data/storage && chown -R noria:noria /data
COPY --from=builder --chown=noria:noria /app/.next/standalone ./
COPY --from=builder --chown=noria:noria /app/.next/static ./.next/static
COPY --from=builder --chown=noria:noria /app/public ./public
COPY --from=builder --chown=noria:noria /app/drizzle ./drizzle
USER noria
EXPOSE 3000
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
