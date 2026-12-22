"use client";

import React from "react";
import { useRouter } from "next/navigation";
import TShirtMockupStudio, {
  MOCKUP_HANDOFF_KEY,
  MockupStudioOutput,
} from "@/components/admin/TShirtMockupStudio";

export default function AdminMockupStudioPage() {
  const router = useRouter();

  const handleCreateProduct = (output: MockupStudioOutput) => {
    try {
      sessionStorage.setItem(MOCKUP_HANDOFF_KEY, JSON.stringify(output));
    } catch {
      // Ignore storage failures cleanly
    }
    router.push("/admin/products?fromMockup=1");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#242124]">
            T-Shirt Mockup &amp; Auto-Design Studio
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Apne Front &amp; Back T-shirt mockups daalein, default print area set karein, aur alag se design upload karke auto-place + resize karein.
          </p>
        </div>
      </div>

      <TShirtMockupStudio mode="standalone" onCreateProduct={handleCreateProduct} />
    </div>
  );
}
