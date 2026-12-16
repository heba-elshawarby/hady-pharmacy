import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  ShoppingBag,
  Info,
  Share2,
  QrCode,
  Smartphone,
  Download,
  Zap,
  CheckCircle2,
  Truck,
  AlertTriangle,
  Laptop,
  Package,
  Globe,
  FileText,
  Sparkles
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface LinksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGoToAdmin: () => void;
  onGoToCustomer: () => void;
  onGoToDelivery?: () => void;
  initialTab?: 'links' | 'domain' | 'howToShare' | 'pwaInstall' | 'delivery' | 'googlePlay';
}

export const LinksModal: React.FC<LinksModalProps> = ({
  isOpen,
  onClose,
  onGoToAdmin,
  onGoToCustomer,
  onGoToDelivery,
  initialTab = 'links'
}) => {
  const { isInstallable, install } = usePWAInstall();
  const [copiedCustomer, setCopiedCustomer] = useState(false);
  const [copiedAdmin, setCopiedAdmin] = useState(false);
  const [copiedDelivery, setCopiedDelivery] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [copiedPrivacy, setCopiedPrivacy] = useState(false);
  const [copiedAppName, setCopiedAppName] = useState(false);
  const [copiedAppDesc, setCopiedAppDesc] = useState(false);
  const [copiedDnsTarget, setCopiedDnsTarget] = useState(false);
  const [useCustomDomain, setUseCustomDomain] = useState(true);
  const [downloadSuccessMsg, setDownloadSuccessMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'links' | 'domain' | 'howToShare' | 'pwaInstall' | 'delivery' | 'googlePlay'>(initialTab);

  React.useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const CUSTOM_DOMAIN = 'https://hebaelshawarby.com';
  const CLOUD_TARGET_HOST = 'ais-pre-pg6ss2bf6mqtdyithuwnb4-188024344176.europe-west2.run.app';

  const origin = window.location.origin;
  const pathname = window.location.pathname.replace(/\/admin\/?$/, '').replace(/\/delivery\/?$/, '').replace(/\/$/, '') || '';
  
  const baseDomainUrl = useCustomDomain ? CUSTOM_DOMAIN : `${origin}${pathname}`;
  const customerUrl = `${baseDomainUrl}/`;
  const installAppUrl = `${baseDomainUrl}/?install=app`;
  const adminUrl = `${baseDomainUrl}/#admin`;
  const deliveryUrl = `${baseDomainUrl}/#delivery`;

  const privacyUrl = `${baseDomainUrl}/privacy.html`;
  const appOfficialName = 'صيدلية د. هبه الشواربي';
  const appOfficialDescription = 'تطبيق صيدلية د. هبه الشواربي لطلب الأدوية ومستحضرات التجميل والروشتات مع خدمة التوصيل السريع للمنزل';

  const promoMessage = `🌸 *صيدلية د. هبه الشواربي* 💊\nصحتك تهمنا! يسعدنا خدمتكم الآن وطلب جميع أدويتكم ومستلزماتكم مباشرة عبر تطبيقنا على الإنترنت والتوصيل لباب بيتك:\n🔗 ${installAppUrl}\n\n• ابحث عن الأدوية المتوفرة وبدائلها\n• اطلب بسهولة وبدون انتظار\n• التوصيل سريع حتى باب المنزل 🛵`;

  const installShareMessage = `📲 *تثبيت تطبيق صيدلية د. هبه الشواربي على هاتفك* 💊\n\nللطلب السريع وتصفح الأدوية بنقرة واحدة (كتطبيق مستقل بدون شريط المتصفح):\n1️⃣ افتح رابط تثبيت التطبيق التالي على هاتفك:\n🔗 ${installAppUrl}\n\n2️⃣ اضغط على زر:\n👉 *"📲 تثبيت التطبيق الآن"* ليظهر التطبيق بأيقونة صيدلية هبه على شاشة هاتفك فوراً! 🚀`;

  const copyToClipboard = (text: string, type: 'customer' | 'admin' | 'delivery' | 'msg' | 'privacy' | 'name' | 'desc') => {
    navigator.clipboard.writeText(text);
    if (type === 'customer') {
      setCopiedCustomer(true);
      setTimeout(() => setCopiedCustomer(false), 2000);
    } else if (type === 'admin') {
      setCopiedAdmin(true);
      setTimeout(() => setCopiedAdmin(false), 2000);
    } else if (type === 'delivery') {
      setCopiedDelivery(true);
      setTimeout(() => setCopiedDelivery(false), 2000);
    } else if (type === 'privacy') {
      setCopiedPrivacy(true);
      setTimeout(() => setCopiedPrivacy(false), 2000);
    } else if (type === 'name') {
      setCopiedAppName(true);
      setTimeout(() => setCopiedAppName(false), 2000);
    } else if (type === 'desc') {
      setCopiedAppDesc(true);
      setTimeout(() => setCopiedAppDesc(false), 2000);
    } else {
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2000);
    }
  };

  const handleShareWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(promoMessage)}`;
    window.open(url, '_blank');
  };

  const handleShareInstallWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(installShareMessage)}`;
    window.open(url, '_blank');
  };

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(installAppUrl)}&margin=12`;

  const handleDownloadQrPoster = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // White poster background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top blue-to-pink header gradient
    const headerGrad = ctx.createLinearGradient(0, 0, canvas.width, 280);
    headerGrad.addColorStop(0, '#0755b8');
    headerGrad.addColorStop(0.65, '#0b3b75');
    headerGrad.addColorStop(1, '#f20c69');
    ctx.fillStyle = headerGrad;
    ctx.fillRect(0, 0, canvas.width, 270);

    // Header Title
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('صيدلية د. هبه الشواربي', canvas.width / 2, 115);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('امسح الكود بكاميرا هاتفك لتثبيت التطبيق', canvas.width / 2, 185);

    ctx.fillStyle = '#dbeafe';
    ctx.font = '24px sans-serif';
    ctx.fillText('أندرويد & آيفون • يفتح كتطبيق مستقل بالكامل', canvas.width / 2, 235);

    const qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.onload = () => {
      // QR card border
      ctx.strokeStyle = '#0755b8';
      ctx.lineWidth = 8;
      ctx.strokeRect(190, 320, 520, 520);
      ctx.drawImage(qrImg, 210, 340, 480, 480);

      // Instructions below QR
      ctx.fillStyle = '#0755b8';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('📲 طريقة التثبيت في ثوانٍ:', canvas.width / 2, 920);

      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('1. افتح كاميرا الهاتف ووجهها نحو الرمز بالأعلى', canvas.width / 2, 975);
      ctx.fillText('2. اضغط على «تثبيت التطبيق الآن» لتنزيله على شاشتك', canvas.width / 2, 1025);

      ctx.fillStyle = '#059669';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('🌐 hebaelshawarby.com', canvas.width / 2, 1110);

      const link = document.createElement('a');
      link.download = 'QR-تطبيق-صيدلية-هبه-الشواربي.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    qrImg.onerror = () => {
      const link = document.createElement('a');
      link.href = qrCodeUrl;
      link.download = 'QR-تطبيق-صيدلية-هبه-الشواربي.png';
      link.target = '_blank';
      link.click();
    };
    qrImg.src = qrCodeUrl;
  };

  const handleDownloadShortcut = () => {
    try {
      const shortcutContent = `[InternetShortcut]\r\nURL=${adminUrl}\r\nIconIndex=0\r\nIconFile=${origin}/favicon.ico\r\n`;
      const blob = new Blob([shortcutContent], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'صيدلية د. هبه الشواربي - لوحة الإدارة.url';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDownloadSuccessMsg('تم تنزيل ملف الاختصار بنجاح! اسحبه أو انقله إلى سطح المكتب لتفتحه بنقرة واحدة.');
      setTimeout(() => setDownloadSuccessMsg(''), 7000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDownloadLauncher = () => {
    try {
      const batContent = `@echo off\r\nchcp 65001 > nul\r\ntitle صيدلية د. هبه الشواربي\r\necho ====================================================\r\necho   جاري تشغيل صيدلية د. هبه الشواربي كبرنامج كمبيوتر...\r\necho ====================================================\r\nstart "" chrome.exe --app="${adminUrl}" 2>nul || start "" msedge.exe --app="${adminUrl}" 2>nul || start "" "${adminUrl}"\r\nexit\r\n`;
      const blob = new Blob([batContent], { type: 'application/x-bat;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'تشغيل صيدلية الشواربي.bat';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDownloadSuccessMsg('تم تنزيل مشغل البرنامج المستقل (.bat)! ضعه على سطح المكتب وافتحه للدخول المباشر.');
      setTimeout(() => setDownloadSuccessMsg(''), 7000);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#071b2a]/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-xl rounded-3xl p-5 sm:p-7 shadow-2xl relative border border-[#dce9f8] my-auto animate-in fade-in zoom-in-95 duration-200"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 left-4 w-9 h-9 rounded-xl bg-gray-100 hover:bg-rose-50 hover:text-rose-600 text-gray-600 flex items-center justify-center cursor-pointer transition-colors border border-gray-200 shadow-2xs"
          title="إغلاق (X)"
          aria-label="إغلاق"
        >
          <X className="w-5 h-5 stroke-[2.5]" />
        </button>

        <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-100">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0755b8] to-[#f20c69] text-white flex items-center justify-center font-bold shadow-sm">
            <Share2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-black text-[#102a43]">
              دليل نشر واستخدام التطبيق مع العملاء
            </h3>
            <p className="text-xs text-gray-500">
              كيف يصل التطبيق للزبائن، روابط المتجر والإدارة، والتزامن الفوري
            </p>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1 p-1 bg-gray-100 rounded-2xl mb-4 text-xs font-bold text-center">
          <button
            type="button"
            onClick={() => setActiveTab('domain')}
            className={`py-2 px-1 rounded-xl transition-all cursor-pointer truncate ${
              activeTab === 'domain'
                ? 'bg-[#1d4ed8] text-white shadow-2xs font-black'
                : 'text-[#334155] hover:text-[#0755b8]'
            }`}
            style={activeTab === 'domain' ? { backgroundColor: '#1d4ed8', color: '#ffffff' } : undefined}
          >
            🌐 دومين الصيدلية
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('links')}
            className={`py-2 px-1 rounded-xl transition-all cursor-pointer truncate ${
              activeTab === 'links'
                ? 'bg-white text-[#0755b8] shadow-2xs'
                : 'text-[#334155] hover:text-[#0f172a]'
            }`}
          >
            🔗 الروابط والمشاركة
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('howToShare')}
            className={`py-2 px-1 rounded-xl transition-all cursor-pointer truncate ${
              activeTab === 'howToShare'
                ? 'bg-white text-[#0755b8] shadow-2xs'
                : 'text-[#334155] hover:text-[#0f172a]'
            }`}
          >
            📲 QR ومشاركة
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pwaInstall')}
            className={`py-2 px-1 rounded-xl transition-all cursor-pointer truncate ${
              activeTab === 'pwaInstall'
                ? 'bg-white text-[#0755b8] shadow-2xs'
                : 'text-[#334155] hover:text-[#0f172a]'
            }`}
          >
            📱 تثبيت الهاتف
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('googlePlay')}
            className={`py-2 px-1 rounded-xl transition-all cursor-pointer truncate ${
              activeTab === 'googlePlay'
                ? 'bg-[#059669] text-white shadow-xs'
                : 'text-[#334155] hover:text-[#047857]'
            }`}
            style={activeTab === 'googlePlay' ? { backgroundColor: '#059669', color: '#ffffff' } : undefined}
          >
            🚀 Google Play
          </button>
        </div>

        {/* TAB 1: Links & Sharing */}
        {activeTab === 'links' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Domain Active Status Bar */}
            <div className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl flex items-center justify-between gap-3 text-xs shadow-2xs flex-wrap">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#0755b8] shrink-0" />
                <div>
                  <span className="font-black text-[#0755b8] block">الدومين المستخدم في الروابط:</span>
                  <span className="text-[11px] text-gray-700 font-mono font-bold">
                    {useCustomDomain ? 'https://hebaelshawarby.com (الدومين الرسمي المعتمد 🌐)' : `${origin} (الرابط المؤقت)`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUseCustomDomain(!useCustomDomain)}
                  className="px-2.5 py-1 bg-white hover:bg-gray-50 border border-blue-300 text-[#0755b8] rounded-lg text-[10px] font-bold cursor-pointer transition-colors shadow-2xs"
                >
                  {useCustomDomain ? 'تبديل للرابط المؤقت' : 'تفعيل دومين hebaelshawarby.com'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('domain')}
                  className="px-2.5 py-1 bg-[#0755b8] text-white hover:bg-[#06479b] rounded-lg text-[10px] font-bold cursor-pointer transition-colors shadow-2xs"
                >
                  إعدادات الربط ⚙️
                </button>
              </div>
            </div>

            {/* Realtime Sync Highlight Alert */}
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2.5 text-xs text-emerald-900 font-semibold">
              <Zap className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <b>تزامن فوري ومباشر:</b> أي دواء تضيفه أو تعدل سعره في لوحة الإدارة يظهر فوراً وتلقائياً للعملاء في واجهة المتجر بدون تأخير!
              </span>
            </div>

            {/* 1. Customer Store Link */}
            <div className="p-4 rounded-2xl border-2 border-blue-100 bg-[#f8fbff]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="flex items-center gap-1.5 font-bold text-sm text-[#0755b8]">
                  <ShoppingBag className="w-4 h-4 text-[#f20c69]" />
                  <span>1. رابط واجهة العميل (المتجر والطلب)</span>
                </span>
                <span className="text-[11px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">
                  للزبائن والجمهور
                </span>
              </div>

              <p className="text-xs text-gray-600 mb-2 leading-relaxed">
                هذا الرابط يرى فيه العميل <b>الأدوية المتوفرة فقط</b> وأسعارها، مع إمكانية إضافتها للسلة وتأكيد طلب التوصيل باسمه ورقم هاتفه وعنوانه.
              </p>

              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl p-2 mb-2" dir="ltr">
                <input
                  type="text"
                  readOnly
                  value={customerUrl}
                  className="w-full text-xs font-mono text-gray-700 bg-transparent outline-none truncate"
                />
                <button
                  type="button"
                  onClick={() => copyToClipboard(customerUrl, 'customer')}
                  className="flex items-center gap-1 bg-[#0755b8] hover:bg-[#06479b] text-white text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 transition-all cursor-pointer"
                >
                  {copiedCustomer ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCustomer ? 'تم النسخ!' : 'نسخ الرابط'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-blue-100">
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="text-xs bg-[#168c4a] hover:bg-[#12723c] text-white font-bold px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>مشاركة بالواتساب مع رسالة ترويجية</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onGoToCustomer();
                    onClose();
                  }}
                  className="text-xs text-[#0755b8] font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>فتح واجهة العميل الآن</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* 2. Admin Portal Link */}
            <div className="p-4 rounded-2xl border-2 border-pink-100 bg-[#fffbfc]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="flex items-center gap-1.5 font-bold text-sm text-[#f20c69]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>2. رابط لوحة تحكم الإدارة والصيدلي</span>
                </span>
                <span className="text-[11px] bg-pink-100 text-pink-800 px-2 py-0.5 rounded-full font-bold">
                  خاص بالإدارة فقط
                </span>
              </div>

              <p className="text-xs text-gray-600 mb-2 leading-relaxed">
                مخصص لك ولطاقم الصيدلية لمتابعة <b>طلبات العملاء الواردة</b> وتغيير حالتها، وتعديل <b>مخزون الأدوية والأسعار</b> وإضافة أصناف جديدة. (محمي بكلمة المرور الخاصة بك).
              </p>

              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl p-2 mb-2" dir="ltr">
                <input
                  type="text"
                  readOnly
                  value={adminUrl}
                  className="w-full text-xs font-mono text-gray-700 bg-transparent outline-none truncate font-bold text-[#0755b8]"
                />
                <button
                  type="button"
                  onClick={() => copyToClipboard(adminUrl, 'admin')}
                  className="flex items-center gap-1 bg-[#f20c69] hover:bg-[#d8085b] text-white text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 transition-all cursor-pointer"
                >
                  {copiedAdmin ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedAdmin ? 'تم النسخ!' : 'نسخ الرابط'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-pink-100">
                <button
                  type="button"
                  onClick={() => {
                    const msg = `🔐 *رابط لوحة تحكم وإدارة صيدلية د. هبه الشواربي* 📋\n\nتفضل هذا الرابط المباشر لإدخال الأدوية وتعديل الأسعار والمخزون ومتابعة الطلبات مباشرة من الهاتف أو الكمبيوتر من أي مكان:\n🔗 ${adminUrl}\n\n(الدخول بكلمة المرور المخصصة للإدارة)`;
                    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
                  }}
                  className="text-xs bg-[#168c4a] hover:bg-[#12723c] text-white font-bold px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>إرسال الرابط للموظف عبر واتساب</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onGoToAdmin();
                    onClose();
                  }}
                  className="text-xs text-[#f20c69] font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>فتح لوحة تحكم الإدارة الآن</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Link 3: Delivery Portal Link */}
            <div className="bg-amber-50/70 border-2 border-amber-300 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-sm text-gray-900 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-amber-600" />
                  <span>3. رابط بوابة شركة التوصيل والمندوبين 🛵</span>
                </h4>
                <span className="text-[11px] bg-amber-200 text-amber-950 px-2 py-0.5 rounded-full font-bold">
                  خاص بطاقم الدليفري
                </span>
              </div>

              <p className="text-xs text-gray-600 mb-2 leading-relaxed">
                أرسل هذا الرابط لشركة التوصيل أو للمناديب لمتابعة <b>الطلبات الجاهزة للاستلام</b> من الصيدلية فور تجهيزها، واستلامها وتأكيد تسليمها للعميل وتحصيل المبلغ نقداً.
              </p>

              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl p-2 mb-2" dir="ltr">
                <input
                  type="text"
                  readOnly
                  value={deliveryUrl}
                  className="w-full text-xs font-mono text-gray-700 bg-transparent outline-none truncate font-bold text-amber-700"
                />
                <button
                  type="button"
                  onClick={() => copyToClipboard(deliveryUrl, 'delivery')}
                  className="flex items-center gap-1 bg-amber-500 hover:bg-amber-600 text-gray-950 text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 transition-all cursor-pointer shadow-xs"
                >
                  {copiedDelivery ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedDelivery ? 'تم النسخ!' : 'نسخ الرابط'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`مرحباً، رابط بوابة استلام وتوصيل طلبات صيدلية د. هبه الشواربي:\n${deliveryUrl}\nيمكنكم من خلاله متابعة الطلبات المجهزة أولاً بأول وتأكيد تسليمها للعميل.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 shadow-2xs"
                >
                  <Share2 className="w-3 h-3" />
                  <span>إرسال الرابط للمندوب عبر واتساب</span>
                </a>

                {onGoToDelivery && (
                  <button
                    type="button"
                    onClick={() => {
                      onGoToDelivery();
                      onClose();
                    }}
                    className="text-xs text-amber-800 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>معاينة بوابة التوصيل الآن</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: How People Get & Use It */}
        {activeTab === 'howToShare' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="bg-[#f8fbff] border border-[#dbeaff] p-4 rounded-2xl">
              <h4 className="font-bold text-sm text-[#0755b8] mb-2 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#f20c69]" />
                <span>كيف يصل التطبيق إلى هواتف الناس والعملاء؟</span>
              </h4>
              <ul className="text-xs text-gray-700 space-y-2 leading-relaxed list-disc list-inside">
                <li>
                  <b>الرابط المباشر عبر الويب:</b> التطبيق يعمل على الويب مباشرة (Web App). بمجرد إرسال الرابط للعميل يفتحه من أي هاتف (أندرويد أو آيفون) فوراً بدون الحاجة لتحميل شيء من متجر التطبيقات.
                </li>
                <li>
                  <b>رمز الاستجابة السريعة (QR Code):</b> يمكنك طباعة رمز الـ QR أدناه ولصقه على لافتة الصيدلية أو كاونتر الاستقبال أو أكياس الأدوية، فيقوم الزبون بمسحه بكاميرا هاتفه ليفتح المتجر مباشرة!
                </li>
                <li>
                  <b>واتساب وفيسبوك:</b> يمكنك إرسال الرسالة الجاهزة أدناه لأرقام الزبائن أو في جروبات الصيدلية.
                </li>
              </ul>
            </div>

            {/* QR Code preview + Printable Poster */}
            <div className="bg-white border-2 border-[#bfdbfe] rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4 justify-between">
              <div className="flex-1 text-right space-y-2">
                <h5 className="font-black text-xs sm:text-sm text-[#0755b8] flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-[#f20c69]" />
                  <span>رمز QR Code لتثبيت التطبيق كتطبيق مستقل</span>
                </h5>
                <p className="text-[11px] text-[#475569] leading-relaxed">
                  عند مسح هذا الكود بالكاميرا يفتح العميل شاشة <b>تثبيت التطبيق المباشرة</b> لتنزيل أيقونة الصيدلية على شاشته الرئيسية بحيث يفتح <b>كتطبيق مستقل بدون شريط المتصفح</b>.
                </p>
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadQrPoster}
                    className="inline-flex items-center gap-1.5 bg-[#0755b8] hover:bg-[#06479b] text-white text-xs font-bold px-3 py-2 rounded-xl shadow-xs cursor-pointer"
                    style={{ backgroundColor: '#0755b8', color: '#ffffff' }}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تحميل بوستر QR جاهز للطباعة</span>
                  </button>
                  <a
                    href={qrCodeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#0755b8] font-bold hover:underline px-2 py-1"
                  >
                    <span>فتح صورة الكود فقط</span>
                  </a>
                </div>
              </div>
              <div className="w-36 h-36 bg-white p-2 rounded-xl border-2 border-[#0755b8] shadow-xs flex items-center justify-center shrink-0">
                <img
                  src={qrCodeUrl}
                  alt="QR Code صيدلية د. هبه الشواربي"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>

            {/* Ready WhatsApp Promo Box */}
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs text-emerald-900 flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>نص رسالة ترويجية جاهزة للواتساب</span>
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(promoMessage, 'msg')}
                  className="text-[11px] bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1"
                >
                  {copiedMessage ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedMessage ? 'تم النسخ!' : 'نسخ الرسالة'}</span>
                </button>
              </div>
              <p className="text-xs text-gray-700 whitespace-pre-line bg-white/80 p-2.5 rounded-xl border border-emerald-100 font-sans leading-relaxed">
                {promoMessage}
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: Install as Phone App or Computer Program */}
        {activeTab === 'pwaInstall' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* 🛑 Urgent Clarification Alert: Why the sent file failed on customer phones */}
            <div className="bg-amber-50 border-2 border-amber-300 p-4 rounded-2xl shadow-xs">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shrink-0 mt-0.5 shadow-xs">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h4 className="font-black text-sm text-amber-950 mb-1">
                    ⚠️ لماذا رفضت هواتف العملاء تثبيت الملف الذي أرسلته لهم؟
                  </h4>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    الملف الذي قمت بتنزيله سابقاً بصيغة <b>(.url)</b> أو <b>(.bat)</b> هو <b>ملف اختصار خاص بكمبيوتر ويندوز فقط</b>، ولذلك عند إرساله لهواتف العملاء يظهر لهم <i>"لا يمكن فتح أو تثبيت هذا الملف"</i> لأن الهواتف لا تقبل تشغيل ملفات الكمبيوتر.
                  </p>
                  <p className="text-xs text-amber-900 font-bold mt-1.5 bg-amber-100/70 p-1.5 rounded-lg border border-amber-300 inline-block">
                    👈 لتثبيت التطبيق على هواتف العملاء بشكل سليم 100%، اختر إحدى الطريقتين بالأسفل:
                  </p>
                </div>
              </div>
            </div>

            {/* METHOD 1: Instant PWA Install (Best & Easiest for Customers) */}
            <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border-2 border-emerald-400 p-4 sm:p-5 rounded-2xl shadow-xs">
              <div className="flex items-center justify-between mb-2.5 flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm sm:text-base text-emerald-950">
                      الطريقة 1: تثبيت التطبيق بنقرة واحدة (PWA) — الحل الأسهل للزبائن
                    </h4>
                    <p className="text-[11px] text-emerald-700">
                      يعمل على جميع هواتف أندرويد وآيفون دون الحاجة لمتجر أو تحميل ملفات معقدة
                    </p>
                  </div>
                </div>
                <span className="text-[11px] bg-emerald-600 text-white font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                  موصى به للزبائن 🌟
                </span>
              </div>

              <p className="text-xs text-gray-700 leading-relaxed mb-3">
                أرسل رابط المتجر للعميل عبر واتساب. بمجرد أن يضغط على الرابط يفتح المتجر ويجد أمامه في الأعلى زر أخضر بارز: <b>"📲 تثبيت التطبيق على الهاتف"</b>، بمجرد الضغط عليه تنزل أيقونة الصيدلية فوراً على شاشة هاتفه وتفتح كبرنامج حقيقي كامل الشاشة!
              </p>

              {/* QR Code Dedicated Box inside Install Tab */}
              <div className="bg-white border-2 border-[#059669] rounded-2xl p-3.5 mb-3 flex flex-col sm:flex-row items-center gap-3 justify-between">
                <div className="flex-1 space-y-1.5">
                  <p className="font-black text-xs text-[#065f46] flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-[#059669]" />
                    <span>كود QR السريع لتثبيت التطبيق على هواتف الزبائن:</span>
                  </p>
                  <p className="text-[11px] text-[#475569] leading-relaxed">
                    اطبع هذا الكود وضعه على باب الصيدلية أو الكاشير. عند مسحه يظهر للزبون زر تثبيت التطبيق ليفتح <b>كبرنامج مستقل بدون شريط المتصفح</b>.
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadQrPoster}
                    className="inline-flex items-center gap-1.5 bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer shadow-xs"
                    style={{ backgroundColor: '#059669', color: '#ffffff' }}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تحميل بوستر QR جاهز للطباعة</span>
                  </button>
                </div>
                <div className="w-28 h-28 bg-white p-1.5 rounded-xl border border-[#10b981] shrink-0">
                  <img src={qrCodeUrl} alt="QR تثبيت التطبيق" className="w-full h-full object-contain" />
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-2.5 mb-3">
                <button
                  type="button"
                  onClick={handleShareInstallWhatsApp}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#168c4a] hover:bg-[#12723c] active:scale-[0.99] text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                  style={{ backgroundColor: '#168c4a', color: '#ffffff' }}
                >
                  <Share2 className="w-4 h-4" />
                  <span>📲 إرسال رسالة التثبيت للعملاء عبر واتساب</span>
                </button>

                {isInstallable && (
                  <button
                    type="button"
                    onClick={async () => {
                      await install();
                    }}
                    className="flex items-center justify-center gap-2 bg-[#059669] hover:bg-[#047857] text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                    style={{ backgroundColor: '#059669', color: '#ffffff' }}
                  >
                    <Download className="w-4 h-4" />
                    <span>تثبيت التطبيق على هذا الجهاز الآن</span>
                  </button>
                )}
              </div>

              {/* Instructions per OS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-gray-700">
                <div className="bg-white p-3 rounded-xl border border-blue-200 shadow-2xs">
                  <p className="font-bold text-[#0755b8] mb-1">📱 هواتف أندرويد (Google Chrome):</p>
                  <p className="text-[11px] text-gray-600 leading-relaxed">
                    يفتح الرابط ⬅ يضغط زر <b>"تثبيت التطبيق 📲"</b> في الأعلى، أو يضغط النقاط الثلاث (⋮) ⬅ <b>"تثبيت التطبيق"</b>.
                  </p>
                </div>
                <div className="bg-white p-3 rounded-xl border border-pink-200 shadow-2xs">
                  <p className="font-bold text-[#f20c69] mb-1">🍎 هواتف آيفون (Safari):</p>
                  <p className="text-[11px] text-gray-600 leading-relaxed">
                    يفتح الرابط في Safari ⬅ يضغط زر المشاركة (المربع بسهم) بالأسفل ⬅ <b>"إضافة إلى الصفحة الرئيسية"</b>.
                  </p>
                </div>
              </div>
            </div>

            {/* METHOD 2: Official Android APK (.apk) file generation */}
            <div className="bg-purple-50/80 border-2 border-purple-200 p-4 sm:p-5 rounded-2xl shadow-xs">
              <div className="flex items-center gap-2.5 mb-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-700 text-white flex items-center justify-center font-bold shadow-xs">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm sm:text-base text-purple-950">
                    الطريقة 2: تحويل المتجر إلى ملف (APK) حقيقي لهواتف أندرويد
                  </h4>
                  <p className="text-[11px] text-purple-700">
                    إذا كنت تريد إرسال ملف بصيغة (.apk) مباشرة للعملاء عبر واتساب كملف تنفيذي
                  </p>
                </div>
              </div>

              <p className="text-xs text-gray-700 leading-relaxed mb-3">
                تطبيق الصيدلية مجهز بنسبة 100% بملفات الـ <b>Manifest</b> والأيقونات المتوافقة مع أندرويد. يمكنك استخراج ملف <b>APK</b> جاهز خلال دقيقة واحدة عبر أداة مايكروسوفت الرسمية المعتمدة <b>PWABuilder</b>:
              </p>

              <div className="bg-white p-3.5 rounded-xl border border-purple-200 text-xs text-gray-800 space-y-2 mb-3">
                <div className="flex items-start gap-2 text-[12px]">
                  <span className="w-5 h-5 rounded-full bg-purple-700 text-white font-bold flex items-center justify-center shrink-0 mt-0.5 text-[11px]">1</span>
                  <span>انسخ رابط المتجر بالضغط هنا:</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(customerUrl, 'customer')}
                    className="bg-purple-100 hover:bg-purple-200 text-purple-800 font-bold px-2 py-0.5 rounded-md text-xs cursor-pointer inline-flex items-center gap-1"
                  >
                    {copiedCustomer ? <Check className="w-3 h-3 text-purple-700" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCustomer ? 'تم النسخ!' : 'نسخ الرابط'}</span>
                  </button>
                </div>
                <div className="flex items-start gap-2 text-[12px]">
                  <span className="w-5 h-5 rounded-full bg-purple-700 text-white font-bold flex items-center justify-center shrink-0 mt-0.5 text-[11px]">2</span>
                  <span>افتح موقع <b>PWABuilder</b> والصق الرابط واضغط <b>Start</b>.</span>
                </div>
                <div className="flex items-start gap-2 text-[12px]">
                  <span className="w-5 h-5 rounded-full bg-purple-700 text-white font-bold flex items-center justify-center shrink-0 mt-0.5 text-[11px]">3</span>
                  <span>اضغط زر <b>Package for Android</b> وقم بتنزيل ملف الـ <b>APK</b> وأرسله لمن تشاء كملف عادي!</span>
                </div>
              </div>

              <a
                href={`https://www.pwabuilder.com?url=${encodeURIComponent(customerUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-purple-700 hover:bg-purple-800 active:scale-[0.99] text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm shadow-md transition-all w-full text-center mb-3"
              >
                <ExternalLink className="w-4 h-4" />
                <span>فتح موقع PWABuilder لإنشاء ملف الـ APK الآن</span>
              </a>

              {/* Troubleshooting why APK fails on customers phones */}
              <div className="bg-amber-50/90 border border-amber-300 p-3 rounded-xl text-xs text-amber-950 space-y-1.5 leading-relaxed">
                <p className="font-bold flex items-center gap-1.5 text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>لماذا قد يرفض هاتف العميل تثبيت ملف الـ APK عند إرساله عبر واتساب؟</span>
                </p>
                <p className="text-[11px] text-gray-700">
                  نظام أندرويد (Google Play Protect) يمنع تلقائياً تثبيت أي ملف APK مرسل عبر واتساب لحماية الهواتف. لتثبيته يجب على العميل:
                </p>
                <ol className="list-decimal list-inside text-[11px] text-gray-700 space-y-0.5 pr-1">
                  <li>الذهاب لإعدادات هاتفه ⬅ تفعيل <b>"السماح بتثبيت التطبيقات من مصادر غير معروفة"</b> لواتساب.</li>
                  <li>عند ظهور تحذير Play Protect البرتقالي، يضغط على <b>"مزيد من التفاصيل" (More details)</b> ⬅ ثم <b>"التثبيت على أي حال" (Install anyway)</b>.</li>
                </ol>
                <p className="text-[11px] font-bold text-emerald-800 pt-1">
                  💡 لتجنب كل هذه التعقيدات مع الزبائن، <b>الطريقة الأولى (إرسال الرابط والتثبيت بنقرة واحدة)</b> تعمل فوراً وبدون أي تحذيرات أمان!
                </p>
              </div>
            </div>

            {/* 3. Computer / PC Shortcut (Windows Pharmacy Desk Only) */}
            <div className="bg-gray-50 border border-gray-300 p-4 rounded-2xl">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-8 h-8 rounded-xl bg-gray-700 text-white flex items-center justify-center font-bold">
                  <Laptop className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-gray-900">
                    💻 خاص بكمبيوتر الصيدلية المكتبي أو اللابتوب فقط (Windows)
                  </h4>
                  <p className="text-[11px] text-red-600 font-semibold">
                    (تنبيه: هذه الأزرار خاصة بجهاز كمبيوتر الصيدلية فقط ولا ترسلها لهواتف الزبائن)
                  </p>
                </div>
              </div>

              <p className="text-xs text-gray-600 leading-relaxed mb-3">
                اضغط لتنزيل اختصار سريع على كمبيوتر الصيدلية حتى يفتح الصيدلي لوحة الإدارة بضغطة زر من سطح المكتب:
              </p>

              {/* Download Buttons for PC */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2">
                <button
                  type="button"
                  onClick={handleDownloadShortcut}
                  className="flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-900 active:scale-[0.99] text-white font-bold py-2 px-3 rounded-xl text-xs shadow-xs transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل اختصار سطح المكتب (.url)</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadLauncher}
                  className="flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 active:scale-[0.99] text-white font-bold py-2 px-3 rounded-xl text-xs shadow-xs transition-all cursor-pointer"
                  title="يفتح كنافذة برنامج مستقل بدون شريط المتصفح"
                >
                  <span>⚡</span>
                  <span>مشغل النافذة المستقلة (.bat)</span>
                </button>
              </div>

              {downloadSuccessMsg && (
                <div className="bg-emerald-100 border border-emerald-400 text-emerald-900 text-xs p-2 rounded-xl font-bold flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                  <span>{downloadSuccessMsg}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: Official Google Play Store Publishing Guide */}
        {activeTab === 'googlePlay' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-emerald-600 via-teal-700 to-[#0755b8] text-white p-4 sm:p-5 rounded-2xl shadow-md">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center font-bold text-white shrink-0">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h4 className="font-black text-base sm:text-lg">
                    تحويل التطبيق إلى تطبيق رسمي على متجر Google Play
                  </h4>
                  <p className="text-xs text-emerald-100">
                    ليصبح متاحاً للتحميل باسم الصيدلية من متجر جوجل بلاي مباشرة بدون أي تحذيرات أمان
                  </p>
                </div>
              </div>
              <p className="text-xs text-white/90 leading-relaxed">
                تطبيق الصيدلية تم بناؤه بأحدث تقنيات الـ <b>PWA / TWA المعتمدة من شركة Google</b>، وهو جاهز بنسبة 100% للرفع إلى متجر Google Play الرسمي ليعمل كأي تطبيق بنكي أو متجر عالمي.
              </p>
            </div>

            {/* Requirement: Google Play Developer Account */}
            <div className="bg-blue-50/80 border-2 border-blue-200 p-4 rounded-2xl">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#0755b8] text-white flex items-center justify-center font-bold shrink-0 mt-0.5">
                  <Globe className="w-4 h-4" />
                </div>
                <div className="flex-1 text-xs text-gray-800 leading-relaxed">
                  <h5 className="font-black text-sm text-[#0755b8] mb-1">
                    المتطلب الرسمي الوحيد من شركة Google:
                  </h5>
                  <p className="mb-2">
                    لنشر أي تطبيق باسمك رسمياً على المتجر، تشترط جوجل فتح <b>حساب مطور (Google Play Developer Account)</b> برسم رسمي قدره <b>25 دولار</b> تدفعها لشركة Google مرة واحدة فقط مدى الحياة بفيزا أو ماستر كارد، ويظل الحساب ملكاً لك للأبد.
                  </p>
                  <a
                    href="https://play.google.com/console/signup"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 bg-[#0755b8] hover:bg-[#06479b] text-white font-bold py-1.5 px-3 rounded-lg text-xs transition-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>فتح حساب مطور في Google Play Console (play.google.com/console)</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Steps & Ready Assets */}
            <div className="bg-white border border-gray-200 p-4 rounded-2xl space-y-3">
              <h5 className="font-black text-sm text-[#0755b8] flex items-center gap-1.5">
                <span>📋</span>
                <span>بيانات وملفات التطبيق الرسمية الجاهزة للرفع إلى المتجر:</span>
              </h5>

              {/* 1. App Name */}
              <div className="flex items-center justify-between p-2.5 bg-gray-50 rounded-xl border border-gray-200 text-xs">
                <div>
                  <span className="text-gray-500 font-bold block text-[10px]">اسم التطبيق في المتجر (App Title):</span>
                  <span className="font-black text-gray-900">{appOfficialName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(appOfficialName, 'name')}
                  className="bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold px-2.5 py-1 rounded-lg text-xs cursor-pointer flex items-center gap-1 shrink-0"
                >
                  {copiedAppName ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedAppName ? 'تم النسخ!' : 'نسخ'}</span>
                </button>
              </div>

              {/* 2. App Description */}
              <div className="flex items-start justify-between p-2.5 bg-gray-50 rounded-xl border border-gray-200 text-xs gap-2">
                <div className="flex-1">
                  <span className="text-gray-500 font-bold block text-[10px]">الوصف المختصر للمتجر (Short Description):</span>
                  <p className="text-gray-800 text-[11px] leading-relaxed">{appOfficialDescription}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(appOfficialDescription, 'desc')}
                  className="bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold px-2.5 py-1 rounded-lg text-xs cursor-pointer flex items-center gap-1 shrink-0"
                >
                  {copiedAppDesc ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedAppDesc ? 'تم النسخ!' : 'نسخ'}</span>
                </button>
              </div>

              {/* 3. Official Privacy Policy URL (MANDATORY FOR GOOGLE PLAY) */}
              <div className="flex items-center justify-between p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs">
                <div className="min-w-0 flex-1 pl-2">
                  <span className="text-emerald-800 font-bold flex items-center gap-1 text-[10px]">
                    <FileText className="w-3 h-3 text-emerald-600" />
                    <span>رابط سياسة الخصوصية الرسمي (شرط أساسي لقبول التطبيق في جوجل بلاي):</span>
                  </span>
                  <span className="font-mono text-[11px] text-emerald-950 truncate block" dir="ltr">
                    {privacyUrl}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href="/privacy.html"
                    target="_blank"
                    rel="noreferrer"
                    className="bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-2 py-1 rounded-lg text-xs"
                    title="معاينة الوثيقة"
                  >
                    معاينة
                  </a>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(privacyUrl, 'privacy')}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded-lg text-xs cursor-pointer flex items-center gap-1"
                  >
                    {copiedPrivacy ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedPrivacy ? 'تم النسخ!' : 'نسخ الرابط'}</span>
                  </button>
                </div>
              </div>

              {/* 4. App Icon 512x512 */}
              <div className="flex items-center justify-between p-2.5 bg-gray-50 rounded-xl border border-gray-200 text-xs">
                <div className="flex items-center gap-2">
                  <img src="/icon-512.png" alt="أيقونة المتجر" className="w-9 h-9 rounded-lg object-contain border border-gray-200" />
                  <div>
                    <span className="font-bold text-gray-900 block text-xs">أيقونة المتجر عالية الدقة (512x512 Hi-Res)</span>
                    <span className="text-gray-500 text-[10px]">جاهزة بالمقاسات الرسمية المعتمدة لمتجر Google Play</span>
                  </div>
                </div>
                <a
                  href="/icon-512.png"
                  download="صيدلية_الشواربي_512.png"
                  className="bg-white hover:bg-gray-100 text-[#0755b8] border border-gray-300 font-bold px-2.5 py-1 rounded-lg text-xs inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل الأيقونة</span>
                </a>
              </div>
            </div>

            {/* Package generation button via PWABuilder */}
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-200 p-4 rounded-2xl text-xs text-gray-700 leading-relaxed">
              <h5 className="font-black text-sm text-purple-950 mb-1.5 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-purple-700" />
                <span>كيف تستخرج حزمة التطبيق الرسمية (.aab) لرفعها إلى Google Play؟</span>
              </h5>
              <ol className="list-decimal list-inside space-y-1 text-[11px] text-gray-700 mb-3">
                <li>انسخ رابط المتجر: <b className="font-mono text-purple-900">{customerUrl}</b></li>
                <li>افتح أداة مايكروسوفت وجوجل الرسمية: <b>PWABuilder</b> والصق الرابط واضغط <b>Start</b>.</li>
                <li>اختر <b>Android</b> ثم اضغط <b>Generate Package</b> وحمّل ملف <b>.aab (Android App Bundle)</b>.</li>
                <li>افتح لوحة Google Play Console وارفع الملف واضغط <b>نشر (Publish)</b>.</li>
              </ol>

              <a
                href={`https://www.pwabuilder.com?url=${encodeURIComponent(customerUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-purple-700 hover:bg-purple-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm shadow-md transition-all text-center"
              >
                <ExternalLink className="w-4 h-4" />
                <span>فتح PWABuilder لاستخراج حزمة Google Play (.aab) فوراً</span>
              </a>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                بمجرد رفع التطبيق، تراجعه جوجل خلال 24 إلى 48 ساعة ويصبح متاحاً للتحميل مجاناً لأي شخص في العالم من متجر Google Play!
              </span>
            </div>
          </div>
        )}

        {/* TAB: Official Custom Domain (hebaelshawarby.com) */}
        {activeTab === 'domain' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Domain Announcement Banner */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0755b8] to-[#1e3a8a] text-white rounded-3xl shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-bold shadow-inner flex-shrink-0">
                  🎉
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] bg-emerald-400 text-emerald-950 px-2.5 py-0.5 rounded-full font-black">
                      تم حجز الدومين بنجاح ✓
                    </span>
                    <span className="text-[10px] bg-white/20 text-white px-2 py-0.5 rounded-full font-bold">
                      رسمي ومعتمد
                    </span>
                  </div>
                  <h4 className="text-base sm:text-xl font-black" dir="ltr">
                    hebaelshawarby.com
                  </h4>
                  <p className="text-xs text-blue-100 mt-0.5">
                    الدومين التجاري والرسمي لتطبيق صيدلية د. هبه الشواربي.
                  </p>
                </div>
              </div>
            </div>

            {/* Official Domain Links */}
            <div className="bg-[#f8fbff] border-2 border-blue-200 rounded-2xl p-4 space-y-3">
              <h5 className="font-black text-xs sm:text-sm text-[#0755b8] flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-[#0755b8]" />
                <span>الروابط المعتمدة بالدومين الرسمي:</span>
              </h5>

              {/* Customer link */}
              <div className="bg-white p-3 rounded-xl border border-blue-100 flex items-center justify-between gap-2 shadow-2xs">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-gray-500 block">🛍️ رابط متجر العملاء:</span>
                  <span className="text-xs font-mono font-bold text-[#0755b8] truncate block" dir="ltr">
                    https://hebaelshawarby.com/
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('https://hebaelshawarby.com/', 'customer')}
                  className="bg-[#0755b8] hover:bg-[#06479b] text-white text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  {copiedCustomer ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCustomer ? 'تم!' : 'نسخ'}</span>
                </button>
              </div>

              {/* Admin link */}
              <div className="bg-white p-3 rounded-xl border border-pink-100 flex items-center justify-between gap-2 shadow-2xs">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-gray-500 block">🔒 رابط لوحة الإدارة والصيدلي:</span>
                  <span className="text-xs font-mono font-bold text-[#f20c69] truncate block" dir="ltr">
                    https://hebaelshawarby.com/#admin
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('https://hebaelshawarby.com/#admin', 'admin')}
                  className="bg-[#f20c69] hover:bg-[#d8085b] text-white text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  {copiedAdmin ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedAdmin ? 'تم!' : 'نسخ'}</span>
                </button>
              </div>

              {/* Delivery link */}
              <div className="bg-white p-3 rounded-xl border border-teal-100 flex items-center justify-between gap-2 shadow-2xs">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-gray-500 block">🛵 بوابة مناديب التوصيل:</span>
                  <span className="text-xs font-mono font-bold text-teal-700 truncate block" dir="ltr">
                    https://hebaelshawarby.com/#delivery
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('https://hebaelshawarby.com/#delivery', 'delivery')}
                  className="bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  {copiedDelivery ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedDelivery ? 'تم!' : 'نسخ'}</span>
                </button>
              </div>
            </div>

            {/* DNS Instructions */}
            <div className="bg-white border-2 border-amber-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-amber-950 font-black text-xs sm:text-sm">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>كيفية توجيه وربط الدومين (DNS Setup):</span>
              </div>
              <p className="text-xs text-gray-700 leading-relaxed">
                ادخل إلى لوحة تحكم مزود الدومين (GoDaddy أو Namecheap أو Cloudflare أو Hostinger) في قسم <b>DNS Management</b> وأضف السجل التالي:
              </p>

              {/* CNAME Box */}
              <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-3 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-black text-amber-950">سجل CNAME:</span>
                  <span className="bg-amber-200/80 text-amber-950 font-mono text-[10px] px-2 py-0.5 rounded font-bold">Type: CNAME</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                  <div className="bg-white p-2 rounded-lg border border-amber-200">
                    <span className="text-[10px] text-gray-500 block font-sans">الاسم (Host / Name):</span>
                    <b>@</b> أو <b>www</b>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-amber-200 truncate">
                    <span className="text-[10px] text-gray-500 block font-sans">الهدف (Target / Value):</span>
                    <span className="truncate block" title={CLOUD_TARGET_HOST}>{CLOUD_TARGET_HOST}</span>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(CLOUD_TARGET_HOST);
                      setCopiedDnsTarget(true);
                      setTimeout(() => setCopiedDnsTarget(false), 2400);
                    }}
                    className="bg-amber-700 hover:bg-amber-800 text-white font-bold text-[11px] px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                  >
                    {copiedDnsTarget ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedDnsTarget ? 'تم نسخ عنوان السيرفر!' : 'نسخ عنوان السيرفر السحابي'}</span>
                  </button>
                </div>
              </div>

              {/* Cloudflare Recommendation */}
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-950 space-y-1">
                <span className="font-black block flex items-center gap-1 text-[#0755b8]">
                  <span>💡 نصيحة صيدلية الشواربي الموصى بها (Cloudflare المجاني):</span>
                </span>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  ربط الدومين عبر حساب <b>Cloudflare</b> مجاناً يمنحك شهادة حماية وأمان SSL HTTPS دائمة وتلقائية بدون أي تكلفة، وتسريع فائق لكاش وتصفح الصيدلية داخل مصر والشرق الأوسط.
                </p>
              </div>
            </div>

            {/* Test visit button */}
            <div className="pt-1">
              <a
                href="https://hebaelshawarby.com"
                target="_blank"
                rel="noreferrer"
                className="w-full bg-[#0755b8] hover:bg-[#06479b] text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>زيارة الدومين الرسمي: hebaelshawarby.com</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        )}

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={onClose}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2.5 rounded-xl text-xs sm:text-sm transition-all cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
