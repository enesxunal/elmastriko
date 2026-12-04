"use client";
import { useCommerceSettings } from "@/hooks/useCommerceSettings";

import { trackCartAddition } from "@/lib/commerce-tracking";
import Link from "next/link";
import { toProductSeoSlug } from "@/lib/product-seo-slugs";
import { Check, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { Product, formatPrice } from "@/lib/catalog";
import { campaignProductLabels } from "@/lib/store-campaigns";
import { FLOWER_CARDIGAN_SLUGS } from "@/lib/four-product-gift";
import { blackFridayPrice, isBlackFridayActive } from "@/lib/black-friday";
import FavoriteButton from "./FavoriteButton";
import ResponsiveProductImage from "./ResponsiveProductImage";
import { useStore } from "./StoreProvider";

export default function ProductCard({ product, headingLevel = 2 }: { product: Product; headingLevel?: 2 | 3 }) {
  const {campaigns,loading,failed}=useCommerceSettings();
  const labels=campaignProductLabels(campaigns,product);
  const legacy=!loading&&!failed&&campaigns===null;
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const { addToCart } = useStore();
  const [added, setAdded] = useState(false);

  const firstAvailable = product.variants?.find(v => v.available > 0);
  const hasInventory = Boolean(product.variants?.length);
  const outOfStock = hasInventory && !firstAvailable;
  const size = firstAvailable?.size || product.sizes[0] || "Standart";
  const color = firstAvailable?.color || product.colors[0] || "Standart";
  const canBuy = product.price !== null && !outOfStock;

  function quickAdd() {
    if (!canBuy) return;
    addToCart({ slug: product.slug, qty: 1, size, color });
    trackCartAddition(product, { slug: product.slug, qty: 1, size, color }, firstAvailable?.price ?? product.price);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 8000);
  }

  return <article className="catalog-card">
    <Link prefetch={false} href={"/urun/" + toProductSeoSlug(product.slug)} className="catalog-card-image">
      <ResponsiveProductImage src={product.image} alt={`Elmas Triko ${product.name}`} sizes="(max-width: 900px) 50vw, 25vw"/>
      {labels.length ? <span>Sepette kampanya</span> : legacy && FLOWER_CARDIGAN_SLUGS.has(product.slug) ? <span>1 ALANA 1 BEDAVA</span> : legacy && isBlackFridayActive() ? <span>BLACK FRIDAY -%25</span> : product.badge && <span>{product.badge}</span>}
    </Link>
    <div className="catalog-card-info">
      <div><Link prefetch={false} href={"/urun/" + toProductSeoSlug(product.slug)}><Heading>{product.name}</Heading></Link><p>{product.colors[0]}</p></div>
      <div className="catalog-price"><span className="bf-sale-price">{legacy && isBlackFridayActive() && !FLOWER_CARDIGAN_SLUGS.has(product.slug) && product.price !== null ? <><del>{formatPrice(product.price)}</del><strong>{formatPrice(blackFridayPrice(product.price))}</strong></> : <strong>{formatPrice(product.price)}</strong>}</span><FavoriteButton slug={product.slug}/></div>
    </div>
    <button
      type="button"
      className={"catalog-quick-add " + (added ? "added" : "")}
      disabled={!canBuy}
      onClick={quickAdd}
    >
      {added ? <><Check size={14}/> Sepete eklendi</> : outOfStock ? "Stokta yok" : product.price === null ? "Fiyat bekleniyor" : <><ShoppingBag size={14}/> Sepete ekle</>}
    </button>
    {added && <div className="catalog-added-note" role="status"><span>{size}{color !== "Standart" ? ` · ${color}` : ""} sepete eklendi.</span><Link href="/sepet">Sepete git →</Link></div>}
  </article>;
}
