/**
 * Email backend base URL resolution for the assessment app.
 *
 * Prefer EXPO_PUBLIC_EMAIL_API_URL (from .env / EAS). Fall back to the
 * deployed GainzAlgo mobile backend so Destinations remain functional when
 * Metro did not inline the env var after a .env change.
 */
export const DEFAULT_EMAIL_API_BASE_URL =
  'https://gainzalgo-mobile.onrender.com';

/** Render free-tier cold starts can exceed 15s; keep requests patient. */
export const EMAIL_API_TIMEOUT_MS = 60_000;

export function resolveEmailApiBaseUrl(
  envValue: string | null | undefined = process.env.EXPO_PUBLIC_EMAIL_API_URL,
  fallback: string = DEFAULT_EMAIL_API_BASE_URL,
): string {
  const raw = typeof envValue === 'string' ? envValue.trim() : '';
  if (raw.length > 0) {
    return raw.replace(/\/$/, '');
  }
  return fallback.replace(/\/$/, '');
}

export function isEmailApiBaseConfigured(
  envValue: string | null | undefined = process.env.EXPO_PUBLIC_EMAIL_API_URL,
): boolean {
  return resolveEmailApiBaseUrl(envValue).length > 0;
}
