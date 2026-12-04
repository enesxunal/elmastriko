/* eslint-disable @next/next/no-html-link-for-pages */
"use client";
import { useCommerceSettings } from "@/hooks/useCommerceSettings";
import { toProductSeoSlug } from "@/lib/product-seo-slugs";
import { campaignProductLabels } from "@/lib/store-campaigns";
import { FLOWER_CARDIGAN_SLUGS } from "@/lib/four-product-gift";
import { blackFridayPrice, isBlackFridayActive } from "@/lib/black-friday";

import AgencySignature from "./AgencySignature";

import Image from "next/image";
import ResponsiveProductImage from "./ResponsiveProductImage";
import Link from "next/link";
import NewsletterForm from "@/components/NewsletterForm";
import FavoriteButton from "@/components/FavoriteButton";
import StoreHeader from "@/components/StoreHeader";
import { ArrowRight, Camera } from "lucide-react";
import { useState } from "react";

type HomeProduct = {
  slug: string;
  categoryId?: string | null;
  name: string;
  price: number | null;
  image: string;
  colors: string[];
  badge?: string;
};

function displayPrice(price: number | null) {
  if (price === null) return "Fiyat yakında";
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 2,
  }).format(price);
}

const edits = [
  { title: "Kadın Koleksiyonu", eyebrow: "01 / KADIN", image: "/images/edit-modern-classics.webp", href: "/kadin" },
  { title: "Erkek Koleksiyonu", eyebrow: "02 / ERKEK", image: "/images/edit-new-men.webp", href: "/erkek" },
  { title: "Yeni Gelenler", eyebrow: "03 / YENİ", image: "/images/edit-pattern-selection.webp", href: "/yeni-gelenler" },
];

const social = [
  "/images/category-women.webp",
  "/images/signature-knit.webp",
  "/images/edit-modern-classics.webp",
  "/images/product-pattern-cardigan.webp",
];

