FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable
# better-sqlite3 (packages/import-homehub) has no prebuilt binary for this Node major on
# musl yet — build tools let npm ci fall back to compiling it from source.
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json turbo.json ./
COPY apps ./apps
COPY packages ./packages
RUN npm ci
RUN npm run build -w @domi-ops/www

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/apps/www/.next/standalone ./
COPY --from=builder /app/apps/www/.next/static ./apps/www/.next/static
COPY --from=builder /app/apps/www/public ./apps/www/public
# Markdown posts are read at request time for America/Chicago date-gating, so they
# must be present in the image even if file tracing misses them. Copy to both
# process.cwd() locations used by getBlogContentDir: /content (image root) and
# /apps/www/content (standalone layout).
COPY --from=builder /app/apps/www/content ./content
COPY --from=builder /app/apps/www/content ./apps/www/content
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
CMD ["node", "apps/www/server.js"]
