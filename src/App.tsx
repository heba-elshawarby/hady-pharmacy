import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { DepartmentGrid } from './components/DepartmentGrid';
import { MedicineCard } from './components/MedicineCard';
import { CartDrawer } from './components/CartDrawer';
import { AuthGate } from './components/AuthGate';
import { MyOrders } from './components/MyOrders';
import { AdminDashboard } from './components/AdminDashboard';
import { DeliveryPortal } from './components/DeliveryPortal';
import { LinksModal } from './components/LinksModal';
import { PrescriptionUploadModal } from './components/PrescriptionUploadModal';
import { RequestMissingMedicineModal } from './components/RequestMissingMedicineModal';
import { MedicineAlternativesModal } from './components/MedicineAlternativesModal';
import { BottomPwaBanner } from './components/BottomPwaBanner';
import { AppInstallModal } from './components/AppInstallModal';
import { AdminAuthGate } from './components/AdminAuthGate';
import { usePWAInstall } from './hooks/usePWAInstall';
import { fetchAdminAuthConfig, verifyAdminPassword } from './utils/adminAuth';
import { Medicine, CartItem, Order, AuthSession, CustomerProfile, AdminRole } from './types';
import { resolveSubstitutesForSearchQuery } from './utils/activeIngredients';
import {
  fetchInventory,
  matchesMedicineQuery,
  isAvailable,
  norm,
  getSavedSession,
  saveSession,
  fetchCustomerProfile,
  fetchOrders,
  subscribeToOrders,
  submitOrder,
  subscribeToInventoryUpdates,
  recordRegisteredCustomer
} from './services/api';
import { CART_STORAGE_KEY } from './constants/api';
import {
  DEPARTMENTS,
  MEDICINE_CATEGORIES,
  COSMETICS_CATEGORIES,
  MENS_CATEGORIES,
  STORE_CATEGORIES,
  getMedicineDepartment,
  getMedicineCategory
} from './utils/categories';
import { ShoppingBag, Pill, RefreshCw, ShieldCheck, Lock, X, Camera, Bell, Sparkles, Crown, Eye } from 'lucide-react';

const checkUrlMode = (): 'customer' | 'admin' | 'delivery' => {
  if (typeof window === 'undefined') return 'customer';
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  const search = window.location.search.toLowerCase();
  if (hash.includes('delivery') || path.includes('delivery') || search.includes('delivery')) {
    return 'delivery';
  }
  if (hash.includes('admin') || path.includes('admin') || search.includes('admin')) {
    return 'admin';
  }
  return 'customer';
};

