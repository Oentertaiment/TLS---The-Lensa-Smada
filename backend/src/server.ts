import 'dotenv/config';
import { buildApp } from './app.js';
import { disconnectPrisma } from './config/database.js';
import { loadEnv } from './config/env.js';

async function start(): Promise<void> {
  const env = loadEnv();
  const app = await buildApp({ env });

  const shutdown = async (signal: string): Promise<void> => {
    app.log.info({ signal }, 'Menerima sinyal shutdown, menutup server...');
    try {
      await app.close();
      await disconnectPrisma(app.prisma);
      app.log.info('Server dan koneksi database ditutup dengan bersih.');
      process.exit(0);
    } catch (error) {
      app.log.error({ err: error }, 'Gagal melakukan graceful shutdown.');
      process.exit(1);
    }
  };

  process.once('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.once('SIGTERM', () => {
    void shutdown('SIGTERM');
  });

  try {
    await app.listen({ port: env.PORT, host: env.HOST });
    app.log.info(
      `YBC Backend REST API berjalan di http://${env.HOST}:${env.PORT}/api/v1`,
    );
    if (env.NODE_ENV !== 'production') {
      app.log.info(`Dokumentasi OpenAPI tersedia di http://localhost:${env.PORT}/docs`);
    }
  } catch (error) {
    app.log.error({ err: error }, 'Gagal memulai server HTTP.');
    await disconnectPrisma(app.prisma);
    process.exit(1);
  }
}

void start();
