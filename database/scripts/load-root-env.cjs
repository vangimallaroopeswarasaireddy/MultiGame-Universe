const fs = require('node:fs');
const path = require('node:path');

/**
 * Loads KEY=VALUE pairs from the monorepo root .env (and optional database/.env)
 * without overwriting environment variables already set by the shell or CI.
 */
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    if (!key || Object.prototype.hasOwnProperty.call(process.env, key)) continue;
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function loadRootEnv() {
  const rootEnv = path.resolve(__dirname, '../../.env');
  const localEnv = path.resolve(__dirname, '../.env');
  loadEnvFile(localEnv);
  loadEnvFile(rootEnv);
}

module.exports = { loadRootEnv };
