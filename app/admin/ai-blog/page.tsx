"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Sparkles,
  CheckCircle,
  RefreshCw,
  Search,
  BookOpen,
  Send,
  Trash2,
  ExternalLink,
  Edit3,
  Package,
  X,
  Tag,
} from "lucide-react";
import Link from "next/link";
import type {
  GeneratedBlogDraft,
  BlogProductInput,
} from "@/app/api/ai/generate-blog/route";
import type { Product } from "@/lib/types";
import { getStoredProducts } from "@/lib/data/store-data";
import { DEFAULT_STOREFRONT_ARTICLES } from "@/lib/data/articles-data";
import ImageUploadField from "@/components/admin/ImageUploadField";

function mergePostsById(
  primary: GeneratedBlogDraft[],
  secondary: GeneratedBlogDraft[]
): GeneratedBlogDraft[] {
  const seen = new Set<string>();
  const result: GeneratedBlogDraft[] = [];
  for (const post of [...primary, ...secondary]) {
    if (!post?.id || seen.has(post.id)) continue;
    seen.add(post.id);
    result.push(post);
  }
  return result;
}

export default function AdminAIBlogPage() {
  const [drafts, setDrafts] = useState<GeneratedBlogDraft[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedDraft, setSelectedDraft] = useState<GeneratedBlogDraft | null>(
    null
  );
  const [themeInput, setThemeInput] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Catalog product selector state
  const [generatorMode, setGeneratorMode] = useState<"product" | "theme">(
    "product"
  );
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [productQuery, setProductQuery] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("all");
  const [selectedProductId, setSelectedProductId] = useState<string>("");

  const showNotification = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const persistAllPosts = useCallback(
    async (nextPosts: GeneratedBlogDraft[]) => {
      try {
        localStorage.setItem("rooh_blog_posts", JSON.stringify(nextPosts));
      } catch {
        // Ignore storage quota issues cleanly
      }
      try {
        await fetch("/api/blog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ posts: nextPosts }),
        });
      } catch {
        // Non-blocking fallback when offline
      }
    },
    []
  );

  // Load catalog products + sync with product edits
  useEffect(() => {
    const syncProducts = () => {
      const active = getStoredProducts().filter((p) => p.is_active !== false);
      setCatalogProducts(active);
      setSelectedProductId((prev) => {
        if (prev && active.some((p) => p.id === prev)) return prev;
        return active[0]?.id || "";
      });
    };

    const timer = setTimeout(syncProducts, 0);
    window.addEventListener("rooh_products_updated", syncProducts);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("rooh_products_updated", syncProducts);
    };
  }, []);

  // Load blog posts from Supabase + localStorage on mount
  useEffect(() => {
    let active = true;
    async function loadInitialPosts() {
      let localPosts: GeneratedBlogDraft[] = [];
      try {
        const stored = localStorage.getItem("rooh_blog_posts");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) localPosts = parsed;
        }
      } catch {
        localPosts = [];
      }

      let serverPosts: GeneratedBlogDraft[] = [];
      try {
        const res = await fetch("/api/blog?admin=1", { cache: "no-store" });
        const data = (await res.json()) as {
          success?: boolean;
          posts?: GeneratedBlogDraft[];
        };
        if (data.success && Array.isArray(data.posts)) {
          serverPosts = data.posts;
        }
      } catch {
        serverPosts = [];
      }

      if (!active) return;

      const combined = mergePostsById(
        localPosts,
        serverPosts.length > 0 ? serverPosts : DEFAULT_STOREFRONT_ARTICLES
      );
      setDrafts(combined);
      setSelectedDraft(combined[0] || null);
      try {
        localStorage.setItem("rooh_blog_posts", JSON.stringify(combined));
      } catch {
        // Ignore storage error
      }
    }

    loadInitialPosts();
    return () => {
      active = false;
    };
  }, []);

  const productCategories = useMemo(() => {
    const unique = new Set<string>();
    for (const p of catalogProducts) {
      if (p.category_name) unique.add(p.category_name);
    }
    return ["all", ...Array.from(unique)];
  }, [catalogProducts]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return catalogProducts.filter((p) => {
      const matchesCat =
        productCategoryFilter === "all" ||
        p.category_name === productCategoryFilter;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.category_name || "").toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [catalogProducts, productQuery, productCategoryFilter]);

  const selectedProduct = useMemo(
    () => catalogProducts.find((p) => p.id === selectedProductId) || null,
    [catalogProducts, selectedProductId]
  );

  const handleGenerateDrafts = async (notify = true) => {
    if (generatorMode === "product" && !selectedProduct) {
      showNotification("Please select a product from your catalog first.");
      return;
    }

    setIsGenerating(true);
    try {
      const productPayload: BlogProductInput | null =
        generatorMode === "product" && selectedProduct
          ? {
              id: selectedProduct.id,
              name: selectedProduct.name,
              slug: selectedProduct.slug,
              category_name: selectedProduct.category_name,
              short_description: selectedProduct.short_description,
              description: selectedProduct.description,
              selling_price:
                selectedProduct.selling_price ??
                selectedProduct.sale_price ??
                selectedProduct.regular_price,
              regular_price: selectedProduct.regular_price,
              material: selectedProduct.material,
              seo_keywords: selectedProduct.seo_keywords,
              geo_summary: selectedProduct.geo_summary,
              primary_image:
                selectedProduct.primary_image ||
                selectedProduct.images?.[0]?.image_url,
              available_colors: selectedProduct.available_colors,
              available_sizes: selectedProduct.available_sizes,
            }
          : null;

      const res = await fetch("/api/ai/generate-blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count: productPayload ? 1 : 4,
          product: productPayload,
          theme:
            themeInput ||
            (productPayload
              ? `Spotlight story, styling guide, and gifting ideas for ${productPayload.name}`
              : "Personalized Gifting, Custom Apparel & Meaningful Celebrations in India"),
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        drafts?: GeneratedBlogDraft[];
        error?: string;
      };
      if (data.success && Array.isArray(data.drafts) && data.drafts.length > 0) {
        const combined = mergePostsById(data.drafts, drafts);
        setDrafts(combined);
        setSelectedDraft(data.drafts[0]);
        setIsEditing(false);
        await persistAllPosts(combined);
        if (notify) {
          showNotification(
            productPayload
              ? `✨ Generated AI blog post for "${productPayload.name}"!`
              : `✨ Generated ${data.drafts.length} fresh daily blog articles!`
          );
        }
      } else {
        showNotification(data.error || "Failed to generate drafts.");
      }
    } catch (e) {
      console.error(e);
      showNotification("Error connecting to AI blog generator.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePublish = async (draftId: string) => {
    const updated = drafts.map((d) =>
      d.id === draftId ? { ...d, status: "published" as const } : d
    );
    setDrafts(updated);
    if (selectedDraft?.id === draftId) {
      setSelectedDraft({ ...selectedDraft, status: "published" });
    }
    await persistAllPosts(updated);
    showNotification(
      "🎉 Article approved and published live to Storefront Journal!"
    );
  };

  const handleUnpublish = async (draftId: string) => {
    const updated = drafts.map((d) =>
      d.id === draftId ? { ...d, status: "draft" as const } : d
    );
    setDrafts(updated);
    if (selectedDraft?.id === draftId) {
      setSelectedDraft({ ...selectedDraft, status: "draft" });
    }
    await persistAllPosts(updated);
    showNotification("Article reverted to draft.");
  };

  const handleDelete = async (draftId: string) => {
    const updated = drafts.filter((d) => d.id !== draftId);
    setDrafts(updated);
    if (selectedDraft?.id === draftId) {
      setSelectedDraft(updated[0] || null);
    }
    await persistAllPosts(updated);
    showNotification("Draft deleted.");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDraft) return;
    const updated = drafts.map((d) =>
      d.id === selectedDraft.id ? selectedDraft : d
    );
    setDrafts(updated);
    await persistAllPosts(updated);
    setIsEditing(false);
    showNotification("Changes saved & synced!");
  };

  const publishedCount = drafts.filter((d) => d.status === "published").length;

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#242124] text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 border border-stone-700 text-xs font-semibold animate-in fade-in slide-in-from-top-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-stone-200 pb-5">
        <div>
          <span className="text-xs uppercase font-bold text-[#6D1835] tracking-widest flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Powered by Google Gemini 2.5 Flash
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#242124]">
            AI Product Blog Engine & Journal Manager
          </h1>
          <p className="text-xs text-stone-600 mt-1">
            Pick any product from your store catalog to auto-write a custom SEO blog linked directly to that product, or generate 4 daily editorial stories.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/blog"
            target="_blank"
            className="px-4 py-2.5 rounded-2xl bg-white hover:bg-stone-50 border border-stone-300 text-stone-700 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#6D1835]" />
            <span>Storefront Blog ({publishedCount})</span>
            <ExternalLink className="w-3 h-3 text-stone-400" />
          </Link>
        </div>
      </div>

      {/* Generator Prompt & Product Selector Box */}
      <div className="p-5 rounded-3xl bg-white border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-[#6D1835]/10 text-[#6D1835] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-[#242124] uppercase tracking-wider">
              {generatorMode === "product"
                ? "Generate AI Blog from Catalog Product"
                : "Generate 4 Daily Editorial Drafts"}
            </span>
          </div>

          <div className="inline-flex p-1 rounded-2xl bg-[#FAF7F2] border border-stone-200 self-start">
            <button
              type="button"
              onClick={() => setGeneratorMode("product")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                generatorMode === "product"
                  ? "bg-[#6D1835] text-white shadow-xs"
                  : "text-stone-600 hover:text-[#242124]"
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>By Product ({catalogProducts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setGeneratorMode("theme")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                generatorMode === "theme"
                  ? "bg-[#6D1835] text-white shadow-xs"
                  : "text-stone-600 hover:text-[#242124]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Daily Theme Batch</span>
            </button>
          </div>
        </div>

        {/* Product Picker Panel */}
        {generatorMode === "product" && (
          <div className="space-y-3 p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200/80">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Search catalog products (e.g., hoodie, mug, collar polo, oversized tee)..."
                  className="w-full bg-white pl-9 pr-8 py-2 rounded-xl border border-stone-200 text-xs text-stone-800 focus:outline-none focus:border-[#6D1835]"
                />
                {productQuery && (
                  <button
                    type="button"
                    onClick={() => setProductQuery("")}
                    aria-label="Clear product search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 items-center">
                {productCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setProductCategoryFilter(cat)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors capitalize ${
                      productCategoryFilter === cat
                        ? "bg-[#242124] text-white"
                        : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    {cat === "all" ? "All Categories" : cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Grid Selector */}
            {filteredProducts.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500 bg-white rounded-xl border border-dashed border-stone-300">
                No catalog products match &quot;{productQuery}&quot;. Try clearing your search.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
                {filteredProducts.map((product) => {
                  const isPicked = selectedProductId === product.id;
                  const price =
                    product.selling_price ??
                    product.sale_price ??
                    product.regular_price;
                  const thumb =
                    product.primary_image ||
                    product.images?.[0]?.image_url ||
                    "";

                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => setSelectedProductId(product.id)}
                      className={`text-left p-2.5 rounded-xl border transition-all flex items-center gap-3 ${
                        isPicked
                          ? "bg-white border-[#6D1835] ring-2 ring-[#6D1835]/20 shadow-xs"
                          : "bg-white/90 border-stone-200 hover:border-stone-300"
                      }`}
                    >
                      <div className="w-12 h-12 rounded-lg bg-stone-100 overflow-hidden shrink-0 border border-stone-200">
                        {thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumb}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-stone-400">
                            <Package className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#242124] truncate">
                          {product.name}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span className="text-[10px] text-stone-500 truncate">
                            {product.category_name || "Catalog"}
                          </span>
                          <span className="text-[11px] font-bold text-[#6D1835] shrink-0">
                            ₹{price.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selected Product Focus Strip */}
            {selectedProduct && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#6D1835]/30">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="px-2 py-0.5 rounded-md bg-[#6D1835]/10 text-[#6D1835] text-[10px] font-bold uppercase tracking-wider shrink-0">
                    Selected Product
                  </span>
                  <span className="text-xs font-bold text-[#242124] truncate">
                    {selectedProduct.name}
                  </span>
                  <span className="text-xs text-stone-500 hidden sm:inline">
                    (₹
                    {(
                      selectedProduct.selling_price ??
                      selectedProduct.sale_price ??
                      selectedProduct.regular_price
                    ).toLocaleString("en-IN")}
                    )
                  </span>
                </div>
                <Link
                  href={`/product/${selectedProduct.slug}`}
                  target="_blank"
                  className="text-[11px] font-bold text-[#6D1835] hover:underline flex items-center gap-1 shrink-0"
                >
                  <span>Preview Product</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder={
              generatorMode === "product"
                ? "Optional angle / prompt (e.g., Diwali gifting story, college streetwear guide, care tips)..."
                : "Focus theme (e.g., Diwali gifting, couple anniversary keepsakes, corporate merch)..."
            }
            value={themeInput}
            onChange={(e) => setThemeInput(e.target.value)}
            className="flex-1 bg-[#FAF7F2] px-4 py-2.5 rounded-2xl border border-stone-200 text-xs text-stone-800 focus:outline-none focus:border-[#6D1835]"
          />

          <button
            type="button"
            onClick={() => handleGenerateDrafts(true)}
            disabled={
              isGenerating ||
              (generatorMode === "product" && !selectedProduct)
            }
            className="px-6 py-2.5 rounded-2xl bg-[#6D1835] hover:bg-[#521327] disabled:opacity-50 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-xs shrink-0"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>
                  {generatorMode === "product"
                    ? "Writing Product Blog..."
                    : "Crafting 4 Articles..."}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {generatorMode === "product"
                    ? "Generate AI Blog for Product"
                    : "Generate Today's Batch"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Master Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Article Queue (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-stone-100 flex justify-between items-center bg-[#FAF7F2]">
            <span className="text-xs font-bold text-[#242124] uppercase tracking-wider">
              Articles Vault ({drafts.length})
            </span>
            <span className="text-[11px] text-stone-500 font-medium">
              {publishedCount} live in journal
            </span>
          </div>

          <div className="divide-y divide-stone-100 max-h-[750px] overflow-y-auto">
            {drafts.length === 0 ? (
              <div className="p-8 text-center text-stone-400 text-xs">
                No articles generated yet. Pick a product above and click
                &quot;Generate AI Blog for Product&quot;!
              </div>
            ) : (
              drafts.map((draft) => {
                const isSelected = selectedDraft?.id === draft.id;
                const isLive = draft.status === "published";

                return (
                  <button
                    key={draft.id}
                    type="button"
                    onClick={() => {
                      setSelectedDraft(draft);
                      setIsEditing(false);
                    }}
                    className={`w-full text-left p-4.5 transition-all flex flex-col gap-2 ${
                      isSelected
                        ? "bg-[#6D1835]/5 border-l-4 border-[#6D1835]"
                        : "hover:bg-stone-50"
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] uppercase font-bold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-md">
                          {draft.category}
                        </span>
                        {draft.featured_product_name && (
                          <span className="text-[10px] font-bold text-[#6D1835] bg-[#6D1835]/10 px-2 py-0.5 rounded-md flex items-center gap-1">
                            <Tag className="w-2.5 h-2.5" />
                            <span className="max-w-[120px] truncate">
                              {draft.featured_product_name}
                            </span>
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          isLive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {isLive ? "Live in Journal" : "Draft"}
                      </span>
                    </div>

                    <h4 className="font-serif font-bold text-xs sm:text-sm text-[#242124] line-clamp-2">
                      {draft.title}
                    </h4>

                    <p className="text-[11px] text-stone-600 line-clamp-2">
                      {draft.excerpt}
                    </p>

                    <div className="flex justify-between items-center text-[10px] text-stone-400 pt-1">
                      <span>{draft.reading_time}</span>
                      <span>
                        {draft.created_at
                          ? new Date(draft.created_at).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                              }
                            )
                          : "Today"}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Article Reader & Publishing Actions (7 cols) */}
        {selectedDraft ? (
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs space-y-6">
            {/* Top Toolbar */}
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-stone-100 pb-4">
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    selectedDraft.status === "published"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {selectedDraft.status === "published"
                    ? "Live in Storefront"
                    : "Draft Mode"}
                </span>
                <span className="text-xs text-stone-400">·</span>
                <span className="text-xs text-stone-500 font-medium">
                  {selectedDraft.reading_time}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedDraft.status === "published" && (
                  <Link
                    href={`/blog/${selectedDraft.slug}`}
                    target="_blank"
                    className="px-3 py-1.5 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 font-bold text-xs flex items-center gap-1 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Open Live</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => setIsEditing(!isEditing)}
                  className="px-3 py-1.5 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5 text-stone-500" />
                  <span>{isEditing ? "Cancel Editing" : "Edit"}</span>
                </button>

                {selectedDraft.status === "published" ? (
                  <button
                    type="button"
                    onClick={() => handleUnpublish(selectedDraft.id)}
                    className="px-4 py-1.5 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-xs transition-colors"
                  >
                    Unpublish to Draft
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handlePublish(selectedDraft.id)}
                    className="px-4 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Approve & Publish Live</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDelete(selectedDraft.id)}
                  className="w-8 h-8 rounded-xl bg-stone-100 hover:bg-rose-50 text-stone-400 hover:text-rose-600 flex items-center justify-center transition-colors"
                  title="Delete Draft"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Editing Form */}
            {isEditing ? (
              <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Article Title
                  </label>
                  <input
                    type="text"
                    value={selectedDraft.title}
                    onChange={(e) =>
                      setSelectedDraft({
                        ...selectedDraft,
                        title: e.target.value,
                      })
                    }
                    className="w-full bg-[#FAF7F2] px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs text-stone-800 focus:outline-none focus:border-[#6D1835]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      Slug
                    </label>
                    <input
                      type="text"
                      value={selectedDraft.slug}
                      onChange={(e) =>
                        setSelectedDraft({
                          ...selectedDraft,
                          slug: e.target.value,
                        })
                      }
                      className="w-full bg-[#FAF7F2] px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs text-stone-800 focus:outline-none focus:border-[#6D1835]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      Category
                    </label>
                    <input
                      type="text"
                      value={selectedDraft.category}
                      onChange={(e) =>
                        setSelectedDraft({
                          ...selectedDraft,
                          category: e.target.value,
                        })
                      }
                      className="w-full bg-[#FAF7F2] px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs text-stone-800 focus:outline-none focus:border-[#6D1835]"
                    />
                  </div>
                </div>

                <ImageUploadField
                  label="Featured Blog Image"
                  value={selectedDraft.image_url}
                  onChange={(url) =>
                    setSelectedDraft({
                      ...selectedDraft,
                      image_url: url,
                    })
                  }
                  folder="blogs"
                  aspectRatio="wide"
                  helperText="Upload blog header cover image from device or provide an image link."
                />

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Excerpt
                  </label>
                  <textarea
                    rows={2}
                    value={selectedDraft.excerpt}
                    onChange={(e) =>
                      setSelectedDraft({
                        ...selectedDraft,
                        excerpt: e.target.value,
                      })
                    }
                    className="w-full bg-[#FAF7F2] px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs text-stone-800 focus:outline-none focus:border-[#6D1835]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Body Content (Markdown)
                  </label>
                  <textarea
                    rows={12}
                    value={selectedDraft.content}
                    onChange={(e) =>
                      setSelectedDraft({
                        ...selectedDraft,
                        content: e.target.value,
                      })
                    }
                    className="w-full font-mono bg-[#FAF7F2] px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs text-stone-800 focus:outline-none focus:border-[#6D1835]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[#6D1835] text-white font-bold text-xs"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              /* Reader View */
              <article className="space-y-6">
                {/* Featured Linked Product Card */}
                {selectedDraft.featured_product_slug && (
                  <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#6D1835]/20 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {selectedDraft.featured_product_image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedDraft.featured_product_image}
                          alt={
                            selectedDraft.featured_product_name ||
                            "Featured product"
                          }
                          className="w-11 h-11 rounded-xl object-cover border border-stone-200 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D1835] block">
                          Linked Store Product
                        </span>
                        <p className="text-xs font-bold text-[#242124] truncate">
                          {selectedDraft.featured_product_name ||
                            selectedDraft.featured_product_slug}
                          {typeof selectedDraft.featured_product_price ===
                            "number" &&
                            ` · ₹${selectedDraft.featured_product_price.toLocaleString(
                              "en-IN"
                            )}`}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/product/${selectedDraft.featured_product_slug}`}
                      target="_blank"
                      className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 hover:border-[#6D1835] text-[#6D1835] text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <span>View Product</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                )}

                {/* Hero preview image */}
                {selectedDraft.image_url && (
                  <div className="w-full h-56 sm:h-72 rounded-2xl overflow-hidden bg-stone-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedDraft.image_url}
                      alt={selectedDraft.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Title & Metadata */}
                <div className="space-y-2">
                  <span className="text-xs uppercase font-bold text-[#6D1835] tracking-widest">
                    {selectedDraft.category}
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#242124] leading-tight">
                    {selectedDraft.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-600 italic">
                    {selectedDraft.excerpt}
                  </p>
                </div>

                {/* SEO Snippet Preview */}
                <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200/80 space-y-1.5 text-xs">
                  <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                    Google SERP Preview (SEO)
                  </span>
                  <p className="font-semibold text-blue-700 text-sm">
                    {selectedDraft.meta_title || selectedDraft.title}
                  </p>
                  <p className="text-[11px] text-emerald-800">
                    roohvastr.vercel.app/blog/{selectedDraft.slug}
                  </p>
                  <p className="text-stone-600 text-xs">
                    {selectedDraft.meta_description || selectedDraft.excerpt}
                  </p>
                  {selectedDraft.target_keywords && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedDraft.target_keywords.map((kw, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-white border border-stone-200 text-[10px] font-mono text-stone-600"
                        >
                          #{kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Body Content */}
                <div className="prose prose-stone max-w-none text-xs sm:text-sm leading-relaxed text-stone-800 space-y-4 whitespace-pre-wrap">
                  {selectedDraft.content}
                </div>
              </article>
            )}
          </div>
        ) : (
          <div className="lg:col-span-7 p-12 bg-white rounded-3xl border border-stone-200/80 text-center text-stone-400">
            Select an article from the left column to read or review.
          </div>
        )}
      </div>
    </div>
  );
}
