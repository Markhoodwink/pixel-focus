import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export interface AuthConfig {
  syncToken: string;
  nodeEnv: string;
}

export function isAuthRequired(config: AuthConfig): boolean {
  return Boolean(config.syncToken) || config.nodeEnv === 'production';
}

export function verifyToken(candidate: string | undefined, expected: string): boolean {
  if (!expected) {
    return false;
  }
  if (!candidate) {
    return false;
  }
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function isAuthorizedToken(
  candidate: string | undefined,
  config: AuthConfig,
): boolean {
  if (!isAuthRequired(config)) {
    return true;
  }
  return verifyToken(candidate, config.syncToken);
}

export function extractBearerToken(authHeader: string | undefined): string | undefined {
  if (!authHeader) {
    return undefined;
  }
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match?.[1]?.trim();
}

export function extractWsToken(requestUrl: string | undefined): string | undefined {
  if (!requestUrl) {
    return undefined;
  }
  try {
    const parsed = new URL(requestUrl, 'http://localhost');
    const token = parsed.searchParams.get('token');
    return token ? token.trim() : undefined;
  } catch {
    return undefined;
  }
}

export function createAuthMiddleware(config: AuthConfig) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const token = extractBearerToken(req.headers.authorization);
    if (!isAuthorizedToken(token, config)) {
      res.status(401).json({
        ok: false,
        error: 'Требуется действующий токен синхронизации (Bearer SYNC_TOKEN).',
      });
      return;
    }
    next();
  };
}
