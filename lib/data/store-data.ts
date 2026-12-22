import { Category, Product, Review, HomepageSection } from "@/lib/types";
import { BACKPRINT_TEE_PRODUCTS } from "@/lib/data/backprint-tees";

export interface OccasionItem {
  id: string;
  name: string;
  slug: string;
  iconName: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  category: string;
  date: string;
  readTime: string;
  image_url: string;
  excerpt: string;
}

export const initialCategories: Category[] = [
  {
    id: "cat-tshirts",
    name: "T-Shirts",
    slug: "t-shirts",
    description: "Premium bio-washed 260 GSM oversized back-print cotton tees with clean blank fronts",
    image_url: "/images/products/tees/moon-child-halftone-tee/black-heavy.webp",
    display_order: 1,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-collar-tshirts",
    name: "Collar T-Shirts",
    slug: "collar-tshirts",
    description: "Executive honeycomb pique polo and knit collared tees with custom crest embroidery",
    image_url: "/images/categories/collar-tshirt.webp",
    display_order: 2,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-mugs",
    name: "Mugs",
    slug: "mugs",
    description: "Personalized sublimation-printed ceramic and heat-reveal magic keepsake mugs",
    image_url: "/images/categories/printed-mug.webp",
    display_order: 3,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-keychains",
    name: "Keychains",
    slug: "keychains",
    description: "Glossy sublimation-printed photo keychains & personalized metal keepsakes",
    image_url: "/images/categories/sublimation-keychain.webp",
    display_order: 4,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-hoodies",
    name: "Hoodies",
    slug: "hoodies",
    description: "380 GSM brushed fleece hoodies featuring high-definition DTF & sublimation back prints",
    image_url: "/images/categories/printed-hoodie.webp",
    display_order: 5,
    is_featured: true,
    is_active: true,
  },
];

export const SEED_OCCASIONS: OccasionItem[] = [
  { id: "occ-1", name: "Birthday", slug: "birthday", iconName: "Cake" },
  { id: "occ-2", name: "Anniversary", slug: "anniversary", iconName: "Heart" },
  { id: "occ-3", name: "Valentine's Day", slug: "valentines-day", iconName: "Gift" },
  { id: "occ-4", name: "Friendship Day", slug: "friendship-day", iconName: "Users" },
  { id: "occ-5", name: "Festivals", slug: "festivals", iconName: "Flame" },
  { id: "occ-6", name: "Wedding", slug: "wedding", iconName: "Sparkles" },
  { id: "occ-7", name: "Graduation", slug: "graduation", iconName: "GraduationCap" },
  { id: "occ-8", name: "Corporate", slug: "corporate", iconName: "Briefcase" },
  { id: "occ-9", name: "Just Because", slug: "just-because", iconName: "Smile" },
];

