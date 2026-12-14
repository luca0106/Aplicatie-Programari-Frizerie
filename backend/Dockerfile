FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

# Copy manifests first so Docker caches the npm ci layer when only src/ changes
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

# Drop root privileges inside the container (Principle of Least Privilege)
USER node
EXPOSE 3001
CMD ["node", "src/server.js"]
