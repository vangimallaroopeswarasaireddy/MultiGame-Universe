# Deployment (Free-Tier & Open-Source First)

MultiGame Universe targets **Web and Android ONLY** (no iOS / Apple Sign-In) and prioritizes free, open-source infrastructure. No paid plans should be enabled without explicit approval.

## Local Development

- **PostgreSQL 16:** `docker compose up -d postgres` (free open-source Docker image)
- **Database setup:** `pnpm db:generate && pnpm db:deploy && pnpm db:seed`
- **Backend API:** `pnpm dev:api` (`http://localhost:3000/api/v1`, Swagger `/api/docs`)
- **Web App:** `pnpm dev:web` (`http://localhost:5173`)
- **Android App:** `pnpm dev:mobile` (Expo Android Emulator or physical Android device)

## Free-Tier Hosting Blueprint & Realistic Limits

Verify each provider's current terms before deploying production traffic:

| Layer | Free-Tier Option | Typical Limits & Tradeoffs |
| --- | --- | --- |
| Web (`apps/web/dist`) | Cloudflare Pages or Vercel Hobby | Free static HTTPS hosting & global CDN. Configure `VITE_API_URL` and `VITE_SOCKET_URL`. Bandwidth / build-minute caps apply on Hobby tiers. |
| API & Socket.IO (`apps/api`) | Render Free Web Service or self-hosted VPS | Free Render web services **sleep after idle** (~15 min) with cold-start latency and limited monthly instance hours. Persistent WebSockets work while awake; use Redis adapter only if scaling beyond 1 instance. |
| PostgreSQL (`database/prisma`) | Neon Free or Supabase Free | Storage caps (~0.5 GB on typical free plans) and idle compute scale-to-zero. Run `pnpm db:deploy && pnpm db:seed` against `DIRECT_URL`. |
| Optional Cache | Upstash Redis Free Tier | Not required for single-instance deployment. |
| Android APK / AAB | Local Gradle or Expo EAS Free Tier | `apps/mobile/eas.json` defines Android-only `development` (APK), `preview` (APK), and `production` (AAB) profiles. Free EAS queues have monthly build caps. |

> Free tiers are suitable for demos, portfolios, and early testing — not guaranteed high-availability or unlimited scale.

## Android APK Build (EAS)

```powershell
cd apps/mobile
pnpm config:check
npx eas login
npx eas build --platform android --profile preview
```

## Pre-Release Security & Git Checklist

1. Initialize Git if not already initialized (`git init`), verify `.gitignore` excludes `.env`, `node_modules`, `dist`, and any downloaded OAuth `client_secret_*.json` files.
2. **Rotate** any OAuth client secrets that were ever shared outside `.env`.
3. Set strong random `SESSION_SECRET` and explicit `CORS_ORIGINS` in production.
4. Set `ADMIN_EMAILS` strictly to trusted operator email(s).
5. Run before every deploy:
   ```powershell
   pnpm db:deploy; pnpm db:seed; pnpm build; pnpm lint; pnpm test; pnpm check:android
   ```

## Required Production Environment Variables

See `.env.example` for the complete list (`DATABASE_URL`, `DIRECT_URL`, `API_PORT`, `CORS_ORIGINS`, `SESSION_SECRET`, `GOOGLE_WEB_CLIENT_ID`, `GOOGLE_ANDROID_CLIENT_ID`, `ADMIN_EMAILS`, `VITE_API_URL`, `VITE_SOCKET_URL`, `VITE_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SOCKET_URL`, `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`).
