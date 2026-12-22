import { supabaseServer } from "@/lib/supabase/server";

export interface VisitorTrackPayload {
  visitorId: string;
  sessionId: string;
  path: string;
  pageTitle?: string;
  productSlug?: string;
  productName?: string;
  durationDeltaSeconds: number;
  isNewView?: boolean;
}

export interface PageStat {
  path: string;
  title: string;
  views: number;
  totalSeconds: number;
  lastVisitedAt: string;
}

export interface ProductStat {
  slug: string;
  name: string;
  views: number;
  totalSeconds: number;
  lastVisitedAt: string;
}

export interface RecentVisit {
  sessionId: string;
  visitorId: string;
  path: string;
  pageTitle: string;
  productSlug?: string;
  productName?: string;
  durationSeconds: number;
  updatedAt: string;
}

export interface StoredVisitorAnalytics {
  totalViews: number;
  totalDurationSeconds: number;
  visitorIds: string[];
  pages: Record<string, PageStat>;
  products: Record<string, ProductStat>;
  recentVisits: RecentVisit[];
  updatedAt: string;
}

const SETTINGS_KEY = "rooh_visitor_analytics_v1";
const MAX_VISITOR_IDS = 500;
const MAX_RECENT_VISITS = 80;

const globalForAnalytics = globalThis as typeof globalThis & {
  __roohVisitorAnalytics?: StoredVisitorAnalytics;
};

function emptyStore(): StoredVisitorAnalytics {
  return {
    totalViews: 0,
    totalDurationSeconds: 0,
    visitorIds: [],
    pages: {},
    products: {},
    recentVisits: [],
    updatedAt: new Date().toISOString(),
  };
}

export async function getVisitorAnalytics(): Promise<StoredVisitorAnalytics> {
  if (globalForAnalytics.__roohVisitorAnalytics) {
    return globalForAnalytics.__roohVisitorAnalytics;
  }

  if (supabaseServer) {
    try {
      const { data } = await supabaseServer
        .from("store_settings")
        .select("value")
        .eq("key", SETTINGS_KEY)
        .maybeSingle();

      if (data?.value && typeof data.value === "object") {
        const parsed = data.value as Partial<StoredVisitorAnalytics>;
        const hydrated: StoredVisitorAnalytics = {
          totalViews: Number(parsed.totalViews || 0),
          totalDurationSeconds: Number(parsed.totalDurationSeconds || 0),
          visitorIds: Array.isArray(parsed.visitorIds)
            ? parsed.visitorIds.map(String).slice(-MAX_VISITOR_IDS)
            : [],
          pages:
            parsed.pages && typeof parsed.pages === "object"
              ? parsed.pages
              : {},
          products:
            parsed.products && typeof parsed.products === "object"
              ? parsed.products
              : {},
          recentVisits: Array.isArray(parsed.recentVisits)
            ? parsed.recentVisits.slice(0, MAX_RECENT_VISITS)
            : [],
          updatedAt: String(parsed.updatedAt || new Date().toISOString()),
        };
        globalForAnalytics.__roohVisitorAnalytics = hydrated;
        return hydrated;
      }
    } catch {
      // Fallback to in-memory store
    }
  }

  const fresh = emptyStore();
  globalForAnalytics.__roohVisitorAnalytics = fresh;
  return fresh;
}

export async function recordVisitorEvent(
  payload: VisitorTrackPayload
): Promise<StoredVisitorAnalytics> {
  const store = await getVisitorAnalytics();
  const now = new Date().toISOString();
  const cleanPath = (payload.path || "/").slice(0, 180);
  const cleanTitle = (payload.pageTitle || cleanPath).slice(0, 120);
  const delta = Math.max(0, Math.min(Math.round(payload.durationDeltaSeconds || 0), 300));
  const isNewView = Boolean(payload.isNewView);

  if (isNewView) {
    store.totalViews += 1;
  }
  store.totalDurationSeconds += delta;

  if (payload.visitorId && !store.visitorIds.includes(payload.visitorId)) {
    store.visitorIds.push(payload.visitorId);
    if (store.visitorIds.length > MAX_VISITOR_IDS) {
      store.visitorIds = store.visitorIds.slice(-MAX_VISITOR_IDS);
    }
  }

  const existingPage = store.pages[cleanPath] || {
    path: cleanPath,
    title: cleanTitle,
    views: 0,
    totalSeconds: 0,
    lastVisitedAt: now,
  };
  existingPage.title = cleanTitle || existingPage.title;
  if (isNewView) existingPage.views += 1;
  existingPage.totalSeconds += delta;
  existingPage.lastVisitedAt = now;
  store.pages[cleanPath] = existingPage;

  if (payload.productSlug) {
    const slug = payload.productSlug.slice(0, 120);
    const name = (payload.productName || slug.replace(/-/g, " ")).slice(0, 140);
    const existingProduct = store.products[slug] || {
      slug,
      name,
      views: 0,
      totalSeconds: 0,
      lastVisitedAt: now,
    };
    existingProduct.name = name || existingProduct.name;
    if (isNewView) existingProduct.views += 1;
    existingProduct.totalSeconds += delta;
    existingProduct.lastVisitedAt = now;
    store.products[slug] = existingProduct;
  }

  const visitKeyIndex = store.recentVisits.findIndex(
    (v) => v.sessionId === payload.sessionId && v.path === cleanPath
  );
  if (visitKeyIndex >= 0) {
    store.recentVisits[visitKeyIndex].durationSeconds += delta;
    store.recentVisits[visitKeyIndex].updatedAt = now;
    store.recentVisits[visitKeyIndex].pageTitle = cleanTitle;
    if (payload.productName) {
      store.recentVisits[visitKeyIndex].productName = payload.productName;
    }
  } else {
    store.recentVisits.unshift({
      sessionId: payload.sessionId,
      visitorId: payload.visitorId,
      path: cleanPath,
      pageTitle: cleanTitle,
      ...(payload.productSlug ? { productSlug: payload.productSlug } : {}),
      ...(payload.productName ? { productName: payload.productName } : {}),
      durationSeconds: delta,
      updatedAt: now,
    });
    if (store.recentVisits.length > MAX_RECENT_VISITS) {
      store.recentVisits = store.recentVisits.slice(0, MAX_RECENT_VISITS);
    }
  }

  store.updatedAt = now;
  globalForAnalytics.__roohVisitorAnalytics = store;

  if (supabaseServer) {
    try {
      await supabaseServer.from("store_settings").upsert(
        {
          key: SETTINGS_KEY,
          value: store,
          updated_at: now,
        },
        { onConflict: "key" }
      );
    } catch {
      // Keep running in memory if Supabase write temporarily fails
    }
  }

  return store;
}
