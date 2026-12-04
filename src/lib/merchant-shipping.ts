import {campaignActive,readCampaigns} from "./store-campaigns";
import { isBlackFridayActive } from "./black-friday";
import { isShippingCampaignActive } from "./shipping-campaign";

// Do not interpret a missing/null/empty setting as an explicit zero.
function explicitZero(value: unknown): boolean {
  return (typeof value === "number" || (typeof value === "string" && value.trim() !== "")) && Number(value) === 0;
}
export function hasUnconditionalFreeShipping(settings: unknown, now = Date.now()): boolean {
  if (isBlackFridayActive(now) || isShippingCampaignActive(now)) return true;
  if (!settings || typeof settings !== "object") return false;
  const value = settings as Record<string,unknown>;
  if(explicitZero(value.shippingFee) && explicitZero(value.freeShippingThreshold))return true;
  try{return readCampaigns(value.campaigns)?.some(c=>c.kind==="free_shipping"&&c.minQty===1&&c.minSubtotal===0&&campaignActive(c,now))??false;}catch{return false;}
}
export function merchantShippingDetails(settings: unknown, now = Date.now()) {
  if (!hasUnconditionalFreeShipping(settings, now)) return undefined;
  return {
    "@type": "OfferShippingDetails",
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "TR" },
    shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "TRY" },
    // Published policy describes dispatch after payment, not carrier transit.
    deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 2, unitCode: "DAY" } },
  };
}
