import React from "react";
import { Metadata } from "next";
import { getServerBlogPosts } from "@/lib/blog/posts-store";
import BlogArticleClient from "@/components/BlogArticleClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const allPosts = await getServerBlogPosts();
  const article = allPosts.find((a) => a.slug === slug);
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
  const allPosts = await getServerBlogPosts();
  const article =
    allPosts.find((a) => a.slug === slug && a.status === "published") || null;

  return <BlogArticleClient slug={slug} initialArticle={article} />;
}
