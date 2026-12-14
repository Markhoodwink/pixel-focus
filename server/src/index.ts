import { loadServerConfig } from './config.js';
import { createSyncServer } from './app.js';

async function main(): Promise<void> {
  const config = loadServerConfig();
  const handle = createSyncServer(config);
  const bound = await handle.listen();

  console.log(
    `[PixelFocus Server] Запущен на http://${bound.host}:${bound.port} (store: ${config.dataFile})`,
  );

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[PixelFocus Server] Получен сигнал ${signal}, завершение работы...`);
    await handle.close();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void main().catch((error) => {
  console.error('[PixelFocus Server] Критическая ошибка запуска:', error);
  process.exit(1);
});
