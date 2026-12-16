import React, { useState, useMemo, useEffect } from 'react';
import { Order } from '../types';
import { saveLocalOrders, updateRemoteOrderStatus, getPharmacyLogo } from '../services/api';
import { DEFAULT_PHARMACY_LOGO } from '../constants/logo';
import {
  Truck,
  Phone,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MessageCircle,
  Navigation,
  RefreshCw,
  DollarSign,
  PackageCheck,
  Search,
  ArrowRight,
  ShieldCheck,
  Volume2,
  VolumeX,
  ExternalLink,
  Calendar,
  Check
} from 'lucide-react';

interface DeliveryPortalProps {
  orders: Order[];
  onUpdateOrders: (updated: Order[]) => void;
  onRefreshOrders: () => void;
  onExitDelivery: () => void;
}

export const DeliveryPortal: React.FC<DeliveryPortalProps> = ({
  orders,
  onUpdateOrders,
  onRefreshOrders,
  onExitDelivery
}) => {
  const [activeTab, setActiveTab] = useState<'ready' | 'delivering' | 'completed'>('ready');
  const [searchQuery, setSearchQuery] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [completedSuccessMsg, setCompletedSuccessMsg] = useState<string | null>(null);

  // Pharmacy contact info
  const pharmacyName = localStorage.getItem('shawarbi_pharmacy_name') || 'صيدلية د. هبه الشواربي';
  const pharmacyPhone = localStorage.getItem('shawarbi_pharmacy_phone') || '01000000000';
  const pharmacyWhatsapp = localStorage.getItem('shawarbi_pharmacy_whatsapp') || '01000000000';
  const pharmacyAddress = localStorage.getItem('shawarbi_pharmacy_address') || 'شارع الصيدلية الرئيسي - خدمة 24 ساعة';
  const logoUrl = getPharmacyLogo() || DEFAULT_PHARMACY_LOGO;

  // Sound chime when a new ready order appears
  const playPickupChime = () => {
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtxClass) return;
      const ctx = new AudioCtxClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.3); // G5

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.7);
    } catch (e) {}
  };

  // Group orders for delivery company
  const readyOrders = useMemo(() => {
    return orders.filter((o) => o.status === 'processing');
  }, [orders]);

  const deliveringOrders = useMemo(() => {
    return orders.filter((o) => o.status === 'shipped');
  }, [orders]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const completedTodayOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.status !== 'completed') return false;
      const orderDate = (o.created_at || '').slice(0, 10);
      return orderDate === todayStr;
    });
  }, [orders, todayStr]);

  // Audio trigger on new ready order
  const prevReadyCountRef = React.useRef(readyOrders.length);
  useEffect(() => {
    if (readyOrders.length > prevReadyCountRef.current && soundEnabled) {
      playPickupChime();
    }
    prevReadyCountRef.current = readyOrders.length;
  }, [readyOrders.length, soundEnabled]);

  // Status updates
  const handlePickUpOrder = (orderId: string | number) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, status: 'shipped' as const } : o));
    onUpdateOrders(updated);
    saveLocalOrders(updated);
    updateRemoteOrderStatus(orderId, 'shipped');
    setActiveTab('delivering');
    setCompletedSuccessMsg(`تم استلام الطلب #${orderId} من الصيدلية بنجاح! انتقل إلى قائمة "جاري التوصيل".`);
    setTimeout(() => setCompletedSuccessMsg(null), 5000);
  };

  const handleCompleteDelivery = (orderId: string | number) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, status: 'completed' as const } : o));
    onUpdateOrders(updated);
    saveLocalOrders(updated);
    updateRemoteOrderStatus(orderId, 'completed');
    setCompletedSuccessMsg(`أحسنت! تم تأكيد تسليم الطلب #${orderId} للعميل بنجاح وتسجيل التحصيل.`);
    setTimeout(() => setCompletedSuccessMsg(null), 5000);
  };

  const handleCancelDelivery = (orderId: string | number) => {
    const reason = prompt('يرجى كتابة سبب تعذر تسليم الطلب (مثال: العميل لم يرد، عنوان غير صحيح، إلغاء الطلب):');
    if (reason === null) return;
    const updated = orders.map((o) =>
      o.id === orderId
        ? {
            ...o,
            status: 'cancelled' as const,
            notes: (o.notes ? o.notes + ' | ' : '') + `سبب الإرجاع: ${reason}`
          }
        : o
    );
    onUpdateOrders(updated);
    saveLocalOrders(updated);
    updateRemoteOrderStatus(orderId, 'cancelled');
    setCompletedSuccessMsg(`تم تسجيل إرجاع الطلب #${orderId} للصيدلية.`);
    setTimeout(() => setCompletedSuccessMsg(null), 5000);
  };

  // Financial calculations
  const totalDeliveredCashToday = completedTodayOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const totalCashToCollect = deliveringOrders.reduce((sum, o) => sum + (o.total || 0), 0);

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-[#0f172a] flex flex-col" dir="rtl">
      {/* Top Header */}
      <header className="bg-[#0f172a] text-white border-b border-gray-800 shadow-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white p-1 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
              <img src={logoUrl} alt="شعار الصيدلية" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black leading-tight text-white flex items-center gap-1.5">
                  <Truck className="w-5 h-5 text-amber-400" />
                  <span>بوابة شركة التوصيل والمندوبين 🛵</span>
                </h1>
                <span className="bg-amber-400 text-gray-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                  طاقم الدليفري
                </span>
              </div>
              <p className="text-[11px] text-gray-400">
                استلام الطلبات المجهزة من {pharmacyName} وتسليمها للعملاء
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Sound toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playPickupChime();
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                soundEnabled ? 'bg-amber-400 text-gray-950 font-black' : 'bg-white/10 text-white/70'
              }`}
              title={soundEnabled ? 'صوت التنبيهات مفعل' : 'صوت التنبيهات مكتوم'}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{soundEnabled ? 'الصوت مفعل' : 'مكتوم'}</span>
            </button>

            {/* Refresh */}
            <button
              type="button"
              onClick={onRefreshOrders}
              className="flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
              title="تحديث قائمة الطلبات"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحديث</span>
            </button>

            {/* Exit to Store */}
            <button
              type="button"
              onClick={onExitDelivery}
              className="flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
              title="العودة لمتجر العميل"
            >
              <span>خروج ←</span>
            </button>
          </div>
        </div>

        {/* Pickup Pharmacy Info Strip */}
        <div className="bg-[#1e293b] border-t border-gray-800 text-gray-300 px-4 py-2 text-xs">
          <div className="max-w-6xl mx-auto flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>موقع استلام الطلبات:</span>
              </span>
              <span className="text-white font-medium">{pharmacyAddress}</span>
            </div>

            <div className="flex items-center gap-3">
              <a
                href={`tel:${pharmacyPhone}`}
                className="text-sky-300 hover:underline flex items-center gap-1 font-mono font-bold"
                dir="ltr"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{pharmacyPhone}</span>
              </a>
              <a
                href={`https://wa.me/${pharmacyWhatsapp.replace(/[^\d]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1"
              >
                <MessageCircle className="w-3 h-3" />
                <span>واتساب الصيدلية</span>
              </a>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-6xl mx-auto px-4 border-t border-gray-800 flex items-center gap-2 overflow-x-auto no-scrollbar py-2">
          <button
            type="button"
            onClick={() => setActiveTab('ready')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'ready'
                ? 'bg-amber-500 text-gray-950 shadow-md'
                : 'text-gray-300 hover:bg-white/10'
            }`}
          >
            <span>📦 طلبات مجهزة للاستلام</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-black ${
                activeTab === 'ready' ? 'bg-black text-amber-300' : 'bg-amber-500 text-black'
              }`}
            >
              {readyOrders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('delivering')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'delivering'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-gray-300 hover:bg-white/10'
            }`}
          >
            <span>🚴‍♂️ جاري توصيلها للعميل</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-black ${
                activeTab === 'delivering' ? 'bg-white text-purple-700' : 'bg-purple-500 text-white'
              }`}
            >
              {deliveringOrders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('completed')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'completed'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-gray-300 hover:bg-white/10'
            }`}
          >
            <span>✅ تم تسليمها اليوم</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-black ${
                activeTab === 'completed' ? 'bg-white text-emerald-700' : 'bg-emerald-500 text-white'
              }`}
            >
              {completedTodayOrders.length}
            </span>
          </button>
        </div>
      </header>

      {/* Success Notification Banner */}
      {completedSuccessMsg && (
        <div className="bg-emerald-600 text-white px-4 py-3 shadow-md flex items-center justify-between animate-fadeIn border-b border-emerald-500">
          <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-2 text-xs sm:text-sm font-bold">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
              <span>{completedSuccessMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setCompletedSuccessMsg(null)}
              className="text-white/80 hover:text-white cursor-pointer px-2"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Main Body */}
      <main className="max-w-6xl w-full mx-auto px-4 py-6 flex-1 space-y-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs">
            <span className="text-gray-500 text-xs block mb-1">جاهز للاستلام من الصيدلية:</span>
            <span className="text-2xl font-black text-amber-600">{readyOrders.length} طلب</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs">
            <span className="text-gray-500 text-xs block mb-1">مع المناديب في الطريق:</span>
            <span className="text-2xl font-black text-purple-600">{deliveringOrders.length} طلب</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs">
            <span className="text-gray-500 text-xs block mb-1">مطلوب تحصيله مع المناديب:</span>
            <span className="text-xl font-black text-[#0755b8]">{totalCashToCollect.toFixed(2)} ج.م</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs">
            <span className="text-gray-500 text-xs block mb-1">إجمالي المحصل اليوم:</span>
            <span className="text-xl font-black text-emerald-600">{totalDeliveredCashToday.toFixed(2)} ج.م</span>
          </div>
        </div>

        {/* TAB 1: READY FOR PICKUP FROM PHARMACY */}
        {activeTab === 'ready' && (
          <div className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-amber-700 flex-shrink-0" />
                <span className="font-bold">
                  الطلبات أدناه جهزتها الصيدلية وهي معبأة في أكياس برقم الطلب وجاهزة لاستلام المندوب فوراً.
                </span>
              </div>
              <span className="text-[11px] bg-white px-2.5 py-1 rounded-lg border border-amber-300 font-bold">
                تحديث لحظي تلقائي ⚡
              </span>
            </div>

            {readyOrders.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center text-gray-400">
                <Truck className="w-12 h-12 mx-auto text-gray-300 mb-2 stroke-1" />
                <p className="font-black text-base text-gray-600">لا توجد طلبات في انتظار المندوب حالياً</p>
                <p className="text-xs text-gray-400 mt-1">
                  بمجرد أن تقوم الصيدلية بتغيير أي طلب جديد إلى "قيد التجهيز"، سيظهر هنا فوراً مع تنبيه صوتي!
                </p>
              </div>
            ) : (
              readyOrders.map((order) => {
                const dateStr = order.created_at
                  ? new Date(order.created_at).toLocaleTimeString('ar-EG', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })
                  : '';

                return (
                  <div
                    key={order.id}
                    className="bg-white border-2 border-amber-300 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all space-y-4"
                  >
                    <div className="flex items-start justify-between flex-wrap gap-3 pb-3 border-b border-gray-100">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="bg-amber-500 text-gray-950 font-black text-sm px-3 py-1 rounded-xl shadow-2xs">
                            طلب #{order.id}
                          </span>
                          <span className="bg-amber-100 text-amber-900 text-xs font-bold px-2.5 py-0.5 rounded-full border border-amber-200">
                            جاهز للاستلام 📦
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          <span>وقت الطلب: {dateStr}</span>
                        </p>
                      </div>

                      {/* Main courier pickup button */}
                      <button
                        type="button"
                        onClick={() => handlePickUpOrder(order.id)}
                        className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white font-black text-xs sm:text-sm px-5 py-2.5 rounded-2xl shadow-md cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                      >
                        <Truck className="w-4 h-4" />
                        <span>استلام الطلب من الصيدلية وبدء التوصيل 🚴‍♂️</span>
                      </button>
                    </div>

                    {/* Delivery Destination */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-gray-50 p-3.5 rounded-2xl border border-gray-100">
                      <div>
                        <span className="text-gray-400 block mb-0.5">اسم العميل:</span>
                        <b className="text-gray-900 text-sm">{order.customer_name}</b>
                      </div>

                      <div>
                        <span className="text-gray-400 block mb-0.5">منطقة وعنوان التوصيل:</span>
                        <p className="font-bold text-gray-900 flex items-start gap-1">
                          <MapPin className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
                          <span>{order.address}</span>
                        </p>
                      </div>

                      <div>
                        <span className="text-gray-400 block mb-0.5">المبلغ المطلوب تحصيله:</span>
                        <p className="text-base font-black text-emerald-700">
                          {order.total.toFixed(2)} ج.م (كاش عند الاستلام)
                        </p>
                      </div>

                      {order.notes && (
                        <div className="sm:col-span-3 pt-2 border-t border-gray-200/60">
                          <span className="text-gray-400 block mb-0.5">ملاحظات التوصيل:</span>
                          <p className="text-gray-800 italic bg-white p-2 rounded-xl border border-gray-200">
                            "{order.notes}"
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Summary of items */}
                    <div className="bg-white border border-gray-200 rounded-xl p-3 text-xs">
                      <span className="font-bold text-gray-500 block mb-1.5">محتويات الكيس ({order.items?.length || 0} صنف):</span>
                      <div className="flex flex-wrap gap-2">
                        {order.items?.map((it, idx) => (
                          <span
                            key={idx}
                            className="bg-gray-100 text-gray-800 px-2.5 py-1 rounded-lg font-medium"
                          >
                            {it.name} × {it.quantity}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: CURRENTLY OUT FOR DELIVERY */}
        {activeTab === 'delivering' && (
          <div className="space-y-4">
            <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 text-xs text-purple-900 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-purple-700 flex-shrink-0" />
                <span className="font-bold">
                  الطلبات حالياً مع المناديب في الطريق للعملاء. بمجرد تسليم الطلب وتحصيل المبلغ، اضغط على "تم التسليم بنجاح".
                </span>
              </div>
              <span className="font-bold text-purple-700">
                المجموع المطلوب تحصيله: {totalCashToCollect.toFixed(2)} ج.م
              </span>
            </div>

            {deliveringOrders.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center text-gray-400">
                <CheckCircle2 className="w-12 h-12 mx-auto text-gray-300 mb-2 stroke-1" />
                <p className="font-black text-base text-gray-600">لا توجد طلبات جاري توصيلها حالياً</p>
                <p className="text-xs text-gray-400 mt-1">
                  استلم طلباً مجهزاً من تبويب "طلبات مجهزة للاستلام" لبدء التوصيل.
                </p>
              </div>
            ) : (
              deliveringOrders.map((order) => {
                const mapSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`;
                const cleanPhone = (order.customer_phone || '').replace(/[^\d]/g, '');
                const waPhone = cleanPhone.startsWith('0') ? '2' + cleanPhone : cleanPhone;
                const waText = encodeURIComponent(
                  `مرحباً بك يا ${order.customer_name}، نتواصل معك بخصوص طلبك رقم #${order.id} من صيدلية د. هبه الشواربي. المندوب في طريقه إليك الآن.`
                );

                return (
                  <div
                    key={order.id}
                    className="bg-white border-2 border-purple-300 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all space-y-4"
                  >
                    <div className="flex items-start justify-between flex-wrap gap-3 pb-3 border-b border-gray-100">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="bg-purple-600 text-white font-black text-sm px-3 py-1 rounded-xl shadow-2xs">
                            طلب #{order.id}
                          </span>
                          <span className="bg-purple-100 text-purple-900 text-xs font-bold px-2.5 py-0.5 rounded-full border border-purple-200">
                            مع المندوب للتسليم 🚴‍♂️
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          العميل: <b className="text-gray-900">{order.customer_name}</b>
                        </p>
                      </div>

                      {/* Cash to collect badge */}
                      <div className="bg-emerald-50 border-2 border-emerald-400 px-4 py-2 rounded-2xl text-right">
                        <span className="text-[11px] text-emerald-800 font-bold block">
                          المطلوب تحصيله كاش:
                        </span>
                        <span className="text-lg font-black text-emerald-700">
                          {order.total.toFixed(2)} ج.م
                        </span>
                      </div>
                    </div>

                    {/* Customer Contact & Quick Actions for Courier */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-purple-50/50 p-4 rounded-2xl border border-purple-100">
                      <div>
                        <span className="text-gray-500 block mb-1">عنوان التوصيل:</span>
                        <p className="font-black text-sm text-gray-900 flex items-start gap-1">
                          <MapPin className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                          <span>{order.address}</span>
                        </p>
                        <a
                          href={mapSearchUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:underline"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>فتح الموقع على خرائط جوجل Google Maps</span>
                        </a>
                      </div>

                      <div>
                        <span className="text-gray-500 block mb-1">التواصل مع العميل:</span>
                        <div className="flex items-center gap-2 flex-wrap">
                          <a
                            href={`tel:${order.customer_phone}`}
                            className="bg-sky-600 hover:bg-sky-700 text-white font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-2xs"
                            dir="ltr"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>اتصال ({order.customer_phone})</span>
                          </a>

                          <a
                            href={`https://wa.me/${waPhone}?text=${waText}`}
                            target="_blank"
                            rel="noreferrer"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-2xs"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>محادثة واتساب</span>
                          </a>
                        </div>
                      </div>

                      {order.notes && (
                        <div className="sm:col-span-2 pt-2 border-t border-purple-100">
                          <span className="text-gray-500 block mb-0.5 font-bold">ملاحظات العميل:</span>
                          <p className="text-gray-800 bg-white p-2.5 rounded-xl border border-purple-200 italic">
                            "{order.notes}"
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Action buttons: Completed / Cancelled */}
                    <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => handleCancelDelivery(order.id)}
                        className="text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer transition-colors"
                      >
                        ⚠️ تعذر التسليم (إرجاع للصيدلية)
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCompleteDelivery(order.id)}
                        className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white font-black text-xs sm:text-sm px-6 py-3 rounded-2xl shadow-md cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                      >
                        <Check className="w-5 h-5 stroke-[3]" />
                        <span>تم تسليم الطلب للعميل بنجاح وتحصيل المبلغ ✅</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: COMPLETED ORDERS TODAY */}
        {activeTab === 'completed' && (
          <div className="space-y-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0" />
                <span className="font-bold">
                  سجل الطلبات التي تم تسليمها بنجاح اليوم ({todayStr}).
                </span>
              </div>
              <span className="font-black text-sm text-emerald-800">
                إجمالي الكاش المحصل اليوم: {totalDeliveredCashToday.toFixed(2)} ج.م
              </span>
            </div>

            {completedTodayOrders.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center text-gray-400">
                <PackageCheck className="w-12 h-12 mx-auto text-gray-300 mb-2 stroke-1" />
                <p className="font-black text-base text-gray-600">لا توجد طلبات مكتملة اليوم بعد</p>
                <p className="text-xs text-gray-400 mt-1">
                  الطلبات التي يؤكد المندوب تسليمها ستسجل هنا تلقائياً في كشف اليومية.
                </p>
              </div>
            ) : (
              completedTodayOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-gray-200 rounded-2xl p-4 shadow-2xs flex items-center justify-between flex-wrap gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-gray-900">طلب #{order.id}</span>
                      <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-0.5 rounded-full">
                        مكتمل ومسلّم ✅
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      العميل: <b>{order.customer_name}</b> • العنوان: {order.address}
                    </p>
                  </div>

                  <div className="text-left">
                    <span className="text-xs text-gray-400 block">المبلغ المحصل:</span>
                    <span className="text-base font-black text-emerald-700">
                      {order.total.toFixed(2)} ج.م
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
};
