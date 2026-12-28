import { useState, type FormEvent } from 'react';
import { Phone, ExternalLink, CheckCircle2, MessageSquare } from 'lucide-react';
import type { SiteSettings } from '../../shared/types.ts';
import { api } from '../api.ts';
import { safeHref, toFaNum } from '../utils/format.ts';
import { StudioPageHero } from '../components/BrandMark.tsx';

interface ContactPageProps {
  settings: SiteSettings;
}

export function ContactPage({ settings }: ContactPageProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const res = await api.sendMessage({ name, phone, subject, body, kind: 'contact', website });
      setSuccess(res.message);
      setName('');
      setPhone('');
      setSubject('');
      setBody('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ارسال پیام ناموفق بود.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <StudioPageHero
        kicker="همراهی مستقیم با والدین و مدارس"
        title="تماس با قهرمانک"
        subtitle={settings.contactIntro}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Direct Channels */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-3xl border border-[#E4E8F0] p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2.5 text-[#082972] font-bold">
              <Phone className="w-5 h-5 text-[#EA5449]" />
              <h2>شماره تماس مستقیم</h2>
            </div>
            <a
              href={`tel:${settings.contactPhone}`}
              className="block text-2xl font-black text-[#082972] hover:text-[#EA5449] transition-colors tabular-nums text-right"
              dir="ltr"
            >
              {toFaNum(settings.contactPhoneDisplay)}
            </a>
            <p className="text-xs text-[#4B5878] leading-6">
              در تلفن همراه، با لمس شماره بالا می‌توانید مستقیماً تماس بگیرید.
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-[#E4E8F0] p-6 sm:p-7 space-y-4">
            <h2 className="font-bold text-[#082972]">شبکه‌ها و پیام‌رسان‌های رسمی</h2>
            <div className="space-y-3">
              {settings.socials.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between py-2.5 border-b border-[#E4E8F0] last:border-0"
                >
                  <span className="text-sm font-semibold text-[#0F1E42]">{s.label}</span>
                  {s.active && s.url ? (
                    <a
                      href={safeHref(s.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[#118A86] hover:text-[#082972] transition-colors"
                    >
                      <span dir="ltr">{s.handle}</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  ) : (
                    <span className="text-xs text-[#4B5878]">به‌زودی</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-3xl border border-[#E4E8F0] p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center gap-2.5 text-[#082972] font-bold">
            <MessageSquare className="w-5 h-5 text-[#1FB4B0]" />
            <h2>ارسال پیام یا درخواست مشاوره</h2>
          </div>

          {success && (
            <div className="rounded-2xl bg-[#10B981]/12 text-[#0B6645] p-4 flex items-start gap-2.5 text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}
          {error && (
            <div className="rounded-2xl bg-[#EA5449]/12 text-[#C93C32] p-4 text-sm">{error}</div>
          )}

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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">نام و نام خانوادگی *</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
                placeholder="مثال: سارا محمدی"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#0F1E42]">شماره تماس *</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm text-right focus:outline-none focus:border-[#082972]"
                placeholder="09123456789"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-[#0F1E42]">موضوع پیام *</span>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm focus:outline-none focus:border-[#082972]"
              placeholder="مشاوره سفارش، همکاری با مدرسه، پیگیری و..."
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-[#0F1E42]">متن پیام *</span>
            <textarea
              required
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-[#E4E8F0] px-4 py-3 text-sm leading-7 focus:outline-none focus:border-[#082972]"
              placeholder="پیام خود را بنویسید..."
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-[#082972] text-white text-sm font-bold hover:bg-[#061D54] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'در حال ارسال...' : 'ارسال پیام'}
          </button>
        </form>
      </div>
      </div>
    </div>
  );
}
