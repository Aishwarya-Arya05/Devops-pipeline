# ==================================================
# Stage 1: Build Environment
# ==================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files for dependency resolution
COPY package*.json ./

# Install all dependencies (including devDependencies)
RUN npm ci

# Copy full source tree
COPY . .

# ==================================================
# Stage 2: Runtime Environment
# ==================================================
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production

# Copy built application source from builder stage
COPY --from=builder /app/src ./src

# Expose default port
EXPOSE 5000

# Execute server startup command
CMD ["node", "src/index.js"]
