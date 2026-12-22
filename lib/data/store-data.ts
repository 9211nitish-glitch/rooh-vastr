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
    description: "Premium bio-washed 240 GSM organic cotton tees customized to your story",
    image_url: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=600&q=80",
    display_order: 1,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-collar-tshirts",
    name: "Collar T-Shirts",
    slug: "collar-tshirts",
    description: "Executive honeycomb pique polo and knit collared tees with custom crest embroidery",
    image_url: "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=600&q=80",
    display_order: 2,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-mugs",
    name: "Mugs",
    slug: "mugs",
    description: "Personalized ceramic, heat-reveal magic and sculpted heart-handle keepsake mugs",
    image_url: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80",
    display_order: 3,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-keychains",
    name: "Keychains",
    slug: "keychains",
    description: "Laser engraved Spotify acrylics, full-grain leather & titanium coordinates keychains",
    image_url: "https://images.unsplash.com/photo-1614064641938-3bbee52942c7?auto=format&fit=crop&w=600&q=80",
    display_order: 4,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-hoodies",
    name: "Hoodies",
    slug: "hoodies",
    description: "380 GSM brushed fleece winter hoodies with custom Roman numeral date embroidery",
    image_url: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=600&q=80",
    display_order: 5,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-cushions",
    name: "Cushions",
    slug: "cushions",
    description: "Plush micro-velvet & satin custom memory cushions with micro-fillers",
    image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=600&q=80",
    display_order: 6,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-frames",
    name: "Photo Frames",
    slug: "photo-frames",
    description: "Museum-grade natural wooden frames & magnetic acrylic memory blocks",
    image_url: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=600&q=80",
    display_order: 7,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-bottles",
    name: "Bottles",
    slug: "bottles",
    description: "Digital smart LED temperature vacuum flasks and personalized insulated sippers",
    image_url: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80",
    display_order: 8,
    is_featured: true,
    is_active: true,
  },
  {
    id: "cat-phone-cases",
    name: "Phone Cases",
    slug: "phone-cases",
    description: "Durable shockproof snap cases with vibrant HD designer art",
    image_url: "https://images.unsplash.com/photo-1586105251261-72a756497a11?auto=format&fit=crop&w=600&q=80",
    display_order: 9,
    is_featured: false,
    is_active: true,
  },
  {
    id: "cat-corporate",
    name: "Corporate Gifts",
    slug: "corporate-gifts",
    description: "Branded gift boxes, premium stationery hampers and employee welcome kits",
    image_url: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=600&q=80",
    display_order: 10,
    is_featured: false,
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
  // --- T-SHIRTS (DISTINCT DESIGNS) ---
  {
    id: "prod-mandala-oversized-tee",
    name: "Aura Mandala Heavyweight Oversized Tee",
    slug: "aura-mandala-oversized-tee",
    sku: "RV-TSH-MND-01",
    category_id: "cat-tshirts",
    category_name: "T-Shirts",
    short_description: "Drop-shoulder 240 GSM organic cotton tee with intricate gold-foil sacred mandala art.",
    description: "Engineered from 240 GSM ultra-dense combed cotton with a relaxed drop-shoulder streetwear silhouette. Features high-density metallic gold-foil screen printing that resists 50+ wash cycles without cracking or peeling. Includes custom embroidered nape tag with your custom initials or birth year.",
    regular_price: 1199,
    sale_price: 699,
    selling_price: 699,
    compare_at_price: 1199,
    product_type: "personalized",
    material: "100% Bio-Washed Organic Cotton (240 GSM Heavyweight)",
    dimensions: "Sizes: S (38), M (40), L (42), XL (44), XXL (46)",
    weight_grams: 340,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 45,
    occasions: ["Birthday", "Friendship Day", "Just Because"],
    recipients: ["For Him", "For Her", "For Friends"],
    primary_image: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-mnd-1",
        product_id: "prod-mandala-oversized-tee",
        image_url: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&auto=format&fit=crop&q=80",
        alt_text: "Aura Mandala Oversized Tee Front",
        display_order: 1,
        is_primary: true,
      },
      {
        id: "img-mnd-2",
        product_id: "prod-mandala-oversized-tee",
        image_url: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80",
        alt_text: "Aura Mandala Fabric Texture & Hem Detail",
        display_order: 2,
        is_primary: false,
      },
      {
        id: "img-mnd-3",
        product_id: "prod-mandala-oversized-tee",
        image_url: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80",
        alt_text: "Aura Mandala Oversized Tee Back & Fit View",
        display_order: 3,
        is_primary: false,
      }
    ],
  },
  {
    id: "prod-tokyo-kanji-street-tee",
    name: "Neo-Tokyo Kanji Cyberpunk Street Tee",
    slug: "neo-tokyo-kanji-street-tee",
    sku: "RV-TSH-KNJ-02",
    category_id: "cat-tshirts",
    category_name: "T-Shirts",
    short_description: "Acid-wash charcoal tee featuring cyberpunk Kanji typography and glowing neon accents.",
    description: "Crafted with custom mineral enzyme wash for an authentic vintage worn-in texture. Showcases bold Japanese typography combined with reflective holographic silver vinyl transfers. Custom name or coordinate transliteration printed subtly along the lower right hemline.",
    regular_price: 999,
    sale_price: 649,
    selling_price: 649,
    compare_at_price: 999,
    product_type: "personalized",
    material: "Mineral-Washed Ring-Spun Cotton (220 GSM)",
    dimensions: "Sizes: S (38), M (40), L (42), XL (44)",
    weight_grams: 310,
    is_featured: true,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 38,
    occasions: ["Birthday", "Graduation", "Just Because"],
    recipients: ["For Him", "For Friends"],
    primary_image: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-knj-1",
        product_id: "prod-tokyo-kanji-street-tee",
        image_url: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80",
        alt_text: "Neo-Tokyo Kanji Street Tee Front",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-wanderlust-vintage-tee",
    name: "Wanderlust Retro Alpine Campfire Tee",
    slug: "wanderlust-retro-alpine-tee",
    sku: "RV-TSH-WND-03",
    category_id: "cat-tshirts",
    category_name: "T-Shirts",
    short_description: "Hand-drawn mountain peaks and pine trails with personalized expedition GPS coordinates.",
    description: "A tribute to wanderers and outdoor lovers. Features high-definition eco-friendly water-based discharge printing on heather moss green cotton that breathes effortlessly. Personalize with your favorite summit, trek date, or coordinates in authentic heritage typewriter font.",
    regular_price: 899,
    sale_price: 599,
    selling_price: 599,
    compare_at_price: 899,
    product_type: "personalized",
    material: "Pre-Shrunk Bio-Washed Cotton Blend (200 GSM)",
    dimensions: "Sizes: S, M, L, XL, XXL",
    weight_grams: 280,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 52,
    occasions: ["Birthday", "Friendship Day", "Anniversary"],
    recipients: ["For Him", "For Her", "For Friends"],
    primary_image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-wnd-1",
        product_id: "prod-wanderlust-vintage-tee",
        image_url: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80",
        alt_text: "Wanderlust Retro Alpine Campfire Tee",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-soulmate-couple-tees",
    name: "Soulmate Magnetic Minimalist Duo Tees (Set of 2)",
    slug: "soulmate-magnetic-couple-tees",
    sku: "RV-TSH-CPL-04",
    category_id: "cat-tshirts",
    category_name: "T-Shirts",
    short_description: "Complementary minimalist line art duo with embroidered secret sleeves and anniversary dates.",
    description: "Pack of 2 ultra-soft combed cotton tees designed to complete each other. The left cuff features your anniversary date embroidered in discreet tonal thread, while the chest exhibits continuous single-line romantic artwork. Custom name initials on outer nape.",
    regular_price: 2199,
    sale_price: 1299,
    selling_price: 1299,
    compare_at_price: 2199,
    product_type: "personalized",
    material: "100% Super-Combed Compact Cotton (220 GSM)",
    dimensions: "Includes 2 Tees (Select individual sizes S to XXL)",
    weight_grams: 580,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 30,
    occasions: ["Anniversary", "Valentine's Day", "Wedding"],
    recipients: ["For Couple", "For Him", "For Her"],
    primary_image: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-cpl-1",
        product_id: "prod-soulmate-couple-tees",
        image_url: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800&auto=format&fit=crop&q=80",
        alt_text: "Soulmate Magnetic Minimalist Couple Tees",
        display_order: 1,
        is_primary: true,
      }
    ],
  },

  // --- COLLAR T-SHIRTS (POLOS & KNIT COLLARS) ---
  {
    id: "prod-heritage-crest-polo",
    name: "Heritage Gold Crest Executive Pique Polo",
    slug: "heritage-gold-crest-pique-polo",
    sku: "RV-COL-CRT-01",
    category_id: "cat-collar-tshirts",
    category_name: "Collar T-Shirts",
    short_description: "Classic 260 GSM honeycomb pique cotton polo with bespoke 3D gold monogram crest.",
    description: "The gold standard of smart-casual dressing. Tailored from 260 GSM double-combed honeycomb pique cotton with ribbed stay-flat collars that never curl. Features an authentic 3D metallic embroidery of your custom family crest, corporate initials, or monogram. Finished with genuine mother-of-pearl buttons.",
    regular_price: 1499,
    sale_price: 899,
    selling_price: 899,
    compare_at_price: 1499,
    product_type: "personalized",
    material: "100% Combed Pique Cotton (260 GSM Honeycomb)",
    dimensions: "Sizes: S (38), M (40), L (42), XL (44), XXL (46)",
    weight_grams: 360,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 40,
    occasions: ["Corporate", "Anniversary", "Birthday", "Just Because"],
    recipients: ["For Him", "For Corporate"],
    primary_image: "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-crt-1",
        product_id: "prod-heritage-crest-polo",
        image_url: "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=800&auto=format&fit=crop&q=80",
        alt_text: "Heritage Gold Crest Pique Polo Front View",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-old-money-striped-polo",
    name: "Riviera Striped Old Money Mercerized Knit Polo",
    slug: "riviera-striped-old-money-knit-polo",
    sku: "RV-COL-RIV-02",
    category_id: "cat-collar-tshirts",
    category_name: "Collar T-Shirts",
    short_description: "Luxurious mercerized knit polo in cream & mocha with subtle engraved wooden placket buttons.",
    description: "Embody the timeless Old Money aesthetic with our seamless flat-knit Riviera polo. Crafted from silk-feel mercerized cotton yarn that stays crisp and wrinkle-free all day. Custom discreet monogram embroidery situated on the left rib cage.",
    regular_price: 1699,
    sale_price: 999,
    selling_price: 999,
    compare_at_price: 1699,
    product_type: "personalized",
    material: "100% Double-Mercerized Fine Knit Cotton (230 GSM)",
    dimensions: "Sizes: M (40), L (42), XL (44)",
    weight_grams: 330,
    is_featured: true,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 28,
    occasions: ["Anniversary", "Wedding", "Birthday"],
    recipients: ["For Him"],
    primary_image: "https://images.unsplash.com/photo-1626497764746-6dc36546b388?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-riv-1",
        product_id: "prod-old-money-striped-polo",
        image_url: "https://images.unsplash.com/photo-1626497764746-6dc36546b388?w=800&auto=format&fit=crop&q=80",
        alt_text: "Riviera Striped Old Money Knit Polo",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-aero-tech-zip-polo",
    name: "Aero-Tech Quarter-Zip Stealth Athletic Polo",
    slug: "aero-tech-quarter-zip-polo",
    sku: "RV-COL-ZIP-03",
    category_id: "cat-collar-tshirts",
    category_name: "Collar T-Shirts",
    short_description: "Matte black performance moisture-wicking polo with waterproof YKK zipper and reflective name.",
    description: "Designed for modern mobility and golf club weekends. Features four-way stretch poly-elastane fabric with laser-cut underarm ventilation holes. The matte charcoal waterproof zipper placket is paired with your custom name in stealth micro-reflective lettering on the upper spine.",
    regular_price: 1599,
    sale_price: 949,
    selling_price: 949,
    compare_at_price: 1599,
    product_type: "personalized",
    material: "88% Aero-Poly, 12% Spandex Quick-Dry Tech Fabric (210 GSM)",
    dimensions: "Sizes: S, M, L, XL, XXL",
    weight_grams: 290,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 35,
    occasions: ["Corporate", "Birthday", "Just Because"],
    recipients: ["For Him", "For Friends"],
    primary_image: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-zip-1",
        product_id: "prod-aero-tech-zip-polo",
        image_url: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=800&auto=format&fit=crop&q=80",
        alt_text: "Aero-Tech Quarter-Zip Athletic Polo",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-waffle-resort-collar-tee",
    name: "Amalfi Waffle Textured Camp Collar Resort Polo",
    slug: "amalfi-waffle-camp-collar-polo",
    sku: "RV-COL-WAF-04",
    category_id: "cat-collar-tshirts",
    category_name: "Collar T-Shirts",
    short_description: "Cuban open camp collar in textured sage waffle weave with personalized pocket tag.",
    description: "Casual elegance redefined. Tailored with an open notched Cuban camp collar in heavy 250 GSM breathable waffle cotton. Features a chest patch pocket with custom embroidered initials in tonal satin stitching.",
    regular_price: 1399,
    sale_price: 849,
    selling_price: 849,
    compare_at_price: 1399,
    product_type: "personalized",
    material: "100% Breathable Waffle Honeycomb Weave Cotton (250 GSM)",
    dimensions: "Sizes: S, M, L, XL",
    weight_grams: 340,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 26,
    occasions: ["Anniversary", "Festivals", "Just Because"],
    recipients: ["For Him", "For Friends"],
    primary_image: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-waf-1",
        product_id: "prod-waffle-resort-collar-tee",
        image_url: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=800&auto=format&fit=crop&q=80",
        alt_text: "Amalfi Waffle Camp Collar Polo",
        display_order: 1,
        is_primary: true,
      }
    ],
  },

  // --- MUGS (DISTINCT CERAMIC, MAGIC & PORCELAIN) ---
  {
    id: "prod-midnight-magic-mug",
    name: "Midnight Constellation Heat-Reveal Magic Mug",
    slug: "midnight-constellation-magic-mug",
    sku: "RV-MUG-MGC-01",
    category_id: "cat-mugs",
    category_name: "Mugs",
    short_description: "Matte black ceramic mug that transforms to reveal your custom star map and photo with hot coffee.",
    description: "Appears as a sleek matte black mug at room temperature. Pouring in hot tea or coffee activates thermo-chromic pigments, unveiling high-definition night sky constellations aligned to your special date, accompanied by your personalized photo and romantic quote. Microwave safe.",
    regular_price: 899,
    sale_price: 499,
    selling_price: 499,
    compare_at_price: 899,
    product_type: "personalized",
    material: "Thermo-Chromic Glazed Ceramic (350ml / 11.8 oz)",
    dimensions: "Height: 9.5cm, Diameter: 8.2cm",
    weight_grams: 380,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 65,
    occasions: ["Birthday", "Anniversary", "Valentine's Day"],
    recipients: ["For Couple", "For Her", "For Him"],
    primary_image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-mgc-1",
        product_id: "prod-midnight-magic-mug",
        image_url: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=80",
        alt_text: "Midnight Constellation Heat-Reveal Magic Mug Front",
        display_order: 1,
        is_primary: true,
      },
      {
        id: "img-mgc-2",
        product_id: "prod-midnight-magic-mug",
        image_url: "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?w=800&auto=format&fit=crop&q=80",
        alt_text: "Midnight Constellation Magic Mug Ceramic Side View",
        display_order: 2,
        is_primary: false,
      },
      {
        id: "img-mgc-3",
        product_id: "prod-midnight-magic-mug",
        image_url: "https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=800&auto=format&fit=crop&q=80",
        alt_text: "Midnight Constellation Magic Mug Handle & Rim Detail",
        display_order: 3,
        is_primary: false,
      }
    ],
  },
  {
    id: "prod-heart-handle-keepsake-mug",
    name: "Blush Rose Sculpted Heart-Handle Keepsake Mug",
    slug: "blush-rose-heart-handle-mug",
    sku: "RV-MUG-HRT-02",
    category_id: "cat-mugs",
    category_name: "Mugs",
    short_description: "Ergonomic ceramic heart handle in soft rose blush with wrap-around dual polaroid prints.",
    description: "Handcrafted from durable porcelain clay with an iconic heart-shaped handle sculpted for comfortable finger grip. Features 360-degree sublimation printing of two retro polaroid photos and custom anniversary date typography.",
    regular_price: 749,
    sale_price: 449,
    selling_price: 449,
    compare_at_price: 749,
    product_type: "personalized",
    material: "Vitreous Stoneware Porcelain (330ml / 11 oz)",
    dimensions: "Height: 9.2cm, Width with handle: 12cm",
    weight_grams: 360,
    is_featured: true,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 48,
    occasions: ["Anniversary", "Valentine's Day", "Birthday"],
    recipients: ["For Her", "For Couple"],
    primary_image: "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-hrt-1",
        product_id: "prod-heart-handle-keepsake-mug",
        image_url: "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?w=800&auto=format&fit=crop&q=80",
        alt_text: "Blush Rose Heart-Handle Mug",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-nordic-speckled-stoneware-mug",
    name: "Nordic Artisan Speckled Ceramic Mug",
    slug: "nordic-artisan-speckled-ceramic-mug",
    sku: "RV-MUG-NRD-03",
    category_id: "cat-mugs",
    category_name: "Mugs",
    short_description: "Hand-thrown oatmeal clay mug with reactive speckle glaze and custom laser-engraved bamboo lid.",
    description: "Inspired by Scandinavian hygge aesthetics. Each ceramic piece possesses natural organic speckle variations fired at 1280°C for exceptional durability. Includes a custom natural bamboo lid coaster engraved with your custom name, initials, or motivational mantra.",
    regular_price: 999,
    sale_price: 549,
    selling_price: 549,
    compare_at_price: 999,
    product_type: "personalized",
    material: "High-Fire Reactive Glaze Stoneware & Bamboo Coaster (400ml / 13.5 oz)",
    dimensions: "Height: 10.5cm, Diameter: 8.8cm",
    weight_grams: 420,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 32,
    occasions: ["Corporate", "Birthday", "Graduation", "Just Because"],
    recipients: ["For Him", "For Her", "For Corporate"],
    primary_image: "https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-nrd-1",
        product_id: "prod-nordic-speckled-stoneware-mug",
        image_url: "https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=800&auto=format&fit=crop&q=80",
        alt_text: "Nordic Speckled Ceramic Mug",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-royal-gold-rim-mug",
    name: "Imperial 24K Gold Rim Monogram Fine Porcelain Mug",
    slug: "imperial-24k-gold-rim-monogram-mug",
    sku: "RV-MUG-GLD-04",
    category_id: "cat-mugs",
    category_name: "Mugs",
    short_description: "Ultra-fine emerald bone china with genuine 24K electroplated gold rim and gilded initial.",
    description: "The pinnacle of gifting luxury. Made from translucent bone china featuring hand-applied 24K gold foil trim on the rim and handle. Personalized with your custom calligraphy monogram gilded in reflective gold. Packaged in a velvet-lined magnetic gift trunk.",
    regular_price: 1099,
    sale_price: 599,
    selling_price: 599,
    compare_at_price: 1099,
    product_type: "personalized",
    material: "Fine Bone China with 24K Gold Foil Accent (360ml / 12 oz)",
    dimensions: "Height: 10cm, Diameter: 8.5cm",
    weight_grams: 340,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 25,
    occasions: ["Wedding", "Anniversary", "Festivals", "Corporate"],
    recipients: ["For Couple", "For Her", "For Corporate"],
    primary_image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-gld-1",
        product_id: "prod-royal-gold-rim-mug",
        image_url: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=800&auto=format&fit=crop&q=80",
        alt_text: "Imperial 24K Gold Rim Porcelain Mug",
        display_order: 1,
        is_primary: true,
      }
    ],
  },

  // --- KEYCHAINS (ACRYLIC, LEATHER & TITANIUM) ---
  {
    id: "prod-spotify-acrylic-keychain",
    name: "Scannable Spotify Waveform Acrylic Keychain",
    slug: "scannable-spotify-acrylic-keychain",
    sku: "RV-KEY-SPT-01",
    category_id: "cat-keychains",
    category_name: "Keychains",
    short_description: "Crystal clear cast acrylic with scannable Spotify track barcode, cover photo and timestamp.",
    description: "Carry your song everywhere. Precision laser-cut from 4mm shatter-resistant optical grade acrylic. Features UV-bonded high-res album cover photo, song title, artist name, and a verified scannable Spotify code that launches your chosen anthem instantly inside the Spotify camera app.",
    regular_price: 499,
    sale_price: 249,
    selling_price: 249,
    compare_at_price: 499,
    product_type: "personalized",
    material: "4mm High-Impact Cast Optical Acrylic & Stainless Ring",
    dimensions: "7.5 x 5.0 cm, Thickness: 4mm",
    weight_grams: 45,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 120,
    occasions: ["Birthday", "Anniversary", "Friendship Day", "Valentine's Day"],
    recipients: ["For Her", "For Him", "For Friends"],
    primary_image: "https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-spt-1",
        product_id: "prod-spotify-acrylic-keychain",
        image_url: "https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=800&auto=format&fit=crop&q=80",
        alt_text: "Scannable Spotify Waveform Acrylic Keychain",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-braided-leather-brass-keychain",
    name: "Artisan Hand-Braided Full-Grain Leather & Brass Fob",
    slug: "artisan-braided-leather-brass-keychain",
    sku: "RV-KEY-LTH-02",
    category_id: "cat-keychains",
    category_name: "Keychains",
    short_description: "Hand-braided vegetable-tanned crazy horse leather with solid antiqued brass engraved medallion.",
    description: "Crafted from 100% full-grain crazy horse leather that develops an exquisite natural patina over time. Coupled with a heavy solid antiqued brass lobster clasp and round coin medal engraved with your customized initials or monogram.",
    regular_price: 699,
    sale_price: 349,
    selling_price: 349,
    compare_at_price: 699,
    product_type: "personalized",
    material: "Full-Grain Vegetable Tanned Leather & Solid Brass",
    dimensions: "Length: 13.5cm, Leather Width: 2cm",
    weight_grams: 75,
    is_featured: true,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 55,
    occasions: ["Birthday", "Anniversary", "Corporate"],
    recipients: ["For Him", "For Corporate"],
    primary_image: "https://images.unsplash.com/photo-1590736969955-71cc94801759?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-lth-1",
        product_id: "prod-braided-leather-brass-keychain",
        image_url: "https://images.unsplash.com/photo-1590736969955-71cc94801759?w=800&auto=format&fit=crop&q=80",
        alt_text: "Artisan Braided Leather Brass Keychain",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-titanium-coordinates-bar-keychain",
    name: "GPS Coordinates Brushed Titanium 4-Sided Bar Keychain",
    slug: "gps-coordinates-titanium-bar-keychain",
    sku: "RV-KEY-TTN-03",
    category_id: "cat-keychains",
    category_name: "Keychains",
    short_description: "Four-sided solid titanium bar with fiber laser engraved coordinates, anniversary date and names.",
    description: "Precision CNC milled from solid titanium alloy with a fingerprint-resistant satin brushed finish. Each of the 4 faces can be uniquely personalized: Side 1: GPS Latitude/Longitude of where you met; Side 2: Special Date; Side 3: Both Names; Side 4: Secret Love Note.",
    regular_price: 599,
    sale_price: 299,
    selling_price: 299,
    compare_at_price: 599,
    product_type: "personalized",
    material: "Aircraft-Grade Titanium Stainless Steel Bar",
    dimensions: "Bar: 4.5cm x 0.6cm x 0.6cm",
    weight_grams: 35,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 80,
    occasions: ["Anniversary", "Valentine's Day", "Graduation"],
    recipients: ["For Him", "For Her", "For Couple"],
    primary_image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-ttn-1",
        product_id: "prod-titanium-coordinates-bar-keychain",
        image_url: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&auto=format&fit=crop&q=80",
        alt_text: "GPS Coordinates Brushed Titanium Bar Keychain",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-rotating-photo-medallion-keychain",
    name: "360° Gyroscope Dual-Photo Rotating Medallion Keychain",
    slug: "gyroscope-dual-photo-rotating-keychain",
    sku: "RV-KEY-ROT-04",
    category_id: "cat-keychains",
    category_name: "Keychains",
    short_description: "Smooth rotating gyro medal housing two HD glass-protected photos that spins on your fingertips.",
    description: "An interactive tactile fidget keepsake. Encased in a smooth spinning gyroscope outer ring crafted from gunmetal zinc alloy. Features two high-gloss water-resistant photos protected beneath scratchproof crystal glass cabochons.",
    regular_price: 649,
    sale_price: 329,
    selling_price: 329,
    compare_at_price: 649,
    product_type: "personalized",
    material: "Gunmetal Zinc Alloy with Scratchproof Glass Cabochons",
    dimensions: "Outer Ring: 3.8cm diameter, Thickness: 5mm",
    weight_grams: 52,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 65,
    occasions: ["Birthday", "Anniversary", "Friendship Day"],
    recipients: ["For Her", "For Him", "For Friends"],
    primary_image: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-rot-1",
        product_id: "prod-rotating-photo-medallion-keychain",
        image_url: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80",
        alt_text: "360 Gyroscope Dual Photo Rotating Keychain",
        display_order: 1,
        is_primary: true,
      }
    ],
  },

  // --- COMPLEMENTARY PERSONALIZED GIFTS ---
  {
    id: "prod-roman-date-hoodie",
    name: "Roman Numeral Date Embroidered Heavyweight Hoodie",
    slug: "roman-numeral-embroidered-hoodie",
    sku: "RV-HOD-RMN-01",
    category_id: "cat-hoodies",
    category_name: "Hoodies",
    short_description: "380 GSM brushed fleece winter hoodie with custom Roman numeral date embroidered on chest.",
    description: "Premium cold-weather luxury. Tailored from 380 GSM pre-washed combed fleece with double-lined kangaroo pocket and metal drawcord aglets. We convert your wedding, anniversary or birth date into elegant Roman numerals hand-stitched with satin threads.",
    regular_price: 2499,
    sale_price: 1499,
    selling_price: 1499,
    compare_at_price: 2499,
    product_type: "personalized",
    material: "380 GSM Heavyweight Brushed Cotton Fleece",
    dimensions: "Sizes: S, M, L, XL, XXL",
    weight_grams: 690,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 35,
    occasions: ["Anniversary", "Valentine's Day", "Birthday"],
    recipients: ["For Couple", "For Him", "For Her"],
    primary_image: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-hod-1",
        product_id: "prod-roman-date-hoodie",
        image_url: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80",
        alt_text: "Roman Numeral Date Embroidered Heavyweight Hoodie Front View",
        display_order: 1,
        is_primary: true,
      },
      {
        id: "img-hod-2",
        product_id: "prod-roman-date-hoodie",
        image_url: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800&auto=format&fit=crop&q=80",
        alt_text: "Roman Numeral Hoodie Close-Up Stitching & Fabric Detail",
        display_order: 2,
        is_primary: false,
      },
      {
        id: "img-hod-3",
        product_id: "prod-roman-date-hoodie",
        image_url: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80",
        alt_text: "Roman Numeral Hoodie Relaxed Fit & Drape Angle",
        display_order: 3,
        is_primary: false,
      },
      {
        id: "img-hod-4",
        product_id: "prod-roman-date-hoodie",
        image_url: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&auto=format&fit=crop&q=80",
        alt_text: "Roman Numeral Hoodie Signature Gift Box Presentation",
        display_order: 4,
        is_primary: false,
      }
    ],
  },
  {
    id: "prod-royal-velvet-cushion",
    name: "Royal Plush Micro-Velvet Custom Memory Cushion",
    slug: "royal-plush-velvet-memory-cushion",
    sku: "RV-CSH-VLV-01",
    category_id: "cat-cushions",
    category_name: "Cushions",
    short_description: "Silky soft 350 GSM micro-velvet cushion cover with HD photo print and hypoallergenic filler.",
    description: "Transform cherished moments into cozy home decor. Crafted with ultra-soft Italian micro-velvet that feels heavenly against the skin. Includes concealed zipper and comes stuffed with micro-fiber filler that never loses its loft.",
    regular_price: 999,
    sale_price: 599,
    selling_price: 599,
    compare_at_price: 999,
    product_type: "personalized",
    material: "350 GSM Silk Micro-Velvet & Microfiber Filler",
    dimensions: "16 x 16 inches (40 x 40 cm)",
    weight_grams: 480,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 42,
    occasions: ["Anniversary", "Birthday", "Wedding"],
    recipients: ["For Couple", "For Her", "For Friends"],
    primary_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-csh-1",
        product_id: "prod-royal-velvet-cushion",
        image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&auto=format&fit=crop&q=80",
        alt_text: "Royal Plush Micro-Velvet Memory Cushion",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-magnetic-acrylic-block",
    name: "Frameless Floating Magnetic Acrylic Memory Block",
    slug: "frameless-magnetic-acrylic-block",
    sku: "RV-FRM-MAG-01",
    category_id: "cat-frames",
    category_name: "Photo Frames",
    short_description: "20mm ultra-lucent crystal optical acrylic block with 4 corner neodymium magnets for dual photos.",
    description: "Free-standing luxury that needs no easel or frame. Built with two polished 10mm crystal-clear acrylic panels held together by 4 ultra-strong corner neodymium magnets. Sandwiches your photos securely while creating an enchanting 3D optical depth on desk or mantelpiece.",
    regular_price: 1499,
    sale_price: 799,
    selling_price: 799,
    compare_at_price: 1499,
    product_type: "personalized",
    material: "20mm Crystal-Clear Optical Grade Acrylic & Neodymium Magnets",
    dimensions: "6 x 4 inches (Thickness: 20mm)",
    weight_grams: 520,
    is_featured: true,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 36,
    occasions: ["Anniversary", "Wedding", "Graduation", "Corporate"],
    recipients: ["For Couple", "For Her", "For Him", "For Corporate"],
    primary_image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-blk-1",
        product_id: "prod-magnetic-acrylic-block",
        image_url: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&auto=format&fit=crop&q=80",
        alt_text: "Frameless Floating Magnetic Acrylic Memory Block",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  {
    id: "prod-smart-led-temperature-bottle",
    name: "Smart Touch LED Temperature Vacuum Insulated Flask",
    slug: "smart-led-temperature-vacuum-bottle",
    sku: "RV-BTL-LED-01",
    category_id: "cat-bottles",
    category_name: "Bottles",
    short_description: "Double-wall 304 stainless steel bottle with digital touch temperature readout and laser name.",
    description: "Keep beverages steaming hot for 12 hours or ice-cold for 24 hours. The smart touch LCD cap displays real-time liquid temperature in Celsius. Body is precision fiber-laser engraved with your custom name, font of choice, and icon.",
    regular_price: 1199,
    sale_price: 699,
    selling_price: 699,
    compare_at_price: 1199,
    product_type: "personalized",
    material: "Double-Wall 304 Food-Grade Stainless Steel & LED Touch Screen (500ml)",
    dimensions: "Height: 23cm, Diameter: 6.5cm",
    weight_grams: 310,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    allow_customization: true,
    is_customizable: true,
    return_eligible: true,
    stock_quantity: 50,
    occasions: ["Birthday", "Corporate", "Graduation", "Just Because"],
    recipients: ["For Him", "For Her", "For Corporate", "For Friends"],
    primary_image: "https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&auto=format&fit=crop&q=80",
    images: [
      {
        id: "img-btl-1",
        product_id: "prod-smart-led-temperature-bottle",
        image_url: "https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&auto=format&fit=crop&q=80",
        alt_text: "Smart Touch LED Temperature Vacuum Bottle",
        display_order: 1,
        is_primary: true,
      }
    ],
  },
  ...BACKPRINT_TEE_PRODUCTS,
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

const BACKPRINT_SYNC_KEY = "rooh_backprint_tees_v2_synced";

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
      if (parsed.length > 0 && !localStorage.getItem(BACKPRINT_SYNC_KEY)) {
        const bpById = new Map(BACKPRINT_TEE_PRODUCTS.map((p) => [p.id, p]));
        // Refresh any existing back-print tee entries with 7-color mockups, and prepend any missing ones
        const updatedExisting = parsed.map((p: Product) =>
          bpById.has(p.id) ? bpById.get(p.id)! : p
        );
        const existingIds = new Set(updatedExisting.map((p: Product) => p.id));
        const missing = BACKPRINT_TEE_PRODUCTS.filter((p) => !existingIds.has(p.id));
        const merged = missing.length > 0 ? [...missing, ...updatedExisting] : updatedExisting;
        localStorage.setItem(BACKPRINT_SYNC_KEY, "1");
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(merged));
        return merged;
      }
      if (!localStorage.getItem(BACKPRINT_SYNC_KEY)) {
        localStorage.setItem(BACKPRINT_SYNC_KEY, "1");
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

export function getStoredCategories(): Category[] {
  if (typeof window === "undefined") return initialCategories;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (raw === null) return initialCategories;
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