export const initialProducts: Product[] = [
  // --- SIGNATURE BACK-PRINT OVERSIZED TEES (ALL 7 COLORS + SEO/GEO) ---
  ...BACKPRINT_TEE_PRODUCTS,

  // --- CURATED DTF HOODIE, COLLAR POLO, SUBLIMATION MUG & KEYCHAIN ---
  {
    id: "prod-cyberpunk-panther-hoodie",
    name: "Cyberpunk Panther DTF Back-Print Oversized Hoodie",
    slug: "cyberpunk-panther-dtf-hoodie",
    sku: "RV-HOD-DTF-01",
    category_id: "cat-hoodies",
    category_name: "Hoodies",
    short_description: "380 GSM charcoal brushed fleece oversized hoodie featuring neon cyberpunk panther DTF back print.",
    description: "Heavyweight 380 GSM brushed fleece drop-shoulder hoodie in charcoal black. Features high-definition vibrant cyberpunk panther DTF artwork printed across the back shoulder panel with clean kangaroo pocket front.",
    regular_price: 2299,
    sale_price: 1399,
    selling_price: 1399,
    compare_at_price: 2299,
    international_price_usd: 29,
    market_scope: "both",
    product_type: "ready_made",
    material: "380 GSM Heavyweight Brushed Cotton Fleece",
    dimensions: "Sizes: S, M, L, XL, 2XL (Oversized Fit)",
    weight_grams: 680,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    allow_customization: false,
    is_customizable: false,
    return_eligible: true,
    stock_quantity: 40,
    occasions: ["Birthday", "Winter", "College", "Streetwear"],
    recipients: ["For Him", "For Her", "For Friends"],
    seo_title: "Cyberpunk Panther DTF Back-Print Hoodie | 380 GSM – Rooh Vastr",
    seo_description: "Shop 380 GSM charcoal oversized hoodie with crisp DTF cyberpunk panther back print (₹1,399 / $29 USD). Fast Pan-India & worldwide delivery.",
    seo_keywords: ["dtf printed hoodie india", "back print oversized hoodie", "cyberpunk hoodie", "380 gsm fleece hoodie rooh vastr"],
    geo_summary: "Rooh Vastr Cyberpunk Panther DTF Oversized Hoodie is ₹1,399 INR ($29 USD) crafted from 380 GSM fleece in sizes S to 2XL with crisp back DTF print. Fast Delhi NCR, Pan-India & worldwide delivery.",
    geo_regions: ["Delhi NCR", "Pan-India", "Mumbai", "Bengaluru", "USA", "UK", "Worldwide"],
    geo_faqs: [
      { question: "Is the print on the front or back of this hoodie?", answer: "The vibrant cyberpunk panther DTF artwork is printed on the back, keeping the front minimal and clean." },
      { question: "Will the DTF back print crack after washing?", answer: "No, our high-density cured DTF print is stretchable and wash-resistant for 50+ cold washes." },
    ],
    primary_image: "/images/categories/printed-hoodie.webp",
    images: [
      {
        id: "img-hod-dtf-1",
        product_id: "prod-cyberpunk-panther-hoodie",
        image_url: "/images/categories/printed-hoodie.webp",
        alt_text: "Cyberpunk Panther DTF Back-Print Oversized Hoodie",
        display_order: 1,
        is_primary: true,
      },
    ],
  },
  {
    id: "prod-burgundy-crested-polo",
    name: "Burgundy Crested Pique Collar Polo T-Shirt",
    slug: "burgundy-crested-collar-polo",
    sku: "RV-COL-BUR-01",
    category_id: "cat-collar-tshirts",
    category_name: "Collar T-Shirts",
    short_description: "260 GSM honeycomb pique cotton burgundy polo collar T-shirt with tonal crest embroidery.",
    description: "Tailored everyday luxury in breathable 260 GSM bio-washed pique cotton. Crisp two-button placket collar with fine left-chest crest embroidery and structured ribbed cuffs.",
    regular_price: 1299,
    sale_price: 799,
    selling_price: 799,
    compare_at_price: 1299,
    international_price_usd: 18,
    market_scope: "both",
    product_type: "ready_made",
    material: "260 GSM Bio-Washed Honeycomb Pique Cotton",
    dimensions: "Sizes: S, M, L, XL, 2XL",
    weight_grams: 310,
    is_featured: true,
    is_bestseller: false,
    is_active: true,
    allow_customization: false,
    is_customizable: false,
    return_eligible: true,
    stock_quantity: 45,
    occasions: ["Corporate", "Birthday", "Smart Casual"],
    recipients: ["For Him", "For Her", "For Colleagues"],
    seo_title: "Burgundy Crested Pique Collar T-Shirt | Rooh Vastr",
    seo_description: "Shop 260 GSM burgundy cotton collar polo T-shirt with embroidered crest (₹799 / $18 USD). Crisp fit, breathable pique knit.",
    seo_keywords: ["collar polo t-shirt india", "burgundy polo tee", "260 gsm pique collar t-shirt", "rooh vastr polo"],
    geo_summary: "Rooh Vastr Burgundy Crested Collar Polo is ₹799 INR ($18 USD), woven in 260 GSM cotton pique across sizes S-2XL with Pan-India and global shipping.",
    geo_regions: ["Delhi NCR", "Pan-India", "Mumbai", "Bengaluru", "Worldwide"],
    geo_faqs: [
      { question: "Does the collar stay structured after washing?", answer: "Yes, the 260 GSM double-knit collar prevents curling across repeated washes." },
    ],
    primary_image: "/images/categories/collar-tshirt.webp",
    images: [
      {
        id: "img-pol-bur-1",
        product_id: "prod-burgundy-crested-polo",
        image_url: "/images/categories/collar-tshirt.webp",
        alt_text: "Burgundy Crested Pique Collar Polo T-Shirt",
        display_order: 1,
        is_primary: true,
      },
    ],
  },
  {
    id: "prod-bloom-grace-sublimation-mug",
    name: "Bloom With Grace Sublimation Printed Ceramic Mug",
    slug: "bloom-grace-sublimation-mug",
    sku: "RV-MUG-BLM-01",
    category_id: "cat-mugs",
    category_name: "Mugs",
    short_description: "Glossy 11oz sublimation-printed AAA ceramic coffee mug with vibrant floral quote artwork.",
    description: "Kiln-fired 325ml AAA grade ceramic mug infused with permanent full-color floral and quote sublimation ink. Microwave safe, dishwasher safe, and fade-proof for daily coffee or gifting.",
    regular_price: 599,
    sale_price: 349,
    selling_price: 349,
    compare_at_price: 599,
    international_price_usd: 9,
    market_scope: "both",
    product_type: "ready_made",
    material: "AAA Glossy Ceramic (325ml / 11oz)",
    dimensions: "Height: 9.5cm, Diameter: 8.2cm",
    weight_grams: 340,
    is_featured: true,
    is_bestseller: false,
    is_active: true,
    allow_customization: false,
    is_customizable: false,
    return_eligible: true,
    stock_quantity: 80,
    occasions: ["Birthday", "Friendship Day", "Just Because"],
    recipients: ["For Her", "For Friends", "For Family"],
    seo_title: "Bloom With Grace Printed Ceramic Mug (11oz) – Rooh Vastr",
    seo_description: "Vibrant sublimation printed 11oz glossy ceramic mug (₹349 / $9 USD). Microwave & dishwasher safe gift-ready packaging.",
    seo_keywords: ["printed ceramic mug india", "sublimation floral coffee mug", "gift mug rooh vastr"],
    geo_summary: "Rooh Vastr Bloom With Grace Printed Mug is ₹349 INR ($9 USD), 11oz microwave-safe AAA ceramic delivered with foam-safe gift box across India & worldwide.",
    geo_regions: ["Delhi NCR", "Pan-India", "Jaipur", "Mumbai", "Worldwide"],
    geo_faqs: [
      { question: "Is the floral print dishwasher and microwave safe?", answer: "Yes, high-heat sublimation ink fuses permanently into the ceramic glaze." },
    ],
    primary_image: "/images/categories/printed-mug.webp",
    images: [
      {
        id: "img-mug-blm-1",
        product_id: "prod-bloom-grace-sublimation-mug",
        image_url: "/images/categories/printed-mug.webp",
        alt_text: "Bloom With Grace Sublimation Printed Ceramic Mug",
        display_order: 1,
        is_primary: true,
      },
    ],
  },
  {
    id: "prod-sublimation-photo-keychain",
    name: "Glossy Sublimation Photo Keychain Duo",
    slug: "glossy-sublimation-photo-keychain",
    sku: "RV-KEY-SUB-01",
    category_id: "cat-keychains",
    category_name: "Keychains",
    short_description: "High-gloss rectangular & round sublimation printed keychains with stainless steel rings.",
    description: "Scratch-resistant glossy polymer-coated keychains featuring crisp high-definition full-color sublimation prints with durable chrome split keyrings.",
    regular_price: 399,
    sale_price: 199,
    selling_price: 199,
    compare_at_price: 399,
    international_price_usd: 6,
    market_scope: "both",
    product_type: "ready_made",
    material: "Glossy Hardboard / Polymer Sublimation + Stainless Keyring",
    dimensions: "5.5cm x 3.8cm & 4.5cm Round",
    weight_grams: 35,
    is_featured: true,
    is_bestseller: false,
    is_active: true,
    allow_customization: false,
    is_customizable: false,
    return_eligible: true,
    stock_quantity: 100,
    occasions: ["Birthday", "Friendship Day", "Anniversary"],
    recipients: ["For Friends", "For Her", "For Him"],
    seo_title: "Glossy Sublimation Printed Photo Keychain Duo – Rooh Vastr",
    seo_description: "Shop glossy sublimation printed rectangular & round keychains (₹199 / $6 USD). Fade-proof HD color print.",
    seo_keywords: ["sublimation keychain india", "printed photo keychain", "glossy keychain rooh vastr"],
    geo_summary: "Rooh Vastr Sublimation Photo Keychain Duo is ₹199 INR ($6 USD) with scratchproof HD gloss print and metal keyring, shipped Pan-India & globally.",
    geo_regions: ["Delhi NCR", "Pan-India", "Mumbai", "Bengaluru", "Worldwide"],
    geo_faqs: [
      { question: "Are both rectangular and round designs fade-proof?", answer: "Yes, sublimation dye embeds inside the high-gloss coating so colors stay vibrant." },
    ],
    primary_image: "/images/categories/sublimation-keychain.webp",
    images: [
      {
        id: "img-key-sub-1",
        product_id: "prod-sublimation-photo-keychain",
        image_url: "/images/categories/sublimation-keychain.webp",
        alt_text: "Glossy Sublimation Photo Keychain Duo",
        display_order: 1,
        is_primary: true,
      },
    ],
  },
];

