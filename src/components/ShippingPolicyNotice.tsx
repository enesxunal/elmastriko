"use client";
import { useCommerceSettings } from "@/hooks/useCommerceSettings";
export default function ShippingPolicyNotice() {
  const { shippingCampaignActive: active, loading, freeShippingThreshold } = useCommerceSettings();
  return <p>{active ? "Türkiye içi tüm siparişlerde kargo ücretsizdir. Minimum sepet tutarı ve kampanya kodu gerekmez." : loading ? "Kargo bilgileri yükleniyor." : `${freeShippingThreshold.toLocaleString("tr-TR")} TL ve üzeri siparişlerde kargo ücretsizdir. Bu tutarın altındaki siparişlerin kargo bedeli sepet ve ödeme ekranında gösterilir.`}</p>;
}
