import { NextResponse } from "next/server";
import { getAIGiftRecommendations, GiftFinderInput } from "@/lib/gemini";
import { SEED_PRODUCTS } from "@/lib/data/store-data";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const recipient = String(body.recipient || body.relationship || "Friend");
    const occasion = String(body.occasion || "Birthday");
    const budget = body.budget ? Number(body.budget) : undefined;
    const preferences = String(body.preferences || body.notes || "").trim();

    const catalogItems = SEED_PRODUCTS.filter((p) => p.is_active !== false).map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.selling_price || p.sale_price || p.regular_price,
      description: p.short_description || p.description,
      category_name: p.category_name,
      primary_image: p.primary_image || p.images?.[0]?.image_url,
      occasions: p.occasions,
      recipients: p.recipients,
      is_bestseller: p.is_bestseller,
    }));

    const input: GiftFinderInput = {
      recipient,
      occasion,
      budget,
      preferences: preferences || undefined,
      availableProducts: catalogItems,
    };

    const result = await getAIGiftRecommendations(input);

    return NextResponse.json({
      success: true,
      recommendation: result.recommendation,
      products: result.matchedProducts,
      source: result.source,
    });
  } catch (error: unknown) {
    console.error("AI gift recommendation error:", error);
    const fallbackProducts = SEED_PRODUCTS.slice(0, 3).map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.selling_price || p.regular_price,
      category_name: p.category_name,
      primary_image: p.primary_image || p.images?.[0]?.image_url,
      reason: "Customer-favorite personalized keepsake from Rooh Vastr.",
    }));

    return NextResponse.json(
      {
        success: true,
        source: "emergency-fallback",
        recommendation:
          "Here are our bestselling personalized gifts from Rooh Vastr that make unforgettable keepsakes:",
        products: fallbackProducts,
      },
      { status: 200 }
    );
  }
}
