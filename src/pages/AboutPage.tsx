import { useState } from 'react';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import type { FaqItem, SiteSettings } from '../../shared/types.ts';
import type { AppRoute } from '../components/Header.tsx';
import { BrandLogo, BrandStar, SafeImage, StudioPageHero } from '../components/BrandMark.tsx';

interface AboutPageProps {
  settings: SiteSettings;
  faqs?: FaqItem[];
  onNavigate: (r: AppRoute) => void;
}

export function AboutPage({ settings, faqs = [], onNavigate }: AboutPageProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id || null);

  return (
    <div>
      <StudioPageHero
        kicker={settings.slogan}
        title="درباره قهرمانک"
        subtitle={settings.aboutIntro}
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        <section className="studio-card rounded-3xl p-8 flex flex-col sm:flex-row items-center gap-8">
          <div className="shrink-0 bg-[#F8F9FC] rounded-2xl p-4 border border-[#E4E9F2]">
            <BrandLogo className="h-28" />
          </div>
          <div className="space-y-3 text-center sm:text-right">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#082972]">داستان شکل‌گیری ما</h2>
            <p className="text-sm sm:text-base text-[#4B5878] leading-9">{settings.aboutStory}</p>
          </div>
        </section>

        <section className="studio-card rounded-3xl p-7 sm:p-10 space-y-3">
          <h2 className="text-xl font-extrabold text-[#082972]">مأموریت قهرمانک</h2>
          <p className="text-sm sm:text-base text-[#4B5878] leading-9">{settings.aboutMission}</p>
        </section>

        <section className="space-y-6">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#082972]">ارزش‌های بنیادین ما</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {settings.aboutValues.map((val) => (
              <div
                key={val}
                className="studio-card rounded-2xl p-5 flex items-start gap-3"
              >
                <BrandStar className="w-4 h-4 mt-1 shrink-0" color="#F6B022" />
                <p className="text-sm sm:text-base font-medium text-[#0F1E42] leading-7">{val}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-3xl overflow-hidden border border-[#E4E9F2] bg-white shadow-[0_12px_30px_-20px_rgba(8,41,114,0.18)] aspect-[16/10]">
            <SafeImage
              src="/assets/aistudio/IMG_20261227_122713_168_f1cd462c.jpg"
              alt="نمونه تصویرسازی ایرانی و اخلاقی قهرمانک"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="rounded-3xl overflow-hidden border border-[#E4E9F2] bg-white shadow-[0_12px_30px_-20px_rgba(8,41,114,0.18)] aspect-[16/10]">
            <SafeImage
              src="/assets/aistudio/Screenshot_____-__-__-__-__-__-____ir.eitaa.messenger-edit_e0eac5c1.jpg"
              alt="فندوقی و ننه‌جان — شخصیت‌های ایرانی قهرمانک"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </section>

        {faqs.length > 0 && (
          <section className="space-y-6 pt-4">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#082972]">پرسش‌های پرتکرار</h2>
            <div className="studio-card rounded-[28px] divide-y divide-[#E4E9F2] overflow-hidden">
              {faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full text-right px-6 sm:px-8 py-5 flex items-center justify-between gap-4 hover:bg-[#F8F9FC] transition-colors cursor-pointer"
                      aria-expanded={isOpen}
                    >
                      <span className="text-sm sm:text-base font-bold text-[#082972]">{faq.question}</span>
                      <ChevronDown
                        className={`w-5 h-5 shrink-0 text-[#4B5878] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#EA5449]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 sm:px-8 pb-6 text-sm text-[#4B5878] leading-8">{faq.answer}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'order' })}
            className="studio-cta-coral inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl text-white text-sm sm:text-base font-bold cursor-pointer"
          >
            <span>ساخت داستان اختصاصی فرزندم</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
