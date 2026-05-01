FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV PORT=4040
EXPOSE 4040

CMD ["npm", "start"]