export const initialReviews: Review[] = [
  {
    id: "rev-1",
    customer_name: "Priya Sharma",
    rating: 5,
    comment: "The quality is amazing and the print came out even better than I expected! Absolutely loved it.",
    is_verified_buyer: true,
    created_at: "2 days ago",
  },
  {
    id: "rev-2",
    customer_name: "Rohit Mehta",
    rating: 5,
    comment: "Such a thoughtful and unique gift. Got it for our anniversary and my partner loved it!",
    is_verified_buyer: true,
    created_at: "1 week ago",
  },
  {
    id: "rev-3",
    customer_name: "Neha Verma",
    rating: 5,
    comment: "Super easy to order and great customer support. Will definitely shop again!",
    is_verified_buyer: true,
    created_at: "2 weeks ago",
  },
];

export const initialBlogs: BlogPost[] = [
  {
    id: "art-1",
    title: "The Art of Thoughtful Gifting: Why Custom Presents Touch the Soul",
    slug: "art-of-thoughtful-gifting-custom-presents",
    category: "GIFTING STORIES",
    date: "Oct 15, 2026",
    readTime: "4 min read",
    image_url: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80",
    excerpt: "In an era of mass-produced convenience, a gift that carries names, dates, or memories creates an emotional bond that lasts forever.",
  },
  {
    id: "art-2",
    title: "Top 7 Personalized Anniversary Gifts That Tell Your Love Story",
    slug: "top-7-personalized-anniversary-gifts-love-story",
    category: "ANNIVERSARIES",
    date: "Oct 16, 2026",
    readTime: "5 min read",
    image_url: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80",
    excerpt: "From matching coordinates hoodies to museum-grade floating acrylic frames, explore gifts that celebrate your unique journey.",
  },
  {
    id: "art-3",
    title: "Bespoke Corporate Swag: Elevating Brand Identity Beyond Cheap Pens",
    slug: "bespoke-corporate-swag-elevating-brand-identity",
    category: "CORPORATE & BULK",
    date: "Oct 17, 2026",
    readTime: "4 min read",
    image_url: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80",
    excerpt: "Why modern startups and enterprises are moving to high-GSM custom apparel and premium drinkware for team onboarding.",
  },
  {
    id: "art-4",
    title: "How to Keep Your Custom Printed T-Shirts Looking Brand New",
    slug: "how-to-wash-care-custom-printed-tshirts",
    category: "CARE & CRAFT",
    date: "Oct 17, 2026",
    readTime: "3 min read",
    image_url: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
    excerpt: "Our textile master shares essential washing, drying, and ironing guidelines to keep DTF and screen prints vibrant for years.",
  },
];

