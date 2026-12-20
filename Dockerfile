# syntax=docker/dockerfile:1
#
# One Dockerfile for the whole project. Build context = repository root.
#
#   docker build --target backend  -t auto-eda-backend  .
#   docker build --target frontend -t auto-eda-frontend \
#       --build-arg NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_... .
#
# Targets: backend | frontend | frontend-dev

# =====================================================================
# BACKEND  (FastAPI)
# =====================================================================
FROM python:3.12-slim AS backend

# Docker CLI only (no daemon). dashboard.py shells out to `docker run` to start
# the CSV sandbox container, so the CLI must exist in this image.
COPY --from=docker:27-cli /usr/local/bin/docker /usr/local/bin/docker

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/app/state/hf_cache

WORKDIR /app/backend

# requirements.txt in this repo is UTF-16; convert to UTF-8 (works if it is already UTF-8 too).
# CPU-only PyTorch wheels are preferred to avoid multi-GB CUDA downloads.
COPY backend/requirements.txt .
RUN python -c "d=open('requirements.txt','rb').read(); t=d.decode('utf-16') if d[:2] in (b'\xff\xfe', b'\xfe\xff') else d.decode('utf-8-sig'); open('requirements.txt','w',encoding='utf-8',newline='\n').write(t.replace('\r',''))" \
 && pip install --upgrade pip \
 && pip install --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.txt

COPY backend/ .

# The app uses cwd-relative paths (uploads/, output/, lancedb/, database.sqlite3)
# and ../agno.db, so the working directory doubles as the persistent state dir.
# docker-compose / Kubernetes override this location with a mounted volume.
RUN mkdir -p /app/state/run
WORKDIR /app/state/run

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=120s --retries=3 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/')"]

CMD ["uvicorn", "app:app", "--app-dir", "/app/backend", "--host", "0.0.0.0", "--port", "8000"]


# =====================================================================
# FRONTEND  (Next.js)  -- folder is named "fontend" in this repo
# =====================================================================
FROM node:22-slim AS fe-base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---------- install node_modules once ----------
FROM fe-base AS fe-deps
COPY fontend/package.json fontend/package-lock.json ./
RUN npm ci

# ---------- dev: hot reload (used by docker-compose.dev.yml) ----------
FROM fe-deps AS frontend-dev
ENV NODE_ENV=development
COPY fontend/ .
EXPOSE 3000
CMD ["npm", "run", "dev", "--", "-H", "0.0.0.0"]

# ---------- production build ----------
FROM fe-deps AS fe-builder
# NEXT_PUBLIC_* values are inlined into the JS bundle at build time,
# so the publishable key must be supplied as a build arg.
ARG NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=$NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
COPY fontend/ .
RUN npm run build

# ---------- final production image ----------
FROM fe-base AS frontend
ENV NODE_ENV=production
COPY --from=fe-builder --chown=node:node /app/package.json ./package.json
COPY --from=fe-builder --chown=node:node /app/node_modules ./node_modules
COPY --from=fe-builder --chown=node:node /app/.next ./.next
COPY --from=fe-builder --chown=node:node /app/public ./public
COPY --from=fe-builder --chown=node:node /app/next.config.ts ./next.config.ts
USER node
EXPOSE 3000
# CLERK_SECRET_KEY is read at runtime (pass it as an environment variable, never bake it in).
CMD ["npm", "run", "start", "--", "-H", "0.0.0.0", "-p", "3000"]
