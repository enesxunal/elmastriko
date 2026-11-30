import { merchantShippingDetails } from "@/lib/merchant-shipping";
import { createPublicClient } from "@/lib/supabase/public";
import { productMetadata } from "@/lib/product-metadata";
import { jsonLd } from "@/lib/json-ld";
import { offerPrice, requestedVariant, variantLandingPath, variantImageUrls } from "@/lib/product-offer-seo";
import type { Metadata } from "next";
import { toCatalogProductSlug, toProductSeoSlug } from "@/lib/product-seo-slugs";
import { notFound } from "next/navigation";
import StoreHeader from "@/components/StoreHeader";
import StoreFooter from "@/components/StoreFooter";
import ProductDetailClient from "@/components/ProductDetailClient";
import ProductCard from "@/components/ProductCard";
import { getProductBySlug, getProducts } from "@/lib/catalog-db";

const siteUrl = "https://www.elmastriko.com";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(toCatalogProductSlug(slug));
  if (!product) return {};
  const { title, description } = productMetadata(product);
  return {
    title,
    description,
    alternates: { canonical: `/urun/${toProductSeoSlug(product.slug)}` },
    openGraph: {
      title,
      description,
      images: product.images?.[0] ? [product.images[0]] : undefined,
      type: "website",
      url: `${siteUrl}/urun/${toProductSeoSlug(product.slug)}`,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: product.images?.[0] ? [product.images[0]] : undefined,
    },
  };
}

export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ variant?: string | string[] }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(toCatalogProductSlug(slug));
  if (!product) notFound();

  const initialVariant = requestedVariant(product, (await searchParams).variant);
  const now = Date.now();
  const [relatedProducts, commerce] = await Promise.all([
    getProducts({ gender: product.category }),
    createPublicClient().from("site_settings").select("value").eq("key", "commerce").maybeSingle(),
  ]);
  const related = relatedProducts.filter(p => p.slug !== product.slug).slice(0, 4);
  const shippingDetails = merchantShippingDetails(commerce.error ? null : commerce.data?.value, now);
  const inStock = product.variants?.length ? product.variants.some(variant => variant.available > 0) : undefined;
  const absoluteImages = product.images.map(src => src.startsWith("http") ? src : siteUrl + src);
  const variantSchemas = (product.variants || []).map(variant => ({
    "@type": "Product",
    name: [product.name, variant.color, variant.size].filter(Boolean).join(" - "),
    sku: variant.sku || variant.id,
    "@id": `${siteUrl}${variantLandingPath(product.slug, variant.id)}#product`,
    color: variant.color || undefined,
    size: variant.size || undefined,
    image: variantImageUrls(product, variant).map(src => src.startsWith("http") ? src : siteUrl + src),
    brand: { "@type": "Brand", name: "Elmas Triko" },
    isVariantOf: { "@id": `${siteUrl}/urun/${toProductSeoSlug(product.slug)}#product` },
    audience: { "@type": "PeopleAudience", suggestedGender: product.category === "kadin" ? "female" : "male" },
    offers: {
      "@type": "Offer",
      url: `${siteUrl}${variantLandingPath(product.slug, variant.id)}`,
      priceCurrency: "TRY",
      price: offerPrice(product.slug, variant.price ?? product.price, now) ?? undefined,
      availability: variant.available > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@id": `${siteUrl}/#organization` },
      shippingDetails,
    },
  }));

  const productSchema = product.variants?.length ? {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    "@id": `${siteUrl}/urun/${toProductSeoSlug(product.slug)}#product`,
    name: product.name,
    description: product.description,
    url: `${siteUrl}/urun/${toProductSeoSlug(product.slug)}`,
    image: absoluteImages,
    category: product.type,
    brand: { "@type": "Brand", name: "Elmas Triko" },
    productGroupID: product.slug,
    variesBy: ["https://schema.org/color", "https://schema.org/size"],
    hasVariant: variantSchemas,
    additionalProperty: [
      { "@type": "PropertyValue", name: "Cinsiyet", value: product.category === "kadin" ? "Kadın" : "Erkek" },
      { "@type": "PropertyValue", name: "Ürün Tipi", value: product.type },
    ],
  } : {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${siteUrl}/urun/${toProductSeoSlug(product.slug)}#product`,
    name: product.name,
    description: product.description,
    url: `${siteUrl}/urun/${toProductSeoSlug(product.slug)}`,
    image: absoluteImages,
    category: product.type,
    brand: { "@type": "Brand", name: "Elmas Triko" },
    color: product.colors.join(", "),
    size: product.sizes.join(", "),
    additionalProperty: [
      { "@type": "PropertyValue", name: "Cinsiyet", value: product.category === "kadin" ? "Kadın" : "Erkek" },
      { "@type": "PropertyValue", name: "Ürün Tipi", value: product.type },
    ],
    ...(product.price !== null ? {
      offers: {
        "@type": "Offer",
        url: `${siteUrl}/urun/${toProductSeoSlug(product.slug)}`,
        priceCurrency: "TRY",
        price: offerPrice(product.slug, product.price, now) ?? undefined,
        seller: { "@id": `${siteUrl}/#organization` },
      shippingDetails,
        itemCondition: "https://schema.org/NewCondition",
        ...(inStock !== undefined ? {
          availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        } : {}),
      },
    } : {}),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: siteUrl },
      { "@type": "ListItem", position: 2, name: product.category === "kadin" ? "Kadın" : "Erkek", item: `${siteUrl}/${product.category}` },
      { "@type": "ListItem", position: 3, name: product.name, item: `${siteUrl}/urun/${toProductSeoSlug(product.slug)}` },
    ],
  };

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(productSchema) }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }}/>
    <StoreHeader/>
    <main className="product-page">
      <ProductDetailClient key={initialVariant?.id || product.slug} product={product} initialVariantId={initialVariant?.id}/>
    </main>
    <section className="product-seo-copy" aria-labelledby="product-seo-heading">
      <span>ELMAS TRİKO ÜRÜN DETAYI</span>
      <h2 id="product-seo-heading">{product.name} hakkında</h2>
      <p>{product.description} Bu {product.category === "kadin" ? "kadın" : "erkek"} {product.type.toLocaleLowerCase("tr-TR")} modeli {product.colors.join(", ")} renk seçenekleri ve {product.sizes.join(", ")} beden seçenekleriyle sunulur. Güncel stok ve fiyat bilgisini ürün seçim alanından kontrol edebilirsiniz.</p>
    </section>
    {related.length > 0 && <section className="related-section"><div className="related-head"><span>TAMAMLAYAN PARÇALAR</span><h2>Bunları da sevebilirsiniz.</h2></div><div className="catalog-grid">{related.map(p => <ProductCard key={p.slug} product={p} headingLevel={3}/>)}</div></section>}
    <StoreFooter/>
  </>;
}
