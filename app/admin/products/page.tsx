"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  SEED_PRODUCTS,
  SEED_CATEGORIES,
  getStoredProducts,
  saveStoredProducts,
  initialProducts,
} from "@/lib/data/store-data";
import { Product, MarketScope } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import {
  Package,
  Plus,
  Sparkles,
  Trash2,
  Edit2,
  Check,
  X,
  Search,
  RotateCcw,
  CheckCircle2,
  SlidersHorizontal,
  Globe,
  RefreshCw,
  Bot,
  Shirt,
} from "lucide-react";
import { BACKPRINT_TEE_PRODUCTS } from "@/lib/data/backprint-tees";
import ImageUploadField from "@/components/admin/ImageUploadField";
import TShirtMockupStudio, {
  MOCKUP_HANDOFF_KEY,
  MockupStudioOutput,
} from "@/components/admin/TShirtMockupStudio";

interface PresetTemplate {
  name: string;
  categoryName: string;
  price: string;
  type: "ready_made" | "custom_printing";
  material: string;
  image: string;
  description: string;
}

const DESIGN_PRESETS: { label: string; icon: string; template: PresetTemplate }[] = [
  {
    label: "Custom Graphic T-Shirt",
    icon: "👕",
    template: {
      name: "Vintage Cosmic Wave Bio-Washed T-Shirt",
      categoryName: "T-Shirts",
      price: "699",
      type: "custom_printing",
      material: "100% Bio-Washed Organic Cotton (240 GSM)",
      image: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&auto=format&fit=crop&q=80",
      description: "Drop-shoulder relaxed streetwear silhouette crafted with 240 GSM organic combed cotton. High-density screen printed cosmic artwork resistant to 50+ washes.",
    },
  },
  {
    label: "Executive Collar Polo",
    icon: "👔",
    template: {
      name: "Heritage Gold Crest Honeycomb Pique Polo",
      categoryName: "Collar T-Shirts",
      price: "899",
      type: "custom_printing",
      material: "100% Combed Pique Cotton (260 GSM Honeycomb)",
      image: "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=800&auto=format&fit=crop&q=80",
      description: "Smart-casual luxury tailored with double-combed honeycomb knit and stay-flat ribbed collars. Features bespoke 3D metallic gold crest embroidery on chest.",
    },
  },
  {
    label: "Constellation Magic Mug",
    icon: "☕",
    template: {
      name: "Midnight Constellation Heat Reveal Magic Mug",
      categoryName: "Mugs",
      price: "499",
      type: "custom_printing",
      material: "Thermo-Chromic Glazed Fine Ceramic (350ml)",
      image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=80",
      description: "Sleek matte black finish at room temperature. Pouring in hot coffee reveals your custom night sky star map, personalized photo, and couple date.",
    },
  },
  {
    label: "Spotify Acrylic Keychain",
    icon: "🔑",
    template: {
      name: "Scannable Spotify Waveform Optical Keychain",
      categoryName: "Keychains",
      price: "249",
      type: "custom_printing",
      material: "4mm High-Impact Cast Optical Acrylic & Steel Ring",
      image: "https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=800&auto=format&fit=crop&q=80",
      description: "Laser cut 4mm shatter-resistant cast optical acrylic with high-res album cover art and verified scannable Spotify code launching your special anthem.",
    },
  },
];

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [search, setSearch] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("all");
  const [selectedMarketFilter, setSelectedMarketFilter] = useState<"all" | MarketScope>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form State
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newRegularPrice, setNewRegularPrice] = useState("");
  const [newCategory, setNewCategory] = useState("T-Shirts");
  const [newType, setNewType] = useState<"ready_made" | "custom_printing" | "dropship">("custom_printing");
  const [newMaterial, setNewMaterial] = useState("100% Bio-Washed Combed Cotton");
  const [newImage, setNewImage] = useState("");
  const [extraImages, setExtraImages] = useState<string[]>([]);
  const [pendingAngleUrl, setPendingAngleUrl] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newStock, setNewStock] = useState("50");

  // Dropship Supplier & Margin State
  const [dropshipProvider, setDropshipProvider] = useState<"whatsapp_vendor" | "qikink" | "printrove" | "custom_api">("whatsapp_vendor");
  const [supplierName, setSupplierName] = useState("");
  const [supplierWhatsapp, setSupplierWhatsapp] = useState("");
  const [supplierSku, setSupplierSku] = useState("");
  const [supplierCost, setSupplierCost] = useState("");
  const [dropshipDispatchDays, setDropshipDispatchDays] = useState("3–5 Business Days");
  const [dropshipPrepaidOnly, setDropshipPrepaidOnly] = useState(true);
  const [marketScope, setMarketScope] = useState<MarketScope>("both");
  const [intlPriceUsd, setIntlPriceUsd] = useState("");

  // AI SEO & GEO State
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoKeywordsText, setSeoKeywordsText] = useState("");
  const [geoSummary, setGeoSummary] = useState("");
  const [geoRegionsText, setGeoRegionsText] = useState(
    "Pan-India, Delhi NCR, Mumbai, Bengaluru, Jaipur"
  );
  const [geoFaqs, setGeoFaqs] = useState<Array<{ question: string; answer: string }>>([]);
  const [isGeneratingSeoGeo, setIsGeneratingSeoGeo] = useState(false);
  const [seoGeoError, setSeoGeoError] = useState<string | null>(null);
  const [showSeoGeoPanel, setShowSeoGeoPanel] = useState(true);

  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [showMockupStudioModal, setShowMockupStudioModal] = useState(false);

  // Initialize and synchronize with localStorage
  useEffect(() => {
    const syncTimer = setTimeout(() => {
      setProducts(getStoredProducts());
      try {
        const pendingRaw = sessionStorage.getItem(MOCKUP_HANDOFF_KEY);
        if (pendingRaw) {
          sessionStorage.removeItem(MOCKUP_HANDOFF_KEY);
          const pending = JSON.parse(pendingRaw) as MockupStudioOutput;
          if (pending.frontUrl || pending.backUrl) {
            setEditingProductId(null);
            setNewName("");
            setNewPrice("799");
            setNewCategory(SEED_CATEGORIES[0]?.name || "T-Shirts");
            setNewType("custom_printing");
            setNewMaterial("100% Bio-Washed Combed Cotton (240 GSM)");
            setNewImage(pending.frontUrl || pending.backUrl || "");
            setExtraImages(
              pending.frontUrl && pending.backUrl ? [pending.backUrl] : []
            );
            setNewDescription(
              "Custom front & back printed apparel crafted from high-resolution Rooh Vastr Mockup Studio artwork."
            );
            setNewStock("50");
            setMarketScope("both");
            setIntlPriceUsd("");
            setIsModalOpen(true);
            setToastMessage("Front & Back Mockup Studio images loaded into new product!");
            setTimeout(() => setToastMessage(null), 3500);
          }
        }
      } catch {
        // Ignore invalid handoff payload
      }
    }, 0);

    const handleSync = () => {
      setProducts(getStoredProducts());
    };

    window.addEventListener("rooh_products_updated", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      clearTimeout(syncTimer);
      window.removeEventListener("rooh_products_updated", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const persistProducts = (updated: Product[]) => {
    setProducts(updated);
    saveStoredProducts(updated);
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.category_name && p.category_name.toLowerCase().includes(search.toLowerCase())) ||
      (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()));

    const matchesCat =
      selectedCategoryFilter === "all" ||
      (p.category_name && p.category_name.toLowerCase() === selectedCategoryFilter.toLowerCase()) ||
      (p.category_id && p.category_id.toLowerCase().includes(selectedCategoryFilter.toLowerCase()));

    const prodMarket: MarketScope = p.market_scope || "both";
    const matchesMarket =
      selectedMarketFilter === "all" || prodMarket === selectedMarketFilter;

    return matchesSearch && matchesCat && matchesMarket;
  });

  const handleChangeMarketScope = (id: string, nextScope: MarketScope) => {
    const updated = products.map((p) =>
      p.id === id ? { ...p, market_scope: nextScope } : p
    );
    persistProducts(updated);
    showToast(
      `Market visibility set to ${
        nextScope === "india"
          ? "India Only (National)"
          : nextScope === "international"
          ? "International Only (Global)"
          : "Both India & International"
      }.`
    );
  };

  const openAddModal = () => {
    setEditingProductId(null);
    setNewName("");
    setNewPrice("699");
    setNewCategory(SEED_CATEGORIES[0]?.name || "T-Shirts");
    setNewType("custom_printing");
    setNewMaterial("100% Bio-Washed Combed Cotton (240 GSM)");
    setNewImage("https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&auto=format&fit=crop&q=80");
    setExtraImages([]);
    setPendingAngleUrl("");
    setNewDescription("Premium customized design with high-definition digital printing and bespoke text detailing.");
    setNewStock("50");
    setDropshipProvider("whatsapp_vendor");
    setSupplierName("");
    setSupplierWhatsapp("");
    setSupplierSku("");
    setSupplierCost("");
    setDropshipDispatchDays("3–5 Business Days");
    setDropshipPrepaidOnly(true);
    setMarketScope("both");
    setIntlPriceUsd("");
    setSeoTitle("");
    setSeoDescription("");
    setSeoKeywordsText("");
    setGeoSummary("");
    setGeoRegionsText("Pan-India, Delhi NCR, Mumbai, Bengaluru, Jaipur");
    setGeoFaqs([]);
    setSeoGeoError(null);
    setShowSeoGeoPanel(true);
    setIsModalOpen(true);
  };

  const applyPreset = (preset: PresetTemplate) => {
    setNewName(preset.name);
    setNewCategory(preset.categoryName);
    setNewPrice(preset.price);
    setNewType(preset.type);
    setNewMaterial(preset.material);
    setNewImage(preset.image);
    setExtraImages([]);
    setPendingAngleUrl("");
    setNewDescription(preset.description);
    setNewStock("45");
  };

  const openEditModal = (p: Product) => {
    setEditingProductId(p.id);
    setNewName(p.name);
    setNewPrice(String(p.selling_price || p.regular_price || 0));
    setNewRegularPrice(String(p.regular_price || p.compare_at_price || p.selling_price || 0));
    setNewCategory(p.category_name || "T-Shirts");
    setNewType(
      p.product_type === "dropship"
        ? "dropship"
        : p.product_type === "ready_made"
        ? "ready_made"
        : "custom_printing"
    );
    setDropshipProvider(p.dropship_provider || "whatsapp_vendor");
    setSupplierName(p.supplier_name || "");
    setSupplierWhatsapp(p.supplier_whatsapp || "");
    setSupplierSku(p.supplier_sku || "");
    setSupplierCost(p.supplier_cost ? String(p.supplier_cost) : "");
    setDropshipDispatchDays(p.dropship_dispatch_days || "3–5 Business Days");
    setDropshipPrepaidOnly(p.dropship_prepaid_only !== false);
    setMarketScope(p.market_scope || "both");
    setIntlPriceUsd(p.international_price_usd ? String(p.international_price_usd) : "");
    setNewMaterial(p.material || "High Quality Fabric / Composite");
    const primaryUrl =
      p.primary_image ||
      (typeof p.images?.[0] === "string" ? p.images[0] : p.images?.[0]?.image_url) ||
      "";
    setNewImage(primaryUrl);
    const otherUrls = (p.images || [])
      .map((img) => (typeof img === "string" ? img : img.image_url))
      .filter((url) => Boolean(url) && url !== primaryUrl);
    setExtraImages(Array.from(new Set(otherUrls)));
    setPendingAngleUrl("");
    setNewDescription(p.description || p.short_description || "");
    setNewStock(String(p.stock_quantity ?? 50));
    setSeoTitle(p.seo_title || "");
    setSeoDescription(p.seo_description || "");
    setSeoKeywordsText(Array.isArray(p.seo_keywords) ? p.seo_keywords.join(", ") : "");
    setGeoSummary(p.geo_summary || "");
    setGeoRegionsText(
      Array.isArray(p.geo_regions) && p.geo_regions.length > 0
        ? p.geo_regions.join(", ")
        : "Pan-India, Delhi NCR, Mumbai, Bengaluru, Jaipur"
    );
    setGeoFaqs(Array.isArray(p.geo_faqs) ? p.geo_faqs : []);
    setSeoGeoError(null);
    setShowSeoGeoPanel(true);
    setIsModalOpen(true);
  };

  const handleGenerateAiSeoGeo = async () => {
    if (!newName.trim()) {
      setSeoGeoError("Pehle Product Title enter karein taaki AI SEO & GEO generate ho sake.");
      return;
    }

    setIsGeneratingSeoGeo(true);
    setSeoGeoError(null);
    setShowSeoGeoPanel(true);

    try {
      const res = await fetch("/api/ai/product-seo-geo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          category: newCategory,
          price: Number(newPrice) || 699,
          productType: newType,
          material: newMaterial,
          description: newDescription,
          targetLocations: geoRegionsText,
        }),
      });

      const payload = await res.json();
      if (!res.ok || !payload.success || !payload.data) {
        setSeoGeoError(payload.error || "Failed to generate AI SEO & GEO fields.");
        return;
      }

      const d = payload.data;
      setSeoTitle(d.seo_title || "");
      setSeoDescription(d.seo_description || "");
      setSeoKeywordsText(Array.isArray(d.seo_keywords) ? d.seo_keywords.join(", ") : "");
      setGeoSummary(d.geo_summary || "");
      if (Array.isArray(d.geo_regions) && d.geo_regions.length > 0) {
        setGeoRegionsText(d.geo_regions.join(", "));
      }
      setGeoFaqs(Array.isArray(d.geo_faqs) ? d.geo_faqs : []);
      if (d.enhanced_description && newDescription.trim().length < 25) {
        setNewDescription(d.enhanced_description);
      }
      showToast("AI SEO & GEO metadata generated!");
    } catch {
      setSeoGeoError("Network error while calling AI SEO & GEO generator.");
    } finally {
      setIsGeneratingSeoGeo(false);
    }
  };

  const handleToggleActive = (id: string) => {
    const updated = products.map((p) => (p.id === id ? { ...p, is_active: !p.is_active } : p));
    persistProducts(updated);
    showToast("Product visibility status toggled.");
  };

  const handleToggleFeatured = (id: string) => {
    const updated = products.map((p) => (p.id === id ? { ...p, is_featured: !p.is_featured } : p));
    persistProducts(updated);
    showToast("Product featured badge updated.");
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to remove this product from the storefront catalog?")) {
      const updated = products.filter((p) => p.id !== id);
      persistProducts(updated);
      showToast("Product removed successfully.");
    }
  };

  const handleDeleteAllProducts = () => {
    if (
      products.length > 0 &&
      confirm(
        `Are you sure you want to delete ALL ${products.length} products? Your catalog will remain empty until you add new products or reset to defaults.`
      )
    ) {
      persistProducts([]);
      showToast("All products deleted permanently.");
    }
  };

  const handleResetToDefaults = () => {
    if (
      confirm(
        `Are you sure you want to restore all ${initialProducts.length} curated Rooh Vastr products (including the 36 Back-Print Oversized Tees with 7 colors + SEO/GEO, Polos, Mugs & Gifts)? Any custom products created locally will be replaced.`
      )
    ) {
      persistProducts(initialProducts);
      showToast(`Catalog restored to ${initialProducts.length} Rooh Vastr products!`);
    }
  };

  const handleLoadBackprintTees = () => {
    const existingIds = new Set(products.map((p) => p.id));
    const missing = BACKPRINT_TEE_PRODUCTS.filter((p) => !existingIds.has(p.id));
    const bpById = new Map(BACKPRINT_TEE_PRODUCTS.map((p) => [p.id, p]));
    const updated = [
      ...missing,
      ...products.map((p) => (bpById.has(p.id) ? bpById.get(p.id)! : p)),
    ];
    persistProducts(updated);
    showToast(`Synced ${BACKPRINT_TEE_PRODUCTS.length} Back-Print Tees (7 colors + SEO & GEO) into Admin Catalog!`);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();

    const matchingCategory = SEED_CATEGORIES.find(
      (c) => c.name.toLowerCase() === newCategory.toLowerCase()
    );
    const catId = matchingCategory ? matchingCategory.id : `cat-${newCategory.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

    const parsedKeywords = seoKeywordsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedRegions = geoRegionsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanedFaqs = geoFaqs
      .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
      .filter((f) => f.question && f.answer);

    if (editingProductId) {
      const updated = products.map((p) => {
        if (p.id !== editingProductId) return p;
        const photoUrl =
          newImage ||
          p.primary_image ||
          "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80";
        const allImageUrls = Array.from(
          new Set([photoUrl, ...extraImages.map((u) => u.trim()).filter(Boolean)])
        );

        return {
          ...p,
          name: newName,
          category_id: catId,
          category_name: newCategory,
          selling_price: Number(newPrice),
          sale_price: Number(newPrice),
          regular_price:
            Number(newRegularPrice) > Number(newPrice)
              ? Number(newRegularPrice)
              : Number(newPrice),
          compare_at_price:
            Number(newRegularPrice) > Number(newPrice)
              ? Number(newRegularPrice)
              : Number(newPrice),
          product_type: newType,
          is_customizable: newType === "custom_printing",
          allow_customization: newType === "custom_printing",
          material: newMaterial,
          description: newDescription,
          short_description: newDescription.slice(0, 120),
          stock_quantity: Number(newStock) || 50,
          dropship_provider: newType === "dropship" ? dropshipProvider : undefined,
          supplier_name: newType === "dropship" ? supplierName.trim() || undefined : undefined,
          supplier_whatsapp:
            newType === "dropship"
              ? supplierWhatsapp.replace(/[^\d]/g, "").slice(-10) || undefined
              : undefined,
          supplier_sku: newType === "dropship" ? supplierSku.trim() || undefined : undefined,
          supplier_cost:
            newType === "dropship" && Number(supplierCost) > 0
              ? Number(supplierCost)
              : undefined,
          dropship_dispatch_days:
            newType === "dropship" ? dropshipDispatchDays.trim() || "3–5 Business Days" : undefined,
          dropship_prepaid_only: newType === "dropship" ? dropshipPrepaidOnly : undefined,
          market_scope: marketScope,
          international_price_usd:
            Number(intlPriceUsd) > 0 ? Number(intlPriceUsd) : undefined,
          seo_title: seoTitle.trim() || undefined,
          seo_description: seoDescription.trim() || undefined,
          seo_keywords: parsedKeywords.length > 0 ? parsedKeywords : undefined,
          geo_summary: geoSummary.trim() || undefined,
          geo_regions: parsedRegions.length > 0 ? parsedRegions : undefined,
          geo_faqs: cleanedFaqs.length > 0 ? cleanedFaqs : undefined,
          primary_image: photoUrl,
          images: allImageUrls.map((url, idx) => ({
            id: `img-${Date.now()}-${idx}`,
            product_id: p.id,
            image_url: url,
            alt_text: idx === 0 ? newName : `${newName} — Angle ${idx + 1}`,
            display_order: idx + 1,
            is_primary: idx === 0,
          })),
        };
      });

      persistProducts(updated);
      setIsModalOpen(false);
      setEditingProductId(null);
      showToast("Product updated successfully.");
      return;
    }

    // Creating brand new product
    const newId = `prod-admin-${Date.now()}`;
    const cleanSlug = `${newName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`;
    const photoUrl =
      newImage || "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80";
    const allImageUrls = Array.from(
      new Set([photoUrl, ...extraImages.map((u) => u.trim()).filter(Boolean)])
    );

    const created: Product = {
      id: newId,
      name: newName,
      slug: cleanSlug,
      sku: `RV-${newCategory.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      category_id: catId,
      category_name: newCategory,
      short_description: newDescription.slice(0, 120),
      description: newDescription,
      regular_price:
        Number(newRegularPrice) > Number(newPrice)
          ? Number(newRegularPrice)
          : Math.round(Number(newPrice) * 1.5),
      sale_price: Number(newPrice),
      selling_price: Number(newPrice),
      compare_at_price:
        Number(newRegularPrice) > Number(newPrice)
          ? Number(newRegularPrice)
          : Math.round(Number(newPrice) * 1.5),
      product_type: newType,
      is_customizable: newType === "custom_printing",
      allow_customization: newType === "custom_printing",
      material: newMaterial,
      stock_quantity: Number(newStock) || 50,
      dropship_provider: newType === "dropship" ? dropshipProvider : undefined,
      supplier_name: newType === "dropship" ? supplierName.trim() || undefined : undefined,
      supplier_whatsapp:
        newType === "dropship"
          ? supplierWhatsapp.replace(/[^\d]/g, "").slice(-10) || undefined
          : undefined,
      supplier_sku: newType === "dropship" ? supplierSku.trim() || undefined : undefined,
      supplier_cost:
        newType === "dropship" && Number(supplierCost) > 0
          ? Number(supplierCost)
          : undefined,
      dropship_dispatch_days:
        newType === "dropship" ? dropshipDispatchDays.trim() || "3–5 Business Days" : undefined,
      dropship_prepaid_only: newType === "dropship" ? dropshipPrepaidOnly : undefined,
      market_scope: marketScope,
      international_price_usd:
        Number(intlPriceUsd) > 0 ? Number(intlPriceUsd) : undefined,
      is_active: true,
      is_featured: true,
      is_bestseller: false,
      return_eligible: true,
      occasions: ["Birthday", "Anniversary", "Just Because"],
      recipients: ["For Him", "For Her", "For Friends"],
      seo_title: seoTitle.trim() || undefined,
      seo_description: seoDescription.trim() || undefined,
      seo_keywords: parsedKeywords.length > 0 ? parsedKeywords : undefined,
      geo_summary: geoSummary.trim() || undefined,
      geo_regions: parsedRegions.length > 0 ? parsedRegions : undefined,
      geo_faqs: cleanedFaqs.length > 0 ? cleanedFaqs : undefined,
      primary_image: photoUrl,
      images: allImageUrls.map((url, idx) => ({
        id: `img-${Date.now()}-${idx}`,
        product_id: newId,
        image_url: url,
        alt_text: idx === 0 ? newName : `${newName} — Angle ${idx + 1}`,
        display_order: idx + 1,
        is_primary: idx === 0,
      })),
      available_sizes: newCategory.toLowerCase().includes("t-shirt") || newCategory.toLowerCase().includes("hoodie")
        ? ["S", "M", "L", "XL", "XXL"]
        : undefined,
    };

    persistProducts([created, ...products]);
    setIsModalOpen(false);
    showToast(`Published "${created.name}" to the storefront!`);
  };

  return (
    <div className="space-y-8">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#6D1835] text-[#FAF7F2] px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {toastMessage}
        </div>
      )}

      {/* Header & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-[#6D1835] tracking-widest">
            Storefront Catalog Manager
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#242124]">
            Manage Products ({products.length})
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Create, curate, and customize products. Changes sync live across the shop and homepage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {products.length > 0 && (
            <button
              type="button"
              onClick={handleDeleteAllProducts}
              className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-2xl transition-all flex items-center gap-1.5 cursor-pointer"
              title="Remove all products from catalog"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete All
            </button>
          )}

          <button
            type="button"
            onClick={handleResetToDefaults}
            className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold rounded-2xl transition-all flex items-center gap-1.5 cursor-pointer"
            title={`Restore full catalog (${initialProducts.length} products)`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-stone-500" /> Restore Full Catalog ({initialProducts.length})
          </button>

          <button
            type="button"
            onClick={() => {
              openAddModal();
              setShowMockupStudioModal(true);
            }}
            className="px-4 py-2.5 bg-amber-50 hover:bg-amber-100 text-[#6D1835] border border-[#6D1835]/25 text-xs font-bold rounded-2xl transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Shirt className="w-4 h-4" /> Mockup Studio
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="px-5 py-2.5 bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold rounded-2xl shadow-sm transition-all flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add New Product
          </button>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 bg-white p-3 rounded-2xl border border-stone-200/80 shadow-xs flex items-center gap-3">
          <Search className="w-4 h-4 text-stone-400 ml-1" />
          <input
            type="text"
            placeholder="Search by title, SKU (e.g. RV-COL), or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs text-[#242124] focus:outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="text-stone-400 hover:text-stone-700 text-xs px-2"
            >
              Clear
            </button>
          )}
        </div>

        <div className="md:col-span-3 bg-white p-3 rounded-2xl border border-stone-200/80 shadow-xs flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-stone-400 ml-1" />
          <select
            value={selectedCategoryFilter}
            onChange={(e) => setSelectedCategoryFilter(e.target.value)}
            className="w-full text-xs text-[#242124] focus:outline-none bg-transparent"
          >
            <option value="all">All Categories ({products.length})</option>
            {SEED_CATEGORIES.map((c) => {
              const count = products.filter(
                (p) =>
                  p.category_name?.toLowerCase() === c.name.toLowerCase() ||
                  p.category_id?.toLowerCase() === c.id.toLowerCase()
              ).length;
              return (
                <option key={c.id} value={c.name}>
                  {c.name} ({count})
                </option>
              );
            })}
          </select>
        </div>

        <div className="md:col-span-3 bg-white p-3 rounded-2xl border border-stone-200/80 shadow-xs flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#6D1835] ml-1 shrink-0" />
          <select
            value={selectedMarketFilter}
            onChange={(e) => setSelectedMarketFilter(e.target.value as "all" | MarketScope)}
            className="w-full text-xs font-semibold text-[#242124] focus:outline-none bg-transparent"
          >
            <option value="all">All Geo-Markets</option>
            <option value="india">🇮🇳 India Only (National)</option>
            <option value="international">🌍 International Only</option>
            <option value="both">🌐 Both India &amp; Global</option>
          </select>
        </div>
      </div>

      {/* Products Table Card */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF7F2] text-stone-600 uppercase tracking-wider text-[10px] font-bold border-b border-stone-200">
              <tr>
                <th className="py-4 px-6">Product</th>
                <th className="py-4 px-4">Category</th>
                <th className="py-4 px-4">Fulfillment Type</th>
                <th className="py-4 px-4">Geo-Market</th>
                <th className="py-4 px-4">Price</th>
                <th className="py-4 px-4 text-center">Featured</th>
                <th className="py-4 px-4 text-center">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-stone-400 space-y-3">
                    <Package className="w-8 h-8 mx-auto opacity-40" />
                    <div>No products found matching your filter criteria.</div>
                    {products.length === 0 && (
                      <div className="flex flex-wrap justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleLoadBackprintTees}
                          className="px-4 py-2 rounded-xl bg-[#6D1835] text-white text-xs font-bold hover:bg-[#521026] cursor-pointer"
                        >
                          Sync 36 Back-Print Tees (7 Colors + SEO/GEO)
                        </button>
                        <button
                          type="button"
                          onClick={handleResetToDefaults}
                          className="px-4 py-2 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold hover:bg-stone-200 cursor-pointer"
                        >
                          Restore Full Catalog ({initialProducts.length})
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const img = p.primary_image || p.images?.[0]?.image_url || "/placeholder.jpg";
                  return (
                    <tr key={p.id} className="hover:bg-stone-50/70 transition-colors">
                      {/* Image & Title */}
                      <td className="py-4 px-6 flex items-center gap-3">
                        <div className="relative w-12 h-14 rounded-xl overflow-hidden bg-stone-100 flex-shrink-0 border border-stone-200">
                          <Image src={img} alt={p.name} fill className="object-cover" />
                        </div>
                        <div>
                          <p className="font-bold text-[#242124] line-clamp-1 max-w-xs">{p.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-stone-400 font-mono">{p.sku}</span>
                            <span className="text-[10px] text-stone-400">•</span>
                            <span className="text-[10px] text-stone-400">Stock: {p.stock_quantity ?? 50}</span>
                            {(p.seo_title || p.geo_summary) && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-bold">
                                SEO+GEO
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-4 px-4 text-stone-600 font-medium">
                        <span className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] text-[#6D1835] font-semibold text-[11px] border border-stone-200/60">
                          {p.category_name || "Apparel"}
                        </span>
                      </td>

                      {/* Type Badge */}
                      <td className="py-4 px-4">
                        {p.product_type === "dropship" ? (
                          <div className="space-y-1">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1 w-fit">
                              Dropship Partner
                            </span>
                            {typeof p.supplier_cost === "number" && p.supplier_cost > 0 && (
                              <span className="text-[10px] font-bold text-emerald-700 block">
                                Margin: {formatPrice((p.selling_price || p.regular_price) - p.supplier_cost)}
                              </span>
                            )}
                          </div>
                        ) : p.is_customizable ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#6D1835]/10 text-[#6D1835] border border-[#6D1835]/20 flex items-center gap-1 w-fit">
                            <Sparkles className="w-2.5 h-2.5" /> Bespoke POD
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-700 w-fit">
                            Ready to Wear
                          </span>
                        )}
                      </td>

                      {/* Geo-Market 1-Click Switcher */}
                      <td className="py-4 px-4">
                        <select
                          value={p.market_scope || "both"}
                          onChange={(e) =>
                            handleChangeMarketScope(p.id, e.target.value as MarketScope)
                          }
                          aria-label={`Geo market for ${p.name}`}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer focus:outline-none ${
                            p.market_scope === "india"
                              ? "bg-orange-50 text-orange-800 border-orange-200"
                              : p.market_scope === "international"
                              ? "bg-sky-50 text-sky-800 border-sky-200"
                              : "bg-stone-50 text-stone-700 border-stone-200"
                          }`}
                        >
                          <option value="both">🌐 Both</option>
                          <option value="india">🇮🇳 India Only</option>
                          <option value="international">🌍 Intl Only</option>
                        </select>
                      </td>

                      {/* Price */}
                      <td className="py-4 px-4 font-bold text-[#242124]">
                        {formatPrice(p.selling_price || p.regular_price)}
                        {p.regular_price && p.regular_price > (p.selling_price || 0) && (
                          <span className="ml-1.5 text-[10px] font-normal text-stone-400 line-through">
                            ₹{p.regular_price}
                          </span>
                        )}
                      </td>

                      {/* Featured toggle */}
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(p.id)}
                          className={`w-6 h-6 rounded-lg inline-flex items-center justify-center transition-colors ${
                            p.is_featured
                              ? "bg-amber-400 text-amber-950 font-bold"
                              : "bg-stone-100 text-stone-300 hover:bg-stone-200"
                          }`}
                          title="Toggle Featured"
                        >
                          ★
                        </button>
                      </td>

                      {/* Active toggle */}
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(p.id)}
                          className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all ${
                            p.is_active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-stone-200 text-stone-500"
                          }`}
                          title="Click to toggle Active/Draft"
                        >
                          {p.is_active ? "Active" : "Draft"}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-[#6D1835] hover:bg-stone-100 transition-colors"
                            title="Edit product details"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p.id)}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-stone-200 max-h-[90vh] overflow-y-auto my-8">
            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#242124]">
                  {editingProductId ? "Edit Catalog Product" : "Create New Catalog Product"}
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Design fresh items for T-Shirts, Collar Polos, Mugs, Keychains & Gifts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Presets Bar (Shown on Add) */}
            {!editingProductId && (
              <div className="bg-[#FAF7F2] p-3.5 rounded-2xl border border-stone-200/80">
                <span className="text-[11px] font-bold text-[#6D1835] uppercase tracking-wider block mb-2">
                  ⚡ 1-Click Design Presets (Autofills details for quick creation)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {DESIGN_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyPreset(preset.template)}
                      className="px-2.5 py-2 bg-white hover:bg-[#6D1835] hover:text-white text-[#242124] rounded-xl border border-stone-200 text-[11px] font-semibold text-left transition-all flex items-center gap-1.5 shadow-2xs group"
                    >
                      <span className="text-base group-hover:scale-110 transition-transform">
                        {preset.icon}
                      </span>
                      <span className="truncate">{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Signature Jaipur Handblock Cotton Polo"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="699"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    MRP / Cut Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="1299"
                    value={newRegularPrice}
                    onChange={(e) => setNewRegularPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  >
                    {SEED_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Stock Inventory *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Fulfillment Workflow *
                  </label>
                  <select
                    value={newType}
                    onChange={(e) =>
                      setNewType(
                        e.target.value as "ready_made" | "custom_printing" | "dropship"
                      )
                    }
                    className="w-full px-3 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  >
                    <option value="custom_printing">Bespoke Custom POD (Photo/Text Proof)</option>
                    <option value="ready_made">Ready-to-Wear (In-House Stock)</option>
                    <option value="dropship">Dropship Vendor / External POD Partner</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Fabric / Material Specifications
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 260 GSM Honeycomb Pique Cotton"
                    value={newMaterial}
                    onChange={(e) => setNewMaterial(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  />
                </div>
              </div>

              {/* Dropship Supplier & Profit Margin Panel */}
              {newType === "dropship" && (
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-indigo-950">
                        Dropship Supplier &amp; Margin Setup (Blind Shipping)
                      </div>
                      <p className="text-[11px] text-indigo-800/80">
                        Customer checkout ke baad vendor WhatsApp par blind dispatch slip (bina aapka selling price) automatically chali jayegi.
                      </p>
                    </div>
                    {Number(newPrice) > 0 && Number(supplierCost) > 0 && (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                        Profit: ₹{Math.round(Number(newPrice) - Number(supplierCost))} (
                        {Math.round(
                          ((Number(newPrice) - Number(supplierCost)) / Number(newPrice)) * 100
                        )}
                        %)
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Fulfillment Partner Mode
                      </label>
                      <select
                        value={dropshipProvider}
                        onChange={(e) =>
                          setDropshipProvider(
                            e.target.value as
                              | "whatsapp_vendor"
                              | "qikink"
                              | "printrove"
                              | "custom_api"
                          )
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs"
                      >
                        <option value="whatsapp_vendor">WhatsApp Vendor (Direct)</option>
                        <option value="qikink">Qikink POD API</option>
                        <option value="printrove">Printrove POD API</option>
                        <option value="custom_api">Custom Supplier API</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Supplier / Vendor Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Surat Print Hub"
                        value={supplierName}
                        onChange={(e) => setSupplierName(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Vendor WhatsApp # (10-digit)
                      </label>
                      <input
                        type="text"
                        maxLength={10}
                        placeholder="e.g. 98110XXXXX"
                        value={supplierWhatsapp}
                        onChange={(e) =>
                          setSupplierWhatsapp(e.target.value.replace(/[^\d]/g, "").slice(0, 10))
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Supplier SKU / Ref Code
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. SUP-HOOD-BLK-01"
                        value={supplierSku}
                        onChange={(e) => setSupplierSku(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Supplier Cost Price (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder="e.g. 420"
                        value={supplierCost}
                        onChange={(e) => setSupplierCost(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-bold text-[#6D1835]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Dispatch / Delivery ETA
                      </label>
                      <input
                        type="text"
                        placeholder="3–5 Business Days"
                        value={dropshipDispatchDays}
                        onChange={(e) => setDropshipDispatchDays(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-semibold text-indigo-950 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={dropshipPrepaidOnly}
                      onChange={(e) => setDropshipPrepaidOnly(e.target.checked)}
                      className="w-4 h-4 accent-[#6D1835]"
                    />
                    <span>Prepaid Only (Disable COD for this item to prevent RTO shipping loss)</span>
                  </label>
                </div>
              )}

              {/* Geo-Market Visibility (National India vs International Global) */}
              <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-sky-950 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-sky-700" />
                      <span>Geo-Market Visibility (National India vs International)</span>
                    </div>
                    <p className="text-[11px] text-sky-800/80 mt-0.5">
                      Chunein ki yeh product sirf Indian visitors (`🇮🇳`) ko dikhe, sirf International visitors (`🌍`) ko dikhe, ya dono ko.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      Target Market Scope *
                    </label>
                    <select
                      value={marketScope}
                      onChange={(e) => setMarketScope(e.target.value as MarketScope)}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-semibold"
                    >
                      <option value="both">🌐 Both India &amp; International Visitors</option>
                      <option value="india">🇮🇳 India Only (National Store — e.g. DeoDap)</option>
                      <option value="international">🌍 International Only (Global Store — USD)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      International Price (USD $) — Optional
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={marketScope === "india"}
                      placeholder={
                        Number(newPrice) > 0
                          ? `Auto ~$${Math.max(1, Math.round(Number(newPrice) / 84))} USD`
                          : "Auto converted from INR"
                      }
                      value={intlPriceUsd}
                      onChange={(e) => setIntlPriceUsd(e.target.value)}
                      className="w-full px-3 py-2 bg-white disabled:bg-stone-100 border border-stone-300 rounded-xl text-xs font-bold text-sky-900"
                    />
                  </div>
                </div>
              </div>

              {/* Mockup Studio Quick Launcher */}
              <div className="rounded-2xl border border-[#6D1835]/25 bg-gradient-to-r from-[#6D1835]/5 to-amber-50/70 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#6D1835] text-white flex items-center justify-center shrink-0">
                    <Shirt className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#242124]">
                      T-Shirt Mockup &amp; Auto-Design Studio
                    </div>
                    <p className="text-[11px] text-stone-600">
                      Blank mockup par design upload karein — Front chest &amp; Back print automatic set hote hain, drag/resize karke seedhe product mein lagayein.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMockupStudioModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-[#6D1835] hover:bg-[#521026] text-white text-[11px] font-bold shadow-xs cursor-pointer"
                >
                  Open Mockup Studio
                </button>
              </div>

              <ImageUploadField
                label="Primary Product Image (Front View)"
                value={newImage}
                onChange={setNewImage}
                folder="products"
                aspectRatio="square"
                hint="Upload directly from device, or paste a high-resolution Unsplash/CDN link."
              />

              {/* Multi-Angle Gallery Photos Section */}
              <div className="rounded-2xl border border-stone-200 bg-[#FAF7F2]/80 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#242124]">
                      Additional Angle Photos ({extraImages.length} added)
                    </div>
                    <p className="text-[11px] text-stone-500">
                      Add back, side, close-up fabric, or lifestyle angles so shoppers can switch views &amp; use the magnifying glass.
                    </p>
                  </div>
                </div>

                {extraImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {extraImages.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative rounded-xl overflow-hidden border border-stone-200 bg-white group"
                      >
                        <div className="aspect-square relative bg-stone-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={url}
                            alt={`Angle ${idx + 2}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold">
                            Angle {idx + 2}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1 p-1.5 bg-white border-t border-stone-100">
                          <button
                            type="button"
                            onClick={() => {
                              const oldPrimary = newImage;
                              setNewImage(url);
                              setExtraImages((prev) =>
                                prev.map((item, i) => (i === idx ? oldPrimary : item)).filter(Boolean)
                              );
                            }}
                            className="text-[10px] font-bold text-[#6D1835] hover:underline px-1 cursor-pointer"
                          >
                            Make Main
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExtraImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Remove angle ${idx + 2}`}
                            className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <ImageUploadField
                  label="Add Another Angle Photo (Upload or Paste URL)"
                  value={pendingAngleUrl}
                  onChange={(url) => {
                    const clean = url.trim();
                    if (!clean) {
                      setPendingAngleUrl("");
                      return;
                    }
                    if (clean !== newImage && !extraImages.includes(clean)) {
                      setExtraImages((prev) => [...prev, clean]);
                      showToast("Added angle photo to gallery!");
                    }
                    setPendingAngleUrl("");
                  }}
                  folder="products"
                  aspectRatio="square"
                  hint="Each uploaded file or pasted URL is automatically added as a new product angle."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Product Story & Emotion Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe the craft, design aesthetic, occasion suitability..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                />
              </div>

              {/* AI SEO & GEO Optimization Panel */}
              <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/60 to-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#6D1835]">
                      <Globe className="w-4 h-4 text-amber-600" />
                      AI SEO &amp; GEO Optimizer (Google + ChatGPT / Perplexity / Local India)
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Generate search meta tags, regional delivery targets, AI citation summary, and FAQ schema automatically.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleGenerateAiSeoGeo}
                      disabled={isGeneratingSeoGeo}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-[#6D1835] hover:opacity-95 text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isGeneratingSeoGeo ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" /> Generate AI SEO &amp; GEO
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSeoGeoPanel((v) => !v)}
                      className="px-2.5 py-2 rounded-xl bg-white border border-stone-200 text-[11px] font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
                    >
                      {showSeoGeoPanel ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {seoGeoError && (
                  <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
                    {seoGeoError}
                  </p>
                )}

                {showSeoGeoPanel && (
                  <div className="space-y-3 pt-2 border-t border-amber-200/70">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-[11px] font-bold text-stone-700 mb-1">
                          <span>SEO Meta Title</span>
                          <span className="text-stone-400 font-normal">{seoTitle.length}/60</span>
                        </div>
                        <input
                          type="text"
                          value={seoTitle}
                          onChange={(e) => setSeoTitle(e.target.value)}
                          placeholder="e.g. Custom Printed Cotton Tee | Rooh Vastr India"
                          className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          Target GEO Regions (Cities / States)
                        </label>
                        <input
                          type="text"
                          value={geoRegionsText}
                          onChange={(e) => setGeoRegionsText(e.target.value)}
                          placeholder="Pan-India, Delhi NCR, Mumbai, Bengaluru, Jaipur"
                          className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-stone-700 mb-1">
                        <span>SEO Meta Description</span>
                        <span className="text-stone-400 font-normal">{seoDescription.length}/160</span>
                      </div>
                      <textarea
                        rows={2}
                        value={seoDescription}
                        onChange={(e) => setSeoDescription(e.target.value)}
                        placeholder="Compelling Google snippet with price, material, and India shipping..."
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        SEO &amp; Local GEO Keywords (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={seoKeywordsText}
                        onChange={(e) => setSeoKeywordsText(e.target.value)}
                        placeholder="custom t-shirts india, personalized gift delhi, 240 gsm cotton tee"
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-stone-700 mb-1 flex items-center gap-1">
                        <Bot className="w-3.5 h-3.5 text-[#6D1835]" />
                        GEO AI Citation Summary (For ChatGPT, Perplexity, Gemini &amp; AI Overviews)
                      </label>
                      <textarea
                        rows={2}
                        value={geoSummary}
                        onChange={(e) => setGeoSummary(e.target.value)}
                        placeholder="Factual entity-rich summary citing Rooh Vastr, material, INR price, 3D preview & delivery regions..."
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                      />
                    </div>

                    {/* Editable GEO Q&A Pairs */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-stone-700">
                          GEO FAQ Schema Q&amp;A ({geoFaqs.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setGeoFaqs([...geoFaqs, { question: "", answer: "" }])
                          }
                          className="text-[11px] font-semibold text-[#6D1835] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Add Q&amp;A
                        </button>
                      </div>

                      {geoFaqs.map((faq, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-white border border-stone-200 space-y-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={faq.question}
                              onChange={(e) =>
                                setGeoFaqs(
                                  geoFaqs.map((item, i) =>
                                    i === idx ? { ...item, question: e.target.value } : item
                                  )
                                )
                              }
                              placeholder={`Question ${idx + 1}...`}
                              className="flex-1 px-2.5 py-1.5 bg-[#FAF7F2] border border-stone-200 rounded-lg text-[11px] font-semibold"
                            />
                            <button
                              type="button"
                              onClick={() => setGeoFaqs(geoFaqs.filter((_, i) => i !== idx))}
                              className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                              title="Remove FAQ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={faq.answer}
                            onChange={(e) =>
                              setGeoFaqs(
                                geoFaqs.map((item, i) =>
                                  i === idx ? { ...item, answer: e.target.value } : item
                                )
                              )
                            }
                            placeholder="Direct factual answer..."
                            className="w-full px-2.5 py-1.5 bg-[#FAF7F2] border border-stone-200 rounded-lg text-[11px]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="submit"
                  className="flex-1 py-3 px-4 bg-[#6D1835] hover:bg-[#521327] text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  {editingProductId ? "Save Changes" : "Publish to Catalog"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="py-3 px-4 border border-stone-300 text-stone-700 font-bold text-xs rounded-xl hover:bg-stone-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Embedded Mockup Studio Overlay Modal */}
      {showMockupStudioModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[60] flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl shadow-2xl">
            <TShirtMockupStudio
              mode="modal"
              onClose={() => setShowMockupStudioModal(false)}
              onApplyToProduct={({ frontUrl, backUrl }) => {
                if (frontUrl) {
                  setNewImage(frontUrl);
                }
                if (backUrl) {
                  setExtraImages((prev) =>
                    prev.includes(backUrl) ? prev : [...prev, backUrl]
                  );
                }
                setShowMockupStudioModal(false);
                showToast("Front & Back Mockup images product gallery mein set ho gayi!");
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
