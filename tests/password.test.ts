import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../apps/api/src/auth/password';

describe('Salted scrypt password hashing', () => {
  it('generates distinct salted hashes and verifies valid/invalid passwords cleanly', async () => {
    const hashA = await hashPassword('StrongPass!123');
    const hashB = await hashPassword('StrongPass!123');

    expect(hashA.startsWith('scrypt$')).toBe(true);
    expect(hashA).not.toBe(hashB);
    expect(hashA).not.toContain('StrongPass!123');

    expect(await verifyPassword('StrongPass!123', hashA)).toBe(true);
    expect(await verifyPassword('WrongPass!123', hashA)).toBe(false);
    expect(await verifyPassword('StrongPass!123', null)).toBe(false);
    expect(await verifyPassword('StrongPass!123', 'malformed-hash')).toBe(false);
  });
});
