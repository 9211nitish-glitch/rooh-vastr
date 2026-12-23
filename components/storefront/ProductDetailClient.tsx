"use client";

import React, { useState, useRef, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Product, Review } from "@/lib/types";
import { getSingleVsBundleOptions } from "@/lib/pricing/bundle";
import { isDelhiNcrPincode } from "@/lib/shipping/porter";
import { useCart } from "@/lib/context/CartContext";
import { useWishlist } from "@/lib/context/WishlistContext";
import { useMarket } from "@/lib/context/MarketContext";
import { FABRIC_CATALOGUE } from "@/lib/data/fabric-catalogue";
import ProductCard from "./ProductCard";
import {
  Star,
  Heart,
  ChevronLeft,
  ChevronRight,
  Search,
  Layers,
  X,
  ZoomOut,
  Truck,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Gift,
  MessageCircle,
  ZoomIn,
  CheckCircle2,
  Sparkles,
  ShoppingBag,
  Zap,
} from "lucide-react";

interface ProductDetailClientProps {
  product: Product;
  relatedProducts: Product[];
  reviews: Review[];
}

// 4 Mug Types for Mug category products
const MUG_TYPES = [
  {
    id: "standard",
    name: "Standard Mug",
    price: 399,
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=300&q=80",
  },
  {
    id: "magic",
    name: "Magic Mug",
    price: 499,
    image: "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=300&q=80",
  },
  {
    id: "inner-color",
    name: "Inner Color Mug",
    price: 449,
    image: "https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=300&q=80",
  },
  {
    id: "heart-handle",
    name: "Heart Handle Mug",
    price: 499,
    image: "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=300&q=80",
  },
];

