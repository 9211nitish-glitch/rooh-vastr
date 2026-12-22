"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Product } from "@/lib/types";
import { getStoredProducts } from "@/lib/data/store-data";
import { useMarket } from "@/lib/context/MarketContext";
import ProductCard from "./ProductCard";

interface BestsellingProductsSectionProps {
  products: Product[];
}

export default function BestsellingProductsSection({ products: initialProducts }: BestsellingProductsSectionProps) {
  const { isProductVisibleInMarket } = useMarket();
  const [productList, setProductList] = useState<Product[]>(initialProducts);
  const [hasSyncedStorage, setHasSyncedStorage] = useState(false);
  const [activeTab, setActiveTab] = useState<"bestsellers" | "new" | "sale">("bestsellers");

  useEffect(() => {
    const syncProducts = () => {
      try {
        const stored = getStoredProducts();
        setProductList(stored as unknown as Product[]);
        setHasSyncedStorage(true);
      } catch (e) {
        console.error("Failed to sync bestsellers:", e);
        setHasSyncedStorage(true);
      }
    };
    const t = setTimeout(syncProducts, 0);

    window.addEventListener("rooh_products_updated", syncProducts);
    window.addEventListener("storage", syncProducts);
    return () => {
      clearTimeout(t);
      window.removeEventListener("rooh_products_updated", syncProducts);
      window.removeEventListener("storage", syncProducts);
    };
  }, []);

  // Filter based on active status, active tab & Geo-Market visibility
  const displayedProducts = React.useMemo(() => {
    const marketFiltered = productList.filter(
      (p) => p.is_active !== false && isProductVisibleInMarket(p)
    );
    if (activeTab === "bestsellers") {
      const sorted = [...marketFiltered].sort(
        (a, b) => Number(Boolean(b.is_bestseller)) - Number(Boolean(a.is_bestseller))
      );
      return sorted.slice(0, 6);
    } else if (activeTab === "new") {
      return marketFiltered.slice(0, 6);
    } else {
      return marketFiltered
        .filter((p) => p.selling_price !== undefined && p.regular_price > p.selling_price)
        .slice(0, 6);
    }
  }, [activeTab, productList, isProductVisibleInMarket]);

  return (
    <section className="py-12 md:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#242124]">
            Bestselling Products
          </h2>
        </div>

        {/* Tabs and View All Link */}
        <div className="flex items-center gap-6 self-start sm:self-auto border-b sm:border-b-0 border-gray-200 w-full sm:w-auto pb-2 sm:pb-0 overflow-x-auto">
          <div className="flex items-center gap-4 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab("bestsellers")}
              className={`pb-1 transition-all cursor-pointer ${
                activeTab === "bestsellers"
                  ? "text-[#5B132B] border-b-2 border-[#5B132B] font-bold"
                  : "text-stone-600 hover:text-[#5B132B] font-medium"
              }`}
            >
              Best Sellers
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("new")}
              className={`pb-1 transition-all cursor-pointer ${
                activeTab === "new"
                  ? "text-[#5B132B] border-b-2 border-[#5B132B] font-bold"
                  : "text-stone-600 hover:text-[#5B132B] font-medium"
              }`}
            >
              New Arrivals
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("sale")}
              className={`pb-1 transition-all cursor-pointer ${
                activeTab === "sale"
                  ? "text-[#5B132B] border-b-2 border-[#5B132B] font-bold"
                  : "text-stone-600 hover:text-[#5B132B] font-medium"
              }`}
            >
              On Sale
            </button>
          </div>

          <Link
            href="/shop"
            className="text-xs font-bold text-[#5B132B] hover:underline flex items-center gap-1 group ml-auto sm:ml-0 shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>

      {/* 6 Products Grid matching Image 1 */}
      {hasSyncedStorage && displayedProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-200 bg-[#FAF7F2] py-10 text-center text-xs text-stone-500">
          Abhi catalog mein koi active product nahi hai — Admin Products se naye products publish karein.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {displayedProducts.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      )}
    </section>
  );
}
