import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY || "";

export const geminiClient = apiKey ? new GoogleGenAI({ apiKey }) : null;

export interface GiftCatalogCandidate {
  id: string;
  name: string;
  slug: string;
  price: number;
  description?: string;
  category_name?: string;
  primary_image?: string;
  occasions?: string[];
  recipients?: string[];
  is_bestseller?: boolean;
}

export interface GiftFinderInput {
  recipient: string;
  occasion: string;
  budget?: number;
  preferences?: string;
  availableProducts: GiftCatalogCandidate[];
}

export interface RecommendedGiftProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  category_name?: string;
  primary_image?: string;
  reason: string;
}

export interface GiftRecommendationResult {
  recommendation: string;
  matchedProducts: RecommendedGiftProduct[];
  source: "gemini" | "smart-catalog";
}

function scoreProductForGift(
  product: GiftCatalogCandidate,
  input: GiftFinderInput
): { score: number; reason: string } {
  let score = 0;
  const reasons: string[] = [];

  const price = Number(product.price) || 0;
  const budget = input.budget && input.budget > 0 ? Number(input.budget) : undefined;
  const recipientLower = input.recipient.toLowerCase();
  const occasionLower = input.occasion.toLowerCase();
  const prefLower = (input.preferences || "").toLowerCase();
  const prodBlob = `${product.name} ${product.category_name || ""} ${product.description || ""}`.toLowerCase();

  // Budget relevance
  if (budget) {
    if (price <= budget) {
      score += 30;
      reasons.push(`fits comfortably under your ₹${budget} budget`);
    } else if (price <= budget + 200) {
      score += 8;
    } else {
      score -= 20;
    }
  }

  // Recipient matching
  const recipientsJoined = (product.recipients || []).join(" ").toLowerCase();
  if (recipientLower.includes("partner") || recipientLower.includes("spouse") || recipientLower.includes("couple")) {
    if (recipientsJoined.includes("him") || recipientsJoined.includes("her") || prodBlob.includes("couple") || prodBlob.includes("heart") || prodBlob.includes("frame")) {
      score += 22;
      reasons.push("thoughtfully suited for a partner or couple keepsake");
    }
  } else if (recipientLower.includes("colleague") || recipientLower.includes("corporate")) {
    if (recipientsJoined.includes("colleague") || prodBlob.includes("polo") || prodBlob.includes("collar") || prodBlob.includes("mug") || prodBlob.includes("bottle") || prodBlob.includes("corporate")) {
      score += 26;
      reasons.push("polished and practical for colleagues or corporate gifting");
    }
  } else if (recipientLower.includes("mom") || recipientLower.includes("dad") || recipientLower.includes("family")) {
    if (recipientsJoined.includes("family") || prodBlob.includes("mug") || prodBlob.includes("frame") || prodBlob.includes("cushion") || prodBlob.includes("bottle")) {
      score += 24;
      reasons.push("a heartfelt everyday keepsake for family");
    }
  } else if (recipientLower.includes("friend") || recipientLower.includes("sibling") || recipientLower.includes("self")) {
    if (recipientsJoined.includes("friend") || prodBlob.includes("tee") || prodBlob.includes("t-shirt") || prodBlob.includes("hoodie") || prodBlob.includes("mug")) {
      score += 20;
      reasons.push("expressive and fun for friends or siblings");
    }
  }

  // Occasion matching
  const occasionsJoined = (product.occasions || []).join(" ").toLowerCase();
  if (occasionLower.includes("anniversary") && (occasionsJoined.includes("anniversary") || prodBlob.includes("couple") || prodBlob.includes("frame") || prodBlob.includes("mug"))) {
    score += 24;
    reasons.push("ideal for celebrating an anniversary milestone");
  } else if (occasionLower.includes("birthday") && (occasionsJoined.includes("birthday") || prodBlob.includes("t-shirt") || prodBlob.includes("hoodie") || prodBlob.includes("mug"))) {
    score += 22;
    reasons.push("a memorable custom birthday pick");
  } else if ((occasionLower.includes("festive") || occasionLower.includes("diwali")) && (occasionsJoined.includes("festival") || prodBlob.includes("frame") || prodBlob.includes("cushion") || prodBlob.includes("mug") || prodBlob.includes("corporate"))) {
    score += 22;
    reasons.push("festive-ready with luxury gifting appeal");
  } else if ((occasionLower.includes("farewell") || occasionLower.includes("promotion") || occasionLower.includes("thanks")) && (prodBlob.includes("polo") || prodBlob.includes("mug") || prodBlob.includes("bottle") || prodBlob.includes("keychain"))) {
    score += 22;
    reasons.push("refined keepsake for milestones and appreciation");
  }

  // Preference keyword matching
  if (prefLower) {
    const tokens = prefLower
      .split(/[\s,.;!?]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3);

    let keywordHits = 0;
    for (const token of tokens) {
      if (prodBlob.includes(token)) {
        keywordHits += 1;
      }
    }
    if (
      (prefLower.includes("coffee") || prefLower.includes("tea") || prefLower.includes("chai")) &&
      prodBlob.includes("mug")
    ) {
      keywordHits += 2;
    }
    if (
      (prefLower.includes("cozy") || prefLower.includes("winter") || prefLower.includes("warm")) &&
      (prodBlob.includes("hoodie") || prodBlob.includes("cushion") || prodBlob.includes("fleece"))
    ) {
      keywordHits += 2;
    }
    if (
      (prefLower.includes("minimal") || prefLower.includes("photo") || prefLower.includes("memory")) &&
      (prodBlob.includes("frame") || prodBlob.includes("keychain") || prodBlob.includes("tee"))
    ) {
      keywordHits += 1;
    }

    if (keywordHits > 0) {
      score += Math.min(keywordHits * 14, 42);
      reasons.push("matches your personal style notes");
    }
  }

  if (product.is_bestseller) {
    score += 8;
  }

  const reasonText =
    reasons.length > 0
      ? `Recommended because it ${reasons.slice(0, 2).join(" and ")}.`
      : `Crafted for ${input.occasion} gifting with complimentary 3D preview before printing.`;

  return { score, reason: reasonText };
}

