"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import Image from "next/image";
import { 
  ShoppingBag, 
  Search, 
  Menu, 
  X, 
  Sparkles, 
  MessageCircle,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Heart,
  User,
  HelpCircle,
  Globe,
  LogIn,
  LogOut,
  ChevronDown,
  Bike,
  ShieldCheck,
  Package,
  MapPin,
  Settings,
} from "lucide-react";
import { useCart } from "@/lib/context/CartContext";
import { useWishlist } from "@/lib/context/WishlistContext";
import { useMarket } from "@/lib/context/MarketContext";
import { formatPrice } from "@/lib/utils";
import GiftFinderModal from "@/components/ai/GiftFinderModal";

type NavItem = { name: string; href: string };

function isNavItemActive(itemHref: string, pathname: string, activeCategory: string): boolean {
  if (itemHref.startsWith("/shop?category=")) {
    const linkCat = itemHref.split("category=")[1]?.toLowerCase() || "";
    return pathname === "/shop" && activeCategory === linkCat;
  }
  if (itemHref === "/shop") {
    return pathname === "/" || (pathname === "/shop" && !activeCategory);
  }
  return pathname === itemHref;
}

function DesktopCategoryNav({ categoriesNav }: { categoriesNav: NavItem[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("category")?.toLowerCase() || "";

  return (
    <nav className="flex items-center space-x-4 sm:space-x-7 shrink-0 pr-2">
      {categoriesNav.map((cat) => {
        const isActive = isNavItemActive(cat.href, pathname, activeCategory);
        return (
          <Link
            key={cat.name}
            href={cat.href}
            className={`whitespace-nowrap transition-colors pb-1 text-[11px] sm:text-xs ${
              isActive
                ? "font-bold text-[#6D1835] border-b-2 border-[#6D1835]"
                : "text-stone-700 hover:text-[#6D1835]"
            }`}
          >
            {cat.name}
          </Link>
        );
      })}
    </nav>
  );
}

function MobileCategoryNav({
  categoriesNav,
  onSelect,
}: {
  categoriesNav: NavItem[];
  onSelect: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("category")?.toLowerCase() || "";

  return (
    <>
      {categoriesNav.map((link) => {
        const isActive = isNavItemActive(link.href, pathname, activeCategory);
        return (
          <Link
            key={link.name}
            href={link.href}
            onClick={onSelect}
            className={`flex items-center justify-between py-2 text-sm border-b border-[#EAE0D5]/60 ${
              isActive
                ? "font-bold text-[#6D1835]"
                : "font-medium text-[#242124] hover:text-[#6D1835]"
            }`}
          >
            <span>{link.name}</span>
            {isActive && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#6D1835]/10 text-[#6D1835]">
                Active
              </span>
            )}
          </Link>
        );
      })}
    </>
  );
}

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    items,
    itemCount,
    rawSubtotal,
    bundleDiscount,
    bundlePercent,
    itemsNeededForNextTier,
    nextTierPercent,
    subtotal,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
  } = useCart();
  const { wishlistCount } = useWishlist();
  const { market, setMarketOverride } = useMarket();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAuthMenuOpen, setIsAuthMenuOpen] = useState(false);
  const authMenuRef = useRef<HTMLDivElement>(null);
  const [loggedUser, setLoggedUser] = useState<{
    name: string;
    email?: string;
    role: "customer" | "partner";
  } | null>(null);

  useEffect(() => {
    const handleOutsideClick = (ev: MouseEvent) => {
      if (authMenuRef.current && !authMenuRef.current.contains(ev.target as Node)) {
        setIsAuthMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const syncAuth = () => {
      try {
        const gmailRaw = localStorage.getItem("rooh_gmail_user_v1");
        if (gmailRaw) {
          const g = JSON.parse(gmailRaw);
          if (g?.email) {
            setLoggedUser({
              name: g.name || g.email.split("@")[0],
              email: g.email,
              role: "customer",
            });
            return;
          }
        }
        const patronRaw = localStorage.getItem("rooh_patron_user_v1");
        if (patronRaw) {
          const p = JSON.parse(patronRaw);
          if (p?.email || p?.name) {
            setLoggedUser({
              name: p.name || p.email,
              email: p.email,
              role: "customer",
            });
            return;
          }
        }
        const partnerRaw = localStorage.getItem("rooh_delivery_partner_session_v1");
        if (partnerRaw) {
          const dp = JSON.parse(partnerRaw);
          if (dp?.name) {
            setLoggedUser({
              name: dp.name,
              email: dp.email || dp.phone,
              role: "partner",
            });
            return;
          }
        }
        setLoggedUser(null);
      } catch {
        setLoggedUser(null);
      }
    };

    const t = setTimeout(syncAuth, 0);
    window.addEventListener("storage", syncAuth);
    window.addEventListener("rooh-auth-changed", syncAuth);
    return () => {
      clearTimeout(t);
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("rooh-auth-changed", syncAuth);
    };
  }, [pathname]);

  const handleGlobalLogout = async () => {
    try {
      localStorage.removeItem("rooh_gmail_user_v1");
      localStorage.removeItem("rooh_patron_user_v1");
      localStorage.removeItem("rooh_delivery_partner_session_v1");
      await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    } catch {
      // ignore
    }
    setLoggedUser(null);
    setIsAuthMenuOpen(false);
    setIsMobileMenuOpen(false);
    window.dispatchEvent(new Event("rooh-auth-changed"));
    router.refresh();
  };

  const categoriesNav = [
    { name: "Shop All", href: "/shop" },
    { name: "T-Shirts", href: "/shop?category=t-shirts" },
    { name: "Collar T-Shirts", href: "/shop?category=collar-tshirts" },
    { name: "Mugs", href: "/shop?category=mugs" },
    { name: "Keychains", href: "/shop?category=keychains" },
    { name: "Hoodies", href: "/shop?category=hoodies" },
    { name: "Fabric Guide", href: "/fabric-guide" },
    { name: "Gifts by Occasion", href: "/#occasions" },
    { name: "Custom Printing", href: "/custom-printing" },
    { name: "Bulk Orders", href: "/bulk-orders" },
    { name: "Blog", href: "/blog" },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <>
      {/* 1. Top Announcement Bar */}
      <div className="bg-[#6D1835] text-white text-[10px] sm:text-xs py-1.5 px-2.5 sm:px-4 transition-all overflow-hidden w-full">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1 font-medium truncate min-w-0">
            <span className="truncate">Free delivery over ₹499</span>
          </div>
          <div className="hidden md:flex items-center justify-center text-center gap-1.5 font-medium shrink-0">
            <span className="opacity-80">❤</span>
            <span>Your Ideas. Our Prints. Made with Meaning.</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2.5 text-[10px] sm:text-[11px] shrink-0">
            <div
              className="inline-flex items-center rounded-full bg-white/15 border border-white/25 p-0.5"
              title="Switch store region catalog"
            >
              <button
                type="button"
                onClick={() => setMarketOverride("india")}
                className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-bold transition cursor-pointer ${
                  market === "india"
                    ? "bg-white text-[#6D1835]"
                    : "text-white/85 hover:text-white"
                }`}
              >
                🇮🇳 India
              </button>
              <button
                type="button"
                onClick={() => setMarketOverride("international")}
                className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${
                  market === "international"
                    ? "bg-white text-[#6D1835]"
                    : "text-white/85 hover:text-white"
                }`}
              >
                <Globe className="w-2.5 h-2.5" /> Global
              </button>
            </div>

            <a 
              href="https://wa.me/919654861504" 
              target="_blank" 
              rel="noreferrer"
              className="hidden sm:flex items-center gap-1 hover:text-amber-200 transition-colors"
            >
              <MessageCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-300" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* 2. Main Header Bar */}
      <header className="sticky top-0 z-40 w-full bg-white border-b border-stone-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition-all">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-20 gap-1.5 sm:gap-4 min-w-0">
            {/* Mobile menu trigger + Brand Logo */}
            <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-1.5 -ml-1 rounded-md text-[#242124] hover:text-[#6D1835] focus:outline-none shrink-0"
                aria-label="Toggle Navigation"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <Link href="/" className="flex items-center gap-2 sm:gap-3 group min-w-0 text-left">
                <div className="relative w-8 h-8 sm:w-11 sm:h-11 rounded-full overflow-hidden border border-[#D4AF37]/60 shadow-xs shrink-0 bg-[#FAF7F2]">
                  <Image
                    src="/images/brand/logo.jpg"
                    alt="Rooh Vastr Logo"
                    width={44}
                    height={44}
                    className="object-cover w-full h-full"
                    priority
                  />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-serif text-base sm:text-2xl font-bold tracking-wide sm:tracking-wider text-[#6D1835] group-hover:text-[#4F1026] transition-colors leading-none whitespace-nowrap">
                    ROOH VASTR
                  </span>
                  <span className="hidden sm:block text-[9px] uppercase tracking-[0.22em] text-[#7A2843] font-bold mt-1 whitespace-nowrap">
                    Wear Your Story, Gift Your Feelings
                  </span>
                </div>
              </Link>
            </div>

            {/* Centered Search Bar (Desktop) */}
            <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center flex-1 max-w-xl mx-4">
              <div className="relative w-full flex items-center">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search for personalized gifts, T-shirts, mugs and more..."
                  className="w-full text-xs text-stone-800 bg-[#FAF7F2] border border-stone-300 rounded-l-full py-2.5 pl-4 pr-3 focus:outline-none focus:border-[#6D1835] focus:bg-white transition-all placeholder:text-stone-400"
                />
                <button
                  type="submit"
                  className="h-[38px] px-5 bg-[#6D1835] text-white rounded-r-full flex items-center justify-center hover:bg-[#56132a] transition-colors shrink-0 shadow-xs cursor-pointer"
                  title="Search"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </form>

            {/* Right Action Icons (Wishlist, Account, Cart) */}
            <div className="flex items-center space-x-1.5 sm:space-x-4">
              {/* AI Gift Finder Button */}
              <button
                type="button"
                onClick={() => setIsGiftModalOpen(true)}
                className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FAF7F2] text-[#6D1835] border border-[#6D1835]/30 hover:bg-[#6D1835] hover:text-white transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>AI Gift Finder</span>
              </button>

              {/* Wishlist */}
              <Link
                href="/wishlist"
                className="flex items-center gap-1 text-stone-700 hover:text-[#6D1835] transition-colors p-1"
                title="Wishlist"
              >
                <div className="relative">
                  <Heart className="w-5 h-5 text-stone-700" />
                  {wishlistCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-[#6D1835] text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      {wishlistCount}
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium hidden sm:inline">Wishlist</span>
              </Link>

              {/* Account Profile Dropdown & Login / Logout */}
              <div className="relative" ref={authMenuRef}>
                {loggedUser ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsAuthMenuOpen((prev) => !prev)}
                      className="flex items-center gap-1 text-stone-700 hover:text-[#6D1835] transition-colors px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200 cursor-pointer"
                      title={loggedUser.email || loggedUser.name}
                      aria-label="Open Profile Menu"
                    >
                      <User className="w-4 h-4 text-emerald-700" />
                      <span className="text-[11px] font-bold text-emerald-900 hidden sm:inline max-w-[90px] truncate">
                        {loggedUser.name}
                      </span>
                      <ChevronDown className="w-3 h-3 text-emerald-700" />
                    </button>

                    {isAuthMenuOpen && (
                      <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-stone-200 shadow-xl overflow-hidden z-50 text-xs">
                        <div className="px-4 py-3 bg-[#FAF7F2] border-b border-stone-100">
                          <p className="font-bold text-[#242124] truncate">{loggedUser.name}</p>
                          {loggedUser.email && (
                            <p className="text-[11px] text-stone-500 truncate mt-0.5">
                              {loggedUser.email}
                            </p>
                          )}
                        </div>

                        <div className="py-1.5">
                          <Link
                            href="/account?tab=orders"
                            onClick={() => setIsAuthMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-stone-800 hover:bg-[#FAF7F2] hover:text-[#6D1835] font-semibold"
                          >
                            <Package className="w-4 h-4 text-[#6D1835]" />
                            <span>Orders</span>
                          </Link>
                          <Link
                            href="/account?tab=addresses"
                            onClick={() => setIsAuthMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-stone-800 hover:bg-[#FAF7F2] hover:text-[#6D1835] font-semibold"
                          >
                            <MapPin className="w-4 h-4 text-[#6D1835]" />
                            <span>Addresses</span>
                          </Link>
                          <Link
                            href="/account?tab=proofs"
                            onClick={() => setIsAuthMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-stone-800 hover:bg-[#FAF7F2] hover:text-[#6D1835] font-semibold"
                          >
                            <Sparkles className="w-4 h-4 text-[#6D1835]" />
                            <span>Custom Proofs</span>
                          </Link>
                          <Link
                            href="/account?tab=settings"
                            onClick={() => setIsAuthMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-stone-800 hover:bg-[#FAF7F2] hover:text-[#6D1835] font-semibold"
                          >
                            <Settings className="w-4 h-4 text-[#6D1835]" />
                            <span>Preferences</span>
                          </Link>

                          {loggedUser.role === "partner" && (
                            <Link
                              href="/delivery"
                              onClick={() => setIsAuthMenuOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2.5 text-emerald-800 hover:bg-emerald-50 font-semibold"
                            >
                              <Bike className="w-4 h-4 text-emerald-700" />
                              <span>Delivery Partner App</span>
                            </Link>
                          )}
                        </div>

                        <div className="border-t border-stone-100 py-1.5">
                          <button
                            type="button"
                            onClick={handleGlobalLogout}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-rose-700 hover:bg-rose-50 font-bold text-left cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Log Out</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsAuthMenuOpen((prev) => !prev)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-stone-300 bg-white hover:border-[#6D1835] text-stone-800 hover:text-[#6D1835] transition-colors cursor-pointer"
                      title="Login or Account"
                    >
                      <LogIn className="w-4 h-4 text-[#6D1835]" />
                      <span className="text-xs font-semibold hidden sm:inline">Login</span>
                      <ChevronDown className="w-3 h-3 hidden sm:inline text-stone-400" />
                    </button>

                    {isAuthMenuOpen && (
                      <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-stone-200 shadow-xl py-2 z-50 text-xs">
                        <Link
                          href="/login"
                          onClick={() => setIsAuthMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-stone-800 hover:bg-[#FAF7F2] hover:text-[#6D1835] font-semibold"
                        >
                          <LogIn className="w-4 h-4 text-[#6D1835]" />
                          <span>Customer Login / Sign Up</span>
                        </Link>
                        <Link
                          href="/account"
                          onClick={() => setIsAuthMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-stone-700 hover:bg-[#FAF7F2] hover:text-[#6D1835] font-medium"
                        >
                          <User className="w-4 h-4 text-stone-500" />
                          <span>My Account &amp; Orders</span>
                        </Link>
                        <Link
                          href="/delivery"
                          onClick={() => setIsAuthMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-stone-800 hover:bg-emerald-50 hover:text-emerald-800 font-semibold"
                        >
                          <Bike className="w-4 h-4 text-emerald-700" />
                          <span>Delivery Partner App</span>
                        </Link>
                        <div className="my-1 border-t border-stone-100" />
                        <Link
                          href="/admin/login"
                          onClick={() => setIsAuthMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-stone-600 hover:bg-stone-50 hover:text-[#6D1835] font-semibold"
                        >
                          <ShieldCheck className="w-4 h-4 text-stone-500" />
                          <span>Admin Console Login</span>
                        </Link>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Shopping Bag */}
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="flex items-center gap-1 text-stone-700 hover:text-[#6D1835] transition-colors p-1 cursor-pointer"
                aria-label="View shopping bag"
              >
                <div className="relative">
                  <ShoppingBag className="w-5 h-5 text-stone-700" />
                  {itemCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-[#6D1835] text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      {itemCount}
                    </span>
                  )}
                </div>
                <div className="hidden sm:flex flex-col text-left text-xs leading-none">
                  <span className="font-semibold text-stone-900">Cart</span>
                  {subtotal > 0 && (
                    <span className="text-[10px] text-stone-500 font-mono mt-0.5">{formatPrice(subtotal)}</span>
                  )}
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* 3. Sub-Navbar for Categories & Need Help link */}
        <div className="border-t border-stone-200 bg-white">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between text-xs font-medium text-stone-700 py-2 sm:py-2.5 overflow-x-auto scrollbar-none overscroll-x-contain">
              <Suspense
                fallback={
                  <nav className="flex items-center space-x-4 sm:space-x-7 shrink-0 pr-2">
                    {categoriesNav.map((cat) => (
                      <Link
                        key={cat.name}
                        href={cat.href}
                        className="whitespace-nowrap transition-colors pb-1 text-[11px] sm:text-xs text-stone-700 hover:text-[#6D1835]"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </nav>
                }
              >
                <DesktopCategoryNav categoriesNav={categoriesNav} />
              </Suspense>

              <div className="hidden lg:flex items-center gap-1.5 text-stone-600 hover:text-[#6D1835] transition-colors shrink-0 ml-6 pl-4 border-l border-stone-200">
                <HelpCircle className="w-4 h-4 text-[#6D1835]" />
                <Link href="/faq" className="whitespace-nowrap font-medium text-xs">Need Help?</Link>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Search Bar (under header on small screens) */}
        <div className="md:hidden px-3 py-2 bg-stone-50/90 backdrop-blur-xs border-t border-stone-200">
          <form onSubmit={handleSearchSubmit} className="flex items-center w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search gifts, tees, mugs..."
              className="w-full text-xs text-stone-800 bg-white border border-stone-300 rounded-l-full py-2 pl-3.5 pr-2 focus:outline-none focus:border-[#6D1835] shadow-2xs"
            />
            <button
              type="submit"
              className="h-[34px] px-3.5 bg-[#6D1835] hover:bg-[#56132a] text-white rounded-r-full flex items-center justify-center shrink-0 cursor-pointer shadow-2xs"
              aria-label="Search"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden border-t border-[#EAE0D5] bg-[#FAF7F2] px-4 pt-3 pb-6 space-y-3">
            <Suspense fallback={null}>
              <MobileCategoryNav
                categoriesNav={categoriesNav}
                onSelect={() => setIsMobileMenuOpen(false)}
              />
            </Suspense>
            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsGiftModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold bg-[#6D1835] text-white"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Launch AI Gift Finder</span>
              </button>

              {loggedUser ? (
                <div className="rounded-xl border border-emerald-200 bg-white p-3 flex items-center justify-between gap-2">
                  <Link
                    href={loggedUser.role === "partner" ? "/delivery" : "/account"}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="min-w-0"
                  >
                    <p className="text-xs font-bold text-[#242124] truncate">{loggedUser.name}</p>
                    <p className="text-[10px] text-stone-500 truncate">{loggedUser.email}</p>
                  </Link>
                  <button
                    type="button"
                    onClick={handleGlobalLogout}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Log Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="py-2 px-2 rounded-xl border border-stone-300 bg-white text-center text-[11px] font-bold text-[#242124]"
                  >
                    Customer Login
                  </Link>
                  <Link
                    href="/delivery"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="py-2 px-2 rounded-xl border border-emerald-200 bg-emerald-50 text-center text-[11px] font-bold text-emerald-900"
                  >
                    Delivery App
                  </Link>
                  <Link
                    href="/admin/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="py-2 px-2 rounded-xl border border-stone-200 bg-stone-100 text-center text-[11px] font-bold text-stone-700"
                  >
                    Admin Login
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Cart Slide-out Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-[60] overflow-hidden">
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsCartOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md bg-[#FAF7F2] shadow-2xl flex flex-col border-l border-[#EAE0D5]">
              {/* Drawer Header */}
              <div className="p-5 border-b border-[#EAE0D5] flex items-center justify-between bg-white/60">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#6D1835]" />
                  <h2 className="font-serif text-lg font-bold text-[#242124]">Your Bag ({itemCount})</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="p-1 rounded-md text-gray-500 hover:text-gray-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {items.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12">
                    <div className="w-16 h-16 rounded-full bg-[#EAE0D5]/50 flex items-center justify-center text-gray-400 mb-4">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                    <p className="font-serif text-lg font-semibold text-[#242124]">Your bag is empty</p>
                    <p className="text-xs text-gray-500 max-w-xs mt-1">
                      Explore our premium apparel and thoughtful personalized gifts.
                    </p>
                    <Link
                      href="/shop"
                      onClick={() => setIsCartOpen(false)}
                      className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#6D1835] text-white rounded-full text-xs font-semibold hover:bg-[#4F1026] transition-colors"
                    >
                      Start Shopping <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  items.map((item) => (
                    <div key={item.id} className="flex gap-4 p-3 bg-white rounded-xl border border-[#EAE0D5] shadow-xs">
                      <div className="w-20 h-20 bg-[#EAE0D5]/40 rounded-lg overflow-hidden shrink-0 relative">
                        <Image
                          src={item.product.primary_image || "/placeholder.jpg"}
                          alt={item.product.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start">
                            <h3 className="font-medium text-xs text-[#242124] line-clamp-1">{item.product.name}</h3>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.id)}
                              className="text-gray-400 hover:text-rose-600 transition-colors p-0.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-gray-500 mt-1">
                            {item.selected_size && <span>Size: {item.selected_size}</span>}
                            {item.selected_color && <span>• {item.selected_color}</span>}
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center border border-[#EAE0D5] rounded-md bg-[#FAF7F2]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="p-1 hover:text-[#6D1835]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-semibold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="p-1 hover:text-[#6D1835]"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-semibold text-xs text-[#6D1835]">
                            {formatPrice(item.item_total)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Drawer Footer */}
              {items.length > 0 && (
                <div className="p-5 border-t border-[#EAE0D5] bg-white space-y-3">
                  {nextTierPercent && itemsNeededForNextTier > 0 && (
                    <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900">
                      Add <strong>{itemsNeededForNextTier}</strong> more item{itemsNeededForNextTier > 1 ? "s" : ""} to unlock{" "}
                      <strong>{nextTierPercent}% Bundle Savings</strong>!
                    </div>
                  )}

                  {bundleDiscount > 0 && (
                    <div className="flex justify-between items-center text-xs text-emerald-700 font-bold">
                      <span>Dynamic Bundle Discount ({bundlePercent}% OFF)</span>
                      <span>-{formatPrice(bundleDiscount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">Subtotal</span>
                    <div className="flex items-center gap-2">
                      {bundleDiscount > 0 && (
                        <span className="text-xs text-stone-400 line-through">
                          {formatPrice(rawSubtotal)}
                        </span>
                      )}
                      <span className="font-serif font-bold text-base text-[#242124]">
                        {formatPrice(subtotal)}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-gray-500">Live Porter NCR / Courier delivery calculated at checkout.</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/cart"
                      onClick={() => setIsCartOpen(false)}
                      className="py-2.5 px-4 text-center rounded-xl border border-[#6D1835] text-[#6D1835] text-xs font-semibold hover:bg-[#6D1835]/5 transition-colors"
                    >
                      View Cart
                    </Link>
                    <Link
                      href="/checkout"
                      onClick={() => setIsCartOpen(false)}
                      className="py-2.5 px-4 text-center rounded-xl bg-[#6D1835] text-white text-xs font-semibold hover:bg-[#4F1026] shadow-md transition-colors"
                    >
                      Checkout
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Gift Finder Modal */}
      {isGiftModalOpen && (
        <GiftFinderModal isOpen={isGiftModalOpen} onClose={() => setIsGiftModalOpen(false)} />
      )}
    </>
  );
}
