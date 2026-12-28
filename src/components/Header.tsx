import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandMark.tsx';

export type AppRoute =
  | { page: 'home' }
  | { page: 'products' }
  | { page: 'showcase'; slug?: string }
  | { page: 'world'; slug?: string }
  | { page: 'order'; productId?: string }
  | { page: 'track' }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'privacy' }
  | { page: 'terms' }
  | { page: 'admin' };

interface HeaderProps {
  route: AppRoute;
  onNavigate: (r: AppRoute) => void;
  announcementBanner?: string;
  announcementActive?: boolean;
}

const NAV_ITEMS: Array<{ label: string; route: AppRoute; match: AppRoute['page'] }> = [
  { label: 'خانه', route: { page: 'home' }, match: 'home' },
  { label: 'محصولات', route: { page: 'products' }, match: 'products' },
  { label: 'تماشاخانه', route: { page: 'showcase' }, match: 'showcase' },
  { label: 'دنیای قهرمانک', route: { page: 'world' }, match: 'world' },
  { label: 'پیگیری سفارش', route: { page: 'track' }, match: 'track' },
];

export function Header({ route, onNavigate, announcementBanner, announcementActive }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (r: AppRoute) => {
    setMobileOpen(false);
    onNavigate(r);
  };

  return (
    <>
      {announcementActive && announcementBanner && (
        <div className="bg-[#051845] text-[#FFE29A] text-center text-xs sm:text-sm py-2 px-4 font-medium">
          {announcementBanner}
        </div>
      )}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-[#E4E9F2] shadow-[0_6px_24px_-18px_rgba(8,41,114,0.22)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[76px] sm:h-[84px] flex items-center justify-between gap-8">
          {/* Zone 1: Circular brand emblem aligned cleanly at RTL start */}
          <button
            type="button"
            onClick={() => go({ page: 'home' })}
            className="inline-flex items-center justify-center shrink-0 w-[58px] h-[58px] sm:w-[66px] sm:h-[66px] rounded-full bg-white ring-2 ring-[#F6B022]/45 shadow-[0_8px_20px_-8px_rgba(8,41,114,0.28),0_0_20px_-6px_rgba(246,176,34,0.24)] hover:scale-[1.03] transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#082972] cursor-pointer"
            aria-label="صفحه اصلی قهرمانک"
          >
            <BrandLogo className="w-[42px] sm:w-[48px]" />
          </button>

          {/* Zone 2: Clean single-line centered nav row */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="منوی اصلی">
            {NAV_ITEMS.map((item) => {
              const active = route.page === item.match;
              return (
                <button
                  key={item.match}
                  type="button"
                  onClick={() => go(item.route)}
                  className={`relative text-sm font-semibold whitespace-nowrap shrink-0 py-2 transition-colors cursor-pointer ${
                    active ? 'text-[#082972]' : 'text-[#4B5878] hover:text-[#082972]'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute right-0 left-0 bottom-0 h-[2.5px] rounded-full transition-opacity duration-200 ${
                      active ? 'bg-gradient-to-l from-[#F6B022] to-[#EA5449] opacity-100' : 'opacity-0'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action + mobile trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => go({ page: 'order' })}
              className="hidden sm:inline-flex items-center justify-center px-6 py-2.5 rounded-2xl studio-cta-coral text-white text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA5449] focus-visible:ring-offset-2"
            >
              سفارش اختصاصی
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#E4E9F2] bg-white text-[#082972] hover:bg-[#F8F9FC] cursor-pointer"
              aria-label={mobileOpen ? 'بستن منو' : 'باز کردن منو'}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-[#E4E9F2] px-4 py-4 space-y-1 animate-fade-up shadow-xl">
            {NAV_ITEMS.map((item) => {
              const active = route.page === item.match;
              return (
                <button
                  key={item.match}
                  type="button"
                  onClick={() => go(item.route)}
                  className={`w-full text-right px-4 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    active ? 'bg-[#082972] text-white' : 'text-[#4B5878] hover:bg-[#F8F9FC]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => go({ page: 'about' })}
              className="w-full text-right px-4 py-3 rounded-xl text-sm font-medium text-[#4B5878] hover:bg-[#F8F9FC] cursor-pointer"
            >
              درباره ما
            </button>
            <button
              type="button"
              onClick={() => go({ page: 'contact' })}
              className="w-full text-right px-4 py-3 rounded-xl text-sm font-medium text-[#4B5878] hover:bg-[#F8F9FC] cursor-pointer"
            >
              تماس با ما
            </button>
            <div className="pt-3 mt-2 border-t border-[#E4E9F2] flex flex-col gap-2">
              <button
                type="button"
                onClick={() => go({ page: 'order' })}
                className="w-full py-3.5 rounded-2xl studio-cta-coral text-white text-sm font-bold cursor-pointer"
              >
                ساخت داستان اختصاصی فرزندم
              </button>
              <button
                type="button"
                onClick={() => go({ page: 'admin' })}
                className="w-full py-2.5 text-center text-xs font-medium text-[#4B5878] hover:text-[#082972] cursor-pointer"
              >
                ورود به پنل مدیریت
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
