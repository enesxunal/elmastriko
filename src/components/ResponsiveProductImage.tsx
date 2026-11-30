"use client";
import Image from "next/image";
import { useState } from "react";

export function canOptimizeProductImage(src: string): boolean {
  if (/^\/images\/[a-z0-9_./%-]+\.(webp|png|jpe?g|avif)$/i.test(src)) return true;
  try {
    const url = new URL(src);
    return url.protocol === "https:" && url.hostname === "media.elmastriko.com" && !url.port && !url.username && !url.password && !url.search && !url.hash && url.pathname.startsWith("/products/") && /\.(webp|png|jpe?g|avif)$/i.test(url.pathname);
  } catch { return false; }
}

export default function ResponsiveProductImage({src,alt,sizes,eager=false}:{src:string;alt:string;sizes:string;eager?:boolean}) {
  const [failedSource,setFailedSource]=useState<string|null>(null);
  const [failedOriginal,setFailedOriginal]=useState<string|null>(null);
  const placeholder="/images/product-placeholder.svg";
  if (!src || src===placeholder || failedOriginal===src) return <img src={placeholder} alt={alt ? "Ürün görseli şu anda yüklenemiyor" : ""} width={900} height={1200} loading={eager?"eager":"lazy"} decoding="async"/>;
  // Unknown origins and image optimization failures retain the original image.
  if (!canOptimizeProductImage(src) || failedSource===src) return <img src={src} alt={alt} loading={eager?"eager":"lazy"} fetchPriority={eager?"high":undefined} decoding="async" onError={()=>setFailedOriginal(src)}/>;
  return <Image src={src} alt={alt} width={900} height={1200} sizes={sizes} loading={eager?"eager":"lazy"} fetchPriority={eager?"high":undefined} onError={()=>setFailedSource(src)}/>;
}
