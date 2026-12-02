FROM node:22-slim

WORKDIR /app

COPY package.json ./
COPY src ./src
COPY public ./public
COPY tsconfig.json ./

RUN mkdir -p /data/snapshots /data/uploads

ENV NODE_ENV=production
ENV CMS_HOST=0.0.0.0
ENV PORT=4000

EXPOSE 4000

CMD ["node", "src/index.ts"]

