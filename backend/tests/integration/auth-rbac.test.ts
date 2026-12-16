import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../../src/app.js';
import { loadEnv } from '../../src/config/env.js';
import { createMockPrismaClient } from '../helpers/mockPrisma.js';
import { InMemoryStorageClient } from '../helpers/mockStorage.js';

function extractSessionCookie(
  setCookieHeader: string | string[] | undefined,
): string {
  const raw = Array.isArray(setCookieHeader)
    ? setCookieHeader[0]
    : setCookieHeader;
  if (!raw) throw new Error('Missing Set-Cookie header');
  return raw.split(';')[0]!;
}

describe('Auth (Strict Username+Password) & RBAC Tests', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    const { prisma } = await createMockPrismaClient();
    const storage = new InMemoryStorageClient();
    const env = loadEnv({
      NODE_ENV: 'test',
      BCRYPT_ROUNDS: '10',
      RATE_LIMIT_LOGIN_MAX: '5',
      RATE_LIMIT_LOGIN_WINDOW_MS: '60000',
    });

    app = await buildApp({
      env,
      prisma,
      storage,
      checkDbHealth: async () => ({ ok: true, latencyMs: 1 }),
      logger: false,
    });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  async function loginAs(
    username: string,
    password: string,
    ip = '127.0.0.1',
  ): Promise<string> {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      remoteAddress: ip,
      payload: { username, password },
    });
    expect(res.statusCode).toBe(200);
    const header = String(res.headers['set-cookie']);
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    return extractSessionCookie(res.headers['set-cookie']);
  }

  it('rejects unauthenticated requests to /auth/me and /admin/* with 401', async () => {
    const meRes = await app.inject({ method: 'GET', url: '/api/v1/auth/me' });
    expect(meRes.statusCode).toBe(401);

    const adminRes = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/articles',
    });
    expect(adminRes.statusCode).toBe(401);
  });

  it('rejects non-username fields (e.g. email) and wrong credentials, enforcing brute-force rate limit', async () => {
    const emailAttempt = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      remoteAddress: '10.0.0.50',
      payload: {
        email: 'admin@example.com',
        username: 'admin.tls',
        password: 'TlsAdmin!2026Dev',
      },
    });
    expect(emailAttempt.statusCode).toBe(400);

    for (let i = 0; i < 4; i += 1) {
      const bad = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        remoteAddress: '10.0.0.50',
        payload: { username: 'admin.tls', password: 'WrongPassword!' },
      });
      expect(bad.statusCode).toBe(401);
    }

    // 6th request from same IP hits rate limit
    const blocked = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      remoteAddress: '10.0.0.50',
      payload: { username: 'admin.tls', password: 'WrongPassword!' },
    });
    expect(blocked.statusCode).toBe(429);
  });

  it('enforces RBAC across CONTRIBUTOR, EDITOR, and SUPER_ADMIN workflows', async () => {
    const contributorCookie = await loginAs(
      'reporter.tls',
      'TlsReporter!2026Dev',
      '10.0.0.10',
    );
    const editorCookie = await loginAs(
      'editor.tls',
      'TlsEditor!2026Dev',
      '10.0.0.11',
    );
    const adminCookie = await loginAs(
      'admin.tls',
      'TlsAdmin!2026Dev',
      '10.0.0.12',
    );

    // 1. CONTRIBUTOR cannot create PUBLISHED article or set editorial flags
    const forbiddenPublishCreate = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/articles',
      headers: { cookie: contributorCookie },
      payload: {
        title: 'Percobaan Publish Langsung oleh Kontributor',
        subheadline: 'Seharusnya ditolak oleh RBAC.',
        excerpt: 'Kontributor tidak boleh mempublikasikan langsung.',
        categorySlug: 'berita',
        status: 'PUBLISHED',
        blocks: [{ type: 'paragraph', text: 'Isi paragraf percobaan.' }],
      },
    });
    expect(forbiddenPublishCreate.statusCode).toBe(403);

    // 2. CONTRIBUTOR can create own DRAFT and edit it to IN_REVIEW
    const createDraft = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/articles',
      headers: { cookie: contributorCookie },
      payload: {
        title: 'Liputan Draft Baru Ekskul Jurnalistik',
        subheadline: 'Disusun oleh reporter untuk ditinjau editor.',
        excerpt: 'Ringkasan liputan draft reporter yang siap masuk meja editor.',
        categorySlug: 'kegiatan-sekolah',
        status: 'DRAFT',
        blocks: [{ type: 'paragraph', text: 'Isi berita lapangan lengkap.' }],
        tags: ['liputan', 'draft'],
      },
    });
    expect(createDraft.statusCode).toBe(201);
    const draftId = createDraft.json().data.id as string;

    const submitReview = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/articles/${draftId}`,
      headers: { cookie: contributorCookie },
      payload: { status: 'IN_REVIEW' },
    });
    expect(submitReview.statusCode).toBe(200);
    expect(submitReview.json().data.status).toBe('IN_REVIEW');

    // 3. CONTRIBUTOR cannot publish or manage team or users
    const contributorPublish = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/articles/${draftId}/publish`,
      headers: { cookie: contributorCookie },
    });
    expect(contributorPublish.statusCode).toBe(403);

    const contributorTeam = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/team',
      headers: { cookie: contributorCookie },
    });
    expect(contributorTeam.statusCode).toBe(403);

    // 4. EDITOR can publish and archive the article, but cannot manage /admin/users
    const editorPublish = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/articles/${draftId}/publish`,
      headers: { cookie: editorCookie },
      payload: { isEditorsPick: true },
    });
    expect(editorPublish.statusCode).toBe(200);
    expect(editorPublish.json().data.status).toBe('PUBLISHED');
    expect(editorPublish.json().data.isEditorsPick).toBe(true);

    const editorUsers = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/users',
      headers: { cookie: editorCookie },
    });
    expect(editorUsers.statusCode).toBe(403);

    // 5. SUPER_ADMIN can create a new editorial user via /admin/users
    const createUser = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/users',
      headers: { cookie: adminCookie },
      payload: {
        username: 'foto.tls',
        password: 'NewPhotoUser!2026',
        displayName: 'Dimas Aditya',
        editorialRole: 'Fotografer',
        accessLevel: 'CONTRIBUTOR',
      },
    });
    expect(createUser.statusCode).toBe(201);
    expect(createUser.json().data.username).toBe('foto.tls');
    expect(createUser.json().data.editorialRole).toBe('Fotografer');
  });

  it('supports logout and change-password revoking other sessions', async () => {
    const cookieA = await loginAs('editor.tls', 'TlsEditor!2026Dev', '10.0.0.21');
    const cookieB = await loginAs('editor.tls', 'TlsEditor!2026Dev', '10.0.0.22');

    const changeRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/change-password',
      headers: { cookie: cookieA },
      payload: {
        currentPassword: 'TlsEditor!2026Dev',
        newPassword: 'TlsEditor!2026Updated',
      },
    });
    expect(changeRes.statusCode).toBe(200);

    // Session B must now be revoked
    const meB = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { cookie: cookieB },
    });
    expect(meB.statusCode).toBe(401);

    // Session A still works until logout
    const meA = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { cookie: cookieA },
    });
    expect(meA.statusCode).toBe(200);

    const logoutA = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { cookie: cookieA },
    });
    expect(logoutA.statusCode).toBe(200);

    const meAAfter = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { cookie: cookieA },
    });
    expect(meAAfter.statusCode).toBe(401);
  });
});
