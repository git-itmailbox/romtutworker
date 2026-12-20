FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY send.js ./
ENV DATA_DIR=/data NODE_ENV=production
USER node
CMD ["node", "send.js", "--loop"]