export const App: React.FC = () => {
  // View mode: 'customer' (storefront) | 'admin' (pharmacy dashboard) | 'delivery' (couriers portal)
  const [viewMode, setViewMode] = useState<'customer' | 'admin' | 'delivery'>(checkUrlMode);
  const [showAdminPinModal, setShowAdminPinModal] = useState(false);
  const [showLinksModal, setShowLinksModal] = useState(false);
  const [linksInitialTab, setLinksInitialTab] = useState<'links' | 'domain' | 'howToShare' | 'pwaInstall' | 'delivery'>('links');
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState(false);
  const [isRequestMissingModalOpen, setIsRequestMissingModalOpen] = useState(false);
  const [missingMedicinePrefill, setMissingMedicinePrefill] = useState('');
  const [selectedMedicineForAlternatives, setSelectedMedicineForAlternatives] = useState<Medicine | null>(null);
  const [isAlternativesModalOpen, setIsAlternativesModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [adminRole, setAdminRole] = useState<AdminRole>('owner');
  const [adminAuthenticated, setAdminAuthenticated] = useState<boolean>(false);

  const { deferredPrompt: pwaPrompt, isInstalled: isPwaStandalone } = usePWAInstall();
  const [isFromQrInstall] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('install') === 'app' || params.get('qr') === '1';
  });
  const [showInstallModal, setShowInstallModal] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    const qrInstall = params.get('install') === 'app' || params.get('qr') === '1';
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    return qrInstall && !isStandalone;
  });
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Direct download / install — opens visual standalone app guide if native prompt isn't available
  const handleDirectDownloadApp = async () => {
    const promptToUse = pwaPrompt || (typeof window !== 'undefined' ? (window as any).__pwaPrompt : null);

    if (promptToUse) {
      try {
        await promptToUse.prompt();
        const choice = await promptToUse.userChoice;
        if (choice.outcome === 'accepted') {
          setShowInstallModal(false);
          return;
        }
      } catch (e) {}
    }

    if (!isPwaStandalone) {
      setShowInstallModal(true);
    }
  };

  // Sync with browser URL navigation
  useEffect(() => {
    const handleLocationChange = () => {
      setViewMode(checkUrlMode());
    };
    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  const navigateToMode = (mode: 'customer' | 'admin' | 'delivery') => {
    setViewMode(mode);
    if (mode !== 'admin') {
      setAdminAuthenticated(false);
    }
    try {
      if (mode === 'admin') {
        window.history.replaceState(null, '', '#admin');
      } else if (mode === 'delivery') {
        window.history.replaceState(null, '', '#delivery');
      } else {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch (e) {}
  };

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loadingMeds, setLoadingMeds] = useState(true);
  const [statusMessage, setStatusMessage] = useState('جاري تحميل مخزون الصيدلية...');

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'available' | 'otc'>('all');
  const [selectedDept, setSelectedDept] = useState<'all' | 'medicines' | 'cosmetics' | 'mens'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Cart
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Auth & Session
  const [session, setSession] = useState<AuthSession | null>(() => getSavedSession());
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Orders
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const ordersSectionRef = useRef<HTMLDivElement>(null);

  // Save cart to local storage whenever changed
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {}
  }, [cart]);

  // Load Inventory
  const loadMeds = async () => {
    setLoadingMeds(true);
    setStatusMessage('جاري تحميل مخزون الصيدلية...');
    try {
      const res = await fetchInventory();
      setMedicines(res.medicines);
      setStatusMessage(`تم تحميل ${res.medicines.length} صنف من مخزون الصيدلية.`);
    } catch (err: any) {
      console.error('Error loading inventory:', err);
      setStatusMessage('تم تحميل المخزون المحلي.');
    } finally {
      setLoadingMeds(false);
    }
  };

  useEffect(() => {
    loadMeds();
    const unsubscribe = subscribeToInventoryUpdates((updated) => {
      if (Array.isArray(updated) && updated.length > 0) {
        setMedicines(updated);
        setStatusMessage(`تم تحديث المخزون لحظياً (${updated.length} صنف) ⚡`);
      }
    });
    return () => unsubscribe();
  }, []);

  // Load Customer Profile and Orders
  const loadUserOrders = async () => {
    setLoadingOrders(true);
    try {
      const data = await fetchOrders(session?.user?.id, session?.access_token);
      setOrders(data);
    } catch (err) {
      console.warn('Orders load error:', err);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    loadUserOrders();
    const unsubOrders = subscribeToOrders((liveOrders) => {
      setOrders(liveOrders);
    });
    return () => unsubOrders();
  }, []);

  useEffect(() => {
    if (session?.user?.id) {
      fetchCustomerProfile(session.user.id, session.access_token).then((p) => {
        if (p) setProfile(p);
      });
      loadUserOrders();
    } else {
      setProfile(null);
      loadUserOrders();
    }
  }, [session]);

  const handleLogout = () => {
    setSession(null);
    setProfile(null);
    saveSession(null);
  };

  // Add to cart handler
  const handleAddToCart = (
    med: Medicine,
    unitKey: string,
    unitLabel: string,
    price: number,
    stock: number
  ) => {
    const cartItemId = `${med.id}_${unitKey}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === cartItemId);
      if (existing) {
        if (existing.qty >= stock) {
          alert('عفواً، لا توجد كمية إضافية متاحة من هذه الوحدة بالمخزون.');
          return prev;
        }
        return prev.map((i) => (i.id === cartItemId ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          id: cartItemId,
          medicineId: med.id,
          name: med.name,
          price,
          qty: 1,
          unitKey,
          unitLabel,
          maxStock: stock,
          raw: med
        }
      ];
    });
  };

  const handleUpdateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.qty + delta;
            return newQty > 0 ? { ...item, qty: Math.min(newQty, item.maxStock) } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleSubmitOrder = async (formData: {
    name: string;
    phone: string;
    address: string;
    notes: string;
  }) => {
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const orderItems = cart.map((x) => ({
      name: `${x.name} (${x.unitLabel})`,
      quantity: x.qty,
      price: x.price,
      medicine_id: x.medicineId
    }));

    await submitOrder(
      {
        customer_name: formData.name,
        customer_phone: formData.phone,
        address: formData.address,
        notes: formData.notes,
        items: orderItems,
        total,
        user_id: session?.user?.id
      },
      session?.access_token
    );

    recordRegisteredCustomer({
      fullName: formData.name,
      phone: formData.phone,
      address: formData.address,
      email: session?.user?.email || '',
      registeredAt: new Date().toISOString()
    });

    await loadUserOrders();
  };

  // List of all currently available medicines (in-stock)
  const availableMedsList = useMemo(() => {
    return medicines.filter((m) => isAvailable(m));
  }, [medicines]);

  // Real-time count of available items in each department
  const deptCounts = useMemo(() => {
    let medCount = 0;
    let cosCount = 0;
    let mensCount = 0;
    for (const m of availableMedsList) {
      const d = getMedicineDepartment(m);
      if (d === 'mens') mensCount++;
      else if (d === 'cosmetics') cosCount++;
      else medCount++;
    }
    return {
      all: availableMedsList.length,
      medicines: medCount,
      cosmetics: cosCount,
      mens: mensCount
    };
  }, [availableMedsList]);

  // Real-time count of available items in each subcategory
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of availableMedsList) {
      const cat = getMedicineCategory(m);
      counts[cat] = (counts[cat] || 0) + 1;
      if (norm(m.otc).includes('otc')) {
        counts['otc'] = (counts['otc'] || 0) + 1;
      }
    }
    return counts;
  }, [availableMedsList]);

  // Filtered medicines in store: ONLY available medicines are shown!
  const filteredMeds = useMemo(() => {
    return availableMedsList.filter((m) => {
      // 1. Department filter
      const dept = getMedicineDepartment(m);
      if (selectedDept !== 'all' && dept !== selectedDept) return false;

      // 2. Subcategory filter
      if (selectedCategory !== 'all') {
        const cat = getMedicineCategory(m);
        if (selectedCategory === 'all_meds') {
          if (dept !== 'medicines') return false;
        } else if (selectedCategory === 'all_cosmetics') {
          if (dept !== 'cosmetics') return false;
        } else if (selectedCategory === 'all_mens') {
          if (dept !== 'mens') return false;
        } else if (selectedCategory === 'otc') {
          if (!norm(m.otc).includes('otc') && cat !== 'otc') return false;
        } else if (cat !== selectedCategory) {
          return false;
        }
      }

      // 3. OTC filter chip
      if (filterType === 'otc' && !norm(m.otc).includes('otc') && getMedicineCategory(m) !== 'otc') {
        return false;
      }

      // 4. Search query
      return matchesMedicineQuery(m, searchQuery);
    });
  }, [availableMedsList, selectedDept, selectedCategory, filterType, searchQuery]);

  // When a user searches, resolve substitutes if the searched item is out of stock or maps to an active ingredient
  const searchSubstitutesResult = useMemo(() => {
    if (!searchQuery || !searchQuery.trim()) return null;
    return resolveSubstitutesForSearchQuery(searchQuery, medicines);
  }, [searchQuery, medicines]);

  const totalAvailableCount = availableMedsList.length;

  const cartTotalCount = cart.reduce((sum, i) => sum + i.qty, 0);

  const handleAdminAuthCheck = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const candidate = pinInput.trim();
    if (!candidate) {
      setPinError('يرجى إدخال كلمة مرور صاحب الصيدلية.');
      return;
    }

    const config = await fetchAdminAuthConfig();
    if (!config) {
      setPinError('لم يتم إعداد كلمة مرور بعد. أعد تحميل الصفحة لإنشاء كلمة المرور.');
      return;
    }

    const role = await verifyAdminPassword(candidate, config);
    if (role === 'owner' || role === 'pharmacist') {
      setAdminRole(role);
      setAdminAuthenticated(true);
      navigateToMode('admin');
      setShowAdminPinModal(false);
      setPinInput('');
      setPinError('');
      return;
    }

    setPinError('كلمة المرور غير صحيحة.');
  };

  const scrollToOrders = () => {
    ordersSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // If viewMode is 'admin', require authentication via AdminAuthGate first
  if (viewMode === 'admin') {
    if (!adminAuthenticated) {
      return (
        <AdminAuthGate
          onSuccess={(role) => {
            setAdminRole(role);
            setAdminAuthenticated(true);
          }}
          onExitToStore={() => navigateToMode('customer')}
        />
      );
    }

    return (
      <>
        <AdminDashboard
          medicines={medicines}
          orders={orders}
          onUpdateMedicines={setMedicines}
          onUpdateOrders={setOrders}
          onRefreshOrders={loadUserOrders}
          onExitAdmin={() => navigateToMode('customer')}
          onLockAdmin={() => {
            setAdminAuthenticated(false);
            navigateToMode('customer');
          }}
          onOpenLinks={(tab) => {
            setLinksInitialTab(tab || 'links');
            setShowLinksModal(true);
          }}
          onAddToCart={handleAddToCart}
          adminRole={adminRole}
          onSwitchToOwner={() => setShowAdminPinModal(true)}
          onOpenDelivery={() => navigateToMode('delivery')}
        />
        <LinksModal
          isOpen={showLinksModal}
          initialTab={linksInitialTab}
          onClose={() => setShowLinksModal(false)}
          onGoToAdmin={() => {
            setShowLinksModal(false);
            navigateToMode('admin');
          }}
          onGoToCustomer={() => {
            setShowLinksModal(false);
            navigateToMode('customer');
          }}
          onGoToDelivery={() => {
            setShowLinksModal(false);
            navigateToMode('delivery');
          }}
        />
        {showAdminPinModal && (
          <div
            onClick={() => {
              setShowAdminPinModal(false);
              setPinError('');
              setPinInput('');
            }}
            className="fixed inset-0 z-50 bg-[#071b2a]/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-2xl relative border border-[#dce9f8] animate-in fade-in zoom-in-95 duration-200"
            >
              <button
                type="button"
                onClick={() => {
                  setShowAdminPinModal(false);
                  setPinError('');
                  setPinInput('');
                }}
                className="absolute top-4 left-4 w-9 h-9 rounded-xl bg-gray-100 hover:bg-rose-50 hover:text-rose-600 text-gray-600 flex items-center justify-center cursor-pointer transition-colors border border-gray-200 shadow-2xs"
                title="إغلاق (X)"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>

              <div className="text-center mb-5">
                <div className="w-14 h-14 rounded-2xl bg-[#0755b8] text-white mx-auto flex items-center justify-center text-2xl mb-3 shadow-md">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-black text-[#102a43]">التبديل لحساب صاحب الصيدلية</h3>
                <p className="text-xs text-gray-500 mt-1">
                  أدخل كلمة مرور صاحب الصيدلية لفتح الصلاحيات الكاملة
                </p>
              </div>

              <form onSubmit={handleAdminAuthCheck} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    كلمة مرور صاحب الصيدلية
                  </label>
                  <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5 bg-gray-50 focus-within:border-[#0755b8] focus-within:bg-white transition-all">
                    <Lock className="w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="اكتب كلمة مرور صاحب الصيدلية..."
                      className="w-full text-sm outline-none bg-transparent"
                      autoFocus
                      dir="ltr"
                    />
                  </div>
                  {pinError && <p className="text-xs text-rose-600 mt-1.5 font-bold">{pinError}</p>}
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#0755b8] hover:bg-[#06479b] text-white font-bold py-2.5 rounded-xl transition-all shadow-md text-sm cursor-pointer"
                  style={{ backgroundColor: '#0755b8', color: '#ffffff' }}
                >
                  تأكيد الدخول
                </button>
              </form>
            </div>
          </div>
        )}
      </>
    );
  }

  // If viewMode is 'delivery', render the dedicated Delivery Company & Couriers Portal
  if (viewMode === 'delivery') {
    return (
      <>
        <DeliveryPortal
          orders={orders}
          onUpdateOrders={setOrders}
          onRefreshOrders={loadUserOrders}
          onExitDelivery={() => navigateToMode('customer')}
        />
      </>
    );
  }

  // Pure Customer Storefront View
  return (
    <div className="min-h-screen flex flex-col bg-[#f5f9ff] text-[#15345b]">
      {/* Header */}
      <Header
        cartCount={cartTotalCount}
        onOpenCart={() => setIsCartOpen(true)}
        session={session}
        profile={profile}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
        onOpenAdmin={() => navigateToMode('admin')}
        onOpenLinks={() => setShowLinksModal(true)}
        onScrollToOrders={scrollToOrders}
        onOpenPrescription={() => setIsPrescriptionModalOpen(true)}
        onDownloadApp={handleDirectDownloadApp}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-4 sm:py-6">
        {/* Welcome Card when logged in */}
        {session && profile && (
          <div className="bg-white border-r-4 border-r-[#f20c69] border border-[#dbeaff] rounded-2xl p-4 mb-4 flex items-center justify-between shadow-2xs">
            <div>
              <p className="font-bold text-sm text-[#0755b8]">أهلاً بك، {profile.full_name} 👋</p>
              <p className="text-xs text-gray-500 mt-0.5">رقم العميل: <b>{profile.customer_number}</b></p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="bg-[#f20c69] hover:bg-[#d8085b] text-white text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer"
            >
              تسجيل الخروج
            </button>
          </div>
        )}

        {/* Hero banner with search and prescription/missing medicine triggers */}
        <Hero
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={() => {}}
          onOpenPrescription={() => setIsPrescriptionModalOpen(true)}
          onOpenRequestMissing={() => {
            setMissingMedicinePrefill(searchQuery || '');
            setIsRequestMissingModalOpen(true);
          }}
        />

        {/* Departments Visual Photo Grid (Matching Untitled_b4a3180f.jpg) */}
        <DepartmentGrid
          selectedDept={selectedDept}
          selectedCategory={selectedCategory}
          onSelect={(dept, cat) => {
            setSelectedDept(dept);
            setSelectedCategory(cat);
          }}
          deptCounts={deptCounts}
          categoryCounts={categoryCounts}
        />

        {/* Subcategories strip for currently active department (if selected) */}
        {selectedDept !== 'all' && (
          <div className="bg-white border border-[#dbe8f8] rounded-2xl p-3 my-3 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#0755b8] flex items-center gap-1.5">
                <span>🔍</span>
                <span>
                  تصنيفات فرعية لـ{' '}
                  {selectedDept === 'medicines'
                    ? 'قسم الأدوية'
                    : selectedDept === 'cosmetics'
                    ? 'قسم المستحضرات'
                    : 'صحة وحيوية الرجل'}
                  :
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedDept('all');
                  setSelectedCategory('all');
                }}
                className="text-[11px] text-slate-500 hover:text-[#0755b8] font-bold hover:underline cursor-pointer"
              >
                عرض جميع الأقسام
              </button>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  selectedCategory === 'all'
                    ? 'bg-[#f20c69] text-white shadow-sm'
                    : 'bg-[#e3effd] border border-[#96c0f6] text-[#0b3b75] hover:bg-[#0755b8] hover:text-white'
                }`}
              >
                <span>الكل</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    selectedCategory === 'all' ? 'bg-white/25 text-white' : 'bg-[#0755b8] text-white'
                  }`}
                >
                  {selectedDept === 'medicines'
                    ? deptCounts.medicines
                    : selectedDept === 'cosmetics'
                    ? deptCounts.cosmetics
                    : deptCounts.mens}
                </span>
              </button>

              {(selectedDept === 'medicines'
                ? MEDICINE_CATEGORIES
                : selectedDept === 'cosmetics'
                ? COSMETICS_CATEGORIES
                : MENS_CATEGORIES
              ).map((cat) => {
                if (cat.id === 'all_meds' || cat.id === 'all_cosmetics' || cat.id === 'all_mens') return null;
                const isSelected = selectedCategory === cat.id;
                const count = categoryCounts[cat.id] || 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-[#f20c69] text-white shadow-sm scale-102'
                        : 'bg-[#e3effd] border border-[#96c0f6] text-[#0b3b75] hover:bg-[#0755b8] hover:text-white'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                    {count > 0 && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                          isSelected ? 'bg-white/25 text-white' : 'bg-[#0755b8] text-white'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Only show medicines list when user explicitly searches or selects a department */}
        {Boolean(searchQuery.trim().length > 0 || selectedDept !== 'all' || selectedCategory !== 'all' || filterType !== 'all') && (
          <div id="products-section" className="scroll-mt-6 animate-in fade-in duration-200">
            {/* Status bar */}
            <div className="bg-[#eaf4ff] border border-[#dbeaff] rounded-xl px-4 py-2.5 text-xs text-[#0755b8] font-bold flex items-center justify-between mb-5 flex-wrap gap-2">
              <span className="flex items-center gap-1.5">
                <span>✓</span>
                <span>
                  {searchQuery.trim()
                    ? `نتائج البحث عن "${searchQuery}" (${filteredMeds.length} صنف متوفر)`
                    : `يتم عرض ${selectedDept === 'medicines' ? 'أدوية قسم الأدوية والعلاج' : selectedDept === 'cosmetics' ? 'منتجات قسم المستحضرات والتجميل' : 'منتجات القسم المحدد'} (${filteredMeds.length} صنف متوفر)`}
                </span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDept('all');
                    setSelectedCategory('all');
                    setFilterType('all');
                  }}
                  className="text-[11px] text-[#f20c69] hover:underline cursor-pointer font-bold flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>إخفاء المنتجات والرجوع</span>
                </button>
                <button
                  type="button"
                  onClick={loadMeds}
                  className="flex items-center gap-1 hover:underline cursor-pointer flex-shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingMeds ? 'animate-spin' : ''}`} />
                  <span>تحديث</span>
                </button>
              </div>
            </div>

            {/* Active Ingredient Search Indication Banner */}
            {searchSubstitutesResult && searchQuery.trim() && filteredMeds.length > 0 && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-3 px-4 flex items-center justify-between gap-2 flex-wrap mb-4 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-[#0755b8] flex items-center gap-1.5">
                    <span>🧪 المادة الفعالة:</span>
                    <span className="bg-blue-100 text-[#0755b8] px-2.5 py-0.5 rounded-lg border border-blue-200">
                      {searchSubstitutesResult.matchedActiveName}
                    </span>
                  </span>
                  <span className="text-xs text-gray-600 font-medium hidden md:inline">
                    (تم ربط المادة الفعالة بدقة وعرض الأدوية التابعة لها فقط)
                  </span>
                </div>
                <span className="text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-0.5 rounded-full">
                  {filteredMeds.length} صنف متوفر بالصيدلية ⚡
                </span>
              </div>
            )}

            {/* Medicines Catalog Grid */}
            <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
              {filteredMeds.length === 0 ? (
                searchSubstitutesResult && searchSubstitutesResult.inStockAlternatives.length > 0 ? (
                  <div className="col-span-full space-y-6">
                    {/* Out of Stock Notice & Substitutes Banner */}
                    <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border-2 border-emerald-400 rounded-3xl p-5 sm:p-7 shadow-sm">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                            <span className="text-2xl">🌿</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap mb-1.5">
                              <span className="bg-rose-100 text-rose-800 text-xs font-black px-3 py-0.5 rounded-full border border-rose-200">
                                ⚠️ "{searchQuery}" غير متوفر حالياً
                              </span>
                              <span className="bg-emerald-600 text-white text-xs font-black px-3 py-0.5 rounded-full shadow-2xs">
                                ✓ البدائل المتوفرة فوراً بالصيدلية ({searchSubstitutesResult.inStockAlternatives.length})
                              </span>
                            </div>
                            <h3 className="text-lg sm:text-xl font-black text-emerald-950">
                              متوفر فوراً بدائل متطابقة بنفس المادة الفعالة: {searchSubstitutesResult.matchedActiveName}
                            </h3>
                            <p className="text-xs sm:text-sm text-emerald-800 mt-1 leading-relaxed">
                              هذه الأدوية مكافئة تماماً للدواء المطلوب من حيث المادة الفعالة والتأثير العلاجي ومتاحة الآن في صيدلية د. هبه الشواربي للطلب والتسليم الفوري ⚡
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setMissingMedicinePrefill(searchQuery || '');
                            setIsRequestMissingModalOpen(true);
                          }}
                          className="text-xs font-black text-white bg-[#f20c69] hover:bg-[#d8085b] px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer flex-shrink-0 flex items-center gap-1.5"
                          title="طلب توفير هذا الصنف خصيصاً"
                        >
                          <Bell className="w-3.5 h-3.5 text-white" />
                          <span>طلب توفير "{searchQuery}" الأصلي</span>
                        </button>
                      </div>
                    </div>

                    {/* Grid of In-Stock Substitutes */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {searchSubstitutesResult.inStockAlternatives.map((altMed) => (
                        <MedicineCard
                          key={altMed.id}
                          medicine={altMed}
                          onAddToCart={handleAddToCart}
                          onViewAlternatives={(med) => {
                            setSelectedMedicineForAlternatives(med);
                            setIsAlternativesModalOpen(true);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div
                    className="col-span-full border-2 border-dashed border-rose-300 rounded-3xl p-8 sm:p-10 text-center shadow-sm"
                    style={{
                      backgroundColor: '#fff7fa',
                      backgroundImage: 'linear-gradient(135deg, #fff1f5 0%, #ffffff 50%, #eff6ff 100%)'
                    }}
                  >
                    <div className="w-16 h-16 rounded-3xl bg-rose-100 text-[#f20c69] flex items-center justify-center mx-auto mb-3 text-2xl font-bold shadow-xs">
                      🔍
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-[#102a43] mb-1">
                      {searchQuery.trim()
                        ? `دواء "${searchQuery}" غير متوفر حالياً في الصيدلية`
                        : 'لم نجد أدوية مطابقة للبحث'}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#47658a] max-w-md mx-auto mb-5 leading-relaxed">
                      لا تقلق! سنقوم بإبلاغ إدارة صيدلية د. هبه الشواربي فوراً لطلب هذا الدواء وتأمينه لك في أسرع وقت والتواصل معك هاتفياً أو عبر واتساب فور توفره.
                    </p>

                    <div className="flex items-center justify-center gap-3 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          setMissingMedicinePrefill(searchQuery || '');
                          setIsRequestMissingModalOpen(true);
                        }}
                        className="bg-[#f20c69] hover:bg-[#d8085b] text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-2xl shadow-md flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
                      >
                        <Bell className="w-4 h-4" />
                        <span>
                          {searchQuery.trim()
                            ? `اطلب توفير دواء "${searchQuery}" فوراً 🔔`
                            : 'طلب توفير دواء غير متوفر 🔔'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsPrescriptionModalOpen(true)}
                        className="bg-[#0755b8] hover:bg-[#06479b] text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-2xl shadow-xs flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        <Camera className="w-4 h-4" />
                        <span>فحص روشتة الطبيب 📸</span>
                      </button>
                    </div>
                  </div>
                )
              ) : (
                filteredMeds.map((med) => (
                  <MedicineCard
                    key={med.id}
                    medicine={med}
                    onAddToCart={handleAddToCart}
                    onViewAlternatives={(m) => {
                      setSelectedMedicineForAlternatives(m);
                      setIsAlternativesModalOpen(true);
                    }}
                  />
                ))
              )}
            </section>
          </div>
        )}

        {/* Customer Orders Box */}
        <div ref={ordersSectionRef}>
          <MyOrders
            orders={orders}
            loading={loadingOrders}
            onRefresh={loadUserOrders}
          />
        </div>
      </main>

      {/* Sticky Bottom Bar for Cart */}
      {cart.length > 0 && (
        <div className="sticky bottom-4 z-40 max-w-xl mx-auto w-[92%] bg-[#0755b8] text-white p-3.5 rounded-2xl shadow-[0_10px_28px_rgba(7,85,184,0.4)] flex items-center justify-between border border-blue-400/30 animate-in slide-in-from-bottom-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">🛒 سلة الطلب:</span>
            <span className="bg-[#f20c69] text-white text-xs font-black px-2 py-0.5 rounded-full min-w-[24px] text-center">
              {cartTotalCount}
            </span>
            <span className="text-xs opacity-90 mr-1">
              (
              {cart
                .reduce((sum, item) => sum + item.price * item.qty, 0)
                .toFixed(2)}{' '}
              ج.م)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="bg-[#f20c69] hover:bg-[#d8085b] text-white px-5 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
          >
            عرض ومتابعة الطلب
          </button>
        </div>
      )}

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        session={session}
        onSubmitOrder={handleSubmitOrder}
      />

      {/* Auth Gate Modal */}
      <AuthGate
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(sess) => {
          setSession(sess);
        }}
      />

      {/* Floating Quick Prescription Button (Always visible) */}
      <button
        type="button"
        onClick={() => setIsPrescriptionModalOpen(true)}
        className="fixed bottom-6 left-4 z-30 text-white font-black text-xs sm:text-sm px-4.5 py-3 rounded-full shadow-[0_8px_24px_rgba(5,150,105,0.45)] flex items-center gap-2 border-2 border-white/90 cursor-pointer transition-transform hover:scale-105 active:scale-95"
        style={{
          backgroundColor: '#047857',
          backgroundImage: 'linear-gradient(135deg, #065f46 0%, #059669 45%, #0284c7 100%)',
          color: '#ffffff'
        }}
        title="اضغط هنا لتصوير أو رفع روشتة الطبيب"
      >
        <Camera className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
        <span className="whitespace-nowrap font-black">ارفع روشتة</span>
      </button>

      {/* Customer Footer */}
      <footer className="bg-[#0755b8] text-white mt-12 py-8 px-4 border-t border-blue-600/30">
        <div className="max-w-7xl mx-auto flex justify-around gap-6 flex-wrap text-center text-xs sm:text-sm">
          <div>
            <div className="font-bold">♡ صيدلية د. هبه الشواربي</div>
            <div className="opacity-80 text-xs mt-1">صحتك وسلامتك أولويتنا دائماً</div>
          </div>
          <div>
            <div className="font-bold">✓ رعاية دوائية موثوقة</div>
            <div className="opacity-80 text-xs mt-1">أدوية ومستحضرات أصلية ومفحوصة</div>
          </div>
          <div>
            <div className="font-bold">⌕ توصيل سريع ومتابعة</div>
            <div className="opacity-80 text-xs mt-1">استلام الطلب والتوصيل للباب</div>
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <button
              type="button"
              onClick={() => navigateToMode('admin')}
              className="bg-[#f20c69] hover:bg-[#d8085b] text-white px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer text-xs font-bold shadow-xs"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>دخول لوحة الإدارة</span>
            </button>
            <button
              type="button"
              onClick={() => setShowLinksModal(true)}
              className="bg-[#053f8a] hover:bg-[#04326e] border border-blue-300/40 text-white px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer text-xs font-bold shadow-xs"
            >
              <span>🔗 روابط ومشاركة التطبيق</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Links Modal */}
      <LinksModal
        isOpen={showLinksModal}
        initialTab={linksInitialTab}
        onClose={() => setShowLinksModal(false)}
        onGoToAdmin={() => {
          setShowLinksModal(false);
          navigateToMode('admin');
        }}
        onGoToCustomer={() => {
          setShowLinksModal(false);
          navigateToMode('customer');
        }}
        onGoToDelivery={() => {
          setShowLinksModal(false);
          navigateToMode('delivery');
        }}
      />

      {/* Prescription Upload & AI Vision Scanner Modal */}
      <PrescriptionUploadModal
        isOpen={isPrescriptionModalOpen}
        onClose={() => setIsPrescriptionModalOpen(false)}
        inventory={medicines}
        onAddToCart={handleAddToCart}
        session={session}
        profile={profile}
      />

      {/* Request Missing Medicine Modal */}
      <RequestMissingMedicineModal
        isOpen={isRequestMissingModalOpen}
        onClose={() => setIsRequestMissingModalOpen(false)}
        initialMedicineName={missingMedicinePrefill}
        session={session}
        profile={profile}
      />

      {/* Medicine Alternatives & Exact Active Equivalence Modal */}
      <MedicineAlternativesModal
        isOpen={isAlternativesModalOpen}
        onClose={() => {
          setIsAlternativesModalOpen(false);
          setSelectedMedicineForAlternatives(null);
        }}
        targetMedicine={selectedMedicineForAlternatives}
        allMedicines={medicines}
        onAddToCart={handleAddToCart}
      />
      {/* Floating Bottom App Install Bar */}
      <BottomPwaBanner onOpenInstallModal={() => setShowInstallModal(true)} />

      {/* Dedicated QR & Standalone App Install Modal */}
      <AppInstallModal
        isOpen={showInstallModal}
        onClose={() => {
          setShowInstallModal(false);
          try {
            if (window.location.search.includes('install=') || window.location.search.includes('qr=')) {
              window.history.replaceState(null, '', window.location.pathname + window.location.hash);
            }
          } catch {}
        }}
        fromQr={isFromQrInstall}
      />

      {/* Offline Status Indicator */}
      {!isOnline && (
        <div
          className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-lg"
          style={{ backgroundColor: '#d97706', color: '#ffffff' }}
        >
          <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
          <span>وضع عدم الاتصال — يتم استخدام البيانات المحفوظة</span>
        </div>
      )}
    </div>
  );
};

export default App;
