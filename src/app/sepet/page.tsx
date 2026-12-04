"use client";

import { bestCampaign } from "@/lib/store-campaigns";
import { bestGiftPromotion, concurrentCampaignDiscount, FLOWER_CARDIGAN_SLUGS } from "@/lib/four-product-gift";
import { trackCartAddition } from "@/lib/commerce-tracking";
import { blackFridayPrice, isBlackFridayActive } from "@/lib/black-friday";
import StoreHeader from "@/components/StoreHeader";
import StoreFooter from "@/components/StoreFooter";
import Link from "next/link";
import { formatPrice } from "@/lib/catalog";
import { useStore } from "@/components/StoreProvider";
import { useCartCatalog } from "@/hooks/useCartCatalog";
import { useCommerceSettings } from "@/hooks/useCommerceSettings";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { gaEvent, gaCart, gaItem } from "@/lib/ga4";

export default function CartPage() {
  const { cart, removeFromCart, setQty } = useStore();
  const { lines, loading } = useCartCatalog(cart);
  const { freeShippingThreshold, shippingFee, shippingCampaignActive, campaigns, failed: commerceFailed, loading: commerceLoading } = useCommerceSettings();
  const hasUnknownPrice = lines.some(x => x.unitPrice === null);
  const subtotal = lines.reduce((sum, x) => sum + ((x.unitPrice || 0) * x.line.qty), 0);
  const blackFriday = campaigns===null && isBlackFridayActive();
  const pricedLines = lines.map(x => ({ slug: x.line.slug, qty: x.line.qty, unitPrice: x.unitPrice, categoryId:x.product.categoryId }));
  const concurrent = concurrentCampaignDiscount(pricedLines);
  const managed=campaigns!==null ? bestCampaign(campaigns,pricedLines) : null;
  const promotion = managed ?? (blackFriday ? { amount: concurrent.gift, label: "1 Alana 1 Bedava" } : bestGiftPromotion(pricedLines));
  const gift = promotion.amount;
  const discount = managed ? gift : blackFriday ? concurrent.total : gift;
  const discountedSubtotal = subtotal - discount;
  const freeShipping = managed?.freeShipping || discountedSubtotal >= freeShippingThreshold;
  const effectiveShippingFee = lines.length === 0 ? 0 : freeShipping ? 0 : shippingFee;
  const remaining = Math.max(0, freeShippingThreshold - discountedSubtotal);
  const total = effectiveShippingFee === null ? null : discountedSubtotal + effectiveShippingFee;
  const sentView = useRef(false);
  useEffect(() => { if (!loading && lines.length && !sentView.current) {sentView.current=true;gaEvent("view_cart",gaCart(lines,discountedSubtotal));} },[loading,lines,discountedSubtotal]);

  return <><StoreHeader/><main className="cart-page">
    <div className="simple-title cart-title"><div><span>ALIŞVERİŞ</span><h1>Sepet</h1></div><p>{lines.length ? lines.reduce((sum,row)=>sum+row.line.qty,0) + " ürün seçtiniz. Siparişinizi gözden geçirip güvenli ödeme adımına geçebilirsiniz." : "Sepetinizdeki ürünler burada görünecek."}</p></div>
    <div className="cart-layout">
      <section className="cart-items">
        <div className="shipping-progress">
          <div><span style={{width: (freeShippingThreshold === 0 ? 100 : Math.min(100, (subtotal / freeShippingThreshold) * 100)) + "%"}}/></div>
          <p>{shippingCampaignActive ? "Tüm siparişlerde kargo ücretsiz. Minimum tutar yok." : subtotal === 0 ? freeShippingThreshold.toLocaleString("tr-TR") + " TL ve üzeri siparişlerde kargo ücretsiz." : freeShipping ? "Ücretsiz kargo kazandınız." : "Ücretsiz kargo için " + remaining.toLocaleString("tr-TR") + " TL daha ekleyin."}</p>
        </div>
        {loading && cart.length > 0 ? <div className="cart-loading">Sepet güncelleniyor...</div> :
        lines.length === 0 ? <div className="empty-cart"><span>SEPETİNİZ BOŞ</span><h2>Henüz ürün eklemediniz.</h2><Link href="/kadin">Alışverişe başla →</Link></div> :
        lines.map(({ line, product, unitPrice }) => <div className="cart-line" key={line.slug + line.size + line.color}>
          <Link href={"/urun/" + product.slug}><img src={product.image} alt={product.name}/></Link>
          <div className="cart-line-main"><Link href={"/urun/" + product.slug}><h3>{product.name}</h3></Link><p>{line.size && "Beden: " + line.size}{line.color && " · Renk: " + line.color}</p><div className="cart-qty"><button type="button" aria-label="Adedi azalt" onClick={() => { const item=gaItem(product,1,unitPrice,line.color,line.size);if(item) gaEvent("remove_from_cart",{currency:"TRY",value:item.price,items:[item]});setQty(line,line.qty-1); }}><Minus size={14}/></button><span>{line.qty}</span><button type="button" aria-label="Adedi artır" onClick={() => { trackCartAddition(product,{...line,qty:1},unitPrice);setQty(line,line.qty+1); }}><Plus size={14}/></button></div></div>
          <div className="cart-line-side"><span className="bf-sale-price">{blackFriday && !FLOWER_CARDIGAN_SLUGS.has(product.slug) && unitPrice !== null ? <><del>{formatPrice(unitPrice)}</del><strong>{formatPrice(blackFridayPrice(unitPrice))}</strong></> : <strong>{formatPrice(unitPrice)}</strong>}</span><button onClick={() => {const item=gaItem(product,line.qty,unitPrice,line.color,line.size);if(item) gaEvent("remove_from_cart",{currency:"TRY",value:item.price*line.qty,items:[item]});removeFromCart(line);}} aria-label="Kaldır"><Trash2 size={16}/></button></div>
        </div>)}
      </section>
      <aside className="cart-summary premium-cart-summary">
        {commerceFailed && <p role="alert">Kampanya bilgisi yüklenemedi. Sayfayı yenileyin.</p>}
        <div className="summary-kicker">SİPARİŞ ÖZETİ</div><h2>Toplamınız</h2>
        <div><span>Ara toplam</span><b>{hasUnknownPrice ? "Fiyat listesi bekleniyor" : formatPrice(subtotal)}</b></div>
        {gift > 0 && <div><span>{promotion.label}</span><b>-{formatPrice(gift)}</b></div>}
        {!managed && blackFriday && <div><span>BLACK FRIDAY · %25 indirim</span><b>-{formatPrice(concurrent.blackFriday)}</b></div>}
        <div><span>Kargo</span><b>{commerceLoading ? "Hesaplanıyor" : freeShipping ? "Ücretsiz" : hasUnknownPrice ? "Hesaplanacak" : effectiveShippingFee === null ? "Kargo tutarı onayda" : formatPrice(effectiveShippingFee)}</b></div>
        <div className="summary-total"><span>Toplam</span><b>{hasUnknownPrice || total === null ? "—" : formatPrice(total)}</b></div>
        {lines.length > 0 && total !== null && !hasUnknownPrice && !commerceLoading && !commerceFailed ? <Link href="/checkout">Güvenli Ödemeye Geç</Link> : <span className="disabled-checkout">Güvenli Ödemeye Geç</span>}
        <div className="cart-trust-list">
          <span><b>3D Secure</b><small>Tosla İşim Sanal POS ile korumalı ödeme</small></span>
          <span><b>Sipariş hazırlığı</b><small>Ödeme onayından sonra 1–2 iş gününde kargoya teslim</small></span>
          <span><b>Teslimat ve iade koşulları</b><small><Link href="/kargo-iade">Satın almadan önce inceleyin →</Link></small></span>
          <span><b>Üyelik zorunlu değil</b><small>Misafir olarak güvenle sipariş verebilirsiniz.</small></span>
        </div>
      </aside>
    </div>
    {lines.length > 0 && !loading && !commerceLoading && !commerceFailed && !hasUnknownPrice && total !== null && <div className="cart-mobile-action"><div><small>TOPLAM · KARGO DAHİL</small><strong>{formatPrice(total)}</strong></div><Link href="/checkout">Ödemeye geç →</Link></div>}
  </main><StoreFooter/></>;
}
