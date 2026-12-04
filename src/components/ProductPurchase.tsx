"use client";

import { useCommerceSettings } from "@/hooks/useCommerceSettings";
import Link from "next/link";
import { createPortal } from "react-dom";
import { Heart, Minus, Plus, RotateCcw, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { Product, formatPrice } from "@/lib/catalog";
import { campaignProductLabels } from "@/lib/store-campaigns";
import { FLOWER_CARDIGAN_SLUGS } from "@/lib/four-product-gift";
import { blackFridayPrice, isBlackFridayActive } from "@/lib/black-friday";
import { useStore } from "./StoreProvider";
import { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { trackProductView, trackCartAddition } from "@/lib/commerce-tracking";

export default function ProductPurchase({ product, initialVariantId, selectedColor, onColorChange }: { product: Product; initialVariantId?: string; selectedColor?: string; onColorChange?: (color: string) => void }) {
  const { shippingCampaignActive, shippingFee, freeShippingThreshold, loading: shippingLoading, campaigns, failed } = useCommerceSettings();
  const legacy=!shippingLoading&&!failed&&campaigns===null;
  const labels=campaignProductLabels(campaigns,product);
  const { addToCart, favorites, toggleFavorite } = useStore();
  const initialVariant = product.variants?.find(variant => variant.id === initialVariantId) || product.variants?.find(variant => variant.available > 0) || product.variants?.[0];
  const [size, setSize] = useState(initialVariant?.size || product.sizes[0] || "");
  const [internalColor, setInternalColor] = useState(initialVariant?.color || product.colors[0] || "");
  const color = selectedColor ?? internalColor;
  const setColor = (next: string) => { setInternalColor(next); onColorChange?.(next); };
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const sizeDialog = useRef<HTMLDialogElement>(null);
  const sizeGuideTrigger = useRef<HTMLElement | null>(null);
  function openSizeGuide() {
    sizeGuideTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSizeGuideOpen(true);
  }
  function closeSizeGuide() { setSizeGuideOpen(false); }
  useEffect(() => {
    if (!sizeGuideOpen) return;
    const dialog = sizeDialog.current;
    if (!dialog) return;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); sizeGuideTrigger.current?.focus(); };
  }, [sizeGuideOpen]);
  const sizeGuideImage = product.category === "kadin" ? "/beden-tablolari/kadin-beden-tablosu.png" : "/beden-tablolari/erkek-beden-tablosu.png";
  const sizeGuideLabel = product.category === "kadin" ? "Kadın" : "Erkek";
  const isFavorite = favorites.includes(product.slug);
  const hasInventoryData = Boolean(product.variants?.length);
  const [freshStock, setFreshStock] = useState<Record<string, number> | null>(null);
  const [checkingStock, setCheckingStock] = useState(false);
  const [stockError, setStockError] = useState("");
  const refreshStock = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch(`/api/catalog/availability/${encodeURIComponent(product.slug)}`, { cache: "no-store", signal });
    if (!response.ok) throw new Error("stock_unavailable");
    const data = await response.json() as { variants: Array<{ id: string; available: number }> };
    const next = Object.fromEntries(data.variants.map(v => [v.id, v.available]));
    if (!signal?.aborted) setFreshStock(next);
    return next;
  }, [product.slug]);
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => { if (document.visibilityState === "visible") void refreshStock(controller.signal).catch(() => {}); };
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { controller.abort(); window.clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, [refreshStock]);
  const variants = useMemo(() => (product.variants || []).map(v => ({ ...v, available: freshStock === null ? v.available : freshStock[v.id] ?? 0 })), [product.variants, freshStock]);

  const selectedVariant = useMemo(() => {
    if (!variants.length) return null;
    return variants.find(variant =>
      (variant.size || "Standart") === size &&
      (variant.color || "Standart") === color
    ) || null;
  }, [variants, size, color]);

  const available = hasInventoryData ? (selectedVariant?.available ?? 0) : null;
  const outOfStock = available !== null && available <= 0;
  const selectedPrice = selectedVariant?.price ?? product.price;
  const safeQty = available === null ? qty : Math.max(1, Math.min(qty, Math.max(1, available)));

  const colorHasStock = (candidate: string) => {
    if (!variants.length) return true;
    return variants.some(v =>
      (v.color || "Standart") === candidate &&
      v.available > 0
    );
  };

  const sizeHasStock = (candidate: string) => {
    if (!variants.length) return true;
    return variants.some(v =>
      (v.size || "Standart") === candidate &&
      (v.color || "Standart") === color &&
      v.available > 0
    );
  };

  useEffect(() => { trackProductView(product, initialVariant?.color || product.colors[0], initialVariant?.size || product.sizes[0]); }, [product, initialVariant]);

  async function handleAddToCart() {
    if (outOfStock || product.price === null || checkingStock) return;
    setCheckingStock(true); setStockError(""); setAdded(false);
    try {
      const latest = await refreshStock();
      if (!selectedVariant || (latest[selectedVariant.id] ?? 0) < safeQty) {
        setStockError("Bu renk ve bedende yeterli stok kalmadı. Lütfen seçiminizi güncelleyin.");
        return;
      }
      addToCart({ slug: product.slug, qty: safeQty, size, color });
      trackCartAddition(product, { slug: product.slug, qty: safeQty, color, size }, selectedPrice);
      setAdded(true);
    } catch {
      setStockError("Stok bilgisi kontrol edilemedi. Lütfen tekrar deneyin.");
    } finally { setCheckingStock(false); }
  }

  return <>
    <span className="product-category">{product.category === "kadin" ? "Kadın" : "Erkek"} / {product.type}</span>
    <h1>{product.name}</h1>
    <div className="product-main-price">{legacy && isBlackFridayActive() && !FLOWER_CARDIGAN_SLUGS.has(product.slug) && selectedPrice !== null ? <span className="bf-sale-price"><del>{formatPrice(selectedPrice)}</del><strong>{formatPrice(blackFridayPrice(selectedPrice))}</strong><small className="bf-sale-tag">BLACK FRIDAY -%25</small></span> : formatPrice(selectedPrice)}</div>
    <p className="product-shipping-note">{shippingCampaignActive ? "Tüm siparişlerde kargo ücretsiz. Minimum tutar yok." : shippingLoading ? "Kargo bilgisi yükleniyor…" : selectedPrice !== null && selectedPrice * safeQty >= freeShippingThreshold ? "Bu seçimde kargo ücretsiz." : shippingFee !== null ? `Kargo ${formatPrice(shippingFee)} · ${freeShippingThreshold.toLocaleString("tr-TR")} TL ve üzeri ücretsiz.` : "Kargo bedeli sepette gösterilir."}</p>
    {labels.length>0&&<div className="shipping-progress" role="note"><strong>Sepette kampanya</strong>{labels.map(label=><p key={label}>{label}</p>)}<small>Uygun koşullar sağlandığında en avantajlı tek ürün indirimi otomatik uygulanır.</small></div>}
    {legacy && FLOWER_CARDIGAN_SLUGS.has(product.slug) && <div className="shipping-progress" role="note"><strong>1 Alana 1 Bedava</strong><p>Kampanyaya dahil iki hırka seçin; uygun fiyatlı olan sepette otomatik olarak ücretsiz olur. Renk ve bedenleri karıştırabilirsiniz.</p></div>}
    <p className="product-desc">{product.description}</p>

    {product.colors.length > 1 && <div className="product-option">
      <div className="product-option-head"><label>Renk</label><span>{color}</span></div>
      <div className="option-pills">{product.colors.map(c => {
        const enabled = colorHasStock(c);
        return <button
          type="button"
          disabled={!enabled}
          aria-disabled={!enabled}
          aria-pressed={color === c}
          className={color === c ? "selected" : ""}
          onClick={() => {
            setColor(c);
            if (!variants.some(v => (v.color || "Standart") === c && (v.size || "Standart") === size && v.available > 0)) {
              const first = variants.find(v => (v.color || "Standart") === c && v.available > 0);
              if (first) setSize(first.size || "Standart");
            }
            setQty(1); setAdded(false); setStockError("");
          }}
          key={c}
        ><span>{c}</span>{!enabled && <small>Tükendi</small>}</button>;
      })}</div>
    </div>}

    {product.sizes.length > 0 && <div className="product-option">
      <div className="product-option-head"><label>Beden</label><button type="button" onClick={openSizeGuide} aria-haspopup="dialog" style={{ background: "none", border: 0, color: "#23513f", textDecoration: "underline", cursor: "pointer", fontSize: 14 }}>Beden Tablosu ↗</button><span>{size}</span></div>
      <div className="size-pills">{product.sizes.map(s => {
        const enabled = sizeHasStock(s);
        return <button
          type="button"
          disabled={!enabled}
          aria-disabled={!enabled}
          aria-pressed={size === s}
          className={size === s ? "selected" : ""}
          onClick={() => { setSize(s); setQty(1); setAdded(false); setStockError(""); }}
          key={s}
        ><span>{s}</span>{!enabled && <small>Tükendi</small>}</button>;
      })}</div>
    </div>}

    {available !== null && <div className={"stock-message " + (outOfStock ? "out" : available <= 5 ? "low" : "ok")}>
      {outOfStock ? "Bu varyant şu anda stokta yok." : available <= 5 ? `Son ${available} adet` : "Stokta"}
    </div>}

    <div className="product-buy-row">
      <div className="qty">
        <button type="button" aria-label="Adedi azalt" onClick={() => setQty(Math.max(1, safeQty - 1))}><Minus size={15}/></button>
        <span>{safeQty}</span>
        <button type="button" aria-label="Adedi artır" disabled={available !== null && safeQty >= available} onClick={() => setQty(available === null ? safeQty + 1 : Math.min(available, safeQty + 1))}><Plus size={15}/></button>
      </div>
      <button
        className="add-cart"
        disabled={outOfStock || product.price === null || checkingStock}
        onClick={handleAddToCart}
      >
        {checkingStock ? "Kontrol ediliyor…" : product.price === null ? "Fiyat bekleniyor" : outOfStock ? "Stokta Yok" : added ? "Sepete Eklendi" : "Sepete Ekle"}
      </button>
      <button type="button" className={"fav-btn " + (isFavorite ? "active" : "")} onClick={() => toggleFavorite(product.slug)} aria-label={isFavorite ? product.name + " favorilerden çıkar" : product.name + " favorilere ekle"} aria-pressed={isFavorite}><Heart size={19} fill={isFavorite ? "currentColor" : "none"}/></button>
    </div>
    {stockError && <p className="stock-message out" role="alert">{stockError}</p>}
    {added && <Link className="go-cart" href="/sepet">Sepete git →</Link>}

    <section className="mobile-product-buybar" aria-label="Hızlı satın alma">
      <div className="mobile-product-buybar-info">
        <strong>{formatPrice(legacy && isBlackFridayActive() && !FLOWER_CARDIGAN_SLUGS.has(product.slug) ? blackFridayPrice(selectedPrice) : selectedPrice)}</strong>
        {product.sizes.length > 0 ? <label>
          <span>Beden</span>
          <select aria-label="Hızlı satın alma beden seçimi" value={size} onChange={event => { setSize(event.target.value); setQty(1); setAdded(false); setStockError(""); }}>
            {product.sizes.map(s => <option key={s} value={s} disabled={!sizeHasStock(s)}>{s}{!sizeHasStock(s) ? " · Tükendi" : ""}</option>)}
          </select>
        </label> : <small>{color}{safeQty > 1 ? ` · ${safeQty} adet` : ""}</small>}
      </div>
      {added ? <Link href="/sepet" className="mobile-product-buybar-action"><ShoppingBag size={18}/>Sepete git</Link> : <button
        type="button"
        className="mobile-product-buybar-action"
        disabled={outOfStock || product.price === null || checkingStock}
        onClick={handleAddToCart}
      ><ShoppingBag size={18}/>{checkingStock ? "Kontrol ediliyor…" : product.price === null ? "Fiyat bekleniyor" : outOfStock ? "Stokta yok" : "Sepete ekle"}</button>}
      <div className="mobile-product-buybar-feedback" role="status" aria-live="polite">{stockError || (added ? `${size} beden${safeQty > 1 ? ` · ${safeQty} adet` : ""} sepete eklendi.` : "")}</div>
    </section>

    {sizeGuideOpen && createPortal(<dialog ref={sizeDialog} aria-label={`${sizeGuideLabel} beden tablosu`} onCancel={event => { event.preventDefault(); closeSizeGuide(); }} onClick={event => { if (event.target === event.currentTarget) closeSizeGuide(); }} style={{ border: 0, padding: 0, background: "white", borderRadius: 14, width: "min(calc(100% - 24px), 720px)", maxHeight: "95dvh", overflow: "auto" }} className="size-guide-dialog">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px" }}><strong>{sizeGuideLabel} Beden Tablosu</strong><button type="button" autoFocus onClick={closeSizeGuide} aria-label="Beden tablosunu kapat" style={{ cursor: "pointer", border: 0, background: "transparent", padding: 8, fontSize: 24 }}>×</button></div>
        <img src={sizeGuideImage} alt={`Elmas Triko ${sizeGuideLabel} beden tablosu`} style={{ display: "block", width: "100%", height: "auto" }}/>
      </dialog>, document.body)}

    <div className="product-assurances">
      <div><Truck size={17}/><span><b>{shippingCampaignActive ? "Kargo bizden" : "Ücretsiz kargo"}</b><small>{shippingCampaignActive ? "Tüm siparişlerde" : `${freeShippingThreshold.toLocaleString("tr-TR")} TL ve üzeri siparişlerde`}</small></span></div>
      <div><RotateCcw size={17}/><span><b>İade ve değişim desteği</b><small><Link href="/kargo-iade">Koşulları inceleyin →</Link></small></span></div>
      <div><ShieldCheck size={17}/><span><b>Güvenli ödeme</b><small>3D Secure kart ve EFT</small></span></div>
    </div>
    {Boolean(product.details?.length) && <section className="product-facts" aria-labelledby="product-facts-title">
      <div className="product-facts-heading">
        <div>
          <span className="product-facts-eyebrow">ÜRÜN REHBERİ</span>
          <h2 id="product-facts-title">Modelin detayları</h2>
          <p>Ürünün tasarımını ve mevcut seçeneklerini yakından inceleyin.</p>
        </div>
      </div>
      <dl className="product-facts-grid">
        <div className="product-fact"><dt>Ürün grubu</dt><dd>{product.category === "kadin" ? "Kadın" : "Erkek"} · {product.type}</dd></div>
        {product.details?.map(({ label, value }) => <div className="product-fact" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        {product.colors.length > 0 && <div className="product-fact"><dt>Renk{product.colors.length > 1 ? " seçenekleri" : ""}</dt><dd>{product.colors.join(", ")}</dd></div>}
        {product.sizes.length > 0 && <div className="product-fact"><dt>Beden{product.sizes.length > 1 ? " seçenekleri" : ""}</dt><dd>{product.sizes.join(", ")}</dd></div>}
      </dl>
      <div className="product-facts-support">
        <div>
          <strong>Ürün hakkında merak ettiğiniz bir şey mi var?</strong>
          <p>Kumaş, kalıp ve ölçü sorularınız için ekibimize danışabilirsiniz.</p>
        </div>
        <a href={"https://wa.me/905356007011?text=" + encodeURIComponent(`Merhaba, ${product.name} ürünü hakkında bilgi almak istiyorum.`)} target="_blank" rel="noopener noreferrer">Ürünü sorun <span aria-hidden="true">↗</span></a>
      </div>
    </section>}
    <p className="dispatch-note">Ödeme onayından sonra <strong>1–2 iş gününde kargoya teslim.</strong></p>
    <div className="purchase-help">
      <details><summary>Beden seçiminde yardım</summary><p>Satın almadan önce beden tablosunu inceleyin. Kalıp ve ölçü sorularınız için <a href="https://wa.me/905356007011" target="_blank" rel="noopener noreferrer">WhatsApp’tan bize yazın</a>.</p><button type="button" onClick={openSizeGuide}>Beden tablosunu aç →</button></details>
      <details><summary>Teslimat ve sipariş takibi</summary><p>Ödemesi onaylanan siparişler 1–2 iş günü içinde kargoya verilir. Teslim süresi kargo firmasına ve bölgeye göre değişir. Kargoya verildiğinde takip bilgisini <Link href="/siparis-takip">sipariş takip sayfasından</Link> kontrol edebilirsiniz.</p><Link href="/kargo-iade">Teslimat koşulları →</Link></details>
      <div className="purchase-contact"><b>Elmas Triko resmi online mağazası</b><span><a href="https://wa.me/905356007011" target="_blank" rel="noopener noreferrer">WhatsApp’tan soru sorun →</a> · <Link href="/mesafeli-satis">Satış koşulları</Link></span></div>
    </div>
  </>;
}
