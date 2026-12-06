FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .
RUN mkdir -p uploads logs && chown node:node uploads logs

USER node
EXPOSE 3000
CMD ["node", "server.js"]
