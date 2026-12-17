import React from "react";
import { Metadata } from "next";
import { SEED_PRODUCTS, SEED_REVIEWS } from "@/lib/data/store-data";
import ProductDetailClient from "@/components/storefront/ProductDetailClient";
import DynamicProductLoader from "@/components/storefront/DynamicProductLoader";

interface Props {
  params: Promise<{ slug: string }>;
}

export const instant = false;

export async function generateStaticParams() {
  return SEED_PRODUCTS.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = SEED_PRODUCTS.find((p) => p.slug === slug);

  if (!product) {
    return {
      title: "Custom Gift Product | Rooh Vastr",
      description: "Customized gifting apparel and lifestyle merchandise by Rooh Vastr",
    };
  }

  const metaTitle = product.seo_title || `${product.name} | Rooh Vastr`;
  const metaDescription =
    product.seo_description ||
    product.geo_summary ||
    product.short_description ||
    product.description;

  return {
    title: metaTitle,
    description: metaDescription,
    keywords: product.seo_keywords,
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      images: [
        {
          url: product.primary_image || product.images[0]?.image_url || "",
          width: 800,
          height: 800,
          alt: product.name,
        },
      ],
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = SEED_PRODUCTS.find((p) => p.slug === slug);

  if (!product) {
    // Allows newly created products from Admin (stored in client storage) to load cleanly
    return <DynamicProductLoader slug={slug} />;
  }

  // Related products from same category or fallback
  const relatedProducts = SEED_PRODUCTS.filter(
    (p) => p.id !== product.id && (p.category_id === product.category_id || p.product_type === product.product_type)
  ).slice(0, 4);

  // Reviews for this product or general sample
  const reviews = SEED_REVIEWS.filter((r) => r.product_id === product.id);
  const displayReviews = reviews.length > 0 ? reviews : SEED_REVIEWS.slice(0, 3);

  return (
    <ProductDetailClient
      product={product}
      relatedProducts={relatedProducts}
      reviews={displayReviews}
    />
  );
}
