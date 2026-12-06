FROM node:24-alpine AS builder
WORKDIR /app
RUN corepack enable
# better-sqlite3 (packages/import-homehub) has no prebuilt binary for this Node major on
# musl yet — build tools let npm ci fall back to compiling it from source.
RUN apk add --no-cache python3 make g++

ARG API_URL=http://api:4000
ENV API_URL=$API_URL
ARG SENTRY_RELEASE=domi-ops@unversioned
ENV SENTRY_RELEASE=$SENTRY_RELEASE

COPY package.json package-lock.json turbo.json tsconfig.json ./
COPY apps ./apps
COPY packages ./packages
RUN npm ci
RUN npm run build -w @domi-ops/config
RUN npm run build -w @domi-ops/web

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
ARG SENTRY_RELEASE=domi-ops@unversioned
ENV SENTRY_RELEASE=$SENTRY_RELEASE
COPY --from=builder --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=builder --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=node:node /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
CMD ["node", "--enable-source-maps", "apps/web/server.js"]
