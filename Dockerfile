FROM node:22-alpine

WORKDIR /app

COPY package.json server.json ./
COPY bin ./bin

USER node

ENTRYPOINT ["node", "/app/bin/fairmailer-mcp.mjs"]
