import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import { Product, products as fallbackProducts } from "@/lib/catalog";
import { applyProductEditorial } from "@/lib/product-editorial";

type DbProduct = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  gender: "kadin" | "erkek" | "unisex" | null;
  product_type: string | null;
  category_id?: string | null;
  base_price: number | string | null;
  compare_at_price: number | string | null;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
  product_images?: { url: string; sort_order: number; alt_text: string | null; variant_id: string | null }[];
  product_variants?: {
    id: string;
    sku: string | null;
    color: string | null;
    size: string | null;
    price: number | string | null;
    is_active: boolean;
    inventory?: { stock: number; reserved: number }[] | { stock: number; reserved: number } | null;
  }[];
};

function unique(values: (string | null | undefined)[]) {
  return [...new Set(values.filter((v): v is string => Boolean(v)))];
}

function optimizedImage(url: string) {
  return url.startsWith("/images/") && url.endsWith(".png") ? url.replace(/\.png$/, ".webp") : url;
}

function mapDbProduct(row: DbProduct): Product {
  const variants = (row.product_variants || []).filter(v => v.is_active);
  const colorByVariantId = new Map(variants.map(v => [v.id, v.color || null]));
  const media = [...(row.product_images || [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(x => ({
      url: optimizedImage(x.url),
      color: x.variant_id ? (colorByVariantId.get(x.variant_id) || null) : null,
    }));
  const images = media.map(item => item.url);

  const variantPrice = variants.map(v => v.price).find(v => v !== null && v !== undefined);
  const numericPrice = row.base_price ?? variantPrice ?? null;
  const mappedVariants = variants.map(variant => {
    const inv = Array.isArray(variant.inventory) ? variant.inventory[0] : variant.inventory;
    const stock = Number(inv?.stock || 0);
    const reserved = Number(inv?.reserved || 0);
    return {
      id: variant.id,
      sku: variant.sku,
      color: variant.color,
      size: variant.size,
      price: variant.price === null || variant.price === undefined ? null : Number(variant.price),
      stock,
      reserved,
      available: Math.max(0, stock - reserved),
    };
  });

  return {
    slug: row.slug,
    name: row.name,
    categoryId: row.category_id,
    category: row.gender === "erkek" ? "erkek" : "kadin",
    type: row.product_type || "Triko",
    price: numericPrice === null ? null : Number(numericPrice),
    image: images[0] || "/images/product-cream-set.webp",
    images: images.length ? images : ["/images/product-cream-set.webp"],
    media: media.length ? media : [{ url: "/images/product-cream-set.webp", color: null }],
    colors: unique(variants.map(v => v.color)).length ? unique(variants.map(v => v.color)) : ["Standart"],
    sizes: unique(variants.map(v => v.size)).length ? unique(variants.map(v => v.size)) : ["Standart"],
    badge: row.is_featured ? "Öne Çıkan" : undefined,
    // Replace only the three legacy one-line placeholders; genuine catalogue edits take precedence.
    description: (() => {
      const text = row.description?.trim();
      if (text === "Farklı renk seçenekleri ile ısı ve konfor sağlar") {
        const copy: Record<string, string> = {
          "beyaz-kapusonlu-pelus-hirka": "Beyaz kapüşonlu peluş hırka, açık tonuyla günlük kombinlere uyum sağlayan yumuşak dokulu bir parçadır. Beden seçeneklerini, güncel fiyatını ve stok durumunu Elmas Triko online mağazasında inceleyebilirsiniz.",
          "murdum-pelus-kapusonlu-hirka": "Mürdüm kapüşonlu peluş hırka, belirgin rengi ve yumuşak dokusuyla sade kombinlere renk katmak için tercih edilebilir. Beden seçeneklerini, güncel fiyatını ve stok durumunu Elmas Triko online mağazasında inceleyebilirsiniz.",
          "siyah-kapusonlu-pelus-hirka": "Siyah kapüşonlu peluş hırka, farklı renklerle kolayca eşleşebilen ve günlük katmanlı kombinlere uyum sağlayan bir modeldir. Beden seçeneklerini, güncel fiyatını ve stok durumunu Elmas Triko online mağazasında inceleyebilirsiniz.",
        };
        if (copy[row.slug]) return copy[row.slug];
      }
      return text || "Elmas Triko yeni sezon koleksiyonundan seçili parça.";
    })(),
    variants: mappedVariants,
  };
}

// Request-scoped memoization only: never persist stock or prices across requests.
const fetchDbProducts = cache(async function fetchDbProducts() {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("products")
    .select(`
      id, slug, name, description, gender, product_type, category_id, base_price, compare_at_price,
      is_active, is_featured, created_at,
      product_images(url, sort_order, alt_text, variant_id),
      product_variants(id, sku, color, size, price, is_active, inventory(stock, reserved))
    `)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return (data as unknown as DbProduct[]).map(mapDbProduct).map(applyProductEditorial);
});

export async function getProducts(options?: {
  gender?: "kadin" | "erkek";
  query?: string;
  type?: string;
  sort?: "newest" | "price-asc" | "price-desc";
}) {
  const dbProducts = await fetchDbProducts();
  let list = dbProducts.length ? dbProducts : fallbackProducts.map(applyProductEditorial);

  if (options?.gender) list = list.filter(p => p.category === options.gender);
  if (options?.query) {
    const q = options.query.toLocaleLowerCase("tr-TR");
    list = list.filter(p =>
      [p.name, p.description, p.type, ...p.colors]
        .join(" ")
        .toLocaleLowerCase("tr-TR")
        .includes(q)
    );
  }
  if (options?.type) {
    list = list.filter(p => p.type === options.type);
  }

  if (options?.sort === "price-asc") {
    list = [...list].sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
  } else if (options?.sort === "price-desc") {
    list = [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  }

  return list;
}

export async function getProductBySlug(slug: string) {
  const dbProducts = await fetchDbProducts();
  if (dbProducts.length) return dbProducts.find(p => p.slug === slug) || null;
  const backup = fallbackProducts.find(p => p.slug === slug);
  return backup ? applyProductEditorial(backup) : null;
}

export async function getProductTypes(gender?: "kadin" | "erkek") {
  const products = await getProducts({ gender });
  return [...new Set(products.map(p => p.type))].sort((a, b) => a.localeCompare(b, "tr"));
}
