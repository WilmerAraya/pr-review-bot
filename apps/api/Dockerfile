FROM node:20-alpine

WORKDIR /app

# Copiamos todo el monorepo para que los workspaces funcionen
COPY package.json ./
COPY packages/ ./packages/
COPY apps/api/ ./apps/api/

RUN npm install

WORKDIR /app/apps/api

CMD ["npm", "run", "dev"]