import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";

const apiKey = process.env.GEMINI_API_KEY || "";
const geminiClient = apiKey ? new GoogleGenAI({ apiKey }) : null;

export interface GeneratedBlogDraft {
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  meta_title: string;
  meta_description: string;
  target_keywords: string[];
  reading_time: string;
  image_url: string;
  status: "draft" | "published";
  created_at: string;
  featured_product_slug?: string;
  featured_product_name?: string;
  featured_product_image?: string;
  featured_product_price?: number;
}

export interface BlogProductInput {
  id?: string;
  name: string;
  slug: string;
  category_name?: string;
  short_description?: string;
  description?: string;
  selling_price?: number;
  regular_price?: number;
  material?: string;
  seo_keywords?: string[];
  geo_summary?: string;
  primary_image?: string;
  available_colors?: Array<{ name: string; hex: string }>;
  available_sizes?: string[];
}

interface RawGeminiDraft {
  title?: string;
  slug?: string;
  category?: string;
  excerpt?: string;
  content?: string;
  meta_title?: string;
  meta_description?: string;
  target_keywords?: string[];
  reading_time?: string;
}

const STOCK_EDITORIAL_IMAGES = [
  "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1200&q=80",
];

// Simple in-memory rate limiting: max 15 requests per 10-minute window
let requestTimestamps: number[] = [];

function toKebabSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function buildProductFallbackDraft(
  product: BlogProductInput,
  focusTheme: string
): GeneratedBlogDraft {
  const price = product.selling_price ?? product.regular_price ?? 799;
  const category = product.category_name || "Featured Collection";
  const materialNote =
    product.material || "premium studio-tested craft materials";
  const colorsText =
    product.available_colors && product.available_colors.length > 0
      ? product.available_colors.map((c) => c.name).join(", ")
      : "signature curated tones";
  const sizesText =
    product.available_sizes && product.available_sizes.length > 0
      ? product.available_sizes.join(", ")
      : "customizable sizing";
  const uniqueSuffix = Date.now().toString(36).slice(-4);
  const slugBase = toKebabSlug(`${product.slug}-story-guide`) || "featured-product-story";

  const focusAngle =
    focusTheme &&
    focusTheme !==
      "Personalized Gifting, Custom Apparel & Meaningful Celebrations in India"
      ? focusTheme
      : `Styling, Gifting & Craftsmanship Guide for ${product.name}`;

  const descriptionSummary =
    product.short_description ||
    product.description ||
    `${product.name} blends standout artwork with everyday durability crafted at Rooh Vastr.`;

  return {
    id: `draft-${Date.now()}-1`,
    title: `${product.name}: Why This ${category} Piece Stands Out`,
    slug: `${slugBase}-${uniqueSuffix}`,
    category,
    excerpt: `${descriptionSummary} Explore styling ideas, material details, and why ${product.name} makes an unforgettable gift or wardrobe essential.`,
    content: `## Spotlight on ${product.name}

${descriptionSummary}

### Crafted for Everyday Statement & Thoughtful Gifting

Whether you are picking a signature piece for yourself or curating a meaningful surprise for someone special, **${product.name}** is built to leave a lasting impression. Focus angle: *${focusAngle}*.

* **Studio Craftsmanship:** Finished using ${materialNote} for long-lasting visual clarity and comfort.
* **Color & Fit Flexibility:** Available in ${colorsText} (${sizesText}).
* **Accessible Luxury:** Priced at ₹${price.toLocaleString("en-IN")} with careful studio quality checks before dispatch.

### Ways to Style & Gift ${product.name}

1. **Pair With Minimalist Basics:** Let the artwork and finish of ${product.name} take center stage against clean neutral layers.
2. **Make It a Celebration Gift:** Add a heartfelt gift note at checkout—ideal for birthdays, anniversaries, college fests, or milestone celebrations across India.
3. **Shop Direct from Our Studio:** [Explore ${product.name} in the Store](/product/${product.slug}) to view color variants, live sizing, and custom delivery options.

*Rooh Vastr — Wear Your Story. Gift Your Feelings.*`,
    meta_title: `${product.name} | Rooh Vastr Journal`.slice(0, 60),
    meta_description:
      `Discover ${product.name} (${category}) at ₹${price}. Read craft details, styling tips & gifting inspiration from Rooh Vastr.`.slice(
        0,
        160
      ),
    target_keywords:
      product.seo_keywords && product.seo_keywords.length > 0
        ? product.seo_keywords.slice(0, 4)
        : [
            product.name.toLowerCase(),
            `${category.toLowerCase()} india`,
            "rooh vastr",
          ],
    reading_time: "4 min read",
    image_url: product.primary_image || STOCK_EDITORIAL_IMAGES[0],
    status: "draft",
    created_at: new Date().toISOString(),
    featured_product_slug: product.slug,
    featured_product_name: product.name,
    featured_product_image: product.primary_image || STOCK_EDITORIAL_IMAGES[0],
    featured_product_price: price,
  };
}

