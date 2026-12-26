import fs from 'node:fs';
import path from 'node:path';
import { BadRequestException } from '@nestjs/common';
import { UserRole as PrismaUserRole } from '@multigame/database';
import { describe, expect, it, vi } from 'vitest';
import {
  applyOnlineMatchAction,
  createOnlineMatchState,
  sanitizeOnlineMatchStateForViewer,
  type OnlineQuizMatchState,
} from '@multigame/game-engines';
import { AdminService } from '../apps/api/src/admin/admin.service';

describe('Security & anti-cheat checks (Batch E)', () => {
  it('prevents admin self-suspension and self-demotion, and revokes sessions when suspending another user', async () => {
    const auditLogs: Array<Record<string, unknown>> = [];
    const sessionUpdateMany = vi.fn(async () => ({ count: 2 }));
    const mockPrisma = {
      user: {
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) => ({
          id: where.id,
          email: 'target@example.com',
          role: PrismaUserRole.PLAYER,
          isActive: true,
          createdAt: new Date('2026-01-01T00:00:00Z'),
          profile: { displayName: 'Target', username: 'target' },
        })),
        update: vi.fn(
          async ({
            where,
            data,
          }: {
            where: { id: string };
            data: { isActive?: boolean; role?: string };
          }) => ({
            id: where.id,
            email: 'target@example.com',
            role: data.role ?? PrismaUserRole.PLAYER,
            isActive: data.isActive ?? true,
            createdAt: new Date('2026-01-01T00:00:00Z'),
            profile: { displayName: 'Target', username: 'target' },
          }),
        ),
      },
      session: { updateMany: sessionUpdateMany },
      auditLog: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          auditLogs.push(data);
          return { id: 'audit-1' };
        }),
      },
    };

    const svc = new AdminService(mockPrisma as never);

    await expect(
      svc.updateUser('admin-1', 'admin-1', { isActive: false }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      svc.updateUser('admin-1', 'admin-1', { role: 'player' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    const suspended = await svc.updateUser('admin-1', 'user-2', { isActive: false });
    expect(suspended.isActive).toBe(false);
    expect(sessionUpdateMany).toHaveBeenCalledTimes(1);
    expect(auditLogs[0]?.action).toBe('user.updated');
  });

  it('prevents Quiz bank exposure and score forging in online Quiz matches', () => {
    const start = createOnlineMatchState(
      'quiz',
      [
        { playerId: 'u1', seatIndex: 0, displayName: 'Rohan' },
        { playerId: 'u2', seatIndex: 1, displayName: 'Sai' },
      ],
      () => 0.1,
      1000,
    ) as OnlineQuizMatchState;

    const viewer = sanitizeOnlineMatchStateForViewer('quiz', start, 'u1') as {
      question: { correctIndex: number | null; explanation: string | null };
    };
    expect(viewer.question.correctIndex).toBeNull();
    expect(viewer.question.explanation).toBeNull();

    // Non-member rejected
    const intruder = applyOnlineMatchAction('quiz', start, 'u-evil', {
      type: 'answer',
      optionIndex: 0,
    });
    expect(intruder.valid).toBe(false);

    // Out-of-range option rejected
    const badOption = applyOnlineMatchAction('quiz', start, 'u1', {
      type: 'answer',
      optionIndex: 99,
    });
    expect(badOption.valid).toBe(false);

    // Cannot advance round before reveal
    const prematureNext = applyOnlineMatchAction('quiz', start, 'u1', {
      type: 'next_question',
    });
    expect(prematureNext.valid).toBe(false);
  });

  it('ignores client-supplied dice values in Ludo (server RNG is authoritative)', () => {
    const start = createOnlineMatchState('ludo', [
      { playerId: 'u1', seatIndex: 0, displayName: 'Rohan' },
      { playerId: 'u2', seatIndex: 1, displayName: 'Sai' },
    ]);

    const res = applyOnlineMatchAction(
      'ludo',
      start,
      'u1',
      { type: 'roll', dice: 6 },
      () => 0.01, // forces server roll = 1
    );
    expect(res.valid).toBe(true);
    if (res.valid) {
      const next = res.nextState as { ludo: { dice: number | null } };
      expect(next.ludo.dice).toBe(1);
    }
  });

  it('keeps client web bundle free of OAuth client secrets and service-account keys', () => {
    const srcRoot = path.resolve(process.cwd(), 'apps/web/src');
    const stack = [srcRoot];
    while (stack.length > 0) {
      const dir = stack.pop()!;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
          continue;
        }
        if (!/\.(ts|tsx|js|jsx)$/.test(entry.name)) continue;
        const text = fs.readFileSync(full, 'utf8');
        expect(text).not.toMatch(/GOOGLE_CLIENT_SECRET|GOCSPX-|PRIVATE KEY/);
      }
    }
  });
});
