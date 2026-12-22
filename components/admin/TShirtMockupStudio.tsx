"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Shirt,
  Upload,
  RotateCcw,
  Download,
  CheckCircle2,
  Move,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Sliders,
  Sparkles,
  Copy,
  Save,
  Eye,
  EyeOff,
  Trash2,
  Layers,
  Crosshair,
  Loader2,
  PackagePlus,
} from "lucide-react";
import {
  TEE_MOCKUP_PRESETS,
  TEE_DESIGN_LIBRARY,
  TeeMockupPreset,
} from "@/lib/data/backprint-tees";

export type MockupSide = "front" | "back";

export interface PrintZone {
  id: string;
  label: string;
  xPct: number; // Center X % (0-100)
  yPct: number; // Center Y % (0-100)
  widthPct: number; // Zone width % (5-85)
  heightPct: number; // Zone height % (5-85)
}

export interface DesignPlacement {
  designUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  xPct: number; // Center X %
  yPct: number; // Center Y %
  scalePct: number; // Relative to zone base fit (100 = fills zone keeping aspect ratio)
  rotationDeg: number;
  opacityPct: number;
  blendMode: "source-over" | "multiply" | "screen";
}

export interface SideStudioState {
  mockupUrl: string;
  shirtTint: string;
  presetZoneId: string;
  zone: PrintZone;
  design: DesignPlacement | null;
}

export interface MockupStudioOutput {
  frontUrl?: string;
  backUrl?: string;
}

interface TShirtMockupStudioProps {
  mode?: "standalone" | "modal";
  onApplyToProduct?: (output: MockupStudioOutput) => void;
  onCreateProduct?: (output: MockupStudioOutput) => void;
  onClose?: () => void;
}

export const MOCKUP_HANDOFF_KEY = "rooh_pending_mockup_product_v1";
const TEMPLATE_STORAGE_KEY = "rooh_admin_mockup_template_v1";

const SHIRT_COLORS = [
  { name: "Crisp White", hex: "#F7F6F2", stroke: "#D6D3CE", shadow: "#E6E3DD" },
  { name: "Jet Black", hex: "#1F2024", stroke: "#0F1012", shadow: "#2D2F36" },
  { name: "Warm Sand", hex: "#E2D4C0", stroke: "#C4B39B", shadow: "#D1C1AA" },
  { name: "Rooh Burgundy", hex: "#5C1629", stroke: "#3D0D1A", shadow: "#701C33" },
  { name: "Sage Olive", hex: "#6E7B68", stroke: "#525D4D", shadow: "#7E8C78" },
];

const FRONT_ZONE_PRESETS: PrintZone[] = [
  {
    id: "front-center",
    label: "Front Center Chest (Default)",
    xPct: 50,
    yPct: 39,
    widthPct: 26,
    heightPct: 31,
  },
  {
    id: "front-pocket",
    label: "Left Chest Pocket Crest",
    xPct: 58.5,
    yPct: 33,
    widthPct: 11,
    heightPct: 11,
  },
  {
    id: "front-full",
    label: "Oversized Full Front",
    xPct: 50,
    yPct: 43,
    widthPct: 34,
    heightPct: 42,
  },
];

const BACK_ZONE_PRESETS: PrintZone[] = [
  {
    id: "back-full",
    label: "Back Full Print (Default)",
    xPct: 50,
    yPct: 45,
    widthPct: 31,
    heightPct: 38,
  },
  {
    id: "back-upper",
    label: "Upper Back / Neck Logo",
    xPct: 50,
    yPct: 34,
    widthPct: 24,
    heightPct: 18,
  },
  {
    id: "back-jumbo",
    label: "Jumbo Streetwear Back",
    xPct: 50,
    yPct: 47,
    widthPct: 35,
    heightPct: 44,
  },
];

