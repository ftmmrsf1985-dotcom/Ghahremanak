import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Download,
  Trash2,
  Eye,
  X,
  FileText,
  Image as ImageIcon,
  Save,
  ShieldCheck,
} from 'lucide-react';
import {
  ORDER_STATUS_META,
  type OrderRecord,
  type OrderStatus,
  type OrderStatusHistoryItem,
} from '../../../shared/types.ts';
import { api } from '../../api.ts';
import {
  CONTACT_METHOD_LABELS,
  formatBytes,
  formatFaDateTime,
  toFaNum,
} from '../../utils/format.ts';

interface OrdersManagerProps {
  onRefreshDashboard: () => void;
}

const ALL_STATUSES = Object.keys(ORDER_STATUS_META) as OrderStatus[];

export function OrdersManager({ onRefreshDashboard }: OrdersManagerProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Selected order state
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [history, setHistory] = useState<OrderStatusHistoryItem[]>([]);
  const [editStatus, setEditStatus] = useState<OrderStatus>('submitted');
  const [proposedPrice, setProposedPrice] = useState('');
  const [priceDescription, setPriceDescription] = useState('');
  const [priceVisible, setPriceVisible] = useState(false);
  const [internalNotes, setInternalNotes] = useState('');
  const [coordinationResult, setCoordinationResult] = useState('');
  const [importantDates, setImportantDates] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [publicVisibleNote, setPublicVisibleNote] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<{ url: string; mime: string; name: string } | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getOrders(q, statusFilter);
      setOrders(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دریافت سفارش‌ها.');
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const openOrder = async (orderId: string) => {
    setError('');
    try {
      const res = await api.getOrderDetail(orderId);
      setSelectedOrder(res.order);
      setHistory(res.history);
      setEditStatus(res.order.status);
      setProposedPrice(res.order.proposedPrice || '');
      setPriceDescription(res.order.priceDescription || '');
      setPriceVisible(Boolean(res.order.priceVisibleToCustomer));
      setInternalNotes(res.order.internalNotes || '');
      setCoordinationResult(res.order.coordinationResult || '');
      setImportantDates(res.order.importantDates || '');
      setStatusNote('');
      setPublicVisibleNote(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دریافت جزئیات سفارش.');
    }
  };

  const handleSave = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    setError('');
    try {
      await api.updateOrder(selectedOrder.id, {
        status: editStatus,
        proposedPrice,
        priceDescription,
        priceVisibleToCustomer: priceVisible,
        internalNotes,
        coordinationResult,
        importantDates,
        statusNote,
        publicVisibleNote,
      });
      showToast('تغییرات سفارش با موفقیت ذخیره شد.');
      await openOrder(selectedOrder.id);
      await loadOrders();
      onRefreshDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ذخیره تغییرات.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async (id: string) => {
    try {
      await api.deleteOrder(id);
      setConfirmDeleteId(null);
      if (selectedOrder?.id === id) setSelectedOrder(null);
      showToast('سفارش و تمام فایل‌های خصوصی آن به‌صورت دائمی حذف شدند.');
      await loadOrders();
      onRefreshDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در حذف سفارش.');
    }
  };

  const handleOpenPrivateFile = async (orderId: string, fileId: string, mime: string, name: string) => {
    try {
      const res = await api.getPrivateFileToken(orderId, fileId);
      setPreviewFile({ url: res.url, mime, name });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت لینک موقت فایل ناموفق بود.');
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await api.downloadOrdersCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ghahremanak-orders.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در خروجی CSV.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-extrabold text-[#082972]">مدیریت سفارش‌ها</h2>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E4E8F0] text-sm font-semibold text-[#082972] hover:bg-[#FAFAF7] cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>خروجی اکسل (CSV)</span>
        </button>
      </div>

      {toast && (
        <div className="rounded-xl bg-[#10B981]/15 text-[#0B6645] px-4 py-3 text-sm font-medium">
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-[#EA5449]/12 text-[#C93C32] px-4 py-3 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-[#E4E8F0] p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#4B5878] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جست‌وجو بر اساس کد پیگیری، نام والد، کودک یا شماره..."
            className="w-full rounded-xl border border-[#E4E8F0] pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:border-[#082972]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#E4E8F0] px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-[#082972]"
        >
          <option value="all">همه وضعیت‌ها</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_META[st].label}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#E4E8F0] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#4B5878]">در حال بارگذاری سفارش‌ها...</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#4B5878]">
            سفارشی با این فیلتر یافت نشد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-[#FAFAF7] border-b border-[#E4E8F0] text-xs text-[#4B5878]">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">کد پیگیری</th>
                  <th className="py-3.5 px-4 font-semibold">محصول</th>
                  <th className="py-3.5 px-4 font-semibold">والد / کودک</th>
                  <th className="py-3.5 px-4 font-semibold">تماس</th>
                  <th className="py-3.5 px-4 font-semibold">وضعیت</th>
                  <th className="py-3.5 px-4 font-semibold">تاریخ ثبت</th>
                  <th className="py-3.5 px-4 font-semibold">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E8F0]">
                {orders.map((o) => {
                  const meta = ORDER_STATUS_META[o.status];
                  return (
                    <tr key={o.id} className="hover:bg-[#FAFAF7]/70">
                      <td className="py-3.5 px-4 font-bold text-[#082972] tabular-nums" dir="ltr">
                        {o.trackingCode}
                      </td>
                      <td className="py-3.5 px-4">{o.productTitle}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#0F1E42]">{o.parentName}</div>
                        <div className="text-xs text-[#4B5878]">کودک: {o.childName} ({toFaNum(o.childAge)})</div>
                      </td>
                      <td className="py-3.5 px-4 tabular-nums" dir="ltr">{o.phone}</td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold ${meta.colorClass}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4B5878] tabular-nums whitespace-nowrap">
                        {formatFaDateTime(o.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openOrder(o.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#082972] text-white text-xs font-semibold hover:bg-[#061D54] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>جزئیات</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(o.id)}
                            className="p-1.5 rounded-lg text-[#EA5449] hover:bg-[#EA5449]/10 cursor-pointer"
                            aria-label="حذف کامل سفارش"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-[#082972]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-extrabold text-[#082972]">حذف دائمی سفارش و فایل‌های خصوصی</h3>
            <p className="text-sm text-[#4B5878] leading-7">
              آیا مطمئن هستید؟ این عملیات سفارش، تاریخچه آن و تمامی تصاویر و فایل‌های خصوصی مرتبط را به‌صورت کامل و غیرقابل بازگشت حذف می‌کند.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-xl border border-[#E4E8F0] text-sm font-semibold text-[#4B5878] cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => handleDeleteOrder(confirmDeleteId)}
                className="px-5 py-2 rounded-xl bg-[#EA5449] text-white text-sm font-bold hover:bg-[#C93C32] cursor-pointer"
              >
                بله، حذف دائمی
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-[#082972]/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-[#E4E8F0] px-6 py-4 flex items-center justify-between z-10">
              <div>
                <h3 className="text-lg font-extrabold text-[#082972]">
                  سفارش {selectedOrder.trackingCode} — {selectedOrder.productTitle}
                </h3>
                <p className="text-xs text-[#4B5878] tabular-nums">
                  ثبت‌شده در {formatFaDateTime(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-xl hover:bg-[#FAFAF7] text-[#4B5878] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Customer & Child Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="rounded-2xl bg-[#FAFAF7] p-4 space-y-1.5">
                  <h4 className="font-bold text-[#082972] mb-2">اطلاعات سفارش‌دهنده</h4>
                  <p><strong>نام:</strong> {selectedOrder.parentName}</p>
                  <p><strong>تماس:</strong> <span dir="ltr" className="tabular-nums">{selectedOrder.phone}</span></p>
                  <p><strong>شهر:</strong> {selectedOrder.city}</p>
                  <p><strong>راه ارتباطی:</strong> {CONTACT_METHOD_LABELS[selectedOrder.preferredContact]}</p>
                </div>
                <div className="rounded-2xl bg-[#FAFAF7] p-4 space-y-1.5">
                  <h4 className="font-bold text-[#082972] mb-2">اطلاعات کودک</h4>
                  <p><strong>نام کودک:</strong> {selectedOrder.childName}</p>
                  <p><strong>سن:</strong> {toFaNum(selectedOrder.childAge)}</p>
                  <p><strong>علایق:</strong> {selectedOrder.childInterests || '—'}</p>
                  <p><strong>ویژگی‌های شخصیت:</strong> {selectedOrder.characterTraits || '—'}</p>
                  <p><strong>توضیحات والدین:</strong> {selectedOrder.parentNotes || '—'}</p>
                </div>
                <div className="rounded-2xl bg-[#FAFAF7] p-4 space-y-1.5 md:col-span-2">
                  <h4 className="font-bold text-[#082972] mb-2">مشخصات داستان و تولید</h4>
                  <p><strong>نیاز به راهنمایی:</strong> {selectedOrder.needsGuidance ? 'بله' : 'خیر'}</p>
                  <p><strong>موضوع داستان:</strong> {selectedOrder.storyTopic || '—'}</p>
                  <p><strong>تعداد سکانس:</strong> {selectedOrder.sceneCount || '—'} · <strong>مدت تقریبی:</strong> {selectedOrder.approxDuration || '—'}</p>
                  <p><strong>سبک و فضا:</strong> {selectedOrder.storyStyle || '—'}</p>
                  <p><strong>پیام تربیتی:</strong> {selectedOrder.moralMessage || '—'}</p>
                  <p><strong>خواسته‌های ویژه:</strong> {selectedOrder.specialRequests || '—'}</p>
                </div>
              </div>

              {/* Private Files */}
              <div className="rounded-2xl border border-[#E4E8F0] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-[#082972] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#1FB4B0]" />
                    <span>فایل‌های خصوصی سفارش ({toFaNum(selectedOrder.files.length)})</span>
                  </h4>
                  <span className="text-xs text-[#4B5878]">
                    رضایت والدین: {selectedOrder.parentalConsentAccepted ? 'تأییدشده' : 'ثبت‌نشده'}
                  </span>
                </div>
                {selectedOrder.files.length === 0 ? (
                  <p className="text-xs text-[#4B5878]">فایلی پیوست نشده است.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedOrder.files.map((f) => (
                      <div key={f.id} className="flex items-center justify-between gap-3 bg-[#FAFAF7] rounded-xl px-4 py-2.5 text-sm">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {f.mimeType.startsWith('image/') ? (
                            <ImageIcon className="w-4 h-4 text-[#082972] shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-[#EA5449] shrink-0" />
                          )}
                          <span className="truncate font-medium">{f.originalName}</span>
                          <span className="text-xs text-[#4B5878] shrink-0">{formatBytes(f.sizeBytes)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenPrivateFile(selectedOrder.id, f.id, f.mimeType, f.originalName)}
                          className="text-xs font-semibold text-[#118A86] hover:text-[#082972] shrink-0 cursor-pointer"
                        >
                          مشاهده امن (لینک ۵ دقیقه‌ای)
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Management & Pricing Form */}
              <div className="rounded-2xl border border-[#E4E8F0] p-5 space-y-4">
                <h4 className="font-bold text-[#082972]">مدیریت وضعیت، برآورد هزینه و هماهنگی</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#0F1E42]">وضعیت سفارش</span>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                      className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm bg-white"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#0F1E42]">مبلغ پیشنهادی (متن آزاد)</span>
                    <input
                      type="text"
                      value={proposedPrice}
                      onChange={(e) => setProposedPrice(e.target.value)}
                      placeholder="مثال: پس از بررسی ۲٬۵۰۰٬۰۰۰ تومان"
                      className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#0F1E42]">توضیحات هزینه</span>
                  <textarea
                    rows={2}
                    value={priceDescription}
                    onChange={(e) => setPriceDescription(e.target.value)}
                    placeholder="توضیح جزئیات محاسبه هزینه بر اساس تعداد سکانس‌ها و زمان..."
                    className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
                  />
                </label>

                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={priceVisible}
                    onChange={(e) => setPriceVisible(e.target.checked)}
                    className="w-4 h-4 accent-[#082972]"
                  />
                  <span>نمایش مبلغ پیشنهادی در صفحه پیگیری مشتری</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#0F1E42]">تاریخ‌های مهم / موعد تحویل</span>
                    <input
                      type="text"
                      value={importantDates}
                      onChange={(e) => setImportantDates(e.target.value)}
                      placeholder="مثال: تحویل فیلم‌نامه ۱۵ دی"
                      className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#0F1E42]">نتیجه هماهنگی با مشتری</span>
                    <input
                      type="text"
                      value={coordinationResult}
                      onChange={(e) => setCoordinationResult(e.target.value)}
                      placeholder="مثال: در ایتا پیام داده شد، تأیید اولیه گرفته شد"
                      className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#0F1E42]">یادداشت داخلی (محرمانه — برای مشتری نمایش داده نمی‌شود)</span>
                  <textarea
                    rows={2}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <label className="sm:col-span-2 block space-y-1.5">
                    <span className="text-xs font-semibold text-[#0F1E42]">توضیح ثبت‌شده در تاریخچه وضعیت</span>
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="مثال: فیلم‌نامه تأیید شد و تولید آغاز گردید"
                      className="w-full rounded-xl border border-[#E4E8F0] px-3.5 py-2.5 text-sm"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs pb-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={publicVisibleNote}
                      onChange={(e) => setPublicVisibleNote(e.target.checked)}
                      className="w-4 h-4 accent-[#082972]"
                    />
                    <span>قابل نمایش در پیگیری</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-bold hover:bg-[#061D54] disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'در حال ذخیره...' : 'ذخیره تغییرات سفارش'}</span>
                  </button>
                </div>
              </div>

              {/* Status History */}
              {history.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="font-bold text-sm text-[#082972]">تاریخچه تغییرات سفارش</h4>
                  <ul className="space-y-2 text-xs">
                    {history.map((h) => (
                      <li key={h.id} className="bg-[#FAFAF7] rounded-xl px-4 py-2.5 flex flex-wrap justify-between gap-2">
                        <span>
                          <strong className="text-[#082972]">{ORDER_STATUS_META[h.status]?.label}</strong>
                          {' · '}{h.note}
                          {' · '}<span className="text-[#4B5878]">({h.changedBy}{h.publicVisible ? '، عمومی' : '، داخلی'})</span>
                        </span>
                        <span className="text-[#4B5878] tabular-nums">{formatFaDateTime(h.changedAt)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Private File Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#082972] truncate">{previewFile.name}</span>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="p-1.5 rounded-lg hover:bg-[#FAFAF7] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {previewFile.mime.startsWith('image/') ? (
              <img
                src={previewFile.url}
                alt={previewFile.name}
                className="max-h-[70vh] mx-auto rounded-xl object-contain"
              />
            ) : (
              <div className="text-center py-8 space-y-4">
                <p className="text-sm text-[#4B5878]">برای مشاهده این فایل PDF از دکمه دریافت استفاده کنید (لینک ۵ دقیقه معتبر است).</p>
                <a
                  href={previewFile.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#082972] text-white text-sm font-semibold"
                >
                  <Download className="w-4 h-4" />
                  <span>دریافت فایل</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
