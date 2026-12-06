# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source files
COPY . .

# Build the application
RUN npm run build

# Production stage
FROM node:22-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production

# Copy built files from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
COPY --from=builder /app/server.js ./server.js
COPY --from=builder /app/access-control.cjs ./access-control.cjs

# Expose port
EXPOSE 8080

# Set environment variable
ENV PORT=8080

RUN addgroup -g 10007 -S appgroup && adduser -u 10007 -S appuser -G appgroup && \
    chown -R 10007:10007 /app
ENV HOME=/tmp
USER 10007:10007

# Start server
CMD ["node", "server.js"]

