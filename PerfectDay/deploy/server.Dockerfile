# Servidor autoritativo (DEC-003): Fastify (/health) + Colyseus (sala `match`, DEC-029) en el puerto 2567.
FROM node:24-alpine
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages ./packages
COPY apps/server ./apps/server
RUN pnpm install --frozen-lockfile --filter @perfectday/server... --prod=false
# Registros de partida (volcado JSON; SQLite en F3). Volumen `matches` en compose.yaml.
RUN mkdir -p /data/matches && chown -R node:node /data
ENV PORT=2567 HOST=0.0.0.0 PD_MATCH_LOG_DIR=/data/matches PD_RECONNECT_WINDOW_S=120
EXPOSE 2567
USER node
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -qO- http://127.0.0.1:2567/health || exit 1
CMD ["pnpm", "--filter", "@perfectday/server", "start"]
