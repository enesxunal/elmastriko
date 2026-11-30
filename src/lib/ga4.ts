"use client";
import { offerPrice } from "./product-offer-seo";
import { analyticsAllowed } from "./analytics-identity";
import type { Product } from "@/lib/catalog";
import type { CartLine } from "@/components/StoreProvider";

type Item = { item_id: string; item_name: string; price: number; quantity: number; item_category?: string; item_variant?: string };
type CartProduct = {line: CartLine; product: Product; unitPrice: number | null};
declare global { interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void } }
const GA_ID = "G-VSQ8W1YG0W";
let initialized = false;
const pages = new Set<string>();
function setDisabled(disabled: boolean) {
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = disabled;
}
export function syncGaPrivacy() {
  if (typeof window !== "undefined") setDisabled(!analyticsAllowed());
}
function pageLocation() {
  const url = new URL(location.origin + location.pathname.replace(/^(\/hesabim\/siparis)\/[^/]+/, "$1/[siparis]"));
  const params = new URLSearchParams(location.search);
  // Keep standard acquisition parameters; never send order, account or arbitrary query strings.
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id", "gclid", "gbraid", "wbraid"]) {
    const value = params.get(key);
    if (value && value.length <= 256 && !value.includes("@")) url.searchParams.set(key, value);
  }
  return url.href;
}
function pageReferrer() { try { return document.referrer ? new URL(document.referrer).origin : ""; } catch { return ""; } }
function ensureGa() {
  if (!analyticsAllowed()) { syncGaPrivacy(); return false; }
  setDisabled(false);
  if (!initialized) {
    window.dataLayer ||= [];
    window.gtag ||= function () { window.dataLayer!.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA_ID, { send_page_view: false, page_location: pageLocation(), page_referrer: pageReferrer() });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(script);
    initialized = true;
  }
  return true;
}
export function gaEvent(name: string, details: Record<string, unknown>): boolean {
  try {
    if (!ensureGa()) return false;
    window.gtag!("event", name, { ...details, page_location: pageLocation(), page_referrer: pageReferrer() });
    return true;
  } catch { return false; }
}
export function gaPageView(id: string) {
  if (pages.has(id)) return;
  if (gaEvent("page_view", {})) { pages.add(id); if (pages.size > 2000) pages.delete(pages.values().next().value!); }
}
export function gaItem(product: Product, qty=1, price=product.price, color?: string, size?: string): Item | null {
  price = offerPrice(product.slug, price);
  if (price === null || !Number.isFinite(price)) return null;
  const variant = product.variants?.find(v => (v.color || "Standart") === color && (v.size || "Standart") === size);
  return {item_id: variant?.sku || variant?.id || product.slug, item_name: product.name, item_category: product.type, ...(color || size ? {item_variant:[color,size].filter(Boolean).join(" / ")}:{}), price, quantity:qty};
}
export function gaCart(lines: CartProduct[], netSubtotal?: number) {
  const items=lines.map(({line,product,unitPrice})=>gaItem(product,line.qty,unitPrice,line.color,line.size)).filter((v):v is Item=>v!==null);
  const sum = items.reduce((s,i)=>s+i.price*i.quantity,0);
  const value = typeof netSubtotal === "number" && Number.isFinite(netSubtotal) && netSubtotal >= 0 ? Math.round(netSubtotal*100)/100 : Math.round(sum*100)/100;
  // Allocate aggregate cart discount for measurement only; never change order pricing.
  const adjusted = sum > 0 ? items.map(i=>({...i,price:i.price*value/sum})) : items;
  return {currency:"TRY",value,items:adjusted};
}
