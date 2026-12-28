import { useState, type FormEvent } from 'react';
import { Search, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { ORDER_STATUS_META, type PublicOrderTrackingResult } from '../../shared/types.ts';
import { api } from '../api.ts';
import { StudioPageHero } from '../components/BrandMark.tsx';
import { formatFaDateTime, toFaNum } from '../utils/format.ts';

const ORDERED_FLOW = [
  'submitted',
  'pending_review',
  'awaiting_customer_approval',
  'approved',
  'in_production',
  'ready_for_review',
  'completed',
] as const;

export function TrackPage() {
  const [trackingCode, setTrackingCode] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PublicOrderTrackingResult | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const data = await api.trackOrder(trackingCode, phone);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'سفارشی با این مشخصات یافت نشد.');
    } finally {
      setLoading(false);
    }
  };

  const currentMeta = result ? ORDER_STATUS_META[result.status] : null;

  return (
    <div>
      <StudioPageHero
        kicker="پیگیری لحظه‌ای سفارش"
        title="پیگیری وضعیت داستان اختصاصی شما"
        subtitle="کد پیگیری دریافتی پس از ثبت سفارش را به همراه شماره تماس (یا ۴ رقم آخر آن) وارد کنید تا آخرین مرحله تولید را ببینید."
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        <form
          onSubmit={handleSubmit}
          className="studio-card p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">کد پیگیری *</span>
              <input
                type="text"
                required
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                dir="ltr"
                placeholder="GHK-123-4567"
                className="w-full rounded-xl border border-[#E4E9F2] bg-[#F8F9FC]/60 px-4 py-3 text-sm text-right tracking-wider focus:outline-none focus:bg-white focus:border-[#082972] transition-colors"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">شماره تماس یا ۴ رقم آخر *</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                dir="ltr"
                placeholder="09123456789"
                className="w-full rounded-xl border border-[#E4E9F2] bg-[#F8F9FC]/60 px-4 py-3 text-sm text-right focus:outline-none focus:bg-white focus:border-[#082972] transition-colors"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-[#082972] text-white text-sm font-bold shadow-[0_10px_24px_-8px_rgba(8,41,114,0.45)] hover:bg-[#061D54] disabled:opacity-60 transition-all cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'در حال جست‌وجو...' : 'مشاهده وضعیت سفارش'}</span>
          </button>

          <p className="text-xs text-[#4B5878] flex items-center gap-1.5 pt-1">
            <ShieldCheck className="w-4 h-4 text-[#1FB4B0] shrink-0" />
            <span>اطلاعات شخصی، تصاویر کودک و توضیحات محرمانه در صفحه عمومی پیگیری نمایش داده نمی‌شوند.</span>
          </p>
        </form>

        {error && (
          <div className="rounded-2xl border border-[#EA5449]/25 bg-[#EA5449]/10 text-[#C93C32] px-5 py-4 text-sm text-center font-medium">
            {error}
          </div>
        )}

        {result && currentMeta && (
          <div className="studio-card p-6 sm:p-8 space-y-7 animate-fade-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E4E9F2]">
              <div className="space-y-1">
                <div className="text-xs text-[#4B5878]">
                  کد پیگیری: <span dir="ltr" className="font-bold text-[#082972] tabular-nums">{result.trackingCode}</span>
                </div>
                <h2 className="text-xl font-extrabold text-[#082972]">{result.productTitle}</h2>
              </div>
              <div className={`px-4 py-2 rounded-xl text-sm font-bold self-start ${currentMeta.colorClass}`}>
                {result.statusLabel}
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#4B5878] leading-7">{result.statusDescription}</p>

            {/* Simple Progress Timeline */}
            {result.status !== 'cancelled' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {ORDERED_FLOW.map((st) => {
                  const stMeta = ORDER_STATUS_META[st];
                  const active = st === result.status;
                  const done = currentMeta.stepIndex > stMeta.stepIndex;
                  return (
                    <div
                      key={st}
                      className={`rounded-xl p-3 text-center space-y-1.5 border text-xs ${
                        active
                          ? 'border-[#082972] bg-[#082972]/6 text-[#082972] font-bold shadow-sm'
                          : done
                            ? 'border-[#1FB4B0]/40 bg-[#1FB4B0]/8 text-[#0D7370]'
                            : 'border-[#E4E9F2] text-[#4B5878]/70'
                      }`}
                    >
                      <div className="flex justify-center">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#1FB4B0]" />
                        ) : (
                          <Clock className={`w-4 h-4 ${active ? 'text-[#082972]' : 'opacity-40'}`} />
                        )}
                      </div>
                      <div className="leading-5">{stMeta.label}</div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Proposed price only when admin explicitly marks it visible */}
            {result.proposedPrice && (
              <div className="rounded-2xl border border-[#F6B022]/30 bg-[#FFF5DB] p-5 space-y-1.5">
                <div className="text-xs font-semibold text-[#B57400]">برآورد هزینه اعلام‌شده</div>
                <div className="text-xl font-black text-[#082972] tabular-nums">{toFaNum(result.proposedPrice)}</div>
                {result.priceDescription && (
                  <p className="text-sm text-[#0F1E42]/85 leading-7">{result.priceDescription}</p>
                )}
              </div>
            )}

            {result.importantDates && (
              <div className="text-sm text-[#4B5878]">
                <strong className="text-[#082972]">زمان‌بندی و تاریخ‌های مهم:</strong> {toFaNum(result.importantDates)}
              </div>
            )}

            {/* History */}
            {result.history.length > 0 && (
              <div className="pt-4 border-t border-[#E4E9F2] space-y-3">
                <h3 className="text-sm font-bold text-[#082972]">تاریخچه وضعیت سفارش</h3>
                <ol className="space-y-3">
                  {result.history.map((h, i) => (
                    <li key={i} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-sm">
                      <div>
                        <span className="font-semibold text-[#082972]">{h.label}</span>
                        <span className="mx-2 text-[#4B5878]" aria-hidden="true">·</span>
                        <span className="text-[#4B5878]">{h.note}</span>
                      </div>
                      <span className="text-xs text-[#4B5878] whitespace-nowrap tabular-nums">
                        {formatFaDateTime(h.changedAt)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
