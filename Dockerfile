# Pathfinder: no dependencies, so the image is just Node and the app files.
FROM node:22-alpine
WORKDIR /app
COPY . .
ENV NODE_ENV=production PORT=8080 DATA_DIR=/data TRUST_PROXY=true
RUN mkdir -p /data
EXPOSE 8080
HEALTHCHECK --interval=60s --timeout=5s CMD wget -qO- http://127.0.0.1:${PORT}/healthz || exit 1
CMD ["node", "serve.mjs"]
