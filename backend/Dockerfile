FROM node:22.24.0-bookworm-slim AS base
WORKDIR /app
RUN npm install --global pnpm@10.34.10

FROM base AS build
ENV CI=true
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
COPY nest-cli.json tsconfig.json ./
COPY src ./src
RUN pnpm build && pnpm prune --prod

FROM base
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "dist/main.js"]
