import { NextResponse } from "next/server";
import { geminiClient } from "@/lib/gemini";
import { SEED_PRODUCTS } from "@/lib/data/store-data";
import { ChatProductItem, Product } from "@/lib/types";

interface ChatMessageInput {
  sender: "user" | "bot";
  text: string;
}

function toChatProduct(prod: Product): ChatProductItem {
  return {
    id: prod.id,
    name: prod.name,
    slug: prod.slug,
    price: prod.selling_price || prod.sale_price || prod.regular_price || 0,
    regular_price: prod.regular_price || prod.compare_at_price || null,
    primary_image: prod.primary_image || prod.images?.[0]?.image_url || "",
    category_name: prod.category_name,
  };
}

function extractBudgetLimit(text: string): number | undefined {
  const match = text.match(/(?:under|below|within|upto|up to|less than|budget|rs\.?|₹)\s*₹?\s*(\d{3,5})/i);
  if (match && match[1]) {
    const val = Number(match[1]);
    if (!Number.isNaN(val) && val >= 100) return val;
  }
  return undefined;
}

/**
 * Dynamically scores SEED_PRODUCTS against the user query, budget, category, and occasion.
 */
function findRelevantProducts(text: string): ChatProductItem[] {
  const lower = text.toLowerCase();
  const budget = extractBudgetLimit(text);
  const activeProducts = SEED_PRODUCTS.filter((p) => p.is_active !== false);
  const withinBudget = budget
    ? activeProducts.filter((p) => (p.selling_price || p.sale_price || p.regular_price || 0) <= budget)
    : activeProducts;
  const candidatePool = withinBudget.length >= 2 ? withinBudget : activeProducts;

  const scored = candidatePool.map((prod) => {
    let score = 0;
    const price = prod.selling_price || prod.sale_price || prod.regular_price || 0;
    const blob = `${prod.name} ${prod.category_name || ""} ${prod.short_description || ""} ${prod.description || ""} ${(prod.occasions || []).join(" ")} ${(prod.recipients || []).join(" ")}`.toLowerCase();

    if (budget) {
      if (price <= budget) score += 35;
      else score -= 30;
    }

    if ((lower.includes("mug") || lower.includes("cup") || lower.includes("coffee") || lower.includes("chai")) && prod.category_name?.toLowerCase().includes("mug")) {
      score += 40;
    }
    if ((lower.includes("t-shirt") || lower.includes("tshirt") || lower.includes("tee") || lower.includes("kapde")) && prod.category_name === "T-Shirts") {
      score += 40;
    }
    if ((lower.includes("polo") || lower.includes("collar")) && prod.category_name === "Collar T-Shirts") {
      score += 42;
    }
    if ((lower.includes("hoodie") || lower.includes("winter") || lower.includes("sweatshirt")) && prod.category_name === "Hoodies") {
      score += 45;
    }
    if ((lower.includes("frame") || lower.includes("photo") || lower.includes("acrylic")) && prod.category_name === "Photo Frames") {
      score += 42;
    }
    if ((lower.includes("cushion") || lower.includes("pillow")) && prod.category_name === "Cushions") {
      score += 42;
    }
    if ((lower.includes("keychain") || lower.includes("spotify") || lower.includes("chabi") || lower.includes("chaabi")) && prod.category_name === "Keychains") {
      score += 42;
    }
    if ((lower.includes("bottle") || lower.includes("flask") || lower.includes("sipper")) && prod.category_name === "Bottles") {
      score += 42;
    }
    if ((lower.includes("corporate") || lower.includes("bulk") || lower.includes("office") || lower.includes("team")) && (blob.includes("polo") || blob.includes("flask") || blob.includes("corporate"))) {
      score += 30;
    }
    if ((lower.includes("anniversary") || lower.includes("couple") || lower.includes("wife") || lower.includes("husband") || lower.includes("girlfriend") || lower.includes("boyfriend") || lower.includes("valentine")) && (blob.includes("anniversary") || blob.includes("couple") || blob.includes("heart") || blob.includes("soulmate") || blob.includes("roman"))) {
      score += 28;
    }
    if (lower.includes("birthday") && blob.includes("birthday")) {
      score += 20;
    }

    const tokens = lower.split(/[\s,.;!?]+/).filter((t) => t.length >= 4);
    for (const tok of tokens) {
      if (blob.includes(tok)) score += 6;
    }

    if (prod.is_bestseller) score += 8;
    if (prod.is_featured) score += 4;

    return { prod, score, price };
  });

  scored.sort((a, b) => b.score - a.score || a.price - b.price);

  // Pick up to 3 distinct categories when available
  const picked: ChatProductItem[] = [];
  const usedCats = new Set<string>();

  for (const entry of scored) {
    const cat = (entry.prod.category_name || entry.prod.slug).toLowerCase();
    if (!usedCats.has(cat)) {
      usedCats.add(cat);
      picked.push(toChatProduct(entry.prod));
    }
    if (picked.length >= 3) break;
  }

  for (const entry of scored) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.id === entry.prod.id)) {
      picked.push(toChatProduct(entry.prod));
    }
  }

  return picked;
}