function buildSmartCatalogRecommendation(input: GiftFinderInput): {
  recommendation: string;
  matchedProducts: RecommendedGiftProduct[];
} {
  const budget = input.budget && input.budget > 0 ? Number(input.budget) : undefined;
  const withinBudget = budget
    ? input.availableProducts.filter((p) => Number(p.price) <= budget)
    : input.availableProducts;

  const pool =
    withinBudget.length >= 3
      ? withinBudget
      : [...input.availableProducts].sort((a, b) => Number(a.price) - Number(b.price));

  const ranked = pool
    .map((product) => {
      const { score, reason } = scoreProductForGift(product, input);
      return { product, score, reason };
    })
    .sort((a, b) => b.score - a.score);

  // Pick up to 3 varied products across categories when available
  const picked: RecommendedGiftProduct[] = [];
  const usedCategories = new Set<string>();

  for (const item of ranked) {
    const cat = (item.product.category_name || item.product.slug).toLowerCase();
    if (!usedCategories.has(cat) || ranked.length <= 3) {
      usedCategories.add(cat);
      picked.push({
        id: item.product.id,
        name: item.product.name,
        slug: item.product.slug,
        price: Number(item.product.price),
        category_name: item.product.category_name,
        primary_image: item.product.primary_image,
        reason: item.reason,
      });
    }
    if (picked.length >= 3) break;
  }

  for (const item of ranked) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.id === item.product.id)) {
      picked.push({
        id: item.product.id,
        name: item.product.name,
        slug: item.product.slug,
        price: Number(item.product.price),
        category_name: item.product.category_name,
        primary_image: item.product.primary_image,
        reason: item.reason,
      });
    }
  }

  const budgetNote =
    budget && withinBudget.length === 0
      ? ` (Note: Our closest keepsakes start just above ₹${budget}, so we picked our best-value options.)`
      : "";

  const lines = picked.map(
    (p, idx) => `${idx + 1}. ${p.name} (₹${p.price}) — ${p.reason}`
  );

  const recommendation = `For a ${input.occasion} gift for your ${input.recipient}${
    budget ? ` within ₹${budget}` : ""
  }, here are our top curated matches from Rooh Vastr${budgetNote}:\n\n${lines.join(
    "\n"
  )}\n\nEvery customized piece includes a complimentary 3D preview on WhatsApp before we print — "Wear Your Story. Gift Your Feelings."`;

  return { recommendation, matchedProducts: picked };
}

export async function getAIGiftRecommendations(
  input: GiftFinderInput
): Promise<GiftRecommendationResult> {
  const smartFallback = buildSmartCatalogRecommendation(input);

  if (!geminiClient || !apiKey) {
    return {
      ...smartFallback,
      source: "smart-catalog",
    };
  }

  const catalogBrief = input.availableProducts.map((p) => ({
    name: p.name,
    slug: p.slug,
    category: p.category_name,
    price: p.price,
    occasions: p.occasions,
    recipients: p.recipients,
    description: p.description,
  }));

  const prompt = `You are the Rooh Vastr AI Gift Stylist (Tagline: "Wear Your Story. Gift Your Feelings.").
The user is looking for a personalized Indian gift:
- Recipient: ${input.recipient}
- Occasion: ${input.occasion}
${input.budget ? `- Max Budget: ₹${input.budget}` : ""}
${input.preferences ? `- Notes/Style: ${input.preferences}` : ""}

Available Catalog Items:
${JSON.stringify(catalogBrief, null, 1)}

Select 2 to 3 BEST matching products strictly from the catalog above (respecting budget where possible).
Return ONLY valid JSON with this exact shape:
{
  "summary": "2-3 warm, emotional sentences explaining why these picks fit the recipient & occasion (no raw markdown asterisks).",
  "items": [
    { "slug": "exact-slug-from-catalog", "reason": "1 concise sentence why this item fits" }
  ]
}`;

  const modelCandidates = Array.from(
    new Set([process.env.GEMINI_MODEL || "gemini-2.5-flash", "gemini-2.5-flash"].filter(Boolean))
  );

  for (const modelName of modelCandidates) {
    try {
      const response = await geminiClient.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text) as {
          summary?: string;
          items?: Array<{ slug?: string; reason?: string }>;
        };

        const matchedFromAi: RecommendedGiftProduct[] = [];
        for (const item of parsed.items || []) {
          const prod = input.availableProducts.find((p) => p.slug === item.slug);
          if (prod && !matchedFromAi.some((m) => m.id === prod.id)) {
            matchedFromAi.push({
              id: prod.id,
              name: prod.name,
              slug: prod.slug,
              price: Number(prod.price),
              category_name: prod.category_name,
              primary_image: prod.primary_image,
              reason: String(item.reason || "Matched to your gifting preferences."),
            });
          }
        }

        if (matchedFromAi.length > 0 && parsed.summary) {
          return {
            recommendation: parsed.summary,
            matchedProducts: matchedFromAi.slice(0, 3),
            source: "gemini",
          };
        }
      }
    } catch (error) {
      console.warn(`Gemini AI recommendation error (${modelName}):`, error);
    }
  }

  return {
    ...smartFallback,
    source: "smart-catalog",
  };
}
