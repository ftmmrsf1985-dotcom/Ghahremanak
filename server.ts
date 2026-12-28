import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { z } from 'zod';
import {
  ALL_PERMISSIONS,
  ORDER_STATUS_META,
  type AdminPermission,
  type OrderFileRecord,
  type OrderRecord,
  type OrderStatus,
  type PublicOrderTrackingResult,
  type PublicUser,
} from './shared/types.ts';
import {
  PRIVATE_UPLOADS_DIR,
  PUBLIC_UPLOADS_DIR,
  addAuditLog,
  getDb,
  hasPermission,
  mutateDb,
  toPublicUser,
} from './server/db.ts';
import {
  createRateLimiter,
  csvCell,
  detectFileSignature,
  generateSessionToken,
  generateTrackingCode,
  hashPassword,
  hashToken,
  safeResolveInside,
  sanitizePhone,
  sanitizePublicUrl,
  signPrivateFileToken,
  timingSafeEqualString,
  verifyPassword,
  verifyPrivateFileToken,
} from './server/security.ts';

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const app = express();
app.set('trust proxy', 1);

// Baseline security headers (omitting X-Frame-Options for AI Studio preview iframe compatibility)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(express.json({ limit: '2mb' }));

// Rate limiters
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'تعداد تلاش‌های ورود بیش از حد مجاز است. لطفاً چند دقیقه دیگر دوباره امتحان کنید.',
});
const orderLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'تعداد درخواست‌های ثبت سفارش در بازه کوتاه زیاد است. لطفاً کمی بعد دوباره تلاش کنید.',
});
const trackLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 30,
  message: 'تعداد استعلام‌ها بیش از حد مجاز است. لطفاً کمی صبر کنید.',
});
const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'تعداد پیام‌های ارسالی زیاد است. لطفاً کمی بعد دوباره امتحان کنید.',
});

// Upload handlers in memory so we can inspect magic bytes before writing to disk
const privateUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 3 },
});

const publicUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 1 },
});

interface AuthedRequest extends Request {
  user?: PublicUser;
  sessionTokenHash?: string;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length >= 16 ? token : null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'برای دسترسی به این بخش باید وارد حساب مدیریت شوید.' });
    return;
  }
  const tokenHash = hashToken(token);
  const db = getDb();
  const session = db.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session || session.expiresAt < Date.now()) {
    res.status(401).json({ error: 'نشست شما منقضی شده است. لطفاً دوباره وارد شوید.' });
    return;
  }
  const user = db.users.find((u) => u.id === session.userId && u.active);
  if (!user) {
    res.status(401).json({ error: 'حساب کاربری معتبر یا فعال نیست.' });
    return;
  }
  req.user = toPublicUser(user);
  req.sessionTokenHash = tokenHash;
  next();
}

function requirePermission(perm: AdminPermission) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'ابتدا وارد شوید.' });
      return;
    }
    if (!hasPermission(req.user, perm)) {
      res.status(403).json({ error: 'شما مجوز دسترسی به این بخش را ندارید.' });
      return;
    }
    next();
  };
}

