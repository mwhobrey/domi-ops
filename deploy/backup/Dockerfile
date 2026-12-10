FROM restic/restic:0.20.0@sha256:93999df80d4ac6cb148e82d2ef1fe6a81996f17ff535e772723538211b31555a AS restic
FROM node:24-alpine
WORKDIR /backup
COPY --from=restic /usr/bin/restic /usr/local/bin/restic
COPY deploy/backup/package.json deploy/backup/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY scripts/backups ./scripts/backups
ENV NODE_ENV=production BACKUP_WORK_ROOT=/work
ENTRYPOINT ["node", "scripts/backups/cli.mjs"]
