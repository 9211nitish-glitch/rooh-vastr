export interface FabricColourOption {
  name: string;
  hex: string;
}

export interface FabricCatalogueItem {
  id: string;
  name: string;
  category: "t-shirt" | "polo" | "waffle" | "shirt" | "hoodie";
  gsm: string;
  fabricQuality: string;
  finish?: string;
  colours: FabricColourOption[];
  sizes: string[];
  wholesalePriceInr?: number;
  samplePriceInr?: number;
  moq?: string;
  notes?: string;
}

export interface SizeChartRow {
  size: string;
  chest: string;
  length: string;
  shoulder?: string;
  sleeve?: string;
}

/**
 * Colour-wise fabric, GSM, sizing & pricing catalogue
 * extracted from Goyal Traders 6.0 Catalogue PDF.
 */
export const FABRIC_CATALOGUE: FabricCatalogueItem[] = [
  {
    id: "french-terry-240",
    name: "French Terry Oversized T-Shirt",
    category: "t-shirt",
    gsm: "240 GSM",
    fabricQuality: "French Terry (100% Bio Wash)",
    finish: "100% Bio Wash",
    colours: [
      { name: "Black", hex: "#141414" },
      { name: "White", hex: "#F7F7F5" },
      { name: "Red", hex: "#B91C1C" },
      { name: "Navy Blue", hex: "#1B2A4A" },
      { name: "Lavender", hex: "#B89AD0" },
      { name: "Off White", hex: "#F2EBDD" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    wholesalePriceInr: 190,
    samplePriceInr: 280,
    moq: "20 Pieces",
    notes: "Wholesale rate ₹190/pc + GST. Sample ₹280/pc (Free Delivery).",
  },
  {
    id: "cotton-malai-190",
    name: "Premium Cotton Malai Oversized T-Shirt",
    category: "t-shirt",
    gsm: "190 GSM",
    fabricQuality: "Premium Cotton Malai",
    colours: [
      { name: "Red", hex: "#B91C1C" },
      { name: "White", hex: "#F7F7F5" },
      { name: "Lavender", hex: "#9E8499" },
      { name: "Black", hex: "#141414" },
      { name: "Off-White", hex: "#EFE4CF" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    wholesalePriceInr: 130,
    samplePriceInr: 225,
    moq: "20 Pieces",
    notes: "Wholesale rate ₹130/pc + GST. Sample ₹225/pc (Free Delivery).",
  },
  {
    id: "honeycomb-matty-polo-180",
    name: "HoneyComb Matty Polo T-Shirt",
    category: "polo",
    gsm: "180 GSM",
    fabricQuality: "HoneyComb Matty Polo",
    colours: [
      { name: "Navy Blue", hex: "#1E2942" },
      { name: "Maroon", hex: "#6B1D24" },
      { name: "Orange", hex: "#EA580C" },
      { name: "Black", hex: "#141414" },
      { name: "White", hex: "#F8F8F8" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    wholesalePriceInr: 125,
    samplePriceInr: 225,
    moq: "20 Pieces",
    notes: "Wholesale rate ₹125/pc + GST. Sample ₹225/pc (Free Delivery).",
  },
  {
    id: "recycled-cotton-180",
    name: "Recycle Cotton Oversized T-Shirt",
    category: "t-shirt",
    gsm: "180 GSM",
    fabricQuality: "Recycled Cotton",
    colours: [{ name: "Black", hex: "#141414" }],
    sizes: ["S", "M", "L", "XL", "XXL"],
    wholesalePriceInr: 95,
    samplePriceInr: 200,
    moq: "20 Pieces",
    notes: "Wholesale rate ₹95/pc + GST. Sample ₹200/pc (Free Delivery).",
  },
  {
    id: "boxy-waffle-240",
    name: "Cotton Full Sleeves Boxy Fit Waffle",
    category: "waffle",
    gsm: "240 GSM",
    fabricQuality: "100% Cotton Waffle Knit",
    colours: [
      { name: "Black", hex: "#141414" },
      { name: "White", hex: "#F8F8F8" },
      { name: "Off-White", hex: "#F2EADF" },
      { name: "Coca", hex: "#4E342E" },
    ],
    sizes: ["M", "L", "XL"],
    wholesalePriceInr: 220,
    samplePriceInr: 350,
    moq: "30 Pieces",
    notes: "Wholesale rate ₹220/pc + GST. Sample ₹350/pc (Free Delivery).",
  },
  {
    id: "double-laffer-shirt",
    name: "Double Laffer Full Sleeves Shirt",
    category: "shirt",
    gsm: "Standard Shirt Weight",
    fabricQuality: "Double Laffer",
    colours: [
      { name: "Pink", hex: "#E58B9D" },
      { name: "Blue", hex: "#6CA6CD" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    wholesalePriceInr: 145,
    samplePriceInr: 245,
    moq: "30 Pieces",
    notes: "Striped full sleeves shirt. Wholesale ₹145/pc + GST. Sample ₹245/pc (Free Delivery).",
  },
  {
    id: "both-side-laffer-shirt",
    name: "Full Sleeves Shirt Both Side Laffer",
    category: "shirt",
    gsm: "Standard Shirt Weight",
    fabricQuality: "Both Side Laffer (Assorted Checks)",
    colours: [
      { name: "Assorted Check", hex: "#8B959E" },
    ],
    sizes: ["S", "M", "L", "XL"],
    wholesalePriceInr: 140,
    samplePriceInr: 250,
    moq: "Set wise S, M, L, XL (48 Pieces)",
    notes: "Wholesale rate ₹140/pc + GST. Sample ₹250/pc (Free Delivery).",
  },
];

export const MEN_SIZE_CHART: SizeChartRow[] = [
  { size: "XS", chest: "34", length: "26" },
  { size: "S", chest: "36", length: "26.5" },
  { size: "M", chest: "38", length: "27.5" },
  { size: "L", chest: "40", length: "28.5" },
  { size: "XL", chest: "42", length: "29.5" },
  { size: "XXL", chest: "44", length: "30" },
];

export const WAFFLE_SIZE_CHART: SizeChartRow[] = [
  { size: "M", chest: "46", length: "26.5" },
  { size: "L", chest: "48", length: "27.5" },
  { size: "XL", chest: "50", length: "28.5" },
];

export const OVERSIZED_TSHIRT_SIZE_CHART: SizeChartRow[] = [
  { size: "S", chest: "42", length: "26", shoulder: "19", sleeve: "8" },
  { size: "M", chest: "44", length: "27", shoulder: "19.5", sleeve: "9" },
  { size: "L", chest: "46", length: "28", shoulder: "20", sleeve: "10" },
  { size: "XL", chest: "48", length: "29", shoulder: "20.5", sleeve: "11" },
  { size: "XXL", chest: "50", length: "30", shoulder: "21", sleeve: "12" },
];
