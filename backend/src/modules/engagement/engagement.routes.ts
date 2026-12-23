import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { badRequest, notFound } from '../../utils/errors.js';
import { sendSuccess } from '../../utils/response.js';
import { hashIpAddress } from '../../utils/validation.js';

export const REACTION_KINDS = ['INSPIRATIF', 'BANGGA', 'INFORMATIF'] as const;
export type ReactionKindValue = (typeof REACTION_KINDS)[number];

export interface ReactionCountsDto {
  INSPIRATIF: number;
  BANGGA: number;
  INFORMATIF: number;
}

export interface ArticleCommentDto {
  id: string;
  authorName: string;
  authorLabel: string | null;
  body: string;
  createdAt: string;
}

export interface ArticleEngagementDto {
  reactions: ReactionCountsDto;
  activeReactions: ReactionKindValue[];
  comments: ArticleCommentDto[];
  totalComments: number;
}

const slugParamSchema = z.object({
  slug: z.string().trim().min(1).max(200),
});

const toggleReactionSchema = z.object({
  kind: z.enum(REACTION_KINDS),
  voter: z.string().trim().max(64).optional(),
});

const createCommentSchema = z.object({
  authorName: z
    .string()
    .trim()
    .min(2, 'Nama pengirim minimal 2 karakter.')
    .max(80, 'Nama pengirim maksimal 80 karakter.'),
  authorLabel: z
    .string()
    .trim()
    .max(60, 'Keterangan peran/kelas maksimal 60 karakter.')
    .optional(),
  body: z
    .string()
    .trim()
    .min(3, 'Tanggapan minimal 3 karakter.')
    .max(1000, 'Tanggapan maksimal 1000 karakter.'),
  website: z.string().trim().max(200).optional(),
});

function resolveVoterHash(
  request: FastifyRequest,
  salt: string,
  explicitVoter?: string,
): string {
  const headerVoter = request.headers['x-tls-voter'];
  const queryVoter =
    request.query && typeof request.query === 'object'
      ? (request.query as Record<string, unknown>).voter
      : undefined;
  const rawToken =
    explicitVoter?.trim() ||
    (typeof headerVoter === 'string' ? headerVoter.trim() : '') ||
    (typeof queryVoter === 'string' ? queryVoter.trim() : '');
  const safeToken = rawToken.slice(0, 64);
  const composite = safeToken ? `${request.ip}:${safeToken}` : request.ip;
  return hashIpAddress(composite, salt);
}

async function buildEngagementPayload(
  app: FastifyInstance,
  articleId: string,
  voterHash: string,
): Promise<ArticleEngagementDto> {
  const [allReactions, approvedComments, totalComments] = await Promise.all([
    app.prisma.articleReaction.findMany({
      where: { articleId },
      select: { kind: true, voterHash: true },
    }),
    app.prisma.articleComment.findMany({
      where: { articleId, status: 'APPROVED' },
      orderBy: [{ createdAt: 'desc' }],
      take: 50,
      select: {
        id: true,
        authorName: true,
        authorLabel: true,
        body: true,
        createdAt: true,
      },
    }),
    app.prisma.articleComment.count({
      where: { articleId, status: 'APPROVED' },
    }),
  ]);

  const reactions: ReactionCountsDto = {
    INSPIRATIF: 0,
    BANGGA: 0,
    INFORMATIF: 0,
  };
  const activeSet = new Set<ReactionKindValue>();

  for (const row of allReactions) {
    const kind = row.kind as ReactionKindValue;
    if (kind in reactions) {
      reactions[kind] += 1;
    }
    if (row.voterHash === voterHash) {
      activeSet.add(kind);
    }
  }

  return {
    reactions,
    activeReactions: REACTION_KINDS.filter((k) => activeSet.has(k)),
    comments: approvedComments.map((c) => ({
      id: c.id,
      authorName: c.authorName,
      authorLabel: c.authorLabel,
      body: c.body,
      createdAt: c.createdAt.toISOString(),
    })),
    totalComments,
  };
}

function countUrlsInText(text: string): number {
  const matches = text.match(/https?:\/\/[^\s]+/gi);
  return matches ? matches.length : 0;
}

