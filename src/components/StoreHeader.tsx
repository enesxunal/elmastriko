"use client";

import { useCommerceSettings } from "@/hooks/useCommerceSettings";
import { campaignActive } from "@/lib/store-campaigns";
import BlackFridayCountdown from "./BlackFridayCountdown";
import Image from "next/image";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Heart, Search, ShoppingBag, UserRound } from "lucide-react";
import { useStore } from "./StoreProvider";

export default function StoreHeader() {
  const { shippingCampaignActive, loading, freeShippingThreshold, campaigns } = useCommerceSettings();
  const { cartCount, favorites } = useStore();
  const menuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      const menu = menuRef.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menuRef.current?.open) {
        menuRef.current.open = false;
        menuRef.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);


  return (
    <>
      {campaigns===null&&<BlackFridayCountdown/>}
      {campaigns?.filter(c=>c.kind!=="free_shipping"&&c.scope==="all"&&campaignActive(c)).length ? <div className="store-campaign-announcement"><Link href="/sepet">{campaigns.filter(c=>c.kind!=="free_shipping"&&c.scope==="all"&&campaignActive(c)).map(c=>c.name).join(" · ")} · Sepette otomatik indirim</Link></div> : null}
      <div className="topbar">
        <span>{shippingCampaignActive ? "Tüm siparişlerde ücretsiz kargo" : loading ? "Türkiye içi gönderim" : `${freeShippingThreshold.toLocaleString("tr-TR")} TL ve üzeri ücretsiz kargo`}</span>
        <span className="topbar-center">Yeni sezon · 2026</span>
        <span>Güvenli ödeme</span>
      </div>

      <header className="site-header">
        <details className="mobile-menu" ref={menuRef}>
          <summary aria-label="Menüyü aç"><span/><span/></summary>
          <div className="mobile-menu-panel" onClick={event => {
            if (event.target instanceof Element && event.target.closest("a") && menuRef.current) {
              menuRef.current.open = false;
            }
          }}>
            <div className="mobile-menu-title">Koleksiyonlar</div>

            <div className="mobile-menu-group">
              <Link className="mobile-menu-parent" href="/kadin">Kadın <ArrowRight size={16}/></Link>
              <div className="mobile-subgrid">
                <Link href="/kadin/yeni-gelenler">Yeni Gelenler</Link>
                <Link href="/kadin/hirka">Hırkalar</Link>
                <Link href="/kadin/kazak">Kazaklar</Link>
                <Link href="/kadin/takim">Takımlar</Link>
                <Link href="/kadin">Triko</Link>
              </div>
            </div>

            <div className="mobile-menu-group">
              <Link className="mobile-menu-parent" href="/erkek">Erkek <ArrowRight size={16}/></Link>
              <div className="mobile-subgrid">
                <Link href="/erkek/yeni-gelenler">Yeni Gelenler</Link>
                <Link href="/erkek?type=Kazak">Kazaklar</Link>
                <Link href="/erkek">Tüm Erkek</Link>
              </div>
            </div>

            <div className="mobile-feature-links">
              <Link href="/yeni-gelenler">Yeni Gelenler <ArrowRight size={14}/></Link>
              <Link href="/yeni-gelenler">Elmas Seçkisi <ArrowRight size={14}/></Link>
            </div>

            <div className="mobile-menu-secondary">
              <Link href="/hesabim">Hesabım</Link>
              <Link href="/favoriler">Favoriler</Link>
              <Link href="/siparis-takip">Sipariş Takibi</Link>
            </div>
          </div>
        </details>

        <nav className="nav-left" aria-label="Ana menü">
          <div className="mega-trigger">
            <Link className="mega-link" href="/kadin">Kadın</Link>
            <div className="mega-menu">
              <div className="mega-menu-inner">
                <div className="mega-kicker">Kadın Koleksiyonu</div>
                <div className="mega-column">
                  <h4>Giyim</h4>
                  <Link href="/kadin/yeni-gelenler">Yeni Gelenler</Link>
                  <Link href="/kadin/hirka">Hırkalar</Link>
                  <Link href="/kadin/kazak">Kazaklar</Link>
                  <Link href="/kadin/takim">Takımlar</Link>
                  <Link href="/kadin">Triko</Link>
                </div>
                <div className="mega-column">
                  <h4>Keşfet</h4>
                  <Link href="/kadin/yeni-gelenler">Yeni Gelenler</Link>
                  <Link href="/kadin">Tüm Kadın</Link>
                </div>
                <Link className="mega-editorial" href="/kadin">
                  <img src="/images/category-women.webp" alt="Kadın koleksiyonu" loading="lazy" decoding="async" fetchPriority="low"/>
                  <div><span>Yeni sezon</span><strong>Kadın / 2026</strong><b>Keşfet <ArrowRight size={14}/></b></div>
                </Link>
              </div>
            </div>
          </div>

          <div className="mega-trigger">
            <Link className="mega-link" href="/erkek">Erkek</Link>
            <div className="mega-menu">
              <div className="mega-menu-inner">
                <div className="mega-kicker">Erkek Koleksiyonu</div>
                <div className="mega-column">
                  <h4>Giyim</h4>
                  <Link href="/erkek/yeni-gelenler">Yeni Gelenler</Link>
                  <Link href="/erkek?type=Kazak">Kazaklar</Link>
                </div>
                <div className="mega-column">
                  <h4>Keşfet</h4>
                  <Link href="/erkek/yeni-gelenler">Yeni Gelenler</Link>
                  <Link href="/erkek">Tüm Erkek</Link>
                </div>
                <Link className="mega-editorial" href="/erkek">
                  <img src="/images/elmas-triko-erkek-krem-polo.webp" alt="Erkek koleksiyonu" loading="lazy" decoding="async" fetchPriority="low"/>
                  <div><span>Yeni sezon</span><strong>Erkek / 2026</strong><b>Keşfet <ArrowRight size={14}/></b></div>
                </Link>
              </div>
            </div>
          </div>

          <Link href="/yeni-gelenler">Yeni Gelenler</Link>
        </nav>

        <Link className="brand" href="/" aria-label="Elmas Triko ana sayfa">
          <Image src="/elmas-triko.png" alt="Elmas Triko" width={290} height={105} priority />
        </Link>

        <div className="header-right">
          <div className="mega-trigger collection-trigger">
            <Link className="collection-link mega-link" href="/yeni-gelenler">Koleksiyonlar</Link>
            <div className="mega-menu">
              <div className="mega-menu-inner collections-mega">
                <div className="mega-kicker">Elmas Edit</div>
                <Link className="collection-tile" href="/yeni-gelenler"><span>01</span><strong>Yeni Sezon</strong><small>Son eklenen parçalar</small></Link>
                <Link className="collection-tile" href="/kadin"><span>02</span><strong>Signature Knit</strong><small>Kadın koleksiyonunu keşfet</small></Link>
                <Link className="collection-tile" href="/erkek"><span>03</span><strong>Modern Klasikler</strong><small>Erkek koleksiyonunu keşfet</small></Link>
                <Link className="collection-tile dark" href="/yeni-gelenler"><span>04</span><strong>Tüm Koleksiyonlar</strong><small>Güncel ürünleri keşfet</small></Link>
              </div>
            </div>
          </div>

          <div className="header-actions">
            <Link aria-label="Ara" href="/arama"><Search size={19} strokeWidth={1.5}/></Link>
            <Link aria-label="Hesabım" href="/hesabim"><UserRound size={19} strokeWidth={1.5}/></Link>
            <Link aria-label="Favoriler" href="/favoriler"><Heart size={19} strokeWidth={1.5}/>{favorites.length > 0 && <span className="cart-dot">{favorites.length}</span>}</Link>
            <Link aria-label="Sepet" href="/sepet"><ShoppingBag size={19} strokeWidth={1.5}/>{cartCount > 0 && <span className="cart-dot">{cartCount}</span>}</Link>
          </div>
        </div>
      </header>
    </>
  );
}
