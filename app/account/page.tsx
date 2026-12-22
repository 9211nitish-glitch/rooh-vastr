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
  MessageCircle, 
  ShoppingBag,
  LogIn,
  LogOut,
  Bike,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useWishlist } from '@/lib/context/WishlistContext';
import { supabase, isSupabaseReady } from '@/lib/supabase/client';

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

export default function AccountPage() {
  const [activeTab, setActiveTab] = useState<'orders' | 'proofs' | 'addresses' | 'settings'>('orders');
  const { wishlistCount } = useWishlist();
  const [orders, setOrders] = useState<AccountOrderRecord[]>([]);
  const [gmailUser, setGmailUser] = useState<{
    email: string;
    name?: string;
    avatar?: string;
  } | null>(null);
  const [patronUser, setPatronUser] = useState<{
    name: string;
    email: string;
    phone?: string;
  } | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginNameInput, setLoginNameInput] = useState('');
  const [loginEmailInput, setLoginEmailInput] = useState('');
  const [loginPhoneInput, setLoginPhoneInput] = useState('');
  const [oauthNotice, setOauthNotice] = useState<string | null>(null);
  const [isConnectingGmail, setIsConnectingGmail] = useState(false);

  useEffect(() => {
    const loadOrders = () => {
      try {
        const raw = localStorage.getItem('rooh_orders');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setOrders(parsed);
          } else {
            setOrders([]);
          }
        } else {
          setOrders([]);
        }
        const savedGmail = localStorage.getItem('rooh_gmail_user_v1');
        if (savedGmail) {
          const parsedUser = JSON.parse(savedGmail);
          if (parsedUser?.email) setGmailUser(parsedUser);
          else setGmailUser(null);
        } else {
          setGmailUser(null);
        }
        const savedPatron = localStorage.getItem('rooh_patron_user_v1');
        if (savedPatron) {
          const p = JSON.parse(savedPatron);
          if (p?.email || p?.name) setPatronUser(p);
          else setPatronUser(null);
        } else {
          setPatronUser(null);
        }
      } catch {
        setOrders([]);
      }
    };
    const t = setTimeout(loadOrders, 0);
    window.addEventListener('storage', loadOrders);
    window.addEventListener('rooh-auth-changed', loadOrders);
    return () => {
      clearTimeout(t);
      window.removeEventListener('storage', loadOrders);
      window.removeEventListener('rooh-auth-changed', loadOrders);
    };
  }, []);

  const handleGmailSignIn = async () => {
    setOauthNotice(null);
    if (!isSupabaseReady || !supabase) {
      setOauthNotice('Google OAuth requires NEXT_PUBLIC_SUPABASE_URL — use Email Sign In below.');
      setShowLoginModal(true);
      return;
    }
    setIsConnectingGmail(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/account`,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) {
        setOauthNotice(error.message || 'Enable Google provider in Supabase Auth dashboard or sign in with Email below.');
        setShowLoginModal(true);
      }
    } catch {
      setOauthNotice('Could not start Gmail sign-in — use Email Sign In below.');
      setShowLoginModal(true);
    } finally {
      setIsConnectingGmail(false);
    }
  };

  const handlePatronEmailSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmailInput.trim() && !loginPhoneInput.trim()) return;
    const profile = {
      name: loginNameInput.trim() || loginEmailInput.split('@')[0] || 'Rooh Patron',
      email: loginEmailInput.trim() || 'patron@roohvastr.in',
      phone: loginPhoneInput.trim() || '+91 96548 61504',
    };
    localStorage.setItem('rooh_patron_user_v1', JSON.stringify(profile));
    setPatronUser(profile);
    setShowLoginModal(false);
    setOauthNotice(null);
    window.dispatchEvent(new Event('rooh-auth-changed'));
  };

  const handleSignOutAll = async () => {
    localStorage.removeItem('rooh_gmail_user_v1');
    localStorage.removeItem('rooh_patron_user_v1');
    setGmailUser(null);
    setPatronUser(null);
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    window.dispatchEvent(new Event('rooh-auth-changed'));
  };

  const activeSession = gmailUser || patronUser;

  // Account profile summary
  const user = {
    name: activeSession?.name || 'Guest Patron (Not Logged In)',
    email: activeSession?.email || 'Sign in with Gmail or Email to sync',
    phone: patronUser?.phone || '+91 96548 61504',
    memberTier: gmailUser
      ? 'Verified Gmail Patron'
      : patronUser
      ? 'Signed-In Patron'
      : 'Guest Session',
    memberSince: '2026',
  };

  const demoCustomProofs = [
    {
      id: 'BESPOKE-904',
      product: 'Custom Anniversary Photo Hoodie',
      canvasColor: 'Deep Burgundy',
      placement: 'Center Chest + Left Wrist Date',
      status: 'Proof Sent on WhatsApp',
      lastUpdate: 'Yesterday at 4:30 PM',
      quote: 2199,
      previewUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=400&q=80',
    },
  ];

  return (
    <div className="bg-[#FAF7F2] min-h-screen py-10 md:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Profile Banner */}
        <div className="bg-white rounded-3xl p-6 md:p-8 border border-stone-200/90 shadow-sm mb-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#6D1835] text-amber-200 font-serif text-2xl font-bold flex items-center justify-center border-2 border-stone-100 shadow-md">
              KR
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="font-serif text-2xl text-[#242124] font-medium">{user.name}</h1>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-[#6D1835]/10 text-[#6D1835] px-2.5 py-0.5 rounded-full">
                  {user.memberTier}
                </span>
              </div>
              <p className="text-xs text-stone-500 font-light">
                {user.email} &bull; {user.phone} &bull; Member since {user.memberSince}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-stretch md:self-auto">
            {!activeSession ? (
              <>
                <Link
                  href="/login?redirect=/account"
                  className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-stone-300 bg-white text-xs font-semibold text-[#242124] hover:border-[#6D1835] hover:text-[#6D1835] transition-all"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#6D1835]" />
                  Login / Sign Up
                </Link>
                <button
                  type="button"
                  onClick={handleGmailSignIn}
                  disabled={isConnectingGmail}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#6D1835]/30 bg-[#6D1835]/5 text-xs font-semibold text-[#6D1835] hover:bg-[#6D1835] hover:text-white transition-all cursor-pointer"
                >
                  <span className="font-bold">G</span>
                  {isConnectingGmail ? 'Connecting...' : 'Gmail 1-Click'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleSignOutAll}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Log Out ({activeSession.name || activeSession.email})
              </button>
            )}
            <Link
              href="/wishlist"
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-stone-200 bg-[#FAF7F2] text-xs font-semibold uppercase tracking-wider text-[#242124] hover:border-[#6D1835] hover:text-[#6D1835] transition-all"
            >
              <Heart className="w-3.5 h-3.5 text-[#6D1835] fill-[#6D1835]" />
              Wishlist ({wishlistCount})
            </Link>
            <Link
              href="/custom-printing"
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#6D1835] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#56132a] transition-all shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              Bespoke Studio
            </Link>
          </div>
        </div>

        {showLoginModal && !activeSession && (
          <form
            onSubmit={handlePatronEmailSignIn}
            className="mb-8 bg-white rounded-3xl border border-stone-200 p-6 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">Full Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Nitish Kumar"
                value={loginNameInput}
                onChange={(e) => setLoginNameInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">Gmail / Email</label>
              <input
                type="email"
                required
                placeholder="you@gmail.com"
                value={loginEmailInput}
                onChange={(e) => setLoginEmailInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">Mobile (Optional)</label>
              <input
                type="tel"
                placeholder="98XXXXXXXX"
                value={loginPhoneInput}
                onChange={(e) => setLoginPhoneInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs bg-[#FAF7F2]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold cursor-pointer"
              >
                Sign In Now
              </button>
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="py-2.5 px-3 rounded-xl border border-stone-300 text-xs text-stone-600 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {oauthNotice && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            {oauthNotice}
          </div>
        )}

        {/* Tab Navigation & Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Navigation Sidebar */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-stone-200 p-2 shadow-xs space-y-1">
            <button
              onClick={() => setActiveTab('orders')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#6D1835] text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-50 hover:text-[#6D1835]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Package className="w-4 h-4" />
                <span>My Orders</span>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeTab === 'orders' ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'}`}>
                {orders.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('proofs')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'proofs'
                  ? 'bg-[#6D1835] text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-50 hover:text-[#6D1835]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-4 h-4" />
                <span>Bespoke Proofs</span>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeTab === 'proofs' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'}`}>
                1 Action
              </span>
            </button>

            <button
              onClick={() => setActiveTab('addresses')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'addresses'
                  ? 'bg-[#6D1835] text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-50 hover:text-[#6D1835]'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>Saved Addresses</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#6D1835] text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-50 hover:text-[#6D1835]'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Account Preferences</span>
            </button>
          </div>

          {/* Main Tab Panel */}
          <div className="lg:col-span-9 space-y-6">
            
            {/* ORDERS TAB */}
            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl text-[#242124]">Order History</h2>
                  <Link href="/shop" className="text-xs font-semibold text-[#6D1835] uppercase tracking-wider hover:underline">
                    Explore New Collections &rarr;
                  </Link>
                </div>

                {orders.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-3">
                    <ShoppingBag className="w-8 h-8 mx-auto text-stone-400" />
                    <p className="text-sm font-semibold text-stone-700">
                      Abhi koi order place nahi hua hai.
                    </p>
                    <Link
                      href="/shop"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#6D1835] text-white text-xs font-bold hover:bg-[#521026]"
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
                    return (
                      <div key={order.id} className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
                        <div className="bg-[#FAF7F2] px-6 py-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                          <div className="flex flex-wrap items-center gap-6">
                            <div>
                              <span className="text-stone-500 uppercase tracking-widest block text-[10px]">Order ID</span>
                              <span className="font-bold text-[#242124]">{order.id}</span>
                            </div>
                            <div>
                              <span className="text-stone-500 uppercase tracking-widest block text-[10px]">Placed On</span>
                              <span className="font-medium text-[#242124]">{placedLabel}</span>
                            </div>
                            <div>
                              <span className="text-stone-500 uppercase tracking-widest block text-[10px]">Total Paid</span>
                              <span className="font-bold text-[#6D1835]">{formatCurrency(orderTotal)}</span>
                            </div>
                            {order.shipping_address && (
                              <div className="max-w-xs">
                                <span className="text-stone-500 uppercase tracking-widest block text-[10px]">Delivery Location</span>
                                <span className="font-medium text-[#242124] line-clamp-1">
                                  {order.shipping_address}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-3">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                statusText.toLowerCase() === 'delivered'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {statusText}
                            </span>
                            <Link
                              href={`/track-order?orderId=${encodeURIComponent(order.id)}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-[11px] font-semibold text-[#242124] hover:border-[#6D1835] hover:text-[#6D1835] transition-all"
                            >
                              Track on Google Map &rarr;
                            </Link>
                          </div>
                        </div>

                        <div className="p-6 divide-y divide-stone-100">
                          {(order.items || []).map((item, idx) => {
                            const itemImg =
                              item.primary_image ||
                              item.image ||
                              item.product?.primary_image ||
                              '/images/products/tees/moon-child-halftone-tee/black-heavy.webp';
                            const itemName = item.name || item.product?.name || 'Rooh Vastr Product';
                            const itemPrice = Number(
                              item.price ?? item.unit_price ?? item.product?.selling_price ?? 0
                            );
                            const itemVariant =
                              item.selected_variant ||
                              item.variant ||
                              `Qty: ${item.quantity || 1}`;
                            return (
                              <div key={idx} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                                <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-stone-100 shrink-0">
                                  <Image src={itemImg} alt={itemName} fill className="object-cover" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-medium text-[#242124] text-sm truncate">{itemName}</h4>
                                  <p className="text-xs text-stone-500">{itemVariant}</p>
                                </div>
                                <div className="text-right">
                                  <span className="font-semibold text-stone-900 text-sm">{formatCurrency(itemPrice)}</span>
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
              <div className="space-y-6">
                <div>
                  <h2 className="font-serif text-2xl text-[#242124]">Bespoke 2D Mockup Proofs</h2>
                  <p className="text-xs text-stone-600 mt-1 font-light">
                    Review and sign off on your customized print mockups rendered by Rooh Vastr master artisans before printing begins.
                  </p>
                </div>

                {demoCustomProofs.map((proof) => (
                  <div key={proof.id} className="bg-white rounded-2xl border-2 border-[#6D1835]/30 p-6 shadow-sm">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-stone-100 mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold uppercase text-[#6D1835]">{proof.id}</span>
                          <span className="bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                            {proof.status}
                          </span>
                        </div>
                        <h3 className="font-serif text-lg text-[#242124]">{proof.product}</h3>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-stone-500 block uppercase tracking-wider">Estimated Quote</span>
                        <span className="font-serif text-xl font-bold text-[#6D1835]">{formatCurrency(proof.quote)}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-stone-600 mb-6 bg-[#FAF7F2] p-4 rounded-xl">
                      <div>
                        <span className="font-semibold text-stone-900">Base Garment Color:</span> {proof.canvasColor}
                      </div>
                      <div>
                        <span className="font-semibold text-stone-900">Print Placement:</span> {proof.placement}
                      </div>
                      <div>
                        <span className="font-semibold text-stone-900">Proof Dispatched:</span> {proof.lastUpdate}
                      </div>
                      <div>
                        <span className="font-semibold text-stone-900">Revisions Left:</span> 2 Complimentary
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3">
                      <a
                        href="https://wa.me/919654861504?text=Hello%20Rooh%20Vastr,%20I%20am%20reviewing%20my%20Bespoke%20Proof%20BESPOKE-904"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#25D366] text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-xl hover:bg-[#20ba59] transition-all shadow-xs"
                      >
                        <MessageCircle className="w-4 h-4" /> Open WhatsApp Proof Chat
                      </a>
                      <button
                        onClick={() => alert('Proof approved! Order has been scheduled for priority printing in the atelier.')}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#6D1835] text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-xl hover:bg-[#56132a] transition-all shadow-xs cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Approve Proof & Produce
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* SAVED ADDRESSES TAB */}
            {activeTab === 'addresses' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl text-[#242124]">Saved Shipping Addresses</h2>
                  <button
                    onClick={() => alert('Address modal opened')}
                    className="text-xs font-semibold text-[#6D1835] uppercase tracking-wider hover:underline"
                  >
                    + Add New Address
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border border-stone-200 p-6 relative">
                    <span className="absolute top-4 right-4 bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                      Default Home
                    </span>
                    <h3 className="font-medium text-[#242124] text-base mb-1">Kabir Roy</h3>
                    <p className="text-xs text-stone-600 leading-relaxed font-light mb-4">
                      Apartment 402, Lotus Heights<br />
                      Indiranagar 100ft Road<br />
                      Bengaluru, Karnataka — 560038<br />
                      Phone: +91 96548 61504
                    </p>
                    <div className="flex gap-4 text-xs font-semibold text-[#6D1835]">
                      <button className="hover:underline">Edit</button>
                      <button className="text-stone-400 hover:text-red-600">Delete</button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-stone-200 p-6">
                    <h3 className="font-medium text-[#242124] text-base mb-1">Siya Roy (Office / Gifting)</h3>
                    <p className="text-xs text-stone-600 leading-relaxed font-light mb-4">
                      Suite 9B, Prestige Tech Park<br />
                      Marathahalli Outer Ring Road<br />
                      Bengaluru, Karnataka — 560103<br />
                      Phone: +91 98765 43211
                    </p>
                    <div className="flex gap-4 text-xs font-semibold text-[#6D1835]">
                      <button className="hover:underline">Edit</button>
                      <button className="text-stone-400 hover:text-red-600">Delete</button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SETTINGS TAB */}
            {activeTab === 'settings' && (
              <div className="bg-white rounded-2xl border border-stone-200 p-8 space-y-6">
                <h2 className="font-serif text-2xl text-[#242124]">Personal Preferences</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      defaultValue={user.name}
                      className="w-full text-xs px-4 py-3 rounded-xl border border-stone-200 bg-[#FAF7F2]/40 focus:outline-none focus:border-[#6D1835]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      defaultValue={user.email}
                      className="w-full text-xs px-4 py-3 rounded-xl border border-stone-200 bg-[#FAF7F2]/40 focus:outline-none focus:border-[#6D1835]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      Mobile Number (WhatsApp Notifications)
                    </label>
                    <input
                      type="tel"
                      defaultValue={user.phone}
                      className="w-full text-xs px-4 py-3 rounded-xl border border-stone-200 bg-[#FAF7F2]/40 focus:outline-none focus:border-[#6D1835]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      Preferred Gift Packaging
                    </label>
                    <select className="w-full text-xs px-4 py-3 rounded-xl border border-stone-200 bg-[#FAF7F2]/40 focus:outline-none focus:border-[#6D1835]">
                      <option>Rooh Signature Wax-Sealed Burgundy Box</option>
                      <option>Eco-Friendly Minimalist Kraft Wrapping</option>
                      <option>Festive Gold Ribbon Keepsake</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                  <button
                    onClick={() => alert('Preferences saved!')}
                    className="py-3 px-6 rounded-full bg-[#6D1835] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#56132a] transition-all shadow-xs cursor-pointer"
                  >
                    Save Changes
                  </button>
                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      href="/reset-password"
                      className="text-xs font-semibold text-[#6D1835] hover:underline"
                    >
                      Reset Password (Gmail Only)
                    </Link>
                    <Link
                      href="/delivery"
                      className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                    >
                      <Bike className="w-3.5 h-3.5" /> Delivery Partner Portal
                    </Link>
                    <Link
                      href="/admin"
                      className="text-xs font-semibold text-stone-500 hover:text-[#6D1835] uppercase tracking-wider"
                    >
                      Admin Studio &rarr;
                    </Link>
                    {activeSession && (
                      <button
                        type="button"
                        onClick={handleSignOutAll}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Log Out
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}