function buildGenericFallbackDrafts(count: number): GeneratedBlogDraft[] {
  const sampleDrafts: GeneratedBlogDraft[] = [
    {
      id: `draft-${Date.now()}-1`,
      title: "The Art of Thoughtful Gifting: Why Custom Presents Touch the Soul",
      slug: `art-of-thoughtful-gifting-${Date.now().toString(36).slice(-4)}`,
      category: "Gifting Stories",
      excerpt:
        "In an era of mass-produced convenience, a gift that carries names, dates, or memories creates an emotional bond that lasts forever.",
      content: `## The Modern Gifting Paradox

We live in a world where almost any material good can be ordered with a single click. Yet, when birthdays, anniversaries, or wedding milestones approach, choosing a gift often feels surprisingly difficult. Why? Because the modern recipient doesn't need more things; they crave genuine connection.

### The Shift to Narrative Keepsakes

When you print a couple's first meeting coordinates on custom embroidered hoodies, or preserve a hand-written note on a ceramic mug, the object ceases to be merely fabric or ceramic. It transforms into an emotional talisman.

* **Emotional Resonance:** A customized gift conveys intentionality. It proves that you invested time, recollection, and care.
* **Heirloom Value:** Unlike generic gadgets that become obsolete, personalized mementos are preserved in living rooms and memory chests.

### How to Choose the Perfect Customized Gift

1. **Recall Shared Milestones:** Focus on dates, private jokes, or pet names.
2. **Prioritize Fabric & Print Longevity:** High-grade 220 GSM bio-washed cotton and archival inks ensure the memory doesn't fade with washing.
3. **Always Preview the 2D Proof:** Never settle for automated guesses—insist on verifying physical placement with real artisans.

*Rooh Vastr was founded on the philosophy that you shouldn't just wear fabric—you should wear your story and gift your feelings.*`,
      meta_title: "The Art of Thoughtful Gifting | Rooh Vastr Blog",
      meta_description:
        "Discover why personalized custom gifts create deeper emotional connections than generic presents for Indian anniversaries and birthdays.",
      target_keywords: [
        "personalized gifts india",
        "customized presents",
        "anniversary keepsakes",
      ],
      reading_time: "4 min read",
      image_url: STOCK_EDITORIAL_IMAGES[0],
      status: "draft",
      created_at: new Date().toISOString(),
    },
    {
      id: `draft-${Date.now()}-2`,
      title: "Top 7 Personalized Anniversary Gifts That Tell Your Love Story",
      slug: `top-7-personalized-anniversary-gifts-${Date.now().toString(36).slice(-4)}`,
      category: "Anniversaries",
      excerpt:
        "From matching graphic oversized tees to studio-crafted printed mugs, explore gifts that celebrate your unique journey together.",
      content: `## Celebrating Another Year of Shared Smiles

Anniversaries are chapters in your shared book of life. Here are thoughtful ways to honor your journey together.

### 1. Statement Back-Print Oversized Tees
Matching oversized fits crafted in breathable bio-washed cotton make weekend escapes effortless and photogenic.

### 2. Custom Ceramic Photo Mugs
Morning coffee becomes a daily ritual of joy when it carries a favorite memory or playful illustration.

### 3. Embroidered Collar Polos
Clean, elevated everyday wear with discreet personalization.

### 4. Sublimation Keepsake Keychains
A tiny everyday companion they carry everywhere they go.`,
      meta_title: "Top 7 Personalized Anniversary Gifts | Rooh Vastr",
      meta_description:
        "Explore heartfelt anniversary gifts: statement oversized tees, custom mugs, and keepsake accessories crafted by Rooh Vastr.",
      target_keywords: [
        "anniversary gifts for couple",
        "custom oversized tees",
        "personalized photo mugs",
      ],
      reading_time: "5 min read",
      image_url: STOCK_EDITORIAL_IMAGES[1],
      status: "draft",
      created_at: new Date().toISOString(),
    },
    {
      id: `draft-${Date.now()}-3`,
      title: "Bespoke Corporate Swag: Elevating Brand Identity Beyond Cheap Pens",
      slug: `bespoke-corporate-swag-${Date.now().toString(36).slice(-4)}`,
      category: "Corporate & Bulk",
      excerpt:
        "Why modern startups and enterprises are moving to high-GSM custom apparel and premium drinkware for team onboarding.",
      content: `## The Death of Disposable Corporate Freebies

For decades, corporate gifting meant flimsy ballpoint pens and scratchy promo shirts that ended up in landfills. Today, companies recognize that onboarding merchandise is the physical touchpoint of company culture.

### Quality Speaks Volumes

When team members receive a heavyweight combed cotton polo or hoodie with subtle chest branding, they wear it on weekends, to family gatherings, and during video conferences.

* **Pride of Association:** High quality generates natural brand advocacy.
* **Low MOQ Flexibility:** Whether you need 10 pieces for a founding team or 500 for an annual offsite, Rooh Vastr crafts each batch with bespoke perfection.`,
      meta_title: "Bespoke Corporate Merchandise & Swag | Rooh Vastr",
      meta_description:
        "Transform your company culture with high-GSM organic cotton polos, custom hoodies, and employee welcome kits.",
      target_keywords: [
        "corporate gifting india",
        "custom company hoodies",
        "startup onboarding merchandise",
      ],
      reading_time: "4 min read",
      image_url: STOCK_EDITORIAL_IMAGES[2],
      status: "draft",
      created_at: new Date().toISOString(),
    },
    {
      id: `draft-${Date.now()}-4`,
      title: "How to Keep Your Custom Printed T-Shirts Looking Brand New",
      slug: `how-to-wash-care-custom-printed-tshirts-${Date.now().toString(36).slice(-4)}`,
      category: "Care & Craftsmanship",
      excerpt:
        "Our textile master shares essential washing, drying, and ironing guidelines to keep DTF and screen prints vibrant for years.",
      content: `## Preserving Your Story in Fabric

Every Rooh Vastr custom garment is crafted using bio-washed combed cotton and premium pigment inks. To ensure your prints remain as crisp as day one, follow these simple care tips.

### 1. Always Wash Inside-Out
Turning your t-shirt inside-out prevents abrasive friction against the printed artwork during the machine agitation cycle.

### 2. Cold Water Is King
Wash in cold or lukewarm water (below 30°C). Hot water weakens both cotton fibers and print adhesives.

### 3. Skip the Harsh Bleach
Opt for mild, gentle detergents. Harsh bleaches and fabric softeners degrade elastane and pigment vibrancy.

### 4. Never Iron Directly on the Print
Always iron on the reverse side or place a thin cotton handkerchief over the artwork to avoid direct heat transfer.

With these four habits, your cherished keepsake tee will look and feel immaculate through hundreds of wears!`,
      meta_title: "How to Wash and Care for Custom Printed T-Shirts | Rooh Vastr",
      meta_description:
        "Expert care guide for custom printed t-shirts: washing inside-out, temperature control, and iron safety.",
      target_keywords: [
        "wash custom printed shirts",
        "t-shirt care guide",
        "DTF print maintenance",
      ],
      reading_time: "3 min read",
      image_url: STOCK_EDITORIAL_IMAGES[3],
      status: "draft",
      created_at: new Date().toISOString(),
    },
  ];

  return sampleDrafts.slice(0, count);
}

