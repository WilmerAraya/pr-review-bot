FROM node:20-alpine

WORKDIR /app

# Copiamos manifiestos + lockfile primero para aprovechar la caché de capas:
# npm install solo se re-ejecuta si cambian las dependencias.
COPY package.json package-lock.json ./
COPY packages/ ./packages/
COPY apps/ ./apps/

# Instala todos los workspaces (coincide con el lockfile) y linkea @pr-bot/shared.
RUN npm install

# WORKDIR queda en la raíz del monorepo: así `npm run dev -w apps/worker`
# (el command del docker-compose) resuelve el workspace correctamente.
CMD ["npm", "run", "dev", "-w", "apps/worker"]
