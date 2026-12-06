FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --ignore-scripts --no-audit
COPY server.mjs groups.mjs ./
COPY public ./public
RUN mkdir -p /data && chown -R node:node /data /app
USER node
ENV HOST=0.0.0.0 PORT=8787 GROUP_DB=/data/groups.json
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=4s CMD node -e "fetch('http://127.0.0.1:8787/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node","server.mjs"]
