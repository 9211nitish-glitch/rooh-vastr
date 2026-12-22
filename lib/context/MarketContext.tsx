"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { MarketScope } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

export type ActiveMarket = "india" | "international";

interface MarketContextType {
  market: ActiveMarket;
  detectedCountry: string;
  isManualOverride: boolean;
  setMarketOverride: (m: ActiveMarket) => void;
  resetMarketToAuto: () => void;
  isProductVisibleInMarket: (product: { market_scope?: MarketScope }) => boolean;
  formatMarketAmount: (amountInr: number, customUsd?: number) => string;
  formatMarketCompareAt: (
    regularInr: number,
    sellingInr: number,
    customUsd?: number
  ) => string;
}

const MarketContext = createContext<MarketContextType | undefined>(undefined);

const STORAGE_KEY = "rooh_market_override";

export function MarketProvider({ children }: { children: React.ReactNode }) {
  const [market, setMarket] = useState<ActiveMarket>("india");
  const [detectedCountry, setDetectedCountry] = useState<string>("IN");
  const [isManualOverride, setIsManualOverride] = useState(false);

  const detectAutoGeo = useCallback(async () => {
    try {
      const res = await fetch("/api/geo/market", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data?.success) {
        setDetectedCountry(String(data.countryCode || "IN"));
        setMarket(data.market === "international" ? "international" : "india");
      }
    } catch {
      // Default to India cleanly if network fails
    }
  }, []);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === "india" || saved === "international") {
          if (active) {
            setMarket(saved);
            setIsManualOverride(true);
            setDetectedCountry(saved === "international" ? "GLOBAL" : "IN");
          }
          return;
        }
      } catch {
        // Ignore storage read errors
      }
      if (active) {
        void detectAutoGeo();
      }
    }, 0);

    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [detectAutoGeo]);

  const setMarketOverride = useCallback((next: ActiveMarket) => {
    setMarket(next);
    setIsManualOverride(true);
    setDetectedCountry(next === "international" ? "GLOBAL" : "IN");
    try {
      localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new Event("rooh_market_updated"));
    } catch {
      // ignore
    }
  }, []);

  const resetMarketToAuto = useCallback(() => {
    setIsManualOverride(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    void detectAutoGeo();
  }, [detectAutoGeo]);

  const isProductVisibleInMarket = useCallback(
    (product: { market_scope?: MarketScope }) => {
      const scope = product.market_scope || "both";
      if (scope === "both") return true;
      return scope === market;
    },
    [market]
  );

  const formatMarketAmount = useCallback(
    (amountInr: number, customUsd?: number) => {
      if (market === "international") {
        const usd =
          typeof customUsd === "number" && customUsd > 0
            ? customUsd
            : Math.max(1, Math.round((Number(amountInr) || 0) / 84));
        return `$${usd.toLocaleString("en-US")}`;
      }
      return formatPrice(Number(amountInr) || 0);
    },
    [market]
  );

  const formatMarketCompareAt = useCallback(
    (regularInr: number, sellingInr: number, customUsd?: number) => {
      if (market === "international") {
        const saleUsd =
          typeof customUsd === "number" && customUsd > 0
            ? customUsd
            : Math.max(1, Math.round((Number(sellingInr) || 0) / 84));
        const ratio =
          sellingInr > 0 && regularInr > sellingInr ? regularInr / sellingInr : 1.35;
        const compareUsd = Math.max(saleUsd + 4, Math.round(saleUsd * ratio));
        return `$${compareUsd.toLocaleString("en-US")}`;
      }
      return formatPrice(Number(regularInr) || 0);
    },
    [market]
  );

  return (
    <MarketContext.Provider
      value={{
        market,
        detectedCountry,
        isManualOverride,
        setMarketOverride,
        resetMarketToAuto,
        isProductVisibleInMarket,
        formatMarketAmount,
        formatMarketCompareAt,
      }}
    >
      {children}
    </MarketContext.Provider>
  );
}

export function useMarket() {
  const ctx = useContext(MarketContext);
  if (!ctx) {
    throw new Error("useMarket must be used within a MarketProvider");
  }
  return ctx;
}
