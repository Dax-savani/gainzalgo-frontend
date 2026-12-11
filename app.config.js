const fs = require('fs');
const path = require('path');

/**
 * Load EXPO_PUBLIC_* from local .env without committing secrets.
 * Expo inlines EXPO_PUBLIC_ at bundle time; `extra` is a runtime fallback
 * for native builds that missed a Metro restart after .env changes.
 */
function readEnvFile() {
  const envPath = path.join(__dirname, '.env');
  const values = {};
  if (!fs.existsSync(envPath)) {
    return values;
  }
  const text = fs.readFileSync(envPath, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const eq = trimmed.indexOf('=');
    if (eq <= 0) {
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

const fileEnv = readEnvFile();
const emailApiUrl = (
  process.env.EXPO_PUBLIC_EMAIL_API_URL ||
  fileEnv.EXPO_PUBLIC_EMAIL_API_URL ||
  'https://gainzalgo-mobile.onrender.com'
).replace(/\/$/, '');

/** @type {import('expo/config').ExpoConfig} */
module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...(config.extra ?? {}),
    emailApiUrl,
  },
});
