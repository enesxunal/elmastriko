"use client";

import { useEffect, useState } from "react";
import { createInFlightReader } from "@/lib/commerce-settings-request";
import { useShippingCampaign } from "./useShippingCampaign";

type CommerceSettings = {
  currency: string;
  freeShippingThreshold: number;
  shippingFee: number | null;
  shippingCampaignActive: boolean;
  shippingCampaignEndsAt?: string | null;
};

const fallback: CommerceSettings = {
  currency: "TRY",
  freeShippingThreshold: 5000,
  shippingFee: null,
  shippingCampaignActive: false,
};

const readCommerce = createInFlightReader(async () => {
  const response = await fetch("/api/commerce", { cache: "no-store" });
  if (!response.ok) throw new Error("commerce_unavailable");
  return await response.json() as Partial<CommerceSettings>;
});

export function useCommerceSettings() {
  const shippingCampaignActive = useShippingCampaign();
  const [settings, setSettings] = useState<CommerceSettings>(fallback);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const body = await readCommerce();
        if (cancelled) return;
        setSettings({
          currency: typeof body.currency === "string" ? body.currency : fallback.currency,
          freeShippingThreshold: Number.isFinite(Number(body.freeShippingThreshold))
            ? Number(body.freeShippingThreshold)
            : fallback.freeShippingThreshold,
          shippingCampaignActive: body.shippingCampaignActive === true && body.shippingCampaignEndsAt === null,
          shippingFee: body.shippingFee === null || body.shippingFee === undefined
            ? null
            : Number(body.shippingFee),
        });
      } catch {
        // Keep the conservative fallback if settings cannot be loaded.
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, []);

  const active = shippingCampaignActive || settings.shippingCampaignActive;
  return { ...settings, freeShippingThreshold: active ? 0 : settings.freeShippingThreshold, shippingCampaignActive: active, loading };
}
