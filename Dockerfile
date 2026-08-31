# ==========================================
# HighFlow API - Production Multi-stage Dockerfile
# ==========================================

# Stage 1: Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Copy root manifest and workspace manifests
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY packages/sdk/package*.json ./packages/sdk/

# Install dependencies cleanly from lockfile
RUN npm ci

# Copy source trees
COPY packages/sdk/ ./packages/sdk/
COPY backend/ ./backend/

# Build SDK and Backend TypeScript
RUN npm --prefix packages/sdk run build
RUN npm --prefix backend run build

# Stage 2: Production runtime stage
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

# Security: Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S highflow -u 1001

# Copy backend package manifest and install production dependencies only
COPY backend/package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy built artefacts from builder
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/packages/sdk/dist ./node_modules/@highflow/sdk/dist

USER highflow

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:4000/health || exit 1

CMD ["node", "dist/server.js"]
