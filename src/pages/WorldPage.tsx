import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { BootstrapData } from '../../shared/types.ts';
import type { AppRoute } from '../components/Header.tsx';
import { SafeImage, StudioPageHero } from '../components/BrandMark.tsx';
import { formatFaDate, toFaNum } from '../utils/format.ts';

interface WorldPageProps {
  data: BootstrapData;
  selectedSlug?: string;
  onNavigate: (r: AppRoute) => void;
}

export function WorldPage({ data, selectedSlug, onNavigate }: WorldPageProps) {
  const { worldPosts, categories } = data;
  const [activeCat, setActiveCat] = useState('all');

  const getCategoryName = (id: string) => categories.find((c) => c.id === id)?.name || '';
  const worldCats = categories.filter((c) => c.scope === 'world' || c.scope === 'both');

  const selectedPost = selectedSlug
    ? worldPosts.find((w) => w.slug === selectedSlug || w.id === selectedSlug)
    : undefined;

  if (selectedPost) {
    return (
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'world' })}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#4B5878] hover:text-[#082972] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به دنیای قهرمانک</span>
        </button>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#4B5878]">
            <span className="font-semibold text-[#082972]">{getCategoryName(selectedPost.categoryId)}</span>
            {selectedPost.ageRange && (
              <>
                <span aria-hidden="true">·</span>
                <span>رده سنی {toFaNum(selectedPost.ageRange)}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{formatFaDate(selectedPost.createdAt)}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-[#082972] leading-snug">
            {selectedPost.title}
          </h1>
          <p className="text-base text-[#4B5878] leading-8">{selectedPost.excerpt}</p>
        </header>

        <div className="rounded-3xl overflow-hidden border border-[#E4E8F0] bg-white aspect-[16/10]">
          <SafeImage
            src={selectedPost.coverImage}
            alt={selectedPost.title}
            loading="eager"
            className="w-full h-full object-cover object-top"
          />
        </div>

        <div className="bg-white rounded-3xl border border-[#E4E8F0] p-6 sm:p-10 space-y-5 text-base text-[#0F1E42]/90 leading-9 whitespace-pre-line">
          {selectedPost.body}
        </div>
      </article>
    );
  }

  const filtered =
    activeCat === 'all' ? worldPosts : worldPosts.filter((p) => p.categoryId === activeCat);

  return (
    <div>
      <StudioPageHero
        kicker="داستان‌ها، شخصیت‌ها و آموزش غیرمستقیم"
        title="دنیای قهرمانک"
        subtitle="محتوای رایگان برای آشنایی با شخصیت‌های قهرمانک، ایده‌های قصه‌گویی، آموزش‌های غیرمستقیم و مفاهیم اخلاقی و تربیتی."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveCat('all')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            activeCat === 'all'
              ? 'bg-[#082972] text-white'
              : 'bg-white border border-[#E4E9F2] text-[#4B5878] hover:text-[#082972]'
          }`}
        >
          همه مطالب
        </button>
        {worldCats.map((cat) => {
          const count = worldPosts.filter((p) => p.categoryId === cat.id).length;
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
              {cat.name}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {filtered.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => onNavigate({ page: 'world', slug: post.slug })}
            className="group text-right studio-card rounded-[28px] overflow-hidden flex flex-col cursor-pointer"
          >
            <div className="aspect-[16/10] overflow-hidden bg-[#F8F9FC]">
              <SafeImage
                src={post.coverImage}
                alt={post.title}
                className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
              />
            </div>
            <div className="p-6 space-y-2.5 flex-1">
              <div className="text-xs text-[#4B5878] flex items-center gap-2">
                <span className="font-semibold text-[#118A86]">{getCategoryName(post.categoryId)}</span>
                <span aria-hidden="true">·</span>
                <span>{toFaNum(post.ageRange)}</span>
              </div>
              <h2 className="text-lg font-extrabold text-[#082972] leading-7 group-hover:text-[#EA5449] transition-colors">{post.title}</h2>
              <p className="text-sm text-[#4B5878] leading-7">{post.excerpt}</p>
            </div>
          </button>
        ))}
      </div>
      </div>
    </div>
  );
}
