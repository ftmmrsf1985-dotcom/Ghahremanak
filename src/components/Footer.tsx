import { Phone, ExternalLink, Lock, MessageCircle } from 'lucide-react';
import type { Product, SiteSettings } from '../../shared/types.ts';
import type { AppRoute } from './Header.tsx';
import { BrandLogo, StarfieldOverlay, StorybookWave } from './BrandMark.tsx';
import { safeHref, toFaNum } from '../utils/format.ts';

function SocialIcon({ id, label }: { id: string; label: string }) {
  const key = `${id} ${label}`.toLowerCase();
  if (key.includes('eitaa') || key.includes('ایتا')) {
    return (
      <span
        aria-hidden="true"
        className="w-6 h-6 rounded-lg bg-[#EF7F1A] text-white inline-flex items-center justify-center shrink-0"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M12 2.5C6.75 2.5 2.5 6.42 2.5 11.25c0 2.75 1.38 5.2 3.55 6.81l-.72 3.44 3.45-1.76c1.02.31 2.1.48 3.22.48 5.25 0 9.5-3.92 9.5-8.97S17.25 2.5 12 2.5Zm3.35 8.1c-.42 2.24-2.16 4.18-4.56 4.66-.78.16-1.57.09-2.25-.18a.75.75 0 0 1 .56-1.39c.45.18.93.22 1.4.12 1.72-.34 2.98-1.72 3.31-3.38.07-.37-.1-.59-.38-.62-.42-.04-.97.32-1.45.77l-1.33 1.25a.75.75 0 0 1-1.08-.04l-.98-1.07a.75.75 0 1 1 1.1-1.02l.48.52.8-.75c.72-.68 1.59-1.26 2.61-1.15 1.14.12 1.98 1.1 1.77 2.38Z" />
        </svg>
      </span>
    );
  }
  if (key.includes('bale') || key.includes('بله')) {
    return (
      <span
        aria-hidden="true"
        className="w-6 h-6 rounded-lg bg-[#00B894] text-white inline-flex items-center justify-center shrink-0"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5 9.5 17 19 7.5" />
          <path d="M12 21a9 9 0 1 0-7.7-4.3L3 21l4.3-1.3A9 9 0 0 0 12 21Z" strokeWidth="1.9" />
        </svg>
      </span>
    );
  }
  if (key.includes('rubika') || key.includes('روبیکا')) {
    return (
      <span
        aria-hidden="true"
        className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#F43F5E] to-[#8B5CF6] text-white inline-flex items-center justify-center shrink-0"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M12 2.8 4.2 7.3v9.4L12 21.2l7.8-4.5V7.3L12 2.8Zm0 2.6 5.2 3-5.2 3-5.2-3 5.2-3Zm-5.8 4.9 4.7 2.7v5.4l-4.7-2.7v-5.4Zm11.6 5.4-4.7 2.7V13l4.7-2.7v5.4Z" />
        </svg>
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="w-6 h-6 rounded-lg bg-white/15 text-white inline-flex items-center justify-center shrink-0"
    >
      <MessageCircle className="w-3.5 h-3.5" />
    </span>
  );
}

interface FooterProps {
  settings: SiteSettings;
  products: Product[];
  onNavigate: (r: AppRoute) => void;
}

export function Footer({ settings, products, onNavigate }: FooterProps) {
  return (
    <footer className="relative mt-20">
      <StorybookWave fill="#051845" />
      <div className="relative bg-[#051845] text-white overflow-hidden">
        <StarfieldOverlay />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 items-start">
            {/* Brand column with circular golden-halo logo emblem */}
            <div className="lg:col-span-4 space-y-4">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'home' })}
                className="inline-flex items-center justify-center w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-white ring-2 ring-[#F6B022]/45 shadow-[0_18px_42px_-14px_rgba(0,0,0,0.65),0_0_40px_-10px_rgba(246,176,34,0.28)] hover:scale-[1.03] transition-transform duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6B022] cursor-pointer"
                aria-label="بازگشت به صفحه اصلی قهرمانک"
              >
                <BrandLogo className="w-[92px] sm:w-[104px]" />
              </button>
              <p className="text-sm font-bold text-[#FFE08A]">{settings.slogan}</p>
              <p className="text-sm text-white/75 leading-7 max-w-sm">
                استودیوی ایرانی تولید داستان‌ها، کتابچه‌های PDF تصویری و انیمیشن‌های اختصاصی کودکانه با محوریت مهربانی، راست‌گویی و فرهنگ اصیل ایرانی.
              </p>
            </div>

            {/* Pages */}
            <div className="lg:col-span-2 space-y-3.5">
              <h3 className="text-sm font-bold text-white">صفحات اصلی</h3>
              <ul className="space-y-2.5 text-sm text-white/72">
                {[
                  { label: 'صفحه اصلی', r: { page: 'home' } as AppRoute },
                  { label: 'تماشاخانه قهرمانک', r: { page: 'showcase' } as AppRoute },
                  { label: 'دنیای قهرمانک', r: { page: 'world' } as AppRoute },
                  { label: 'پیگیری سفارش', r: { page: 'track' } as AppRoute },
                  { label: 'درباره ما', r: { page: 'about' } as AppRoute },
                  { label: 'تماس با ما', r: { page: 'contact' } as AppRoute },
                ].map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.r)}
                      className="hover:text-[#F6B022] transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Products */}
            <div className="lg:col-span-3 space-y-3.5">
              <h3 className="text-sm font-bold text-white">محصولات اختصاصی</h3>
              <ul className="space-y-2.5 text-sm text-white/72">
                {products.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'order', productId: p.id })}
                      className="hover:text-[#F6B022] transition-colors cursor-pointer text-right"
                    >
                      {p.title}
                    </button>
                  </li>
                ))}
                <li className="pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'products' })}
                    className="text-[#5EE3DF] font-semibold hover:text-[#F6B022] transition-colors cursor-pointer"
                  >
                    مشاهده جزئیات محصولات
                  </button>
                </li>
              </ul>
            </div>

            {/* Contact & Socials */}
            <div className="lg:col-span-3 space-y-3.5">
              <h3 className="text-sm font-bold text-white">راه‌های ارتباطی</h3>
              <div className="space-y-3 text-sm text-white/75">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-white/70">شماره تماس</div>
                  <a
                    href={`tel:${settings.contactPhone}`}
                    className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 font-bold text-white transition-colors"
                    dir="ltr"
                  >
                    <Phone className="w-4 h-4 text-[#F6B022] shrink-0" />
                    <span className="tabular-nums">{toFaNum(settings.contactPhoneDisplay)}</span>
                  </a>
                </div>

                <ul className="space-y-2.5 pt-1">
                  {settings.socials.map((s) => (
                    <li key={s.id}>
                      {s.active && s.url ? (
                        <a
                          href={safeHref(s.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2.5 text-[#5EE3DF] hover:text-[#F6B022] font-semibold transition-colors"
                        >
                          <SocialIcon id={s.id} label={s.label} />
                          <span>{s.label}</span>
                          <span className="text-xs text-white/60" dir="ltr">({s.handle})</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-2.5 text-white/65">
                          <SocialIcon id={s.id} label={s.label} />
                          <span>{s.label}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-xs text-white/55">به‌زودی</span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/12 flex flex-wrap items-center justify-center sm:justify-end gap-5 text-xs text-white/65">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'privacy' })}
              className="hover:text-[#F6B022] transition-colors cursor-pointer"
            >
              سیاست حفظ حریم خصوصی
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'terms' })}
              className="hover:text-[#F6B022] transition-colors cursor-pointer"
            >
              شرایط ثبت سفارش
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'admin' })}
              className="inline-flex items-center gap-1.5 text-white/70 hover:text-white transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>پنل مدیریت</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