function buildDefaultTShirtSvgDataUrl(
  side: MockupSide,
  fillHex: string,
  strokeHex: string,
  shadowHex: string
): string {
  const collarMarkup =
    side === "front"
      ? `<path d="M 380 148 Q 500 228 620 148" fill="none" stroke="${strokeHex}" stroke-width="6" />
         <path d="M 392 146 Q 500 202 608 146 Q 500 170 392 146 Z" fill="${shadowHex}" opacity="0.65" />`
      : `<path d="M 384 148 Q 500 176 616 148" fill="none" stroke="${strokeHex}" stroke-width="6" />
         <path d="M 394 148 Q 500 165 606 148" fill="none" stroke="${shadowHex}" stroke-width="8" opacity="0.7" />`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000">
    <defs>
      <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#F5F2EC"/>
        <stop offset="100%" stop-color="#EAE5DC"/>
      </linearGradient>
      <filter id="dropShadow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="#1E1B18" flood-opacity="0.14"/>
      </filter>
    </defs>
    <rect width="1000" height="1000" fill="url(#bgGrad)"/>
    <g filter="url(#dropShadow)">
      <path d="M 382 146
               L 262 184
               L 112 318
               L 216 424
               L 292 346
               L 292 868
               Q 500 882 708 868
               L 708 346
               L 784 424
               L 888 318
               L 738 184
               L 618 146
               Q 500 198 382 146 Z"
            fill="${fillHex}" stroke="${strokeHex}" stroke-width="4" stroke-linejoin="round"/>
      ${collarMarkup}
      <line x1="292" y1="846" x2="708" y2="846" stroke="${strokeHex}" stroke-width="2" stroke-dasharray="6 5" opacity="0.45"/>
      <line x1="168" y1="364" x2="255" y2="280" stroke="${strokeHex}" stroke-width="2" opacity="0.35"/>
      <line x1="832" y1="364" x2="745" y2="280" stroke="${strokeHex}" stroke-width="2" opacity="0.35"/>
    </g>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function getColorMeta(hex: string) {
  return SHIRT_COLORS.find((c) => c.hex === hex) || SHIRT_COLORS[0];
}

function createInitialSideState(side: MockupSide): SideStudioState {
  const defaultPreset = TEE_MOCKUP_PRESETS[0];
  const defaultZone = side === "front" ? FRONT_ZONE_PRESETS[0] : BACK_ZONE_PRESETS[0];
  return {
    mockupUrl: defaultPreset
      ? side === "front"
        ? defaultPreset.frontUrl
        : defaultPreset.backUrl
      : buildDefaultTShirtSvgDataUrl(
          side,
          SHIRT_COLORS[0].hex,
          SHIRT_COLORS[0].stroke,
          SHIRT_COLORS[0].shadow
        ),
    shirtTint: defaultPreset?.swatchHex || SHIRT_COLORS[0].hex,
    presetZoneId: defaultZone.id,
    zone: { ...defaultZone },
    design: null,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read file."));
      }
    };
    reader.onerror = () => reject(new Error("File reading failed."));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:") && !src.startsWith("/")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image load failed or blocked by CORS."));
    img.src = src;
  });
}

/**
 * Computes rendered design box in percentage coordinates [0..100] of the square canvas
 */
function getDesignRenderRectPct(design: DesignPlacement, zone: PrintZone) {
  const aspect =
    design.naturalWidth > 0 && design.naturalHeight > 0
      ? design.naturalWidth / design.naturalHeight
      : 1;

  // Base fit inside assigned Front/Back print zone preserving natural aspect ratio
  let baseW = zone.widthPct;
  let baseH = baseW / aspect;
  if (baseH > zone.heightPct) {
    baseH = zone.heightPct;
    baseW = baseH * aspect;
  }

  const factor = design.scalePct / 100;
  return {
    widthPct: baseW * factor,
    heightPct: baseH * factor,
  };
}