// SEO endpoints
app.get('/robots.txt', (req, res) => {
  const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n')
  );
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const db = getDb();
  const routes = [
    '/',
    '/products',
    '/showcase',
    '/world',
    '/order',
    '/track',
    '/about',
    '/contact',
    '/privacy',
    '/terms',
    ...db.showcase.filter((s) => s.published).map((s) => `/showcase/${encodeURIComponent(s.slug)}`),
    ...db.worldPosts.filter((w) => w.published).map((w) => `/world/${encodeURIComponent(w.slug)}`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((r) => `  <url><loc>${baseUrl}${r}</loc></url>`).join('\n')}
</urlset>`;
  res.type('application/xml').send(xml);
});

// ==================== PUBLIC API ====================

app.get('/api/bootstrap', (_req, res) => {
  const db = getDb();
  res.json({
    settings: db.settings,
    products: db.products.filter((p) => p.active).sort((a, b) => a.sortOrder - b.sortOrder),
    categories: db.categories.sort((a, b) => a.sortOrder - b.sortOrder),
    showcase: db.showcase.filter((s) => s.published).sort((a, b) => a.sortOrder - b.sortOrder),
    worldPosts: db.worldPosts.filter((w) => w.published).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    videos: db.videos.filter((v) => v.published).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    faqs: db.faqs.filter((f) => f.published).sort((a, b) => a.sortOrder - b.sortOrder),
  });
});

app.get('/api/showcase/:slug', (req, res) => {
  const db = getDb();
  const item = db.showcase.find((s) => s.published && (s.slug === req.params.slug || s.id === req.params.slug));
  if (!item) {
    res.status(404).json({ error: 'نمونه‌کار موردنظر یافت نشد.' });
    return;
  }
  res.json(item);
});

const orderSchema = z.object({
  productId: z.string().min(1).max(80),
  parentName: z.string().trim().min(2, 'نام والد یا سفارش‌دهنده الزامی است.').max(120),
  phone: z.string().trim().min(7, 'شماره تماس معتبر وارد کنید.').max(25),
  city: z.string().trim().min(2, 'نام شهر را وارد کنید.').max(80),
  preferredContact: z.enum(['eitaa', 'phone', 'sms']).default('eitaa'),
  childName: z.string().trim().min(1, 'نام کودک الزامی است.').max(80),
  childAge: z.string().trim().min(1, 'سن کودک الزامی است.').max(40),
  childInterests: z.string().trim().max(600).optional().default(''),
  characterTraits: z.string().trim().max(600).optional().default(''),
  parentNotes: z.string().trim().max(1000).optional().default(''),
  storyTopic: z.string().trim().max(300).optional().default(''),
  sceneCount: z.string().trim().max(60).optional().default(''),
  approxDuration: z.string().trim().max(80).optional().default(''),
  storyStyle: z.string().trim().max(150).optional().default(''),
  moralMessage: z.string().trim().max(300).optional().default(''),
  specialRequests: z.string().trim().max(1200).optional().default(''),
  needsGuidance: z.union([z.boolean(), z.string()]).optional().default(false),
  parentalConsentAccepted: z.union([z.boolean(), z.string()]).optional().default(false),
  fileKinds: z.string().optional().default('[]'),
  website: z.string().optional().default(''), // honeypot spam trap
});

app.post('/api/orders', orderLimiter, (req, res, next) => {
  privateUpload.array('files', 3)(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: 'حداکثر ۳ فایل با حجم مجاز ۱۵ مگابایت برای هر فایل قابل ارسال است.' });
      return;
    }
    if (err) {
      res.status(400).json({ error: 'خطا در دریافت فایل‌های پیوست.' });
      return;
    }
    next();
  });
}, async (req, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'اطلاعات فرم ناقص یا نامعتبر است.' });
    return;
  }
  const data = parsed.data;
  if (data.website && data.website.trim().length > 0) {
    // Silent honeypot reject
    res.status(400).json({ error: 'درخواست نامعتبر شناسایی شد.' });
    return;
  }
  const cleanPhone = sanitizePhone(data.phone);
  if (cleanPhone.length < 10) {
    res.status(400).json({ error: 'لطفاً شماره تماس معتبر (حداقل ۱۰ رقم) وارد کنید.' });
    return;
  }

  const uploadedFiles = Array.isArray(req.files) ? req.files : [];
  const parentalConsentAccepted =
    data.parentalConsentAccepted === true || data.parentalConsentAccepted === 'true';
  const needsGuidance = data.needsGuidance === true || data.needsGuidance === 'true';

  if (uploadedFiles.length > 0 && !parentalConsentAccepted) {
    res.status(400).json({
      error: 'برای بارگذاری تصویر یا فایل مربوط به کودک، تأیید رضایت صریح والد یا سرپرست قانونی الزامی است.',
    });
    return;
  }

  // Validate uploaded file signatures and sizes strictly before persisting
  let fileKinds: string[] = [];
  try {
    const parsedKinds = JSON.parse(data.fileKinds);
    if (Array.isArray(parsedKinds)) fileKinds = parsedKinds.map(String);
  } catch {
    fileKinds = [];
  }

  const validatedFiles: Array<{
    buf: Buffer;
    ext: string;
    mimeType: string;
    originalName: string;
    kind: OrderFileRecord['kind'];
  }> = [];

  for (let i = 0; i < uploadedFiles.length; i++) {
    const f = uploadedFiles[i];
    const sig = detectFileSignature(f.buffer);
    if (sig !== 'jpeg' && sig !== 'png' && sig !== 'webp' && sig !== 'pdf') {
      res.status(400).json({
        error: 'فرمت یکی از فایل‌های ارسالی مجاز نیست. فقط تصاویر JPG، PNG، WEBP یا فایل PDF پذیرفته می‌شوند.',
      });
      return;
    }
    if (sig !== 'pdf' && f.size > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'حداکثر حجم هر تصویر ۵ مگابایت است.' });
      return;
    }
    const extMap = { jpeg: '.jpg', png: '.png', webp: '.webp', pdf: '.pdf' } as const;
    const mimeMap = {
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      pdf: 'application/pdf',
    } as const;
    const rawKind = fileKinds[i];
    const kind: OrderFileRecord['kind'] =
      rawKind === 'child_reference' || rawKind === 'artwork' ? rawKind : 'attachment';

    validatedFiles.push({
      buf: f.buffer,
      ext: extMap[sig],
      mimeType: mimeMap[sig],
      originalName: path.basename(f.originalname).slice(0, 120),
      kind,
    });
  }

  try {
    const order = await mutateDb((db) => {
      const product = db.products.find((p) => p.id === data.productId && p.active);
      if (!product) {
        throw new Error('PRODUCT_NOT_FOUND');
      }
      let trackingCode = generateTrackingCode();
      while (db.orders.some((o) => o.trackingCode === trackingCode)) {
        trackingCode = generateTrackingCode();
      }
      const orderId = crypto.randomUUID();
      const now = new Date().toISOString();
      const fileRecords: OrderFileRecord[] = [];

      for (const vf of validatedFiles) {
        const storedName = `${orderId}-${crypto.randomUUID()}${vf.ext}`;
        const destPath = safeResolveInside(PRIVATE_UPLOADS_DIR, storedName);
        if (!destPath) continue;
        fs.writeFileSync(destPath, vf.buf);
        fileRecords.push({
          id: crypto.randomUUID(),
          orderId,
          originalName: vf.originalName,
          storedName,
          mimeType: vf.mimeType,
          sizeBytes: vf.buf.length,
          kind: vf.kind,
          uploadedAt: now,
        });
      }

      const newOrder: OrderRecord = {
        id: orderId,
        trackingCode,
        productId: product.id,
        productTitle: product.title,
        parentName: data.parentName,
        phone: cleanPhone,
        city: data.city,
        preferredContact: data.preferredContact,
        childName: data.childName,
        childAge: data.childAge,
        childInterests: data.childInterests,
        characterTraits: data.characterTraits,
        parentNotes: data.parentNotes,
        storyTopic: data.storyTopic,
        sceneCount: data.sceneCount,
        approxDuration: data.approxDuration,
        storyStyle: data.storyStyle,
        moralMessage: data.moralMessage,
        specialRequests: data.specialRequests,
        needsGuidance,
        parentalConsentAccepted,
        parentalConsentAt: parentalConsentAccepted ? now : '',
        status: 'submitted',
        proposedPrice: '',
        priceDescription: '',
        priceVisibleToCustomer: false,
        internalNotes: '',
        coordinationResult: '',
        importantDates: '',
        files: fileRecords,
        createdAt: now,
        updatedAt: now,
      };

      db.orders.unshift(newOrder);
      db.orderStatusHistory.unshift({
        id: crypto.randomUUID(),
        orderId,
        status: 'submitted',
        note: 'درخواست سفارش اختصاصی در سامانه ثبت شد.',
        changedBy: 'سامانه قهرمانک',
        changedAt: now,
        publicVisible: true,
      });

      return newOrder;
    });

    res.status(201).json({
      trackingCode: order.trackingCode,
      productTitle: order.productTitle,
      status: order.status,
      message: 'درخواست شما با موفقیت ثبت شد! تیم قهرمانک پس از بررسی جزئیات سفارش با شما تماس خواهد گرفت.',
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'PRODUCT_NOT_FOUND') {
      res.status(400).json({ error: 'محصول انتخاب‌شده معتبر یا فعال نیست.' });
      return;
    }
    res.status(500).json({ error: 'خطا در ثبت سفارش. لطفاً دوباره تلاش کنید.' });
  }
});

const trackSchema = z.object({
  trackingCode: z.string().trim().min(4).max(40),
  phone: z.string().trim().min(4).max(25),
});

app.post('/api/orders/track', trackLimiter, (req, res) => {
  const parsed = trackSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'کد پیگیری و شماره تماس تأییدکننده را به‌درستی وارد کنید.' });
    return;
  }
  const normalizedCode = parsed.data.trackingCode
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .toUpperCase();
  const normalizedPhone = sanitizePhone(parsed.data.phone);
  const last4 = normalizedPhone.slice(-4);

  const db = getDb();
  const order = db.orders.find((o) => o.trackingCode.toUpperCase() === normalizedCode);
  if (!order) {
    res.status(404).json({ error: 'سفارشی با این مشخصات یافت نشد.' });
    return;
  }
  const orderPhone = sanitizePhone(order.phone);
  const phoneMatches =
    orderPhone === normalizedPhone || (normalizedPhone.length === 4 && orderPhone.endsWith(last4));
  if (!phoneMatches) {
    res.status(404).json({ error: 'سفارشی با این مشخصات یافت نشد.' });
    return;
  }

  const meta = ORDER_STATUS_META[order.status];
  const history = db.orderStatusHistory
    .filter((h) => h.orderId === order.id && h.publicVisible)
    .sort((a, b) => a.changedAt.localeCompare(b.changedAt))
    .map((h) => ({
      status: h.status,
      label: ORDER_STATUS_META[h.status]?.label || h.status,
      note: h.note,
      changedAt: h.changedAt,
    }));

  // Strictly omit private child info, photos, parent notes, and internal notes
  const result: PublicOrderTrackingResult = {
    trackingCode: order.trackingCode,
    productTitle: order.productTitle,
    status: order.status,
    statusLabel: meta.label,
    statusDescription: meta.description,
    proposedPrice: order.priceVisibleToCustomer && order.proposedPrice ? order.proposedPrice : undefined,
    priceDescription:
      order.priceVisibleToCustomer && order.priceDescription ? order.priceDescription : undefined,
    importantDates: order.importantDates || undefined,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    history,
  };

  res.json(result);
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'نام و نام خانوادگی الزامی است.').max(120),
  phone: z.string().trim().min(7, 'شماره تماس معتبر وارد کنید.').max(25),
  subject: z.string().trim().min(2, 'موضوع پیام را بنویسید.').max(150),
  body: z.string().trim().min(5, 'متن پیام خیلی کوتاه است.').max(2000),
  kind: z.enum(['contact', 'deletion_request']).optional().default('contact'),
  trackingCode: z.string().trim().max(40).optional().default(''),
  website: z.string().optional().default(''),
});

app.post('/api/messages', contactLimiter, async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'اطلاعات پیام معتبر نیست.' });
    return;
  }
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    res.status(400).json({ error: 'درخواست نامعتبر.' });
    return;
  }
  await mutateDb((db) => {
    db.messages.unshift({
      id: crypto.randomUUID(),
      name: parsed.data.name,
      phone: sanitizePhone(parsed.data.phone),
      subject: parsed.data.subject,
      body: parsed.data.body,
      kind: parsed.data.kind,
      trackingCode: parsed.data.trackingCode || undefined,
      read: false,
      createdAt: new Date().toISOString(),
    });
  });
  res.status(201).json({ message: 'پیام شما با موفقیت ثبت شد. به‌زودی با شما تماس می‌گیریم.' });
});

// ==================== AUTH & FIRST-RUN SETUP ====================

app.get('/api/auth/status', (_req, res) => {
  const db = getDb();
  const hasAdminPasscodeEnv = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const hasUsers = db.users.length > 0;
  res.json({
    needsSetup: !hasUsers && !hasAdminPasscodeEnv,
    hasEnvPasscode: hasAdminPasscodeEnv,
  });
});

const setupSchema = z.object({
  username: z.string().trim().min(3, 'نام کاربری حداقل ۳ کاراکتر باشد.').max(40).regex(/^[a-zA-Z0-9._-]+$/, 'نام کاربری فقط می‌تواند شامل حروف انگلیسی، عدد، نقطه و خط تیره باشد.'),
  displayName: z.string().trim().min(2, 'نام نمایشی الزامی است.').max(80),
  password: z.string().min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد.').max(128),
});

app.post('/api/auth/setup', authLimiter, async (req, res) => {
  const hasEnv = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  if (hasEnv) {
    res.status(403).json({ error: 'رمز مدیر از طریق متغیر محیطی سرور تنظیم شده است.' });
    return;
  }
  const parsed = setupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'اطلاعات معتبر نیست.' });
    return;
  }
  try {
    const result = await mutateDb((db) => {
      if (db.users.length > 0) {
        throw new Error('ALREADY_CLAIMED');
      }
      const now = new Date().toISOString();
      const userId = crypto.randomUUID();
      const user = {
        id: userId,
        username: parsed.data.username.toLowerCase(),
        displayName: parsed.data.displayName,
        role: 'admin' as const,
        permissions: [...ALL_PERMISSIONS],
        active: true,
        passwordHash: hashPassword(parsed.data.password),
        createdAt: now,
        lastLoginAt: now,
      };
      db.users.push(user);
      const token = generateSessionToken();
      db.sessions.push({
        tokenHash: hashToken(token),
        userId,
        createdAt: Date.now(),
        expiresAt: Date.now() + SESSION_TTL_MS,
      });
      addAuditLog(db, user, 'ADMIN_SETUP', 'user', userId, 'ایجاد حساب مدیر اصلی در راه‌اندازی اولیه');
      return { token, user: toPublicUser(user) };
    });
    res.status(201).json(result);
  } catch (err) {
    if (err instanceof Error && err.message === 'ALREADY_CLAIMED') {
      res.status(403).json({ error: 'حساب مدیر قبلاً ایجاد شده است. لطفاً وارد شوید.' });
      return;
    }
    res.status(500).json({ error: 'خطا در راه‌اندازی حساب مدیر.' });
  }
});

const loginSchema = z.object({
  username: z.string().trim().min(1).max(60),
  password: z.string().min(1).max(128),
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'نام کاربری و رمز عبور را وارد کنید.' });
    return;
  }
  const username = parsed.data.username.toLowerCase();
  const password = parsed.data.password;
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();

  try {
    const result = await mutateDb((db) => {
      // Env passcode always overrides for primary admin recovery/deploy
      if (envPasscode && timingSafeEqualString(password, envPasscode) && (username === 'admin' || db.users.length === 0)) {
        let adminUser = db.users.find((u) => u.role === 'admin' && u.username === 'admin') || db.users.find((u) => u.role === 'admin');
        const now = new Date().toISOString();
        if (!adminUser) {
          adminUser = {
            id: crypto.randomUUID(),
            username: 'admin',
            displayName: 'مدیر اصلی قهرمانک',
            role: 'admin',
            permissions: [...ALL_PERMISSIONS],
            active: true,
            passwordHash: hashPassword(envPasscode),
            createdAt: now,
            lastLoginAt: now,
          };
          db.users.push(adminUser);
        } else {
          adminUser.lastLoginAt = now;
        }
        const token = generateSessionToken();
        db.sessions = db.sessions.filter((s) => s.expiresAt > Date.now());
        db.sessions.push({
          tokenHash: hashToken(token),
          userId: adminUser.id,
          createdAt: Date.now(),
          expiresAt: Date.now() + SESSION_TTL_MS,
        });
        addAuditLog(db, adminUser, 'LOGIN', 'auth', adminUser.id, 'ورود موفق مدیر اصلی');
        return { token, user: toPublicUser(adminUser) };
      }

      const user = db.users.find((u) => u.username === username && u.active);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        throw new Error('INVALID_CREDENTIALS');
      }
      user.lastLoginAt = new Date().toISOString();
      const token = generateSessionToken();
      db.sessions = db.sessions.filter((s) => s.expiresAt > Date.now());
      db.sessions.push({
        tokenHash: hashToken(token),
        userId: user.id,
        createdAt: Date.now(),
        expiresAt: Date.now() + SESSION_TTL_MS,
      });
      addAuditLog(db, user, 'LOGIN', 'auth', user.id, `ورود موفق کاربر ${user.username}`);
      return { token, user: toPublicUser(user) };
    });
    res.json(result);
  } catch (err) {
    if (err instanceof Error && err.message === 'INVALID_CREDENTIALS') {
      res.status(401).json({ error: 'نام کاربری یا رمز عبور اشتباه است.' });
      return;
    }
    res.status(500).json({ error: 'خطا در فرایند ورود.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/logout', requireAuth, async (req: AuthedRequest, res) => {
  await mutateDb((db) => {
    db.sessions = db.sessions.filter((s) => s.tokenHash !== req.sessionTokenHash);
  });
  res.json({ ok: true });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'رمز عبور جدید حداقل باید ۸ کاراکتر باشد.').max(128),
});

app.post('/api/auth/change-password', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'اطلاعات معتبر نیست.' });
    return;
  }
  try {
    await mutateDb((db) => {
      const user = db.users.find((u) => u.id === req.user!.id);
      if (!user || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
        throw new Error('WRONG_CURRENT');
      }
      user.passwordHash = hashPassword(parsed.data.newPassword);
      // Invalidate other sessions
      db.sessions = db.sessions.filter(
        (s) => s.userId !== user.id || s.tokenHash === req.sessionTokenHash
      );
      addAuditLog(db, user, 'CHANGE_PASSWORD', 'user', user.id, 'تغییر رمز عبور حساب کاربری');
    });
    res.json({ message: 'رمز عبور با موفقیت تغییر یافت.' });
  } catch (err) {
    if (err instanceof Error && err.message === 'WRONG_CURRENT') {
      res.status(400).json({ error: 'رمز عبور فعلی صحیح نیست.' });
      return;
    }
    res.status(500).json({ error: 'خطا در تغییر رمز عبور.' });
  }
});

// ==================== PRIVATE FILE STREAMING ====================

app.get('/api/admin/orders/:orderId/files/:fileId/token', requireAuth, requirePermission('orders'), async (req: AuthedRequest, res) => {
  const db = getDb();
  const order = db.orders.find((o) => o.id === req.params.orderId);
  const file = order?.files.find((f) => f.id === req.params.fileId);
  if (!order || !file) {
    res.status(404).json({ error: 'فایل موردنظر یافت نشد.' });
    return;
  }
  const token = signPrivateFileToken(order.id, file.id, 300);
  await mutateDb((mutDb) => {
    addAuditLog(mutDb, req.user!, 'VIEW_PRIVATE_FILE', 'order_file', file.id, `درخواست لینک موقت فایل سفارش ${order.trackingCode}`);
  });
  res.json({ url: `/api/private-files/${encodeURIComponent(token)}`, expiresInSeconds: 300 });
});

app.get('/api/private-files/:token', (req, res) => {
  const verified = verifyPrivateFileToken(req.params.token);
  if (!verified) {
    res.status(403).json({ error: 'لینک فایل نامعتبر یا منقضی شده است.' });
    return;
  }
  const db = getDb();
  const order = db.orders.find((o) => o.id === verified.orderId);
  const file = order?.files.find((f) => f.id === verified.fileId);
  if (!order || !file) {
    res.status(404).json({ error: 'فایل یافت نشد.' });
    return;
  }
  const filePath = safeResolveInside(PRIVATE_UPLOADS_DIR, file.storedName);
  if (!filePath || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'فایل فیزیکی روی سرور یافت نشد.' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Content-Type', file.mimeType);
  res.setHeader(
    'Content-Disposition',
    `${file.mimeType.startsWith('image/') ? 'inline' : 'attachment'}; filename="${encodeURIComponent(file.originalName)}"`
  );
  res.sendFile(filePath);
});

// ==================== ADMIN API ====================

app.get('/api/admin/dashboard', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const canOrders = hasPermission(req.user!, 'orders');
  const canMessages = hasPermission(req.user!, 'messages');
  res.json({
    newOrders: canOrders ? db.orders.filter((o) => o.status === 'submitted').length : 0,
    reviewOrders: canOrders
      ? db.orders.filter((o) => ['pending_review', 'needs_info', 'awaiting_customer_approval', 'ready_for_review'].includes(o.status)).length
      : 0,
    productionOrders: canOrders ? db.orders.filter((o) => o.status === 'in_production' || o.status === 'approved').length : 0,
    completedOrders: canOrders ? db.orders.filter((o) => o.status === 'completed').length : 0,
    totalOrders: canOrders ? db.orders.length : 0,
    showcaseCount: db.showcase.length,
    publishedProductsCount: db.products.filter((p) => p.active).length,
    unreadMessages: canMessages ? db.messages.filter((m) => !m.read).length : 0,
    totalMessages: canMessages ? db.messages.length : 0,
    recentOrders: canOrders ? db.orders.slice(0, 5) : [],
    recentLogs: req.user!.role === 'admin' ? db.auditLogs.slice(0, 12) : [],
  });
});

app.get('/api/admin/orders', requireAuth, requirePermission('orders'), (req, res) => {
  const db = getDb();
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';

  let list = [...db.orders];
  if (statusFilter && statusFilter !== 'all') {
    list = list.filter((o) => o.status === statusFilter);
  }
  if (q) {
    list = list.filter(
      (o) =>
        o.trackingCode.toLowerCase().includes(q) ||
        o.parentName.toLowerCase().includes(q) ||
        o.childName.toLowerCase().includes(q) ||
        o.phone.includes(sanitizePhone(q))
    );
  }
  res.json(list);
});

app.get('/api/admin/orders/:id', requireAuth, requirePermission('orders'), (req, res) => {
  const db = getDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'سفارش یافت نشد.' });
    return;
  }
  const history = db.orderStatusHistory
    .filter((h) => h.orderId === order.id)
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt));
  res.json({ order, history });
});

const orderUpdateSchema = z.object({
  status: z.enum([
    'submitted',
    'pending_review',
    'needs_info',
    'awaiting_customer_approval',
    'approved',
    'in_production',
    'ready_for_review',
    'completed',
    'cancelled',
  ]).optional(),
  proposedPrice: z.string().max(120).optional(),
  priceDescription: z.string().max(1000).optional(),
  priceVisibleToCustomer: z.boolean().optional(),
  internalNotes: z.string().max(2000).optional(),
  coordinationResult: z.string().max(1500).optional(),
  importantDates: z.string().max(500).optional(),
  statusNote: z.string().max(500).optional(),
  publicVisibleNote: z.boolean().optional().default(true),
});

app.patch('/api/admin/orders/:id', requireAuth, requirePermission('orders'), async (req: AuthedRequest, res) => {
  const parsed = orderUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات ارسالی نامعتبر است.' });
    return;
  }
  const d = parsed.data;
  try {
    const updated = await mutateDb((db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) throw new Error('NOT_FOUND');
      const now = new Date().toISOString();
      const prevStatus = order.status;

      if (d.status !== undefined) order.status = d.status as OrderStatus;
      if (d.proposedPrice !== undefined) order.proposedPrice = d.proposedPrice;
      if (d.priceDescription !== undefined) order.priceDescription = d.priceDescription;
      if (d.priceVisibleToCustomer !== undefined) order.priceVisibleToCustomer = d.priceVisibleToCustomer;
      if (d.internalNotes !== undefined) order.internalNotes = d.internalNotes;
      if (d.coordinationResult !== undefined) order.coordinationResult = d.coordinationResult;
      if (d.importantDates !== undefined) order.importantDates = d.importantDates;
      order.updatedAt = now;

      if (d.status && (d.status !== prevStatus || (d.statusNote && d.statusNote.trim()))) {
        db.orderStatusHistory.unshift({
          id: crypto.randomUUID(),
          orderId: order.id,
          status: order.status,
          note: d.statusNote?.trim() || `وضعیت به «${ORDER_STATUS_META[order.status].label}» تغییر یافت.`,
          changedBy: req.user!.displayName,
          changedAt: now,
          publicVisible: d.publicVisibleNote,
        });
      } else if (d.statusNote && d.statusNote.trim()) {
        db.orderStatusHistory.unshift({
          id: crypto.randomUUID(),
          orderId: order.id,
          status: order.status,
          note: d.statusNote.trim(),
          changedBy: req.user!.displayName,
          changedAt: now,
          publicVisible: d.publicVisibleNote,
        });
      }

      addAuditLog(
        db,
        req.user!,
        'UPDATE_ORDER',
        'order',
        order.id,
        `به‌روزرسانی سفارش ${order.trackingCode} (وضعیت: ${ORDER_STATUS_META[order.status].label})`
      );
      return order;
    });
    res.json(updated);
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') {
      res.status(404).json({ error: 'سفارش یافت نشد.' });
      return;
    }
    res.status(500).json({ error: 'خطا در به‌روزرسانی سفارش.' });
  }
});

// Privacy-compliant permanent deletion of order + private child reference files
app.delete('/api/admin/orders/:id', requireAuth, requirePermission('orders'), async (req: AuthedRequest, res) => {
  try {
    await mutateDb((db) => {
      const idx = db.orders.findIndex((o) => o.id === req.params.id);
      if (idx === -1) throw new Error('NOT_FOUND');
      const [removed] = db.orders.splice(idx, 1);
      for (const f of removed.files) {
        const target = safeResolveInside(PRIVATE_UPLOADS_DIR, f.storedName);
        if (target && fs.existsSync(target)) {
          fs.unlinkSync(target);
        }
      }
      db.orderStatusHistory = db.orderStatusHistory.filter((h) => h.orderId !== removed.id);
      addAuditLog(
        db,
        req.user!,
        'DELETE_ORDER',
        'order',
        removed.id,
        `حذف کامل سفارش ${removed.trackingCode} و فایل‌های خصوصی مرتبط`
      );
    });
    res.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') {
      res.status(404).json({ error: 'سفارش یافت نشد.' });
      return;
    }
    res.status(500).json({ error: 'خطا در حذف سفارش.' });
  }
});

app.get('/api/admin/orders-export/csv', requireAuth, requirePermission('orders'), (_req, res) => {
  const db = getDb();
  const headers = [
    'کد پیگیری',
    'محصول',
    'وضعیت',
    'نام والد',
    'شماره تماس',
    'شهر',
    'نام کودک',
    'سن کودک',
    'موضوع داستان',
    'مبلغ پیشنهادی',
    'تاریخ ثبت',
  ];
  const rows = db.orders.map((o) => [
    o.trackingCode,
    o.productTitle,
    ORDER_STATUS_META[o.status].label,
    o.parentName,
    o.phone,
    o.city,
    o.childName,
    o.childAge,
    o.storyTopic,
    o.proposedPrice,
    o.createdAt,
  ]);
  const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="ghahremanak-orders.csv"');
  res.send(csv);
});

app.get('/api/admin/backup/json', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.role !== 'admin') {
    res.status(403).json({ error: 'فقط مدیر اصلی می‌تواند پشتیبان کامل دریافت کند.' });
    return;
  }
  const db = getDb();
  const safeBackup = {
    ...db,
    sessions: [],
    users: db.users.map(toPublicUser),
    exportedAt: new Date().toISOString(),
  };
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="ghahremanak-backup.json"');
  res.send(JSON.stringify(safeBackup, null, 2));
});

// Public media upload for showcase/products/world/videos
app.post('/api/admin/upload-public', requireAuth, (req: AuthedRequest, res, next) => {
  if (!['products', 'showcase', 'videos', 'content'].some((p) => hasPermission(req.user!, p as AdminPermission))) {
    res.status(403).json({ error: 'مجوز بارگذاری رسانه ندارید.' });
    return;
  }
  publicUpload.single('file')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: 'حداکثر حجم فایل عمومی ۲۵ مگابایت است.' });
      return;
    }
    if (err) {
      res.status(400).json({ error: 'خطا در بارگذاری فایل.' });
      return;
    }
    next();
  });
}, async (req: AuthedRequest, res) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'هیچ فایلی ارسال نشده است.' });
    return;
  }
  const sig = detectFileSignature(file.buffer);
  if (!sig) {
    res.status(400).json({ error: 'فرمت فایل مجاز نیست. فقط JPG، PNG، WEBP، PDF یا MP4 پشتیبانی می‌شود.' });
    return;
  }
  const extMap = { jpeg: '.jpg', png: '.png', webp: '.webp', pdf: '.pdf', mp4: '.mp4' } as const;
  const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${extMap[sig]}`;
  const dest = safeResolveInside(PUBLIC_UPLOADS_DIR, filename);
  if (!dest) {
    res.status(400).json({ error: 'مسیر فایل نامعتبر است.' });
    return;
  }
  fs.writeFileSync(dest, file.buffer);
  await mutateDb((db) => {
    addAuditLog(db, req.user!, 'UPLOAD_MEDIA', 'media', filename, `بارگذاری فایل عمومی ${filename}`);
  });
  res.status(201).json({ url: `/uploads/${filename}`, kind: sig, sizeBytes: file.size });
});

