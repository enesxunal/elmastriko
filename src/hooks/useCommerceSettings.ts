"use client";

import { readCampaigns, type Campaign } from "@/lib/store-campaigns";
import { createContext, createElement, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createInFlightReader } from "@/lib/commerce-settings-request";
import { useShippingCampaign } from "./useShippingCampaign";

type CommerceSettings = {
  campaigns: Campaign[] | null;
  currency: string;
  freeShippingThreshold: number;
  shippingFee: number | null;
  shippingCampaignActive: boolean;
  shippingCampaignEndsAt?: string | null;
};

const fallback: CommerceSettings = {
  campaigns: null,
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

function useCommerceReader() {
  const pathname=usePathname();
  const shippingCampaignActive = useShippingCampaign();
  const [settings, setSettings] = useState<CommerceSettings>(fallback);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const body = await readCommerce();
        if (cancelled) return;
        setFailed(false);
        setSettings({
          campaigns: readCampaigns(body.campaigns),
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
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    const refresh=()=>{if(document.visibilityState==="visible")void load();};
    window.addEventListener("focus",refresh);
    const timer=window.setInterval(refresh,60000);
    return () => { cancelled = true; window.removeEventListener("focus",refresh);window.clearInterval(timer); };
  }, [pathname]);

  const active = shippingCampaignActive || settings.shippingCampaignActive;
  return { ...settings, freeShippingThreshold: active ? 0 : settings.freeShippingThreshold, shippingCampaignActive: active, loading, failed };
}

const CommerceContext=createContext<ReturnType<typeof useCommerceReader>|null>(null);
export function CommerceSettingsProvider({children}:{children:React.ReactNode}) {return createElement(CommerceContext.Provider,{value:useCommerceReader()},children);}
export function useCommerceSettings(){const value=useContext(CommerceContext);if(!value)throw new Error("CommerceSettingsProvider missing");return value;}
