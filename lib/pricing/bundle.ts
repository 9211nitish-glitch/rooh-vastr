export interface BundleTier {
  minQty: number;
  discountPercent: number;
  label: string;
}

export const BUNDLE_TIERS: BundleTier[] = [
  { minQty: 5, discountPercent: 20, label: "Mega Gift Bundle (5+ items)" },
  { minQty: 3, discountPercent: 15, label: "Celebration Bundle (3+ items)" },
  { minQty: 2, discountPercent: 10, label: "Duo Gift Bundle (2+ items)" },
];

export interface BundlePricingSummary {
  totalQty: number;
  rawSubtotal: number;
  bundlePercent: number;
  bundleLabel: string | null;
  bundleDiscount: number;
  discountedSubtotal: number;
  nextTierQty: number | null;
  nextTierPercent: number | null;
  itemsNeededForNextTier: number;
}

export function calculateBundlePricing(
  items: Array<{ unit_price: number; quantity: number }>
): BundlePricingSummary {
  const totalQty = items.reduce((sum, item) => sum + Math.max(0, item.quantity || 0), 0);
  const rawSubtotal = items.reduce(
    (sum, item) => sum + Math.max(0, Number(item.unit_price || 0)) * Math.max(0, item.quantity || 0),
    0
  );

  const matchedTier = BUNDLE_TIERS.find((tier) => totalQty >= tier.minQty) || null;
  const bundlePercent = matchedTier ? matchedTier.discountPercent : 0;
  const bundleLabel = matchedTier ? matchedTier.label : null;
  const bundleDiscount =
    bundlePercent > 0 ? Math.round((rawSubtotal * bundlePercent) / 100) : 0;
  const discountedSubtotal = Math.max(0, rawSubtotal - bundleDiscount);

  const ascendingTiers = [...BUNDLE_TIERS].sort((a, b) => a.minQty - b.minQty);
  const nextTier = ascendingTiers.find((tier) => totalQty < tier.minQty) || null;

  return {
    totalQty,
    rawSubtotal,
    bundlePercent,
    bundleLabel,
    bundleDiscount,
    discountedSubtotal,
    nextTierQty: nextTier ? nextTier.minQty : null,
    nextTierPercent: nextTier ? nextTier.discountPercent : null,
    itemsNeededForNextTier: nextTier ? Math.max(0, nextTier.minQty - totalQty) : 0,
  };
}

export interface ProductBundleOption {
  qty: number;
  title: string;
  discountPercent: number;
  regularTotal: number;
  bundleTotal: number;
  perUnitEffective: number;
  savings: number;
}

export function getSingleVsBundleOptions(unitPrice: number): ProductBundleOption[] {
  const safePrice = Math.max(0, Number(unitPrice || 0));
  const specs = [
    { qty: 1, title: "Single Piece", discountPercent: 0 },
    { qty: 2, title: "Bundle of 2", discountPercent: 10 },
    { qty: 3, title: "Bundle of 3", discountPercent: 15 },
    { qty: 5, title: "Bundle of 5", discountPercent: 20 },
  ];

  return specs.map((spec) => {
    const regularTotal = safePrice * spec.qty;
    const savings =
      spec.discountPercent > 0
        ? Math.round((regularTotal * spec.discountPercent) / 100)
        : 0;
    const bundleTotal = Math.max(0, regularTotal - savings);
    const perUnitEffective = Math.round(bundleTotal / spec.qty);

    return {
      qty: spec.qty,
      title: spec.title,
      discountPercent: spec.discountPercent,
      regularTotal,
      bundleTotal,
      perUnitEffective,
      savings,
    };
  });
}
