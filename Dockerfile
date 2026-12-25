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

FROM deps AS migrator

COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts

CMD ["npx", "prisma", "migrate", "deploy"]

FROM deps AS seed

COPY prisma ./prisma
COPY src/config ./src/config
COPY prisma.config.ts ./prisma.config.ts
COPY package.json ./package.json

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
