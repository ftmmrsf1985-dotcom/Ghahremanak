import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { Plus, Trash2, Save, Check, Upload, Download } from 'lucide-react';
import {
  ALL_PERMISSIONS,
  type AdminPermission,
  type AuditLog,
  type Category,
  type ContactMessage,
  type FaqItem,
  type PublicUser,
  type SiteSettings,
  type WorldPost,
} from '../../../shared/types.ts';
import { api } from '../../api.ts';
import { PERMISSION_LABELS, formatFaDateTime } from '../../utils/format.ts';

interface ContentUsersManagerProps {
  mode: 'content' | 'socials' | 'messages' | 'users';
  currentUser: PublicUser;
  onPublicDataChanged: () => void;
  onRefreshDashboard: () => void;
}

export function ContentUsersManager({
  mode,
  currentUser,
  onPublicDataChanged,
  onRefreshDashboard,
}: ContentUsersManagerProps) {
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [aboutValuesText, setAboutValuesText] = useState('');
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');
  const [worldPosts, setWorldPosts] = useState<WorldPost[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newPost, setNewPost] = useState({
    title: '',
    categoryId: 'cat-stories',
    excerpt: '',
    body: '',
    coverImage: '',
    ageRange: '۳ تا ۸ سال',
  });

  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [newUser, setNewUser] = useState({
    username: '',
    displayName: '',
    password: '',
    role: 'operator' as 'admin' | 'operator',
    permissions: ['orders', 'messages'] as AdminPermission[],
  });
  const [currPass, setCurrPass] = useState('');
  const [nextPass, setNextPass] = useState('');

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 3000);
  };

  const load = useCallback(async () => {
    setErr('');
    try {
      if (mode === 'content') {
        const [st, fq, wp, cats] = await Promise.all([
          api.adminSettings(),
          api.adminFaqs(),
          api.adminWorld(),
          api.adminCategories().catch(() => [] as Category[]),
        ]);
        setSettings(st);
        setAboutValuesText(st.aboutValues.join('\n'));
        setFaqs(fq);
        setWorldPosts(wp);
        setCategories(cats);
      } else if (mode === 'socials') {
        setSettings(await api.adminSettings());
      } else if (mode === 'messages') {
        setMessages(await api.adminMessages());
      } else if (mode === 'users') {
        const [uList, logs] = await Promise.all([
          api.adminUsers(),
          currentUser.role === 'admin' ? api.adminAuditLogs() : Promise.resolve([]),
        ]);
        setUsers(uList);
        setAuditLogs(logs);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'خطا در دریافت اطلاعات.');
    }
  }, [mode, currentUser.role]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUploadImage = async (e: ChangeEvent<HTMLInputElement>, onUrl: (u: string) => void) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const res = await api.uploadPublicMedia(f);
      onUrl(res.url);
      flash('تصویر بارگذاری شد.');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'خطا در آپلود.');
    } finally {
      e.target.value = '';
    }
  };

  // ==================== CONTENT ====================
  if (mode === 'content' && settings) {
    const saveSiteContent = async () => {
      try {
        await api.saveSettings({
          ...settings,
          aboutValues: aboutValuesText.split('\n').map((s) => s.trim()).filter(Boolean),
        });
        flash('محتوای صفحات با موفقیت ذخیره شد.');
        onPublicDataChanged();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'خطا در ذخیره محتوا.');
      }
    };

    const addFaq = async () => {
      if (!newFaqQ.trim() || !newFaqA.trim()) return;
      try {
        await api.saveFaq(null, { question: newFaqQ, answer: newFaqA, published: true, sortOrder: faqs.length + 1 });
        setNewFaqQ('');
        setNewFaqA('');
        flash('پرسش متداول اضافه شد.');
        await load();
        onPublicDataChanged();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'خطا در افزودن پرسش.');
      }
    };

    const addWorldPost = async () => {
      if (!newPost.title.trim() || !newPost.body.trim()) return;
      try {
        await api.saveWorld(null, { ...newPost, published: true });
        setNewPost({ title: '', categoryId: categories[0]?.id || 'cat-stories', excerpt: '', body: '', coverImage: '', ageRange: '۳ تا ۸ سال' });
        flash('مطلب دنیای قهرمانک منتشر شد.');
        await load();
        onPublicDataChanged();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'خطا در انتشار مطلب.');
      }
    };

    return (
      <div className="space-y-8">
        <h2 className="text-xl font-extrabold text-[#082972]">مدیریت محتوای صفحات، دنیای قهرمانک و پرسش‌ها</h2>
        {msg && <div className="rounded-xl bg-[#10B981]/15 text-[#0B6645] px-4 py-3 text-sm">{msg}</div>}
        {err && <div className="rounded-xl bg-[#EA5449]/12 text-[#C93C32] px-4 py-3 text-sm">{err}</div>}

        {/* Home, About, Contact */}
        <div className="bg-white rounded-2xl border border-[#E4E8F0] p-6 space-y-4">
          <h3 className="font-bold text-[#082972]">تنظیمات صفحه اصلی، درباره ما، تماس و بنر</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-semibold">
              <span>عنوان اصلی (Hero)</span>
              <input
                type="text"
                value={settings.heroTitle}
                onChange={(e) => setSettings({ ...settings, heroTitle: e.target.value })}
                className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm font-normal"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>شماره تماس نمایشی</span>
              <input
                type="text"
                value={settings.contactPhoneDisplay}
                onChange={(e) => setSettings({ ...settings, contactPhoneDisplay: e.target.value })}
                className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm font-normal"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs font-semibold">
            <span>متن معرفی صفحه اول</span>
            <textarea
              rows={2}
              value={settings.heroSubtitle}
              onChange={(e) => setSettings({ ...settings, heroSubtitle: e.target.value })}
              className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm font-normal"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={settings.heroBannerImage}
              onChange={(e) => setSettings({ ...settings, heroBannerImage: e.target.value })}
              dir="ltr"
              placeholder="تصویر اصلی بنر صفحه اول"
              className="flex-1 rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm text-right"
            />
            <label className="px-4 py-2.5 rounded-xl bg-[#FAFAF7] border border-[#E4E8F0] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
              <Upload className="w-4 h-4" />
              <span>آپلود بنر</span>
              <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => handleUploadImage(e, (url) => setSettings({ ...settings, heroBannerImage: url }))} />
            </label>
          </div>
          <label className="block space-y-1 text-xs font-semibold">
            <span>معرفی کوتاه «درباره ما»</span>
            <textarea
              rows={2}
              value={settings.aboutIntro}
              onChange={(e) => setSettings({ ...settings, aboutIntro: e.target.value })}
              className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm font-normal"
            />
          </label>
          <label className="block space-y-1 text-xs font-semibold">
            <span>داستان شکل‌گیری برند</span>
            <textarea
              rows={2}
              value={settings.aboutStory}
              onChange={(e) => setSettings({ ...settings, aboutStory: e.target.value })}
              className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm font-normal"
            />
          </label>
          <label className="block space-y-1 text-xs font-semibold">
            <span>ارزش‌های برند (هر مورد در یک خط)</span>
            <textarea
              rows={3}
              value={aboutValuesText}
              onChange={(e) => setAboutValuesText(e.target.value)}
              className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm font-normal"
            />
          </label>
          <label className="block space-y-1 text-xs font-semibold">
            <span>متن توضیح قیمت</span>
            <textarea
              rows={2}
              value={settings.pricingNotice}
              onChange={(e) => setSettings({ ...settings, pricingNotice: e.target.value })}
              className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm font-normal"
            />
          </label>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={settings.announcementActive}
                onChange={(e) => setSettings({ ...settings, announcementActive: e.target.checked })}
              />
              <span>فعال‌سازی بنر اطلاع‌رسانی بالای سایت</span>
            </label>
            <input
              type="text"
              value={settings.announcementBanner}
              onChange={(e) => setSettings({ ...settings, announcementBanner: e.target.value })}
              placeholder="متن بنر اطلاع‌رسانی..."
              className="flex-1 min-w-[220px] rounded-xl border border-[#E4E8F0] px-3.5 py-2 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={saveSiteContent}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-bold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>ذخیره تنظیمات صفحات</span>
          </button>
        </div>

        {/* World posts */}
        <div className="bg-white rounded-2xl border border-[#E4E8F0] p-6 space-y-4">
          <h3 className="font-bold text-[#082972]">مطالب «دنیای قهرمانک»</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newPost.title}
              onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
              placeholder="عنوان مطلب"
              className="rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
            />
            <select
              value={newPost.categoryId}
              onChange={(e) => setNewPost({ ...newPost, categoryId: e.target.value })}
              className="rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm bg-white"
            >
              {(categories.length > 0 ? categories : [{ id: 'cat-stories', name: 'داستان‌های تصویری' }]).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              type="text"
              value={newPost.excerpt}
              onChange={(e) => setNewPost({ ...newPost, excerpt: e.target.value })}
              placeholder="خلاصه کوتاه"
              className="rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={newPost.coverImage}
                onChange={(e) => setNewPost({ ...newPost, coverImage: e.target.value })}
                placeholder="آدرس تصویر کاور"
                dir="ltr"
                className="flex-1 rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm text-right"
              />
              <label className="px-3 py-2.5 rounded-xl bg-[#FAFAF7] border border-[#E4E8F0] text-xs font-semibold cursor-pointer whitespace-nowrap">
                آپلود
                <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => handleUploadImage(e, (url) => setNewPost({ ...newPost, coverImage: url }))} />
              </label>
            </div>
          </div>
          <textarea
            rows={3}
            value={newPost.body}
            onChange={(e) => setNewPost({ ...newPost, body: e.target.value })}
            placeholder="متن کامل مطلب..."
            className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
          />
          <button
            type="button"
            onClick={addWorldPost}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1FB4B0] text-white text-sm font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>انتشار مطلب جدید</span>
          </button>

          <div className="divide-y divide-[#E4E8F0] pt-2">
            {worldPosts.map((w) => (
              <div key={w.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-[#0F1E42]">{w.title}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await api.deleteWorld(w.id);
                    await load();
                    onPublicDataChanged();
                  }}
                  className="p-1.5 text-[#EA5449] hover:bg-[#EA5449]/10 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* FAQs */}
        <div className="bg-white rounded-2xl border border-[#E4E8F0] p-6 space-y-4">
          <h3 className="font-bold text-[#082972]">پرسش‌های پرتکرار</h3>
          <div className="space-y-3">
            <input
              type="text"
              value={newFaqQ}
              onChange={(e) => setNewFaqQ(e.target.value)}
              placeholder="متن پرسش جدید"
              className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              value={newFaqA}
              onChange={(e) => setNewFaqA(e.target.value)}
              placeholder="پاسخ..."
              className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={addFaq}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#082972] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن پرسش</span>
            </button>
          </div>
          <div className="divide-y divide-[#E4E8F0] pt-2">
            {faqs.map((f) => (
              <div key={f.id} className="py-3 flex items-start justify-between gap-3 text-sm">
                <div>
                  <div className="font-semibold text-[#082972]">{f.question}</div>
                  <div className="text-xs text-[#4B5878] mt-1">{f.answer}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api.deleteFaq(f.id);
                    await load();
                    onPublicDataChanged();
                  }}
                  className="p-1.5 text-[#EA5449] hover:bg-[#EA5449]/10 rounded-lg shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== SOCIALS ====================
  if (mode === 'socials' && settings) {
    const saveSocials = async () => {
      try {
        await api.saveSettings({ socials: settings.socials });
        flash('تنظیمات شبکه‌های اجتماعی ذخیره شد.');
        onPublicDataChanged();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'خطا در ذخیره شبکه‌ها.');
      }
    };

    return (
      <div className="space-y-6">
        <h2 className="text-xl font-extrabold text-[#082972]">مدیریت شبکه‌های اجتماعی</h2>
        {msg && <div className="rounded-xl bg-[#10B981]/15 text-[#0B6645] px-4 py-3 text-sm">{msg}</div>}
        {err && <div className="rounded-xl bg-[#EA5449]/12 text-[#C93C32] px-4 py-3 text-sm">{err}</div>}
        <div className="bg-white rounded-2xl border border-[#E4E8F0] p-6 space-y-5">
          {settings.socials.map((s, idx) => (
            <div key={s.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pb-4 border-b border-[#E4E8F0] last:border-0 last:pb-0">
              <div className="sm:col-span-2 font-bold text-sm text-[#082972]">{s.label}</div>
              <input
                type="text"
                value={s.handle}
                onChange={(e) => {
                  const next = [...settings.socials];
                  next[idx] = { ...s, handle: e.target.value };
                  setSettings({ ...settings, socials: next });
                }}
                placeholder="شناسه (مثال: @Ghahremanak)"
                dir="ltr"
                className="sm:col-span-3 rounded-xl border border-[#E4E8F0] px-3 py-2 text-sm text-right"
              />
              <input
                type="url"
                value={s.url}
                onChange={(e) => {
                  const next = [...settings.socials];
                  next[idx] = { ...s, url: e.target.value };
                  setSettings({ ...settings, socials: next });
                }}
                placeholder="https://..."
                dir="ltr"
                className="sm:col-span-5 rounded-xl border border-[#E4E8F0] px-3 py-2 text-sm text-right"
              />
              <label className="sm:col-span-2 flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={s.active}
                  onChange={(e) => {
                    const next = [...settings.socials];
                    next[idx] = { ...s, active: e.target.checked };
                    setSettings({ ...settings, socials: next });
                  }}
                />
                <span>{s.active ? 'فعال' : 'به‌زودی'}</span>
              </label>
            </div>
          ))}
          <button
            type="button"
            onClick={saveSocials}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-bold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>ذخیره لینک‌های اجتماعی</span>
          </button>
        </div>
      </div>
    );
  }

  // ==================== MESSAGES ====================
  if (mode === 'messages') {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-extrabold text-[#082972]">پیام‌های دریافتی و درخواست‌های حذف اطلاعات</h2>
        {err && <div className="rounded-xl bg-[#EA5449]/12 text-[#C93C32] px-4 py-3 text-sm">{err}</div>}
        {messages.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E4E8F0] p-10 text-center text-sm text-[#4B5878]">
            هنوز پیامی دریافت نشده است.
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`bg-white rounded-2xl border p-5 space-y-2.5 ${
                  m.read ? 'border-[#E4E8F0]' : 'border-[#F6B022]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-bold text-[#082972]">{m.subject}</span>
                    {m.kind === 'deletion_request' && (
                      <span className="text-xs font-bold text-[#C93C32]">(درخواست حذف حریم خصوصی)</span>
                    )}
                    {!m.read && <span className="text-xs font-semibold text-[#B57400]">· جدید</span>}
                  </div>
                  <span className="text-xs text-[#4B5878] tabular-nums">{formatFaDateTime(m.createdAt)}</span>
                </div>
                <div className="text-xs text-[#4B5878]">
                  از طرف: <strong className="text-[#0F1E42]">{m.name}</strong> · تماس: <span dir="ltr">{m.phone}</span>
                  {m.trackingCode ? ` · کد پیگیری: ${m.trackingCode}` : ''}
                </div>
                <p className="text-sm text-[#0F1E42]/85 leading-7 whitespace-pre-line">{m.body}</p>
                <div className="flex items-center gap-3 pt-1">
                  {!m.read && (
                    <button
                      type="button"
                      onClick={async () => {
                        await api.markMessageRead(m.id, true);
                        await load();
                        onRefreshDashboard();
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#118A86] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>علامت‌گذاری به‌عنوان خوانده‌شده</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteMessage(m.id);
                      await load();
                      onRefreshDashboard();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA5449] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ==================== USERS & AUDIT LOGS ====================
  const handleCreateUser = async () => {
    setErr('');
    try {
      await api.createUser(newUser);
      setNewUser({ username: '', displayName: '', password: '', role: 'operator', permissions: ['orders', 'messages'] });
      flash('کاربر جدید با موفقیت ایجاد شد.');
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'خطا در ایجاد کاربر.');
    }
  };

  const handleChangePassword = async () => {
    setErr('');
    try {
      const res = await api.changePassword(currPass, nextPass);
      setCurrPass('');
      setNextPass('');
      flash(res.message);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'خطا در تغییر رمز عبور.');
    }
  };

  const handleDownloadBackup = async () => {
    try {
      const blob = await api.downloadBackupJson();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ghahremanak-backup.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'خطا در دانلود پشتیبان.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-[#082972]">مدیریت کاربران، امنیت و پشتیبان‌گیری</h2>
        {currentUser.role === 'admin' && (
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E4E8F0] text-sm font-semibold text-[#082972] hover:bg-[#FAFAF7] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>دریافت فایل پشتیبان (JSON)</span>
          </button>
        )}
      </div>

      {msg && <div className="rounded-xl bg-[#10B981]/15 text-[#0B6645] px-4 py-3 text-sm">{msg}</div>}
      {err && <div className="rounded-xl bg-[#EA5449]/12 text-[#C93C32] px-4 py-3 text-sm">{err}</div>}

      {/* Change own password */}
      <div className="bg-white rounded-2xl border border-[#E4E8F0] p-6 space-y-4">
        <h3 className="font-bold text-[#082972]">تغییر رمز عبور حساب من ({currentUser.username})</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="password"
            value={currPass}
            onChange={(e) => setCurrPass(e.target.value)}
            placeholder="رمز عبور فعلی"
            className="rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            value={nextPass}
            onChange={(e) => setNextPass(e.target.value)}
            placeholder="رمز عبور جدید (حداقل ۸ کاراکتر)"
            className="rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
          />
          <button
            type="button"
            onClick={handleChangePassword}
            className="px-5 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-bold cursor-pointer"
          >
            تغییر رمز
          </button>
        </div>
      </div>

      {/* Add user */}
      <div className="bg-white rounded-2xl border border-[#E4E8F0] p-6 space-y-4">
        <h3 className="font-bold text-[#082972]">افزودن مدیر یا اپراتور جدید</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            value={newUser.username}
            onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
            placeholder="نام کاربری انگلیسی"
            dir="ltr"
            className="rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm text-right"
          />
          <input
            type="text"
            value={newUser.displayName}
            onChange={(e) => setNewUser({ ...newUser, displayName: e.target.value })}
            placeholder="نام نمایشی فارسی"
            className="rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            value={newUser.password}
            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            placeholder="رمز عبور (حداقل ۸ کاراکتر)"
            className="rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
          />
          <select
            value={newUser.role}
            onChange={(e) => setNewUser({ ...newUser, role: e.target.value as 'admin' | 'operator' })}
            className="rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm bg-white"
          >
            <option value="operator">اپراتور (دسترسی محدود)</option>
            <option value="admin">مدیر اصلی (دسترسی کامل)</option>
          </select>
        </div>

        {newUser.role === 'operator' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
            {ALL_PERMISSIONS.map((perm) => {
              const checked = newUser.permissions.includes(perm);
              return (
                <label key={perm} className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setNewUser({
                        ...newUser,
                        permissions: e.target.checked
                          ? [...newUser.permissions, perm]
                          : newUser.permissions.filter((x) => x !== perm),
                      })
                    }
                  />
                  <span>{PERMISSION_LABELS[perm]}</span>
                </label>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={handleCreateUser}
          className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#1FB4B0] text-white text-sm font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>ایجاد کاربر</span>
        </button>
      </div>

      {/* Existing users */}
      <div className="bg-white rounded-2xl border border-[#E4E8F0] overflow-hidden">
        <div className="divide-y divide-[#E4E8F0]">
          {users.map((u) => (
            <div key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div>
                <div className="font-bold text-[#082972]">
                  {u.displayName} <span className="text-xs font-normal text-[#4B5878]" dir="ltr">({u.username})</span>
                </div>
                <div className="text-xs text-[#4B5878]">
                  نقش: {u.role === 'admin' ? 'مدیر اصلی' : 'اپراتور'} · وضعیت: {u.active ? 'فعال' : 'غیرفعال'}
                </div>
              </div>
              {u.id !== currentUser.id && (
                <button
                  type="button"
                  onClick={async () => {
                    await api.updateUser(u.id, { active: !u.active });
                    await load();
                  }}
                  className="px-3.5 py-1.5 rounded-lg border border-[#E4E8F0] text-xs font-semibold cursor-pointer"
                >
                  {u.active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Audit logs */}
      {auditLogs.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#E4E8F0] p-5 space-y-3">
          <h3 className="font-bold text-sm text-[#082972]">گزارش فعالیت‌های مهم مدیریتی</h3>
          <div className="divide-y divide-[#E4E8F0] text-xs max-h-72 overflow-y-auto">
            {auditLogs.slice(0, 40).map((log) => (
              <div key={log.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                <span>
                  <strong className="text-[#082972]">{log.actorName}</strong> · {log.summary}
                </span>
                <span className="text-[#4B5878] tabular-nums">{formatFaDateTime(log.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
