FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN bash scripts/build-hosted.sh

FROM nginx:stable-alpine
COPY --from=build /app/out/ /usr/share/nginx/html/
EXPOSE 80
