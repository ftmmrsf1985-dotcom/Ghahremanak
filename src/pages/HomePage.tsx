import { ArrowLeft, BookOpen, Film, Play } from 'lucide-react';
import type { BootstrapData } from '../../shared/types.ts';
import type { AppRoute } from '../components/Header.tsx';
import {
  BrandStar,
  SafeImage,
  StarfieldOverlay,
  StorybookWave,
} from '../components/BrandMark.tsx';
import { toFaNum } from '../utils/format.ts';

interface HomePageProps {
  data: BootstrapData;
  onNavigate: (r: AppRoute) => void;
}

export function HomePage({ data, onNavigate }: HomePageProps) {
  const { settings, products, categories, showcase, worldPosts } = data;

  const getCategoryName = (id: string) => categories.find((c) => c.id === id)?.name || '';

  const featuredProduct =
    products.find((p) => p.slug === 'combined-bundle') || products[2] || products[0];
  const otherProducts = products.filter((p) => p.id !== featuredProduct?.id);

  const leadShowcase = showcase.find((s) => s.contentType === 'animation') || showcase[0];
  const sideShowcase = showcase.filter((s) => s.id !== leadShowcase?.id).slice(0, 2);

  const curatedPosts = worldPosts.slice(0, 3);

  return (
    <div className="bg-[#F8F9FC]">
      {/* 1. Cinematic Illuminated Hero */}
      <section className="relative hero-storybook-bg text-white overflow-hidden">
        <StarfieldOverlay />

        {/* Soft ambient stage spotlights */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-[8%] w-[460px] h-[460px] rounded-full bg-[#1FB4B0]/20 blur-[110px] animate-aura-drift"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[18%] -right-24 w-[420px] h-[420px] rounded-full bg-[#F6B022]/18 blur-[120px] animate-aura-drift"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-5 space-y-6 text-right">
              <div className="inline-flex items-center gap-2.5 text-sm font-bold text-[#FFE08A]">
                <BrandStar className="w-4 h-4 shrink-0" color="#F6B022" />
                <span>{settings.slogan}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-black leading-[1.16] tracking-tight balance-text drop-shadow-[0_4px_24px_rgba(0,0,0,0.28)]">
                {settings.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-white/82 leading-8 max-w-lg">
                {settings.heroSubtitle}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'order' })}
                  className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl studio-cta-gold text-[#061C50] text-sm sm:text-base font-black cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6B022] focus-visible:ring-offset-2 focus-visible:ring-offset-[#082972]"
                >
                  <span>{settings.heroPrimaryCta}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'showcase' })}
                  className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/25 text-white text-sm sm:text-base font-semibold hover:bg-white/18 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current text-[#5EE3DF]" />
                  <span>{settings.heroSecondaryCta}</span>
                </button>
              </div>
            </div>

            {/* Illuminated Layered Artwork Stage */}
            <div className="lg:col-span-7 relative">
              {/* Warm halo glow directly behind the authentic gallery collage */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 sm:-inset-10 rounded-[48px] art-stage-glow animate-aura-drift"
              />

              <div className="relative grid grid-cols-12 gap-4 items-stretch">
                {/* Main Yalda masterpiece */}
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'showcase', slug: 'happy-watermelon-yalda' })}
                  className="group col-span-12 rounded-[28px] overflow-hidden bg-[#061B4A] cinema-frame-glow aspect-[16/9] relative cursor-pointer"
                  aria-label="تماشای کتابچه یلدا و هندوانه‌ی خوش‌خنده"
                >
                  <SafeImage
                    src={settings.heroBannerImage}
                    alt="فاطمه و هندوانه‌ی خوش‌خنده در شب یلدا — اثر اختصاصی قهرمانک"
                    loading="eager"
                    className="w-full h-full object-cover object-center group-hover:scale-[1.035] transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#041336]/78 via-[#041336]/10 to-transparent" />
                  <div className="absolute bottom-4 sm:bottom-5 right-5 sm:right-6 left-5 sm:left-6 flex items-end justify-between gap-4 text-white">
                    <div className="text-right">
                      <div className="text-xs text-[#FFE08A] font-medium">کتابچه تصویری شب یلدا</div>
                      <div className="text-sm sm:text-lg font-extrabold">قهرمانک و هندوانه‌ی خوش‌خنده</div>
                    </div>
                    <span className="text-xs font-semibold text-white/90 inline-flex items-center gap-1 shrink-0 group-hover:text-[#FFE08A] transition-colors">
                      <span>مشاهده</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>

                {/* Fandoghi animation frame */}
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'showcase', slug: 'fandoghi-big-mission' })}
                  className="group col-span-7 rounded-2xl overflow-hidden bg-[#061B4A] cinema-frame-glow aspect-[16/10] relative cursor-pointer"
                  aria-label="پخش انیمیشن ماجرای بزرگ فندوقی"
                >
                  <SafeImage
                    src="/assets/aistudio/Screenshot_____-__-__-__-__-__-____ir.eitaa.messenger-edit_e0eac5c1.jpg"
                    alt="فندوقی و ننه‌جان در حیاط ایرانی — انیمیشن قهرمانک"
                    loading="eager"
                    className="w-full h-full object-cover object-top group-hover:scale-[1.045] transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#041336]/80 via-[#041336]/15 to-transparent" />
                  <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white text-[#082972] flex items-center justify-center play-halo group-hover:scale-110 transition-transform duration-300">
                    <Play className="w-4 h-4 fill-current mr-0.5" />
                  </span>
                  <div className="absolute bottom-3 right-3.5 text-right text-white">
                    <div className="text-xs sm:text-sm font-bold">انیمیشن فندوقی</div>
                  </div>
                </button>

                {/* Imam Reza & Deer frame */}
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'showcase', slug: 'deer-and-imam-reza' })}
                  className="group col-span-5 rounded-2xl overflow-hidden bg-[#061B4A] cinema-frame-glow aspect-[4/3] relative cursor-pointer"
                  aria-label="مشاهده داستان آهو و امام رضا"
                >
                  <SafeImage
                    src="/assets/aistudio/IMG_20261227_122713_168_f1cd462c.jpg"
                    alt="داستان آهو و امام رضا (ع) — اثر تصویری قهرمانک"
                    loading="eager"
                    className="w-full h-full object-cover object-top group-hover:scale-[1.045] transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#041336]/80 via-transparent to-transparent" />
                  <div className="absolute bottom-3 right-3.5 text-right text-white">
                    <div className="text-xs sm:text-sm font-bold">آهو و امام رضا (ع)</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        <StorybookWave fill="#F8F9FC" />
      </section>

      {/* 2. Signature Products Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0F827F]">
              <BrandStar className="w-3.5 h-3.5" color="#1FB4B0" />
              <span>محصولات اختصاصی</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#082972] balance-text">
              سه قالب برای ساخت قهرمان کوچک شما
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'products' })}
            className="text-sm font-bold text-[#082972] hover:text-[#EA5449] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <span>جزئیات کامل محصولات</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Twin Primary Offerings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-stretch">
          {otherProducts.map((product) => (
            <article
              key={product.id}
              className="group studio-card rounded-[28px] overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-[#EEF2FA] overflow-hidden relative">
                <SafeImage
                  src={product.imageUrl}
                  alt={product.title}
                  className="w-full h-full object-cover object-top group-hover:scale-[1.035] transition-transform duration-700 ease-out"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/15 to-transparent" />
              </div>
              <div className="p-7 sm:p-8 flex flex-col flex-1 gap-4">
                <div className="space-y-2">
                  <h3 className="text-xl sm:text-2xl font-black text-[#082972]">{product.title}</h3>
                  <p className="text-sm sm:text-base text-[#4B5878] leading-7">
                    {product.shortDescription}
                  </p>
                </div>
                <div className="pt-2 mt-auto">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'order', productId: product.id })}
                    className="w-full py-3.5 rounded-2xl bg-[#082972] text-white text-sm font-bold shadow-[0_10px_24px_-12px_rgba(8,41,114,0.6)] hover:bg-[#051845] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>ثبت سفارش اختصاصی</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Luminous Featured Combined Bundle */}
        {featuredProduct && (
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 rounded-[40px] bundle-aura"
            />
            <article className="relative group studio-card rounded-[32px] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto bg-[#EEF2FA] overflow-hidden">
                <SafeImage
                  src={featuredProduct.imageUrl}
                  alt={featuredProduct.title}
                  className="w-full h-full object-cover object-top group-hover:scale-[1.035] transition-transform duration-700 ease-out"
                />
              </div>
              <div className="lg:col-span-6 p-8 sm:p-11 flex flex-col justify-center gap-6">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-[#C93C32]">
                    <BrandStar className="w-3.5 h-3.5" color="#EA5449" />
                    <span>پکیج کامل انیمیشن و کتابچه</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#082972]">
                    {featuredProduct.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#4B5878] leading-8">
                    {featuredProduct.shortDescription}
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#0F1E42]/85 pt-1">
                    {featuredProduct.features.slice(0, 4).map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <BrandStar className="w-3.5 h-3.5 mt-1.5 shrink-0" color="#F6B022" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'order', productId: featuredProduct.id })}
                    className="px-8 py-3.5 rounded-2xl studio-cta-coral text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>ثبت سفارش اختصاصی</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'products' })}
                    className="text-sm font-semibold text-[#082972] hover:text-[#EA5449] transition-colors cursor-pointer"
                  >
                    مشاهده مقایسه و جزئیات
                  </button>
                </div>
              </div>
            </article>
          </div>
        )}

        <p className="text-center text-xs sm:text-sm text-[#4B5878] max-w-2xl mx-auto leading-7">
          {settings.pricingNotice}
        </p>
      </section>

      {/* 3. Cinematic Deep-Navy «تماشاخانه قهرمانک» */}
      <section className="mt-24 sm:mt-28">
        <StorybookWave fill="#04143a" />
        <div className="relative theater-bg text-white overflow-hidden">
          <StarfieldOverlay />

          {/* Ambient theater spotlight behind lead animation */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-16 right-[12%] w-[520px] h-[380px] rounded-full bg-[#F6B022]/12 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-12 left-[8%] w-[460px] h-[360px] rounded-full bg-[#1FB4B0]/14 blur-[120px]"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-[#5EE3DF]">
                  <Film className="w-4 h-4" />
                  <span>تماشای رایگان آثار آماده</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-black">
                  تماشاخانه قهرمانک
                </h2>
                <p className="text-sm sm:text-base text-white/75 max-w-2xl leading-7">
                  نمونه‌های واقعی و رایگان از انیمیشن و کتابچه‌های تصویری ما برای آشنایی با سبک هنری قهرمانک.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'showcase' })}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-sm font-semibold text-white hover:bg-white/18 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                <span>مشاهده همه آثار</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
              {/* Featured Lead Animation */}
              {leadShowcase && (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'showcase', slug: leadShowcase.slug })}
                  className="group lg:col-span-7 text-right glass-frame rounded-[30px] overflow-hidden hover:border-[#F6B022]/60 flex flex-col cursor-pointer"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <SafeImage
                      src={leadShowcase.coverImage}
                      alt={leadShowcase.title}
                      className="w-full h-full object-cover object-top group-hover:scale-[1.035] transition-transform duration-700 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#04143a]/88 via-[#04143a]/15 to-transparent" />
                    <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-white text-[#082972] flex items-center justify-center play-halo group-hover:scale-110 transition-transform duration-300">
                      <Play className="w-6 h-6 fill-current mr-0.5" />
                    </span>
                  </div>
                  <div className="p-7 sm:p-8 space-y-2.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-white/75">
                      <span className="text-[#F6B022] font-bold">
                        {leadShowcase.contentType === 'animation' ? 'انیمیشن' : 'PDF تصویری'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{getCategoryName(leadShowcase.categoryId)}</span>
                      {leadShowcase.durationLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{toFaNum(leadShowcase.durationLabel)}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>رایگان</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-black text-white group-hover:text-[#FFE08A] transition-colors">
                      {leadShowcase.title}
                    </h3>
                    <p className="text-sm sm:text-base text-white/75 leading-7">
                      {leadShowcase.summary}
                    </p>
                  </div>
                </button>
              )}

              {/* Companion Storybooks Stack */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                {sideShowcase.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate({ page: 'showcase', slug: item.slug })}
                    className="group text-right glass-frame rounded-[26px] overflow-hidden hover:border-[#1FB4B0]/65 flex flex-col sm:flex-row lg:flex-col xl:flex-row flex-1 cursor-pointer"
                  >
                    <div className="relative sm:w-44 lg:w-full xl:w-48 aspect-[16/10] sm:aspect-auto lg:aspect-[16/9] xl:aspect-auto shrink-0 overflow-hidden">
                      <SafeImage
                        src={item.coverImage}
                        alt={item.title}
                        className="w-full h-full object-cover object-top group-hover:scale-[1.045] transition-transform duration-700 ease-out"
                      />
                    </div>
                    <div className="p-5 sm:p-6 flex flex-col justify-center gap-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-white/70">
                        <span className="inline-flex items-center gap-1 text-[#5EE3DF] font-semibold">
                          <BookOpen className="w-3.5 h-3.5" />
                          PDF تصویری
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {toFaNum(item.pageCount || item.pdfPages?.length || 0)} صفحه
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold text-white group-hover:text-[#5EE3DF] transition-colors leading-7">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-white/70 leading-6 line-clamp-2">
                        {item.summary}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <StorybookWave fill="#F8F9FC" flip />
      </section>

      {/* 4. Curated Editorial «دنیای قهرمانک» */}
      {curatedPosts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#EA5449]">
                <BrandStar className="w-3.5 h-3.5" color="#EA5449" />
                <span>داستان‌ها و شخصیت‌ها</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-[#082972]">
                دنیای قهرمانک
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'world' })}
              className="text-sm font-bold text-[#082972] hover:text-[#EA5449] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <span>مشاهده همه مطالب</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7 items-stretch">
            {curatedPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onNavigate({ page: 'world', slug: post.slug })}
                className="group text-right studio-card rounded-[26px] overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#EEF2FA]">
                  <SafeImage
                    src={post.coverImage}
                    alt={post.title}
                    className="w-full h-full object-cover object-top group-hover:scale-[1.04] transition-transform duration-700 ease-out"
                  />
                </div>
                <div className="p-6 space-y-2.5 flex-1 flex flex-col">
                  <div className="text-xs text-[#4B5878] flex items-center gap-2">
                    <span className="font-bold text-[#0F827F]">
                      {getCategoryName(post.categoryId)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{toFaNum(post.ageRange)}</span>
                  </div>
                  <h3 className="text-lg font-black text-[#082972] leading-snug group-hover:text-[#EA5449] transition-colors">
                    {post.title}
                  </h3>
                  <p className="text-sm text-[#4B5878] leading-7 line-clamp-2 flex-1">
                    {post.excerpt}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 5. Luminous Closing Invitation */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-28 pb-12 sm:pb-16">
        <div className="relative hero-storybook-bg rounded-[34px] px-7 py-14 sm:px-14 sm:py-18 text-white overflow-hidden shadow-[0_30px_70px_-28px_rgba(4,19,54,0.55)]">
          <StarfieldOverlay />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 w-[360px] h-[360px] rounded-full bg-[#1FB4B0]/24 blur-[100px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-[10%] w-[320px] h-[320px] rounded-full bg-[#F6B022]/22 blur-[100px]"
          />
          <div className="relative flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="space-y-3 text-center lg:text-right max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#FFE08A]">
                <BrandStar className="w-3.5 h-3.5" color="#F6B022" />
                <span>{settings.slogan}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black balance-text">
                آماده‌اید قصه اختصاصی فرزندتان را بسازیم؟
              </h2>
              <p className="text-sm sm:text-base text-white/80 leading-8">
                بدون پرداخت آنلاین در شروع؛ درخواستتان را ثبت کنید تا تیم قهرمانک برای بررسی ایده و اعلام برآورد هزینه با شما تماس بگیرد.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'order' })}
                className="px-8 py-4 rounded-2xl studio-cta-gold text-[#061C50] text-sm sm:text-base font-black cursor-pointer"
              >
                ثبت سفارش اختصاصی
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'track' })}
                className="px-6 py-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/25 text-white text-sm sm:text-base font-semibold hover:bg-white/18 transition-colors cursor-pointer"
              >
                پیگیری سفارش قبلی
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
