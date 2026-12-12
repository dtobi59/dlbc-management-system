FROM node:22-bookworm-slim AS build
WORKDIR /srv
COPY package*.json ./
RUN npm ci
COPY src src
COPY vite.config.js index.html ./
ARG VITE_API_URL
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
RUN test -n "$VITE_API_URL" && test -n "$VITE_SUPABASE_URL" && test -n "$VITE_SUPABASE_ANON_KEY" && npm run build
FROM nginxinc/nginx-unprivileged:alpine
COPY --from=build /srv/dist /usr/share/nginx/html
EXPOSE 8080
