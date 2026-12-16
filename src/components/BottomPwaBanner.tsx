import React, { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getPharmacyLogo } from '../services/api';
import { DEFAULT_PHARMACY_LOGO } from '../constants/logo';

interface BottomPwaBannerProps {
  onOpenInstallModal?: () => void;
}

export const BottomPwaBanner: React.FC<BottomPwaBannerProps> = ({ onOpenInstallModal }) => {
  const { isInstalled, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string>(() => getPharmacyLogo() || DEFAULT_PHARMACY_LOGO);

  useEffect(() => {
    const handleLogoUpdate = (e: any) => {
      setLogoUrl(e.detail || getPharmacyLogo() || DEFAULT_PHARMACY_LOGO);
    };
    window.addEventListener('pharmacy_logo_updated', handleLogoUpdate);
    return () => window.removeEventListener('pharmacy_logo_updated', handleLogoUpdate);
  }, []);

  // If already installed as standalone app or dismissed, do not show
  if (isInstalled || dismissed) {
    return null;
  }

  const handleInstallClick = async () => {
    try {
      const outcome = await install();
      if (outcome === 'manual' && onOpenInstallModal) {
        onOpenInstallModal();
      }
    } catch (e) {
      console.warn('Install prompt error:', e);
      onOpenInstallModal?.();
    }
  };

  return (
    <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-50 animate-in slide-in-from-bottom-4 duration-300">
      <div className="bg-white border-2 border-[#10b981] rounded-2xl p-3 shadow-[0_8px_30px_rgba(7,85,184,0.18)] flex items-center justify-between gap-3">
        {/* Logo & Text */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-white border border-[#f3d5e2] shadow-sm flex items-center justify-center shrink-0 overflow-hidden p-0.5">
            <img
              src={logoUrl}
              alt="شعار الصيدلية"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-black text-[#0755b8] truncate flex items-center gap-1.5">
              <span>ثبّت تطبيق الصيدلية</span>
              <span className="bg-[#d1fae5] text-[#065f46] text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                مجاناً
              </span>
            </h4>
            <p className="text-[11px] text-[#64748b] truncate">
              يفتح كتطبيق مستقل بدون شريط المتصفح
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleInstallClick}
            className="bg-[#059669] hover:bg-[#047857] active:scale-95 text-white font-black text-xs sm:text-sm py-2 px-3.5 rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: '#059669', color: '#ffffff' }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>تثبيت</span>
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            title="إغلاق"
            className="text-[#64748b] hover:text-[#0f172a] p-1.5 rounded-lg hover:bg-[#f1f5f9] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