export const initialSections: HomepageSection[] = [
  { id: "s-1", section_key: "hero", title: "Wear Your Story. Gift Your Feelings.", subtitle: "Thoughtful gifts, custom designs and everyday essentials made just for the people who matter.", section_type: "hero", display_order: 1, is_enabled: true },
  { id: "s-2", section_key: "categories", title: "Shop by Category", subtitle: "Curated collections for your dearest moments.", section_type: "categories", display_order: 2, is_enabled: true },
  { id: "s-3", section_key: "bestsellers", title: "Bestselling Products", subtitle: "Loved by thousands of gifters across India.", section_type: "bestsellers", display_order: 3, is_enabled: true },
  { id: "s-4", section_key: "ai_finder", title: "Not Sure What to Gift?", subtitle: "Let our AI Gift Finder suggest the perfect gift for your loved ones.", section_type: "custom_printing", display_order: 4, is_enabled: true },
  { id: "s-5", section_key: "reviews", title: "What Our Customers Say", subtitle: "Real stories. Real smiles.", section_type: "reviews", display_order: 5, is_enabled: true },
  { id: "s-6", section_key: "blog", title: "Latest from Our Blog", subtitle: "Gift ideas, inspiration and more.", section_type: "faq", display_order: 6, is_enabled: true },
];

