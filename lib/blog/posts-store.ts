import { GeneratedBlogDraft } from "@/app/api/ai/generate-blog/route";
import { DEFAULT_STOREFRONT_ARTICLES } from "@/lib/data/articles-data";
import { supabaseServer } from "@/lib/supabase/server";

const globalForBlog = globalThis as typeof globalThis & {
  __roohBlogPosts?: GeneratedBlogDraft[];
};

const SETTINGS_KEY = "rooh_blog_posts_v1";

function sanitizeBlogPost(raw: unknown): GeneratedBlogDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Partial<GeneratedBlogDraft>;
  if (!item.id || !item.title || !item.slug || !item.content) return null;

  return {
    id: String(item.id),
    title: String(item.title),
    slug: String(item.slug),
    category: String(item.category || "Gifting Stories"),
    excerpt: String(item.excerpt || ""),
    content: String(item.content),
    meta_title: String(item.meta_title || item.title),
    meta_description: String(item.meta_description || item.excerpt || ""),
    target_keywords: Array.isArray(item.target_keywords)
      ? item.target_keywords.map(String)
      : [],
    reading_time: String(item.reading_time || "4 min read"),
    image_url: String(
      item.image_url ||
        "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80"
    ),
    status: item.status === "published" ? "published" : "draft",
    created_at: String(item.created_at || new Date().toISOString()),
    ...(item.featured_product_slug
      ? { featured_product_slug: String(item.featured_product_slug) }
      : {}),
    ...(item.featured_product_name
      ? { featured_product_name: String(item.featured_product_name) }
      : {}),
    ...(item.featured_product_image
      ? { featured_product_image: String(item.featured_product_image) }
      : {}),
    ...(typeof item.featured_product_price === "number"
      ? { featured_product_price: item.featured_product_price }
      : {}),
  };
}

export function sanitizeBlogPostsList(raw: unknown): GeneratedBlogDraft[] {
  if (!Array.isArray(raw)) return DEFAULT_STOREFRONT_ARTICLES;
  const cleaned = raw
    .map(sanitizeBlogPost)
    .filter((p): p is GeneratedBlogDraft => p !== null);
  return cleaned;
}

export async function getServerBlogPosts(): Promise<GeneratedBlogDraft[]> {
  if (supabaseServer) {
    try {
      const { data } = await supabaseServer
        .from("store_settings")
        .select("value")
        .eq("key", SETTINGS_KEY)
        .maybeSingle();

      if (data?.value && Array.isArray(data.value)) {
        const parsed = sanitizeBlogPostsList(data.value);
        globalForBlog.__roohBlogPosts = parsed;
        return parsed;
      }
    } catch {
      // Fallback to memory/defaults if store_settings is temporarily unavailable
    }
  }

  if (globalForBlog.__roohBlogPosts) {
    return globalForBlog.__roohBlogPosts;
  }

  return DEFAULT_STOREFRONT_ARTICLES;
}

export async function saveServerBlogPosts(
  posts: GeneratedBlogDraft[]
): Promise<GeneratedBlogDraft[]> {
  const cleaned = sanitizeBlogPostsList(posts);
  globalForBlog.__roohBlogPosts = cleaned;

  if (supabaseServer) {
    try {
      await supabaseServer.from("store_settings").upsert(
        {
          key: SETTINGS_KEY,
          value: cleaned,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
    } catch (err) {
      console.error("Failed to save blog posts to Supabase:", err);
    }
  }

  return cleaned;
}
