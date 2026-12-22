'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Package,
  Heart,
  MapPin,
  Settings,
  CheckCircle2,
  Sparkles,
  ShoppingBag,
  LogIn,
  LogOut,
  Plus,
  Trash2,
  KeyRound,
  Truck,
  ChevronRight,
  User as UserIcon,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useWishlist } from '@/lib/context/WishlistContext';

interface AccountOrderItem {
  name: string;
  variant?: string;
  selected_variant?: string;
  price?: number;
  unit_price?: number;
  quantity?: number;
  image?: string;
  primary_image?: string;
  product?: { primary_image?: string; name?: string; selling_price?: number };
}

interface AccountOrderRecord {
  id: string;
  placed_at?: string;
  date?: string;
  grand_total?: number;
  total?: number;
  status?: string;
  tracking_id?: string;
  awb?: string;
  shipping_address?: string;
  pincode?: string;
  courier_name?: string;
  items: AccountOrderItem[];
}

interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  pincode: string;
  isDefault?: boolean;
}

interface CustomProofRecord {
  id: string;
  product_name?: string;
  date?: string;
  status?: string;
  quote?: number;
  previewUrl?: string;
}

interface AccountPreferences {
  fullName: string;
  phone: string;
  packaging: string;
}

const ADDRESSES_KEY = 'rooh_saved_addresses_v1';
const PREFS_KEY = 'rooh_account_prefs_v1';

