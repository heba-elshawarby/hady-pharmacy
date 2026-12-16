import React, { useState, useMemo } from 'react';
import { Order } from '../types';
import { saveLocalOrders, updateRemoteOrderStatus } from '../services/api';
import {
  ClipboardList,
  Phone,
  MapPin,
  Clock,
  Calendar,
  Check,
  AlertCircle,
  MessageCircle,
  Truck,
  Filter,
  DollarSign,
  TrendingUp,
  RotateCcw
} from 'lucide-react';

interface AdminOrdersManagerProps {
  orders: Order[];
  onUpdateOrders: (updated: Order[]) => void;
  onRefresh: () => void;
}

const getTodayDateStr = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getYesterdayDateStr = () => {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getOrderDateKey = (dateStr?: string) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch (e) {
    return dateStr.slice(0, 10);
  }
};

export const AdminOrdersManager: React.FC<AdminOrdersManagerProps> = ({
  orders,
  onUpdateOrders,
  onRefresh
}) => {
  const todayStr = getTodayDateStr();
  const yesterdayStr = getYesterdayDateStr();

  // Date Filter: default to 'today' as requested by the user
  const [dateFilterMode, setDateFilterMode] = useState<'today' | 'yesterday' | 'custom' | 'all'>('today');
  const [customDate, setCustomDate] = useState<string>(todayStr);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Filter orders by date first
  const dateFilteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const orderDate = getOrderDateKey(o.created_at);
      if (dateFilterMode === 'today') {
        return orderDate === todayStr;
      }
      if (dateFilterMode === 'yesterday') {
        return orderDate === yesterdayStr;
      }
      if (dateFilterMode === 'custom') {
        return orderDate === customDate;
      }
      return true; // 'all'
    });
  }, [orders, dateFilterMode, customDate, todayStr, yesterdayStr]);

  // Then filter by status
  const filtered = useMemo(() => {
    return dateFilteredOrders.filter((o) => {
      if (filterStatus === 'all') return true;
      return o.status === filterStatus;
    });
  }, [dateFilteredOrders, filterStatus]);

  // Statistics for the currently selected date view
  const activeDateLabel = useMemo(() => {
    if (dateFilterMode === 'today') return `اليوم (${todayStr})`;
    if (dateFilterMode === 'yesterday') return `أمس (${yesterdayStr})`;
    if (dateFilterMode === 'custom') return `تاريخ: ${customDate}`;
    return 'جميع الأيام (كامل السجل)';
  }, [dateFilterMode, todayStr, yesterdayStr, customDate]);

  const totalRevenueForDate = useMemo(() => {
    return dateFilteredOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (o.total || 0), 0);
  }, [dateFilteredOrders]);

  const completedCountForDate = useMemo(() => {
    return dateFilteredOrders.filter((o) => o.status === 'completed').length;
  }, [dateFilteredOrders]);

  const handleStatusChange = (orderId: string | number, newStatus: Order['status']) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o));
    onUpdateOrders(updated);
    saveLocalOrders(updated);
    updateRemoteOrderStatus(orderId, newStatus);
  };

  const statusArabicMap: Record<string, { label: string; color: string; bg: string }> = {
    new: { label: 'جديد', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
    processing: { label: 'قيد التجهيز (جاهز للتوصيل)', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
    shipped: { label: 'مع المندوب للتوصيل 🚴‍♂️', color: 'text-purple-700', bg: 'bg-purple-50 border-purple-200' },
    completed: { label: 'مكتمل ومسلّم ✅', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
    cancelled: { label: 'ملغي', color: 'text-rose-700', bg: 'bg-rose-50 border-rose-200' }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white border border-[#e0ebf8] rounded-3xl p-6 sm:p-8 shadow-[0_8px_24px_rgba(7,85,184,0.06)]">
        <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0755b8] text-white flex items-center justify-center font-bold shadow-sm">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-[#0755b8]">
                  📋 إدارة ومتابعة الطلبات
                </h2>
                <span className="bg-blue-100 text-[#0755b8] text-[11px] font-black px-2.5 py-0.5 rounded-full border border-blue-200">
                  {dateFilteredOrders.length} طلب
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#47658a] mt-0.5">
                تصفية الطلبات بحسب التاريخ وحالات التسليم وربطها بشركة التوصيل
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              className="bg-[#0755b8] hover:bg-[#06479b] text-white px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>تحديث الطلبات</span>
            </button>
          </div>
        </div>

        {/* SECTION 1: DATE FILTER (اليوم - أمس - اختيار تاريخ مخصص - كل السجل) */}
        <div className="mt-5 pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
            <div className="flex items-center gap-2 text-xs font-black text-gray-800">
              <Calendar className="w-4 h-4 text-[#0755b8]" />
              <span>عرض طلبات بحسب اليوم والتاريخ:</span>
            </div>

            {/* Selected Date Summary Badge */}
            <div className="flex items-center gap-2 text-xs font-bold bg-[#f0f6ff] text-[#0755b8] px-3 py-1 rounded-xl border border-blue-100">
              <span>الفترة النشطة: <b>{activeDateLabel}</b></span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Quick buttons */}
            <button
              type="button"
              onClick={() => setDateFilterMode('today')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                dateFilterMode === 'today'
                  ? 'bg-[#0755b8] text-white shadow-md'
                  : 'bg-slate-700 hover:bg-slate-800 text-white'
              }`}
            >
              <span>📅 طلبات اليوم ({todayStr})</span>
              {dateFilterMode === 'today' && <span className="bg-amber-400 text-gray-950 text-[10px] px-1.5 py-0.2 rounded-full font-mono">الافتراضي</span>}
            </button>

            <button
              type="button"
              onClick={() => setDateFilterMode('yesterday')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                dateFilterMode === 'yesterday'
                  ? 'bg-[#0755b8] text-white shadow-md'
                  : 'bg-slate-700 hover:bg-slate-800 text-white'
              }`}
            >
              <span>⏮️ طلبات أمس ({yesterdayStr})</span>
            </button>

            <button
              type="button"
              onClick={() => setDateFilterMode('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                dateFilterMode === 'all'
                  ? 'bg-[#0755b8] text-white shadow-md'
                  : 'bg-slate-700 hover:bg-slate-800 text-white'
              }`}
            >
              <span>📆 كل الأيام (كامل السجل)</span>
            </button>

            {/* Custom Date Input */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all ${
              dateFilterMode === 'custom'
                ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-200 text-amber-950 font-bold'
                : 'bg-gray-50 border-gray-200 text-gray-700'
            }`}>
              <label htmlFor="custom-order-date" className="text-xs font-bold cursor-pointer flex items-center gap-1">
                <span>🗓️ تحديد تاريخ:</span>
              </label>
              <input
                id="custom-order-date"
                type="date"
                value={customDate}
                onChange={(e) => {
                  setCustomDate(e.target.value);
                  setDateFilterMode('custom');
                }}
                className="text-xs bg-white border border-gray-200 rounded-lg px-2 py-1 outline-none font-sans font-bold cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Daily Stats Summary Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-gray-100 text-xs">
          <div className="bg-[#f8fbfe] p-3 rounded-2xl border border-gray-100">
            <span className="text-gray-500 block mb-0.5">عدد الطلبات في اليوم المحدد:</span>
            <span className="text-base font-black text-[#0755b8]">{dateFilteredOrders.length} طلب</span>
          </div>

          <div className="bg-[#f8fbfe] p-3 rounded-2xl border border-gray-100">
            <span className="text-gray-500 block mb-0.5">إجمالي مبيعات اليوم:</span>
            <span className="text-base font-black text-emerald-700">{totalRevenueForDate.toFixed(2)} ج.م</span>
          </div>

          <div className="bg-[#f8fbfe] p-3 rounded-2xl border border-gray-100">
            <span className="text-gray-500 block mb-0.5">الطلبات المسلمة بنجاح:</span>
            <span className="text-base font-black text-emerald-600">{completedCountForDate} طلب</span>
          </div>

          <div className="bg-[#f8fbfe] p-3 rounded-2xl border border-gray-100">
            <span className="text-gray-500 block mb-0.5">الطلبات قيد التجهيز والتوصيل:</span>
            <span className="text-base font-black text-amber-600">
              {dateFilteredOrders.filter((o) => o.status === 'processing' || o.status === 'shipped').length} طلب
            </span>
          </div>
        </div>

        {/* SECTION 2: STATUS FILTER CHIPS */}
        <div className="flex gap-2 flex-wrap mt-5 pt-3 border-t border-gray-100">
          {[
            { id: 'all', label: 'الكل' },
            { id: 'new', label: 'الطلبات الجديدة 🔔' },
            { id: 'processing', label: 'قيد التجهيز (جاهز للتوصيل) 📦' },
            { id: 'shipped', label: 'مع المندوب 🚴‍♂️' },
            { id: 'completed', label: 'المكتملة والمسلمة ✅' },
            { id: 'cancelled', label: 'الملغية ❌' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterStatus(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                filterStatus === tab.id
                  ? 'bg-[#f20c69] text-white shadow-sm'
                  : 'bg-[#e3effd] border border-[#96c0f6] text-[#0b3b75] hover:bg-[#0755b8] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white border border-dashed border-gray-200 rounded-3xl p-12 text-center text-gray-400 font-medium">
            لا توجد طلبات مطابقة لهذا الفلتر.
          </div>
        ) : (
          filtered.map((order) => {
            const st = statusArabicMap[order.status] || {
              label: order.status,
              color: 'text-gray-700',
              bg: 'bg-gray-50 border-gray-200'
            };
            const dateStr = order.created_at
              ? new Date(order.created_at).toLocaleDateString('ar-EG', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })
              : '';

            return (
              <div
                key={order.id}
                className="bg-white border border-[#e0ebf8] rounded-2xl p-5 shadow-sm hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-4 pb-3 border-b border-gray-100 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-black text-base text-[#15345b]">طلب #{order.id}</h4>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${st.bg} ${st.color}`}
                      >
                        {st.label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{dateStr}</span>
                    </p>
                  </div>

                  {/* Status Changer dropdown & Quick Delivery action */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {order.status === 'new' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order.id, 'processing')}
                        className="bg-amber-500 hover:bg-amber-600 text-white font-black text-xs px-3 py-1.5 rounded-xl shadow-xs transition-transform active:scale-95 cursor-pointer flex items-center gap-1.5"
                        title="تجهيز الطلب وإرساله فوراً لشركة التوصيل والمندوب لاستلامه"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>تجهيز وإرسال للتوصيل 🛵</span>
                      </button>
                    )}

                    {order.status === 'processing' && (
                      <span className="text-[11px] bg-amber-100 text-amber-900 font-bold px-2.5 py-1 rounded-xl flex items-center gap-1 border border-amber-200 animate-pulse">
                        <Truck className="w-3.5 h-3.5 text-amber-700" />
                        <span>متاح للمندوب للاستلام 🛵</span>
                      </span>
                    )}

                    {order.status === 'shipped' && (
                      <span className="text-[11px] bg-purple-100 text-purple-900 font-bold px-2.5 py-1 rounded-xl flex items-center gap-1 border border-purple-200">
                        <Truck className="w-3.5 h-3.5 text-purple-700" />
                        <span>مع المندوب في الطريق 🚴‍♂️</span>
                      </span>
                    )}

                    <div className="flex items-center gap-1.5 bg-gray-50 p-1 rounded-xl border border-gray-200">
                      <span className="text-[11px] font-bold text-gray-500">الحالة:</span>
                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value as Order['status'])
                        }
                        className="border-none text-xs font-bold text-[#0755b8] bg-transparent outline-none cursor-pointer"
                      >
                        <option value="new">جديد</option>
                        <option value="processing">قيد التجهيز (للتوصيل)</option>
                        <option value="shipped">تم الشحن (مع المندوب)</option>
                        <option value="completed">مكتمل ومسلّم</option>
                        <option value="cancelled">ملغي</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Customer Details */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-3 text-xs bg-[#f8fbfe] p-3 rounded-xl border border-gray-100">
                  <div>
                    <span className="text-gray-400 block mb-0.5">اسم العميل:</span>
                    <b className="text-gray-800 text-sm">{order.customer_name}</b>
                  </div>
                  <div>
                    <span className="text-gray-400 block mb-0.5">رقم الهاتف والتواصل:</span>
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${order.customer_phone}`}
                        className="text-[#0755b8] font-bold flex items-center gap-1 hover:underline"
                        dir="ltr"
                        title="اتصال هاتفي"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{order.customer_phone}</span>
                      </a>
                      <a
                        href={`https://wa.me/${(order.customer_phone || '').replace(/[^\d]/g, '').startsWith('0') ? '2' + (order.customer_phone || '').replace(/[^\d]/g, '') : (order.customer_phone || '').replace(/[^\d]/g, '')}?text=${encodeURIComponent(`أهلاً بك يا ${order.customer_name}، نتواصل معك بخصوص طلبك رقم ${order.id} من صيدلية د. هبه الشواربي.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                        title="محادثة واتساب"
                      >
                        <MessageCircle className="w-3 h-3 text-emerald-600" />
                        <span>واتساب</span>
                      </a>
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-400 block mb-0.5">العنوان:</span>
                    <span className="text-gray-800 font-medium flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                      <span>{order.address}</span>
                    </span>
                  </div>
                  {order.notes && (
                    <div className="sm:col-span-3 pt-2 border-t border-gray-200/60">
                      <span className="text-gray-400 block mb-0.5">ملاحظات العميل:</span>
                      <p className="text-gray-700 italic bg-white p-2 rounded-lg border border-gray-100">
                        "{order.notes}"
                      </p>
                    </div>
                  )}
                </div>

                {/* Products list */}
                <div className="bg-white border border-gray-100 rounded-xl p-3 text-xs">
                  <span className="font-bold text-gray-500 block mb-2">الأدوية المطلوبة:</span>
                  <div className="space-y-1.5">
                    {order.items?.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-gray-800 py-1 border-b border-gray-50 last:border-none"
                      >
                        <span className="font-semibold">
                          {item.name} × {item.quantity}
                        </span>
                        <span className="font-bold text-[#0755b8]">
                          {item.price ? `${(item.price * item.quantity).toFixed(2)} ج.م` : '—'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 pt-2 border-t border-gray-200 flex items-center justify-between font-black text-sm text-[#0755b8]">
                    <span>إجمالي الطلب:</span>
                    <span>{order.total.toFixed(2)} ج.م</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
