FROM node:24-alpine AS builder
WORKDIR /app
RUN corepack enable
# better-sqlite3 (packages/import-homehub) has no prebuilt binary for this Node major on
# musl yet — build tools let npm ci fall back to compiling it from source.
RUN apk add --no-cache python3 make g++
COPY package.json package-lock.json* ./
COPY packages/config/package.json packages/config/
COPY packages/crypto/package.json packages/crypto/
COPY packages/db/package.json packages/db/
COPY packages/auth/package.json packages/auth/
COPY packages/calendar-sync/package.json packages/calendar-sync/
COPY packages/import-homehub/package.json packages/import-homehub/
COPY apps/worker/package.json apps/worker/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
# Keep the runtime COPY valid when npm hoists every workspace dependency.
RUN npm ci && mkdir -p apps/worker/node_modules
COPY . .
RUN npx turbo run build --filter=@domi-ops/worker...

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
ARG SENTRY_RELEASE=domi-ops@unversioned
ENV SENTRY_RELEASE=$SENTRY_RELEASE
COPY --from=builder --chown=node:node /app/apps/worker/dist ./apps/worker/dist
COPY --from=builder --chown=node:node /app/apps/worker/package.json ./apps/worker/
COPY --from=builder --chown=node:node /app/apps/worker/node_modules ./apps/worker/node_modules
COPY --from=builder --chown=node:node /app/packages ./packages
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/package.json ./
RUN cd /app/apps/worker && node --input-type=module -e "await import('@sentry/node')"
USER node
CMD ["node", "--enable-source-maps", "apps/worker/dist/index.js"]
