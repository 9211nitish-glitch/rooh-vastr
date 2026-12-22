"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Calendar,
  Sparkles,
  ShoppingBag,
  MessageCircle,
  Tag,
  ArrowRight,
} from "lucide-react";
import type { GeneratedBlogDraft } from "@/app/api/ai/generate-blog/route";

interface BlogArticleClientProps {
  slug: string;
  initialArticle: GeneratedBlogDraft | null;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    if (match[1] && match[2]) {
      const href = match[2];
      const isInternal = href.startsWith("/");
      nodes.push(
        isInternal ? (
          <Link
            key={`lnk-${keyIdx++}`}
            href={href}
            className="text-[#6D1835] font-bold underline decoration-[#6D1835]/40 hover:decoration-[#6D1835]"
          >
            {match[1]}
          </Link>
        ) : (
          <a
            key={`lnk-${keyIdx++}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#6D1835] font-bold underline decoration-[#6D1835]/40 hover:decoration-[#6D1835]"
          >
            {match[1]}
          </a>
        )
      );
    } else if (match[3]) {
      nodes.push(
        <strong key={`bld-${keyIdx++}`} className="font-bold text-[#242124]">
          {match[3]}
        </strong>
      );
    } else if (match[4]) {
      nodes.push(
        <em key={`itl-${keyIdx++}`} className="italic text-stone-700">
          {match[4]}
        </em>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export default function BlogArticleClient({
  slug,
  initialArticle,
}: BlogArticleClientProps) {
  const [article, setArticle] = useState<GeneratedBlogDraft | null>(
    initialArticle
  );
  const [checkedClient, setCheckedClient] = useState(Boolean(initialArticle));

  useEffect(() => {
    if (initialArticle) return;
    let active = true;

    async function lookupArticle() {
      try {
        const stored = localStorage.getItem("rooh_blog_posts");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            const match = parsed.find(
              (p: GeneratedBlogDraft) => p.slug === slug
            );
            if (match && active) {
              setArticle(match);
              setCheckedClient(true);
              return;
            }
          }
        }
      } catch {
        // Ignore storage error
      }

      try {
        const res = await fetch(
          `/api/blog?slug=${encodeURIComponent(slug)}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as {
          success?: boolean;
          post?: GeneratedBlogDraft | null;
        };
        if (data.success && data.post && active) {
          setArticle(data.post);
        }
      } catch {
        // Ignore network error
      } finally {
        if (active) setCheckedClient(true);
      }
    }

    lookupArticle();
    return () => {
      active = false;
    };
  }, [initialArticle, slug]);

