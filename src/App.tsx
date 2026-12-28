import { useCallback, useEffect, useState } from 'react';
import type { BootstrapData } from '../shared/types.ts';
import { api } from './api.ts';
import { Header, type AppRoute } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ProductsPage } from './pages/ProductsPage.tsx';
import { ShowcasePage } from './pages/ShowcasePage.tsx';
import { WorldPage } from './pages/WorldPage.tsx';
import { OrderPage } from './pages/OrderPage.tsx';
import { TrackPage } from './pages/TrackPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { PrivacyTermsPage } from './pages/PrivacyTermsPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';

function parsePath(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/products') return { page: 'products' };
  if (clean === '/showcase') return { page: 'showcase' };
  if (clean.startsWith('/showcase/')) {
    return { page: 'showcase', slug: decodeURIComponent(clean.slice('/showcase/'.length)) };
  }
  if (clean === '/world') return { page: 'world' };
  if (clean.startsWith('/world/')) {
    return { page: 'world', slug: decodeURIComponent(clean.slice('/world/'.length)) };
  }
  if (clean === '/order') return { page: 'order' };
  if (clean === '/track') return { page: 'track' };
  if (clean === '/about') return { page: 'about' };
  if (clean === '/contact') return { page: 'contact' };
  if (clean === '/privacy') return { page: 'privacy' };
  if (clean === '/terms') return { page: 'terms' };
  if (clean === '/admin') return { page: 'admin' };
  return { page: 'home' };
}

function routeToPath(r: AppRoute): string {
  switch (r.page) {
    case 'home': return '/';
    case 'products': return '/products';
    case 'showcase': return r.slug ? `/showcase/${encodeURIComponent(r.slug)}` : '/showcase';
    case 'world': return r.slug ? `/world/${encodeURIComponent(r.slug)}` : '/world';
    case 'order': return '/order';
    case 'track': return '/track';
    case 'about': return '/about';
    case 'contact': return '/contact';
    case 'privacy': return '/privacy';
    case 'terms': return '/terms';
    case 'admin': return '/admin';
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parsePath(window.location.pathname));
  const [data, setData] = useState<BootstrapData | null>(null);
  const [error, setError] = useState('');

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await api.bootstrap();
      setData(res);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در بارگذاری اطلاعات سایت.');
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
    const onPop = () => setRoute(parsePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [loadBootstrap]);

  // Dynamic document title for SEO
  useEffect(() => {
    const titles: Record<AppRoute['page'], string> = {
      home: 'قهرمانک — انیمیشن و داستان اختصاصی کودک | داستان تو، قهرمانی تو!',
      products: 'محصولات اختصاصی | قهرمانک',
      showcase: 'تماشاخانه رایگان | قهرمانک',
      world: 'دنیای قهرمانک — داستان‌ها و مفاهیم تربیتی',
      order: 'ثبت سفارش اختصاصی | قهرمانک',
      track: 'پیگیری سفارش | قهرمانک',
      about: 'درباره ما | قهرمانک',
      contact: 'تماس با ما | قهرمانک',
      privacy: 'سیاست حفظ حریم خصوصی | قهرمانک',
      terms: 'شرایط ثبت سفارش | قهرمانک',
      admin: 'پنل مدیریت | قهرمانک',
    };
    document.title = titles[route.page];
  }, [route.page]);

  const navigate = useCallback((next: AppRoute) => {
    const nextPath = routeToPath(next);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (error && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div className="bg-white rounded-3xl border border-[#E4E8F0] p-8 max-w-md space-y-4">
          <h1 className="text-xl font-extrabold text-[#082972]">خطا در اتصال به سرور</h1>
          <p className="text-sm text-[#4B5878]">{error}</p>
          <button
            type="button"
            onClick={loadBootstrap}
            className="px-6 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-bold cursor-pointer"
          >
            تلاش مجدد
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FC]">
        <div className="text-sm font-medium text-[#4B5878]">در حال بارگذاری قهرمانک...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FC] text-[#0F1E42]">
      <Header
        route={route}
        onNavigate={navigate}
        announcementBanner={data.settings.announcementBanner}
        announcementActive={data.settings.announcementActive}
      />

      <main className="flex-1">
        {route.page === 'home' && <HomePage data={data} onNavigate={navigate} />}
        {route.page === 'products' && <ProductsPage data={data} onNavigate={navigate} />}
        {route.page === 'showcase' && (
          <ShowcasePage data={data} selectedSlug={route.slug} onNavigate={navigate} />
        )}
        {route.page === 'world' && (
          <WorldPage data={data} selectedSlug={route.slug} onNavigate={navigate} />
        )}
        {route.page === 'order' && (
          <OrderPage data={data} initialProductId={route.productId} onNavigate={navigate} />
        )}
        {route.page === 'track' && <TrackPage />}
        {route.page === 'about' && (
          <AboutPage settings={data.settings} faqs={data.faqs} onNavigate={navigate} />
        )}
        {route.page === 'contact' && <ContactPage settings={data.settings} />}
        {route.page === 'privacy' && <PrivacyTermsPage mode="privacy" />}
        {route.page === 'terms' && <PrivacyTermsPage mode="terms" />}
        {route.page === 'admin' && <AdminPage onPublicDataChanged={loadBootstrap} />}
      </main>

      <Footer settings={data.settings} products={data.products} onNavigate={navigate} />
    </div>
  );
}