// Products CRUD
app.get('/api/admin/products', requireAuth, requirePermission('products'), (_req, res) => {
  res.json(getDb().products.sort((a, b) => a.sortOrder - b.sortOrder));
});

const productSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(80).optional(),
  shortDescription: z.string().trim().min(5).max(300),
  description: z.string().trim().min(5).max(2000),
  features: z.array(z.string().trim().min(1).max(200)).max(12),
  productionProcess: z.string().trim().max(1000).default(''),
  imageUrl: z.string().trim().max(500).default(''),
  requiresScenes: z.boolean().default(false),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(10),
});

app.post('/api/admin/products', requireAuth, requirePermission('products'), async (req: AuthedRequest, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات محصول نامعتبر است.' });
    return;
  }
  const prod = await mutateDb((db) => {
    const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
    const item = {
      id,
      slug: parsed.data.slug || id,
      ...parsed.data,
      imageUrl: sanitizePublicUrl(parsed.data.imageUrl),
      updatedAt: new Date().toISOString(),
    };
    db.products.push(item);
    addAuditLog(db, req.user!, 'CREATE_PRODUCT', 'product', id, `افزودن محصول ${item.title}`);
    return item;
  });
  res.status(201).json(prod);
});

app.put('/api/admin/products/:id', requireAuth, requirePermission('products'), async (req: AuthedRequest, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات محصول نامعتبر است.' });
    return;
  }
  try {
    const prod = await mutateDb((db) => {
      const idx = db.products.findIndex((p) => p.id === req.params.id);
      if (idx === -1) throw new Error('NOT_FOUND');
      const existing = db.products[idx];
      db.products[idx] = {
        ...existing,
        ...parsed.data,
        slug: parsed.data.slug || existing.slug,
        imageUrl: sanitizePublicUrl(parsed.data.imageUrl),
        updatedAt: new Date().toISOString(),
      };
      addAuditLog(db, req.user!, 'UPDATE_PRODUCT', 'product', existing.id, `ویرایش محصول ${db.products[idx].title}`);
      return db.products[idx];
    });
    res.json(prod);
  } catch {
    res.status(404).json({ error: 'محصول یافت نشد.' });
  }
});

