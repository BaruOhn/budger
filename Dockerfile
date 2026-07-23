FROM node:20-bookworm-slim AS base

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

RUN apt-get update -y \
  && apt-get install -y openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*


FROM base AS deps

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

CMD ["sh", "-c", "npx prisma generate && npx prisma db seed"]

FROM deps AS builder

COPY . .

ENV DATABASE_URL="postgresql://build:build@localhost:5432/build?schema=public"
ENV AUTH_SECRET="docker-build-secret"
ENV SMTP_HOST="localhost"
ENV SMTP_PORT="587"
ENV SMTP_USER="build@example.com"
ENV SMTP_PASS="build-password"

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

EXPOSE 3000

CMD ["node", "server.js"]

FROM alpine:3.22 AS scheduler

RUN apk add --no-cache \
  ca-certificates \
  curl

COPY docker/scheduler/run-recurring.sh \
  /usr/local/bin/run-recurring

COPY docker/scheduler/entrypoint.sh \
  /usr/local/bin/scheduler-entrypoint

RUN chmod 755 \
  /usr/local/bin/run-recurring \
  /usr/local/bin/scheduler-entrypoint

ENTRYPOINT ["/usr/local/bin/scheduler-entrypoint"]