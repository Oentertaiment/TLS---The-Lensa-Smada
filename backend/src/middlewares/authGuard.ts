import type { AccessLevel } from '@prisma/client';
import type { FastifyRequest, preHandlerHookHandler } from 'fastify';
import { forbidden, unauthorized } from '../utils/errors.js';
import { sha256Hex } from '../utils/validation.js';

export async function authenticateSession(
  request: FastifyRequest,
): Promise<void> {
  const cookieName = request.server.env.SESSION_COOKIE_NAME;
  const rawToken = request.cookies?.[cookieName];

  if (!rawToken || rawToken.trim().length < 16) {
    throw unauthorized();
  }

  const tokenHash = sha256Hex(rawToken);
  const session = await request.server.prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (
    !session ||
    session.revokedAt !== null ||
    session.expiresAt.getTime() <= Date.now() ||
    !session.user.isActive
  ) {
    throw unauthorized('Sesi tidak valid atau telah berakhir. Silakan masuk kembali.');
  }

  request.authUser = {
    id: session.user.id,
    username: session.user.username,
    displayName: session.user.displayName,
    editorialRole: session.user.editorialRole,
    accessLevel: session.user.accessLevel,
  };
  request.sessionId = session.id;
}

export const requireAuth: preHandlerHookHandler = async (request) => {
  await authenticateSession(request);
};

export function requireAccessLevel(
  allowedLevels: readonly AccessLevel[],
): preHandlerHookHandler {
  return async (request) => {
    if (!request.authUser) {
      await authenticateSession(request);
    }
    const current = request.authUser;
    if (!current || !allowedLevels.includes(current.accessLevel)) {
      throw forbidden(
        'Peran akun Anda tidak memiliki izin untuk mengakses sumber daya ini.',
      );
    }
  };
}
