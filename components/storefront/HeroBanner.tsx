"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, Sparkles } from "lucide-react";

const DISCOVERY_CHIPS = [
  { label: "Under ₹499", href: "/shop?maxPrice=499" },
  { label: "260 GSM Tees", href: "/shop?category=t-shirts" },
  { label: "DTF Hoodies", href: "/shop?category=hoodies" },
  { label: "Collar Polos", href: "/shop?category=collar-tshirts" },
  { label: "Printed Mugs", href: "/shop?category=mugs" },
  { label: "Keychains", href: "/shop?category=keychains" },
];

export default function HeroBanner() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/shop?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/shop");
    }
  };

  return (
    <section className="bg-[#FAF7F2] py-2.5 sm:py-7 md:py-9 px-3 sm:px-6 lg:px-8 border-b border-[#EDE3DA]">
      <div className="max-w-7xl mx-auto relative overflow-hidden rounded-[20px] sm:rounded-[34px] bg-gradient-to-b from-[#FBF2EB] via-[#F9E7DF] to-[#F4D9CF] border border-[#EED8CE] shadow-sm px-3.5 sm:px-8 lg:px-12 py-5 sm:py-16 lg:py-20">
        {/* Ambient Soft Glows */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-64 bg-white/55 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-72 h-40 bg-[#C98F9F]/15 rounded-full blur-3xl pointer-events-none" />

        {/* Bottom-Left Product Showcase Vignette (Desktop) */}
        <div className="hidden lg:block absolute -bottom-5 -left-5 w-60 xl:w-72 pointer-events-none select-none z-10">
          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-xl border-4 border-white/90 -rotate-3 bg-white">
            <Image
              src="/images/landing/promo-gifting-curated.jpg"
              alt="Curated Luxury Personalized Gift Hampers"
              fill
              priority
              sizes="288px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-white/25" />
          </div>
        </div>

        {/* Bottom-Right Product Showcase Vignette (Desktop) */}
        <div className="hidden lg:block absolute -bottom-5 -right-5 w-60 xl:w-72 pointer-events-none select-none z-10">
          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-xl border-4 border-white/90 rotate-3 bg-white">
            <Image
              src="/images/landing/hero-pod-studio.jpg"
              alt="Custom Embroidered Hoodies, Photo Frames and Ceramic Mugs"
              fill
              priority
              sizes="288px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-tl from-transparent via-transparent to-white/25" />
          </div>
        </div>

        {/* Centered Editorial Discovery Content */}
        <div className="relative z-20 max-w-2xl mx-auto text-center space-y-2.5 sm:space-y-6 lg:px-8">
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full bg-white/85 backdrop-blur-xs border border-[#E8D4CB] shadow-2xs">
            <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-500 shrink-0" />
            <span className="text-[8.5px] sm:text-[11px] font-bold tracking-[0.1em] sm:tracking-[0.18em] uppercase text-[#6D1835]">
              BESPOKE PERSONALIZED GIFTING STUDIO
            </span>
            <Sparkles className="w-3 h-3 text-amber-500 shrink-0 hidden sm:inline" />
          </div>

          {/* Main Serif Headline */}
          <h1 className="font-serif text-2xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-[#242124] leading-[1.12]">
            What Memory Are <br className="hidden sm:inline" />
            We Crafting Today?
          </h1>

          {/* Subtitle */}
          <p className="text-[11px] sm:text-base text-stone-700 max-w-lg mx-auto font-normal leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
            Back-print oversized apparel, polos, printed mugs &amp; keychains delivered fast.
          </p>

          {/* Wide Pill Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-xl mx-auto bg-white rounded-full p-1 sm:p-1.5 pl-3 sm:pl-5 shadow-md border border-[#E8D3CA] flex items-center gap-1.5 sm:gap-2 focus-within:ring-2 focus-within:ring-[#6D1835]/25 focus-within:border-[#6D1835]/50 transition-all"
          >
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-stone-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search oversized tees, hoodies, mugs, keychains..."
              aria-label="Search personalized gifts and custom apparel"
              className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-[#242124] placeholder:text-stone-400 focus:outline-none py-1 sm:py-1.5"
            />
            <button
              type="submit"
              className="px-3.5 sm:px-6 py-1.5 sm:py-2.5 rounded-full bg-[#6D1835] hover:bg-[#56132A] text-white text-[11px] sm:text-sm font-semibold shadow-sm transition-all flex items-center gap-1 shrink-0 cursor-pointer group"
            >
              <span>Search</span>
              <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </form>

          {/* Discovery / Occasion Chips (single slim row on mobile) */}
          <div className="flex flex-nowrap sm:flex-wrap items-center justify-start sm:justify-center gap-1.5 sm:gap-2 pt-0.5 overflow-x-auto pb-1 sm:pb-0 max-w-xl mx-auto">
            {DISCOVERY_CHIPS.map((chip) => (
              <Link
                key={chip.label}
                href={chip.href}
                className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-white/85 hover:bg-white border border-[#E6D4CC] hover:border-[#6D1835]/50 text-[10px] sm:text-xs font-medium text-stone-700 hover:text-[#6D1835] shadow-2xs transition-all whitespace-nowrap shrink-0"
              >
                {chip.label}
              </Link>
            ))}
          </div>

          {/* Compact Tablet Visual Showcase Strip (Hidden on mobile to keep hero compact ~half height) */}
          <div className="hidden sm:grid grid-cols-2 gap-3 pt-3 lg:hidden max-w-md mx-auto">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-md border-2 border-white">
              <Image
                src="/images/landing/promo-gifting-curated.jpg"
                alt="Curated Personalized Gift Hampers"
                fill
                sizes="(max-width: 1024px) 45vw, 220px"
                className="object-cover"
              />
            </div>
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-md border-2 border-white">
              <Image
                src="/images/landing/hero-pod-studio.jpg"
                alt="Custom Hoodies, Mugs and Photo Frames"
                fill
                sizes="(max-width: 1024px) 45vw, 220px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
