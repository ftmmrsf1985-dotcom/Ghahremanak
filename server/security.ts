import crypto from 'node:crypto';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';

// Ephemeral fallback avoids committing or writing a session secret to disk
const SERVER_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateTrackingCode(): string {
  const part1 = crypto.randomInt(100, 999);
  const part2 = crypto.randomInt(1000, 9999);
  return `GHK-${part1}-${part2}`;
}

export function signPrivateFileToken(orderId: string, fileId: string, ttlSeconds = 300): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = Buffer.from(JSON.stringify({ orderId, fileId, exp }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SERVER_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyPrivateFileToken(token: string): { orderId: string; fileId: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', SERVER_SECRET).update(payload).digest('base64url');
  if (!timingSafeEqualString(sig, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      orderId?: string;
      fileId?: string;
      exp?: number;
    };
    if (!decoded.orderId || !decoded.fileId || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return { orderId: decoded.orderId, fileId: decoded.fileId };
  } catch {
    return null;
  }
}

export function safeResolveInside(baseDir: string, unsafeFileName: string): string | null {
  const baseResolved = path.resolve(baseDir);
  const cleanName = path.basename(unsafeFileName);
  const target = path.resolve(baseResolved, cleanName);
  if (!target.startsWith(baseResolved + path.sep)) return null;
  return target;
}

export function sanitizePublicUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizePhone(input: string): string {
  // Convert Persian/Arabic digits to English digits and keep digits/+ only
  const normalized = input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[^\d+]/g, '');
  return normalized;
}

export function csvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${trimmed.replace(/"/g, '""')}"`;
}

export function detectFileSignature(buffer: Buffer): 'jpeg' | 'png' | 'webp' | 'pdf' | 'mp4' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  // PDF: %PDF-
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') return 'pdf';
  // MP4: ....ftyp
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') return 'mp4';
  return null;
}

export function createRateLimiter(options: { windowMs: number; max: number; message: string }) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';
    const now = Date.now();
    const list = (hits.get(ip) || []).filter((ts) => now - ts < options.windowMs);
    if (list.length >= options.max) {
      res.status(429).json({ error: options.message });
      return;
    }
    list.push(now);
    hits.set(ip, list);
    if (hits.size > 5000) {
      for (const [k, v] of hits.entries()) {
        if (v.every((ts) => now - ts >= options.windowMs)) hits.delete(k);
      }
    }
    next();
  };
}
