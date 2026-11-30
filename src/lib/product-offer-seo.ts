import type { Product } from "./catalog";
import { toProductSeoSlug } from "./product-seo-slugs";
import { blackFridayPrice, isBlackFridayActive } from "./black-friday";
import { FLOWER_CARDIGAN_SLUGS } from "./four-product-gift";

type Variant = NonNullable<Product["variants"]>[number];
export function variantLandingPath(slug: string, variantId?: string) {
  const path = `/urun/${encodeURIComponent(toProductSeoSlug(slug))}`;
  return variantId ? `${path}?variant=${encodeURIComponent(variantId)}` : path;
}
export function requestedVariant(product: Product, id: unknown): Variant | undefined {
  return typeof id === "string" ? product.variants?.find(v => v.id === id) : undefined;
}
export function offerPrice(slug: string, base: number | null, now = Date.now()) {
  if (base === null || !Number.isFinite(base) || base < 0) return null;
  return isBlackFridayActive(now) && !FLOWER_CARDIGAN_SLUGS.has(slug) ? blackFridayPrice(base) : base;
}
export function variantImageUrls(product: Product, variant: Variant) {
  const matching = product.media?.filter(item => item.color === variant.color).map(item => item.url) || [];
  return matching.length ? matching : product.images;
}
