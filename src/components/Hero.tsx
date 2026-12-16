import React, { useState, useEffect } from 'react';
import { Search, X, Camera, Bell, Check, Heart, ArrowLeft, Sparkles } from 'lucide-react';
import { getPharmacyLogo } from '../services/api';
import { DEFAULT_PHARMACY_LOGO } from '../constants/logo';
import { VoiceSearchButton } from './VoiceSearchButton';

interface HeroProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  onOpenPrescription?: () => void;
  onOpenRequestMissing?: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onOpenPrescription,
  onOpenRequestMissing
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
    <section className="relative mt-3 mb-6 bg-[#f8fbff] border border-blue-100/90 rounded-3xl p-5 sm:p-8 shadow-xs overflow-hidden">
      {/* Soft circular background accent */}
      <div className="absolute -left-16 -top-16 w-80 h-80 rounded-full bg-blue-100/40 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col-reverse lg:flex-row items-center justify-between gap-6 lg:gap-10">
        {/* Left side (Desktop): Official Pharmacy Brand Emblem */}
        <div className="hidden lg:flex flex-col items-center justify-center shrink-0 w-64">
          <div className="relative">
            <div className="w-40 h-40 rounded-full bg-white border-2 border-blue-100 p-3 shadow-sm flex items-center justify-center overflow-hidden">
              <img
                src={logoUrl || DEFAULT_PHARMACY_LOGO}
                alt="شعار صيدلية د. هبه الشواربي"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <span className="bg-[#f20c69] text-white text-xs font-bold px-3 py-1 rounded-full shadow-xs flex items-center gap-1">
                <span>+</span>
                <span>صيدلية معتمدة ورسمية</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right side: Main Search & Hero Actions */}
        <div className="w-full lg:max-w-2xl text-right">
          {/* Main Title & Subtitle */}
          <div className="text-center sm:text-right mb-4">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0755b8] tracking-tight mb-1">
              اطلب دواءك بسهولة وأمان
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              ابحث عن الدواء بالاسم أو المادة الفعالة أو بصوتك عبر الميكروفون
            </p>
          </div>

          {/* Search Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit();
            }}
            className="flex items-center gap-2 bg-white border border-slate-200/90 p-1.5 rounded-2xl shadow-xs focus-within:border-[#0755b8] focus-within:ring-2 focus-within:ring-blue-100 transition-all mb-3.5"
          >
            {/* Magenta Search Submit Button (Right in RTL layout) */}
            <button
              type="submit"
              className="bg-[#f20c69] hover:bg-[#d8085b] active:scale-95 text-white font-bold text-sm px-6 py-2.5 rounded-xl shadow-xs transition-all shrink-0 cursor-pointer"
            >
              بحث
            </button>

            {/* Voice Search & Camera */}
            <div className="flex items-center gap-1 shrink-0 px-1">
              <VoiceSearchButton
                onTranscript={(transcript) => onSearchChange(transcript)}
                onSearchSubmit={onSearchSubmit}
                size="md"
              />

              {onOpenPrescription && (
                <button
                  type="button"
                  onClick={onOpenPrescription}
                  className="p-1.5 rounded-xl text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                  title="تصوير ورفع الروشتة"
                >
                  <Camera className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Input */}
            <div className="flex-1 flex items-center min-w-0 pr-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="ابحث باسم الدواء أو اضغط المايك وتحدث..."
                className="w-full bg-transparent border-none outline-none text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 font-medium text-right"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                  title="مسح"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>

          {/* Green Prescription Upload Card (Matching Untitled_b4a3180f.jpg) */}
          {onOpenPrescription && (
            <div className="bg-[#096b4f] text-white rounded-2xl p-3.5 sm:p-4 mb-3 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-right">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center shrink-0 border border-white/20">
                  <Camera className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm sm:text-base text-white">
                      معاك روشتة دكتور؟ صوّرها أو ارفعها هنا
                    </h3>
                    <span className="bg-amber-300 text-amber-950 text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>ذكاء اصطناعي</span>
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-emerald-100 mt-0.5">
                    هنقرأ خط الطبيب ونطلعلك كل الأدوية المتوفرة بالصيدلية لإضافتها للسلة فوراً!
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenPrescription}
                className="w-full sm:w-auto bg-amber-400 hover:bg-amber-300 text-gray-950 active:scale-95 font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 border border-amber-300"
              >
                <Camera className="w-4 h-4" />
                <span>ارفع الروشتة</span>
              </button>
            </div>
          )}

          {/* Request Missing Medicine Pill */}
          {onOpenRequestMissing && (
            <div className="flex justify-center sm:justify-start mb-3">
              <button
                type="button"
                onClick={onOpenRequestMissing}
                className="w-full sm:w-auto bg-amber-50 hover:bg-amber-100 border-2 border-amber-400 text-amber-950 text-xs font-black py-2 px-4 rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5 text-amber-700" />
                <span>دواؤك غير متوفر؟ اضغط هنا لطلب توفيره وسنتواصل معك</span>
              </button>
            </div>
          )}

          {/* Quick Common Symptoms Checkbox-style Pills */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-700 mb-3 justify-center sm:justify-start">
            <span className="font-bold text-slate-600 ml-1">أعراض شائعة:</span>
            {[
              { label: 'خافض حرارة', query: 'خافض حراره' },
              { label: 'مسكن للصداع', query: 'دوا للصداع' },
              { label: 'خافض حرارة للأطفال', query: 'خافض حراره للاطفال' },
              { label: 'علاج البرد والإنفلونزا', query: 'دوا للبرد' },
              { label: 'علاج الحموضة', query: 'علاج للحموضة' },
              { label: 'مطهر معوي', query: 'مطهر معوي' }
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onSearchChange(item.query);
                  onSearchSubmit();
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#e8f2ff] hover:bg-[#0755b8] text-[#0755b8] hover:text-white border border-[#96c0f6] font-bold text-[11px] transition-all cursor-pointer shadow-2xs"
              >
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Trust Highlights Strip */}
          <div className="flex items-center gap-3 sm:gap-6 flex-wrap text-[11px] text-slate-500 font-medium justify-center sm:justify-start pt-1 border-t border-slate-200/60">
            <span className="flex items-center gap-1 text-emerald-700 font-bold">
              <Check className="w-3.5 h-3.5" />
              <span>منتجات موثوقة ومفحوصة</span>
            </span>
            <span className="flex items-center gap-1 text-blue-700 font-bold">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              <span>رعاية صيدلانية واهتمام</span>
            </span>
            <span className="flex items-center gap-1 text-indigo-700 font-bold">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>طلب سهل وتوصيل سريع</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
