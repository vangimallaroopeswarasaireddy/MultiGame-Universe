import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from '@multigame/api-client';

describe('MultiGameApiClient', () => {
  it('builds filtered game catalog URLs cleanly', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ games: [], total: 0 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const client = createApiClient({
      baseUrl: 'http://localhost:3000/api/v1/',
      fetchImpl: fetchMock,
    });

    await client.getGames({ category: 'Strategy', status: 'planned', search: 'chess' });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/games?category=Strategy&status=planned&search=chess',
      expect.any(Object),
    );
  });

  it('injects Authorization Bearer token for protected endpoints', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user: { id: 'u1' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const client = createApiClient({
      baseUrl: 'http://localhost:3000/api/v1',
      getToken: () => 'session-token-123',
      fetchImpl: fetchMock,
    });

    await client.getMe();

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get('Authorization')).toBe('Bearer session-token-123');
  });

  it('throws ApiError with HTTP status when auth token is missing or API returns 503', async () => {
    const clientNoToken = createApiClient({
      baseUrl: 'http://localhost:3000/api/v1',
      getToken: () => null,
      fetchImpl: vi.fn(),
    });
    await expect(clientNoToken.getMe()).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
    });

    const client503 = createApiClient({
      baseUrl: 'http://localhost:3000/api/v1',
      fetchImpl: vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ error: 'Google OAuth not configured', code: 'GOOGLE_OAUTH_NOT_CONFIGURED' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    });

    await expect(client503.signInWithGoogle('dummy-token')).rejects.toBeInstanceOf(ApiError);
  });
});
