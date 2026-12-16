import React, { useState, useEffect } from 'react';
import {
  Download,
  Smartphone,
  X,
  Share2,
  PlusSquare,
  ExternalLink,
  CheckCircle2,
  Copy,
  Check,
  MoreVertical,
  Sparkles,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getPharmacyLogo } from '../services/api';
import { DEFAULT_PHARMACY_LOGO } from '../constants/logo';

interface AppInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  fromQr?: boolean;
}

export const AppInstallModal: React.FC<AppInstallModalProps> = ({
  isOpen,
  onClose,
  fromQr = false,
}) => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    isChromeIOS,
    install,
  } = usePWAInstall();

  const [logoUrl, setLogoUrl] = useState<string>(() => getPharmacyLogo() || DEFAULT_PHARMACY_LOGO);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);

  useEffect(() => {
    const handleLogoUpdate = (e: any) => {
      setLogoUrl(e.detail || getPharmacyLogo() || DEFAULT_PHARMACY_LOGO);
    };
    window.addEventListener('pharmacy_logo_updated', handleLogoUpdate);
    return () => window.removeEventListener('pharmacy_logo_updated', handleLogoUpdate);
  }, []);

  if (!isOpen || isInstalled) return null;

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://hebaelshawarby.com';
  const cleanInstallUrl = `${currentOrigin}/?install=app`;
  const androidChromeIntentUrl = `intent://${currentOrigin.replace(/^https?:\/\//, '')}/?install=app#Intent;scheme=https;package=com.android.chrome;end`;

  const handleDirectInstall = async () => {
    const res = await install();
    if (res === 'accepted') {
      setInstallSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    }
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(cleanInstallUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#071b2a]/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border-2 border-[#bfdbfe] my-auto animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Top App Brand Header */}
        <div
          className="relative p-5 sm:p-6 text-white text-center"
          style={{
            backgroundColor: '#0755b8',
            backgroundImage: 'linear-gradient(135deg, #0755b8 0%, #0d47a1 55%, #f20c69 100%)',
            color: '#ffffff',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="absolute top-3.5 left-3.5 w-8 h-8 rounded-full bg-[#091b2c]/50 hover:bg-[#091b2c]/80 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-20 h-20 mx-auto rounded-2xl bg-white p-1.5 shadow-xl border-2 border-[#fbbf24] mb-3 flex items-center justify-center overflow-hidden">
            <img
              src={logoUrl}
              alt="تطبيق صيدلية د. هبه الشواربي"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 bg-[#059669] text-white text-[11px] font-black px-3 py-0.5 rounded-full shadow-xs mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#fde68a]" />
            <span>{fromQr ? 'تم مسح الكود بنجاح — تثبيت التطبيق' : 'تطبيق صيدلية د. هبه الشواربي'}</span>
          </div>

          <h3 className="text-lg sm:text-xl font-black leading-snug">
            تثبيت التطبيق على هاتفك كبرنامج مستقل
          </h3>
          <p className="text-xs text-[#dbeafe] mt-1">
            يفتح بملء الشاشة بدون شريط المتصفح مثل أي تطبيق على موبايلك 📱
          </p>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {installSuccess ? (
            <div className="p-5 rounded-2xl bg-[#ecfdf5] border-2 border-[#10b981] text-center space-y-2">
              <CheckCircle2 className="w-12 h-12 text-[#059669] mx-auto" />
              <h4 className="font-black text-base text-[#064e3b]">
                جاري تثبيت أيقونة الصيدلية على هاتفك!
              </h4>
              <p className="text-xs text-[#047857]">
                ستجد أيقونة «صيدلية هبه» على الشاشة الرئيسية وتفتح كتطبيق مستقل.
              </p>
            </div>
          ) : (
            <>
              {/* Direct Native Install Button (Android Chrome / Desktop Edge/Chrome) */}
              {isInstallable && (
                <button
                  type="button"
                  onClick={handleDirectInstall}
                  className="w-full py-3.5 px-4 rounded-2xl font-black text-sm sm:text-base text-white shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 border-2 border-[#6ee7b7]"
                  style={{
                    backgroundColor: '#059669',
                    backgroundImage: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
                    color: '#ffffff',
                  }}
                >
                  <Download className="w-5 h-5" />
                  <span>📲 تثبيت التطبيق الآن (ضغطة واحدة)</span>
                </button>
              )}

              {/* In-App Browser (QR scanner / WhatsApp / Messenger) Alert on Android */}
              {isAndroid && isInAppBrowser && (
                <div className="bg-[#fffbeb] border-2 border-[#f59e0b] rounded-2xl p-4 space-y-2.5">
                  <p className="text-xs font-black text-[#78350f]">
                    ⚠️ أنت تفتح الرابط من داخل كاميرا أو برنامج محادثة:
                  </p>
                  <p className="text-xs text-[#92400e] leading-relaxed">
                    لتثبيت الصيدلية <b>كتطبيق حقيقي بدون شريط متصفح</b>، افتح الرابط أولاً في متصفح <b>Google Chrome</b> بضغطة واحدة:
                  </p>
                  <a
                    href={androidChromeIntentUrl}
                    className="w-full py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm text-white flex items-center justify-center gap-2 shadow-md"
                    style={{ backgroundColor: '#0755b8', color: '#ffffff' }}
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>فتح في Google Chrome لتثبيت التطبيق</span>
                  </a>
                </div>
              )}

              {/* iPhone / iPad Instructions */}
              {isIOS ? (
                <div className="bg-[#f8fbff] border-2 border-[#bfdbfe] rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-[#0755b8] font-black text-sm">
                    <Smartphone className="w-4 h-4 text-[#f20c69]" />
                    <span>تثبيت التطبيق على الآيفون (يفتح كبرنامج كامل):</span>
                  </div>

                  {isChromeIOS && (
                    <div className="bg-[#fffbeb] border border-[#fcd34d] rounded-xl p-2.5 text-[11px] text-[#78350f] space-y-2">
                      <p className="font-bold">
                        ملاحظة لآيفون: التثبيت كتطبيق مستقل يتم عبر متصفح <b>Safari</b>. انسخ الرابط وافتحه في Safari:
                      </p>
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="w-full py-1.5 px-3 rounded-lg bg-[#0755b8] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedUrl ? 'تم نسخ الرابط! افتحه في Safari' : 'نسخ الرابط لفتحه في Safari'}</span>
                      </button>
                    </div>
                  )}

                  <div className="space-y-2 text-xs text-[#1e293b]">
                    <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#e2e8f0]">
                      <span className="w-5 h-5 rounded-full bg-[#0755b8] text-white font-black text-[11px] flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span className="flex items-center gap-1 flex-wrap">
                        اضغط على زر <b>المشاركة (Share)</b> <Share2 className="w-3.5 h-3.5 text-[#0755b8] inline" /> في أسفل متصفح Safari.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#e2e8f0]">
                      <span className="w-5 h-5 rounded-full bg-[#0755b8] text-white font-black text-[11px] flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span className="flex items-center gap-1 flex-wrap">
                        اختر <b>«إضافة إلى الصفحة الرئيسية»</b> <PlusSquare className="w-3.5 h-3.5 text-[#0755b8] inline" /> ثم اضغط <b>«إضافة» (Add)</b>.
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Android / Desktop fallback guide when native button didn't auto-fire */
                !isInstallable && (
                  <div className="bg-[#f8fbff] border-2 border-[#bfdbfe] rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-[#0755b8] font-black text-sm">
                      <Smartphone className="w-4 h-4 text-[#f20c69]" />
                      <span>خطوات التثبيت كتطبيق مستقل (بدون شريط متصفح):</span>
                    </div>
                    <div className="space-y-2 text-xs text-[#1e293b]">
                      <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#e2e8f0]">
                        <span className="w-5 h-5 rounded-full bg-[#0755b8] text-white font-black text-[11px] flex items-center justify-center shrink-0">
                          1
                        </span>
                        <span className="flex items-center gap-1 flex-wrap">
                          اضغط على زر القائمة <MoreVertical className="w-3.5 h-3.5 text-[#0755b8] inline" /> <b>(الثلاث نقاط ⋮)</b> أعلى يسار/يمين متصفح Chrome.
                        </span>
                      </div>
                      <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#e2e8f0]">
                        <span className="w-5 h-5 rounded-full bg-[#0755b8] text-white font-black text-[11px] flex items-center justify-center shrink-0">
                          2
                        </span>
                        <span>
                          اختر <b>«تثبيت التطبيق» (Install app)</b> أو <b>«الإضافة إلى الشاشة الرئيسية»</b> ثم <b>«تثبيت»</b>.
                        </span>
                      </div>
                    </div>
                  </div>
                )
              )}

              {/* App Features Mini Checklist */}
              <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold text-[#334155]">
                <div className="bg-[#f1f5f9] p-2 rounded-xl border border-[#cbd5e1]">
                  🚀 فتح سريع كبرنامج
                </div>
                <div className="bg-[#f1f5f9] p-2 rounded-xl border border-[#cbd5e1]">
                  📱 بدون شريط متصفح
                </div>
                <div className="bg-[#f1f5f9] p-2 rounded-xl border border-[#cbd5e1]">
                  💊 مساحة خفيفة جداً
                </div>
              </div>
            </>
          )}

          {/* Dismiss / Browse Store */}
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl bg-[#e2e8f0] hover:bg-[#cbd5e1] text-[#0f172a] font-bold text-xs sm:text-sm cursor-pointer transition-colors"
          >
            متابعة تصفح الصيدلية الآن
          </button>
        </div>
      </div>
    </div>
  );
};
