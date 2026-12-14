import path from 'node:path';

export interface ServerConfig {
  port: number;
  host: string;
  syncToken: string;
  nodeEnv: string;
  dataFile: string;
}

export function loadServerConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const portRaw = env.PORT ?? '3010';
  const port = Number.parseInt(portRaw, 10);
  if (Number.isNaN(port) || port < 0 || port > 65535) {
    throw new Error(`Некорректный PORT: "${portRaw}"`);
  }

  const host = (env.HOST ?? '127.0.0.1').trim() || '127.0.0.1';
  const syncToken = (env.SYNC_TOKEN ?? '').trim();
  const nodeEnv = (env.NODE_ENV ?? 'development').trim();
  const dataFile = path.resolve(
    env.DATA_FILE?.trim() || path.resolve(process.cwd(), 'data/runtime/store.json'),
  );

  if (!syncToken) {
    if (nodeEnv === 'production') {
      throw new Error(
        'SYNC_TOKEN обязателен в NODE_ENV=production. Укажите SYNC_TOKEN в .env.',
      );
    }
    console.warn(
      '[PixelFocus Server] ВНИМАНИЕ: SYNC_TOKEN не задан — включён локальный dev-режим без авторизации.',
    );
  }

  return { port, host, syncToken, nodeEnv, dataFile };
}
