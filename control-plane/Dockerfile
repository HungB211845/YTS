# 1. Build Stage
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY package-lock.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build

# 2. Production Stage
FROM node:20-slim
WORKDIR /app
ENV NODE_ENV=production
# Install OpenSSL 1.1 for Prisma
RUN apt-get update -y && apt-get install -y openssl libssl-dev && rm -rf /var/lib/apt/lists/*
# Copy necessary files from the build stage, maintaining structure
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/src/prisma ./src/prisma
# Explicitly ensure the generated Prisma client is present
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma

CMD ["node", "dist/main.js"]