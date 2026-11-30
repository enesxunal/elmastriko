import type { Product } from "./catalog";

// Distinguish separately listed designs, not a customer's currently selected variant.
// Stable catalog identifiers remain unchanged; editorial product names still win.
const designLabels: Readonly<Record<string, {name: string; label: string}>> = {
  "cizgi-detayli-triko-kazak-kahverengi": {name:"Kontrast Çizgili Erkek Triko Kazak",label:"Kahverengi"},
  "cizgi-detayli-triko-kazak": {name:"Kontrast Çizgili Erkek Triko Kazak",label:"Siyah"},
  "cizgi-detayli-triko-kazak-bordo": {name:"Kontrast Çizgili Erkek Triko Kazak",label:"Bordo"},
  "cizgi-detayli-triko-kazak-beyaz": {name:"Kontrast Çizgili Erkek Triko Kazak",label:"Beyaz"},
  "kahve-vizon-cicek-desenli-kapusonlu-hirka": {name:"Çiçek Desenli Kapüşonlu Kadın Hırka",label:"Kahve Vizon"},
  "elmas-urun-6": {name:"Çiçek Desenli Kapüşonlu Kadın Hırka",label:"Ekru Vizon"},
  "siyah-gri-cicek-desenli-kapusonlu-hirka": {name:"Çiçek Desenli Kapüşonlu Kadın Hırka",label:"Siyah Gri"},
  "siyah-kapusonlu-pelus-hirka": {name:"Kapüşonlu Peluş Kadın Hırka",label:"Siyah"},
  "beyaz-kapusonlu-pelus-hirka": {name:"Kapüşonlu Peluş Kadın Hırka",label:"Beyaz"},
  "murdum-pelus-kapusonlu-hirka": {name:"Kapüşonlu Peluş Kadın Hırka",label:"Mürdüm"},
  "haki-geometrik-desenli-hirka": {name:"Geometrik Desenli Gold Düğmeli Hırka",label:"Haki"},
  "elmas-urun-7": {name:"Geometrik Desenli Gold Düğmeli Hırka",label:"Vizon"},
  "murdum-geometrik-desenli-hirka": {name:"Geometrik Desenli Gold Düğmeli Hırka",label:"Mürdüm"},
  "modern-fit-bordo-triko-kazak": {name:"Modern Fit Erkek Bisiklet Yaka Triko Kazak",label:"Bordo"},
  "modern-fit-ekru-triko-kazak": {name:"Modern Fit Erkek Bisiklet Yaka Triko Kazak",label:"Ekru"},
  "v-yaka-detay-bluz": {name:"V Yaka Detay Bluz",label:"Taş"},
  "v-yaka-triko-bluz": {name:"V Yaka Detay Bluz",label:"Bej"},
};
type MetadataProduct = Pick<Product,"slug"|"name"|"type"|"category"|"colors"|"description">;
export function productMetadata(product: MetadataProduct) {
  const design = designLabels[product.slug];
  const title = design?.name === product.name ? `${design.label} ${product.name}` : product.name;
  const audience = product.category === "kadin" ? "kadın" : "erkek";
  const colors = product.colors.filter(Boolean).slice(0,3).join(", ");
  const base = `${title} - Elmas Triko ${audience} ${product.type.toLocaleLowerCase("tr-TR")} modeli.`;
  const detail = colors ? ` ${colors} renk seçeneklerini, beden, fiyat ve güncel stok bilgisini online inceleyin.` : " Beden, fiyat ve güncel stok bilgisini online inceleyin.";
  const full = base + detail;
  const description = full.length <= 158 ? full : full.slice(0,155).replace(/\s+\S*$/, "").trim() + "...";
  return {title, description};
}
