import React from "react";
import Link from "next/link";
import {
  FABRIC_CATALOGUE,
  MEN_SIZE_CHART,
  OVERSIZED_TSHIRT_SIZE_CHART,
  WAFFLE_SIZE_CHART,
} from "@/lib/data/fabric-catalogue";

export const metadata = {
  title: "Fabric & GSM Catalogue | Rooh Vastr",
  description:
    "Explore Rooh Vastr fabric quality, GSM weights, available colours, MOQ, and size charts for French Terry, Cotton Malai, HoneyComb Matty Polo, Recycled Cotton, Waffle Knit, and Laffer Shirts.",
};

export default function FabricGuidePage() {
  return (
    <main className="min-h-screen bg-[#FAF7F2] text-[#242124] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8A4D56]">
            Rooh Vastr Material Specs
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#4F1026]">
            Fabric, Colour &amp; GSM Catalogue
          </h1>
          <p className="text-sm text-stone-600 max-w-2xl mx-auto">
            Complete breakdown of fabric quality, GSM weight, available colours, sizes, and
            sample/wholesale specifications for our apparel range.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FABRIC_CATALOGUE.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-stone-200/80 shadow-sm p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#242124]">
                      {item.name}
                    </h2>
                    <p className="text-xs font-medium text-[#8A4D56] mt-0.5">
                      {item.fabricQuality}
                    </p>
                  </div>
                  <span className="shrink-0 inline-flex items-center px-3 py-1 rounded-full bg-[#4F1026] text-white text-xs font-bold">
                    {item.gsm}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-semibold text-stone-500 mr-1">Colours:</span>
                  {item.colours.map((colour) => (
                    <span
                      key={colour.name}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-50 border border-stone-200 text-xs text-stone-700"
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-stone-300"
                        style={{ backgroundColor: colour.hex }}
                      />
                      {colour.name}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-stone-600 pt-1">
                  <span>
                    <strong className="text-stone-800">Sizes:</strong> {item.sizes.join(", ")}
                  </span>
                  {item.moq && (
                    <span>
                      <strong className="text-stone-800">MOQ:</strong> {item.moq}
                    </span>
                  )}
                </div>
              </div>

              {(item.wholesalePriceInr || item.samplePriceInr) && (
                <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  {item.wholesalePriceInr && (
                    <span className="font-semibold text-[#4F1026]">
                      Bulk: ₹{item.wholesalePriceInr}/pc + GST
                    </span>
                  )}
                  {item.samplePriceInr && (
                    <span className="text-stone-600">
                      Sample: ₹{item.samplePriceInr}/pc (Free Delivery)
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <section className="space-y-6">
          <div className="text-center">
            <h2 className="font-serif text-2xl font-bold text-[#4F1026]">Size Charts (Inches)</h2>
            <p className="text-xs text-stone-500 mt-1">
              Expect tolerance by ±2 inches across garments.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
              <h3 className="font-semibold text-sm text-[#242124] mb-3">
                Oversized T-Shirt Size Chart
              </h3>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-stone-200 text-stone-500">
                    <th className="py-2">Size</th>
                    <th className="py-2">Chest</th>
                    <th className="py-2">Length</th>
                    <th className="py-2">Shoulder</th>
                    <th className="py-2">Sleeve</th>
                  </tr>
                </thead>
                <tbody>
                  {OVERSIZED_TSHIRT_SIZE_CHART.map((row) => (
                    <tr key={row.size} className="border-b border-stone-100 last:border-0">
                      <td className="py-2 font-semibold">{row.size}</td>
                      <td className="py-2">{row.chest}</td>
                      <td className="py-2">{row.length}</td>
                      <td className="py-2">{row.shoulder}</td>
                      <td className="py-2">{row.sleeve}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
              <h3 className="font-semibold text-sm text-[#242124] mb-3">Men Regular Size Chart</h3>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-stone-200 text-stone-500">
                    <th className="py-2">Size</th>
                    <th className="py-2">Chest</th>
                    <th className="py-2">Length</th>
                  </tr>
                </thead>
                <tbody>
                  {MEN_SIZE_CHART.map((row) => (
                    <tr key={row.size} className="border-b border-stone-100 last:border-0">
                      <td className="py-2 font-semibold">{row.size}</td>
                      <td className="py-2">{row.chest}</td>
                      <td className="py-2">{row.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
              <h3 className="font-semibold text-sm text-[#242124] mb-3">Waffle Size Chart</h3>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-stone-200 text-stone-500">
                    <th className="py-2">Size</th>
                    <th className="py-2">Chest</th>
                    <th className="py-2">Length</th>
                  </tr>
                </thead>
                <tbody>
                  {WAFFLE_SIZE_CHART.map((row) => (
                    <tr key={row.size} className="border-b border-stone-100 last:border-0">
                      <td className="py-2 font-semibold">{row.size}</td>
                      <td className="py-2">{row.chest}</td>
                      <td className="py-2">{row.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <div className="text-center pt-2">
          <Link
            href="/shop"
            className="inline-flex items-center px-6 py-3 rounded-xl bg-[#4F1026] hover:bg-[#3D0C1D] text-white text-sm font-semibold transition shadow-md"
          >
            Browse Apparel Collection
          </Link>
        </div>
      </div>
    </main>
  );
}