export default function Home({ initialProducts = [] }: { initialProducts?: HomeProduct[] }) {
  const {campaigns,loading,failed}=useCommerceSettings();
  const legacy=!loading&&!failed&&campaigns===null;
  const [products] = useState<HomeProduct[]>(initialProducts);

  return (
    <main>
      <StoreHeader/>

      <section className="hero">
        <img className="hero-media" src="/images/hero-banner.webp" alt="" fetchPriority="high" loading="eager"/>
        <div className="hero-overlay" />
        <div className="hero-mark">ET</div>
        <div className="hero-index">01 — 04</div>
        <div className="hero-content">
          <p className="eyebrow light">ELMAS TRİKO / FALL WINTER 26</p>
          <h1><span className="hero-brandline">Elmas Triko</span>Dokuyu<br/><em>yeniden</em> yorumla.</h1>
          <p className="hero-copy">Kadın ve erkek koleksiyonlarında sakin renkler, güçlü desenler ve zamansız triko formlar.</p>
          <div className="hero-ctas">
            <a href="/kadin" className="btn btn-light">Kadın koleksiyonu <ArrowRight size={16} /></a>
            <a href="/erkek" className="btn btn-line">Erkek koleksiyonu <ArrowRight size={16} /></a>
          </div>
          <nav className="hero-shop-paths" aria-label="Koleksiyona hızlı erişim"><Link href="/kadin/hirka">Kadın hırkalar</Link><Link href="/erkek">Erkek kazaklar</Link><Link href="/yeni-gelenler">Yeni gelenler</Link></nav>
        </div>
        <a className="scroll-note" href="#manifesto"><span>Keşfet</span><i /></a>
      </section>

      <div className="marquee" aria-hidden="true">
        <div>ELMAS TRİKO — NEW KNITWEAR — WOMEN & MEN — ELMAS TRİKO — NEW KNITWEAR — WOMEN & MEN —</div>
      </div>

      <section className="home-seo-intro" aria-labelledby="elmas-triko-koleksiyonlari">
        <span>ELMAS TRİKO ONLINE MAĞAZA</span>
        <h2 id="elmas-triko-koleksiyonlari">Kadın ve erkek triko koleksiyonları</h2>
        <p>Elmas Triko; kadın ve erkek triko, hırka, kazak ve takım modellerini modern detaylar ve zamansız formlarla bir araya getirir. Yeni sezon ürünlerini inceleyebilir, renk ve beden seçeneklerini karşılaştırarak online sipariş verebilirsiniz.</p>
        <div>
          <Link href="/kadin">Kadın triko modelleri <ArrowRight size={14}/></Link>
          <Link href="/kadin/hirka">Kadın triko hırkalar <ArrowRight size={14}/></Link>
          <Link href="/kadin/kazak">Kadın triko kazaklar <ArrowRight size={14}/></Link>
          <Link href="/yeni-gelenler">Yeni gelenler <ArrowRight size={14}/></Link>
          <Link href="/blog">Triko bakım ve stil rehberi <ArrowRight size={14}/></Link>
        </div>
      </section>

      <section className="manifesto" id="manifesto">
        <div className="manifesto-number">01</div>
        <div className="manifesto-copy">
          <p className="eyebrow dark">MARKA YAKLAŞIMI</p>
          <h2>Giyilen değil,<br/><em>hissedilen</em> triko.</h2>
        </div>
        <div className="manifesto-text">
          <p>Günlük konforu güçlü bir görsel dille buluşturan, uzun süre gardıropta kalacak parçalar tasarlıyoruz.</p>
          <a href="/hakkimizda">Elmas Triko’yu keşfet <ArrowRight size={15}/></a>
        </div>
      </section>

      <section className="gender-stage" id="koleksiyon">
        <a className="gender-card women" id="kadin" href="/kadin">
          <img loading="lazy" decoding="async" src="/images/category-women.webp" alt="Kadın koleksiyonu" />
          <div className="gender-overlay" />
          <div className="gender-top"><span>01</span><span>WOMEN</span></div>
          <div className="gender-bottom"><h3>Kadın</h3><span>Koleksiyonu keşfet <ArrowRight size={16}/></span></div>
        </a>
        <a className="gender-card men" id="erkek" href="/erkek">
          <img loading="lazy" decoding="async" src="/images/elmas-triko-erkek-krem-polo.webp" alt="Erkek koleksiyonu" />
          <div className="gender-overlay" />
          <div className="gender-top"><span>02</span><span>MEN</span></div>
          <div className="gender-bottom"><h3>Erkek</h3><span>Koleksiyonu keşfet <ArrowRight size={16}/></span></div>
        </a>
      </section>

      <section className="products-section" id="yeni">
        <div className="section-heading">
          <div>
            <p className="eyebrow dark">NEW ARRIVALS / 2026</p>
            <h2>Yeni gelenler</h2>
          </div>
          <div className="section-side">
            <p>Sezonun ilk seçkisi. Kadın ve erkek koleksiyonlarından öne çıkan triko parçalar.</p>
            <a href="/yeni-gelenler">Tümünü gör <ArrowRight size={15}/></a>
          </div>
        </div>

        <div className="product-grid">
          {products.map((product, i) => (
            <article className={"product-card product-" + (i + 1)} key={product.name}>
              <a href={"/urun/" + toProductSeoSlug(product.slug)} className="product-image-wrap">
                <ResponsiveProductImage src={product.image} alt={product.name} sizes="(max-width: 768px) 50vw, 25vw"/>
                <span className="product-badge">{campaignProductLabels(campaigns,product).length ? "Sepette kampanya" : legacy && FLOWER_CARDIGAN_SLUGS.has(product.slug) ? "1 ALANA 1 BEDAVA" : product.badge || "Yeni"}</span>
                <span className="quick-add"><ArrowRight size={16}/> Ürünü incele</span>
              </a>
              <div className="product-info">
                <div>
                  <h3>{product.name}</h3>
                  <p>{product.colors?.length ? product.colors.join(" / ") : "Elmas Triko"}</p>
                </div>
                <div className="price-row">
                  <span className="bf-sale-price">{legacy && isBlackFridayActive() && !FLOWER_CARDIGAN_SLUGS.has(product.slug) && product.price !== null ? <><del>{displayPrice(product.price)}</del><strong>{displayPrice(blackFridayPrice(product.price))}</strong></> : <strong>{displayPrice(product.price)}</strong>}</span>
                  <FavoriteButton slug={product.slug}/>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="signature">
        <div className="signature-copy">
          <div className="signature-no">02</div>
          <p className="eyebrow">SIGNATURE KNIT</p>
          <h2>Desen,<br/>Elmas’ın<br/><em>imzası.</em></h2>
          <p>Geometrik yüzeyler, klasik örgü teknikleri ve modern renk birliktelikleri. Markanın karakterini taşıyan güçlü parçalar.</p>
          <a href="/kadin" className="text-link">Kadın koleksiyonunu keşfet <ArrowRight size={16}/></a>
        </div>
        <div className="signature-visual">
          <img loading="lazy" decoding="async" src="/images/signature-knit.webp" alt="Elmas Triko desen seçkisi"/>
          <Image className="signature-emblem" src="/favicon.png" alt="" width={260} height={260}/>
          <span className="vertical-type">ELMAS TRİKO · ISTANBUL</span>
        </div>
      </section>

      <section className="edits-section">
        <div className="edits-header">
          <p className="eyebrow dark">SHOP THE EDIT</p>
          <h2>Tarzına göre keşfet.</h2>
        </div>
        <div className="edits-grid">
          {edits.map((edit, i) => (
            <a className={"edit-card edit-" + (i + 1)} href={edit.href} key={edit.title}>
              <img loading="lazy" decoding="async" src={edit.image} alt={edit.title}/>
              <div className="edit-shade"/>
              <span>{edit.eyebrow}</span>
              <h3>{edit.title}</h3>
              <b>İncele <ArrowRight size={15}/></b>
            </a>
          ))}
        </div>
      </section>

      <section className="story-strip">
        <div className="story-quote">“Triko, yalnızca sıcak tutan bir ürün değil; günlük stilin en güçlü katmanı.”</div>
        <div className="story-meta"><span>ELMAS TRİKO</span><span>EST. 2026</span></div>
      </section>

      <section className="social-section">
        <div className="social-head">
          <div><Camera size={18}/><span>@elmas_triko</span></div>
          <h2>Elmas dünyasından.</h2>
          <a href="https://www.instagram.com/elmas_triko/" target="_blank" rel="noreferrer">Instagram’da takip et <ArrowRight size={15}/></a>
        </div>
        <div className="social-grid">
          {social.map((src, i) => <a href="https://www.instagram.com/elmas_triko/" target="_blank" rel="noreferrer" key={src}><img loading="lazy" decoding="async" src={src} alt={"Elmas Triko stil " + (i+1)}/><span><Camera size={18}/></span></a>)}
        </div>
      </section>

      <section className="service-row">
        <div><b>01</b><span>Güvenli Ödeme</span><small>Kart ve EFT / havale seçenekleri</small></div>
        <div><b>02</b><span>Hızlı Gönderim</span><small>1–2 iş gününde kargoya teslim</small></div>
        <div><b>03</b><span>Kolay İade</span><small>İade ve değişim desteği</small></div>
        <div><b>04</b><span>Müşteri Desteği</span><small>Satış öncesi ve sonrası</small></div>
      </section>

      <section className="newsletter">
        <Image src="/favicon.png" alt="" width={120} height={120}/>
        <p className="eyebrow dark">ELMAS CLUB</p>
        <h2>Yeni koleksiyonlardan<br/>ilk senin haberin olsun.</h2>
        <NewsletterForm/>
        <small>Kaydolarak kampanya ve yenilik e-postalarını almayı kabul edersiniz.</small>
      </section>

      <footer>
        <div className="footer-brand">
          <Image src="/elmas-triko-w.png" alt="Elmas Triko" width={300} height={110}/>
          <p>Kadın ve erkek için modern triko koleksiyonları.</p>
        </div>
        <div className="footer-columns">
          <div><h2>Alışveriş</h2><a href="/kadin">Kadın</a><a href="/erkek">Erkek</a><a href="/yeni-gelenler">Yeni Gelenler</a><a href="/yeni-gelenler">Çok Satanlar</a></div>
          <div><h2>Yardım</h2><a href="/siparis-takip">Sipariş Takibi</a><a href="/kargo-iade">Teslimat – İade – İptal</a><a href="/iletisim">İletişim</a><a href="https://wa.me/905356007011" target="_blank" rel="noopener noreferrer">WhatsApp: 0535 600 70 11</a></div>
          <div><h2>Kurumsal</h2><a href="/hakkimizda">Hakkımızda</a><a href="/kvkk">KVKK</a><a href="/gizlilik">Gizlilik Politikası</a><a href="/mesafeli-satis">Mesafeli Satış Sözleşmesi</a></div>
        </div>
        <div className="footer-bottom"><span>© 2026 ELMAS TRİKO</span><span className="payment-brands" aria-label="Desteklenen kartlar"><b>VISA</b><b>Mastercard</b><b>TROY</b></span><a href="https://www.instagram.com/elmas_triko/" target="_blank" rel="noreferrer">Instagram</a></div>
        <AgencySignature/>
      </footer>
    </main>
  );
}
