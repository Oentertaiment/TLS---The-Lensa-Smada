import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { sendSuccess } from '../../utils/response.js';
import { hashIpAddress } from '../../utils/validation.js';

const contactSubmitSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Nama pengirim minimal 2 karakter.')
      .max(120, 'Nama pengirim maksimal 120 karakter.'),
    email: z
      .string()
      .trim()
      .email('Format alamat surel tidak valid.')
      .max(200, 'Alamat surel maksimal 200 karakter.'),
    topic: z.string().trim().max(120).optional(),
    subject: z
      .string()
      .trim()
      .min(4, 'Subjek pesan minimal 4 karakter.')
      .max(200, 'Subjek pesan maksimal 200 karakter.'),
    message: z
      .string()
      .trim()
      .min(10, 'Isi pesan minimal 10 karakter.')
      .max(5000, 'Isi pesan maksimal 5000 karakter.'),
    // Optional anti-bot honeypot field (should remain empty for human users)
    website: z.string().max(200).optional(),
  })
  .strict();

export async function publicContactRoutes(app: FastifyInstance): Promise<void> {
  app.post(
    '/contact',
    {
      config: {
        rateLimit: {
          max: app.env.RATE_LIMIT_CONTACT_MAX,
          timeWindow: app.env.RATE_LIMIT_CONTACT_WINDOW_MS,
        },
      },
      schema: {
        tags: ['Contact'],
        summary: 'Kirim pesan pembaca ke kotak masuk redaksi TLS',
      },
    },
    async (request, reply) => {
      const body = contactSubmitSchema.parse(request.body);

      // Silent drop for honeypot bots without disclosing detection
      if (body.website && body.website.trim().length > 0) {
        return sendSuccess(
          reply,
          {
            id: 'accepted',
            submittedAt: new Date().toISOString(),
            message: 'Terima kasih. Pesan Anda telah diterima redaksi.',
          },
          { status: 201 },
        );
      }

      const ipHash = hashIpAddress(request.ip, app.env.IP_HASH_SALT);
      const created = await app.prisma.contactMessage.create({
        data: {
          name: body.name,
          email: body.email.toLowerCase(),
          topic: body.topic ?? null,
          subject: body.subject,
          message: body.message,
          status: 'NEW',
          ipHash,
        },
      });

      return sendSuccess(
        reply,
        {
          id: created.id,
          submittedAt: created.createdAt.toISOString(),
          message: `Terima kasih, ${created.name}. Pesan Anda dengan subjek "${created.subject}" telah kami terima.`,
        },
        { status: 201 },
      );
    },
  );
}
