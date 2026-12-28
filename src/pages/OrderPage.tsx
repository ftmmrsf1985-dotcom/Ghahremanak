import { useState, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BootstrapData } from '../../shared/types.ts';
import type { AppRoute } from '../components/Header.tsx';
import { api } from '../api.ts';
import { SafeImage, StudioPageHero } from '../components/BrandMark.tsx';
import { CONTACT_METHOD_LABELS, formatBytes, toFaNum } from '../utils/format.ts';

interface OrderPageProps {
  data: BootstrapData;
  initialProductId?: string;
  onNavigate: (r: AppRoute) => void;
}

interface PendingFile {
  id: string;
  file: File;
  kind: 'child_reference' | 'artwork' | 'attachment';
}

const STEPS = [
  'انتخاب محصول',
  'اطلاعات سفارش‌دهنده',
  'اطلاعات کودک',
  'مشخصات داستان',
  'بارگذاری فایل',
  'تأیید نهایی',
];

export function OrderPage({ data, initialProductId, onNavigate }: OrderPageProps) {
  const { products, settings } = data;
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    trackingCode: string;
    productTitle: string;
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Form state
  const [productId, setProductId] = useState(initialProductId || products[0]?.id || '');
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [preferredContact, setPreferredContact] = useState<'eitaa' | 'phone' | 'sms'>('eitaa');

  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState('');
  const [childInterests, setChildInterests] = useState('');
  const [characterTraits, setCharacterTraits] = useState('');
  const [parentNotes, setParentNotes] = useState('');

  const [needsGuidance, setNeedsGuidance] = useState(false);
  const [storyTopic, setStoryTopic] = useState('');
  const [sceneCount, setSceneCount] = useState('');
  const [approxDuration, setApproxDuration] = useState('');
  const [storyStyle, setStoryStyle] = useState('');
  const [moralMessage, setMoralMessage] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [parentalConsentAccepted, setParentalConsentAccepted] = useState(false);
  const [website, setWebsite] = useState(''); // honeypot

  const selectedProduct = products.find((p) => p.id === productId);

  const validateStep = (s: number): string | null => {
    if (s === 0 && !productId) return 'لطفاً یکی از محصولات را انتخاب کنید.';
    if (s === 1) {
      if (parentName.trim().length < 2) return 'لطفاً نام و نام خانوادگی والد یا سفارش‌دهنده را وارد کنید.';
      if (phone.trim().length < 10) return 'لطفاً شماره تماس معتبر وارد کنید.';
      if (city.trim().length < 2) return 'لطفاً نام شهر را وارد کنید.';
    }
    if (s === 2) {
      if (childName.trim().length < 1) return 'لطفاً نام کودک را وارد کنید.';
      if (childAge.trim().length < 1) return 'لطفاً سن کودک را وارد کنید.';
    }
    if (s === 4 && pendingFiles.length > 0 && !parentalConsentAccepted) {
      return 'برای بارگذاری تصویر یا فایل مربوط به کودک، تأیید رضایت صریح والد یا سرپرست قانونی الزامی است.';
    }
    return null;
  };

  const nextStep = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setStep((prev) => Math.min(STEPS.length - 1, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const prevStep = () => {
    setError('');
    setStep((prev) => Math.max(0, prev - 1));
  };

  const handleFileAdd = (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    const list = e.target.files;
    if (!list) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    const additions: PendingFile[] = [];

    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (!allowed.includes(f.type)) {
        setError('فقط تصاویر JPG، PNG، WEBP یا فایل PDF مجاز هستند.');
        continue;
      }
      if (f.type === 'application/pdf' && f.size > 15 * 1024 * 1024) {
        setError('حداکثر حجم فایل PDF برابر با ۱۵ مگابایت است.');
        continue;
      }
      if (f.type !== 'application/pdf' && f.size > 5 * 1024 * 1024) {
        setError('حداکثر حجم هر تصویر ۵ مگابایت است.');
        continue;
      }
      if (pendingFiles.length + additions.length >= 3) {
        setError('حداکثر ۳ فایل می‌توانید بارگذاری کنید.');
        break;
      }
      additions.push({
        id: `${Date.now()}-${i}-${f.name}`,
        file: f,
        kind: f.type === 'application/pdf' ? 'attachment' : 'child_reference',
      });
    }
    setPendingFiles((prev) => [...prev, ...additions]);
    e.target.value = '';
  };

  const handleSubmit = async () => {
    const err = validateStep(4);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('productId', productId);
      fd.append('parentName', parentName);
      fd.append('phone', phone);
      fd.append('city', city);
      fd.append('preferredContact', preferredContact);
      fd.append('childName', childName);
      fd.append('childAge', childAge);
      fd.append('childInterests', childInterests);
      fd.append('characterTraits', characterTraits);
      fd.append('parentNotes', parentNotes);
      fd.append('storyTopic', storyTopic);
      fd.append('sceneCount', sceneCount);
      fd.append('approxDuration', approxDuration);
      fd.append('storyStyle', storyStyle);
      fd.append('moralMessage', moralMessage);
      fd.append('specialRequests', specialRequests);
      fd.append('needsGuidance', String(needsGuidance));
      fd.append('parentalConsentAccepted', String(parentalConsentAccepted));
      fd.append('fileKinds', JSON.stringify(pendingFiles.map((pf) => pf.kind)));
      fd.append('website', website);
      for (const pf of pendingFiles) {
        fd.append('files', pf.file);
      }

      const res = await api.submitOrder(fd);
      setSubmittedResult(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (submitErr) {
      setError(submitErr instanceof Error ? submitErr.message : 'ثبت سفارش ناموفق بود.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyTrackingCode = async () => {
    if (!submittedResult) return;
    try {
      await navigator.clipboard.writeText(submittedResult.trackingCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  if (submittedResult) {
    return (
      <div>
        <StudioPageHero
          kicker="تأیید ثبت سفارش"
          title="سفارش اختصاصی شما با موفقیت ثبت شد"
          subtitle="تیم قهرمانک جزئیات را بررسی می‌کند و به‌زودی از طریق راه ارتباطی منتخب شما برای اعلام برآورد هزینه و زمان‌بندی تماس می‌گیرد."
        />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-14">
          <div className="studio-card p-8 sm:p-10 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-[#10B981]/12 text-[#0B6645] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-[#082972]">
                سفارش شما ثبت شد
              </h2>
            <p className="text-sm sm:text-base text-[#4B5878] leading-8">
              {submittedResult.message}
            </p>
          </div>

          <div className="bg-[#FAFAF7] border border-[#E4E8F0] rounded-2xl p-5 space-y-2">
            <div className="text-xs text-[#4B5878]">کد پیگیری اختصاصی شما</div>
            <div className="flex items-center justify-center gap-3">
              <span className="text-2xl sm:text-3xl font-black text-[#082972] tracking-wider tabular-nums" dir="ltr">
                {submittedResult.trackingCode}
              </span>
              <button
                type="button"
                onClick={copyTrackingCode}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E4E8F0] bg-white text-xs font-semibold text-[#082972] hover:bg-[#082972]/5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'کپی شد' : 'کپی'}</span>
              </button>
            </div>
            <div className="text-xs text-[#4B5878]">
              محصول انتخابی: <strong className="text-[#0F1E42]">{submittedResult.productTitle}</strong>
            </div>
          </div>

          <p className="text-xs text-[#4B5878] leading-6">
            لطفاً این کد پیگیری را نزد خود نگه دارید. در صفحه «پیگیری سفارش» می‌توانید با وارد کردن این کد و شماره تماس خود، آخرین وضعیت سفارش را مشاهده کنید.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'track' })}
              className="px-6 py-3 rounded-xl bg-[#082972] text-white text-sm font-bold hover:bg-[#061D54] cursor-pointer"
            >
              پیگیری وضعیت سفارش
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="px-6 py-3 rounded-xl border border-[#E4E8F0] text-[#082972] text-sm font-semibold hover:bg-[#FAFAF7] cursor-pointer"
            >
              بازگشت به صفحه اصلی
            </button>
          </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <StudioPageHero
        kicker="سفارش اختصاصی قهرمانک"
        title="داستان ویژه فرزندتان را شروع کنید"
        subtitle="بدون نیاز به پرداخت آنلاین؛ اطلاعات را در چند مرحله ساده ثبت کنید تا تیم قهرمانک سفارش شما را بررسی و هزینه و زمان‌بندی را اعلام کند."
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
        {/* Stepper */}
        <div className="studio-card p-4 sm:p-5 overflow-x-auto">
        <ol className="flex items-center justify-between gap-2 min-w-[540px]">
          {STEPS.map((label, idx) => {
            const done = idx < step;
            const current = idx === step;
            return (
              <li key={label} className="flex-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (idx < step) setStep(idx);
                  }}
                  className={`flex items-center gap-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    current
                      ? 'text-[#082972]'
                      : done
                        ? 'text-[#118A86] cursor-pointer'
                        : 'text-[#4B5878]/60 cursor-default'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                      current
                        ? 'bg-[#082972] text-white'
                        : done
                          ? 'bg-[#1FB4B0] text-white'
                          : 'bg-[#E4E8F0] text-[#4B5878]'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : toFaNum(idx + 1)}
                  </span>
                  <span>{label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#EA5449]/25 bg-[#EA5449]/10 text-[#C93C32] px-5 py-3.5 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Step Card */}
      <div className="studio-card p-6 sm:p-9 space-y-6">
        {/* Honeypot */}
        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />

        {/* Step 1: Product */}
        {step === 0 && (
          <div className="space-y-5">
            <h2 className="text-xl font-extrabold text-[#082972]">مرحله ۱: انتخاب محصول موردنظر</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {products.map((p) => {
                const active = p.id === productId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setProductId(p.id)}
                    className={`text-right rounded-2xl border-2 overflow-hidden transition-colors cursor-pointer flex flex-col ${
                      active ? 'border-[#082972] bg-[#082972]/[0.02]' : 'border-[#E4E8F0] hover:border-[#082972]/40'
                    }`}
                  >
                    <div className="aspect-[16/10] w-full bg-[#FAFAF7]">
                      <SafeImage src={p.imageUrl} alt={p.title} className="w-full h-full object-cover object-top" />
                    </div>
                    <div className="p-4 space-y-1.5 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-[#082972] text-sm">{p.title}</span>
                        {active && (
                          <span className="w-5 h-5 rounded-full bg-[#082972] text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#4B5878] leading-6">{p.shortDescription}</p>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#4B5878] bg-[#F6B022]/10 rounded-xl px-4 py-3 leading-6">
              {settings.pricingNotice}
            </p>
          </div>
        )}

        {/* Step 2: Parent Info */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-xl font-extrabold text-[#082972]">مرحله ۲: اطلاعات سفارش‌دهنده</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-[#0F1E42]">نام و نام خانوادگی والد یا سفارش‌دهنده *</span>
                <input
                  type="text"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                  placeholder="مثال: مریم حسینی"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-[#0F1E42]">شماره تماس *</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  dir="ltr"
                  className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm text-right focus:outline-none focus:border-[#082972]"
                  placeholder="09123456789"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-[#0F1E42]">شهر *</span>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                  placeholder="مثال: مشهد"
                />
              </label>
              <div className="space-y-1.5">
                <span className="block text-sm font-medium text-[#0F1E42]">راه ارتباطی ترجیحی</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['eitaa', 'phone', 'sms'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPreferredContact(m)}
                      className={`py-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        preferredContact === m
                          ? 'border-[#082972] bg-[#082972] text-white'
                          : 'border-[#E4E8F0] text-[#4B5878] hover:border-[#082972]/40'
                      }`}
                    >
                      {CONTACT_METHOD_LABELS[m]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Child Info */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl font-extrabold text-[#082972]">مرحله ۳: اطلاعات کودک</h2>
              <p className="text-xs text-[#4B5878]">
                فقط اطلاعات لازم برای شخصی‌سازی داستان دریافت می‌شوند و هیچ‌کدام عمومی نخواهند شد.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-[#0F1E42]">نام کوچک کودک *</span>
                <input
                  type="text"
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                  placeholder="مثال: فاطمه"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-[#0F1E42]">سن کودک *</span>
                <input
                  type="text"
                  value={childAge}
                  onChange={(e) => setChildAge(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                  placeholder="مثال: ۵ سال"
                />
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">علایق کودک</span>
              <textarea
                rows={2}
                value={childInterests}
                onChange={(e) => setChildInterests(e.target.value)}
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                placeholder="مثال: نقاشی، حیوانات مزرعه، فضا، طبیعت و..."
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">ویژگی‌های موردنظر برای شخصیت داستان</span>
              <textarea
                rows={2}
                value={characterTraits}
                onChange={(e) => setCharacterTraits(e.target.value)}
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                placeholder="مثال: مهربان، کنجکاو، خوش‌خنده، شجاع و..."
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">توضیحات تکمیلی والدین</span>
              <textarea
                rows={3}
                value={parentNotes}
                onChange={(e) => setParentNotes(e.target.value)}
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                placeholder="اگر نکته مهمی درباره روحیه کودک یا افراد همراه در قصه هست بنویسید..."
              />
            </label>
          </div>
        )}

        {/* Step 4: Story Specs */}
        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-xl font-extrabold text-[#082972]">مرحله ۴: مشخصات داستان و تولید</h2>

            <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#1FB4B0]/10 cursor-pointer">
              <input
                type="checkbox"
                checked={needsGuidance}
                onChange={(e) => setNeedsGuidance(e.target.checked)}
                className="mt-1 w-4 h-4 accent-[#082972]"
              />
              <span className="text-sm text-[#0F1E42] leading-6">
                <strong>نیاز به راهنمایی دارم</strong> — هنوز جزئیات دقیق داستان یا تعداد سکانس‌ها را انتخاب نکرده‌ام و می‌خواهم تیم قهرمانک با من مشورت کند.
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-[#0F1E42]">موضوع پیشنهادی داستان</span>
                <input
                  type="text"
                  value={storyTopic}
                  onChange={(e) => setStoryTopic(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                  placeholder="مثال: جشن تولد، شب یلدا، سفر به جنگل و..."
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-[#0F1E42]">پیام یا مفهوم تربیتی موردنظر</span>
                <input
                  type="text"
                  value={moralMessage}
                  onChange={(e) => setMoralMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                  placeholder="مثال: مهربانی، راست‌گویی، همکاری، مسئولیت‌پذیری"
                />
              </label>

              {selectedProduct?.requiresScenes && (
                <>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-[#0F1E42]">تعداد سکانس‌های موردنظر</span>
                    <input
                      type="text"
                      value={sceneCount}
                      onChange={(e) => setSceneCount(e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                      placeholder="مثال: ۸ تا ۱۲ سکانس یا نیاز به راهنمایی"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-[#0F1E42]">مدت تقریبی موردنظر</span>
                    <input
                      type="text"
                      value={approxDuration}
                      onChange={(e) => setApproxDuration(e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                      placeholder="مثال: حدود ۱ تا ۲ دقیقه"
                    />
                  </label>
                </>
              )}

              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-sm font-medium text-[#0F1E42]">سبک و فضای داستان</span>
                <input
                  type="text"
                  value={storyStyle}
                  onChange={(e) => setStoryStyle(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                  placeholder="مثال: شاد و طنز، آبرنگی لطیف، انیمیشن سه‌بعدی مثل فندوقی"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">توضیحات و خواسته‌های ویژه</span>
              <textarea
                rows={3}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                placeholder="مثال: افزودن صفحه رنگ‌آمیزی یا ذکر نام خواهر و برادر..."
              />
            </label>
          </div>
        )}

        {/* Step 5: Private Uploads & Parental Consent */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-xl font-extrabold text-[#082972]">مرحله ۵: بارگذاری فایل (اختیاری)</h2>
              <p className="text-sm text-[#4B5878] leading-7">
                می‌توانید تصویر مرجع کودک، عکس‌های الهام‌بخش یا فایل توضیحات تکمیلی را ارسال کنید.
              </p>
            </div>

            <div className="rounded-2xl bg-[#082972]/[0.04] p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#082972] font-bold text-sm">
                <ShieldCheck className="w-5 h-5 text-[#1FB4B0]" />
                <span>تضمین حریم خصوصی و رضایت والدین</span>
              </div>
              <p className="text-xs sm:text-sm text-[#4B5878] leading-7">
                {settings.privacyNoticeShort}
              </p>
              <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={parentalConsentAccepted}
                  onChange={(e) => setParentalConsentAccepted(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#082972]"
                />
                <span className="text-xs sm:text-sm font-semibold text-[#0F1E42] leading-6">
                  من والد یا سرپرست قانونی کودک هستم و با دریافت و نگهداری خصوصی این فایل‌ها صرفاً برای تولید سفارش اختصاصی موافقم.
                </span>
              </label>
            </div>

            <div className="border-2 border-dashed border-[#E4E8F0] rounded-2xl p-6 text-center space-y-3">
              <Upload className="w-8 h-8 text-[#082972]/60 mx-auto" />
              <div className="text-sm font-semibold text-[#082972]">انتخاب فایل از دستگاه</div>
              <p className="text-xs text-[#4B5878]">
                حداکثر ۳ فایل · تصاویر JPG / PNG / WEBP تا ۵ مگابایت · فایل PDF تا ۱۵ مگابایت
              </p>
              <label className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#082972] text-white text-xs sm:text-sm font-semibold hover:bg-[#061D54] cursor-pointer">
                <span>انتخاب فایل</span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={handleFileAdd}
                  className="hidden"
                />
              </label>
            </div>

            {pendingFiles.length > 0 && (
              <div className="space-y-2.5">
                {pendingFiles.map((pf) => (
                  <div
                    key={pf.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E8F0] p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[#0F1E42] truncate">{pf.file.name}</div>
                      <div className="text-xs text-[#4B5878] tabular-nums">{formatBytes(pf.file.size)}</div>
                    </div>
                    <select
                      value={pf.kind}
                      onChange={(e) => {
                        const kind = e.target.value as PendingFile['kind'];
                        setPendingFiles((prev) =>
                          prev.map((x) => (x.id === pf.id ? { ...x, kind } : x))
                        );
                      }}
                      className="text-xs rounded-lg border border-[#E4E8F0] px-2.5 py-2 bg-white"
                    >
                      <option value="child_reference">تصویر مرجع کودک</option>
                      <option value="artwork">تصویر الهام‌بخش</option>
                      <option value="attachment">فایل تکمیلی</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setPendingFiles((prev) => prev.filter((x) => x.id !== pf.id))}
                      className="p-2 text-[#EA5449] hover:bg-[#EA5449]/10 rounded-lg cursor-pointer"
                      aria-label="حذف فایل"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 6: Review */}
        {step === 5 && (
          <div className="space-y-6">
            <h2 className="text-xl font-extrabold text-[#082972]">مرحله ۶: بازبینی و تأیید نهایی</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="rounded-2xl bg-[#FAFAF7] p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-[#082972]">محصول و سفارش‌دهنده</h3>
                  <button type="button" onClick={() => setStep(1)} className="text-xs text-[#118A86] cursor-pointer">
                    ویرایش
                  </button>
                </div>
                <p><strong>محصول:</strong> {selectedProduct?.title}</p>
                <p><strong>نام والد:</strong> {parentName}</p>
                <p><strong>تماس:</strong> <span dir="ltr" className="tabular-nums">{toFaNum(phone)}</span></p>
                <p><strong>شهر:</strong> {city}</p>
                <p><strong>راه ارتباطی:</strong> {CONTACT_METHOD_LABELS[preferredContact]}</p>
              </div>

              <div className="rounded-2xl bg-[#FAFAF7] p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-[#082972]">مشخصات کودک</h3>
                  <button type="button" onClick={() => setStep(2)} className="text-xs text-[#118A86] cursor-pointer">
                    ویرایش
                  </button>
                </div>
                <p><strong>نام کودک:</strong> {childName}</p>
                <p><strong>سن:</strong> {toFaNum(childAge)}</p>
                {childInterests && <p><strong>علایق:</strong> {childInterests}</p>}
                {characterTraits && <p><strong>ویژگی‌ها:</strong> {characterTraits}</p>}
              </div>

              <div className="rounded-2xl bg-[#FAFAF7] p-5 space-y-2 md:col-span-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-[#082972]">داستان و فایل‌های پیوست</h3>
                  <button type="button" onClick={() => setStep(3)} className="text-xs text-[#118A86] cursor-pointer">
                    ویرایش
                  </button>
                </div>
                <p><strong>وضعیت ایده‌پردازی:</strong> {needsGuidance ? 'نیاز به راهنمایی تیم قهرمانک دارم' : 'جزئیات اولیه ثبت شده است'}</p>
                {storyTopic && <p><strong>موضوع داستان:</strong> {storyTopic}</p>}
                {moralMessage && <p><strong>پیام تربیتی:</strong> {moralMessage}</p>}
                {sceneCount && <p><strong>تعداد سکانس:</strong> {toFaNum(sceneCount)}</p>}
                {approxDuration && <p><strong>مدت تقریبی:</strong> {toFaNum(approxDuration)}</p>}
                <p><strong>تعداد فایل پیوست:</strong> {toFaNum(pendingFiles.length)} فایل</p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F6B022]/12 p-4 text-xs sm:text-sm text-[#0F1E42] leading-7">
              {settings.pricingNotice}
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="pt-4 border-t border-[#E4E8F0] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={prevStep}
            disabled={step === 0 || submitting}
            className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl border border-[#E4E8F0] text-sm font-semibold text-[#082972] disabled:opacity-40 hover:bg-[#FAFAF7] cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowRight className="w-4 h-4" />
            <span>مرحله قبل</span>
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={nextStep}
              className="inline-flex items-center gap-1.5 px-7 py-3 rounded-xl bg-[#082972] text-white text-sm font-bold hover:bg-[#061D54] cursor-pointer"
            >
              <span>مرحله بعد</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="studio-cta-coral inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? 'در حال ثبت سفارش...' : 'ثبت نهایی درخواست'}</span>
              <Check className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
