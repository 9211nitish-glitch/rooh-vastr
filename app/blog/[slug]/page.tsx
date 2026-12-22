import React from "react";
import { Metadata } from "next";
import { DEFAULT_STOREFRONT_ARTICLES } from "@/lib/data/articles-data";
import BlogArticleClient from "@/components/BlogArticleClient";

export const instant = false;

export async function generateStaticParams() {
  return DEFAULT_STOREFRONT_ARTICLES.map((article) => ({
    slug: article.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = DEFAULT_STOREFRONT_ARTICLES.find((a) => a.slug === slug);
  if (!article) return { title: "Journal Story | Rooh Vastr" };

  return {
    title: `${article.meta_title || article.title} | Rooh Vastr Journal`,
    description: article.meta_description || article.excerpt,
    keywords: article.target_keywords,
    openGraph: {
      title: article.title,
      description: article.excerpt,
      images: [article.image_url],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article =
    DEFAULT_STOREFRONT_ARTICLES.find(
      (a) => a.slug === slug && a.status === "published"
    ) || null;

  return <BlogArticleClient slug={slug} initialArticle={article} />;
}
