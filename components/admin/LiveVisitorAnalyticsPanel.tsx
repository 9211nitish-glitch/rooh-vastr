"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Activity,
  Clock,
  Eye,
  Users,
  RefreshCw,
  ExternalLink,
  Package,
  Globe,
} from "lucide-react";

interface PageStat {
  path: string;
  title: string;
  views: number;
  totalSeconds: number;
  lastVisitedAt: string;
}

interface ProductStat {
  slug: string;
  name: string;
  views: number;
  totalSeconds: number;
  lastVisitedAt: string;
}

interface RecentVisit {
  sessionId: string;
  visitorId: string;
  path: string;
  pageTitle: string;
  productSlug?: string;
  productName?: string;
  durationSeconds: number;
  updatedAt: string;
}

interface AnalyticsSummary {
  totalViews: number;
  uniqueVisitors: number;
  totalDurationSeconds: number;
  avgDurationSeconds: number;
  pages: PageStat[];
  products: ProductStat[];
  recentVisits: RecentVisit[];
  updatedAt: string;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

export default function LiveVisitorAnalyticsPanel() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadSummary = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch("/api/analytics/summary", { cache: "no-store" });
      const data = (await res.json()) as {
        success?: boolean;
        summary?: AnalyticsSummary;
      };
      if (data.success && data.summary) {
        setSummary(data.summary);
      }
    } catch {
      // Ignore network error gracefully
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      void loadSummary(false);
    }, 0);
    const interval = setInterval(() => {
      void loadSummary(false);
    }, 30000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [loadSummary]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-emerald-200/80 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-stone-900">
                Live Visitor Time &amp; Engagement Tracking
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                Live · Supabase
              </span>
            </div>
            <p className="text-xs text-stone-600 mt-0.5">
              Tracks active time invested by visitors on every page and product (pauses automatically when tabs are hidden).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadSummary(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-bold transition disabled:opacity-50 self-start sm:self-center"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          <span>{refreshing ? "Refreshing..." : "Refresh Live Data"}</span>
        </button>
      </div>

      {/* Live KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-sm">
          <span className="text-xs font-medium text-stone-500 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-[#6D1835]" /> Tracked Views
          </span>
          <p className="text-2xl font-bold font-serif text-stone-900 mt-1">
            {loading ? "—" : (summary?.totalViews ?? 0).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-sm">
          <span className="text-xs font-medium text-stone-500 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-700" /> Unique Visitors
          </span>
          <p className="text-2xl font-bold font-serif text-stone-900 mt-1">
            {loading
              ? "—"
              : (summary?.uniqueVisitors ?? 0).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-sm">
          <span className="text-xs font-medium text-stone-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-700" /> Total Time Invested
          </span>
          <p className="text-2xl font-bold font-serif text-amber-900 mt-1">
            {loading ? "—" : formatDuration(summary?.totalDurationSeconds ?? 0)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-sm">
          <span className="text-xs font-medium text-stone-500 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-sky-700" /> Avg Time / View
          </span>
          <p className="text-2xl font-bold font-serif text-emerald-700 mt-1">
            {loading ? "—" : formatDuration(summary?.avgDurationSeconds ?? 0)}
          </p>
        </div>
      </div>

      {/* Pages & Products Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Time by Page */}
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-stone-100 flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#6D1835]" />
            <h3 className="text-sm font-bold text-stone-900">
              Time Spent by Page
            </h3>
          </div>
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            {!summary || summary.pages.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-400">
                No page visits tracked yet. As visitors browse the storefront, live time metrics will appear here.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-500 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="py-2.5 px-4">Page</th>
                    <th className="py-2.5 px-3 text-right">Views</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    <th className="py-2.5 px-4 text-right">Avg</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {summary.pages.map((p) => (
                    <tr key={p.path} className="hover:bg-stone-50">
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-stone-900 truncate max-w-[200px]">
                          {p.title || p.path}
                        </p>
                        <p className="text-[10px] text-stone-400 font-mono truncate max-w-[200px]">
                          {p.path}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-stone-700">
                        {p.views}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#6D1835]">
                        {formatDuration(p.totalSeconds)}
                      </td>
                      <td className="py-2.5 px-4 text-right text-stone-600">
                        {formatDuration(
                          p.views > 0 ? p.totalSeconds / p.views : p.totalSeconds
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Time by Product */}
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-stone-100 flex items-center gap-2">
            <Package className="w-4 h-4 text-[#6D1835]" />
            <h3 className="text-sm font-bold text-stone-900">
              Time Spent by Product
            </h3>
          </div>
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            {!summary || summary.products.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-400">
                No product views tracked yet. Product dwell times appear automatically when visitors open any product page.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-500 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="py-2.5 px-4">Product</th>
                    <th className="py-2.5 px-3 text-right">Views</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    <th className="py-2.5 px-4 text-right">Avg</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {summary.products.map((prod) => (
                    <tr key={prod.slug} className="hover:bg-stone-50">
                      <td className="py-2.5 px-4">
                        <Link
                          href={`/product/${prod.slug}`}
                          target="_blank"
                          className="font-semibold text-stone-900 hover:text-[#6D1835] inline-flex items-center gap-1 max-w-[210px] truncate"
                        >
                          <span className="truncate">{prod.name}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 text-stone-400" />
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-stone-700">
                        {prod.views}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#6D1835]">
                        {formatDuration(prod.totalSeconds)}
                      </td>
                      <td className="py-2.5 px-4 text-right text-stone-600">
                        {formatDuration(
                          prod.views > 0
                            ? prod.totalSeconds / prod.views
                            : prod.totalSeconds
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Recent Visitor Sessions Feed */}
      {summary && summary.recentVisits.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-stone-100">
            <h3 className="text-sm font-bold text-stone-900">
              Recent Visitor Activity
            </h3>
          </div>
          <div className="divide-y divide-stone-100 max-h-60 overflow-y-auto text-xs">
            {summary.recentVisits.slice(0, 15).map((visit, idx) => (
              <div
                key={`${visit.sessionId}-${visit.path}-${idx}`}
                className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-stone-50"
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 font-mono text-[10px] shrink-0">
                    {visit.visitorId.slice(0, 10)}
                  </span>
                  <span className="font-semibold text-stone-800 truncate">
                    {visit.productName || visit.pageTitle || visit.path}
                  </span>
                  <span className="text-[10px] text-stone-400 font-mono hidden sm:inline truncate">
                    {visit.path}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-bold text-[#6D1835] bg-[#6D1835]/10 px-2 py-0.5 rounded-md">
                    {formatDuration(visit.durationSeconds)}
                  </span>
                  <span className="text-[10px] text-stone-400">
                    {new Date(visit.updatedAt).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
