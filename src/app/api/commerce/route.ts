import { campaignActive, readCampaigns } from "@/lib/store-campaigns";
import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

import { isShippingCampaignActive, SHIPPING_CAMPAIGN_END } from "@/lib/shipping-campaign";
import { BLACK_FRIDAY_END_MS, isBlackFridayActive } from "@/lib/black-friday";

const FALLBACK_THRESHOLD = 5000;

export async function GET() {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "commerce")
    .maybeSingle();

  if (error) return NextResponse.json({error:"commerce_unavailable"},{status:503});
  const value = (data?.value || {}) as Record<string, unknown>;
  const threshold = Number(value.freeShippingThreshold ?? FALLBACK_THRESHOLD);
  const rawFee = value.shippingFee;
  const shippingFee = rawFee === null || rawFee === undefined || rawFee === ""
    ? null
    : Number(rawFee);

  let campaigns;
  try { campaigns=readCampaigns(value.campaigns); } catch { return NextResponse.json({error:"campaign_config_invalid"},{status:503}); }
  const blackFriday = isBlackFridayActive();
  const permanentFreeShipping = threshold === 0 && shippingFee === 0;
  const unconditionalCampaign = campaigns?.some(c=>c.kind==="free_shipping"&&c.minQty===1&&c.minSubtotal===0&&campaignActive(c)) ?? false;
  const shippingActive = permanentFreeShipping || unconditionalCampaign || blackFriday || isShippingCampaignActive();
  return NextResponse.json({
    campaigns,
    currency: String(value.currency || "TRY"),
    freeShippingThreshold: shippingActive ? 0 : Number.isFinite(threshold) ? threshold : FALLBACK_THRESHOLD,
    shippingCampaignActive: shippingActive,
    shippingCampaignEndsAt: (permanentFreeShipping||unconditionalCampaign) ? null : blackFriday ? new Date(BLACK_FRIDAY_END_MS).toISOString() : SHIPPING_CAMPAIGN_END,
    shippingFee: shippingActive ? 0 : shippingFee !== null && Number.isFinite(shippingFee) ? shippingFee : null,
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}
