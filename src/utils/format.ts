import type { AdminPermission } from '../../shared/types.ts';

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toFaNum(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d);
}

export function formatFaDate(iso: string | undefined): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(d);
  } catch {
    return '—';
  }
}

export function formatFaDateTime(iso: string | undefined): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return '—';
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${toFaNum(bytes)} بایت`;
  if (bytes < 1024 * 1024) return `${toFaNum((bytes / 1024).toFixed(1))} کیلوبایت`;
  return `${toFaNum((bytes / (1024 * 1024)).toFixed(1))} مگابایت`;
}

export function safeHref(raw: string | undefined | null): string {
  if (!raw) return '#';
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (trimmed.startsWith('tel:')) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    return '#';
  } catch {
    return '#';
  }
}

export const PERMISSION_LABELS: Record<AdminPermission, string> = {
  orders: 'مدیریت سفارش‌ها',
  products: 'مدیریت محصولات',
  showcase: 'مدیریت نمونه‌کارها و دسته‌بندی',
  videos: 'مدیریت ویدئوها',
  content: 'مدیریت محتوا، صفحات و پرسش‌ها',
  socials: 'مدیریت شبکه‌های اجتماعی',
  messages: 'مشاهده پیام‌ها و درخواست‌های حذف',
  users: 'مدیریت کاربران و دسترسی‌ها',
};

export const CONTACT_METHOD_LABELS: Record<string, string> = {
  eitaa: 'ایتا',
  phone: 'تماس تلفنی',
  sms: 'پیامک',
};
