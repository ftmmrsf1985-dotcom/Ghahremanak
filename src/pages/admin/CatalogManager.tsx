import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { Plus, Trash2, Upload, Edit3, Save, X, Info } from 'lucide-react';
import type { Category, Product, ShowcaseItem, VideoItem } from '../../../shared/types.ts';
import { api } from '../../api.ts';
import { SafeImage } from '../../components/BrandMark.tsx';
import { toFaNum } from '../../utils/format.ts';

interface CatalogManagerProps {
  mode: 'products' | 'showcase' | 'videos';
  onPublicDataChanged: () => void;
}

export function CatalogManager({ mode, onPublicDataChanged }: CatalogManagerProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showcase, setShowcase] = useState<ShowcaseItem[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [uploading, setUploading] = useState(false);

  // Product editor
  const [editingProd, setEditingProd] = useState<Partial<Product> | null>(null);
  const [prodFeaturesText, setProdFeaturesText] = useState('');

  // Showcase editor
  const [editingShow, setEditingShow] = useState<Partial<ShowcaseItem> | null>(null);
  const [newCatName, setNewCatName] = useState('');

  // Video creator
  const [vidTitle, setVidTitle] = useState('');
  const [vidDesc, setVidDesc] = useState('');
  const [vidCover, setVidCover] = useState('');
  const [vidSource, setVidSource] = useState<'external_link' | 'uploaded'>('external_link');
  const [vidUrl, setVidUrl] = useState('');
  const [vidDuration, setVidDuration] = useState('');

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 3000);
  };

  const load = useCallback(async () => {
    setErr('');
    try {
      if (mode === 'products') {
        setProducts(await api.adminProducts());
      } else if (mode === 'showcase') {
        const [sc, cats] = await Promise.all([api.adminShowcase(), api.adminCategories()]);
        setShowcase(sc);
        setCategories(cats);
      } else {
        setVideos(await api.adminVideos());
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'خطا در دریافت اطلاعات.');
    }
  }, [mode]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUploadFile = async (
    e: ChangeEvent<HTMLInputElement>,
    onDone: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr('');
    try {
      const res = await api.uploadPublicMedia(file);
      onDone(res.url);
      flash('فایل با موفقیت بارگذاری شد.');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'خطا در بارگذاری فایل.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  // ==================== PRODUCTS ====================
  if (mode === 'products') {
    const saveProd = async () => {
      if (!editingProd?.title || !editingProd.shortDescription || !editingProd.description) {
        setErr('عنوان، توضیح کوتاه و توضیحات کامل الزامی هستند.');
        return;
      }
      try {
        await api.saveProduct(editingProd.id || null, {
          ...editingProd,
          features: prodFeaturesText.split('\n').map((s) => s.trim()).filter(Boolean),
          sortOrder: Number(editingProd.sortOrder || 10),
        });
        setEditingProd(null);
        flash('محصول با موفقیت ذخیره شد.');
        await load();
        onPublicDataChanged();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'خطا در ذخیره محصول.');
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-extrabold text-[#082972]">مدیریت محصولات</h2>
          <button
            type="button"
            onClick={() => {
              setEditingProd({
                title: '',
                shortDescription: '',
                description: '',
                productionProcess: '',
                imageUrl: '',
                requiresScenes: false,
                active: true,
                sortOrder: products.length + 1,
              });
              setProdFeaturesText('');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن محصول</span>
          </button>
        </div>

        {msg && <div className="rounded-xl bg-[#10B981]/15 text-[#0B6645] px-4 py-3 text-sm">{msg}</div>}
        {err && <div className="rounded-xl bg-[#EA5449]/12 text-[#C93C32] px-4 py-3 text-sm">{err}</div>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {products.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-[#E4E8F0] overflow-hidden flex flex-col">
              <div className="aspect-[16/10] bg-[#FAFAF7]">
                <SafeImage src={p.imageUrl} alt={p.title} className="w-full h-full object-cover object-top" />
              </div>
              <div className="p-4 flex-1 flex flex-col gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-[#082972]">{p.title}</h3>
                    <span className="text-xs text-[#4B5878]">{p.active ? 'فعال' : 'غیرفعال'}</span>
                  </div>
                  <p className="text-xs text-[#4B5878] mt-1 leading-6">{p.shortDescription}</p>
                </div>
                <div className="mt-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProd(p);
                      setProdFeaturesText(p.features.join('\n'));
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg border border-[#E4E8F0] text-xs font-semibold text-[#082972] hover:bg-[#FAFAF7] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>ویرایش</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteProduct(p.id);
                      await load();
                      onPublicDataChanged();
                    }}
                    className="p-2 rounded-lg text-[#EA5449] hover:bg-[#EA5449]/10 cursor-pointer"
                    aria-label="حذف محصول"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {editingProd && (
          <div className="fixed inset-0 z-50 bg-[#082972]/40 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-[#082972]">
                  {editingProd.id ? 'ویرایش محصول' : 'افزودن محصول جدید'}
                </h3>
                <button type="button" onClick={() => setEditingProd(null)} className="cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <input
                type="text"
                value={editingProd.title || ''}
                onChange={(e) => setEditingProd({ ...editingProd, title: e.target.value })}
                placeholder="عنوان محصول"
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
              />
              <input
                type="text"
                value={editingProd.shortDescription || ''}
                onChange={(e) => setEditingProd({ ...editingProd, shortDescription: e.target.value })}
                placeholder="توضیح کوتاه"
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
              />
              <textarea
                rows={3}
                value={editingProd.description || ''}
                onChange={(e) => setEditingProd({ ...editingProd, description: e.target.value })}
                placeholder="توضیحات کامل"
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
              />
              <textarea
                rows={3}
                value={prodFeaturesText}
                onChange={(e) => setProdFeaturesText(e.target.value)}
                placeholder="هر ویژگی در یک خط..."
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
              />
              <textarea
                rows={2}
                value={editingProd.productionProcess || ''}
                onChange={(e) => setEditingProd({ ...editingProd, productionProcess: e.target.value })}
                placeholder="نحوه تولید"
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
              />
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={editingProd.imageUrl || ''}
                  onChange={(e) => setEditingProd({ ...editingProd, imageUrl: e.target.value })}
                  placeholder="آدرس تصویر محصول"
                  dir="ltr"
                  className="flex-1 rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm text-right"
                />
                <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FAFAF7] border border-[#E4E8F0] text-xs font-semibold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{uploading ? '...' : 'آپلود تصویر'}</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(e) => handleUploadFile(e, (url) => setEditingProd({ ...editingProd, imageUrl: url }))}
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-5 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProd.active)}
                    onChange={(e) => setEditingProd({ ...editingProd, active: e.target.checked })}
                  />
                  <span>فعال</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProd.requiresScenes)}
                    onChange={(e) => setEditingProd({ ...editingProd, requiresScenes: e.target.checked })}
                  />
                  <span>نمایش فیلد تعداد سکانس و مدت</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={saveProd}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-bold cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== SHOWCASE & CATEGORIES ====================
  if (mode === 'showcase') {
    const addCategory = async () => {
      if (!newCatName.trim()) return;
      try {
        await api.saveCategory(null, { name: newCatName.trim(), scope: 'both', sortOrder: categories.length + 1 });
        setNewCatName('');
        flash('دسته‌بندی جدید اضافه شد.');
        await load();
        onPublicDataChanged();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'خطا در افزودن دسته‌بندی.');
      }
    };

    const saveShow = async () => {
      if (!editingShow?.title || !editingShow.categoryId || !editingShow.contentType) {
        setErr('عنوان، نوع محتوا و دسته‌بندی الزامی هستند.');
        return;
      }
      try {
        await api.saveShowcase(editingShow.id || null, {
          ...editingShow,
          sortOrder: Number(editingShow.sortOrder || 10),
          pageCount: Number(editingShow.pageCount || 0),
        });
        setEditingShow(null);
        flash('نمونه‌کار با موفقیت ذخیره شد.');
        await load();
        onPublicDataChanged();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'خطا در ذخیره نمونه‌کار.');
      }
    };

    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-extrabold text-[#082972]">مدیریت تماشاخانه و دسته‌بندی‌ها</h2>
          <button
            type="button"
            onClick={() =>
              setEditingShow({
                title: '',
                categoryId: categories[0]?.id || '',
                contentType: 'animation',
                coverImage: '',
                summary: '',
                description: '',
                moralLesson: '',
                ageRange: '',
                videoUrl: '',
                pdfUrl: '',
                published: true,
                sortOrder: showcase.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن نمونه‌کار</span>
          </button>
        </div>

        {msg && <div className="rounded-xl bg-[#10B981]/15 text-[#0B6645] px-4 py-3 text-sm">{msg}</div>}
        {err && <div className="rounded-xl bg-[#EA5449]/12 text-[#C93C32] px-4 py-3 text-sm">{err}</div>}

        {/* Categories bar */}
        <div className="bg-white rounded-2xl border border-[#E4E8F0] p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#082972]">دسته‌بندی‌های قابل تغییر</h3>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <div key={c.id} className="inline-flex items-center gap-2 bg-[#FAFAF7] border border-[#E4E8F0] rounded-lg px-3 py-1.5 text-xs">
                <span>{c.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await api.deleteCategory(c.id);
                    await load();
                    onPublicDataChanged();
                  }}
                  className="text-[#EA5449] cursor-pointer"
                  aria-label="حذف دسته‌بندی"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2 max-w-md pt-1">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="نام دسته‌بندی جدید..."
              className="flex-1 rounded-xl border border-[#E4E8F0] px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              onClick={addCategory}
              className="px-4 py-2 rounded-xl bg-[#1FB4B0] text-white text-xs font-bold cursor-pointer"
            >
              افزودن
            </button>
          </div>
        </div>

        {/* Showcase cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {showcase.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl border border-[#E4E8F0] overflow-hidden flex flex-col">
              <div className="aspect-[16/10] bg-[#FAFAF7]">
                <SafeImage src={item.coverImage} alt={item.title} className="w-full h-full object-cover object-top" />
              </div>
              <div className="p-4 flex-1 flex flex-col gap-3">
                <div className="text-xs text-[#4B5878]">
                  {item.contentType === 'animation' ? 'انیمیشن' : 'PDF تصویری'} · {item.published ? 'منتشرشده' : 'پیش‌نویس'} · ترتیب {toFaNum(item.sortOrder)}
                </div>
                <h3 className="font-bold text-[#082972]">{item.title}</h3>
                <div className="mt-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingShow(item)}
                    className="flex-1 py-2 rounded-lg border border-[#E4E8F0] text-xs font-semibold text-[#082972] cursor-pointer"
                  >
                    ویرایش
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteShowcase(item.id);
                      await load();
                      onPublicDataChanged();
                    }}
                    className="p-2 rounded-lg text-[#EA5449] hover:bg-[#EA5449]/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {editingShow && (
          <div className="fixed inset-0 z-50 bg-[#082972]/40 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-[#082972]">{editingShow.id ? 'ویرایش نمونه‌کار' : 'افزودن نمونه‌کار'}</h3>
                <button type="button" onClick={() => setEditingShow(null)} className="cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={editingShow.title || ''}
                  onChange={(e) => setEditingShow({ ...editingShow, title: e.target.value })}
                  placeholder="عنوان اثر"
                  className="rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
                />
                <select
                  value={editingShow.categoryId || ''}
                  onChange={(e) => setEditingShow({ ...editingShow, categoryId: e.target.value })}
                  className="rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm bg-white"
                >
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select
                  value={editingShow.contentType || 'animation'}
                  onChange={(e) => setEditingShow({ ...editingShow, contentType: e.target.value as 'animation' | 'pdf' })}
                  className="rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm bg-white"
                >
                  <option value="animation">انیمیشن</option>
                  <option value="pdf">PDF تصویری</option>
                </select>
                <input
                  type="number"
                  value={editingShow.sortOrder ?? 1}
                  onChange={(e) => setEditingShow({ ...editingShow, sortOrder: Number(e.target.value) })}
                  placeholder="ترتیب نمایش"
                  className="rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
                />
              </div>
              <input
                type="text"
                value={editingShow.summary || ''}
                onChange={(e) => setEditingShow({ ...editingShow, summary: e.target.value })}
                placeholder="خلاصه کوتاه"
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
              />
              <textarea
                rows={3}
                value={editingShow.description || ''}
                onChange={(e) => setEditingShow({ ...editingShow, description: e.target.value })}
                placeholder="توضیحات کامل"
                className="w-full rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
              />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={editingShow.coverImage || ''}
                  onChange={(e) => setEditingShow({ ...editingShow, coverImage: e.target.value })}
                  placeholder="آدرس تصویر کاور"
                  dir="ltr"
                  className="flex-1 rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm text-right"
                />
                <label className="px-4 py-2.5 rounded-xl bg-[#FAFAF7] border border-[#E4E8F0] text-xs font-semibold cursor-pointer">
                  آپلود کاور
                  <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => handleUploadFile(e, (url) => setEditingShow({ ...editingShow, coverImage: url }))} />
                </label>
              </div>
              {editingShow.contentType === 'animation' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={editingShow.videoUrl || ''}
                    onChange={(e) => setEditingShow({ ...editingShow, videoUrl: e.target.value })}
                    placeholder="لینک ویدئو (MP4 یا آدرس معتبر)"
                    dir="ltr"
                    className="flex-1 rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm text-right"
                  />
                  <label className="px-4 py-2.5 rounded-xl bg-[#FAFAF7] border border-[#E4E8F0] text-xs font-semibold cursor-pointer">
                    آپلود MP4
                    <input type="file" accept=".mp4" className="hidden" onChange={(e) => handleUploadFile(e, (url) => setEditingShow({ ...editingShow, videoUrl: url }))} />
                  </label>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={editingShow.pdfUrl || ''}
                    onChange={(e) => setEditingShow({ ...editingShow, pdfUrl: e.target.value })}
                    placeholder="آدرس فایل PDF"
                    dir="ltr"
                    className="flex-1 rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm text-right"
                  />
                  <label className="px-4 py-2.5 rounded-xl bg-[#FAFAF7] border border-[#E4E8F0] text-xs font-semibold cursor-pointer">
                    آپلود PDF
                    <input type="file" accept=".pdf" className="hidden" onChange={(e) => handleUploadFile(e, (url) => setEditingShow({ ...editingShow, pdfUrl: url }))} />
                  </label>
                </div>
              )}
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingShow.published)}
                  onChange={(e) => setEditingShow({ ...editingShow, published: e.target.checked })}
                />
                <span>منتشر شود (رایگان در تماشاخانه)</span>
              </label>
              <div className="flex justify-end">
                <button type="button" onClick={saveShow} className="px-6 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-bold cursor-pointer">
                  ذخیره نمونه‌کار
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== VIDEOS ====================
  const handleCreateVideo = async () => {
    if (!vidTitle.trim() || !vidUrl.trim()) {
      setErr('عنوان و آدرس ویدئو الزامی هستند.');
      return;
    }
    try {
      await api.createVideo({
        title: vidTitle,
        description: vidDesc,
        coverImage: vidCover,
        sourceType: vidSource,
        videoUrl: vidUrl,
        durationLabel: vidDuration,
        published: true,
      });
      setVidTitle('');
      setVidDesc('');
      setVidCover('');
      setVidUrl('');
      setVidDuration('');
      flash('ویدئو با موفقیت ثبت شد.');
      await load();
      onPublicDataChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'خطا در ثبت ویدئو.');
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-extrabold text-[#082972]">مدیریت ویدئوها</h2>

      <div className="rounded-2xl bg-[#F6B022]/12 p-4 flex items-start gap-2.5 text-xs sm:text-sm text-[#0F1E42] leading-7">
        <Info className="w-5 h-5 text-[#B57400] shrink-0 mt-0.5" />
        <p>
          در میزبانی فعلی حداکثر حجم آپلود مستقیم ویدئو ۲۵ مگابایت است. برای کاهش مصرف پهنای باند و فضای ذخیره‌سازی رایگان، توصیه می‌شود ویدئوهای حجیم را از طریق لینک مستقیم (آپارات یا فضای ابری) ثبت کنید.
        </p>
      </div>

      {msg && <div className="rounded-xl bg-[#10B981]/15 text-[#0B6645] px-4 py-3 text-sm">{msg}</div>}
      {err && <div className="rounded-xl bg-[#EA5449]/12 text-[#C93C32] px-4 py-3 text-sm">{err}</div>}

      <div className="bg-white rounded-2xl border border-[#E4E8F0] p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#082972]">افزودن ویدئو جدید</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={vidTitle}
            onChange={(e) => setVidTitle(e.target.value)}
            placeholder="عنوان ویدئو"
            className="rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
          />
          <select
            value={vidSource}
            onChange={(e) => setVidSource(e.target.value as 'external_link' | 'uploaded')}
            className="rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm bg-white"
          >
            <option value="external_link">ثبت لینک ویدئو</option>
            <option value="uploaded">بارگذاری مستقیم MP4 (تا ۲۵MB)</option>
          </select>
          <input
            type="text"
            value={vidDuration}
            onChange={(e) => setVidDuration(e.target.value)}
            placeholder="مدت زمان (مثال: ۰۱:۳۰)"
            className="rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={vidCover}
              onChange={(e) => setVidCover(e.target.value)}
              placeholder="آدرس تصویر کاور"
              dir="ltr"
              className="flex-1 rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm text-right"
            />
            <label className="px-3 py-2.5 rounded-xl bg-[#FAFAF7] border border-[#E4E8F0] text-xs font-semibold cursor-pointer whitespace-nowrap">
              کاور
              <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => handleUploadFile(e, setVidCover)} />
            </label>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={vidUrl}
            onChange={(e) => setVidUrl(e.target.value)}
            placeholder="https://... یا آدرس فایل آپلودشده"
            dir="ltr"
            className="flex-1 rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm text-right"
          />
          {vidSource === 'uploaded' && (
            <label className="px-4 py-2.5 rounded-xl bg-[#FAFAF7] border border-[#E4E8F0] text-xs font-semibold cursor-pointer">
              {uploading ? 'در حال آپلود...' : 'انتخاب فایل MP4'}
              <input type="file" accept=".mp4" className="hidden" onChange={(e) => handleUploadFile(e, setVidUrl)} />
            </label>
          )}
        </div>
        <textarea
          rows={2}
          value={vidDesc}
          onChange={(e) => setVidDesc(e.target.value)}
          placeholder="توضیحات ویدئو"
          className="w-full rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm"
        />
        <button
          type="button"
          onClick={handleCreateVideo}
          className="px-6 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-bold cursor-pointer"
        >
          ثبت ویدئو
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {videos.map((v) => (
          <div key={v.id} className="bg-white rounded-2xl border border-[#E4E8F0] p-4 flex gap-4 items-center">
            <SafeImage src={v.coverImage} alt={v.title} className="w-24 h-16 rounded-xl object-cover shrink-0 bg-[#FAFAF7]" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="font-bold text-sm text-[#082972] truncate">{v.title}</div>
              <div className="text-xs text-[#4B5878]">
                {v.sourceType === 'uploaded' ? 'فایل مستقیم' : 'لینک خارجی'} · {v.durationLabel || '—'}
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await api.deleteVideo(v.id);
                await load();
                onPublicDataChanged();
              }}
              className="p-2 text-[#EA5449] hover:bg-[#EA5449]/10 rounded-lg cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
