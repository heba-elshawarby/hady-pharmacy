import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, Eye, EyeOff, KeyRound, ArrowRight, Loader2, Crown } from 'lucide-react';
import { AdminRole } from '../types';
import {
  AdminAuthConfig,
  fetchAdminAuthConfig,
  saveAdminPasswords,
  verifyAdminPassword,
} from '../utils/adminAuth';
import { getPharmacyLogo } from '../services/api';
import { DEFAULT_PHARMACY_LOGO } from '../constants/logo';

interface AdminAuthGateProps {
  onSuccess: (role: AdminRole, config: AdminAuthConfig) => void;
  onExitToStore: () => void;
  requireOwnerOnly?: boolean;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  onSuccess,
  onExitToStore,
  requireOwnerOnly = false,
}) => {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<AdminAuthConfig | null>(null);

  // Login form state
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // First-time setup state
  const [newOwnerPassword, setNewOwnerPassword] = useState('');
  const [confirmOwnerPassword, setConfirmOwnerPassword] = useState('');
  const [newPharmacistPassword, setNewPharmacistPassword] = useState('');
  const [showSetupPasswords, setShowSetupPasswords] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const logoUrl = getPharmacyLogo() || DEFAULT_PHARMACY_LOGO;

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const loaded = await fetchAdminAuthConfig();
      if (active) {
        setConfig(loaded);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    const candidate = passwordInput.trim();
    if (!candidate) {
      setErrorMsg('يرجى إدخال كلمة المرور للمتابعة.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const role = await verifyAdminPassword(candidate, config);
      if (!role) {
        setErrorMsg('كلمة المرور غير صحيحة. يرجى التأكد والمحاولة مرة أخرى.');
        setSubmitting(false);
        return;
      }
      if (requireOwnerOnly && role !== 'owner') {
        setErrorMsg('هذا القسم مخصص لصاحب الصيدلية فقط. يرجى إدخال كلمة مرور صاحب الصيدلية.');
        setSubmitting(false);
        return;
      }
      setPasswordInput('');
      onSuccess(role, config);
    } catch (err: any) {
      setErrorMsg(err?.message || 'حدث خطأ أثناء التحقق من كلمة المرور.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFirstSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanOwner = newOwnerPassword.trim();
    const cleanConfirm = confirmOwnerPassword.trim();
    const cleanPharm = newPharmacistPassword.trim();

    if (cleanOwner.length < 4) {
      setErrorMsg('كلمة المرور يجب أن لا تقل عن 4 أحرف أو أرقام.');
      return;
    }
    if (cleanOwner !== cleanConfirm) {
      setErrorMsg('كلمة المرور وتأكيد كلمة المرور غير متطابقين.');
      return;
    }
    if (cleanPharm && cleanPharm.length < 4) {
      setErrorMsg('كلمة مرور الصيدلي (إن وُجدت) يجب أن لا تقل عن 4 أحرف أو أرقام.');
      return;
    }
    if (cleanPharm && cleanPharm === cleanOwner) {
      setErrorMsg('كلمة مرور الصيدلي يجب أن تكون مختلفة عن كلمة مرور صاحب الصيدلية.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await saveAdminPasswords(cleanOwner, cleanPharm || undefined);
      setConfig(saved);
      onSuccess('owner', saved);
    } catch (err: any) {
      setErrorMsg(err?.message || 'تعذر حفظ كلمة المرور، يرجى المحاولة مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f4f9] flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border-2 border-[#bfdbfe]">
        {/* Header */}
        <div
          className="p-6 text-white text-center"
          style={{
            backgroundColor: '#102a43',
            backgroundImage: 'linear-gradient(135deg, #102a43 0%, #0755b8 100%)',
            color: '#ffffff',
          }}
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-white p-1.5 shadow-lg border-2 border-[#fbbf24] mb-3 flex items-center justify-center overflow-hidden">
            <img src={logoUrl} alt="شعار الصيدلية" className="w-full h-full object-contain" />
          </div>
          <h2 className="text-lg sm:text-xl font-black">
            لوحة تحكم إدارة صيدلية د. هبه الشواربي
          </h2>
          <p className="text-xs text-[#bfdbfe] mt-1">
            {loading
              ? 'جاري التحقق من إعدادات الحماية...'
              : config
              ? 'منطقة محمية بكلمة المرور الخاصة بك'
              : 'إعداد كلمة المرور الخاصة بك لأول مرة'}
          </p>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {loading ? (
            <div className="py-8 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#0755b8] animate-spin mx-auto" />
              <p className="text-xs font-bold text-[#475569]">جاري تحميل إعدادات الأمان...</p>
            </div>
          ) : !config ? (
            /* First-time Admin Password Creation Form */
            <form onSubmit={handleFirstSetupSubmit} className="space-y-4">
              <div className="bg-[#eff6ff] border border-[#bfdbfe] rounded-2xl p-3.5 text-xs text-[#1e3a8a] leading-relaxed">
                <div className="flex items-center gap-1.5 font-black mb-1 text-[#0755b8]">
                  <KeyRound className="w-4 h-4" />
                  <span>أنشئ كلمة المرور الخاصة بك</span>
                </div>
                <p>
                  هذه أول مرة تفتح فيها لوحة الإدارة. اختر كلمة مرور سرية خاصة بك لحماية المخزون والأسعار والطلبات (تُحفظ بشكل مشفر وتعمل على كل أجهزتك).
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                  كلمة مرور صاحب الصيدلية (المدير) *
                </label>
                <div className="flex items-center gap-2 border-2 border-[#cbd5e1] focus-within:border-[#0755b8] rounded-xl px-3 py-2.5 bg-[#f8fafc] focus-within:bg-white transition-all">
                  <Crown className="w-4 h-4 text-[#d97706] shrink-0" />
                  <input
                    type={showSetupPasswords ? 'text' : 'password'}
                    value={newOwnerPassword}
                    onChange={(e) => setNewOwnerPassword(e.target.value)}
                    placeholder="اكتب كلمة المرور الجديدة (4 أحرف أو أكثر)..."
                    className="w-full text-sm outline-none bg-transparent"
                    autoFocus
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSetupPasswords(!showSetupPasswords)}
                    className="text-[#64748b] hover:text-[#0f172a] cursor-pointer p-1"
                    title={showSetupPasswords ? 'إخفاء' : 'إظهار'}
                  >
                    {showSetupPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                  تأكيد كلمة مرور صاحب الصيدلية *
                </label>
                <div className="flex items-center gap-2 border-2 border-[#cbd5e1] focus-within:border-[#0755b8] rounded-xl px-3 py-2.5 bg-[#f8fafc] focus-within:bg-white transition-all">
                  <Lock className="w-4 h-4 text-[#0755b8] shrink-0" />
                  <input
                    type={showSetupPasswords ? 'text' : 'password'}
                    value={confirmOwnerPassword}
                    onChange={(e) => setConfirmOwnerPassword(e.target.value)}
                    placeholder="أعد كتابة كلمة المرور للتأكيد..."
                    className="w-full text-sm outline-none bg-transparent"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1.5">
                  كلمة مرور إضافية للصيدلي الموظف (اختياري — استعراض فقط)
                </label>
                <div className="flex items-center gap-2 border border-[#cbd5e1] focus-within:border-[#0755b8] rounded-xl px-3 py-2 bg-[#f8fafc] focus-within:bg-white transition-all">
                  <Lock className="w-4 h-4 text-[#64748b] shrink-0" />
                  <input
                    type={showSetupPasswords ? 'text' : 'password'}
                    value={newPharmacistPassword}
                    onChange={(e) => setNewPharmacistPassword(e.target.value)}
                    placeholder="اتركه فارغاً إذا كنت تدخل وحدك فقط..."
                    className="w-full text-xs outline-none bg-transparent"
                    dir="ltr"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-[#ffe4e6] border border-[#fda4af] text-[#9f1239] text-xs font-bold">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl font-black text-sm text-white shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#059669', color: '#ffffff' }}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{submitting ? 'جاري الحفظ...' : 'حفظ كلمة المرور والدخول للوحة الإدارة'}</span>
              </button>
            </form>
          ) : (
            /* Password Login Form */
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                  أدخل كلمة مرور لوحة الإدارة
                </label>
                <div className="flex items-center gap-2 border-2 border-[#cbd5e1] focus-within:border-[#0755b8] rounded-xl px-3 py-2.5 bg-[#f8fafc] focus-within:bg-white transition-all">
                  <Lock className="w-4 h-4 text-[#0755b8] shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="اكتب كلمة المرور التي قمت بإنشائها..."
                    className="w-full text-sm outline-none bg-transparent"
                    autoFocus
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[#64748b] hover:text-[#0f172a] cursor-pointer p-1"
                    title={showPassword ? 'إخفاء' : 'إظهار'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errorMsg && (
                  <p className="text-xs text-[#be123c] bg-[#ffe4e6] border border-[#fda4af] rounded-xl p-2 mt-2 font-bold">
                    {errorMsg}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl font-black text-sm text-white shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#0755b8', color: '#ffffff' }}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{submitting ? 'جاري التحقق...' : 'دخول لوحة الإدارة'}</span>
              </button>
            </form>
          )}

          <div className="pt-2 border-t border-[#e2e8f0]">
            <button
              type="button"
              onClick={onExitToStore}
              className="w-full py-2.5 px-4 rounded-xl bg-[#e2e8f0] hover:bg-[#cbd5e1] text-[#0f172a] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>العودة لمتجر العملاء</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
