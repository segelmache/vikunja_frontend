# Build: docker build -t todunja todunja/
FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM nginx:1.27-alpine
# nginx fills ${VIKUNJA_UPSTREAM} into the template at start-up (other $variables stay untouched).
ENV VIKUNJA_UPSTREAM=http://vikunja:3456 \
    VIKUNJA_NATIVE_URL= \
    VIKUNJA_PUSH_UPSTREAM=http://todunja-push:8080 \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    NGINX_ENVSUBST_FILTER=VIKUNJA_|NGINX_LOCAL_RESOLVERS
COPY deploy/nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK CMD wget -q --spider http://127.0.0.1/ || exit 1
