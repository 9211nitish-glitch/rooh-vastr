export interface FabricColourOption {
  name: string;
  hex: string;
}

export interface FabricCatalogueItem {
  id: string;
  name: string;
  category: "t-shirt" | "polo" | "waffle" | "shirt" | "hoodie" | "sweater";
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
 * extracted from Goyal Traders Catalogue 9.1 PDF.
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
      { name: "Red", hex: "#B91C1C" },
      { name: "Black", hex: "#141414" },
      { name: "Brown", hex: "#7C4A33" },
      { name: "Navy Blue", hex: "#1B2A4A" },
      { name: "White", hex: "#F7F7F5" },
      { name: "Lavender", hex: "#B89AD0" },
      { name: "Army Green", hex: "#556B2F" },
      { name: "Off White", hex: "#F2EBDD" },
      { name: "Beige", hex: "#C2A681" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    wholesalePriceInr: 200,
    samplePriceInr: 300,
    moq: "20 Pieces",
    notes: "Bulk rate ₹200/pc + GST. Sample ₹300/pc (Free Delivery).",
  },
  {
    id: "cotton-terry-lycra-260",
    name: "Cotton Terry Lycra Oversized T-Shirt",
    category: "t-shirt",
    gsm: "260 GSM",
    fabricQuality: "Cotton Terry Lycra (Double Stitching)",
    finish: "Double Stitching",
    colours: [
      { name: "Black", hex: "#141414" },
      { name: "White", hex: "#F7F7F5" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    wholesalePriceInr: 285,
    samplePriceInr: 350,
    moq: "20 Pieces",
    notes: "Bulk rate ₹285/pc + GST. Sample ₹350/pc (Free Delivery).",
  },
  {
    id: "fake-cotton-190",
    name: "Fake Cotton Oversized T-Shirt",
    category: "t-shirt",
    gsm: "190 GSM",
    fabricQuality: "Fake Cotton",
    colours: [
      { name: "Red", hex: "#B91C1C" },
      { name: "White", hex: "#F7F7F5" },
      { name: "Black", hex: "#141414" },
      { name: "Off-White", hex: "#EFE4CF" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    wholesalePriceInr: 140,
    samplePriceInr: 250,
    moq: "20 Pieces",
    notes: "Bulk rate ₹140/pc + GST. Sample ₹250/pc (Free Delivery).",
  },
  {
    id: "recycled-cotton-180",
    name: "Recycle Cotton Oversized T-Shirt",
    category: "t-shirt",
    gsm: "180 GSM",
    fabricQuality: "Recycled Cotton",
    colours: [
      { name: "Black", hex: "#141414" },
      { name: "Navy Blue", hex: "#1B2A4A" },
      { name: "Grey", hex: "#9CA3AF" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    wholesalePriceInr: 95,
    samplePriceInr: 200,
    moq: "20 Pieces",
    notes: "Bulk rate ₹95/pc + GST. Sample ₹200/pc (Free Delivery).",
  },
  {
    id: "recycled-cotton-180-full-sleeve",
    name: "Recycle Cotton Oversized Full Sleeves T-Shirt",
    category: "t-shirt",
    gsm: "180 GSM",
    fabricQuality: "Recycled Cotton (Full Sleeves)",
    colours: [
      { name: "Black", hex: "#141414" },
      { name: "Navy Blue", hex: "#1B2A4A" },
      { name: "Grey", hex: "#9CA3AF" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    wholesalePriceInr: 120,
    samplePriceInr: 250,
    moq: "20 Pieces",
    notes: "Bulk rate ₹120/pc + GST. Sample ₹250/pc (Free Delivery).",
  },
  {
    id: "boxy-waffle-260",
    name: "Cotton Full Sleeves Boxy Fit Waffle",
    category: "waffle",
    gsm: "260 GSM",
    fabricQuality: "100% Cotton Waffle Knit",
    colours: [
      { name: "Black", hex: "#141414" },
      { name: "White", hex: "#F8F8F8" },
      { name: "Off-White", hex: "#F2EADF" },
      { name: "Brown", hex: "#7A5442" },
    ],
    sizes: ["M", "L", "XL"],
    wholesalePriceInr: 240,
    samplePriceInr: 350,
    moq: "30 Pieces",
    notes: "Bulk rate ₹240/pc + GST. Sample ₹350/pc (Free Delivery).",
  },
  {
    id: "krara-full-sleeve-220",
    name: "Krara Oversized Full Sleeves T-Shirt",
    category: "t-shirt",
    gsm: "220 GSM",
    fabricQuality: "Krara Textured Knit",
    colours: [
      { name: "Wine", hex: "#5A1F2B" },
      { name: "Lavender", hex: "#B185DB" },
      { name: "Coffee", hex: "#4E342E" },
      { name: "Beige", hex: "#C2B299" },
      { name: "White", hex: "#F8F8F8" },
      { name: "Olive", hex: "#3F4A32" },
    ],
    sizes: ["M", "L", "XL"],
    wholesalePriceInr: 145,
    samplePriceInr: 250,
    moq: "30 Pieces",
    notes: "Bulk rate ₹145/pc + GST. Sample ₹250/pc (Free Delivery).",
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
    notes: "Bulk rate ₹125/pc + GST. Sample ₹225/pc (Free Delivery).",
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
    notes: "Striped full sleeves shirt. Bulk ₹145/pc + GST. Sample ₹245/pc (Free Delivery).",
  },
  {
    id: "cotton-hoodie-320",
    name: "320 GSM Cotton Black Hoodie",
    category: "hoodie",
    gsm: "320 GSM",
    fabricQuality: "Heavyweight 100% Cotton Fleece",
    colours: [{ name: "Black", hex: "#141414" }],
    sizes: ["M", "L", "XL", "XXL"],
    wholesalePriceInr: 295,
    samplePriceInr: 400,
    moq: "15 Pieces",
    notes: "Bulk rate ₹295/pc + GST. Sample ₹400/pc (Free Delivery).",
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