app.delete('/api/admin/products/:id', requireAuth, requirePermission('products'), async (req: AuthedRequest, res) => {
  await mutateDb((db) => {
    db.products = db.products.filter((p) => p.id !== req.params.id);
    addAuditLog(db, req.user!, 'DELETE_PRODUCT', 'product', req.params.id, `حذف محصول ${req.params.id}`);
  });
  res.json({ ok: true });
});

// Categories CRUD
app.get('/api/admin/categories', requireAuth, requirePermission('showcase'), (_req, res) => {
  res.json(getDb().categories.sort((a, b) => a.sortOrder - b.sortOrder));
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(1).max(60).optional(),
  scope: z.enum(['showcase', 'world', 'both']).default('both'),
  sortOrder: z.number().int().min(0).max(999).default(10),
});

app.post('/api/admin/categories', requireAuth, requirePermission('showcase'), async (req: AuthedRequest, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'نام دسته‌بندی نامعتبر است.' });
    return;
  }
  const cat = await mutateDb((db) => {
    const id = `cat-${crypto.randomUUID().slice(0, 8)}`;
    const item = { id, slug: parsed.data.slug || id, ...parsed.data };
    db.categories.push(item);
    addAuditLog(db, req.user!, 'CREATE_CATEGORY', 'category', id, `افزودن دسته‌بندی ${item.name}`);
    return item;
  });
  res.status(201).json(cat);
});