  if (!article && !checkedClient) {
    return (
      <div className="bg-[#FAF7F2] min-h-screen flex items-center justify-center px-4">
        <p className="text-xs font-bold uppercase tracking-widest text-stone-500">
          Loading Journal Story...
        </p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="bg-[#FAF7F2] min-h-screen flex flex-col items-center justify-center px-4 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold text-[#242124]">
          Article Not Found
        </h1>
        <p className="text-xs text-stone-600 max-w-md">
          This journal story may still be in draft mode or has been moved.
        </p>
        <Link
          href="/blog"
          className="px-5 py-2.5 rounded-2xl bg-[#6D1835] text-white text-xs font-bold"
        >
          Back to Rooh Vastr Journal
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF7F2] min-h-screen pb-24">
      {/* Top Breadcrumb Header */}
      <div className="border-b border-stone-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-[#6D1835] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Journal</span>
          </Link>

          <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">
            Rooh Vastr Editorial
          </span>
        </div>
      </div>

      {/* Main Article Container */}
      <article className="max-w-3xl mx-auto px-4 pt-10 sm:pt-14 space-y-8">
        {/* Category & Title */}
        <div className="space-y-4 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#6D1835]/10 text-[#6D1835] text-[11px] font-bold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>{article.category}</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#242124] leading-tight">
            {article.title}
          </h1>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-stone-500 pt-2 border-b border-stone-200 pb-6">
            <span>By Rooh Vastr Studio</span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {article.reading_time}
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {new Date(article.created_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>
        </div>

        {/* Hero Featured Image */}
        {article.image_url && (
          <div className="rounded-3xl overflow-hidden shadow-xs border border-stone-200/80 bg-stone-100 max-h-[460px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.image_url}
              alt={article.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Featured Store Product Spotlight Card */}
        {article.featured_product_slug && (
          <div className="p-4 sm:p-5 rounded-3xl bg-white border border-[#6D1835]/20 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {article.featured_product_image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={article.featured_product_image}
                  alt={article.featured_product_name || "Featured Product"}
                  className="w-14 h-14 rounded-2xl object-cover border border-stone-200 shrink-0"
                />
              )}
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D1835] block">
                  Featured in This Story
                </span>
                <h3 className="font-serif font-bold text-sm sm:text-base text-[#242124] truncate">
                  {article.featured_product_name || article.featured_product_slug}
                </h3>
                {typeof article.featured_product_price === "number" && (
                  <p className="text-xs font-bold text-stone-600">
                    ₹{article.featured_product_price.toLocaleString("en-IN")}
                  </p>
                )}
              </div>
            </div>

            <Link
              href={`/product/${article.featured_product_slug}`}
              className="px-5 py-2.5 rounded-2xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors shadow-xs"
            >
              <span>Shop This Piece</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Lead Excerpt */}
        <p className="text-base sm:text-lg font-serif italic text-stone-700 leading-relaxed border-l-4 border-[#6D1835] pl-4 sm:pl-6 py-1">
          {article.excerpt}
        </p>

        {/* Markdown Content Render */}
        <div className="prose prose-stone max-w-none text-stone-800 leading-relaxed space-y-6 text-sm sm:text-base">
          {article.content.split("\n\n").map((block, idx) => {
            if (block.startsWith("## ")) {
              return (
                <h2
                  key={idx}
                  className="font-serif text-2xl sm:text-3xl font-bold text-[#242124] pt-4"
                >
                  {block.replace("## ", "")}
                </h2>
              );
            }
            if (block.startsWith("### ")) {
              return (
                <h3
                  key={idx}
                  className="font-serif text-lg sm:text-xl font-bold text-[#242124] pt-2"
                >
                  {block.replace("### ", "")}
                </h3>
              );
            }
            if (block.startsWith("* ") || block.startsWith("- ")) {
              const items = block
                .split("\n")
                .map((li) => li.replace(/^[*|-]\s*/, ""));
              return (
                <ul key={idx} className="list-disc pl-5 space-y-2">
                  {items.map((li, i) => (
                    <li key={i}>{renderInlineMarkdown(li)}</li>
                  ))}
                </ul>
              );
            }
            if (/^\d+\.\s/.test(block)) {
              const items = block
                .split("\n")
                .map((li) => li.replace(/^\d+\.\s*/, ""));
              return (
                <ol key={idx} className="list-decimal pl-5 space-y-2">
                  {items.map((li, i) => (
                    <li key={i}>{renderInlineMarkdown(li)}</li>
                  ))}
                </ol>
              );
            }
            return (
              <p key={idx} className="text-stone-700 leading-relaxed">
                {renderInlineMarkdown(block)}
              </p>
            );
          })}
        </div>

        {/* Keywords Footer */}
        {article.target_keywords && article.target_keywords.length > 0 && (
          <div className="pt-6 border-t border-stone-200 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" /> Topics:
            </span>
            {article.target_keywords.map((kw, i) => (
              <span
                key={i}
                className="text-xs bg-white border border-stone-200 text-stone-700 px-3 py-1 rounded-xl font-medium"
              >
                #{kw}
              </span>
            ))}
          </div>
        )}

        {/* In-Article Gift Callout Box */}
        <div className="mt-12 p-6 sm:p-8 rounded-3xl bg-white border border-stone-200/90 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#6D1835] text-white flex items-center justify-center font-serif font-black text-sm">
              R
            </span>
            <div>
              <h4 className="font-serif font-bold text-base text-[#242124]">
                Wear Your Story. Gift Your Feelings.
              </h4>
              <p className="text-[11px] text-stone-500">
                Crafted with love by the artisans at Rooh Vastr Studio
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            Ready to surprise someone special? Explore our signature collections or talk directly with our designers to create a customized 2D preview proof.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            {article.featured_product_slug ? (
              <Link
                href={`/product/${article.featured_product_slug}`}
                className="px-5 py-2.5 bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" />{" "}
                {article.featured_product_name
                  ? `Shop ${article.featured_product_name}`
                  : "Shop Featured Product"}
              </Link>
            ) : (
              <Link
                href="/shop"
                className="px-5 py-2.5 bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" /> Shop Catalog
              </Link>
            )}
            <Link
              href="/custom-printing"
              className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Custom Printing
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
