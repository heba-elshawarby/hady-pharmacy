import React, { useState, useEffect } from 'react';
import { Medicine, Order, AdminRole } from '../types';
import { InventoryManager } from './InventoryManager';
import { AdminOrdersManager } from './AdminOrdersManager';
import { DrugAlternatives } from './DrugAlternatives';
import { CosmeticsManager } from './CosmeticsManager';
import { PharmacySettingsTab } from './PharmacySettingsTab';
import { CustomersManager } from './CustomersManager';
import { MissingMedicinesManager } from './MissingMedicinesManager';
import { BulkImagesActiveEditor } from './BulkImagesActiveEditor';
import { getPharmacyLogo, fetchLocalCustomers, fetchRemoteCustomers, fetchMissingMedicineRequests } from '../services/api';
import { DEFAULT_PHARMACY_LOGO } from '../constants/logo';
import {
  ClipboardList,
  Package,
  Layers,
  Sparkles,
  BarChart3,
  Users,
  LogOut,
  Bell,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Settings,
  Download,
  Lock,
  Eye,
  Crown,
  Volume2,
  VolumeX,
  Truck,
  Image as ImageIcon
} from 'lucide-react';

interface AdminDashboardProps {
  medicines: Medicine[];
  orders: Order[];
  onUpdateMedicines: (updated: Medicine[]) => void;
  onUpdateOrders: (updated: Order[]) => void;
  onRefreshOrders: () => void;
  onExitAdmin: () => void;
  onOpenLinks: (tab?: 'links' | 'domain' | 'howToShare' | 'pwaInstall' | 'delivery') => void;
  onAddToCart?: (medicine: Medicine, unitKey: string, unitLabel: string, price: number, stock: number) => void;
  adminRole?: AdminRole;
  onSwitchToOwner?: () => void;
  onOpenDelivery?: () => void;
  onLockAdmin?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  medicines,
  orders,
  onUpdateMedicines,
  onUpdateOrders,
  onRefreshOrders,
  onExitAdmin,
  onOpenLinks,
  onAddToCart,
  adminRole = 'owner',
  onSwitchToOwner,
  onOpenDelivery,
  onLockAdmin
}) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'customers' | 'missingMedicines' | 'inventory' | 'bulkImagesActive' | 'stats' | 'alternatives' | 'cosmetics' | 'settings'>('orders');
  const [logoUrl, setLogoUrl] = useState<string | null>(() => getPharmacyLogo());
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [customersCount, setCustomersCount] = useState<number>(() => fetchLocalCustomers(orders).length);
  const [newCustomerAlert, setNewCustomerAlert] = useState<{ name: string; phone: string } | null>(null);
  const [missingRequestsCount, setMissingRequestsCount] = useState<number>(
    () => fetchMissingMedicineRequests().filter((r) => r.status === 'pending').length
  );
  const [missingMedAlert, setMissingMedAlert] = useState<{ med: string; name: string; phone: string } | null>(null);

  // Real-time New Order Alert & Audio Chime
  const [newOrderAlert, setNewOrderAlert] = useState<{ id: string | number; customerName: string; total: number } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const previousOrdersRef = React.useRef<Set<string>>(new Set());
  const isFirstOrdersLoadRef = React.useRef(true);

  // Synthesize clean audio chime
  const playNewOrderNotificationSound = () => {
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtxClass) return;
      const ctx = new AudioCtxClass();

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
      osc1.frequency.setValueAtTime(880, ctx.currentTime + 0.12); // A5
      osc1.frequency.setValueAtTime(1318.51, ctx.currentTime + 0.28); // E6

      gain1.gain.setValueAtTime(0.35, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);

      osc1.start();
      osc1.stop(ctx.currentTime + 0.9);
    } catch (e) {
      console.warn('Audio play error:', e);
    }
  };

  // Watch for new incoming orders
  useEffect(() => {
    if (isFirstOrdersLoadRef.current) {
      orders.forEach((o) => previousOrdersRef.current.add(String(o.id)));
      isFirstOrdersLoadRef.current = false;
      return;
    }

    const brandNew = orders.find(
      (o) => !previousOrdersRef.current.has(String(o.id)) && o.status === 'new'
    );

    if (brandNew) {
      previousOrdersRef.current.add(String(brandNew.id));
      setNewOrderAlert({
        id: brandNew.id,
        customerName: brandNew.customer_name || 'عميل',
        total: brandNew.total || 0
      });

      if (soundEnabled) {
        playNewOrderNotificationSound();
      }

      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(`🔔 طلب جديد #${brandNew.id} وصل للصيدلية!`, {
            body: `العميل: ${brandNew.customer_name} • المبلغ: ${brandNew.total} ج.م`,
            icon: '/logo.svg'
          });
        }
      } catch (e) {}

      setTimeout(() => setNewOrderAlert(null), 14000);
    }

    orders.forEach((o) => previousOrdersRef.current.add(String(o.id)));
  }, [orders, soundEnabled]);

  // Also listen for immediate local order event
  useEffect(() => {
    const handleLocalOrderPlaced = (e: any) => {
      const order = e?.detail;
      if (!order) return;
      previousOrdersRef.current.add(String(order.id));
      setNewOrderAlert({
        id: order.id,
        customerName: order.customer_name || 'عميل',
        total: order.total || 0
      });
      if (soundEnabled) {
        playNewOrderNotificationSound();
      }
      setTimeout(() => setNewOrderAlert(null), 14000);
    };

    window.addEventListener('new_order_submitted', handleLocalOrderPlaced);
    return () => window.removeEventListener('new_order_submitted', handleLocalOrderPlaced);
  }, [soundEnabled]);

  useEffect(() => {
    const updateCustomers = (e?: any) => {
      const list = fetchLocalCustomers(orders);
      setCustomersCount(list.length);
      if (e?.detail?.fullName) {
        setNewCustomerAlert({ name: e.detail.fullName, phone: e.detail.phone || '' });
        setTimeout(() => setNewCustomerAlert(null), 8000);
      }
    };
    updateCustomers();
    fetchRemoteCustomers().then(() => {
      updateCustomers();
    });
    window.addEventListener('new_customer_registered', updateCustomers);
    window.addEventListener('storage', updateCustomers);
    return () => {
      window.removeEventListener('new_customer_registered', updateCustomers);
      window.removeEventListener('storage', updateCustomers);
    };
  }, [orders]);

  useEffect(() => {
    const updateMissing = (e?: any) => {
      const list = fetchMissingMedicineRequests();
      setMissingRequestsCount(list.filter((r) => r.status === 'pending').length);
      if (e?.detail?.medicineName) {
        setMissingMedAlert({
          med: e.detail.medicineName,
          name: e.detail.customerName || 'عميل',
          phone: e.detail.customerPhone || ''
        });
        setTimeout(() => setMissingMedAlert(null), 10000);
      }
    };
    updateMissing();
    window.addEventListener('missing_medicine_requested', updateMissing);
    window.addEventListener('missing_medicine_updated', updateMissing);
    window.addEventListener('storage', updateMissing);
    return () => {
      window.removeEventListener('missing_medicine_requested', updateMissing);
      window.removeEventListener('missing_medicine_updated', updateMissing);
      window.removeEventListener('storage', updateMissing);
    };
  }, []);

  useEffect(() => {
    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choiceResult = await deferredPrompt.userChoice;
        if (choiceResult.outcome === 'accepted') {
          setDeferredPrompt(null);
          return;
        }
      } catch (e) {}
    }
    // Also trigger direct desktop shortcut download (.url)
    try {
      const adminUrl = `${window.location.origin}${window.location.pathname.replace(/\/admin\/?$/, '').replace(/\/$/, '') || ''}/#admin`;
      const shortcutContent = `[InternetShortcut]\r\nURL=${adminUrl}\r\nIconIndex=0\r\nIconFile=${window.location.origin}/favicon.ico\r\n`;
      const blob = new Blob([shortcutContent], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'صيدلية د. هبه الشواربي - لوحة الإدارة.url';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {}

    // Open detailed guided instructions on pwaInstall tab
    onOpenLinks('pwaInstall');
  };

  useEffect(() => {
    const handleLogoUpdate = (e: any) => {
      setLogoUrl(e.detail !== undefined ? e.detail : getPharmacyLogo());
    };
    window.addEventListener('pharmacy_logo_updated', handleLogoUpdate);
    return () => window.removeEventListener('pharmacy_logo_updated', handleLogoUpdate);
  }, []);

  // Key KPI stats
  const pendingOrders = orders.filter((o) => o.status === 'new');
  const processingOrders = orders.filter((o) => o.status === 'processing');
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (o.total || 0), 0);
  const lowStockCount = medicines.filter(
    (m) => ((m.qty1 || 0) + (m.qty2 || 0) || m.qty || 0) <= 2
  ).length;

  return (
    <div className="min-h-screen bg-[#f0f4f9] text-[#15345b] flex flex-col">
      {/* Admin Top Navigation */}
      <header className="bg-[#102a43] text-white sticky top-0 z-40 border-b border-blue-900 shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white border border-white/20 text-[#0755b8] flex items-center justify-center font-bold text-lg shadow-sm overflow-hidden flex-shrink-0 p-0.5">
              <img
                src={logoUrl || DEFAULT_PHARMACY_LOGO}
                alt="شعار الصيدلية"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-black leading-tight">
                  لوحة تحكم إدارة صيدلية د. هبه الشواربي
                </h1>
                {adminRole === 'owner' ? (
                  <span className="bg-amber-400 text-gray-950 text-[11px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                    <Crown className="w-3 h-3 text-amber-900" />
                    <span>👑 صاحب الصيدلية (صلاحيات كاملة)</span>
                  </span>
                ) : (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      <Eye className="w-3 h-3 text-sky-300" />
                      <span>👨‍⚕️ الصيدلي (استعراض فقط)</span>
                    </span>
                    {onSwitchToOwner && (
                      <button
                        type="button"
                        onClick={onSwitchToOwner}
                        className="bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-[10px] px-2.5 py-0.5 rounded-lg transition-transform active:scale-95 cursor-pointer flex items-center gap-1 shadow-xs"
                        title="إدخال رمز صاحب الصيدلية لفتح صلاحيات التعديل والحذف"
                      >
                        <Crown className="w-3 h-3" />
                        <span>دخول صاحب الصيدلية</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
              <p className="text-[11px] text-blue-200">
                {adminRole === 'owner'
                  ? 'صلاحيات كاملة: تعديل المخزون والأسعار • استيراد إكسيل • حذف وإضافة الأصناف • ضبط الإعدادات'
                  : 'وضع الاستعراض للصيدلي: متابعة الطلبات والعملاء • مراجعة النواقص والبدائل (بدون تعديل المخزون)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick alert badge if there are new orders */}
            {pendingOrders.length > 0 && (
              <div
                className="bg-[#f20c69] text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 animate-pulse"
                style={{ backgroundColor: '#f20c69', color: '#ffffff' }}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{pendingOrders.length} طلبات جديدة!</span>
              </div>
            )}

            {/* View Switcher Toggle */}
            <div className="flex items-center bg-[#091b2c] p-1 rounded-xl text-xs border border-[#1e40af]">
              <button
                type="button"
                onClick={onExitAdmin}
                className="px-3 py-1.5 rounded-lg font-bold bg-[#1a4066] text-white hover:bg-[#225282] transition-all flex items-center gap-1 cursor-pointer"
                title="الانتقال لمتجر العميل"
              >
                <span>🛒</span>
                <span>واجهة العميل</span>
              </button>
              <span className="px-3 py-1.5 rounded-lg font-bold bg-[#f20c69] text-white shadow-xs flex items-center gap-1 mr-1">
                <span>⚙️</span>
                <span>لوحة الإدارة</span>
              </span>
            </div>

            {/* Install Desktop App Button */}
            <button
              type="button"
              onClick={handleInstallClick}
              className="flex items-center gap-1.5 bg-[#059669] hover:bg-[#10b981] text-white font-bold px-3.5 py-1.5 rounded-xl text-xs shadow-sm transition-all cursor-pointer"
              style={{ backgroundColor: '#059669', color: '#ffffff' }}
              title="تحميل لوحة الإدارة كبرنامج على جهازك مباشرة"
            >
              <Download className="w-3.5 h-3.5" />
              <span>حمل التطبيق 💻</span>
            </button>

            {/* Sound notification toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playNewOrderNotificationSound();
              }}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                soundEnabled
                  ? 'bg-[#fbbf24] hover:bg-[#fcd34d] text-[#030712] shadow-xs'
                  : 'bg-[#475569] hover:bg-[#64748b] text-white border border-[#94a3b8]'
              }`}
              style={
                soundEnabled
                  ? { backgroundColor: '#fbbf24', color: '#030712' }
                  : { backgroundColor: '#475569', color: '#ffffff' }
              }
              title={soundEnabled ? 'صوت جرس الطلبات مفعل (انقر لكتم الصوت)' : 'صوت جرس الطلبات مكتوم (انقر لتفعيله)'}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundEnabled ? 'جرس الطلبات 🔔' : 'مكتوم 🔕'}</span>
            </button>

            {/* Delivery portal quick launch */}
            {onOpenDelivery && (
              <button
                type="button"
                onClick={onOpenDelivery}
                className="flex items-center gap-1 bg-[#f59e0b] hover:bg-[#d97706] text-[#030712] font-bold px-3.5 py-1.5 rounded-xl text-xs shadow-xs transition-all cursor-pointer"
                style={{ backgroundColor: '#f59e0b', color: '#030712' }}
                title="فتح بوابة شركة التوصيل والمندوبين"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>بوابة التوصيل 🛵</span>
              </button>
            )}

            {/* Links sharing modal trigger */}
            <button
              type="button"
              onClick={() => onOpenLinks('links')}
              className="flex items-center gap-1.5 bg-[#4f46e5] hover:bg-[#6366f1] text-white border border-[#818cf8] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
              style={{ backgroundColor: '#4f46e5', color: '#ffffff' }}
              title="عرض روابط المتجر والإدارة"
            >
              <span>🔗 الروابط والمشاركة</span>
            </button>

            {/* Lock Admin Session */}
            {onLockAdmin && (
              <button
                type="button"
                onClick={onLockAdmin}
                className="flex items-center gap-1 bg-[#be123c] hover:bg-[#9f1239] text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
                style={{ backgroundColor: '#be123c', color: '#ffffff' }}
                title="قفل لوحة الإدارة والخروج"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>قفل اللوحة</span>
              </button>
            )}
          </div>
        </div>

        {/* Admin Tabs */}
        <div className="max-w-7xl mx-auto px-4 border-t border-[#1e40af] flex items-center gap-2 flex-wrap py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer border ${
              activeTab === 'orders'
                ? 'bg-[#f20c69] border-[#f20c69] text-white shadow-md'
                : 'bg-[#1a3f66] hover:bg-[#235284] border-[#3b82f6] text-white'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>طلبات العملاء الواردة</span>
            {pendingOrders.length > 0 && (
              <span className="bg-[#fbbf24] text-[#030712] text-[10px] font-black px-1.5 py-0.2 rounded-full min-w-[18px] text-center">
                {pendingOrders.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer border ${
              activeTab === 'inventory'
                ? 'bg-[#f20c69] border-[#f20c69] text-white shadow-md'
                : 'bg-[#1a3f66] hover:bg-[#235284] border-[#3b82f6] text-white'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>إدارة المخزون والأسعار</span>
            {lowStockCount > 0 && (
              <span className="bg-[#fbbf24] text-[#030712] text-[10px] font-black px-1.5 py-0.2 rounded-full min-w-[18px] text-center">
                {lowStockCount} ناقص
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bulkImagesActive')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer border ${
              activeTab === 'bulkImagesActive'
                ? 'bg-[#f20c69] border-[#f20c69] text-white shadow-md'
                : 'bg-[#0284c7] hover:bg-[#0ea5e9] border-[#38bdf8] text-white shadow-xs'
            }`}
            style={{
              backgroundColor: activeTab === 'bulkImagesActive' ? '#f20c69' : '#0284c7',
              color: '#ffffff',
              borderColor: activeTab === 'bulkImagesActive' ? '#f20c69' : '#38bdf8'
            }}
          >
            <ImageIcon className="w-4 h-4" />
            <span>روابط الصور والمادة الفعالة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('customers')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer border ${
              activeTab === 'customers'
                ? 'bg-[#f20c69] border-[#f20c69] text-white shadow-md'
                : 'bg-[#1a3f66] hover:bg-[#235284] border-[#3b82f6] text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>دليل وسجل العملاء</span>
            {customersCount > 0 && (
              <span className="bg-emerald-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full min-w-[18px] text-center">
                {customersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('missingMedicines')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer border ${
              activeTab === 'missingMedicines'
                ? 'bg-[#f20c69] border-[#f20c69] text-white shadow-md'
                : 'bg-[#1a3f66] hover:bg-[#235284] border-[#3b82f6] text-white'
            }`}
          >
            <Bell className="w-4 h-4 text-pink-300" />
            <span>نواقص وطلبات الأدوية</span>
            {missingRequestsCount > 0 && (
              <span className="bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full min-w-[18px] text-center animate-pulse">
                {missingRequestsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('stats')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer border ${
              activeTab === 'stats'
                ? 'bg-[#f20c69] border-[#f20c69] text-white shadow-md'
                : 'bg-[#1a3f66] hover:bg-[#235284] border-[#3b82f6] text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>إحصائيات وتقارير</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('alternatives')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer border ${
              activeTab === 'alternatives'
                ? 'bg-[#f20c69] border-[#f20c69] text-white shadow-md'
                : 'bg-[#1a3f66] hover:bg-[#235284] border-[#3b82f6] text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>دليل البدائل للصيدلي</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cosmetics')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer border ${
              activeTab === 'cosmetics'
                ? 'bg-[#f20c69] border-[#f20c69] text-white shadow-md'
                : 'bg-[#1a3f66] hover:bg-[#235284] border-[#3b82f6] text-white'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>مستحضرات التجميل</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer border ${
              activeTab === 'settings'
                ? 'bg-[#f20c69] border-[#f20c69] text-white shadow-md'
                : 'bg-[#1a3f66] hover:bg-[#235284] border-[#3b82f6] text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>شعار وإعدادات الصيدلية</span>
          </button>
        </div>
      </header>

      {/* Real-time New Order Alert Banner */}
      {newOrderAlert && (
        <div
          className="text-white px-4 py-3 shadow-lg flex items-center justify-between border-b-2 border-amber-300 animate-in slide-in-from-top duration-300 relative z-30"
          style={{
            backgroundColor: '#0755b8',
            backgroundImage: 'linear-gradient(135deg, #0755b8 0%, #1e40af 50%, #f20c69 100%)',
            color: '#ffffff'
          }}
        >
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center text-2xl animate-bounce">
                🔔
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-black text-sm sm:text-base text-amber-200">
                    طلب جديد وصل الآن للصيدلية! #{newOrderAlert.id}
                  </span>
                  <span className="bg-white/20 px-2 py-0.5 rounded-lg text-xs font-bold text-white">
                    العميل: {newOrderAlert.customerName}
                  </span>
                  <span className="bg-emerald-500 text-white px-2.5 py-0.5 rounded-lg text-xs font-black shadow-xs">
                    {newOrderAlert.total.toFixed(2)} ج.م
                  </span>
                </div>
                <p className="text-[11px] text-blue-100 mt-0.5">
                  تم استلام طلب جديد — غيّر حالته إلى "قيد التجهيز" ليظهر تلقائياً لشركة التوصيل والمندوب لاستلامه فوراً.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('orders');
                  setNewOrderAlert(null);
                }}
                className="bg-amber-400 hover:bg-amber-300 text-gray-950 text-xs font-black px-4 py-2 rounded-xl shadow-md cursor-pointer transition-transform active:scale-95 whitespace-nowrap flex items-center gap-1.5"
              >
                <span>عرض الطلب ومتابعته ←</span>
              </button>
              <button
                type="button"
                onClick={() => setNewOrderAlert(null)}
                className="text-white/80 hover:text-white text-xs px-2 py-1 rounded-lg hover:bg-white/10 cursor-pointer"
                title="إغلاق التنبيه"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real-time New Customer Alert Banner */}
      {newCustomerAlert && (
        <div
          className="text-white px-4 py-2.5 shadow-md flex items-center justify-between border-b border-emerald-500 animate-in slide-in-from-top duration-300"
          style={{
            backgroundColor: '#059669',
            backgroundImage: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
            color: '#ffffff'
          }}
        >
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
              <span className="text-lg">🎉</span>
              <span>عميل جديد سجل في التطبيق الآن:</span>
              <span className="bg-white/20 px-2.5 py-0.5 rounded-lg text-emerald-100 font-black">
                {newCustomerAlert.name}
              </span>
              {newCustomerAlert.phone && (
                <span className="bg-emerald-900/40 px-2 py-0.5 rounded-lg text-xs font-mono" dir="ltr">
                  📞 {newCustomerAlert.phone}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('customers');
                  setNewCustomerAlert(null);
                }}
                className="bg-amber-400 text-gray-950 hover:bg-amber-300 text-xs font-black px-3.5 py-1.5 rounded-xl shadow-xs cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
              >
                عرض سجل العملاء ←
              </button>
              <button
                type="button"
                onClick={() => setNewCustomerAlert(null)}
                className="text-white/80 hover:text-white text-xs px-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real-time Missing Medicine Alert Banner */}
      {missingMedAlert && (
        <div
          className="text-white px-4 py-2.5 shadow-md flex items-center justify-between border-b border-rose-500 animate-in slide-in-from-top duration-300"
          style={{
            backgroundColor: '#e11d48',
            backgroundImage: 'linear-gradient(135deg, #e11d48 0%, #db2777 100%)',
            color: '#ffffff'
          }}
        >
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
              <span className="text-lg">🔔</span>
              <span>عميل يبحث عن دواء غير متوفر:</span>
              <span className="bg-white/20 px-2.5 py-0.5 rounded-lg text-white font-black">
                "{missingMedAlert.med}"
              </span>
              <span className="text-rose-100">
                العميل: {missingMedAlert.name} {missingMedAlert.phone && `(📞 ${missingMedAlert.phone})`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('missingMedicines');
                  setMissingMedAlert(null);
                }}
                className="bg-amber-400 text-gray-950 hover:bg-amber-300 text-xs font-black px-3.5 py-1.5 rounded-xl shadow-xs cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
              >
                عرض طلبات التوفير ←
              </button>
              <button
                type="button"
                onClick={() => setMissingMedAlert(null)}
                className="text-white/80 hover:text-white text-xs px-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Admin Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {/* Statistics & Overview Tab */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#e0ebf8] rounded-3xl p-6 sm:p-8 shadow-sm">
              <h2 className="text-xl font-black text-[#0755b8] mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#f20c69]" />
                <span>ملخص أداء الصيدلية والطلبات</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
                  <div className="flex items-center justify-between text-blue-700 mb-1">
                    <span className="text-xs font-bold">الطلبات الجديدة المعلقة</span>
                    <Clock className="w-4 h-4" />
                  </div>
                  <p className="text-2xl font-black text-blue-900">{pendingOrders.length}</p>
                  <p className="text-[11px] text-blue-600 mt-1">بحاجة إلى تأكيد وتجهيز</p>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                  <div className="flex items-center justify-between text-amber-700 mb-1">
                    <span className="text-xs font-bold">قيد التجهيز / الشحن</span>
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <p className="text-2xl font-black text-amber-900">{processingOrders.length}</p>
                  <p className="text-[11px] text-amber-600 mt-1">في طريقها للعميل</p>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
                  <div className="flex items-center justify-between text-emerald-700 mb-1">
                    <span className="text-xs font-bold">إجمالي المبيعات النشطة</span>
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <p className="text-2xl font-black text-emerald-900">{totalRevenue.toFixed(2)} ج.م</p>
                  <p className="text-[11px] text-emerald-600 mt-1">من طلبات التطبيق</p>
                </div>

                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
                  <div className="flex items-center justify-between text-rose-700 mb-1">
                    <span className="text-xs font-bold">أصناف قاربت على النفاد</span>
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <p className="text-2xl font-black text-rose-900">{lowStockCount}</p>
                  <p className="text-[11px] text-rose-600 mt-1">أقل من أو يساوي 2 وحدات</p>
                </div>
              </div>
            </div>

            {/* Quick Actions Card */}
            <div className="bg-white border border-[#e0ebf8] rounded-3xl p-6 shadow-sm">
              <h3 className="font-bold text-sm text-gray-700 mb-3">إجراءات سريعة للصيدلي:</h3>
              <div className="flex gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="bg-[#0755b8] hover:bg-[#06479b] text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
                >
                  فتح قائمة الطلبات ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('customers')}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>سجل ودليل العملاء ({customersCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('missingMedicines')}
                  className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>نواقص الأدوية ({missingRequestsCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('inventory')}
                  className="bg-[#f20c69] hover:bg-[#d8085b] text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
                >
                  فحص وتعديل المخزون ({medicines.length} صنف)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('alternatives')}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer shadow-xs"
                >
                  البحث في دليل البدائل
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Orders Management Tab */}
        {activeTab === 'orders' && (
          <AdminOrdersManager
            orders={orders}
            onUpdateOrders={onUpdateOrders}
            onRefresh={onRefreshOrders}
          />
        )}

        {/* Customers Management Tab */}
        {activeTab === 'customers' && (
          <CustomersManager orders={orders} />
        )}

        {/* Missing Medicines & Requests Tab */}
        {activeTab === 'missingMedicines' && (
          <MissingMedicinesManager
            onOpenInventoryForMedicine={() => {
              setActiveTab('inventory');
            }}
          />
        )}

        {/* Inventory Management Tab */}
        {activeTab === 'inventory' && (
          <InventoryManager
            medicines={medicines}
            onUpdateMedicines={onUpdateMedicines}
            onPreviewCustomerStore={onExitAdmin}
            onOpenBulkImagesActive={() => setActiveTab('bulkImagesActive')}
            adminRole={adminRole}
            onSwitchToOwner={onSwitchToOwner}
          />
        )}

        {/* Dedicated Quick Bulk Images & Active Ingredients Editor Page */}
        {activeTab === 'bulkImagesActive' && (
          <BulkImagesActiveEditor
            medicines={medicines}
            onUpdateMedicines={onUpdateMedicines}
            isReadOnly={adminRole === 'pharmacist'}
            onBackToInventory={() => setActiveTab('inventory')}
          />
        )}

        {/* Alternatives Tab */}
        {activeTab === 'alternatives' && (
          <DrugAlternatives
            medicines={medicines}
            onAddToCart={onAddToCart || (() => {})}
          />
        )}

        {/* Cosmetics Tab */}
        {activeTab === 'cosmetics' && (
          <CosmeticsManager />
        )}

        {/* Pharmacy Logo & Settings Tab */}
        {activeTab === 'settings' && (
          adminRole === 'owner' ? (
            <PharmacySettingsTab />
          ) : (
            <div className="bg-white border border-[#e0ebf8] rounded-3xl p-8 sm:p-12 text-center max-w-xl mx-auto shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center mb-4">
                <Lock className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-gray-800 mb-2">
                قسم محمي: مخصص لصاحب الصيدلية فقط 👑
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed mb-6">
                أنت مسجل حالياً برمز الصيدلي (وضع الاستعراض فقط). لتعديل شعار الصيدلية، بيانات الاتصال، وكلمات مرور وأمان النظام، يرجى التبديل لحساب صاحب الصيدلية.
              </p>
              {onSwitchToOwner && (
                <button
                  type="button"
                  onClick={onSwitchToOwner}
                  className="bg-amber-400 hover:bg-amber-300 text-gray-950 font-black px-6 py-3 rounded-2xl transition-all shadow-md cursor-pointer flex items-center gap-2 mx-auto active:scale-95"
                >
                  <Crown className="w-5 h-5 text-amber-900" />
                  <span>دخول بكلمة مرور صاحب الصيدلية</span>
                </button>
              )}
            </div>
          )
        )}
      </main>
    </div>
  );
};