app.put('/api/admin/categories/:id', requireAuth, requirePermission('showcase'), async (req: AuthedRequest, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات دسته‌بندی نامعتبر است.' });
    return;
  }
  await mutateDb((db) => {
    const idx = db.categories.findIndex((c) => c.id === req.params.id);
    if (idx !== -1) {
      db.categories[idx] = { ...db.categories[idx], ...parsed.data };
      addAuditLog(db, req.user!, 'UPDATE_CATEGORY', 'category', req.params.id, `ویرایش دسته‌بندی ${parsed.data.name}`);
    }
  });
  res.json({ ok: true });
});

app.delete('/api/admin/categories/:id', requireAuth, requirePermission('showcase'), async (req: AuthedRequest, res) => {
  await mutateDb((db) => {
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    addAuditLog(db, req.user!, 'DELETE_CATEGORY', 'category', req.params.id, `حذف دسته‌بندی ${req.params.id}`);
  });
  res.json({ ok: true });
});

// Showcase CRUD
app.get('/api/admin/showcase', requireAuth, requirePermission('showcase'), (_req, res) => {
  res.json(getDb().showcase.sort((a, b) => a.sortOrder - b.sortOrder));
});

const showcaseSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(100).optional(),
  categoryId: z.string().min(1).max(80),
  contentType: z.enum(['animation', 'pdf']),
  coverImage: z.string().trim().max(500).default(''),
  summary: z.string().trim().max(400).default(''),
  description: z.string().trim().max(3000).default(''),
  moralLesson: z.string().trim().max(300).default(''),
  ageRange: z.string().trim().max(60).default(''),
  videoUrl: z.string().trim().max(600).optional().default(''),
  pdfUrl: z.string().trim().max(600).optional().default(''),
  pdfPages: z.array(z.string().max(600)).max(60).optional().default([]),
  durationLabel: z.string().trim().max(40).optional().default(''),
  pageCount: z.number().int().min(0).max(200).optional().default(0),
  published: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(10),
});

