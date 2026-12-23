# Build: docker build -t todunja-push todunja/push/
FROM node:22-alpine
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod
COPY src ./src
ENV NODE_ENV=production \
    PORT=8080 \
    DATA_DIR=/data
RUN mkdir /data && chown node:node /data
VOLUME /data
USER node
EXPOSE 8080
HEALTHCHECK CMD wget -q --spider http://127.0.0.1:8080/push/health || exit 1
CMD ["node", "src/main.js"]
