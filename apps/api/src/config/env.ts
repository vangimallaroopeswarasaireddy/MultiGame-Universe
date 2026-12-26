import path from 'node:path';
import dotenv from 'dotenv';

// Load workspace root .env reliably regardless of working directory
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

export function getApiPort(): number {
  const raw = Number(process.env['API_PORT'] ?? process.env['PORT'] ?? 3000);
  return Number.isFinite(raw) && raw > 0 ? raw : 3000;
}

export function getCorsOrigins(): string[] {
  const raw =
    process.env['CORS_ORIGINS'] ??
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:8081';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getGoogleClientIds(): {
  webClientId: string;
  androidClientId: string;
  allClientIds: string[];
} {
  const webClientId = (process.env['GOOGLE_WEB_CLIENT_ID'] ?? '').trim();
  const androidClientId = (process.env['GOOGLE_ANDROID_CLIENT_ID'] ?? '').trim();
  const allClientIds = [webClientId, androidClientId].filter(Boolean);
  return { webClientId, androidClientId, allClientIds };
}

export function getAdminEmails(): Set<string> {
  const raw = process.env['ADMIN_EMAILS'] ?? '';
  return new Set(
    raw
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function getSessionTtlDays(): number {
  const raw = Number(process.env['SESSION_TTL_DAYS'] ?? 7);
  return Number.isFinite(raw) && raw >= 1 && raw <= 90 ? raw : 7;
}
