"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const VISITOR_ID_KEY = "rooh_visitor_id";
const SESSION_ID_KEY = "rooh_session_id";
const HEARTBEAT_MS = 15000;

function getOrCreateId(storage: Storage, key: string, prefix: string): string {
  try {
    const existing = storage.getItem(key);
    if (existing) return existing;
    const generated = `${prefix}_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    storage.setItem(key, generated);
    return generated;
  } catch {
    return `${prefix}_${Date.now().toString(36)}`;
  }
}

function parseProductFromPath(path: string): {
  productSlug?: string;
  productName?: string;
} {
  const match = path.match(/^\/product\/([^/?#]+)/);
  if (!match) return {};
  const slug = decodeURIComponent(match[1]);
  const readable = slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return { productSlug: slug, productName: readable };
}

function sendBeaconEvent(payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);
  try {
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/track", blob);
      return;
    }
  } catch {
    // Fallback to fetch keepalive
  }
  fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

export default function VisitorTracker() {
  const pathname = usePathname();
  const activeStartRef = useRef<number>(0);
  const currentPathRef = useRef<string>("");
  const sentInitialRef = useRef<boolean>(false);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const visitorId = getOrCreateId(localStorage, VISITOR_ID_KEY, "vis");
    const sessionId = getOrCreateId(sessionStorage, SESSION_ID_KEY, "ses");
    const productMeta = parseProductFromPath(pathname);

    currentPathRef.current = pathname;
    activeStartRef.current = Date.now();
    sentInitialRef.current = false;

    const flush = (isNewView: boolean) => {
      const now = Date.now();
      const elapsed =
        activeStartRef.current > 0
          ? Math.round((now - activeStartRef.current) / 1000)
          : 0;

      if (!isNewView && elapsed < 2) return;
      activeStartRef.current = document.hidden ? 0 : now;

      const cleanTitle =
        typeof document !== "undefined"
          ? document.title.replace(/\s*\|\s*ROOH VASTR.*$/i, "").trim()
          : pathname;

      sendBeaconEvent({
        visitorId,
        sessionId,
        path: pathname,
        pageTitle: cleanTitle || pathname,
        ...productMeta,
        durationDeltaSeconds: Math.max(0, Math.min(elapsed, 300)),
        isNewView,
      });
    };

    // Initial page view ping
    const initTimer = setTimeout(() => {
      if (!sentInitialRef.current) {
        sentInitialRef.current = true;
        flush(true);
      }
    }, 800);

    // Periodic heartbeat while tab is visible
    const interval = setInterval(() => {
      if (!document.hidden && activeStartRef.current > 0) {
        flush(false);
      }
    }, HEARTBEAT_MS);

    const handleVisibility = () => {
      if (document.hidden) {
        flush(false);
        activeStartRef.current = 0;
      } else {
        activeStartRef.current = Date.now();
      }
    };

    const handlePageHide = () => {
      flush(false);
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", handlePageHide);
      if (sentInitialRef.current) {
        flush(false);
      }
    };
  }, [pathname]);

  return null;
}
