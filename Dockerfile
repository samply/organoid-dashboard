FROM node:26 AS builder
WORKDIR /app

# Install dependencies first to leverage Docker cache
COPY package.json package-lock.json ./
RUN npm ci

# Build the application
COPY . .
RUN npx vite build

# Production image
FROM nginx:1@sha256:de707b1306d43065f013aa76e07e2730dc380dd813e45cfd4d36a3cd54fc195d AS runner
COPY --from=builder /app/dist /usr/share/nginx/html
COPY --chmod=+x 40-load-env-vars.sh /docker-entrypoint.d/40-load-env-vars.sh
