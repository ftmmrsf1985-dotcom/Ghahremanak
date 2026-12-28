import { ArrowLeft, Info } from 'lucide-react';
import type { BootstrapData } from '../../shared/types.ts';
import type { AppRoute } from '../components/Header.tsx';
import { BrandStar, SafeImage, StudioPageHero } from '../components/BrandMark.tsx';

interface ProductsPageProps {
  data: BootstrapData;
  onNavigate: (r: AppRoute) => void;
}

export function ProductsPage({ data, onNavigate }: ProductsPageProps) {
  const { products, settings } = data;

  return (
    <div>
      <StudioPageHero
        kicker="محصولات اختصاصی قهرمانک"
        title="سه قالب شگفت‌انگیز برای قهرمان کوچک شما"
        subtitle="هر سه محصول قهرمانک به‌صورت اختصاصی و متناسب با نام، سن، علایق و پیام تربیتی موردنظر والدین یا مدارس طراحی و تولید می‌شوند."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
        {/* Pricing Transparency Notice */}
        <div className="bg-[#FFF5DB] border border-[#F6B022]/35 rounded-2xl p-5 sm:p-6 flex items-start gap-3.5 text-sm sm:text-base text-[#0F1E42] leading-8">
          <Info className="w-5 h-5 text-[#D98F06] shrink-0 mt-1" />
          <p>{settings.pricingNotice}</p>
        </div>

      <div className="space-y-10">
        {products.map((product, index) => (
          <article
            key={product.id}
            className="studio-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch group"
          >
            <div
              className={`lg:col-span-5 bg-[#FAFAF7] aspect-[16/10] lg:aspect-auto ${
                index % 2 === 1 ? 'lg:order-2' : ''
              }`}
            >
              <SafeImage
                src={product.imageUrl}
                alt={product.title}
                className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
              />
            </div>

            <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[#118A86]">
                    محصول {index === 0 ? 'اول' : index === 1 ? 'دوم' : index === 2 ? 'سوم' : index + 1}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#082972]">
                    {product.title}
                  </h2>
                  <p className="text-sm sm:text-base text-[#4B5878] leading-8">
                    {product.description}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-[#082972]">ویژگی‌ها</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#0F1E42]/85">
                    {product.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <BrandStar className="w-3.5 h-3.5 mt-1.5 shrink-0" color="#F6B022" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {product.productionProcess && (
                  <div className="pt-4 border-t border-[#E4E8F0] space-y-1.5">
                    <h3 className="text-sm font-bold text-[#082972]">نحوه تولید</h3>
                    <p className="text-sm text-[#4B5878] leading-7">{product.productionProcess}</p>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'order', productId: product.id })}
                  className="studio-cta-coral inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl text-white text-sm sm:text-base font-bold cursor-pointer"
                >
                  <span>ثبت سفارش اختصاصی</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="text-xs text-[#4B5878]">
                  برآورد هزینه پس از بررسی درخواست اعلام می‌شود.
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
      </div>
    </div>
  );
}