export default function ProductDetailClient({
  product,
  relatedProducts,
  reviews,
}: ProductDetailClientProps) {
  const router = useRouter();
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const { addToCart, setIsCartOpen } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { market, setMarketOverride, isProductVisibleInMarket, formatMarketAmount, formatMarketCompareAt } = useMarket();
  const isWishlisted = isInWishlist(product.id);

  // Category determination
  const isMug =
    product.category_id === "cat-mugs" ||
    product.name.toLowerCase().includes("mug");
  const isApparel =
    product.category_id === "cat-tshirts" ||
    product.category_id === "cat-hoodies" ||
    product.name.toLowerCase().includes("t-shirt") ||
    product.name.toLowerCase().includes("tshirt") ||
    product.name.toLowerCase().includes("hoodie");
  const isCushion =
    product.category_id === "cat-cushions" ||
    product.name.toLowerCase().includes("cushion");
  const isFrame =
    product.category_id === "cat-frames" ||
    product.name.toLowerCase().includes("frame") ||
    product.name.toLowerCase().includes("poster");

  // Apparel Color & Size State
  const availableColors = product.available_colors || [];
  const [selectedColor, setSelectedColor] = useState<string>(
    availableColors[0]?.name || ""
  );

  // Dynamic Gallery Images from product's actual images or active Color Mockup
  const galleryImages = useMemo(() => {
    const colorMockup =
      selectedColor && product.color_mockups
        ? product.color_mockups[selectedColor]
        : undefined;
    if (colorMockup) {
      return [colorMockup.backUrl, colorMockup.frontUrl].filter(Boolean);
    }
    const rawImages = (product.images || []).map((img) =>
      typeof img === "string" ? img : img.image_url
    );
    const unique = Array.from(
      new Set([product.primary_image || "", ...rawImages].filter(Boolean))
    );
    if (unique.length > 0) {
      return unique;
    }
    return [
      isApparel
        ? "/images/products/custom-tshirt.jpg"
        : "/images/products/photo-mug.jpg",
    ];
  }, [product, isApparel, selectedColor]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showAllThumbnails, setShowAllThumbnails] = useState(false);
  const [isMagnifierActive, setIsMagnifierActive] = useState(true);
  const [lensPos, setLensPos] = useState<{ x: number; y: number; px: number; py: number; visible: boolean }>({
    x: 0,
    y: 0,
    px: 50,
    py: 50,
    visible: false,
  });
  const [isZoomModalOpen, setIsZoomModalOpen] = useState(false);
  const [modalZoomScale, setModalZoomScale] = useState<1 | 2>(1);

  // Apparel Size State
  const availableSizes =
    product.available_sizes && product.available_sizes.length > 0
      ? product.available_sizes
      : ["S", "M", "L", "XL", "2XL"];
  const [selectedSize, setSelectedSize] = useState<string>(
    availableSizes[1] || availableSizes[0] || "M"
  );

  // Customization States
  const [selectedMugType, setSelectedMugType] = useState<string>("standard");
  const [customText, setCustomText] = useState(
    isApparel ? "Better Together ❤" : isMug ? "Together Always ❤" : "Forever & Always ❤"
  );
  const [quantity, setQuantity] = useState(1);
  const [pincode, setPincode] = useState("110001");
  const [isChangingPincode, setIsChangingPincode] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "description" | "specifications" | "shipping" | "returns" | "reviews" | "faqs"
  >("description");

  // Dynamic Pricing Calculation
  const currentMugType = MUG_TYPES.find((m) => m.id === selectedMugType) || MUG_TYPES[0];
  const price = isMug
    ? currentMugType.price
    : product.selling_price || product.sale_price || product.regular_price || 499;
  const regularPrice = isMug
    ? 699
    : product.regular_price || product.compare_at_price || Math.round(price * 1.45);
  const discountPercent = Math.max(5, Math.round(((regularPrice - price) / regularPrice) * 100));

  const handleMouseMoveMagnifier = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMagnifierActive || !imageContainerRef.current) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
    const px = rect.width > 0 ? (x / rect.width) * 100 : 50;
    const py = rect.height > 0 ? (y / rect.height) * 100 : 50;
    setLensPos({ x, y, px, py, visible: true });
  };

  const selectedVariant = isApparel
    ? selectedColor
      ? `Color: ${selectedColor} | Size: ${selectedSize}`
      : `Size: ${selectedSize}`
    : isMug
    ? `Style: ${currentMugType.name}`
    : "Standard";

  const handleAddToCart = () => {
    addToCart(
      {
        ...product,
        primary_image: galleryImages[0] || product.primary_image,
        selling_price: price,
      },
      quantity,
      selectedVariant,
      customText
    );
    setIsCartOpen(true);
  };

  const handleBuyNow = () => {
    addToCart(
      {
        ...product,
        primary_image: galleryImages[0] || product.primary_image,
        selling_price: price,
      },
      quantity,
      selectedVariant,
      customText
    );
    router.push("/checkout");
  };

  const categorySlug = product.category_id ? product.category_id.replace("cat-", "") : "all";

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.seo_description || product.geo_summary || product.description,
    sku: product.sku,
    material: product.material,
    category: product.category_name,
    image: galleryImages.filter(Boolean),
    brand: {
      "@type": "Brand",
      name: "Rooh Vastr",
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: price,
      availability:
        (product.stock_quantity ?? 10) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      areaServed:
        product.geo_regions && product.geo_regions.length > 0
          ? product.geo_regions
          : ["India"],
    },
  };

  const faqSchema =
    product.geo_faqs && product.geo_faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: product.geo_faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        }
      : null;

  return (
    <div className="bg-[#FCF9F6] min-h-screen py-8 md:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* 1. Dynamic Breadcrumbs */}
        <nav className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
          <Link href="/" className="hover:text-[#5B132B]">
            Home
          </Link>
          <span>&gt;</span>
          <Link href={`/shop?category=${categorySlug}`} className="hover:text-[#5B132B]">
            {product.category_name || "Products"}
          </Link>
          <span>&gt;</span>
          <span className="text-[#5B132B] font-semibold truncate max-w-xs sm:max-w-none">
            {product.name}
          </span>
        </nav>

        {/* 2. Main Product Grid: Left Gallery + Right Personalization Studio */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column (6 Cols) */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex gap-4">
              {/* Vertical Thumbnail Rail (only if multiple images exist) */}
              {galleryImages.length > 1 && (
                <div className="flex flex-col gap-2.5 w-16 shrink-0 max-h-[460px] overflow-y-auto pr-0.5">
                  {(showAllThumbnails ? galleryImages : galleryImages.slice(0, 5)).map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`View angle ${idx + 1}`}
                      className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        activeImageIndex === idx
                          ? "border-[#5B132B] shadow-xs"
                          : "border-[#EAE0D5] opacity-75 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={img}
                        alt={`${product.name} angle ${idx + 1}`}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                  {galleryImages.length > 5 && !showAllThumbnails && (
                    <button
                      type="button"
                      onClick={() => setShowAllThumbnails(true)}
                      className="w-16 h-8 shrink-0 rounded-xl bg-white border border-[#EAE0D5] text-[10px] font-bold text-gray-600 hover:text-[#5B132B] flex items-center justify-center cursor-pointer"
                    >
                      +{galleryImages.length - 5} More
                    </button>
                  )}
                </div>
              )}

              {/* Main Product Showcase Photo */}
              <div
                ref={imageContainerRef}
                onMouseMove={handleMouseMoveMagnifier}
                onMouseLeave={() => setLensPos((prev) => ({ ...prev, visible: false }))}
                onClick={() => {
                  setModalZoomScale(1);
                  setIsZoomModalOpen(true);
                }}
                className={`relative flex-1 aspect-square rounded-2xl overflow-hidden bg-white border border-[#EAE0D5] shadow-xs group ${
                  isMagnifierActive ? "cursor-zoom-in" : "cursor-pointer"
                }`}
              >
                <Image
                  src={galleryImages[activeImageIndex] || galleryImages[0]}
                  alt={`${product.name} view ${activeImageIndex + 1}`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-300"
                />

                {/* Interactive Magnifying Glass Lens (Desktop Hover) */}
                {isMagnifierActive && lensPos.visible && (
                  <div
                    aria-hidden="true"
                    className="hidden md:block pointer-events-none absolute z-20 w-44 h-44 rounded-full border-2 border-[#5B132B] shadow-2xl ring-4 ring-white/80 bg-no-repeat"
                    style={{
                      left: `${lensPos.x}px`,
                      top: `${lensPos.y}px`,
                      transform: "translate(-50%, -50%)",
                      backgroundImage: `url("${galleryImages[activeImageIndex] || galleryImages[0]}")`,
                      backgroundSize: "260%",
                      backgroundPosition: `${lensPos.px}% ${lensPos.py}%`,
                    }}
                  >
                    <span className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#5B132B]/90 text-white text-[9px] font-bold tracking-wide">
                      2.6x
                    </span>
                  </div>
                )}

                {/* Top Left Angle Counter Badge */}
                {galleryImages.length > 1 && (
                  <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-xs text-[10px] font-bold text-[#242124] border border-[#EAE0D5] shadow-xs">
                    Angle {activeImageIndex + 1} / {galleryImages.length}
                  </div>
                )}

                {/* Bottom Left Magnifying Glass Toggle Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMagnifierActive((prev) => !prev);
                    setLensPos((prev) => ({ ...prev, visible: false }));
                  }}
                  title={isMagnifierActive ? "Disable hover magnifying glass" : "Enable hover magnifying glass"}
                  className={`absolute bottom-3 left-3 z-10 px-2.5 py-1.5 rounded-full text-[10px] font-bold shadow-xs flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    isMagnifierActive
                      ? "bg-[#5B132B] text-white border-[#5B132B]"
                      : "bg-white/90 backdrop-blur-xs text-gray-700 border-[#EAE0D5] hover:border-[#5B132B]"
                  }`}
                >
                  <Search className="w-3 h-3" />
                  <span>{isMagnifierActive ? "Magnifier On" : "Magnifier Off"}</span>
                </button>

                {/* Top Left Bestseller Badge */}
                {product.is_bestseller && (
                  <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#5B132B] text-white shadow-xs">
                    Bestseller
                  </span>
                )}

                {/* Top Right Wishlist Heart */}
                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  aria-label="Save to Wishlist"
                  className={`absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/95 backdrop-blur-xs shadow-xs flex items-center justify-center transition-all hover:scale-110 cursor-pointer ${
                    isWishlisted ? "text-[#5B132B]" : "text-gray-400 hover:text-[#5B132B]"
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? "fill-[#5B132B]" : ""}`} />
                </button>

                {/* Carousel Left/Right Controls (if multiple images) */}
                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIndex((prev) =>
                          prev === 0 ? galleryImages.length - 1 : prev - 1
                        )
                      }
                      aria-label="Previous Image"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 shadow-xs flex items-center justify-center text-gray-700 hover:text-black cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIndex((prev) =>
                          prev === galleryImages.length - 1 ? 0 : prev + 1
                        )
                      }
                      aria-label="Next Image"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 shadow-xs flex items-center justify-center text-gray-700 hover:text-black cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}

                {/* Bottom Right Magnify / Fullscreen Zoom Pill */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setModalZoomScale(2);
                    setIsZoomModalOpen(true);
                  }}
                  className="absolute bottom-3 right-3 z-10 px-2.5 py-1.5 rounded-full bg-white/90 backdrop-blur-xs text-[10px] font-bold text-gray-700 hover:text-[#5B132B] border border-[#EAE0D5] shadow-xs flex items-center gap-1 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Magnify / Zoom</span>
                </button>
              </div>
            </div>

            {/* 4 Feature Highlights Row */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-3 bg-white rounded-xl border border-[#F0E6DD] shadow-2xs">
                <div className="w-8 h-8 rounded-full bg-[#FDEEE9] text-[#5B132B] flex items-center justify-center mx-auto mb-1.5">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="text-[11px] font-bold text-[#242124]">Multiple Angles</div>
                <div className="text-[9px] text-gray-400">Zoom & inspect detail</div>
              </div>

              <div className="p-3 bg-white rounded-xl border border-[#F0E6DD] shadow-2xs">
                <div className="w-8 h-8 rounded-full bg-[#FDEEE9] text-[#5B132B] flex items-center justify-center mx-auto mb-1.5 font-serif font-bold text-xs">
                  &quot;A&quot;
                </div>
                <div className="text-[11px] font-bold text-[#242124]">Custom Text</div>
                <div className="text-[9px] text-gray-400">Names, quotes &amp; dates</div>
              </div>

              <div className="p-3 bg-white rounded-xl border border-[#F0E6DD] shadow-2xs">
                <div className="w-8 h-8 rounded-full bg-[#FDEEE9] text-[#5B132B] flex items-center justify-center mx-auto mb-1.5">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="text-[11px] font-bold text-[#242124]">High-Quality Print</div>
                <div className="text-[9px] text-gray-400">Vibrant &amp; long-lasting</div>
              </div>

              <div className="p-3 bg-white rounded-xl border border-[#F0E6DD] shadow-2xs">
                <div className="w-8 h-8 rounded-full bg-[#FDEEE9] text-[#5B132B] flex items-center justify-center mx-auto mb-1.5">
                  <Gift className="w-4 h-4" />
                </div>
                <div className="text-[11px] font-bold text-[#242124]">Perfect Gift</div>
                <div className="text-[9px] text-gray-400">For every occasion</div>
              </div>
            </div>
          </div>

          {/* Right Column (6 Cols) */}
          <div className="lg:col-span-6 space-y-5">
            {/* Title & Subtitle */}
            <div className="space-y-1">
              {!isProductVisibleInMarket(product) && (
                <div className="mb-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    This item is configured for our{" "}
                    {product.market_scope === "india" ? "🇮🇳 India Store" : "🌍 International Store"}.
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setMarketOverride(product.market_scope === "india" ? "india" : "international")
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#5B132B] text-white text-[10px] font-bold cursor-pointer"
                  >
                    Switch to {product.market_scope === "india" ? "India" : "International"} Store
                  </button>
                </div>
              )}
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#242124] tracking-tight">
                {product.name}
              </h1>
              <p className="text-sm text-gray-600 font-medium">
                {product.short_description || product.name}
              </p>
            </div>

            {/* Star Rating Line */}
            <div className="flex items-center gap-2 text-xs">
              <div className="flex items-center text-[#F59E0B]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                ))}
              </div>
              <span className="font-bold text-gray-800">4.8</span>
              <span className="text-gray-500">(120 reviews)</span>
              <span className="text-gray-300">|</span>
              <span className="text-gray-600 font-medium">1.2K+ sold</span>
            </div>

            {/* Price Line */}
            <div className="flex items-center gap-3">
              <span className="font-serif text-3xl font-bold text-[#242124]">
                {formatMarketAmount(price, product.international_price_usd)}
              </span>
              <span className="text-base text-stone-600 line-through">
                {formatMarketCompareAt(regularPrice, price, product.international_price_usd)}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#FFF0E6] text-[#8C3204] text-xs font-bold">
                {discountPercent}% OFF
              </span>
            </div>

            {/* Product Summary */}
            <p className="text-xs text-gray-600 leading-relaxed">
              {product.description}
            </p>

            {/* 3 Trust Badges (Category Adaptive) */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="p-2.5 rounded-xl bg-white border border-[#F0E6DD] flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#FAF4EE] text-[#5B132B] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-gray-800 leading-tight">
                    {isApparel
                      ? "100% Bio-Washed"
                      : isMug
                      ? "Premium Ceramic"
                      : isCushion
                      ? "Duchess Satin"
                      : "Premium Material"}
                  </div>
                  <div className="text-[9px] text-gray-400">
                    {isApparel
                      ? "240 GSM Combed Cotton"
                      : isMug
                      ? "Durable & Glossy"
                      : isCushion
                      ? "Plush Soft Feel"
                      : "Guaranteed Quality"}
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-white border border-[#F0E6DD] flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#FAF4EE] text-[#5B132B] flex items-center justify-center shrink-0">
                  <Heart className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-gray-800 leading-tight">
                    {isApparel
                      ? "HD Direct Print"
                      : isMug
                      ? "High-Quality Print"
                      : isCushion
                      ? "HD Sublimation"
                      : "Precision Craft"}
                  </div>
                  <div className="text-[9px] text-gray-400">
                    {isApparel
                      ? "50+ Washes Colorfast"
                      : isMug
                      ? "Vibrant & Fade-Proof"
                      : isCushion
                      ? "Fade-Proof Colors"
                      : "Laser & HD Detail"}
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-white border border-[#F0E6DD] flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#FAF4EE] text-[#5B132B] flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-gray-800 leading-tight">
                    {isApparel
                      ? "Pre-Shrunk Fit"
                      : isMug
                      ? "Microwave Safe"
                      : isCushion
                      ? "Microfiber Fill"
                      : "Secure Packaging"}
                  </div>
                  <div className="text-[9px] text-gray-400">
                    {isApparel
                      ? "Ultra-soft on skin"
                      : isMug
                      ? "Dishwasher Safe"
                      : isCushion
                      ? "Hypoallergenic"
                      : "Safe Transit"}
                  </div>
                </div>
              </div>
            </div>

            {/* Fabric Quality & GSM Options (Colour-wise) */}
            {isApparel && (
              <div className="p-4 rounded-2xl bg-white border border-[#F0E6DD] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5B132B]">
                    Available Fabric Quality &amp; GSM
                  </span>
                  <Link
                    href="/fabric-guide"
                    className="text-[11px] font-semibold text-[#8A4D56] hover:text-[#4F1026] underline"
                  >
                    Full Catalogue &amp; Size Chart
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {FABRIC_CATALOGUE.filter((item) => {
                    const lowerName = product.name.toLowerCase();
                    if (lowerName.includes("hoodie")) return item.category === "hoodie";
                    if (lowerName.includes("polo") || lowerName.includes("collar")) {
                      return item.category === "polo";
                    }
                    return item.category === "t-shirt" || item.category === "waffle";
                  }).map((fabric) => (
                    <div
                      key={fabric.id}
                      className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8DDD1] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#242124] leading-tight">
                          {fabric.fabricQuality}
                        </span>
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#4F1026] text-white text-[10px] font-bold">
                          {fabric.gsm}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {fabric.colours.map((c) => (
                          <span
                            key={c.name}
                            title={c.name}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white border border-stone-200 text-[9px] text-stone-700"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-stone-300"
                              style={{ backgroundColor: c.hex }}
                            />
                            {c.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dynamic Personalization Studio Box */}
            <div className="p-5 rounded-2xl bg-[#FFFBF8] border border-[#F0D5CD] space-y-4 shadow-2xs">
              <div>
                <h3 className="font-serif text-base font-bold text-[#5B132B]">
                  Personalize Your{" "}
                  {isApparel
                    ? product.name.toLowerCase().includes("hoodie")
                      ? "Hoodie"
                      : "T-Shirt"
                    : isMug
                    ? "Mug"
                    : isCushion
                    ? "Cushion"
                    : isFrame
                    ? "Photo Frame"
                    : product.name}
                </h3>
                <p className="text-[11px] text-gray-500">
                  {isApparel
                    ? "Select your size and add optional custom text or monogram."
                    : isMug
                    ? "Add custom text and choose your mug style."
                    : "Add custom text or personalization for a one-of-a-kind keepsake."}
                </p>
              </div>

              {/* Color Variant Selection (If product has studio color mockups / colors) */}
              {availableColors.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#242124] flex items-center gap-1.5">
                      <span>T-Shirt Color:</span>
                      <span className="text-[#5B132B]">{selectedColor}</span>
                    </label>
                    <span className="text-[10px] text-stone-600 font-medium">
                      {availableColors.length} Studio Shades (Back Print + Blank Front)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {availableColors.map((clr) => {
                      const isClrSelected = selectedColor === clr.name;
                      return (
                        <button
                          key={clr.name}
                          type="button"
                          onClick={() => {
                            setSelectedColor(clr.name);
                            setActiveImageIndex(0);
                          }}
                          title={clr.name}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer ${
                            isClrSelected
                              ? "border-[#5B132B] bg-[#5B132B]/10 text-[#5B132B] ring-1 ring-[#5B132B]"
                              : "border-[#EAE0D5] bg-white text-stone-700 hover:border-[#5B132B]/50"
                          }`}
                        >
                          <span
                            style={{ backgroundColor: clr.hex }}
                            className="w-4 h-4 rounded-full border border-stone-300 shrink-0"
                          />
                          <span>{clr.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 1. Size Selection (If Apparel) */}
              {isApparel && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#242124] flex items-center gap-1">
                      <span>1. Choose Size</span>
                      <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] text-gray-500 bg-[#F5EBE1] px-2 py-0.5 rounded-full font-medium">
                      Regular Comfort Fit (Unisex)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {availableSizes.map((sz) => {
                      const isSelected = selectedSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSelectedSize(sz)}
                          className={`w-12 h-10 rounded-xl font-bold text-xs flex items-center justify-center transition-all cursor-pointer ${
                            isSelected
                              ? "bg-[#5B132B] text-white shadow-xs scale-105"
                              : "bg-white text-gray-700 border border-[#EAE0D5] hover:border-[#5B132B]"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Custom Text Step */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs font-bold text-[#242124]">
                  <span>{isApparel ? "2. Custom Text / Name / Quote (Optional)" : "1. Add Text (Optional)"}</span>
                  <span className="text-[10px] font-normal text-gray-400">
                    {customText.length}/50
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={50}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder={
                    isApparel
                      ? "e.g. Better Together / Custom Name"
                      : isMug
                      ? "e.g. Together Always ❤"
                      : "e.g. Happy Anniversary / Special Date"
                  }
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#EAE0D5] bg-white outline-none focus:border-[#5B132B]"
                />
              </div>

              {/* Mug Type Selector (ONLY shown for Mugs!) */}
              {isMug && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#242124]">2. Choose Mug Type</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {MUG_TYPES.map((type) => {
                      const isSelected = selectedMugType === type.id;
                      return (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => setSelectedMugType(type.id)}
                          className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                            isSelected
                              ? "border-2 border-[#5B132B] bg-white shadow-xs"
                              : "border-[#EAE0D5] bg-white/70 hover:border-gray-400"
                          }`}
                        >
                          <div className="relative w-12 h-12 mx-auto mb-1">
                            <Image
                              src={type.image}
                              alt={type.name}
                              fill
                              sizes="48px"
                              className="object-contain"
                            />
                          </div>
                          <div className="text-[10px] font-bold text-gray-800 leading-tight">
                            {type.name}
                          </div>
                          <div className="text-[10px] text-gray-500 font-semibold mt-0.5">
                            {formatMarketAmount(type.price)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Apparel Special Note */}
              {isApparel && (
                <div className="text-[10px] text-[#5B132B] bg-[#FDEEE9] p-2.5 rounded-xl font-medium flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>High-definition Direct-to-Film (DTF) print • Free 3D WhatsApp preview before printing</span>
                </div>
              )}
            </div>

            {/* Single vs Bundle Dynamic Discount Selector */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#242124]">
                  Single vs Bundle Savings
                </span>
                <span className="text-[11px] font-bold text-emerald-700">
                  Save up to 20% on Bundles
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {getSingleVsBundleOptions(price).map((opt) => {
                  const isActiveTier =
                    opt.qty === 1
                      ? quantity === 1
                      : opt.qty === 2
                      ? quantity === 2
                      : opt.qty === 3
                      ? quantity >= 3 && quantity < 5
                      : quantity >= 5;
                  return (
                    <button
                      key={opt.qty}
                      type="button"
                      onClick={() => setQuantity(opt.qty)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isActiveTier
                          ? "border-2 border-[#5B132B] bg-[#FDEEE9]/70 shadow-xs"
                          : "border-[#EAE0D5] bg-white hover:border-[#5B132B]/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-bold text-[#242124]">
                          {opt.title}
                        </span>
                        {opt.discountPercent > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold">
                            {opt.discountPercent}% OFF
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-xs font-bold text-[#5B132B]">
                          {formatMarketAmount(
                            opt.bundleTotal,
                            typeof product.international_price_usd === "number" &&
                              product.international_price_usd > 0
                              ? Math.max(
                                  1,
                                  Math.round(
                                    product.international_price_usd *
                                      opt.qty *
                                      (1 - opt.discountPercent / 100)
                                  )
                                )
                              : undefined
                          )}
                        </span>
                        {opt.savings > 0 && (
                          <span className="text-[10px] text-gray-400 line-through">
                            {formatMarketAmount(
                              opt.regularTotal,
                              typeof product.international_price_usd === "number" &&
                                product.international_price_usd > 0
                                ? Math.round(product.international_price_usd * opt.qty)
                                : undefined
                            )}
                          </span>
                        )}
                      </div>
                      <div className="text-[9px] text-gray-500 mt-0.5">
                        {opt.savings > 0
                          ? (() => {
                              const hasCustomUsd =
                                typeof product.international_price_usd === "number" &&
                                product.international_price_usd > 0;
                              const usdReg = hasCustomUsd
                                ? Math.round(product.international_price_usd! * opt.qty)
                                : undefined;
                              const usdBundle = hasCustomUsd
                                ? Math.max(1, Math.round(usdReg! * (1 - opt.discountPercent / 100)))
                                : undefined;
                              const usdPerUnit = hasCustomUsd
                                ? Math.max(1, Math.round(usdBundle! / opt.qty))
                                : undefined;
                              const usdSavings = hasCustomUsd
                                ? Math.max(1, usdReg! - usdBundle!)
                                : undefined;
                              return `${formatMarketAmount(opt.perUnitEffective, usdPerUnit)}/pc • Save ${formatMarketAmount(opt.savings, usdSavings)}`;
                            })()
                          : "Standard single price"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity Stepper & Dual CTA Buttons */}
            <div className="flex items-center gap-3 pt-2">
              {/* Stepper */}
              <div className="flex items-center rounded-xl border border-[#EAE0D5] bg-white h-11 px-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-7 h-7 flex items-center justify-center text-gray-500 hover:text-black font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="w-8 text-center text-xs font-bold text-gray-800">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-7 h-7 flex items-center justify-center text-gray-500 hover:text-black font-bold cursor-pointer"
                >
                  +
                </button>
              </div>

              {/* Add to Cart Button */}
              <button
                type="button"
                onClick={handleAddToCart}
                className="flex-1 h-11 rounded-xl bg-[#5B132B] hover:bg-[#470e21] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>

              {/* Buy Now Button */}
              <button
                type="button"
                onClick={handleBuyNow}
                className="flex-1 h-11 rounded-xl bg-[#FDEEE9] hover:bg-[#fad8ce] text-[#5B132B] text-xs font-bold flex items-center justify-center gap-2 border border-[#F0D5CD] shadow-xs transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>Buy Now</span>
              </button>
            </div>

            {/* Delivery Information Box */}
            <div className="p-4 rounded-xl bg-[#FAF4EE] border border-[#EAE0D5] space-y-2 text-xs">
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-[#5B132B] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-gray-800 flex items-center gap-1.5">
                    <span>Delivery Information</span>
                    {product.product_type === "dropship" && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[9px] font-bold">
                        Verified Partner Dispatch
                      </span>
                    )}
                  </span>
                  <div className="text-[11px] text-gray-500 mt-0.5">
                    {market === "international"
                      ? "Global Express Shipping (6–10 Business Days) • Priced in USD"
                      : product.product_type === "dropship"
                      ? `Shipped directly by verified partner (${
                          product.dropship_dispatch_days || "3–5 Business Days"
                        })${
                          product.dropship_prepaid_only
                            ? " • Prepaid Online Only"
                            : " • Pan-India Delivery"
                        }`
                      : isDelhiNcrPincode(pincode)
                      ? "Same-Day Porter Hyperlocal NCR eligible • Exact 5 km distance checked at checkout"
                      : "Estimated delivery: 3-5 business days • Free delivery on orders above ₹999"}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-1 border-t border-[#EAE0D5]">
                <MapPin className="w-4 h-4 text-[#5B132B] shrink-0 mt-0.5" />
                <div className="flex-1 flex items-center justify-between">
                  <div className="text-[11px] text-gray-700">
                    Delivering to{" "}
                    {isChangingPincode ? (
                      <input
                        type="text"
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        onBlur={() => setIsChangingPincode(false)}
                        autoFocus
                        className="w-16 px-1 border border-gray-300 rounded text-[11px]"
                      />
                    ) : (
                      <span className="font-bold underline">{pincode}</span>
                    )}
                    <span className="text-gray-400 ml-2">• Cash on Delivery available</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsChangingPincode(!isChangingPincode)}
                    className="text-[11px] font-bold text-[#5B132B] hover:underline cursor-pointer"
                  >
                    Change
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Guarantees Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] text-gray-600 font-medium pt-1">
              <div className="flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5 text-[#5B132B] shrink-0" />
                <span>7-Day Easy Returns</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#5B132B] shrink-0" />
                <span>Secure Payments</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-[#5B132B] shrink-0" />
                <span>Custom Packaging</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-[#5B132B] shrink-0" />
                <span>Support on WhatsApp</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Product Tabs & Specifications Section */}
        <section className="pt-8 border-t border-[#EAE0D5]">
          {/* Tab Headers */}
          <div className="flex items-center gap-6 border-b border-[#EAE0D5] pb-2 text-xs font-bold overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("description")}
              className={`pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "description"
                  ? "border-[#5B132B] text-[#5B132B]"
                  : "border-transparent text-gray-500 hover:text-gray-900"
              }`}
            >
              Description
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("specifications")}
              className={`pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "specifications"
                  ? "border-[#5B132B] text-[#5B132B]"
                  : "border-transparent text-gray-500 hover:text-gray-900"
              }`}
            >
              Specifications
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("shipping")}
              className={`pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "shipping"
                  ? "border-[#5B132B] text-[#5B132B]"
                  : "border-transparent text-gray-500 hover:text-gray-900"
              }`}
            >
              Shipping &amp; Delivery
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("returns")}
              className={`pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "returns"
                  ? "border-[#5B132B] text-[#5B132B]"
                  : "border-transparent text-gray-500 hover:text-gray-900"
              }`}
            >
              Returns &amp; Refunds
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("reviews")}
              className={`pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "reviews"
                  ? "border-[#5B132B] text-[#5B132B]"
                  : "border-transparent text-gray-500 hover:text-gray-900"
              }`}
            >
              Reviews ({reviews.length > 0 ? reviews.length : 120})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("faqs")}
              className={`pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "faqs"
                  ? "border-[#5B132B] text-[#5B132B]"
                  : "border-transparent text-gray-500 hover:text-gray-900"
              }`}
            >
              FAQs
            </button>
          </div>

          {/* Tab Content: Description + Specs Table */}
          <div className="py-6">
            {activeTab === "description" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left Description and Bullet Points */}
                <div className="lg:col-span-7 space-y-4">
                  <h3 className="font-serif text-lg font-bold text-[#242124]">
                    Product Description
                  </h3>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    {product.description}
                  </p>

                  {product.geo_summary && (
                    <div className="p-4 rounded-2xl bg-white border border-[#EAE0D5] space-y-2">
                      <h4 className="text-xs font-bold text-[#5B132B] uppercase tracking-wider">
                        Key Facts &amp; Regional Availability
                      </h4>
                      <p className="text-xs text-gray-700 leading-relaxed">
                        {product.geo_summary}
                      </p>
                      {product.geo_regions && product.geo_regions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {product.geo_regions.map((region) => (
                            <span
                              key={region}
                              className="px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#EAE0D5] text-[10px] font-semibold text-gray-700"
                            >
                              {region}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-2 pt-2">
                    {isApparel ? (
                      <>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>100% Combed Organic Bio-Washed Cotton (240 GSM)</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Vibrant Direct-to-Film (DTF) print tested for 50+ washes</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Pre-shrunk fabric with reinforced double-needle hem</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Customizable with photo, couple quotes, or typography</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Unisex regular comfort fit for all body types</span>
                        </div>
                      </>
                    ) : isMug ? (
                      <>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>High-quality glossy ceramic mug (325ml / 11oz)</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Vibrant, long-lasting dye sublimation print</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Microwave and dishwasher safe (top rack)</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Customizable with photo and heartfelt message</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Perfect for birthdays, anniversaries, and morning coffee</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Handcrafted with premium materials &amp; attention to detail</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Vivid, crystal-clear personalized photo &amp; text printing</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Durable &amp; long-lasting keepsake gift</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Specially inspected for defect-free perfection before dispatch</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-700">
                          <CheckCircle2 className="w-4 h-4 text-[#5B132B] shrink-0" />
                          <span>Delivered in secure protective bubble &amp; gift box packaging</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Right Specification Table */}
                <div className="lg:col-span-5 bg-white rounded-xl border border-[#EAE0D5] overflow-hidden text-xs">
                  <div className="divide-y divide-[#EAE0D5]">
                    <div className="flex py-2.5 px-4">
                      <span className="w-40 font-semibold text-gray-500">Material</span>
                      <span className="text-gray-800">
                        {product.material || (isApparel ? "100% Bio-Washed Combed Cotton" : isMug ? "Premium Ceramic" : "High-Grade Quality")}
                      </span>
                    </div>
                    <div className="flex py-2.5 px-4 bg-[#FCF9F6]">
                      <span className="w-40 font-semibold text-gray-500">
                        {isApparel ? "Available Sizes" : isMug ? "Capacity" : "Dimensions"}
                      </span>
                      <span className="text-gray-800">
                        {product.dimensions || (isApparel ? "XS, S, M, L, XL, 2XL" : isMug ? "325 ml (11 oz)" : "Standard Size")}
                      </span>
                    </div>
                    <div className="flex py-2.5 px-4">
                      <span className="w-40 font-semibold text-gray-500">Print Type</span>
                      <span className="text-gray-800">
                        {isApparel ? "Direct-to-Film (DTF) HD" : isMug ? "High-Quality Sublimation" : "HD UV / Precision Print"}
                      </span>
                    </div>
                    <div className="flex py-2.5 px-4 bg-[#FCF9F6]">
                      <span className="w-40 font-semibold text-gray-500">Weight</span>
                      <span className="text-gray-800">
                        {product.weight_grams ? `Approx. ${product.weight_grams} g` : isApparel ? "Approx. 240 g" : "Approx. 350 g"}
                      </span>
                    </div>
                    <div className="flex py-2.5 px-4">
                      <span className="w-40 font-semibold text-gray-500">Care Instructions</span>
                      <span className="text-gray-800">
                        {isApparel
                          ? "Machine wash cold inside-out, do not iron on print"
                          : isMug
                          ? "Dishwasher safe (top rack), microwave safe"
                          : "Wipe clean with a soft dry cloth"}
                      </span>
                    </div>
                    <div className="flex py-2.5 px-4 bg-[#FCF9F6]">
                      <span className="w-40 font-semibold text-gray-500">Packaging</span>
                      <span className="text-gray-800">Safe &amp; Premium Rooh Vastr Gift Packaging</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "specifications" && (
              <div className="max-w-2xl bg-white rounded-xl border border-[#EAE0D5] p-5 text-xs space-y-3">
                <h4 className="font-bold text-gray-800">Technical &amp; Quality Details</h4>
                <p className="text-gray-600 leading-relaxed">
                  {isApparel
                    ? "Crafted from 240 GSM heavyweight combed cotton that has undergone bio-washing to remove loose fibers and minimize pilling. The Direct-to-Film (DTF) print uses OEKO-TEX certified skin-friendly inks that stretch with the fabric without cracking."
                    : isMug
                    ? "Every ceramic mug is fired at 1200°C for maximum structural integrity. The sublimation coating ensures that heat, detergent, and microwave exposure will not peel or fade the color spectrum."
                    : `${product.name} is meticulously handcrafted and inspected for flawless print alignment, color richness, and long-term durability.`}
                </p>
              </div>
            )}

            {activeTab === "shipping" && (
              <div className="max-w-2xl bg-white rounded-xl border border-[#EAE0D5] p-5 text-xs space-y-3 text-gray-600 leading-relaxed">
                <p><strong>Dispatch:</strong> Custom printed within 24-48 hours of order confirmation.</p>
                <p><strong>Delivery:</strong> 3-5 business days across metro cities; 5-7 days for rest of India.</p>
                <p><strong>Tracking:</strong> Real-time tracking link sent via SMS and WhatsApp once shipped.</p>
              </div>
            )}

            {activeTab === "returns" && (
              <div className="max-w-2xl bg-white rounded-xl border border-[#EAE0D5] p-5 text-xs space-y-3 text-gray-600 leading-relaxed">
                <p>Since this item is personalized with custom photos/text, returns are only accepted in cases of transit damage or manufacturing defects.</p>
                <p>In case of damage, simply share an unboxing photo on WhatsApp (+91 96548 61504) within 48 hours for an instant free reprint.</p>
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="space-y-4 max-w-3xl">
                {reviews.map((rev) => (
                  <div key={rev.id} className="p-4 bg-white rounded-xl border border-[#EAE0D5] text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-800">{rev.customer_name}</span>
                      <div className="flex items-center text-[#F59E0B]">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-600">{rev.comment}</p>
                    <span className="text-[10px] text-gray-400">{rev.created_at}</span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "faqs" && (
              <div className="max-w-2xl space-y-2 text-xs">
                {product.geo_faqs && product.geo_faqs.length > 0 ? (
                  product.geo_faqs.map((faq, idx) => (
                    <div key={idx} className="p-3.5 bg-white rounded-xl border border-[#EAE0D5]">
                      <div className="font-bold text-gray-800 mb-1">{faq.question}</div>
                      <div className="text-gray-600">{faq.answer}</div>
                    </div>
                  ))
                ) : isApparel ? (
                  <>
                    <div className="p-3.5 bg-white rounded-xl border border-[#EAE0D5]">
                      <div className="font-bold text-gray-800 mb-1">How does the sizing fit?</div>
                      <div className="text-gray-600">Our t-shirts are true-to-size unisex comfort fit. If you prefer a loose oversized look, we recommend sizing up one size.</div>
                    </div>
                    <div className="p-3.5 bg-white rounded-xl border border-[#EAE0D5]">
                      <div className="font-bold text-gray-800 mb-1">Will the print fade after washing?</div>
                      <div className="text-gray-600">No! We use premium DTF printing. Just wash inside out in cold water and avoid direct ironing on the print.</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="p-3.5 bg-white rounded-xl border border-[#EAE0D5]">
                      <div className="font-bold text-gray-800 mb-1">Will the photo wash off in the dishwasher?</div>
                      <div className="text-gray-600">No! We use permanent dye-sublimation heat transfer that embeds into the ceramic glaze.</div>
                    </div>
                    <div className="p-3.5 bg-white rounded-xl border border-[#EAE0D5]">
                      <div className="font-bold text-gray-800 mb-1">Can I see a design preview before printing?</div>
                      <div className="text-gray-600">Yes! If requested, our design team will WhatsApp you a digital mockup before printing.</div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 4. Related Products Section */}
        <section className="pt-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl font-bold text-[#242124]">
              Related Products
            </h2>
            <Link
              href={`/shop?category=${categorySlug}`}
              className="text-xs font-bold text-[#5B132B] hover:underline flex items-center gap-1 group"
            >
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {relatedProducts.slice(0, 6).map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </section>
      </div>

      {/* Interactive Magnifying Glass / Zoom Lightbox Modal */}
      {isZoomModalOpen && (
        <div
          onClick={() => setIsZoomModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl bg-[#1A1618] rounded-3xl overflow-hidden border border-white/15 shadow-2xl flex flex-col"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <Search className="w-4 h-4 text-[#FDEEE9] shrink-0" />
                <span className="text-xs font-bold truncate">{product.name}</span>
                {galleryImages.length > 1 && (
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold shrink-0">
                    Angle {activeImageIndex + 1} / {galleryImages.length}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalZoomScale((s) => (s === 1 ? 2 : 1))}
                  className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {modalZoomScale === 2 ? (
                    <>
                      <ZoomOut className="w-3.5 h-3.5" />
                      <span>1x Reset</span>
                    </>
                  ) : (
                    <>
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>2x Magnify</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsZoomModalOpen(false)}
                  aria-label="Close zoom viewer"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Main Zoomed Canvas */}
            <div className="relative h-[60vh] min-h-[320px] bg-black/40 overflow-auto flex items-center justify-center p-4">
              <div
                onClick={() => setModalZoomScale((s) => (s === 1 ? 2 : 1))}
                className={`relative transition-all duration-300 ${
                  modalZoomScale === 2
                    ? "w-[900px] h-[900px] max-w-none cursor-zoom-out"
                    : "w-full h-full max-w-xl max-h-full cursor-zoom-in"
                }`}
              >
                <Image
                  src={galleryImages[activeImageIndex] || galleryImages[0]}
                  alt={`${product.name} zoomed angle ${activeImageIndex + 1}`}
                  fill
                  sizes="900px"
                  className="object-contain"
                />
              </div>

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIndex((prev) =>
                        prev === 0 ? galleryImages.length - 1 : prev - 1
                      )
                    }
                    className="fixed left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#242124] shadow-lg flex items-center justify-center hover:bg-white cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIndex((prev) =>
                        prev === galleryImages.length - 1 ? 0 : prev + 1
                      )
                    }
                    className="fixed right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#242124] shadow-lg flex items-center justify-center hover:bg-white cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Bottom Angle Strip */}
            {galleryImages.length > 1 && (
              <div className="flex items-center justify-center gap-2.5 px-4 py-3 bg-black/50 border-t border-white/10 overflow-x-auto">
                {galleryImages.map((img, idx) => (
                  <button
                    key={`modal-${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-14 h-14 shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      activeImageIndex === idx
                        ? "border-[#FDEEE9] scale-105"
                        : "border-white/20 opacity-65 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={img}
                      alt={`Angle ${idx + 1}`}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