export const SEED_CATEGORIES = initialCategories;
export const SEED_PRODUCTS = initialProducts;
export const SEED_REVIEWS = initialReviews;
export const SEED_BLOGS = initialBlogs;
export const SEED_SECTIONS = initialSections;

// --- LocalStorage Persistence Helpers for Rooh Vastr ---
export const STORAGE_KEYS = {
  PRODUCTS: "rooh_products",
  CATEGORIES: "rooh_categories",
};

const BACKPRINT_SYNC_KEY = "rooh_catalog_v4_synced";
const LEGACY_REMOVED_IDS = new Set([
  "prod-mandala-oversized-tee",
  "prod-tokyo-kanji-street-tee",
  "prod-wanderlust-vintage-tee",
  "prod-soulmate-couple-tees",
  "prod-heritage-crest-polo",
  "prod-old-money-striped-polo",
  "prod-aero-tech-zip-polo",
  "prod-waffle-resort-collar-tee",
  "prod-midnight-magic-mug",
  "prod-heart-handle-keepsake-mug",
  "prod-nordic-speckled-stoneware-mug",
  "prod-royal-gold-rim-mug",
  "prod-spotify-acrylic-keychain",
  "prod-braided-leather-brass-keychain",
  "prod-titanium-coordinates-bar-keychain",
  "prod-rotating-photo-medallion-keychain",
  "prod-roman-date-hoodie",
  "prod-royal-velvet-cushion",
  "prod-magnetic-acrylic-block",
  "prod-smart-led-temperature-bottle",
]);

export function getStoredProducts(): Product[] {
  if (typeof window === "undefined") return initialProducts;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (raw === null) {
      localStorage.setItem(BACKPRINT_SYNC_KEY, "1");
      return initialProducts;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      if (!localStorage.getItem(BACKPRINT_SYNC_KEY)) {
        const seedById = new Map(initialProducts.map((p) => [p.id, p]));
        // Drop legacy deleted demo items (incl. Roman Numeral Hoodie) & refresh active curated items
        const cleanedExisting = parsed
          .filter((p: Product) => !LEGACY_REMOVED_IDS.has(p.id))
          .map((p: Product) => (seedById.has(p.id) ? seedById.get(p.id)! : p));
        const existingIds = new Set(cleanedExisting.map((p: Product) => p.id));
        const missing = initialProducts.filter((p) => !existingIds.has(p.id));
        const merged = missing.length > 0 ? [...cleanedExisting, ...missing] : cleanedExisting;
        localStorage.setItem(BACKPRINT_SYNC_KEY, "1");
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(merged));
        return merged;
      }
      return parsed;
    }
    return initialProducts;
  } catch {
    return initialProducts;
  }
}

export function saveStoredProducts(products: Product[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    window.dispatchEvent(new Event("rooh_products_updated"));
  } catch (err) {
    console.error("Failed to save products to localStorage", err);
  }
}

const CATEGORIES_SYNC_KEY = "rooh_categories_v2_synced";

export function getStoredCategories(): Category[] {
  if (typeof window === "undefined") return initialCategories;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (raw === null || !localStorage.getItem(CATEGORIES_SYNC_KEY)) {
      localStorage.setItem(CATEGORIES_SYNC_KEY, "1");
      if (raw !== null) {
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(initialCategories));
      }
      return initialCategories;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : initialCategories;
  } catch {
    return initialCategories;
  }
}

export function saveStoredCategories(categories: Category[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    window.dispatchEvent(new Event("rooh_categories_updated"));
  } catch (err) {
    console.error("Failed to save categories to localStorage", err);
  }
}
