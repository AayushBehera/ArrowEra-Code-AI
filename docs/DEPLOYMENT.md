# ArrowEra-Code-AI — Production Deployment Guide

---

## Target Deployment Platforms

### Option A — Cloud Run / Container Deployment
```bash
# Build Docker image
docker build -t arrowera-api -f docker/Dockerfile .

# Run container locally
docker run -p 3000:3000 -e GEMINI_API_KEY="your-key" arrowera-api
```

### Option B — Vercel / Railway / Render
1. Connect GitHub repository to hosting provider.
2. Build command: `npm run build`
3. Start command: `npm start` (`node dist/server.cjs`)
4. Add environment variables:
   - `GEMINI_API_KEY`
   - `JWT_SECRET`
   - `NODE_ENV=production`
