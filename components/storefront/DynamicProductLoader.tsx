"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { getStoredProducts, SEED_REVIEWS } from "@/lib/data/store-data";
import { Product } from "@/lib/types";
import ProductDetailClient from "./ProductDetailClient";
import { ArrowLeft, PackageSearch } from "lucide-react";

interface Props {
  slug: string;
}

export default function DynamicProductLoader({ slug }: Props) {
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const stored = getStoredProducts();
        const found = stored.find((p) => p.slug === slug);
        if (found) {
          setProduct(found as unknown as Product);
          if (found.seo_title || found.name) {
            document.title = found.seo_title || `${found.name} | Rooh Vastr`;
          }
          const rel = stored
            .filter(
              (p) =>
                p.id !== found.id &&
                (p.category_id === found.category_id || p.product_type === found.product_type)
            )
            .slice(0, 4);
          setRelated(rel as unknown as Product[]);
        }
      } catch (e) {
        console.error("Error finding dynamic product:", e);
      } finally {
        setLoading(false);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-[#5B132B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center text-stone-400 mb-4">
          <PackageSearch className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-[#242124] mb-2">
          Product Not Found
        </h1>
        <p className="text-sm text-stone-500 max-w-md mb-6">
          The custom design or product you are looking for may have been removed or updated in the catalog.
        </p>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#5B132B] text-white text-xs font-semibold rounded-full hover:bg-[#430e1f] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Explore All Products</span>
        </Link>
      </div>
    );
  }

  return (
    <ProductDetailClient
      product={product}
      relatedProducts={related}
      reviews={SEED_REVIEWS.slice(0, 3)}
    />
  );
}