app.post('/api/admin/showcase', requireAuth, requirePermission('showcase'), async (req: AuthedRequest, res) => {
  const parsed = showcaseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات نمونه‌کار نامعتبر است.' });
    return;
  }
  const item = await mutateDb((db) => {
    const id = `show-${crypto.randomUUID().slice(0, 8)}`;
    const record = {
      id,
      slug: parsed.data.slug || id,
      ...parsed.data,
      coverImage: sanitizePublicUrl(parsed.data.coverImage),
      videoUrl: sanitizePublicUrl(parsed.data.videoUrl),
      pdfUrl: sanitizePublicUrl(parsed.data.pdfUrl),
      pdfPages: (parsed.data.pdfPages || []).map(sanitizePublicUrl).filter(Boolean),
      createdAt: new Date().toISOString(),
    };
    db.showcase.push(record);
    addAuditLog(db, req.user!, 'CREATE_SHOWCASE', 'showcase', id, `افزودن نمونه‌کار ${record.title}`);
    return record;
  });
  res.status(201).json(item);
});

app.put('/api/admin/showcase/:id', requireAuth, requirePermission('showcase'), async (req: AuthedRequest, res) => {
  const parsed = showcaseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات نمونه‌کار نامعتبر است.' });
    return;
  }
  try {
    const item = await mutateDb((db) => {
      const idx = db.showcase.findIndex((s) => s.id === req.params.id);
      if (idx === -1) throw new Error('NOT_FOUND');
      const existing = db.showcase[idx];
      db.showcase[idx] = {
        ...existing,
        ...parsed.data,
        slug: parsed.data.slug || existing.slug,
        coverImage: sanitizePublicUrl(parsed.data.coverImage),
        videoUrl: sanitizePublicUrl(parsed.data.videoUrl),
        pdfUrl: sanitizePublicUrl(parsed.data.pdfUrl),
        pdfPages: (parsed.data.pdfPages || []).map(sanitizePublicUrl).filter(Boolean),
      };
      addAuditLog(db, req.user!, 'UPDATE_SHOWCASE', 'showcase', existing.id, `ویرایش نمونه‌کار ${db.showcase[idx].title}`);
      return db.showcase[idx];
    });
    res.json(item);
  } catch {
    res.status(404).json({ error: 'نمونه‌کار یافت نشد.' });
  }
});

