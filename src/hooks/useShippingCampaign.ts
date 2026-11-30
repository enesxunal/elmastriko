"use client";
import { useSyncExternalStore } from "react";
import { createSharedTicker } from "@/lib/shared-ticker";
import { isShippingCampaignActive } from "@/lib/shipping-campaign";
import { isBlackFridayActive } from "@/lib/black-friday";
const subscribe = createSharedTicker((listener) => {
  const timer = window.setInterval(listener, 1000);
  window.addEventListener("focus", listener);
  return () => { window.clearInterval(timer); window.removeEventListener("focus", listener); };
});
export function useShippingCampaign() {
  return useSyncExternalStore(subscribe, () => isBlackFridayActive() || isShippingCampaignActive(), () => false);
}
