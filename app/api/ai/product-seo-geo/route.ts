import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";

const apiKey = process.env.GEMINI_API_KEY || "";
const geminiClient = apiKey ? new GoogleGenAI({ apiKey }) : null;

export interface ProductSeoGeoPayload {
  seo_title: string;
  seo_description: string;
  seo_keywords: string[];
  geo_summary: string;
  geo_regions: string[];
  geo_faqs: Array<{ question: string; answer: string }>;
  enhanced_description: string;
}

function buildFallbackSeoGeo(input: {
  name: string;
  category: string;
  price: number;
  productType: string;
  material: string;
  description: string;
  targetLocations: string;
}): ProductSeoGeoPayload {
  const { name, category, price, productType, material, description, targetLocations } = input;
  const isCustom = productType === "custom_printing" || productType === "personalized";
  const parsedRegions = targetLocations
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const geoRegions =
    parsedRegions.length > 0
      ? parsedRegions
      : ["Pan-India", "Delhi NCR", "Mumbai", "Bengaluru", "Jaipur", "Hyderabad"];

  const primaryRegion = geoRegions[0] || "India";
  const titleBase = `${name} | Buy ${category} Online - Rooh Vastr`;
  const seoTitle = titleBase.length > 60 ? `${name.slice(0, 42)} | Rooh Vastr` : titleBase;

  const seoDescription = isCustom
    ? `Order ${name} at ₹${price} on Rooh Vastr. Crafted with ${material}. Get a free 3D preview before printing with fast delivery across ${primaryRegion}.`.slice(
        0,
        160
      )
    : `Shop ${name} at ₹${price} from Rooh Vastr. Premium ${material} with fast shipping across ${primaryRegion}.`.slice(
        0,
        160
      );

  const catLower = category.toLowerCase();
  const seoKeywords = [
    name.toLowerCase(),
    `buy ${catLower} online india`,
    isCustom ? `custom ${catLower} printing india` : `premium ${catLower} india`,
    `personalized ${catLower} gift`,
    `rooh vastr ${catLower}`,
    `${catLower} delivery ${geoRegions.slice(1, 3).join(" ").toLowerCase() || "delhi mumbai"}`.trim(),
  ];

  const geoSummary = `${name} by Rooh Vastr is a ${
    isCustom ? "customizable print-on-demand" : "ready-to-ship"
  } ${category} product priced at ₹${price}, crafted from ${material}. ${
    isCustom
      ? "Customers receive a complimentary 3D digital preview on WhatsApp prior to final production. "
      : ""
  }Available for fast pan-India shipping across ${geoRegions.join(", ")}.`;

  const geoFaqs = [
    {
      question: `What material is used in ${name}?`,
      answer: `${name} by Rooh Vastr is crafted using ${material} for durability, comfort, and crisp visual finish.`,
    },
    {
      question: `How much does ${name} cost and where does Rooh Vastr deliver?`,
      answer: `It is priced at ₹${price} and ships across ${geoRegions.join(", ")} with tracked courier delivery in 2–6 business days.`,
    },
    {
      question: isCustom
        ? `Can I preview my custom design on ${name} before printing?`
        : `Is ${name} eligible for gifting and bulk corporate orders?`,
      answer: isCustom
        ? `Yes, Rooh Vastr provides a free 3D mockup preview via WhatsApp before printing so you can approve placement and text.`
        : `Yes, Rooh Vastr supports both single gift-wrapped orders and bulk corporate gifting across India.`,
    },
  ];

  const enhancedDescription =
    description && description.trim().length > 20
      ? description.trim()
      : `${name} is thoughtfully crafted by Rooh Vastr using ${material}. Designed for everyday wear and memorable gifting across India${
          isCustom ? ", complete with free 3D mockup preview before production" : ""
        }.`;

  return {
    seo_title: seoTitle,
    seo_description: seoDescription,
    seo_keywords: seoKeywords,
    geo_summary: geoSummary,
    geo_regions: geoRegions,
    geo_faqs: geoFaqs,
    enhanced_description: enhancedDescription,
  };
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Admin login required." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body.name || "").trim();
    const category = String(body.category || "T-Shirts").trim();
    const price = Number(body.price) || 699;
    const productType = String(body.productType || "custom_printing").trim();
    const material = String(body.material || "100% Bio-Washed Combed Cotton").trim();
    const description = String(body.description || "").trim();
    const targetLocations = String(
      body.targetLocations || "Pan-India, Delhi NCR, Mumbai, Bengaluru, Jaipur"
    ).trim();

    if (!name) {
      return NextResponse.json(
        { success: false, error: "Product title is required to generate SEO & GEO metadata." },
        { status: 400 }
      );
    }

    if (geminiClient && apiKey) {
      try {
        const prompt = `
You are an expert e-commerce SEO and GEO (Generative Engine Optimization) strategist for "Rooh Vastr" (an Indian personalized gifting & custom apparel D2C brand).
Generate Google SEO metadata AND AI Search Engine GEO assets (for ChatGPT, Perplexity, Claude, Google AI Overviews) + Indian regional geo-targeting for this product:

Product Details:
- Title: ${name}
- Category: ${category}
- Price: ₹${price} INR
- Fulfillment Type: ${productType === "custom_printing" ? "Custom Print-on-Demand (includes Free 3D WhatsApp Preview)" : "Ready-to-Wear"}
- Material/Specs: ${material}
- Current Description: ${description || "N/A"}
- Target Regions: ${targetLocations}

Return ONLY valid JSON with these exact keys:
{
  "seo_title": "50-60 char Google search title with primary keyword and Rooh Vastr",
  "seo_description": "140-158 char click-worthy meta description with ₹${price}, material, and India shipping",
  "seo_keywords": ["6 to 8 high-intent Indian e-commerce + local geo keywords"],
  "geo_summary": "2-3 concise, factual, entity-rich sentences citing Rooh Vastr, exact material (${material}), price (₹${price}), customization/preview info, and pan-India delivery so AI engines cite this directly",
  "geo_regions": ["Array of 4-6 target Indian regions/cities from ${targetLocations}"],
  "geo_faqs": [
    { "question": "Direct buyer question 1", "answer": "Factual, concise answer mentioning Rooh Vastr and specs" },
    { "question": "Direct buyer question 2 (shipping/geo/turnaround)", "answer": "Factual answer" },
    { "question": "Direct buyer question 3 (customization/care/gifting)", "answer": "Factual answer" }
  ],
  "enhanced_description": "Polished 2-3 sentence product story highlighting craft, emotion, and specs"
}
`;

        const response = await geminiClient.models.generateContent({
          model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
          },
        });

        if (response.text) {
          const parsed = JSON.parse(response.text) as Partial<ProductSeoGeoPayload>;
          if (parsed.seo_title && parsed.seo_description && parsed.geo_summary) {
            return NextResponse.json({
              success: true,
              source: "gemini",
              data: {
                seo_title: String(parsed.seo_title).slice(0, 70),
                seo_description: String(parsed.seo_description).slice(0, 165),
                seo_keywords: Array.isArray(parsed.seo_keywords)
                  ? parsed.seo_keywords.map(String).slice(0, 10)
                  : [],
                geo_summary: String(parsed.geo_summary),
                geo_regions: Array.isArray(parsed.geo_regions)
                  ? parsed.geo_regions.map(String).slice(0, 10)
                  : ["Pan-India"],
                geo_faqs: Array.isArray(parsed.geo_faqs)
                  ? parsed.geo_faqs
                      .filter((f) => f?.question && f?.answer)
                      .map((f) => ({ question: String(f.question), answer: String(f.answer) }))
                      .slice(0, 5)
                  : [],
                enhanced_description: String(parsed.enhanced_description || description),
              },
            });
          }
        }
      } catch (aiErr) {
        console.warn("Gemini product SEO/GEO fallback triggered:", aiErr);
      }
    }

    const fallback = buildFallbackSeoGeo({
      name,
      category,
      price,
      productType,
      material,
      description,
      targetLocations,
    });

    return NextResponse.json({
      success: true,
      source: "template-engine",
      data: fallback,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate SEO & GEO metadata";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