export default function TShirtMockupStudio({
  mode = "standalone",
  onApplyToProduct,
  onCreateProduct,
  onClose,
}: TShirtMockupStudioProps) {
  const [activeSide, setActiveSide] = useState<MockupSide>("back");
  const [sides, setSides] = useState<Record<MockupSide, SideStudioState>>({
    front: createInitialSideState("front"),
    back: createInitialSideState("back"),
  });
  const [showDesignLibrary, setShowDesignLibrary] = useState(true);

  const [showPrintZoneGuide, setShowPrintZoneGuide] = useState(true);
  const [editingZoneBounds, setEditingZoneBounds] = useState(false);
  const [externalMockupUrl, setExternalMockupUrl] = useState("");
  const [externalDesignUrl, setExternalDesignUrl] = useState("");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [isCompositing, setIsCompositing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const mockupFileInputRef = useRef<HTMLInputElement>(null);
  const designFileInputRef = useRef<HTMLInputElement>(null);
  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    startXPct: number;
    startYPct: number;
  } | null>(null);

  // Load saved admin mockup template (custom base mockups + assigned print zones) once mounted
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(TEMPLATE_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<
          Record<
            MockupSide,
            {
              mockupUrl?: string;
              shirtTint?: string;
              presetZoneId?: string;
              zone?: PrintZone;
            }
          >
        >;
        setSides((prev) => ({
          front: {
            ...prev.front,
            mockupUrl: parsed.front?.mockupUrl || prev.front.mockupUrl,
            shirtTint: parsed.front?.shirtTint || prev.front.shirtTint,
            presetZoneId: parsed.front?.presetZoneId || prev.front.presetZoneId,
            zone: parsed.front?.zone ? { ...parsed.front.zone } : prev.front.zone,
          },
          back: {
            ...prev.back,
            mockupUrl: parsed.back?.mockupUrl || prev.back.mockupUrl,
            shirtTint: parsed.back?.shirtTint || prev.back.shirtTint,
            presetZoneId: parsed.back?.presetZoneId || prev.back.presetZoneId,
            zone: parsed.back?.zone ? { ...parsed.back.zone } : prev.back.zone,
          },
        }));
      } catch {
        // Ignore malformed template
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const flashStatus = useCallback((msg: string) => {
    setErrorNotice(null);
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 3500);
  }, []);

  const flashError = useCallback((msg: string) => {
    setStatusNotice(null);
    setErrorNotice(msg);
    setTimeout(() => setErrorNotice(null), 4500);
  }, []);

  const currentSideState = sides[activeSide];
  const zonePresets = activeSide === "front" ? FRONT_ZONE_PRESETS : BACK_ZONE_PRESETS;

  const updateActiveSide = useCallback(
    (updater: (prev: SideStudioState) => SideStudioState) => {
      setSides((prev) => ({
        ...prev,
        [activeSide]: updater(prev[activeSide]),
      }));
    },
    [activeSide]
  );

  const handleShirtTintSelect = (hex: string) => {
    const color = getColorMeta(hex);
    updateActiveSide((prev) => ({
      ...prev,
      shirtTint: color.hex,
      mockupUrl: buildDefaultTShirtSvgDataUrl(
        activeSide,
        color.hex,
        color.stroke,
        color.shadow
      ),
    }));
    flashStatus(`${activeSide === "front" ? "Front" : "Back"} tee color switched to ${color.name}.`);
  };

  const handleSelectPhotoPreset = (preset: TeeMockupPreset) => {
    setSides((prev) => ({
      front: {
        ...prev.front,
        shirtTint: preset.swatchHex,
        mockupUrl: preset.frontUrl,
      },
      back: {
        ...prev.back,
        shirtTint: preset.swatchHex,
        mockupUrl: preset.backUrl,
      },
    }));
    flashStatus(`Loaded "${preset.name}" Front (Blank) + Back mockups!`);
  };

  const handleMockupFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      flashError("Kripya valid JPG, PNG ya WebP T-shirt mockup photo chunein.");
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      updateActiveSide((prev) => ({
        ...prev,
        mockupUrl: dataUrl,
      }));
      flashStatus(
        `${activeSide === "front" ? "Front" : "Back"} T-shirt mockup uploaded & assigned zone ready!`
      );
    } catch {
      flashError("Mockup image read karne mein error aayi.");
    }
  };

  const applyDesignSource = async (sideTarget: MockupSide, src: string) => {
    try {
      const img = await loadHtmlImage(src);
      setSides((prev) => {
        const targetState = prev[sideTarget];
        return {
          ...prev,
          [sideTarget]: {
            ...targetState,
            design: {
              designUrl: src,
              naturalWidth: img.naturalWidth || 800,
              naturalHeight: img.naturalHeight || 800,
              xPct: targetState.zone.xPct,
              yPct: targetState.zone.yPct,
              scalePct: 100,
              rotationDeg: 0,
              opacityPct: 100,
              blendMode: "source-over",
            },
          },
        };
      });
      flashStatus(
        `Design auto-set inside ${sideTarget === "front" ? "Front" : "Back"} assigned zone (${sides[sideTarget].zone.label})!`
      );
    } catch {
      flashError(
        "Design image load nahi ho paayi. Device se direct PNG/JPG upload karna best rehta hai."
      );
    }
  };

  const handleDesignFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      flashError("Kripya valid PNG, JPG ya WebP design file chunein.");
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await applyDesignSource(activeSide, dataUrl);
    } catch {
      flashError("Design file read nahi ho saki.");
    }
  };

  const handleCopyFrontDesignToBack = () => {
    const frontDesign = sides.front.design;
    if (!frontDesign) {
      flashError("Pehle Front side par koi design upload karein.");
      return;
    }
    setSides((prev) => ({
      ...prev,
      back: {
        ...prev.back,
        design: {
          ...frontDesign,
          // Auto-reposition & reset scale to Back's assigned print zone!
          xPct: prev.back.zone.xPct,
          yPct: prev.back.zone.yPct,
          scalePct: 100,
          rotationDeg: 0,
        },
      },
    }));
    setActiveSide("back");
    flashStatus("Front design Back view par Back ke assigned print size mein auto-set ho gaya!");
  };

  const handleSelectZonePreset = (preset: PrintZone) => {
    updateActiveSide((prev) => ({
      ...prev,
      presetZoneId: preset.id,
      zone: { ...preset },
      design: prev.design
        ? {
            ...prev.design,
            xPct: preset.xPct,
            yPct: preset.yPct,
            scalePct: 100,
            rotationDeg: 0,
          }
        : null,
    }));
    flashStatus(`Print zone assigned: ${preset.label}`);
  };

  const handleResetDesignToZone = () => {
    if (!currentSideState.design) return;
    updateActiveSide((prev) => ({
      ...prev,
      design: prev.design
        ? {
            ...prev.design,
            xPct: prev.zone.xPct,
            yPct: prev.zone.yPct,
            scalePct: 100,
            rotationDeg: 0,
            opacityPct: 100,
          }
        : null,
    }));
    flashStatus("Design wapas assigned zone ke size aur center par reset ho gaya.");
  };

  const handleSaveTemplateDefaults = () => {
    try {
      const payload = {
        front: {
          mockupUrl: sides.front.mockupUrl,
          shirtTint: sides.front.shirtTint,
          presetZoneId: sides.front.presetZoneId,
          zone: sides.front.zone,
        },
        back: {
          mockupUrl: sides.back.mockupUrl,
          shirtTint: sides.back.shirtTint,
          presetZoneId: sides.back.presetZoneId,
          zone: sides.back.zone,
        },
      };
      localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(payload));
      flashStatus("Front & Back mockups aur assigned print sizes default template ke roop mein save ho gaye!");
    } catch {
      flashError("Template localStorage limit cross kar gaya (chhoti mockup image try karein).");
    }
  };

  // Drag design directly on live canvas stage
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!currentSideState.design || !stageRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragOriginRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startXPct: currentSideState.design.xPct,
      startYPct: currentSideState.design.yPct,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxPct = ((e.clientX - dragOriginRef.current.pointerX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragOriginRef.current.pointerY) / rect.height) * 100;

    const nextX = Math.max(5, Math.min(95, Number((dragOriginRef.current.startXPct + dxPct).toFixed(1))));
    const nextY = Math.max(5, Math.min(95, Number((dragOriginRef.current.startYPct + dyPct).toFixed(1))));

    updateActiveSide((prev) => ({
      ...prev,
      design: prev.design
        ? {
            ...prev.design,
            xPct: nextX,
            yPct: nextY,
          }
        : null,
    }));
  };

  const handleStagePointerUp = () => {
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  const renderCompositeSide = async (
    sideKey: MockupSide,
    tryServerUpload: boolean
  ): Promise<string> => {
    const state = sides[sideKey];
    const SIZE = 1000;
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");

    ctx.fillStyle = "#F5F2EC";
    ctx.fillRect(0, 0, SIZE, SIZE);

    // 1. Draw base mockup using object-contain framing matching stage
    const baseImg = await loadHtmlImage(state.mockupUrl);
    const baseW = baseImg.naturalWidth || SIZE;
    const baseH = baseImg.naturalHeight || SIZE;
    const scale = Math.min(SIZE / baseW, SIZE / baseH);
    const drawW = baseW * scale;
    const drawH = baseH * scale;
    const drawX = (SIZE - drawW) / 2;
    const drawY = (SIZE - drawH) / 2;
    ctx.drawImage(baseImg, drawX, drawY, drawW, drawH);

    // 2. Draw uploaded design with exact placement, scale, rotation & blend
    if (state.design) {
      const designImg = await loadHtmlImage(state.design.designUrl);
      const { widthPct, heightPct } = getDesignRenderRectPct(state.design, state.zone);
      const dW = (widthPct / 100) * SIZE;
      const dH = (heightPct / 100) * SIZE;
      const cx = (state.design.xPct / 100) * SIZE;
      const cy = (state.design.yPct / 100) * SIZE;

      ctx.save();
      ctx.globalAlpha = Math.max(0.1, Math.min(1, state.design.opacityPct / 100));
      ctx.globalCompositeOperation = state.design.blendMode;
      ctx.translate(cx, cy);
      ctx.rotate((state.design.rotationDeg * Math.PI) / 180);
      ctx.drawImage(designImg, -dW / 2, -dH / 2, dW, dH);
      ctx.restore();
    }

    if (tryServerUpload) {
      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/webp", 0.9)
      );
      if (blob) {
        try {
          const formData = new FormData();
          formData.append(
            "file",
            new File([blob], `rooh-${sideKey}-${Date.now()}.webp`, { type: "image/webp" })
          );
          formData.append("folder", "products");
          const res = await fetch("/api/upload", { method: "POST", body: formData });
          if (res.ok) {
            const json = await res.json();
            if (json?.url) return String(json.url);
          }
        } catch {
          // Fallback cleanly to compressed data URL below
        }
      }
      return canvas.toDataURL("image/jpeg", 0.88);
    }

    return canvas.toDataURL("image/png");
  };

  const handleDownloadComposite = async (sideKey: MockupSide) => {
    setIsCompositing(true);
    try {
      const pngUrl = await renderCompositeSide(sideKey, false);
      const link = document.createElement("a");
      link.href = pngUrl;
      link.download = `rooh-vastr-${sideKey}-mockup-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      flashStatus(`${sideKey === "front" ? "Front" : "Back"} composite PNG download ho gaya!`);
    } catch {
      flashError(
        "Composite export karne mein error (external URL CORS restriction ho sakti hai — local image upload use karein)."
      );
    } finally {
      setIsCompositing(false);
    }
  };

  const handleExportBoth = async (action: "apply" | "create") => {
    if (!sides.front.design && !sides.back.design) {
      flashError("Kam se kam Front ya Back side par ek design upload karein.");
      return;
    }

    setIsCompositing(true);
    try {
      const output: MockupStudioOutput = {};
      if (sides.front.design || sides.front.mockupUrl) {
        output.frontUrl = await renderCompositeSide("front", true);
      }
      if (sides.back.design) {
        output.backUrl = await renderCompositeSide("back", true);
      }

      if (action === "apply" && onApplyToProduct) {
        onApplyToProduct(output);
      } else if (action === "create" && onCreateProduct) {
        onCreateProduct(output);
      }
      flashStatus("Front & Back composite mockups ready aur attach ho gaye!");
    } catch {
      flashError("Composite image generate karte waqt error aayi. Device se images upload karein.");
    } finally {
      setIsCompositing(false);
    }
  };

  const designBox = currentSideState.design
    ? getDesignRenderRectPct(currentSideState.design, currentSideState.zone)
    : null;

  return (
    <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden">
      {/* Studio Top Bar */}
      <div className="px-5 py-4 border-b border-stone-200 bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#6D1835] text-white flex items-center justify-center shadow-sm">
            <Shirt className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#242124] flex items-center gap-2">
              <span>Admin T-Shirt Mockup &amp; Design Studio</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                Auto Front/Back Placement
              </span>
            </h2>
            <p className="text-xs text-stone-500">
              Mockup upload karein, design lagayein — Front aur Back ka assigned print size automatic set hoga, aur aap resize/move bhi kar sakte hain.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveTemplateDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-bold text-[#242124] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#6D1835]" />
            Save Default Mockup &amp; Zones
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-bold text-stone-600 cursor-pointer"
            >
              Close Studio
            </button>
          )}
        </div>
      </div>

      {/* Notices */}
      {(statusNotice || errorNotice) && (
        <div className="px-5 pt-3">
          {statusNotice && (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{statusNotice}</span>
            </div>
          )}
          {errorNotice && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold">
              {errorNotice}
            </div>
          )}
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Interactive Live Stage (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Front / Back Switcher + Stage Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-2xl bg-stone-100 border border-stone-200">
              {(["front", "back"] as MockupSide[]).map((sideKey) => {
                const isActive = activeSide === sideKey;
                const hasDesign = Boolean(sides[sideKey].design);
                return (
                  <button
                    key={sideKey}
                    type="button"
                    onClick={() => setActiveSide(sideKey)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                      isActive
                        ? "bg-[#6D1835] text-white shadow-sm"
                        : "text-stone-600 hover:text-[#242124]"
                    }`}
                  >
                    <span>{sideKey === "front" ? "Front View" : "Back View"}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                        hasDesign
                          ? isActive
                            ? "bg-emerald-400 text-emerald-950"
                            : "bg-emerald-100 text-emerald-800"
                          : isActive
                          ? "bg-white/20 text-white"
                          : "bg-stone-200 text-stone-500"
                      }`}
                    >
                      {hasDesign ? "Design Set" : `${sides[sideKey].zone.widthPct}% Zone`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPrintZoneGuide((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  showPrintZoneGuide
                    ? "bg-sky-50 text-sky-900 border-sky-200"
                    : "bg-white text-stone-600 border-stone-200"
                }`}
              >
                {showPrintZoneGuide ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>Print Guide</span>
              </button>

              {activeSide === "back" && sides.front.design && (
                <button
                  type="button"
                  onClick={handleCopyFrontDesignToBack}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Use Front Design on Back</span>
                </button>
              )}
            </div>
          </div>

          {/* Interactive 1:1 Mockup Stage */}
          <div
            ref={stageRef}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            className="relative w-full aspect-square max-w-[560px] mx-auto rounded-3xl border-2 border-stone-200 bg-[#F5F2EC] overflow-hidden shadow-inner select-none"
          >
            {/* Base T-Shirt Mockup Photo / Blank */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentSideState.mockupUrl}
              alt={`${activeSide} t-shirt mockup`}
              draggable={false}
              className="w-full h-full object-contain pointer-events-none"
            />

            {/* Assigned Safe Print Zone Guide Overlay */}
            {showPrintZoneGuide && (
              <div
                style={{
                  left: `${currentSideState.zone.xPct}%`,
                  top: `${currentSideState.zone.yPct}%`,
                  width: `${currentSideState.zone.widthPct}%`,
                  height: `${currentSideState.zone.heightPct}%`,
                  transform: "translate(-50%, -50%)",
                }}
                className="absolute border-2 border-dashed border-sky-500/75 bg-sky-400/5 rounded-lg pointer-events-none flex items-start justify-center"
              >
                <span className="mt-1 px-1.5 py-0.5 rounded bg-sky-600/85 text-white text-[9px] font-bold tracking-wide shadow-sm whitespace-nowrap">
                  {activeSide === "front" ? "FRONT" : "BACK"} ZONE · {currentSideState.zone.widthPct}%×{currentSideState.zone.heightPct}%
                </span>
              </div>
            )}

            {/* Placed & Interactive Design Layer */}
            {currentSideState.design && designBox && (
              <div
                onPointerDown={handleStagePointerDown}
                style={{
                  left: `${currentSideState.design.xPct}%`,
                  top: `${currentSideState.design.yPct}%`,
                  width: `${designBox.widthPct}%`,
                  height: `${designBox.heightPct}%`,
                  opacity: currentSideState.design.opacityPct / 100,
                  mixBlendMode:
                    currentSideState.design.blendMode === "multiply"
                      ? "multiply"
                      : currentSideState.design.blendMode === "screen"
                      ? "screen"
                      : "normal",
                  transform: `translate(-50%, -50%) rotate(${currentSideState.design.rotationDeg}deg)`,
                }}
                title="Drag to reposition design on T-shirt"
                className={`absolute cursor-grab active:cursor-grabbing touch-none group ${
                  showPrintZoneGuide
                    ? "ring-2 ring-[#6D1835]/80 ring-offset-1 ring-offset-transparent rounded-sm"
                    : ""
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentSideState.design.designUrl}
                  alt="Uploaded design artwork"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                {showPrintZoneGuide && (
                  <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#242124]/85 text-white text-[9px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none flex items-center gap-1">
                    <Move className="w-2.5 h-2.5" /> Drag to Move
                  </span>
                )}
              </div>
            )}

            {!currentSideState.design && (
              <button
                type="button"
                onClick={() => designFileInputRef.current?.click()}
                style={{
                  left: `${currentSideState.zone.xPct}%`,
                  top: `${currentSideState.zone.yPct}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 px-3.5 py-2.5 rounded-2xl bg-white/95 hover:bg-white border border-[#6D1835]/30 shadow-md text-xs font-bold text-[#6D1835] flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Upload {activeSide === "front" ? "Front" : "Back"} Design</span>
              </button>
            )}
          </div>

          {/* Quick Bottom Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 max-w-[560px] mx-auto">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isCompositing}
                onClick={() => handleDownloadComposite(activeSide)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-bold text-[#242124] disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#6D1835]" />
                <span>Download {activeSide === "front" ? "Front" : "Back"} PNG</span>
              </button>
            </div>

            {mode === "modal" && onApplyToProduct && (
              <button
                type="button"
                disabled={isCompositing}
                onClick={() => handleExportBoth("apply")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D1835] hover:bg-[#521026] text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isCompositing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>Apply Front &amp; Back to Product</span>
              </button>
            )}

            {mode === "standalone" && onCreateProduct && (
              <button
                type="button"
                disabled={isCompositing}
                onClick={() => handleExportBoth("create")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D1835] hover:bg-[#521026] text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isCompositing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PackagePlus className="w-4 h-4" />
                )}
                <span>Create Product with These Mockups</span>
              </button>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Step-by-step Mockup, Design & Resize Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* STEP 1: Base T-Shirt Mockup */}
          <div className="rounded-2xl border border-stone-200 bg-[#FAF7F2]/80 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#242124] flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#6D1835] text-white text-[10px] inline-flex items-center justify-center">
                  1
                </span>
                <span>{activeSide === "front" ? "Front" : "Back"} T-Shirt Mockup</span>
              </div>
              <button
                type="button"
                onClick={() => mockupFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 hover:border-[#6D1835] text-[11px] font-bold text-[#242124] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#6D1835]" />
                <span>Upload Mockup</span>
              </button>
              <input
                ref={mockupFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleMockupFileUpload}
                className="hidden"
              />
            </div>

            {/* Photo T-Shirt Presets (7 Uploaded Styles) */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-stone-700">
                Your 7 T-Shirt Styles (Front Blank + Back):
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {TEE_MOCKUP_PRESETS.map((preset) => {
                  const isSelected = currentSideState.mockupUrl === (activeSide === "front" ? preset.frontUrl : preset.backUrl);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPhotoPreset(preset)}
                      title={preset.name}
                      className={`group rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-white ${
                        isSelected
                          ? "border-[#6D1835] ring-2 ring-[#6D1835]/25 scale-105"
                          : "border-stone-200 hover:border-stone-400"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeSide === "front" ? preset.frontUrl : preset.backUrl}
                        alt={preset.name}
                        className="w-full aspect-square object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Blank Tee Color Swatches */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-stone-500">Quick Blank Tee:</span>
              {SHIRT_COLORS.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => handleShirtTintSelect(swatch.hex)}
                  title={swatch.name}
                  style={{ backgroundColor: swatch.hex }}
                  className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                    currentSideState.shirtTint === swatch.hex
                      ? "border-[#6D1835] scale-110 ring-2 ring-[#6D1835]/30"
                      : "border-stone-300 hover:scale-105"
                  }`}
                />
              ))}
            </div>

            {/* Optional Paste Mockup URL */}
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="Or paste T-shirt mockup image URL..."
                value={externalMockupUrl}
                onChange={(e) => setExternalMockupUrl(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-xl border border-stone-300 bg-white text-[11px] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = externalMockupUrl.trim();
                  if (!clean) return;
                  updateActiveSide((prev) => ({ ...prev, mockupUrl: clean }));
                  setExternalMockupUrl("");
                  flashStatus("Custom mockup URL loaded!");
                }}
                className="px-3 py-1.5 rounded-xl bg-stone-800 text-white text-[11px] font-bold hover:bg-black cursor-pointer"
              >
                Load
              </button>
            </div>
          </div>

          {/* STEP 2: Assigned Front / Back Print Zone */}
          <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-sky-950 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-sky-700 text-white text-[10px] inline-flex items-center justify-center">
                  2
                </span>
                <span>
                  Assigned {activeSide === "front" ? "Front" : "Back"} Print Area
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditingZoneBounds((v) => !v)}
                className="text-[11px] font-bold text-sky-800 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Sliders className="w-3 h-3" />
                <span>{editingZoneBounds ? "Done Editing Zone" : "Customize Zone"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {zonePresets.map((preset) => {
                const selected = currentSideState.presetZoneId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectZonePreset(preset)}
                    className={`px-2.5 py-2 rounded-xl text-[10px] font-bold border text-left transition-all cursor-pointer ${
                      selected
                        ? "bg-sky-700 text-white border-sky-700 shadow-sm"
                        : "bg-white text-stone-700 border-stone-200 hover:border-sky-300"
                    }`}
                  >
                    <div className="truncate">{preset.label.replace(" (Default)", "")}</div>
                    <div className={`text-[9px] mt-0.5 ${selected ? "text-sky-100" : "text-stone-400"}`}>
                      {preset.widthPct}% × {preset.heightPct}%
                    </div>
                  </button>
                );
              })}
            </div>

            {editingZoneBounds && (
              <div className="p-3 rounded-xl bg-white border border-sky-200 grid grid-cols-2 gap-2.5 text-[11px]">
                <label className="block">
                  <span className="font-bold text-stone-600">Zone X: {currentSideState.zone.xPct}%</span>
                  <input
                    type="range"
                    min={15}
                    max={85}
                    value={currentSideState.zone.xPct}
                    onChange={(e) =>
                      updateActiveSide((prev) => ({
                        ...prev,
                        zone: { ...prev.zone, xPct: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-sky-700"
                  />
                </label>
                <label className="block">
                  <span className="font-bold text-stone-600">Zone Y: {currentSideState.zone.yPct}%</span>
                  <input
                    type="range"
                    min={15}
                    max={85}
                    value={currentSideState.zone.yPct}
                    onChange={(e) =>
                      updateActiveSide((prev) => ({
                        ...prev,
                        zone: { ...prev.zone, yPct: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-sky-700"
                  />
                </label>
                <label className="block">
                  <span className="font-bold text-stone-600">Zone Width: {currentSideState.zone.widthPct}%</span>
                  <input
                    type="range"
                    min={8}
                    max={65}
                    value={currentSideState.zone.widthPct}
                    onChange={(e) =>
                      updateActiveSide((prev) => ({
                        ...prev,
                        zone: { ...prev.zone, widthPct: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-sky-700"
                  />
                </label>
                <label className="block">
                  <span className="font-bold text-stone-600">Zone Height: {currentSideState.zone.heightPct}%</span>
                  <input
                    type="range"
                    min={8}
                    max={70}
                    value={currentSideState.zone.heightPct}
                    onChange={(e) =>
                      updateActiveSide((prev) => ({
                        ...prev,
                        zone: { ...prev.zone, heightPct: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-sky-700"
                  />
                </label>
              </div>
            )}
          </div>

          {/* STEP 3: Upload Design & Resize / Position Controls */}
          <div className="rounded-2xl border border-[#6D1835]/25 bg-white p-4 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#242124] flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#6D1835] text-white text-[10px] inline-flex items-center justify-center">
                  3
                </span>
                <span>Design Artwork &amp; Size Controls</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => designFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#6D1835] hover:bg-[#521026] text-white text-[11px] font-bold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{currentSideState.design ? "Change Design" : "Upload Design"}</span>
                </button>
                <input
                  ref={designFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleDesignFileUpload}
                  className="hidden"
                />
                {currentSideState.design && (
                  <button
                    type="button"
                    onClick={() => updateActiveSide((prev) => ({ ...prev, design: null }))}
                    title="Remove design"
                    className="p-1.5 rounded-xl border border-stone-200 text-stone-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Optional Design URL */}
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="Or paste PNG/artwork URL..."
                value={externalDesignUrl}
                onChange={(e) => setExternalDesignUrl(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-xl border border-stone-300 bg-[#FAF7F2] text-[11px] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
              />
              <button
                type="button"
                onClick={async () => {
                  const clean = externalDesignUrl.trim();
                  if (!clean) return;
                  await applyDesignSource(activeSide, clean);
                  setExternalDesignUrl("");
                }}
                className="px-3 py-1.5 rounded-xl bg-stone-800 text-white text-[11px] font-bold hover:bg-black cursor-pointer"
              >
                Auto-Place
              </button>
            </div>

            {/* Design Library from Downloads (36 Back Prints) */}
            <div className="rounded-xl border border-stone-200 bg-[#FAF7F2] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#242124]">
                  Your Transparent Design Library ({TEE_DESIGN_LIBRARY.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowDesignLibrary((v) => !v)}
                  className="text-[10px] font-bold text-[#6D1835] hover:underline cursor-pointer"
                >
                  {showDesignLibrary ? "Hide" : "Browse"}
                </button>
              </div>
              {showDesignLibrary && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-44 overflow-y-auto pr-1">
                  {TEE_DESIGN_LIBRARY.map((asset) => {
                    const active = currentSideState.design?.designUrl === asset.designUrl;
                    return (
                      <button
                        key={asset.slug}
                        type="button"
                        onClick={async () => {
                          const recPreset = TEE_MOCKUP_PRESETS.find(
                            (p) => p.id === asset.recommendedMockupId
                          );
                          if (recPreset) {
                            handleSelectPhotoPreset(recPreset);
                          }
                          await applyDesignSource(activeSide, asset.designUrl);
                        }}
                        title={`${asset.title} (${asset.styleNote})`}
                        className={`rounded-lg p-1 border bg-stone-200/70 hover:bg-stone-200 transition-all cursor-pointer ${
                          active
                            ? "border-[#6D1835] ring-2 ring-[#6D1835]/30"
                            : "border-stone-300/80"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={asset.designUrl}
                          alt={asset.title}
                          className="w-full aspect-square object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {currentSideState.design ? (
              <div className="space-y-3 pt-1">
                {/* Size Increase / Decrease */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#242124]">
                    <span>Design Size (Scale)</span>
                    <span className="text-[#6D1835] font-mono">
                      {currentSideState.design.scalePct}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveSide((prev) => ({
                          ...prev,
                          design: prev.design
                            ? {
                                ...prev.design,
                                scalePct: Math.max(20, prev.design.scalePct - 8),
                              }
                            : null,
                        }))
                      }
                      aria-label="Decrease design size"
                      className="p-1.5 rounded-lg border border-stone-300 hover:bg-stone-100 cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="range"
                      min={20}
                      max={220}
                      value={currentSideState.design.scalePct}
                      onChange={(e) =>
                        updateActiveSide((prev) => ({
                          ...prev,
                          design: prev.design
                            ? { ...prev.design, scalePct: Number(e.target.value) }
                            : null,
                        }))
                      }
                      className="flex-1 accent-[#6D1835]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveSide((prev) => ({
                          ...prev,
                          design: prev.design
                            ? {
                                ...prev.design,
                                scalePct: Math.min(220, prev.design.scalePct + 8),
                              }
                            : null,
                        }))
                      }
                      aria-label="Increase design size"
                      className="p-1.5 rounded-lg border border-stone-300 hover:bg-stone-100 cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* X & Y Position */}
                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <label className="block">
                    <span className="font-bold text-stone-700 flex justify-between">
                      <span>Horizontal (X)</span>
                      <span className="font-mono text-stone-500">
                        {currentSideState.design.xPct}%
                      </span>
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      step={0.5}
                      value={currentSideState.design.xPct}
                      onChange={(e) =>
                        updateActiveSide((prev) => ({
                          ...prev,
                          design: prev.design
                            ? { ...prev.design, xPct: Number(e.target.value) }
                            : null,
                        }))
                      }
                      className="w-full accent-[#6D1835]"
                    />
                  </label>

                  <label className="block">
                    <span className="font-bold text-stone-700 flex justify-between">
                      <span>Vertical (Y)</span>
                      <span className="font-mono text-stone-500">
                        {currentSideState.design.yPct}%
                      </span>
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      step={0.5}
                      value={currentSideState.design.yPct}
                      onChange={(e) =>
                        updateActiveSide((prev) => ({
                          ...prev,
                          design: prev.design
                            ? { ...prev.design, yPct: Number(e.target.value) }
                            : null,
                        }))
                      }
                      className="w-full accent-[#6D1835]"
                    />
                  </label>
                </div>

                {/* Rotation & Opacity */}
                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <label className="block">
                    <span className="font-bold text-stone-700 flex justify-between">
                      <span className="inline-flex items-center gap-1">
                        <RotateCw className="w-3 h-3" /> Rotate
                      </span>
                      <span className="font-mono text-stone-500">
                        {currentSideState.design.rotationDeg}°
                      </span>
                    </span>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={currentSideState.design.rotationDeg}
                      onChange={(e) =>
                        updateActiveSide((prev) => ({
                          ...prev,
                          design: prev.design
                            ? { ...prev.design, rotationDeg: Number(e.target.value) }
                            : null,
                        }))
                      }
                      className="w-full accent-[#6D1835]"
                    />
                  </label>

                  <label className="block">
                    <span className="font-bold text-stone-700 flex justify-between">
                      <span>Ink Opacity</span>
                      <span className="font-mono text-stone-500">
                        {currentSideState.design.opacityPct}%
                      </span>
                    </span>
                    <input
                      type="range"
                      min={25}
                      max={100}
                      value={currentSideState.design.opacityPct}
                      onChange={(e) =>
                        updateActiveSide((prev) => ({
                          ...prev,
                          design: prev.design
                            ? { ...prev.design, opacityPct: Number(e.target.value) }
                            : null,
                        }))
                      }
                      className="w-full accent-[#6D1835]"
                    />
                  </label>
                </div>

                {/* Blend Mode & Quick Align */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-stone-100">
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-stone-500" />
                    <select
                      value={currentSideState.design.blendMode}
                      onChange={(e) =>
                        updateActiveSide((prev) => ({
                          ...prev,
                          design: prev.design
                            ? {
                                ...prev.design,
                                blendMode: e.target.value as DesignPlacement["blendMode"],
                              }
                            : null,
                        }))
                      }
                      className="px-2 py-1 rounded-lg border border-stone-300 bg-[#FAF7F2] text-[11px] font-semibold"
                    >
                      <option value="source-over">Normal Print (Opaque)</option>
                      <option value="multiply">Multiply Blend (Best on Light Tees)</option>
                      <option value="screen">Screen Blend (Best on Dark Tees)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveSide((prev) => ({
                          ...prev,
                          design: prev.design ? { ...prev.design, xPct: 50 } : null,
                        }))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 hover:bg-stone-100 text-[11px] font-semibold cursor-pointer"
                    >
                      <Crosshair className="w-3 h-3" /> Center X
                    </button>
                    <button
                      type="button"
                      onClick={handleResetDesignToZone}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 hover:bg-stone-100 text-[11px] font-semibold text-[#6D1835] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#FAF7F2] border border-dashed border-stone-300 p-4 text-center text-[11px] text-stone-500">
                Design upload karte hi woh automatically{" "}
                <strong className="text-[#242124]">
                  {activeSide === "front" ? "Front Chest" : "Back Full Print"}
                </strong>{" "}
                zone ke size ke according fit ho jayegi — phir aap yahan se badha/ghata ya move kar sakte hain.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
