import {
  DEFAULT_DELIVERY_RULE,
  DeliveryRuleConfig,
  sanitizeDeliveryRuleConfig,
} from "@/lib/shipping/porter";
import { supabaseServer } from "@/lib/supabase/server";

const globalForRules = globalThis as typeof globalThis & {
  __roohDeliveryRuleConfig?: DeliveryRuleConfig;
};

const SETTINGS_KEY = "rooh_delivery_rules_v1";

export async function getServerDeliveryRules(): Promise<DeliveryRuleConfig> {
  if (globalForRules.__roohDeliveryRuleConfig) {
    return globalForRules.__roohDeliveryRuleConfig;
  }

  if (supabaseServer) {
    try {
      const { data } = await supabaseServer
        .from("store_settings")
        .select("value")
        .eq("key", SETTINGS_KEY)
        .maybeSingle();
      if (data?.value) {
        const parsed = sanitizeDeliveryRuleConfig(data.value as Partial<DeliveryRuleConfig>);
        globalForRules.__roohDeliveryRuleConfig = parsed;
        return parsed;
      }
    } catch {
      // Table may not exist yet; fall back cleanly to memory/defaults
    }
  }

  return DEFAULT_DELIVERY_RULE;
}

export async function saveServerDeliveryRules(
  partial: Partial<DeliveryRuleConfig>
): Promise<DeliveryRuleConfig> {
  const current = await getServerDeliveryRules();
  const merged = sanitizeDeliveryRuleConfig({ ...current, ...partial });
  globalForRules.__roohDeliveryRuleConfig = merged;

  if (supabaseServer) {
    try {
      await supabaseServer.from("store_settings").upsert(
        {
          key: SETTINGS_KEY,
          value: merged,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
    } catch {
      // Safe fallback to globalThis when Supabase table is unavailable
    }
  }

  return merged;
}