export async function publicEngagementRoutes(
  app: FastifyInstance,
): Promise<void> {
  app.get(
    '/articles/:slug/engagement',
    {
      schema: {
        tags: ['Articles'],
        summary: 'Reaksi cepat dan komentar pembaca pada artikel terbit',
      },
    },
    async (request, reply) => {
      reply.header('Cache-Control', 'no-store');
      const { slug } = slugParamSchema.parse(request.params);
      const article = await app.prisma.article.findFirst({
        where: {
          slug: slug.toLowerCase(),
          status: 'PUBLISHED',
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!article) {
        throw notFound('Artikel tidak ditemukan.');
      }

      const voterHash = resolveVoterHash(request, app.env.IP_HASH_SALT);
      const payload = await buildEngagementPayload(app, article.id, voterHash);
      return sendSuccess(reply, payload);
    },
  );

  app.post(
    '/articles/:slug/reactions',
    {
      config: {
        rateLimit: {
          max: 25,
          timeWindow: 60_000,
        },
      },
      schema: {
        tags: ['Articles'],
        summary: 'Toggle reaksi cepat pembaca (Inspiratif, Bangga, Informatif)',
      },
    },
    async (request, reply) => {
      const { slug } = slugParamSchema.parse(request.params);
      const body = toggleReactionSchema.parse(request.body);

      const article = await app.prisma.article.findFirst({
        where: {
          slug: slug.toLowerCase(),
          status: 'PUBLISHED',
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!article) {
        throw notFound('Artikel tidak ditemukan.');
      }

      const voterHash = resolveVoterHash(
        request,
        app.env.IP_HASH_SALT,
        body.voter,
      );

      const existing = await app.prisma.articleReaction.findFirst({
        where: {
          articleId: article.id,
          kind: body.kind,
          voterHash,
        },
        select: { id: true },
      });

      let active = false;
      if (existing) {
        await app.prisma.articleReaction.delete({ where: { id: existing.id } });
        active = false;
      } else {
        await app.prisma.articleReaction.create({
          data: {
            articleId: article.id,
            kind: body.kind,
            voterHash,
          },
        });
        active = true;
      }

      const engagement = await buildEngagementPayload(
        app,
        article.id,
        voterHash,
      );

      return sendSuccess(reply, {
        ...engagement,
        toggled: { kind: body.kind, active },
      });
    },
  );

  app.post(
    '/articles/:slug/comments',
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: 10 * 60_000,
        },
      },
      schema: {
        tags: ['Articles'],
        summary: 'Kirim komentar/tanggapan pembaca pada artikel terbit',
      },
    },
    async (request, reply) => {
      const { slug } = slugParamSchema.parse(request.params);
      const body = createCommentSchema.parse(request.body);

      // Honeypot check against automated bots
      if (body.website && body.website.trim().length > 0) {
        throw badRequest('Permintaan tidak dapat diproses.');
      }

      if (countUrlsInText(body.body) > 1) {
        throw badRequest(
          'Komentar tidak boleh memuat banyak tautan eksternal demi mencegah spam.',
          { body: 'Maksimal 1 tautan dalam komentar.' },
        );
      }

      const article = await app.prisma.article.findFirst({
        where: {
          slug: slug.toLowerCase(),
          status: 'PUBLISHED',
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!article) {
        throw notFound('Artikel tidak ditemukan.');
      }

      const ipHash = hashIpAddress(request.ip, app.env.IP_HASH_SALT);
      const cleanLabel = body.authorLabel?.trim() || null;

      const created = await app.prisma.articleComment.create({
        data: {
          articleId: article.id,
          authorName: body.authorName,
          authorLabel: cleanLabel,
          body: body.body,
          status: 'APPROVED',
          ipHash,
        },
      });

      const totalComments = await app.prisma.articleComment.count({
        where: { articleId: article.id, status: 'APPROVED' },
      });

      return sendSuccess(
        reply,
        {
          comment: {
            id: created.id,
            authorName: created.authorName,
            authorLabel: created.authorLabel,
            body: created.body,
            createdAt: created.createdAt.toISOString(),
          },
          totalComments,
        },
        { status: 201 },
      );
    },
  );
}
