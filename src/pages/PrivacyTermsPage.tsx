import { useState, type FormEvent } from 'react';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { api } from '../api.ts';
import { StudioPageHero } from '../components/BrandMark.tsx';

interface PrivacyTermsPageProps {
  mode: 'privacy' | 'terms';
}

export function PrivacyTermsPage({ mode }: PrivacyTermsPageProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [reason, setReason] = useState('');
  const [sending, setSending] = useState(false);
  const [sentMsg, setSentMsg] = useState('');
  const [error, setError] = useState('');

  const handleDeletionRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSentMsg('');
    setSending(true);
    try {
      await api.sendMessage({
        name,
        phone,
        subject: `درخواست حذف اطلاعات و فایل‌های شخصی (${trackingCode || 'بدون کد'})`,
        body: reason || 'درخواست حذف کامل اطلاعات شخصی و تصاویر کودک از سامانه قهرمانک.',
        kind: 'deletion_request',
        trackingCode,
      });
      setSentMsg('درخواست حذف اطلاعات شما ثبت شد. تیم قهرمانک پس از احراز هویت سفارش‌دهنده اقدام و به شما اطلاع می‌دهد.');
      setName('');
      setPhone('');
      setTrackingCode('');
      setReason('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت درخواست ناموفق بود.');
    } finally {
      setSending(false);
    }
  };

  if (mode === 'terms') {
    return (
      <div>
        <StudioPageHero
          kicker="شفافیت و اعتماد"
          title="شرایط ثبت سفارش در قهرمانک"
          subtitle="تمامی مراحل ثبت سفارش، برآورد هزینه و محافظت از آثار اختصاصی کودک شما به شکل شفاف و قابل پیگیری انجام می‌شود."
        />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="studio-card p-7 sm:p-10 space-y-6 text-sm sm:text-base text-[#4B5878] leading-8">
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-[#082972]">۱. ماهیت ثبت درخواست</h2>
              <p>
                ثبت فرم در سامانه قهرمانک به منزله ثبت درخواست اولیه برای تولید اثر اختصاصی است و هیچ پرداخت آنلاینی در این مرحله انجام نمی‌شود. پس از بررسی جزئیات توسط تیم ما، هزینه نهایی و زمان‌بندی پیشنهادی به شما اعلام خواهد شد.
              </p>
            </section>
            <section className="space-y-2 pt-4 border-t border-[#E4E9F2]">
              <h2 className="text-lg font-bold text-[#082972]">۲. محاسبه هزینه</h2>
              <p>
                هزینه تولید هر سفارش با توجه به جزئیات پروژه، تعداد سکانس‌های موردنظر و زمان موردنیاز برای تولید محاسبه می‌شود. تولید تنها پس از تأیید صریح مشتری آغاز خواهد شد.
              </p>
            </section>
            <section className="space-y-2 pt-4 border-t border-[#E4E9F2]">
              <h2 className="text-lg font-bold text-[#082972]">۳. آثار رایگان تماشاخانه</h2>
              <p>
                محتوای بخش تماشاخانه قهرمانک رایگان است و صرفاً جهت آشنایی مخاطبان با سبک هنری برند منتشر می‌شود. این آثار قابل خرید یا سفارش مجدد نیستند.
              </p>
            </section>
            <section className="space-y-2 pt-4 border-t border-[#E4E9F2]">
              <h2 className="text-lg font-bold text-[#082972]">۴. مالکیت و انتشار آثار اختصاصی</h2>
              <p>
                آثار اختصاصی ساخته‌شده برای فرزند شما صرفاً برای سفارش‌دهنده ارسال می‌شوند و هیچ تصویر یا ویدئوی کودک بدون اجازه کتبی و صریح والدین منتشر نخواهد شد.
              </p>
            </section>
            <section className="space-y-2 pt-4 border-t border-[#E4E9F2]">
              <h2 className="text-lg font-bold text-[#082972]">۵. پیگیری سفارش</h2>
              <p>
                پس از ثبت سفارش، یک کد پیگیری یکتا در اختیار شما قرار می‌گیرد. حفظ این کد و شماره تماس ثبت‌شده برای پیگیری مراحل ضروری است.
              </p>
            </section>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <StudioPageHero
        kicker="تعهد قهرمانک به امنیت کودکان"
        title="سیاست حفظ حریم خصوصی"
        subtitle="اطلاعات و تصاویر ارسالی خانواده شما با بالاترین دقت محافظت می‌شوند و هرگز برای مقاصد عمومی یا تبلیغاتی استفاده نخواهند شد."
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        <div className="studio-card p-7 sm:p-10 space-y-6 text-sm sm:text-base text-[#4B5878] leading-8">
          <div className="inline-flex items-center gap-2 text-[#118A86] font-bold text-sm">
            <ShieldCheck className="w-5 h-5" />
            <span>اصول محافظت از داده‌های کودک و خانواده</span>
          </div>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#082972]">۱. جمع‌آوری حداقلی اطلاعات</h2>
            <p>
              قهرمانک تنها اطلاعات ضروری برای ثبت سفارش و خلق داستان اختصاصی کودک شما (مانند نام کوچک و سن کودک، علایق داستان و راه‌های تماس والدین) را دریافت می‌کند.
            </p>
          </section>
          <section className="space-y-2 pt-4 border-t border-[#E4E9F2]">
            <h2 className="text-lg font-bold text-[#082972]">۲. رضایت صریح والدین و محافظت از تصاویر</h2>
            <p>
              دریافت تصویر مرجع کودک تنها پس از تأیید رضایت صریح والد یا سرپرست قانونی انجام می‌شود. فایل‌های ارسالی در فضای مجزا و محافظت‌شده نگهداری می‌شوند، دارای لینک عمومی دائمی نیستند و هرگز در بخش تماشاخانه یا شبکه‌های اجتماعی منتشر نمی‌شوند.
            </p>
          </section>
          <section className="space-y-2 pt-4 border-t border-[#E4E9F2]">
            <h2 className="text-lg font-bold text-[#082972]">۳. صفحه عمومی پیگیری سفارش</h2>
            <p>
              در صفحه پیگیری سفارش تنها وضعیت کلی تولید و تاریخچه عمومی مراحل نمایش داده می‌شود. هیچ‌گونه تصویر کودک، توضیحات خانوادگی یا شماره تماس در این صفحه افشا نمی‌شود.
            </p>
          </section>
          <section className="space-y-2 pt-4 border-t border-[#E4E9F2]">
            <h2 className="text-lg font-bold text-[#082972]">۴. حق حذف اطلاعات</h2>
            <p>
              شما می‌توانید در هر زمان از طریق فرم زیر درخواست حذف دائمی اطلاعات سفارش و فایل‌های شخصی کودک خود را ثبت کنید.
            </p>
          </section>
        </div>

        <form
          onSubmit={handleDeletionRequest}
          className="studio-card p-7 sm:p-9 space-y-5"
        >
          <h2 className="text-xl font-extrabold text-[#082972]">درخواست حذف اطلاعات شخصی</h2>
          {sentMsg && (
            <div className="rounded-2xl border border-[#10B981]/25 bg-[#10B981]/10 text-[#0B6645] p-4 flex items-start gap-2.5 text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{sentMsg}</span>
            </div>
          )}
          {error && <div className="rounded-2xl border border-[#EA5449]/25 bg-[#EA5449]/10 text-[#C93C32] p-4 text-sm">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">نام والد یا سرپرست قانونی *</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#E4E9F2] bg-[#F8F9FC]/60 px-4 py-3 text-sm focus:outline-none focus:bg-white focus:border-[#082972] transition-colors"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">شماره تماس ثبت‌شده *</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-[#E4E9F2] bg-[#F8F9FC]/60 px-4 py-3 text-sm text-right focus:outline-none focus:bg-white focus:border-[#082972] transition-colors"
              />
            </label>
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-[#0F1E42]">کد پیگیری سفارش (اختیاری)</span>
            <input
              type="text"
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              dir="ltr"
              placeholder="GHK-123-4567"
              className="w-full rounded-xl border border-[#E4E9F2] bg-[#F8F9FC]/60 px-4 py-3 text-sm text-right focus:outline-none focus:bg-white focus:border-[#082972] transition-colors"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-[#0F1E42]">توضیحات درخواست</span>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="درخواست حذف فایل‌ها و اطلاعات مرتبط با سفارش..."
              className="w-full rounded-xl border border-[#E4E9F2] bg-[#F8F9FC]/60 px-4 py-3 text-sm focus:outline-none focus:bg-white focus:border-[#082972] transition-colors"
            />
          </label>
          <button
            type="submit"
            disabled={sending}
            className="px-7 py-3.5 rounded-2xl bg-[#082972] text-white text-sm font-bold shadow-[0_10px_24px_-8px_rgba(8,41,114,0.45)] hover:bg-[#061D54] disabled:opacity-60 transition-all cursor-pointer"
          >
            {sending ? 'در حال ثبت...' : 'ثبت درخواست حذف اطلاعات'}
          </button>
        </form>
      </div>
    </div>
  );
}
