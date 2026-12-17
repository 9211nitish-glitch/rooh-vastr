FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY index.mjs ./

ENV PORT=4000
ENV HOST=0.0.0.0
ENV AUTH_DIR=/app/auth_info

EXPOSE 4000

CMD ["node", "index.mjs"]
