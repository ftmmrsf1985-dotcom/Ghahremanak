import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Film,
  Video,
  FileText,
  Share2,
  Mail,
  Users,
  LogOut,
  ShieldCheck,
  Info,
} from 'lucide-react';
import type { AdminPermission, AuditLog, OrderRecord, PublicUser } from '../../shared/types.ts';
import { ORDER_STATUS_META } from '../../shared/types.ts';
import { api, getAdminToken, setAdminToken } from '../api.ts';
import { BrandLogo } from '../components/BrandMark.tsx';
import { formatFaDateTime, toFaNum } from '../utils/format.ts';
import { OrdersManager } from './admin/OrdersManager.tsx';
import { CatalogManager } from './admin/CatalogManager.tsx';
import { ContentUsersManager } from './admin/ContentUsersManager.tsx';

type AdminTab = 'dashboard' | 'orders' | 'products' | 'showcase' | 'videos' | 'content' | 'socials' | 'messages' | 'users';

interface AdminPageProps {
  onPublicDataChanged: () => void;
}

export function AdminPage({ onPublicDataChanged }: AdminPageProps) {
  const [authChecked, setAuthChecked] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [tab, setTab] = useState<AdminTab>('dashboard');

  // Auth form states
  const [username, setUsername] = useState('admin');
  const [displayName, setDisplayName] = useState('مدیر اصلی قهرمانک');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard metrics
  const [stats, setStats] = useState<{
    newOrders: number;
    reviewOrders: number;
    productionOrders: number;
    completedOrders: number;
    totalOrders: number;
    showcaseCount: number;
    publishedProductsCount: number;
    unreadMessages: number;
    totalMessages: number;
    recentOrders: OrderRecord[];
    recentLogs: AuditLog[];
  } | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const data = await api.dashboard();
      setStats(data);
    } catch {
      // ignore if session expired
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const st = await api.authStatus();
        if (!active) return;
        setNeedsSetup(st.needsSetup);
        if (getAdminToken()) {
          const me = await api.authMe();
          if (!active) return;
          setUser(me.user);
        }
      } catch {
        setAdminToken(null);
        setUser(null);
      } finally {
        if (active) setAuthChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user && tab === 'dashboard') {
      loadDashboard();
    }
  }, [user, tab, loadDashboard]);

  const handleSetup = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await api.authSetup({ username, displayName, password });
      setAdminToken(res.token);
      setUser(res.user);
      setNeedsSetup(false);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'راه‌اندازی مدیر ناموفق بود.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await api.authLogin(username, password);
      setAdminToken(res.token);
      setUser(res.user);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'ورود ناموفق بود.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.authLogout();
    } catch {
      // ignore
    }
    setAdminToken(null);
    setUser(null);
    setTab('dashboard');
  };

  const can = (perm: AdminPermission) =>
    Boolean(user && (user.role === 'admin' || user.permissions.includes(perm)));

  if (!authChecked) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-[#4B5878]">
        در حال بررسی وضعیت احراز هویت...
      </div>
    );
  }

  // First-run setup or Login view
  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
        <div className="bg-white rounded-3xl border border-[#E4E8F0] p-7 sm:p-9 space-y-6">
          <div className="text-center space-y-3">
            <BrandLogo className="h-16 w-auto mx-auto" />
            <h1 className="text-2xl font-black text-[#082972]">
              {needsSetup ? 'راه‌اندازی اولیه حساب مدیر' : 'ورود به پنل مدیریت قهرمانک'}
            </h1>
            <p className="text-xs sm:text-sm text-[#4B5878] leading-6">
              {needsSetup
                ? 'این فرم فقط یک‌بار برای تعیین رمز عبور مدیر اصلی فعال است. پس از ثبت، به‌صورت خودکار قفل می‌شود.'
                : 'برای مدیریت سفارش‌ها، نمونه‌کارها و محتوای سایت وارد شوید.'}
            </p>
          </div>

          {authError && (
            <div className="rounded-xl bg-[#EA5449]/12 text-[#C93C32] px-4 py-3 text-sm font-medium">
              {authError}
            </div>
          )}

          <form onSubmit={needsSetup ? handleSetup : handleLogin} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">نام کاربری (انگلیسی)</span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm text-right focus:outline-none focus:border-[#082972]"
              />
            </label>

            {needsSetup && (
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-[#0F1E42]">نام نمایشی</span>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                />
              </label>
            )}

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">
                {needsSetup ? 'رمز عبور جدید (حداقل ۸ کاراکتر)' : 'رمز عبور'}
              </span>
              <input
                type="password"
                required
                minLength={needsSetup ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
              />
            </label>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3.5 rounded-xl bg-[#082972] text-white text-sm font-bold hover:bg-[#061D54] disabled:opacity-60 cursor-pointer"
            >
              {authBusy ? 'در حال پردازش...' : needsSetup ? 'ایجاد حساب مدیر و ورود' : 'ورود امن'}
            </button>
          </form>

          <div className="flex items-start gap-2 text-xs text-[#4B5878] bg-[#FAFAF7] rounded-xl p-3.5 leading-6">
            <ShieldCheck className="w-4 h-4 text-[#1FB4B0] shrink-0 mt-0.5" />
            <span>رمزهای عبور با الگوریتم امن scrypt روی سرور هش می‌شوند و نشست شما در حافظه موقت نگهداری می‌گردد.</span>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; show: boolean }> = [
    { id: 'dashboard', label: 'داشبورد', icon: LayoutDashboard, show: true },
    { id: 'orders', label: 'سفارش‌ها', icon: ShoppingBag, show: can('orders') },
    { id: 'products', label: 'محصولات', icon: Package, show: can('products') },
    { id: 'showcase', label: 'تماشاخانه و دسته', icon: Film, show: can('showcase') },
    { id: 'videos', label: 'ویدئوها', icon: Video, show: can('videos') },
    { id: 'content', label: 'محتوا و پرسش‌ها', icon: FileText, show: can('content') },
    { id: 'socials', label: 'شبکه‌های اجتماعی', icon: Share2, show: can('socials') },
    { id: 'messages', label: 'پیام‌ها', icon: Mail, show: can('messages') },
    { id: 'users', label: 'کاربران و امنیت', icon: Users, show: can('users') },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-3xl border border-[#E4E8F0] p-4 space-y-4">
          <div className="px-2 pb-3 border-b border-[#E4E8F0] space-y-1">
            <div className="font-extrabold text-[#082972]">{user.displayName}</div>
            <div className="text-xs text-[#4B5878]">
              {user.role === 'admin' ? 'مدیر اصلی (دسترسی کامل)' : 'اپراتور'}
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems
              .filter((item) => item.show)
              .map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#082972] text-white'
                        : 'text-[#4B5878] hover:bg-[#FAFAF7] hover:text-[#082972]'
                    }`}
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
          </nav>

          <div className="pt-3 border-t border-[#E4E8F0]">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center lg:justify-start gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#EA5449] hover:bg-[#EA5449]/8 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج از پنل</span>
            </button>
          </div>
        </aside>

        {/* Main workspace */}
        <div className="lg:col-span-9 min-w-0">
          {tab === 'dashboard' && (
            <div className="space-y-6">
              <h1 className="text-2xl font-extrabold text-[#082972]">داشبورد مدیریت قهرمانک</h1>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'سفارش‌های جدید', val: stats?.newOrders ?? 0, accent: 'text-[#EA5449]' },
                  { label: 'در حال بررسی', val: stats?.reviewOrders ?? 0, accent: 'text-[#B57400]' },
                  { label: 'در حال تولید', val: stats?.productionOrders ?? 0, accent: 'text-[#082972]' },
                  { label: 'تکمیل‌شده', val: stats?.completedOrders ?? 0, accent: 'text-[#0B6645]' },
                  { label: 'کل نمونه‌کارها', val: stats?.showcaseCount ?? 0, accent: 'text-[#118A86]' },
                  { label: 'محصولات منتشرشده', val: stats?.publishedProductsCount ?? 0, accent: 'text-[#082972]' },
                  { label: 'پیام‌های خوانده‌نشده', val: stats?.unreadMessages ?? 0, accent: 'text-[#EA5449]' },
                  { label: 'کل سفارش‌ها', val: stats?.totalOrders ?? 0, accent: 'text-[#082972]' },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white rounded-2xl border border-[#E4E8F0] p-5 space-y-1.5">
                    <div className="text-xs text-[#4B5878]">{kpi.label}</div>
                    <div className={`text-2xl font-black tabular-nums ${kpi.accent}`}>
                      {toFaNum(kpi.val)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-[#F6B022]/12 p-4 flex items-start gap-2.5 text-xs sm:text-sm text-[#0F1E42] leading-7">
                <Info className="w-5 h-5 text-[#B57400] shrink-0 mt-0.5" />
                <p>
                  داده‌های این نسخه در فایل پایگاه داده محلی سرور (بدون سرویس پولی) ذخیره می‌شوند و فایل‌های خصوصی سفارش‌ها در پوشه ایزوله قرار دارند. پیش از انتشار مجدد یا تغییر سرور، از بخش «کاربران و امنیت» نسخه پشتیبان JSON و از بخش سفارش‌ها فایل CSV دریافت کنید.
                </p>
              </div>

              {stats && stats.recentOrders.length > 0 && (
                <div className="bg-white rounded-2xl border border-[#E4E8F0] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-[#082972]">آخرین سفارش‌ها</h2>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="text-xs font-semibold text-[#118A86] cursor-pointer"
                    >
                      مشاهده همه
                    </button>
                  </div>
                  <div className="divide-y divide-[#E4E8F0] text-sm">
                    {stats.recentOrders.map((o) => (
                      <div key={o.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-[#082972] tabular-nums" dir="ltr">{o.trackingCode}</span>
                          {' · '}{o.productTitle}{' · '}<span className="text-[#4B5878]">{o.parentName}</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <span className={`px-2.5 py-1 rounded-lg font-semibold ${ORDER_STATUS_META[o.status].colorClass}`}>
                            {ORDER_STATUS_META[o.status].label}
                          </span>
                          <span className="text-[#4B5878] tabular-nums">{formatFaDateTime(o.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'orders' && can('orders') && (
            <OrdersManager onRefreshDashboard={loadDashboard} />
          )}

          {tab === 'products' && can('products') && (
            <CatalogManager mode="products" onPublicDataChanged={onPublicDataChanged} />
          )}

          {tab === 'showcase' && can('showcase') && (
            <CatalogManager mode="showcase" onPublicDataChanged={onPublicDataChanged} />
          )}

          {tab === 'videos' && can('videos') && (
            <CatalogManager mode="videos" onPublicDataChanged={onPublicDataChanged} />
          )}

          {tab === 'content' && can('content') && (
            <ContentUsersManager
              mode="content"
              currentUser={user}
              onPublicDataChanged={onPublicDataChanged}
              onRefreshDashboard={loadDashboard}
            />
          )}

          {tab === 'socials' && can('socials') && (
            <ContentUsersManager
              mode="socials"
              currentUser={user}
              onPublicDataChanged={onPublicDataChanged}
              onRefreshDashboard={loadDashboard}
            />
          )}

          {tab === 'messages' && can('messages') && (
            <ContentUsersManager
              mode="messages"
              currentUser={user}
              onPublicDataChanged={onPublicDataChanged}
              onRefreshDashboard={loadDashboard}
            />
          )}

          {tab === 'users' && can('users') && (
            <ContentUsersManager
              mode="users"
              currentUser={user}
              onPublicDataChanged={onPublicDataChanged}
              onRefreshDashboard={loadDashboard}
            />
          )}
        </div>
      </div>
    </div>
  );
}
