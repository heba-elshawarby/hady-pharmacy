import React, { useState, useEffect } from 'react';
import { ShoppingBag, User, LogOut, Camera, ShieldCheck, Download } from 'lucide-react';
import { AuthSession, CustomerProfile } from '../types';
import { getPharmacyLogo } from '../services/api';
import { DEFAULT_PHARMACY_LOGO } from '../constants/logo';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  session: AuthSession | null;
  profile: CustomerProfile | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenAdmin?: () => void;
  onOpenLinks?: () => void;
  onScrollToOrders: () => void;
  onOpenPrescription?: () => void;
  onOpenInstall?: () => void;
  onDownloadApp?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  cartCount,
  onOpenCart,
  session,
  profile,
  onOpenAuth,
  onLogout,
  onScrollToOrders,
  onOpenPrescription,
  onOpenAdmin,
  onOpenInstall,
  onDownloadApp
}) => {
  const [logoUrl, setLogoUrl] = useState<string>(() => getPharmacyLogo() || DEFAULT_PHARMACY_LOGO);

  useEffect(() => {
    const handleLogoUpdate = (e: any) => {
      setLogoUrl(e.detail || getPharmacyLogo() || DEFAULT_PHARMACY_LOGO);
    };
    window.addEventListener('pharmacy_logo_updated', handleLogoUpdate);
    return () => window.removeEventListener('pharmacy_logo_updated', handleLogoUpdate);
  }, []);

  return (
    <header className="bg-white border-b border-[#dbeaff] shadow-[0_4px_18px_rgba(7,85,184,0.06)] sticky top-0 z-40">
      {/* Main Customer Header */}
      <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white border-2 border-[#f3d5e2] shadow-[0_4px_16px_rgba(7,85,184,0.12)] flex items-center justify-center overflow-hidden flex-shrink-0 p-1">
              <img
                src={logoUrl || DEFAULT_PHARMACY_LOGO}
                alt="شعار صيدلية د. هبه الشواربي"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-[#0755b8] leading-tight">
                  صيدلية د. هبه الشواربي
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 bg-blue-50 text-[#0755b8] text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border border-blue-200">
                  hebaelshawarby.com
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#f20c69]">خدمتك الدوائية بسهولة وأمان</p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Upload Prescription Button */}
            {onOpenPrescription && (
              <button
                type="button"
                onClick={onOpenPrescription}
                className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-white px-3 sm:px-4 py-2 rounded-xl transition-all shadow-md cursor-pointer border border-emerald-300 active:scale-95 hover:brightness-110"
                style={{
                  backgroundColor: '#059669',
                  backgroundImage: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
                  color: '#ffffff'
                }}
                title="فحص وقراءة روشتة الطبيب بالذكاء الاصطناعي"
              >
                <Camera className="w-4 h-4 text-white" />
                <span className="whitespace-nowrap font-bold">ارفع روشتة</span>
              </button>
            )}

            {/* My Orders quick button */}
            <button
              type="button"
              onClick={onScrollToOrders}
              className="text-xs sm:text-sm font-bold bg-[#0755b8] hover:bg-[#06479b] text-white border border-[#06479b] px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow-sm whitespace-nowrap shrink-0"
            >
              📦 طلباتي
            </button>

            {/* Single Direct Download App Button */}
            {(onDownloadApp || onOpenInstall) && (
              <button
                type="button"
                onClick={onDownloadApp || onOpenInstall}
                className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-white bg-gradient-to-r from-[#059669] to-[#0d9488] hover:brightness-110 border border-[#34d399] px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow-md active:scale-95 whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: '#059669',
                  backgroundImage: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
                  color: '#ffffff'
                }}
                title="تحميل وتثبيت التطبيق كتطبيق مستقل على جهازك"
              >
                <Download className="w-4 h-4 text-white" />
                <span className="font-bold">حمل التطبيق</span>
              </button>
            )}

            {/* User Account */}
            {session ? (
              <div className="flex items-center gap-2 bg-[#e4efff] border border-[#9fc4f7] px-3 py-1.5 rounded-xl text-xs sm:text-sm">
                <div className="w-7 h-7 rounded-full bg-[#0755b8] text-white flex items-center justify-center font-bold text-xs">
                  <User className="w-4 h-4" />
                </div>
                <div className="hidden sm:block text-right">
                  <p className="font-bold text-[#0755b8] leading-tight text-xs">
                    {profile?.full_name || session.user.email}
                  </p>
                  {profile?.customer_number && (
                    <p className="text-[10px] text-gray-600">رقم العميل: {profile.customer_number}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  title="تسجيل الخروج"
                  className="bg-rose-600 hover:bg-rose-700 text-white p-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 bg-[#102a43] hover:bg-[#1a3d5f] text-white border border-[#102a43] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-sm whitespace-nowrap shrink-0"
              >
                <User className="w-4 h-4 text-white" />
                <span>حسابي</span>
              </button>
            )}

            {/* Cart Trigger */}
            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex items-center gap-2 bg-[#0755b8] hover:bg-[#06479b] text-white px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-[0_4px_12px_rgba(7,85,184,0.25)] transition-all cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">السلة</span>
              <span className="bg-[#f20c69] text-white text-xs font-black min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            </button>

            {/* Direct Admin Portal Button */}
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="flex items-center gap-1.5 bg-[#f20c69] hover:bg-[#d8085b] text-white px-3 py-2 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
                title="الدخول المباشر إلى لوحة تحكم إدارة الصيدلية"
              >
                <ShieldCheck className="w-4 h-4" />
                <span className="hidden md:inline">الإدارة</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