function sanitizeReply(text: string): string {
  return text.replace(/\*\*/g, "").trim();
}

function generateRuleBasedFallback(userText: string) {
  const lower = userText.toLowerCase();
  const budget = extractBudgetLimit(userText);
  const matchedProducts = findRelevantProducts(userText);

  const phoneMatch = userText.match(/(?:(?:\+|0{0,2})91(\s*[- ]\s*)?|[0]?)?[6789]\d{9}/);
  const detectedPhone = phoneMatch ? phoneMatch[0].replace(/\D/g, "").slice(-10) : null;

  if (detectedPhone) {
    return {
      reply: `Bahut badiya! Number +91 ${detectedPhone} note ho gaya hai. Hamari design team 15 mins me WhatsApp par free 3D preview aur best quote share karegi.`,
      leadExtracted: { phone: detectedPhone },
      quickActions: ["Place Custom Order 📝", "View Shop 🛍️", "Chat on WhatsApp 💬"],
      products: matchedProducts,
    };
  }

  if (
    lower.includes("track") ||
    lower.includes("order status") ||
    lower.includes("kahan pahuncha") ||
    lower.includes("where is my order")
  ) {
    return {
      reply: `Apna order live track karne ke liye niche "Track My Order" button par tap karein aur apna Order ID (e.g. RV-1001) ya phone number enter karein.`,
      quickActions: ["Track My Order 📦", "Chat on WhatsApp 💬", "Delivery & COD 🚚"],
      products: [],
    };
  }

  if (
    lower.includes("order place") ||
    lower.includes("kaise order") ||
    lower.includes("customize karwana") ||
    lower.includes("print karwana") ||
    lower.includes("custom order")
  ) {
    return {
      reply: `Order place karna bahut aasan hai! Niche "Place Custom Order" button par click karke apna naam, WhatsApp number aur design idea submit karein — hum free 3D mockup bhejenge.`,
      quickActions: ["Place Custom Order 📝", "View Shop 🛍️", "Chat on WhatsApp 💬"],
      leadPrompt: true,
      products: matchedProducts,
    };
  }

  if (lower.includes("corporate") || lower.includes("bulk") || lower.includes("office") || lower.includes("team")) {
    return {
      reply: `Corporate & Bulk Orders ke liye hum embroidered Pique Polos (₹849 se), Smart LED Flasks (₹699), aur custom welcome kits par special slab discounts dete hain. Free 3D logo mockup ke liye inquiry submit karein!`,
      quickActions: ["Place Custom Order 📝", "Chat on WhatsApp 💬", "View Shop 🛍️"],
      products: matchedProducts,
    };
  }

  if (lower.includes("delivery") || lower.includes("shipping") || lower.includes("kab milega") || lower.includes("kab aayega") || lower.includes("kitne din")) {
    return {
      reply: `Delivery metro cities me 2–4 business days aur rest of India me 4–6 days me hoti hai. ₹999+ orders par Free Shipping aur ₹2,000 tak Cash on Delivery (COD) available hai.`,
      quickActions: ["Track My Order 📦", "Gifts Under ₹500 🏷️", "Place Custom Order 📝"],
      products: matchedProducts,
    };
  }

  if (lower.includes("cod") || lower.includes("cash on delivery") || lower.includes("payment") || lower.includes("upi")) {
    return {
      reply: `Hum UPI (GPay, PhonePe, Paytm), Cards, NetBanking aur ₹2,000 tak Cash on Delivery (COD) accept karte hain. Har custom order par printing se pehle free 3D preview milta hai!`,
      quickActions: ["Suggest a Gift 🎁", "Place Custom Order 📝", "View Shop 🛍️"],
      products: matchedProducts,
    };
  }

  if (budget) {
    const namesSummary = matchedProducts.map((p) => `${p.name} (₹${p.price})`).join(", ");
    return {
      reply: `₹${budget} ke budget me hamare top personalized gifts: ${namesSummary}. Niche kisi bhi card par click karke free 3D customization options dekhein!`,
      quickActions: ["Anniversary Gift 💖", "Birthday Gift 🎂", "Place Custom Order 📝"],
      products: matchedProducts,
    };
  }

  if (lower.includes("mug") || lower.includes("cup") || lower.includes("coffee")) {
    return {
      reply: `Hamare Personalized Ceramic & Magic Heat-Reveal Mugs ₹449 se ₹599 me available hain — gift-boxed, dishwasher-safe print aur free 3D preview ke saath!`,
      quickActions: ["Gifts Under ₹500 🏷️", "Place Custom Order 📝", "View Shop 🛍️"],
      products: matchedProducts,
    };
  }

  if (lower.includes("t-shirt") || lower.includes("tshirt") || lower.includes("tee") || lower.includes("hoodie") || lower.includes("polo") || lower.includes("kapde")) {
    return {
      reply: `Custom Apparel me hamare paas 240 GSM Bio-Washed Tees (₹599 se), Honeycomb Collar Polos (₹849 se), aur 380 GSM Embroidered Hoodies (₹1,499) hain. Niche designs check karein!`,
      quickActions: ["Couple Gifts 💑", "Place Custom Order 📝", "View Shop 🛍️"],
      products: matchedProducts,
    };
  }

  if (lower.includes("frame") || lower.includes("spotify") || lower.includes("photo") || lower.includes("acrylic") || lower.includes("keychain")) {
    return {
      reply: `Memory Keepsakes me Scannable Spotify Acrylic Keychains (₹249) aur Floating Magnetic Acrylic Photo Blocks (₹799) sabse zyada pasand kiye jaate hain!`,
      quickActions: ["Anniversary Gift 💖", "Gifts Under ₹500 🏷️", "Place Custom Order 📝"],
      products: matchedProducts,
    };
  }

  if (
    lower.includes("suggest") ||
    lower.includes("gift") ||
    lower.includes("anniversary") ||
    lower.includes("birthday") ||
    lower.includes("couple") ||
    lower.includes("girlfriend") ||
    lower.includes("boyfriend") ||
    lower.includes("wife") ||
    lower.includes("husband") ||
    lower.includes("friend")
  ) {
    const namesSummary = matchedProducts.map((p) => `${p.name} (₹${p.price})`).join(", ");
    return {
      reply: `Aapke liye best curated gift picks: ${namesSummary}. Har gift par free 3D preview milta hai — niche card par tap karke personalize karein!`,
      quickActions: ["Gifts Under ₹500 🏷️", "Couple Gifts 💑", "Place Custom Order 📝"],
      products: matchedProducts,
    };
  }

  return {
    reply: `Namaste! Welcome to Rooh Vastr. Main aapka AI Gift Stylist hoon — occasion, budget (jaise "under 500") ya product likhein, main turant best gifts suggest karunga!`,
    quickActions: ["Suggest a Gift 🎁", "Gifts Under ₹500 🏷️", "Custom T-Shirts 👕", "Delivery & COD 🚚"],
    products: matchedProducts,
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const messages: ChatMessageInput[] = body.messages || [];
    const latestUserMsg = String(body.latestMessage || messages[messages.length - 1]?.text || "").trim();

    if (!latestUserMsg) {
      return NextResponse.json({
        success: false,
        error: "Message cannot be empty",
      });
    }

    const phoneMatch = latestUserMsg.match(/(?:(?:\+|0{0,2})91(\s*[- ]\s*)?|[0]?)?[6789]\d{9}/);
    const detectedPhone = phoneMatch ? phoneMatch[0].replace(/\D/g, "").slice(-10) : null;
    const relevantProducts = findRelevantProducts(latestUserMsg);

    if (geminiClient && process.env.GEMINI_API_KEY) {
      const productCatalogBrief = SEED_PRODUCTS.filter((p) => p.is_active !== false).map((p) => ({
        name: p.name,
        slug: p.slug,
        category: p.category_name,
        price: p.selling_price || p.sale_price || p.regular_price,
        occasions: p.occasions,
      }));

      const systemPrompt = `You are "Rooh Vastr AI Concierge", the warm, attentive AI shopping assistant for Rooh Vastr ("Wear Your Story. Gift Your Feelings.").
Catalog items:
${JSON.stringify(productCatalogBrief, null, 1)}

Policies:
- Shipping: 2-4 days metro cities, 4-6 days rest of India. Free shipping above ₹999.
- Customization: Free 3D preview on WhatsApp before printing begins.
- Payment: UPI, Cards, NetBanking, and Cash on Delivery (COD) up to ₹2,000.
- WhatsApp Desk: +91 96548 61504.

INSTRUCTIONS:
1. Keep replies crisp: strictly 2 to 3 concise sentences.
2. NO raw markdown asterisks (* or **). Write plain clean text.
3. Speak in warm Hinglish or English matching the user's language.
4. Only cite exact product names and ₹ prices from the catalog above. Product cards render automatically below your reply.
5. If phone number (${detectedPhone || "none"}) was shared, confirm our team will message on WhatsApp within 15 mins with a free 3D mockup.`;

      const chatHistoryFormatted = messages
        .slice(-4)
        .map((m) => `${m.sender === "user" ? "Customer" : "Rooh AI"}: ${m.text}`)
        .join("\n");
      const fullPrompt = `${systemPrompt}\n\nRecent Chat:\n${chatHistoryFormatted}\n\nCustomer: "${latestUserMsg}"\n\nReply (2-3 plain sentences, no asterisks):`;

      const modelCandidates = Array.from(
        new Set([process.env.GEMINI_MODEL || "gemini-2.5-flash", "gemini-2.5-flash"].filter(Boolean))
      );

      for (const modelName of modelCandidates) {
        try {
          const response = await geminiClient.models.generateContent({
            model: modelName,
            contents: fullPrompt,
          });

          const replyText = sanitizeReply(response.text || "");
          if (replyText) {
            return NextResponse.json({
              success: true,
              source: "gemini",
              reply: replyText,
              leadExtracted: detectedPhone ? { phone: detectedPhone } : undefined,
              products: relevantProducts,
              quickActions: detectedPhone
                ? ["Place Custom Order 📝", "View Shop 🛍️", "Chat on WhatsApp 💬"]
                : ["Gifts Under ₹500 🏷️", "Place Custom Order 📝", "Track My Order 📦", "Chat on WhatsApp 💬"],
            });
          }
        } catch (geminiErr) {
          console.warn(`Gemini chat fallback triggered (${modelName}):`, geminiErr);
        }
      }
    }

    const fallback = generateRuleBasedFallback(latestUserMsg);
    return NextResponse.json({
      success: true,
      source: "smart-rules",
      ...fallback,
    });
  } catch (error: unknown) {
    console.error("Chatbot API error:", error);
    return NextResponse.json(
      {
        success: true,
        reply: "Aapka message note kar liya hai! Niche diye products dekhein ya direct WhatsApp (+91 96548 61504) par connect karein.",
        quickActions: ["Chat on WhatsApp 💬", "Place Custom Order 📝", "View Shop 🛍️"],
        products: findRelevantProducts("suggest bestseller"),
      },
      { status: 200 }
    );
  }
}
