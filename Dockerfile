FROM node:24-alpine AS build
WORKDIR /app
RUN npm install -g pnpm@9

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm -r build

# Server is bundled to a single ESM file, so the runtime needs no node_modules.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8899
COPY --from=build /app/apps/server/dist/index.js ./dist/index.js
COPY --from=build /app/apps/web/dist ./public
EXPOSE 8899
HEALTHCHECK --interval=60s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8899/healthz > /dev/null || exit 1
USER node
CMD ["node", "dist/index.js"]
