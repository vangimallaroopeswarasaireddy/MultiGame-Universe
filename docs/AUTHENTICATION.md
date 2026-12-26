# Authentication (Guest + Google OAuth 2.0 + Email/Password — Web & Android ONLY)

MultiGame Universe supports **Guest mode**, **Google Sign-In**, and **Email + Password** accounts. Apple Sign-In is not configured or supported. Authentication is **never simulated** — if Google OAuth credentials are absent, `POST /api/v1/auth/google` returns HTTP `503`.

## Email & Password Authentication

- `POST /api/v1/auth/register` — validates email, password (8–128 chars), and display name (`class-validator`); hashes passwords with Node `crypto.scrypt` (`N=16384, r=8, p=1`, random 16-byte salt per user, stored as `scrypt$<saltHex>$<hashHex>`).
- `POST /api/v1/auth/login` — verifies passwords using `crypto.timingSafeEqual` (performs dummy `scrypt` work for missing or OAuth-only accounts to resist timing leaks).
- Rate-limited with `@nestjs/throttler` (`10/min` register, `20/min` login).
- Plaintext passwords are never logged or stored.
- Guest access allows playing all 14 local/AI/puzzle games on Web with a client-side display name (`sessionStorage`). Creating/joining online multiplayer rooms requires a verified Email or Google account.

## 1. Google Cloud Console Setup

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. Go to **APIs & Services → OAuth consent screen**:
   - Choose **External** (free tier).
   - Add app name (`MultiGame Universe`), support email, and scopes: `openid`, `email`, `profile`.
   - While in Testing mode, add test Google accounts.
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:

### Web Application Client ID
- Application type: **Web application**
- Authorized JavaScript origins:
  - `http://localhost:5173` (local dev)
  - `https://your-production-web-domain.example` (production)
- Authorized redirect URIs:
  - `http://localhost:5173`
  - `https://your-production-web-domain.example`
- Save the generated ID to:
  - `GOOGLE_WEB_CLIENT_ID` (server `.env`)
  - `VITE_GOOGLE_WEB_CLIENT_ID` (web `.env`)

### Android Client ID
- Application type: **Android**
- Package name: `com.multigameuniverse.app`
- SHA-1 certificate fingerprint:
  - Local debug keystore:
    ```bash
    keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android
    ```
  - Production / EAS keystore: copy SHA-1 from `eas credentials`.
- Save the generated ID to:
  - `GOOGLE_ANDROID_CLIENT_ID` (server `.env`)
  - `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` (mobile `.env`)
- Also set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` to your Web client ID when using `expo-auth-session` ID token requests.

## 2. Backend Token Verification Flow

1. Client obtains a Google OIDC `idToken` (Google Identity Services on Web, `expo-auth-session` on Android).
2. Client sends `POST /api/v1/auth/google` with `{ idToken, platform: "web" | "android" }`.
3. `AuthService` calls `OAuth2Client.verifyIdToken({ idToken, audience: [GOOGLE_WEB_CLIENT_ID, GOOGLE_ANDROID_CLIENT_ID] })`.
4. Backend requires `email_verified === true` and valid `sub` / `email` claims.
5. Backend upserts `User`, `Profile`, and `OAuthAccount`, generates a random 32-byte session token, stores ONLY its SHA-256 hash in `sessions`, and returns `{ token, expiresAt, user }`.
6. Android stores the token in `expo-secure-store`; Web stores it in `sessionStorage` (moving to `HttpOnly; Secure; SameSite=Lax` cookies is recommended prior to public launch).
7. Calling `POST /api/v1/auth/logout` sets `revoked_at` in PostgreSQL immediately.