app.delete('/api/admin/showcase/:id', requireAuth, requirePermission('showcase'), async (req: AuthedRequest, res) => {
  await mutateDb((db) => {
    db.showcase = db.showcase.filter((s) => s.id !== req.params.id);
    addAuditLog(db, req.user!, 'DELETE_SHOWCASE', 'showcase', req.params.id, `حذف نمونه‌کار ${req.params.id}`);
  });
  res.json({ ok: true });
});

// Videos CRUD
app.get('/api/admin/videos', requireAuth, requirePermission('videos'), (_req, res) => {
  res.json(getDb().videos.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});

const videoSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1500).default(''),
  coverImage: z.string().trim().max(500).default(''),
  sourceType: z.enum(['uploaded', 'external_link']),
  videoUrl: z.string().trim().min(1).max(600),
  durationLabel: z.string().trim().max(40).optional().default(''),
  published: z.boolean().default(true),
});

app.post('/api/admin/videos', requireAuth, requirePermission('videos'), async (req: AuthedRequest, res) => {
  const parsed = videoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات ویدئو نامعتبر است.' });
    return;
  }
  const safeUrl = sanitizePublicUrl(parsed.data.videoUrl);
  if (!safeUrl) {
    res.status(400).json({ error: 'آدرس ویدئو نامعتبر است. فقط لینک http/https یا فایل آپلودشده مجاز است.' });
    return;
  }
  const item = await mutateDb((db) => {
    const id = `vid-${crypto.randomUUID().slice(0, 8)}`;
    const record = {
      id,
      ...parsed.data,
      coverImage: sanitizePublicUrl(parsed.data.coverImage),
      videoUrl: safeUrl,
      createdAt: new Date().toISOString(),
    };
    db.videos.unshift(record);
    addAuditLog(db, req.user!, 'CREATE_VIDEO', 'video', id, `افزودن ویدئو ${record.title}`);
    return record;
  });
  res.status(201).json(item);
});

app.delete('/api/admin/videos/:id', requireAuth, requirePermission('videos'), async (req: AuthedRequest, res) => {
  await mutateDb((db) => {
    db.videos = db.videos.filter((v) => v.id !== req.params.id);
    addAuditLog(db, req.user!, 'DELETE_VIDEO', 'video', req.params.id, `حذف ویدئو ${req.params.id}`);
  });
  res.json({ ok: true });
});

// World posts CRUD
app.get('/api/admin/world', requireAuth, requirePermission('content'), (_req, res) => {
  res.json(getDb().worldPosts.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});

const worldSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(100).optional(),
  categoryId: z.string().min(1).max(80),
  excerpt: z.string().trim().max(400).default(''),
  body: z.string().trim().min(5).max(8000),
  coverImage: z.string().trim().max(500).default(''),
  ageRange: z.string().trim().max(60).default(''),
  published: z.boolean().default(true),
});

app.post('/api/admin/world', requireAuth, requirePermission('content'), async (req: AuthedRequest, res) => {
  const parsed = worldSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات مطلب نامعتبر است.' });
    return;
  }
  const item = await mutateDb((db) => {
    const id = `world-${crypto.randomUUID().slice(0, 8)}`;
    const record = {
      id,
      slug: parsed.data.slug || id,
      ...parsed.data,
      coverImage: sanitizePublicUrl(parsed.data.coverImage),
      createdAt: new Date().toISOString(),
    };
    db.worldPosts.unshift(record);
    addAuditLog(db, req.user!, 'CREATE_WORLD_POST', 'world_post', id, `افزودن مطلب دنیای قهرمانک: ${record.title}`);
    return record;
  });
  res.status(201).json(item);
});

app.put('/api/admin/world/:id', requireAuth, requirePermission('content'), async (req: AuthedRequest, res) => {
  const parsed = worldSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات مطلب نامعتبر است.' });
    return;
  }
  await mutateDb((db) => {
    const idx = db.worldPosts.findIndex((w) => w.id === req.params.id);
    if (idx !== -1) {
      db.worldPosts[idx] = {
        ...db.worldPosts[idx],
        ...parsed.data,
        coverImage: sanitizePublicUrl(parsed.data.coverImage),
      };
      addAuditLog(db, req.user!, 'UPDATE_WORLD_POST', 'world_post', req.params.id, `ویرایش مطلب ${parsed.data.title}`);
    }
  });
  res.json({ ok: true });
});

app.delete('/api/admin/world/:id', requireAuth, requirePermission('content'), async (req: AuthedRequest, res) => {
  await mutateDb((db) => {
    db.worldPosts = db.worldPosts.filter((w) => w.id !== req.params.id);
    addAuditLog(db, req.user!, 'DELETE_WORLD_POST', 'world_post', req.params.id, `حذف مطلب ${req.params.id}`);
  });
  res.json({ ok: true });
});

// FAQs CRUD
app.get('/api/admin/faqs', requireAuth, requirePermission('content'), (_req, res) => {
  res.json(getDb().faqs.sort((a, b) => a.sortOrder - b.sortOrder));
});

const faqSchema = z.object({
  question: z.string().trim().min(3).max(300),
  answer: z.string().trim().min(3).max(2000),
  sortOrder: z.number().int().min(0).max(999).default(10),
  published: z.boolean().default(true),
});

app.post('/api/admin/faqs', requireAuth, requirePermission('content'), async (req: AuthedRequest, res) => {
  const parsed = faqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات پرسش نامعتبر است.' });
    return;
  }
  const faq = await mutateDb((db) => {
    const item = { id: `faq-${crypto.randomUUID().slice(0, 8)}`, ...parsed.data };
    db.faqs.push(item);
    addAuditLog(db, req.user!, 'CREATE_FAQ', 'faq', item.id, `افزودن پرسش متداول`);
    return item;
  });
  res.status(201).json(faq);
});

app.put('/api/admin/faqs/:id', requireAuth, requirePermission('content'), async (req: AuthedRequest, res) => {
  const parsed = faqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات پرسش نامعتبر است.' });
    return;
  }
  await mutateDb((db) => {
    const idx = db.faqs.findIndex((f) => f.id === req.params.id);
    if (idx !== -1) {
      db.faqs[idx] = { ...db.faqs[idx], ...parsed.data };
      addAuditLog(db, req.user!, 'UPDATE_FAQ', 'faq', req.params.id, `ویرایش پرسش متداول`);
    }
  });
  res.json({ ok: true });
});

app.delete('/api/admin/faqs/:id', requireAuth, requirePermission('content'), async (req: AuthedRequest, res) => {
  await mutateDb((db) => {
    db.faqs = db.faqs.filter((f) => f.id !== req.params.id);
    addAuditLog(db, req.user!, 'DELETE_FAQ', 'faq', req.params.id, `حذف پرسش متداول`);
  });
  res.json({ ok: true });
});

// Messages
app.get('/api/admin/messages', requireAuth, requirePermission('messages'), (_req, res) => {
  res.json(getDb().messages);
});

app.patch('/api/admin/messages/:id/read', requireAuth, requirePermission('messages'), async (req, res) => {
  await mutateDb((db) => {
    const msg = db.messages.find((m) => m.id === req.params.id);
    if (msg) msg.read = Boolean(req.body?.read ?? true);
  });
  res.json({ ok: true });
});

