# Stage 1: Build the Vite + React application
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_GIS_PRIMARY_BASE_URL=https://mpurbangis.in
ARG VITE_GIS_SECONDARY_BASE_URL=https://urbangis.mp.gov.in

ENV VITE_GIS_PRIMARY_BASE_URL=$VITE_GIS_PRIMARY_BASE_URL
ENV VITE_GIS_SECONDARY_BASE_URL=$VITE_GIS_SECONDARY_BASE_URL

RUN npm run build

# Stage 2: Serve static assets with Nginx
FROM nginx:1.27-alpine AS runner

RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
