# ==================================================
# Stage 1: Build Environment
# ==================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency mappings
COPY package*.json ./

# Install npm dependencies
RUN npm ci

# Copy full application context
COPY . .

# Compile and minify production package (creates /dist directory)
RUN npm run build

# ==================================================
# Stage 2: Web Server Environment
# ==================================================
FROM nginx:1.25-alpine

# Copy compiled static assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Overwrite default nginx virtual host configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose default HTTP port
EXPOSE 80

# Run nginx daemon in foreground
CMD ["nginx", "-g", "daemon off;"]
