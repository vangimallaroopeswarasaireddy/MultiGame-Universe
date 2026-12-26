import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '..');

function walkFiles(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name === '.turbo' ||
      entry.name === '.expo' ||
      entry.name === '.git'
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, acc);
    else acc.push(full);
  }
  return acc;
}

describe('Platform restrictions & secret hygiene', () => {
  it('configures Expo mobile for Android ONLY with no iOS block', () => {
    const appJson = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'apps/mobile/app.json'), 'utf8'),
    ) as { expo: { platforms?: string[]; ios?: unknown; android?: { package?: string } } };

    expect(appJson.expo.platforms).toEqual(['android']);
    expect(appJson.expo.ios).toBeUndefined();
    expect(appJson.expo.android?.package).toBe('com.multigameuniverse.app');

    const easJson = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'apps/mobile/eas.json'), 'utf8'),
    ) as { build: Record<string, { ios?: unknown; android?: unknown }> };

    for (const profile of Object.values(easJson.build)) {
      expect(profile.ios).toBeUndefined();
    }
  });

  it('contains no iOS native project directories or Apple Sign-In references in app code', () => {
    expect(fs.existsSync(path.join(ROOT, 'apps/mobile/ios'))).toBe(false);

    const files = [
      ...walkFiles(path.join(ROOT, 'apps')),
      ...walkFiles(path.join(ROOT, 'packages')),
      ...walkFiles(path.join(ROOT, 'database')),
    ].filter((f) => /\.(ts|tsx|js|jsx|json|prisma|css|html)$/.test(f));

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, `Unexpected Apple Sign-In in ${file}`).not.toMatch(
        /usesAppleSignIn|expo-apple-authentication|SignInWithApple|AppleAuthProvider/i,
      );
      expect(content, `Unexpected bundleIdentifier in ${file}`).not.toMatch(
        /"bundleIdentifier"/i,
      );
    }
  });

  it('contains no hardcoded private keys or Google API keys in source files', () => {
    const files = [
      ...walkFiles(path.join(ROOT, 'apps')),
      ...walkFiles(path.join(ROOT, 'packages')),
      ...walkFiles(path.join(ROOT, 'database')),
    ].filter((f) => /\.(ts|tsx|js|jsx|json|prisma|css|html)$/.test(f));

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, `Potential private key in ${file}`).not.toMatch(
        /BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY/,
      );
      expect(content, `Potential hardcoded API key in ${file}`).not.toMatch(
        /AIza[0-9A-Za-z_-]{35}/,
      );
    }
  });
});
