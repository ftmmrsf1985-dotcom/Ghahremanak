import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  Play,
} from 'lucide-react';
import type { BootstrapData, ShowcaseItem } from '../../shared/types.ts';
import type { AppRoute } from '../components/Header.tsx';
import { SafeImage, StudioPageHero } from '../components/BrandMark.tsx';
import { safeHref, toFaNum } from '../utils/format.ts';

interface ShowcasePageProps {
  data: BootstrapData;
  selectedSlug?: string;
  onNavigate: (r: AppRoute) => void;
}

function StorybookViewer({ item }: { item: ShowcaseItem }) {
  const pages = item.pdfPages || [];
  const [pageIdx, setPageIdx] = useState(0);

  useEffect(() => {
    setPageIdx(0);
  }, [item.id]);

  if (pages.length === 0) {
    return item.pdfUrl ? (
      <div className="bg-white rounded-3xl border border-[#E4E8F0] p-6 text-center space-y-4">
        <p className="text-sm text-[#4B5878]">برای مشاهده این کتابچه، فایل PDF را باز یا دریافت کنید.</p>
        <a
          href={safeHref(item.pdfUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#082972] text-white text-sm font-semibold"
        >
          <Download className="w-4 h-4" />
          <span>مشاهده و دریافت PDF</span>
        </a>
      </div>
    ) : null;
  }

  return (
    <div className="bg-white rounded-3xl border border-[#E4E8F0] p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm font-bold text-[#082972] tabular-nums">
          صفحه {toFaNum(pageIdx + 1)} از {toFaNum(pages.length)}
        </div>
        {item.pdfUrl && (
          <a
            href={safeHref(item.pdfUrl)}
            download
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#118A86] hover:text-[#082972] transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>دریافت فایل PDF کامل</span>
          </a>
        )}
      </div>

      <div className="relative bg-[#FAFAF7] rounded-2xl overflow-hidden flex items-center justify-center min-h-[280px] sm:min-h-[420px]">
        <SafeImage
          src={pages[pageIdx]}
          alt={`${item.title} — صفحه ${toFaNum(pageIdx + 1)}`}
          loading="eager"
          className="max-h-[72vh] w-auto max-w-full object-contain mx-auto"
        />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
          disabled={pageIdx === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E4E8F0] text-sm font-semibold text-[#082972] disabled:opacity-40 hover:bg-[#FAFAF7] transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-4 h-4" />
          <span>صفحه قبل</span>
        </button>

        <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto py-1">
          {pages.map((_p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setPageIdx(idx)}
              className={`w-8 h-8 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                idx === pageIdx
                  ? 'bg-[#082972] text-white'
                  : 'text-[#4B5878] hover:bg-[#082972]/8'
              }`}
              aria-label={`رفتن به صفحه ${toFaNum(idx + 1)}`}
            >
              {toFaNum(idx + 1)}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setPageIdx((i) => Math.min(pages.length - 1, i + 1))}
          disabled={pageIdx === pages.length - 1}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-semibold disabled:opacity-40 hover:bg-[#061D54] transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <span>صفحه بعد</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Thumbnail strip */}
      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {pages.map((p, idx) => (
          <button
            key={p}
            type="button"
            onClick={() => setPageIdx(idx)}
            className={`shrink-0 w-20 h-14 rounded-lg overflow-hidden border-2 transition-colors cursor-pointer ${
              idx === pageIdx ? 'border-[#F6B022]' : 'border-transparent opacity-70 hover:opacity-100'
            }`}
          >
            <SafeImage
              src={p}
              alt={`پیش‌نمایش صفحه ${toFaNum(idx + 1)}`}
              className="w-full h-full object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ShowcasePage({ data, selectedSlug, onNavigate }: ShowcasePageProps) {
  const { showcase, categories } = data;
  const [activeCat, setActiveCat] = useState<string>('all');

  const getCategoryName = (id: string) => categories.find((c) => c.id === id)?.name || '';
  const showcaseCats = categories.filter((c) => c.scope === 'showcase' || c.scope === 'both');

  const selectedItem = selectedSlug
    ? showcase.find((s) => s.slug === selectedSlug || s.id === selectedSlug)
    : undefined;

  if (selectedItem) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'showcase' })}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#4B5878] hover:text-[#082972] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به تماشاخانه قهرمانک</span>
        </button>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-[#4B5878]">
            <span className="font-semibold text-[#082972]">
              {selectedItem.contentType === 'animation' ? 'انیمیشن' : 'PDF تصویری'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{getCategoryName(selectedItem.categoryId)}</span>
            {selectedItem.ageRange && (
              <>
                <span aria-hidden="true">·</span>
                <span>رده سنی {toFaNum(selectedItem.ageRange)}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="text-[#118A86] font-medium">مشاهده رایگان (غیرقابل سفارش مجدد)</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-[#082972]">{selectedItem.title}</h1>
          <p className="text-sm sm:text-base text-[#4B5878] leading-8 max-w-3xl">
            {selectedItem.description}
          </p>
        </div>

        {/* Media Display */}
        {selectedItem.contentType === 'animation' && selectedItem.videoUrl ? (
          <div className="bg-white rounded-3xl border border-[#E4E8F0] p-3 sm:p-4 overflow-hidden">
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-[#0F1E42]">
              <video
                controls
                preload="metadata"
                poster={safeHref(selectedItem.coverImage)}
                className="w-full h-full object-contain"
              >
                <source src={safeHref(selectedItem.videoUrl)} type="video/mp4" />
                مرورگر شما از پخش مستقیم این ویدئو پشتیبانی نمی‌کند.
              </video>
            </div>
          </div>
        ) : (
          <StorybookViewer item={selectedItem} />
        )}

        {/* Moral note */}
        {selectedItem.moralLesson && (
          <div className="bg-white rounded-2xl border border-[#E4E8F0] p-6 space-y-1.5">
            <h2 className="text-sm font-bold text-[#082972]">پیام تربیتی و اخلاقی اثر</h2>
            <p className="text-sm text-[#4B5878] leading-7">{selectedItem.moralLesson}</p>
          </div>
        )}

        {/* Notice — explicitly NO purchase or reorder button for free showcase works */}
        <p className="text-xs sm:text-sm text-[#4B5878] bg-[#082972]/[0.04] rounded-2xl px-5 py-4 leading-7">
          این اثر به‌صورت رایگان و صرفاً برای آشنایی خانواده‌ها با سبک هنری و روایی قهرمانک منتشر شده است و امکان خرید یا سفارش مجدد آن وجود ندارد.
        </p>
      </div>
    );
  }

  const filtered =
    activeCat === 'all' ? showcase : showcase.filter((s) => s.categoryId === activeCat);

  return (
    <div>
      <StudioPageHero
        kicker="مشاهده رایگان آثار آماده"
        title="تماشاخانه قهرمانک"
        subtitle="نمونه‌های آماده‌شده قهرمانک در این بخش به‌صورت رایگان برای تماشا و آشنایی شما قرار گرفته‌اند. این آثار قابل سفارش مجدد نیستند."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="فیلتر دسته‌بندی">
        <button
          type="button"
          onClick={() => setActiveCat('all')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            activeCat === 'all'
              ? 'bg-[#082972] text-white'
              : 'bg-white border border-[#E4E9F2] text-[#4B5878] hover:text-[#082972]'
          }`}
        >
          همه آثار ({toFaNum(showcase.length)})
        </button>
        {showcaseCats.map((cat) => {
          const count = showcase.filter((s) => s.categoryId === cat.id).length;
          if (count === 0) return null;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCat(cat.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeCat === cat.id
                  ? 'bg-[#082972] text-white'
                  : 'bg-white border border-[#E4E9F2] text-[#4B5878] hover:text-[#082972]'
              }`}
            >
              {cat.name} ({toFaNum(count)})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E4E9F2] p-12 text-center text-[#4B5878]">
          هنوز اثری در این دسته‌بندی منتشر نشده است.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate({ page: 'showcase', slug: item.slug })}
              className="group text-right studio-card rounded-[28px] overflow-hidden flex flex-col cursor-pointer"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-[#F8F9FC]">
                <SafeImage
                  src={item.coverImage}
                  alt={item.title}
                  className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                />
                {item.contentType === 'animation' && (
                  <div className="absolute inset-0 bg-[#051845]/30 flex items-center justify-center">
                    <span className="w-13 h-13 rounded-full bg-white/95 text-[#082972] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <Play className="w-5 h-5 fill-current mr-0.5" />
                    </span>
                  </div>
                )}
              </div>
              <div className="p-6 space-y-2.5 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5878]">
                  <span className="inline-flex items-center gap-1 text-[#082972] font-semibold">
                    {item.contentType === 'animation' ? (
                      <Film className="w-3.5 h-3.5" />
                    ) : (
                      <BookOpen className="w-3.5 h-3.5" />
                    )}
                    {item.contentType === 'animation' ? 'انیمیشن' : 'PDF تصویری'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{getCategoryName(item.categoryId)}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {item.contentType === 'animation'
                      ? item.durationLabel
                        ? toFaNum(item.durationLabel)
                        : 'رایگان'
                      : `${toFaNum(item.pageCount || item.pdfPages?.length || 0)} صفحه`}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-[#082972] group-hover:text-[#118A86] transition-colors">
                  {item.title}
                </h2>
                <p className="text-sm text-[#4B5878] leading-7">{item.summary}</p>
              </div>
            </button>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
