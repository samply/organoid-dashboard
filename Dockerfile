FROM node:26 AS builder
WORKDIR /app

# Install dependencies first to leverage Docker cache
COPY package.json package-lock.json ./
RUN npm ci

# Build the application
COPY . .
RUN npx vite build

# Production image
FROM nginx:1@sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7 AS runner
COPY --from=builder /app/dist /usr/share/nginx/html
COPY --chmod=+x 40-load-env-vars.sh /docker-entrypoint.d/40-load-env-vars.sh
