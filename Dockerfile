# Jeden Dockerfile má čtyři cíle: migrace, seed, sestavení a běh aplikace.
# Docker Compose spustí migrace a seed před startem aplikace.

FROM node:26-trixie-slim AS base

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

# Prisma potřebuje OpenSSL, certifikáty jsou pro šifrované spojení s SMTP a modelem.
RUN apt-get update -y \
  && apt-get install -y openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

FROM base AS deps

# Upozornění na novou verzi Prismy by jen zaplnilo výpis při spuštění.
ENV PRISMA_HIDE_UPDATE_MESSAGE=1

COPY package.json package-lock.json* ./

RUN npm ci

# Migrace a seed potřebují jen Prismu, ovladač databáze, bcryptjs a dotenv.
# Ostatní balíčky vyřadíme, verze zbylých zůstanou podle package-lock.json.
FROM deps AS prisma-deps

RUN node -e ' \
  const fs = require("fs"); \
  const pkg = require("./package.json"); \
  const all = { ...pkg.dependencies, ...pkg.devDependencies }; \
  const keep = ["prisma", "@prisma/client", "@prisma/adapter-pg", "pg", "bcryptjs", "dotenv"]; \
  pkg.dependencies = Object.fromEntries(keep.map((name) => [name, all[name]])); \
  pkg.devDependencies = {}; \
  fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2)); \
  ' \
  && npm prune --omit=dev --no-audit --no-fund

# Do čisté fáze zkopírujeme jen výsledek, smazání ve stejné fázi by image nezmenšilo.
FROM base AS prisma-tools

# Upozornění na nové verze Prismy a npm by jen zaplnila výpis při spuštění.
ENV PRISMA_HIDE_UPDATE_MESSAGE=1
ENV NPM_CONFIG_UPDATE_NOTIFIER=false

COPY --from=prisma-deps /app/node_modules ./node_modules
COPY --from=prisma-deps /app/package.json ./package.json
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts

FROM prisma-tools AS migrator

CMD ["npx", "prisma", "migrate", "deploy"]

FROM prisma-tools AS seed

COPY src/config ./src/config

# Klienta vygenerujeme při sestavení, start pak nečeká a nepotřebuje síť.
# Adresu databáze vyžaduje jen konfigurace, generování se nepřipojuje.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate

CMD ["npx", "prisma", "db", "seed"]

FROM deps AS builder

COPY . .

# Sestavení proměnné jen vyžaduje, skutečné hodnoty dodá až běh aplikace.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build?schema=public"
ENV AUTH_SECRET="docker-build-secret"

RUN npx prisma generate
RUN npm run build

FROM base AS runner

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY docker/entrypoint.sh ./entrypoint.sh

EXPOSE 3000

# Vstupní skript doplní AUTH_SECRET a pak spustí server.
ENTRYPOINT ["sh", "./entrypoint.sh"]

CMD ["node", "server.js"]