export async function POST(req: Request) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Unauthorized: Staff authentication required to invoke AI blog generation.",
      },
      { status: 401 }
    );
  }

  const now = Date.now();
  requestTimestamps = requestTimestamps.filter((t) => now - t < 10 * 60 * 1000);
  if (requestTimestamps.length >= 15) {
    return NextResponse.json(
      {
        success: false,
        error: "Too many AI generation requests. Please wait a few minutes.",
      },
      { status: 429 }
    );
  }
  requestTimestamps.push(now);

  try {
    const body = (await req.json().catch(() => ({}))) as {
      count?: number;
      theme?: string;
      product?: BlogProductInput | null;
    };

    const product =
      body.product && body.product.name && body.product.slug
        ? body.product
        : null;

    const count = Math.min(
      Math.max(Number(body.count) || (product ? 1 : 4), 1),
      4
    );

    const focusTheme = String(
      body.theme ||
        "Personalized Gifting, Custom Apparel & Meaningful Celebrations in India"
    )
      .trim()
      .slice(0, 240);

    if (!geminiClient) {
      const drafts = product
        ? [buildProductFallbackDraft(product, focusTheme)]
        : buildGenericFallbackDrafts(count);
      return NextResponse.json({
        success: true,
        drafts,
        source: "template",
      });
    }

    const prompt = product
      ? `You are the Lead Content Strategist and Master Copywriter for ROOH VASTR, India's luxury personalized gifting and bespoke print-on-demand apparel studio ("Wear Your Story. Gift Your Feelings.").

Write exactly ${count} deeply engaging, SEO-optimized editorial blog post(s) specifically spotlighting this real product from our catalog:
- Product Name: "${product.name}"
- Category: "${product.category_name || "Custom Apparel & Gifting"}"
- Product Slug URL: "/product/${product.slug}"
- Selling Price: ₹${product.selling_price ?? product.regular_price ?? 799}
- Material / Build: "${product.material || "Premium Rooh Vastr craft finish"}"
- Available Colors: "${
          product.available_colors?.map((c) => c.name).join(", ") ||
          "Curated studio palette"
        }"
- Available Sizes: "${
          product.available_sizes?.join(", ") || "Standard / Customizable"
        }"
- Description: "${product.description || product.short_description || ""}"
- GEO Context: "${product.geo_summary || ""}"
- Existing SEO Keywords: ${JSON.stringify(product.seo_keywords || [])}
- Additional Editorial Angle / Prompt from Admin: "${focusTheme}"

Requirements:
1. Make "${product.name}" the hero of the article—include authentic styling tips, gifting occasions (birthdays, anniversaries, college/streetwear, festivals), fabric/print quality insights, and why it's worth ₹${product.selling_price ?? product.regular_price ?? 799}.
2. Naturally embed a markdown CTA link to [/product/${product.slug}](/product/${product.slug}) inside the article body.
3. Keep tone warm, modern Indian luxury-editorial, zero robotic filler.
4. Respond with ONLY valid JSON containing an array of ${count} object(s) matching this exact structure:
[
  {
    "title": "string",
    "slug": "string-kebab-case",
    "category": "string",
    "excerpt": "string (1-2 sentences)",
    "content": "string (rich markdown with ## and ### headings, bullet points, CTA link to /product/${product.slug}, and concluding warm brand quote)",
    "meta_title": "string (under 60 chars)",
    "meta_description": "string (140-160 chars)",
    "target_keywords": ["keyword 1", "keyword 2", "keyword 3"],
    "reading_time": "X min read"
  }
]`
      : `You are the Lead Content Strategist and Master Copywriter for ROOH VASTR, India's luxury personalized gifting and bespoke print-on-demand studio ("Wear Your Story. Gift Your Feelings.").

Generate exactly ${count} distinct, comprehensive, and emotionally evocative blog post drafts around the theme: "${focusTheme}".

Topics should span:
1. Emotional storytelling about personalized gifting (anniversaries, birthdays, milestones).
2. Creative styling and custom printing inspiration (graphic oversized tees, collar polos, photo mugs, keychains, hoodies).
3. Corporate and bulk identity merchandise (quality over throwaway swag).
4. Fabric, print durability, and keepsake maintenance.

Respond with ONLY valid JSON containing an array of ${count} objects matching this exact structure:
[
  {
    "title": "string",
    "slug": "string-kebab-case",
    "category": "string",
    "excerpt": "string (1-2 sentences)",
    "content": "string (rich markdown with ## and ### headings, bullet points, and concluding warm brand quote)",
    "meta_title": "string (under 60 chars)",
    "meta_description": "string (140-160 chars)",
    "target_keywords": ["keyword 1", "keyword 2", "keyword 3"],
    "reading_time": "X min read"
  }
]`;

    try {
      const response = await geminiClient.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        contents: prompt,
      });

      const text = response.text || "";
      const cleaned = text
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      const parsedRaw = JSON.parse(cleaned) as unknown;
      if (!Array.isArray(parsedRaw) || parsedRaw.length === 0) {
        throw new Error("Empty Gemini blog payload");
      }

      const uniqueTag = Date.now().toString(36).slice(-4);
      const formattedDrafts: GeneratedBlogDraft[] = (
        parsedRaw as RawGeminiDraft[]
      )
        .slice(0, count)
        .map((item, index) => {
          const baseSlug =
            toKebabSlug(String(item.slug || item.title || `story-${index + 1}`)) ||
            `story-${index + 1}`;
          const productPrice =
            product?.selling_price ?? product?.regular_price;

          return {
            id: `draft-${Date.now()}-${index + 1}`,
            title:
              item.title ||
              (product
                ? `${product.name}: Styling & Gifting Guide`
                : `Rooh Vastr Story ${index + 1}`),
            slug: `${baseSlug}-${uniqueTag}`,
            category:
              item.category || product?.category_name || "Gifting Stories",
            excerpt: item.excerpt || "",
            content: item.content || "",
            meta_title: item.meta_title || item.title || "",
            meta_description: item.meta_description || item.excerpt || "",
            target_keywords: Array.isArray(item.target_keywords)
              ? item.target_keywords.map(String)
              : product?.seo_keywords?.slice(0, 3) || ["personalized gifts"],
            reading_time: item.reading_time || "4 min read",
            image_url:
              product?.primary_image ||
              STOCK_EDITORIAL_IMAGES[index % STOCK_EDITORIAL_IMAGES.length],
            status: "draft" as const,
            created_at: new Date().toISOString(),
            ...(product
              ? {
                  featured_product_slug: product.slug,
                  featured_product_name: product.name,
                  featured_product_image:
                    product.primary_image || STOCK_EDITORIAL_IMAGES[0],
                  ...(typeof productPrice === "number"
                    ? { featured_product_price: productPrice }
                    : {}),
                }
              : {}),
          };
        });

      return NextResponse.json({
        success: true,
        drafts: formattedDrafts,
        source: "gemini",
      });
    } catch (geminiErr) {
      console.warn(
        "Gemini blog generation fallback triggered:",
        geminiErr instanceof Error ? geminiErr.message : geminiErr
      );
      const fallbackDrafts = product
        ? [buildProductFallbackDraft(product, focusTheme)]
        : buildGenericFallbackDrafts(count);
      return NextResponse.json({
        success: true,
        drafts: fallbackDrafts,
        source: "template",
      });
    }
  } catch (error) {
    console.error("AI blog generator error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to generate blog drafts";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
