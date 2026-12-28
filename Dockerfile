FROM node:22.14-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ARG VITE_ENABLE_REQUESTER_AI_PANEL=true
ENV VITE_ENABLE_REQUESTER_AI_PANEL=$VITE_ENABLE_REQUESTER_AI_PANEL
ARG VITE_ENABLE_AGENT_AI_PANEL=true
ENV VITE_ENABLE_AGENT_AI_PANEL=$VITE_ENABLE_AGENT_AI_PANEL
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/index.html || exit 1