function getInitials(name: string | undefined): string {
  if (!name) return 'RV';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

export default function AccountPage() {
  const [activeTab, setActiveTab] = useState<'orders' | 'proofs' | 'addresses' | 'settings'>('orders');
  const { wishlistCount } = useWishlist();

  const [orders, setOrders] = useState<AccountOrderRecord[]>([]);
  const [customProofs, setCustomProofs] = useState<CustomProofRecord[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [prefs, setPrefs] = useState<AccountPreferences>({
    fullName: '',
    phone: '',
    packaging: 'Rooh Signature Wax-Sealed Burgundy Box',
  });
  const [prefsSaved, setPrefsSaved] = useState(false);

  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPin, setAddrPin] = useState('');

  const [activeSession, setActiveSession] = useState<{
    name: string;
    email: string;
    avatar?: string;
    provider?: string;
  } | null>(null);

  useEffect(() => {
    const hydrate = async () => {
      try {
        const gmailRaw = localStorage.getItem('rooh_gmail_user_v1');
        const patronRaw = localStorage.getItem('rooh_patron_user_v1');
        if (gmailRaw) {
          const g = JSON.parse(gmailRaw);
          if (g?.email) {
            setActiveSession({
              name: g.name || g.email.split('@')[0],
              email: g.email,
              avatar: g.avatar || '',
              provider: g.provider || 'google',
            });
          }
        } else if (patronRaw) {
          const p = JSON.parse(patronRaw);
          if (p?.email) {
            setActiveSession({
              name: p.name || p.email.split('@')[0],
              email: p.email,
              provider: 'password',
            });
          }
        } else {
          const res = await fetch('/api/auth/session', { cache: 'no-store' }).catch(() => null);
          const data = res ? await res.json().catch(() => null) : null;
          if (data?.authenticated && data?.user?.email) {
            const u = {
              name: String(data.user.name || data.user.email.split('@')[0]),
              email: String(data.user.email),
              avatar: String(data.user.avatar || ''),
              provider: String(data.user.provider || 'google'),
            };
            setActiveSession(u);
            localStorage.setItem('rooh_gmail_user_v1', JSON.stringify(u));
          } else {
            setActiveSession(null);
          }
        }

        const ordersRaw = localStorage.getItem('rooh_orders');
        if (ordersRaw) {
          const parsed = JSON.parse(ordersRaw);
          if (Array.isArray(parsed)) setOrders(parsed);
        }

        const proofsRaw = localStorage.getItem('rooh_custom_orders');
        if (proofsRaw) {
          const parsedProofs = JSON.parse(proofsRaw);
          if (Array.isArray(parsedProofs)) setCustomProofs(parsedProofs);
        }

        const addrRaw = localStorage.getItem(ADDRESSES_KEY);
        if (addrRaw) {
          const parsedAddr = JSON.parse(addrRaw);
          if (Array.isArray(parsedAddr)) setAddresses(parsedAddr);
        }

        const prefsRaw = localStorage.getItem(PREFS_KEY);
        if (prefsRaw) {
          const parsedPrefs = JSON.parse(prefsRaw);
          setPrefs((prev) => ({ ...prev, ...parsedPrefs }));
        }
      } catch {
        // ignore storage errors
      }
    };

    const t = setTimeout(() => void hydrate(), 0);
    const onSync = () => void hydrate();
    window.addEventListener('storage', onSync);
    window.addEventListener('rooh-auth-changed', onSync);
    return () => {
      clearTimeout(t);
      window.removeEventListener('storage', onSync);
      window.removeEventListener('rooh-auth-changed', onSync);
    };
  }, []);

  const handleSignOutAll = async () => {
    localStorage.removeItem('rooh_gmail_user_v1');
    localStorage.removeItem('rooh_patron_user_v1');
    setActiveSession(null);
    await fetch('/api/auth/session', { method: 'DELETE' }).catch(() => {});
    window.dispatchEvent(new Event('rooh-auth-changed'));
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrName.trim() || !addrStreet.trim() || !addrPin.trim()) return;
    const next: SavedAddress[] = [
      {
        id: `addr-${Date.now()}`,
        label: addrLabel.trim() || 'Home',
        fullName: addrName.trim(),
        phone: addrPhone.trim(),
        street: addrStreet.trim(),
        city: addrCity.trim(),
        pincode: addrPin.trim(),
        isDefault: addresses.length === 0,
      },
      ...addresses,
    ];
    setAddresses(next);
    localStorage.setItem(ADDRESSES_KEY, JSON.stringify(next));
    setAddrName('');
    setAddrPhone('');
    setAddrStreet('');
    setAddrCity('');
    setAddrPin('');
    setShowAddAddress(false);
  };

  const handleSetDefaultAddress = (id: string) => {
    const next = addresses.map((a) => ({ ...a, isDefault: a.id === id }));
    setAddresses(next);
    localStorage.setItem(ADDRESSES_KEY, JSON.stringify(next));
  };

  const handleDeleteAddress = (id: string) => {
    const next = addresses.filter((a) => a.id !== id);
    setAddresses(next);
    localStorage.setItem(ADDRESSES_KEY, JSON.stringify(next));
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    setPrefsSaved(true);
    setTimeout(() => setPrefsSaved(false), 2500);
  };

  const displayName = activeSession?.name || prefs.fullName || 'Welcome to Rooh Vastr';
  const displaySubtitle = activeSession
    ? activeSession.email
    : 'Sign in with Google or your account ID to sync orders & saved addresses';
  const initials = activeSession ? getInitials(activeSession.name) : 'RV';

  const tabs: Array<{
    id: 'orders' | 'proofs' | 'addresses' | 'settings';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
  }> = [
    { id: 'orders', label: 'Orders', icon: Package, badge: orders.length },
    { id: 'addresses', label: 'Addresses', icon: MapPin, badge: addresses.length },
    { id: 'proofs', label: 'Custom Proofs', icon: Sparkles, badge: customProofs.length || undefined },
    { id: 'settings', label: 'Preferences', icon: Settings },
  ];

  return (
    <div className="bg-[#FAF7F2] min-h-screen py-8 md:py-12 pb-28">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Sleek Profile Header Card */}
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-stone-200/80 shadow-xs transition-all">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            {/* Avatar + Identity */}
            <div className="flex items-center gap-4 min-w-0">
              {activeSession?.avatar ? (
                <Image
                  src={activeSession.avatar}
                  alt={displayName}
                  width={64}
                  height={64}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-stone-200 shadow-xs shrink-0"
                  unoptimized
                />
              ) : (
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#6D1835] to-[#4A0F23] text-amber-100 font-serif text-xl sm:text-2xl font-bold flex items-center justify-center shadow-xs shrink-0">
                  {activeSession ? initials : <UserIcon className="w-6 h-6 text-amber-200" />}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif text-xl sm:text-2xl text-[#242124] font-bold truncate">
                    {displayName}
                  </h1>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${
                      activeSession
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-stone-100 text-stone-600 border border-stone-200'
                    }`}
                  >
                    {activeSession
                      ? activeSession.provider === 'google'
                        ? 'Google Verified'
                        : 'Signed In'
                      : 'Guest View'}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-1 truncate">{displaySubtitle}</p>
              </div>
            </div>

            {/* Clean, Non-crowded Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!activeSession ? (
                <>
                  <a
                    href="/api/auth/google?next=/account"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 hover:border-[#6D1835] text-xs font-bold text-[#242124] whitespace-nowrap transition-all"
                  >
                    <span className="font-extrabold text-rose-600">G</span>
                    <span>Continue with Gmail</span>
                  </a>
                  <Link
                    href="/login?redirect=/account"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold whitespace-nowrap shadow-xs transition-all"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/wishlist"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FAF7F2] text-xs font-semibold text-[#242124] hover:border-[#6D1835] whitespace-nowrap transition-all"
                  >
                    <Heart className="w-3.5 h-3.5 text-[#6D1835] fill-[#6D1835]" />
                    <span>Wishlist ({wishlistCount})</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOutAll}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 whitespace-nowrap transition-all cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Subtle Quick Metrics Strip */}
          <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-stone-100 text-center sm:text-left">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className="rounded-2xl bg-[#FAF7F2]/80 hover:bg-[#FAF7F2] px-3.5 py-2.5 transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                Orders
              </span>
              <span className="text-sm sm:text-base font-bold text-[#242124]">{orders.length}</span>
            </button>
            <Link
              href="/wishlist"
              className="rounded-2xl bg-[#FAF7F2]/80 hover:bg-[#FAF7F2] px-3.5 py-2.5 transition-colors"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                Wishlist
              </span>
              <span className="text-sm sm:text-base font-bold text-[#242124]">{wishlistCount}</span>
            </Link>
            <button
              type="button"
              onClick={() => setActiveTab('addresses')}
              className="rounded-2xl bg-[#FAF7F2]/80 hover:bg-[#FAF7F2] px-3.5 py-2.5 transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                Addresses
              </span>
              <span className="text-sm sm:text-base font-bold text-[#242124]">{addresses.length}</span>
            </button>
          </div>
        </div>

        {/* Mobile 2x2 Clean Pill Grid (no text cutoffs on narrow screens) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 lg:hidden">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-[#6D1835] text-white shadow-xs'
                    : 'bg-white border border-stone-200 text-stone-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      active ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Sticky Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-24 bg-white rounded-3xl border border-stone-200/80 p-2.5 shadow-xs space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#6D1835] text-white shadow-xs'
                      : 'text-stone-600 hover:bg-[#FAF7F2] hover:text-[#6D1835]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </div>
                  {tab.badge !== undefined && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="my-2 border-t border-stone-100" />
            <Link
              href="/custom-printing"
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-2xl text-xs font-semibold text-[#6D1835] hover:bg-[#6D1835]/5 transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4" /> Bespoke Studio
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/track-order"
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-2xl text-xs font-semibold text-stone-600 hover:bg-stone-50 transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Truck className="w-4 h-4" /> Track Any Order
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </aside>

          {/* Content Panel */}
          <div className="lg:col-span-9 space-y-5">
            {/* ORDERS TAB */}
            {activeTab === 'orders' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#242124]">
                    Order History
                  </h2>
                  <Link
                    href="/shop"
                    className="hidden sm:inline-flex text-xs font-bold text-[#6D1835] hover:underline whitespace-nowrap"
                  >
                    Shop Collections &rarr;
                  </Link>
                </div>

                {orders.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-stone-200/80 p-10 text-center space-y-3 shadow-xs">
                    <div className="w-12 h-12 rounded-2xl bg-[#FAF7F2] text-[#6D1835] flex items-center justify-center mx-auto">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                    <h3 className="font-serif text-lg font-bold text-[#242124]">
                      No Orders Placed Yet
                    </h3>
                    <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                      Your placed orders, invoices, and live delivery route tracking will appear right here.
                    </p>
                    <Link
                      href="/shop"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#6D1835] text-white text-xs font-bold hover:bg-[#521327] transition-colors"
                    >
                      Explore Catalog &rarr;
                    </Link>
                  </div>
                ) : (
                  orders.map((order) => {
                    const orderTotal = Number(order.grand_total ?? order.total ?? 0);
                    const placedLabel = order.placed_at
                      ? new Date(order.placed_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : order.date || 'Recent';
                    const statusText = order.status || 'Confirmed';
                    const isDelivered = statusText.toLowerCase() === 'delivered';

                    return (
                      <div
                        key={order.id}
                        className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-xs hover:shadow-sm transition-shadow"
                      >
                        <div className="bg-[#FAF7F2]/70 px-5 sm:px-6 py-4 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                            <div>
                              <span className="text-stone-400 uppercase tracking-wider block text-[10px] font-bold">
                                Order ID
                              </span>
                              <span className="font-mono font-bold text-[#242124]">{order.id}</span>
                            </div>
                            <div>
                              <span className="text-stone-400 uppercase tracking-wider block text-[10px] font-bold">
                                Placed
                              </span>
                              <span className="font-medium text-stone-700">{placedLabel}</span>
                            </div>
                            <div>
                              <span className="text-stone-400 uppercase tracking-wider block text-[10px] font-bold">
                                Total
                              </span>
                              <span className="font-bold text-[#6D1835]">
                                {formatCurrency(orderTotal)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${
                                isDelivered
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {statusText}
                            </span>
                            <Link
                              href={`/track-order?orderId=${encodeURIComponent(order.id)}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-stone-200 bg-white text-[11px] font-bold text-[#242124] hover:border-[#6D1835] hover:text-[#6D1835] whitespace-nowrap transition-all"
                            >
                              <Truck className="w-3.5 h-3.5 text-[#6D1835]" />
                              <span>Track Live Order</span>
                            </Link>
                          </div>
                        </div>

                        {order.shipping_address && (
                          <div className="px-5 sm:px-6 py-2.5 bg-stone-50/50 border-b border-stone-100 text-[11px] text-stone-500 flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            <span className="truncate">{order.shipping_address}</span>
                          </div>
                        )}

                        <div className="p-5 sm:p-6 divide-y divide-stone-100">
                          {(order.items || []).map((item, idx) => {
                            const itemImg =
                              item.primary_image || item.image || item.product?.primary_image || '';
                            const itemName = item.name || item.product?.name || 'Rooh Vastr Item';
                            const itemPrice = Number(
                              item.price ?? item.unit_price ?? item.product?.selling_price ?? 0
                            );
                            const variantLabel = item.variant || item.selected_variant || '';
                            return (
                              <div
                                key={`${order.id}-${idx}`}
                                className="flex items-center gap-4 py-3 first:pt-0 last:pb-0"
                              >
                                {itemImg ? (
                                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-stone-100 relative shrink-0 border border-stone-200/80">
                                    <Image
                                      src={itemImg}
                                      alt={itemName}
                                      fill
                                      className="object-cover"
                                      unoptimized
                                    />
                                  </div>
                                ) : (
                                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#FAF7F2] to-stone-100 border border-stone-200/80 flex items-center justify-center shrink-0 text-[#6D1835]">
                                    <ShoppingBag className="w-5 h-5" />
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <h3 className="font-semibold text-[#242124] text-sm truncate">
                                    {itemName}
                                  </h3>
                                  <p className="text-xs text-stone-500 mt-0.5">
                                    {variantLabel ? `${variantLabel} · ` : ''}Qty: {item.quantity || 1}
                                  </p>
                                </div>
                                <div className="text-sm font-bold text-[#242124] shrink-0">
                                  {formatCurrency(itemPrice)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* BESPOKE PROOFS TAB */}
            {activeTab === 'proofs' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#242124]">
                    Bespoke Printing Requests
                  </h2>
                  <Link
                    href="/custom-printing"
                    className="text-xs font-bold text-[#6D1835] hover:underline"
                  >
                    + New Custom Design
                  </Link>
                </div>

                {customProofs.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-stone-200/80 p-10 text-center space-y-3 shadow-xs">
                    <div className="w-12 h-12 rounded-2xl bg-[#FAF7F2] text-[#6D1835] flex items-center justify-center mx-auto">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <h3 className="font-serif text-lg font-bold text-[#242124]">
                      No Custom Print Requests Yet
                    </h3>
                    <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                      Submit a bespoke hoodie, tee, mug, or corporate bulk print request to track design proofs here.
                    </p>
                    <Link
                      href="/custom-printing"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#6D1835] text-white text-xs font-bold hover:bg-[#521327]"
                    >
                      Open Custom Studio &rarr;
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {customProofs.map((proof) => (
                      <div
                        key={proof.id}
                        className="bg-white rounded-3xl border border-stone-200/80 p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs"
                      >
                        <div>
                          <span className="font-mono text-xs font-bold text-[#6D1835]">
                            {proof.id}
                          </span>
                          <h3 className="font-semibold text-sm text-[#242124] mt-0.5">
                            {proof.product_name || 'Custom Print Request'}
                          </h3>
                          <p className="text-xs text-stone-500">{proof.date || 'Submitted'}</p>
                        </div>
                        <Link
                          href={`/track-order?orderId=${encodeURIComponent(proof.id)}`}
                          className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-[#242124] hover:border-[#6D1835] hover:text-[#6D1835]"
                        >
                          View Status &rarr;
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SAVED ADDRESSES TAB */}
            {activeTab === 'addresses' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#242124]">
                    Saved Shipping Addresses
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowAddAddress((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddAddress ? 'Close Form' : 'Add Address'}</span>
                  </button>
                </div>

                {showAddAddress && (
                  <form
                    onSubmit={handleSaveAddress}
                    className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                          Label
                        </label>
                        <select
                          value={addrLabel}
                          onChange={(e) => setAddrLabel(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FAF7F2] text-xs"
                        >
                          <option value="Home">Home</option>
                          <option value="Work">Work / Office</option>
                          <option value="Gift Drop">Gift Recipient</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                          Recipient Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Full name"
                          value={addrName}
                          onChange={(e) => setAddrName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FAF7F2] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                          Phone *
                        </label>
                        <input
                          type="tel"
                          required
                          placeholder="10-digit mobile"
                          value={addrPhone}
                          onChange={(e) => setAddrPhone(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FAF7F2] text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                          House / Street / Locality *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="House no., street, landmark"
                          value={addrStreet}
                          onChange={(e) => setAddrStreet(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FAF7F2] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                          City
                        </label>
                        <input
                          type="text"
                          placeholder="New Delhi"
                          value={addrCity}
                          onChange={(e) => setAddrCity(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FAF7F2] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                          Pincode *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          placeholder="110016"
                          value={addrPin}
                          onChange={(e) => setAddrPin(e.target.value.replace(/[^\d]/g, ''))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FAF7F2] text-xs font-mono"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold cursor-pointer"
                    >
                      Save Address
                    </button>
                  </form>
                )}

                {addresses.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-stone-200/80 p-10 text-center space-y-2 shadow-xs">
                    <MapPin className="w-7 h-7 text-stone-400 mx-auto" />
                    <p className="text-sm font-semibold text-[#242124]">No Saved Addresses</p>
                    <p className="text-xs text-stone-500">
                      Click &quot;Add Address&quot; above to save a fast-checkout delivery location.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="bg-white rounded-3xl border border-stone-200/80 p-5 relative shadow-xs space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700">
                            {addr.label}
                          </span>
                          {addr.isDefault && (
                            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                              Default
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-[#242124] text-sm">{addr.fullName}</h3>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          {addr.street}
                          {addr.city ? `, ${addr.city}` : ''} — {addr.pincode}
                          {addr.phone && (
                            <span className="block text-stone-400 mt-1">Phone: {addr.phone}</span>
                          )}
                        </p>
                        <div className="flex items-center gap-4 pt-2 border-t border-stone-100 text-xs font-bold">
                          {!addr.isDefault && (
                            <button
                              type="button"
                              onClick={() => handleSetDefaultAddress(addr.id)}
                              className="text-[#6D1835] hover:underline cursor-pointer"
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(addr.id)}
                            className="inline-flex items-center gap-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PREFERENCES TAB */}
            {activeTab === 'settings' && (
              <form
                onSubmit={handleSavePreferences}
                className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 space-y-6 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#242124]">
                      Account Preferences
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Manage your contact info, gift packaging default, and password security.
                    </p>
                  </div>
                  {prefsSaved && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Saved
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      placeholder="Enter your full name"
                      value={prefs.fullName || activeSession?.name || ''}
                      onChange={(e) => setPrefs({ ...prefs, fullName: e.target.value })}
                      className="w-full text-xs px-4 py-3 rounded-xl border border-stone-200 bg-[#FAF7F2]/60 focus:outline-none focus:border-[#6D1835]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1.5">
                      Account Email
                    </label>
                    <input
                      type="email"
                      readOnly
                      placeholder="Sign in to link your Gmail / email"
                      value={activeSession?.email || ''}
                      className="w-full text-xs px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-stone-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1.5">
                      WhatsApp Mobile (Order Alerts)
                    </label>
                    <input
                      type="tel"
                      placeholder="10-digit WhatsApp number"
                      value={prefs.phone}
                      onChange={(e) => setPrefs({ ...prefs, phone: e.target.value })}
                      className="w-full text-xs px-4 py-3 rounded-xl border border-stone-200 bg-[#FAF7F2]/60 focus:outline-none focus:border-[#6D1835]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1.5">
                      Preferred Gift Packaging
                    </label>
                    <select
                      value={prefs.packaging}
                      onChange={(e) => setPrefs({ ...prefs, packaging: e.target.value })}
                      className="w-full text-xs px-4 py-3 rounded-xl border border-stone-200 bg-[#FAF7F2]/60 focus:outline-none focus:border-[#6D1835]"
                    >
                      <option>Rooh Signature Wax-Sealed Burgundy Box</option>
                      <option>Eco-Friendly Minimalist Kraft Wrapping</option>
                      <option>Festive Gold Ribbon Keepsake</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    Save Preferences
                  </button>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/reset-password"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D1835] hover:underline"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Reset Password (Gmail)
                    </Link>
                    {activeSession && (
                      <button
                        type="button"
                        onClick={handleSignOutAll}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Log Out
                      </button>
                    )}
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
