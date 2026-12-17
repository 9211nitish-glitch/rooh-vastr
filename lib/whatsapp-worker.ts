const DEFAULT_LOCAL_WORKER_URL = "http://127.0.0.1:4000";
const DEFAULT_WORKER_SECRET = "rooh_vastr_wa_worker_2026";

export interface WorkerConnectionConfig {
  workerUrl: string;
  workerSecret: string;
  isConfigured: boolean;
}

/**
 * Resolves the WhatsApp worker base URL and secret from optional admin headers or env vars.
 */
export function resolveWorkerConfig(req: Request): WorkerConnectionConfig {
  const headerUrl = req.headers.get("x-worker-url")?.trim() || "";
  const headerSecret = req.headers.get("x-worker-secret")?.trim() || "";

  const envUrl = process.env.WHATSAPP_WORKER_URL?.trim() || "";
  const envSecret = process.env.WHATSAPP_WORKER_SECRET?.trim() || DEFAULT_WORKER_SECRET;

  const candidateUrl = (headerUrl || envUrl || (process.env.NODE_ENV !== "production" ? DEFAULT_LOCAL_WORKER_URL : "")).replace(/\/+$/, "");

  return {
    workerUrl: candidateUrl,
    workerSecret: headerSecret || envSecret,
    isConfigured: Boolean(candidateUrl),
  };
}

/**
 * Validates that the target worker URL is a safe HTTP/HTTPS endpoint.
 */
export function isValidWorkerUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    // Block cloud metadata link-local addresses
    if (host === "169.254.169.254" || host.startsWith("169.254.")) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export interface WorkerFetchResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  workerOnline: boolean;
  data: T | null;
  error?: string;
}

/**
 * Calls the persistent Baileys WhatsApp worker service with timeout and error normalization.
 */
export async function callWhatsAppWorker<T = Record<string, unknown>>(
  config: WorkerConnectionConfig,
  path: string,
  init: RequestInit = {}
): Promise<WorkerFetchResult<T>> {
  if (!config.workerUrl) {
    return {
      ok: false,
      status: 503,
      workerOnline: false,
      data: null,
      error:
        "WHATSAPP_WORKER_URL is not configured. Start your local/Cloudflare Tunnel worker and set the Worker URL.",
    };
  }

  if (!isValidWorkerUrl(config.workerUrl)) {
    return {
      ok: false,
      status: 400,
      workerOnline: false,
      data: null,
      error: "Invalid WhatsApp Worker URL. Must be a valid http:// or https:// URL.",
    };
  }

  try {
    const res = await fetch(`${config.workerUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "x-worker-secret": config.workerSecret,
        ...(init.headers || {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });

    const json = (await res.json().catch(() => null)) as (T & { error?: string }) | null;

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        workerOnline: res.status !== 502 && res.status !== 503 && res.status !== 504,
        data: json,
        error: json?.error || `Worker returned HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      status: res.status,
      workerOnline: true,
      data: json,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unable to reach WhatsApp worker";
    return {
      ok: false,
      status: 503,
      workerOnline: false,
      data: null,
      error: `WhatsApp worker unreachable (${message}). Make sure whatsapp-worker & Cloudflare Tunnel are running.`,
    };
  }
}