app.delete('/api/admin/messages/:id', requireAuth, requirePermission('messages'), async (req: AuthedRequest, res) => {
  await mutateDb((db) => {
    db.messages = db.messages.filter((m) => m.id !== req.params.id);
    addAuditLog(db, req.user!, 'DELETE_MESSAGE', 'message', req.params.id, `حذف پیام`);
  });
  res.json({ ok: true });
});

// Site settings & Socials
app.get('/api/admin/settings', requireAuth, (req: AuthedRequest, res) => {
  if (!hasPermission(req.user!, 'content') && !hasPermission(req.user!, 'socials')) {
    res.status(403).json({ error: 'مجوز دسترسی ندارید.' });
    return;
  }
  res.json(getDb().settings);
});

app.put('/api/admin/settings', requireAuth, async (req: AuthedRequest, res) => {
  const canContent = hasPermission(req.user!, 'content');
  const canSocials = hasPermission(req.user!, 'socials');
  if (!canContent && !canSocials) {
    res.status(403).json({ error: 'مجوز ویرایش تنظیمات ندارید.' });
    return;
  }
  const body = req.body as Record<string, unknown>;
  const updated = await mutateDb((db) => {
    if (canContent) {
      const stringFields = [
        'heroTitle',
        'heroSubtitle',
        'heroPrimaryCta',
        'heroSecondaryCta',
        'aboutIntro',
        'aboutStory',
        'aboutMission',
        'pricingNotice',
        'contactPhone',
        'contactPhoneDisplay',
        'contactIntro',
        'announcementBanner',
        'privacyNoticeShort',
      ] as const;
      for (const f of stringFields) {
        if (typeof body[f] === 'string') {
          db.settings[f] = body[f].slice(0, 2000);
        }
      }
      if (typeof body.announcementActive === 'boolean') {
        db.settings.announcementActive = body.announcementActive;
      }
      if (typeof body.heroBannerImage === 'string') {
        const clean = sanitizePublicUrl(body.heroBannerImage);
        if (clean) db.settings.heroBannerImage = clean;
      }
      if (Array.isArray(body.aboutValues)) {
        db.settings.aboutValues = body.aboutValues.map((v) => String(v).trim()).filter(Boolean).slice(0, 10);
      }
    }
    if (canSocials && Array.isArray(body.socials)) {
      db.settings.socials = body.socials
        .filter((s): s is { id: 'eitaa' | 'bale' | 'rubika'; label: string; handle: string; url: string; active: boolean } =>
          Boolean(s && ['eitaa', 'bale', 'rubika'].includes(String(s.id)))
        )
        .map((s) => ({
          id: s.id,
          label: String(s.label || s.id).slice(0, 40),
          handle: String(s.handle || '').slice(0, 80),
          url: sanitizePublicUrl(s.url),
          active: Boolean(s.active && sanitizePublicUrl(s.url)),
        }));
    }
    addAuditLog(db, req.user!, 'UPDATE_SETTINGS', 'settings', 'site', 'به‌روزرسانی تنظیمات و محتوای سایت');
    return db.settings;
  });
  res.json(updated);
});

// Users & RBAC (Admin only)
app.get('/api/admin/users', requireAuth, requirePermission('users'), (_req, res) => {
  res.json(getDb().users.map(toPublicUser));
});

const createUserSchema = z.object({
  username: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9._-]+$/),
  displayName: z.string().trim().min(2).max(80),
  password: z.string().min(8).max(128),
  role: z.enum(['admin', 'operator']),
  permissions: z.array(z.enum(ALL_PERMISSIONS as [AdminPermission, ...AdminPermission[]])).default([]),
});

app.post('/api/admin/users', requireAuth, requirePermission('users'), async (req: AuthedRequest, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات کاربر جدید معتبر نیست (نام کاربری انگلیسی حداقل ۳ و رمز حداقل ۸ کاراکتر).' });
    return;
  }
  try {
    const created = await mutateDb((db) => {
      const uname = parsed.data.username.toLowerCase();
      if (db.users.some((u) => u.username === uname)) throw new Error('EXISTS');
      const user = {
        id: crypto.randomUUID(),
        username: uname,
        displayName: parsed.data.displayName,
        role: parsed.data.role,
        permissions: parsed.data.role === 'admin' ? [...ALL_PERMISSIONS] : parsed.data.permissions,
        active: true,
        passwordHash: hashPassword(parsed.data.password),
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      addAuditLog(db, req.user!, 'CREATE_USER', 'user', user.id, `ایجاد کاربر ${user.username} (${user.role})`);
      return toPublicUser(user);
    });
    res.status(201).json(created);
  } catch (err) {
    if (err instanceof Error && err.message === 'EXISTS') {
      res.status(409).json({ error: 'این نام کاربری قبلاً ثبت شده است.' });
      return;
    }
    res.status(500).json({ error: 'خطا در ایجاد کاربر.' });
  }
});

app.patch('/api/admin/users/:id', requireAuth, requirePermission('users'), async (req: AuthedRequest, res) => {
  const body = req.body as { active?: boolean; permissions?: AdminPermission[]; role?: 'admin' | 'operator'; password?: string };
  try {
    const updated = await mutateDb((db) => {
      const user = db.users.find((u) => u.id === req.params.id);
      if (!user) throw new Error('NOT_FOUND');
      if (user.id === req.user!.id && body.active === false) {
        throw new Error('SELF_DISABLE');
      }
      if (typeof body.active === 'boolean') user.active = body.active;
      if (body.role === 'admin' || body.role === 'operator') user.role = body.role;
      if (Array.isArray(body.permissions)) {
        user.permissions = body.permissions.filter((p) => ALL_PERMISSIONS.includes(p));
      }
      if (typeof body.password === 'string' && body.password.length >= 8) {
        user.passwordHash = hashPassword(body.password);
        db.sessions = db.sessions.filter((s) => s.userId !== user.id);
      }
      addAuditLog(db, req.user!, 'UPDATE_USER', 'user', user.id, `ویرایش دسترسی کاربر ${user.username}`);
      return toPublicUser(user);
    });
    res.json(updated);
  } catch (err) {
    if (err instanceof Error && err.message === 'SELF_DISABLE') {
      res.status(400).json({ error: 'نمی‌توانید حساب خودتان را غیرفعال کنید.' });
      return;
    }
    res.status(404).json({ error: 'کاربر یافت نشد.' });
  }
});

app.get('/api/admin/audit-logs', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.role !== 'admin') {
    res.status(403).json({ error: 'فقط مدیر اصلی به گزارش فعالیت‌ها دسترسی دارد.' });
    return;
  }
  res.json(getDb().auditLogs);
});

// Unknown API route handler
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'مسیر درخواستی یافت نشد.' });
});

// Serve public uploads safely
app.use('/uploads', express.static(PUBLIC_UPLOADS_DIR, { dotfiles: 'deny', fallthrough: true }));

async function start() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ghahremanak server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
