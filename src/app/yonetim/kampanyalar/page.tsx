import {requireAdmin} from "@/lib/admin";
import {initialCampaigns, readCampaigns, campaignActive, type Campaign} from "@/lib/store-campaigns";
import {saveCampaign,saveCampaignShipping} from "./actions";
import CampaignForm from "./CampaignForm";
export default async function CampaignsPage({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}) {
  const params=await searchParams;
  const {supabase}=await requireAdmin();
  const [{data:row,error},{data:products,error:productError},{data:categories,error:categoryError},{data:ready,error:readyError}]=await Promise.all([
    supabase.from("site_settings").select("value,updated_at").eq("key","commerce").single(),
    supabase.from("products").select("slug,name").order("name"),
    supabase.from("categories").select("id,name").order("name"),
    supabase.rpc("store_campaign_engine_ready")
  ]);
  let configured:Campaign[]|null=null;
  try{configured=readCampaigns((row?.value as Record<string,unknown>|undefined)?.campaigns);}catch{return <main className="admin-page"><h1>Kampanyalar</h1><p>Kampanya kaydı geçersiz. Teknik destek gerekli.</p></main>;}
  const campaigns=configured??initialCampaigns;
  const commerce=(row?.value||{}) as Record<string,unknown>;
  const permanentFree=Number(commerce.shippingFee)===0&&Number(commerce.freeShippingThreshold)===0;
  const writable=!!row&&!error&&!productError&&!categoryError&&!readyError&&ready===true;
  return <main className="admin-page">
    <div className="admin-page-head"><div><span>SATIŞ & PAZARLAMA</span><h1>Kampanyalar</h1></div><p>Web mağazanız için otomatik sepet indirimleri oluşturun, düzenleyin veya durdurun.</p></div>
    {params.saved&&<div role="status" className="admin-alert">Kampanya ayarları kaydedildi.</div>}
    {params.error&&<div role="alert" className="admin-alert error">{params.error}</div>}
    {!writable&&<div role="alert" className="admin-alert error">Fiyatlandırma altyapısı veya katalog bağlantısı hazır değil. Kayıt işlemleri kapalı.</div>}
    {configured===null&&<section className="admin-section"><h2>İlk kurulum</h2><p>Mevcut ürün kampanyaları ile 2. ürüne %25, 3. ürüne %50 kampanyasını birlikte etkinleştirin. Ücretsiz kargo mevcut ayarlarından korunur.</p><form action={saveCampaign}><input type="hidden" name="version" value={row?.updated_at||""}/><button className="admin-primary-button" name="operation" value="activate_defaults" disabled={!writable}>İlk kampanyaları etkinleştir</button></form></section>}
    <section className="admin-section"><h2>Kampanya kuralları</h2><p>Sepette en yüksek tutarlı tek ürün indirimi otomatik uygulanır; indirim koduyla birleştirilmez. Kargo indirimi ayrıca uygulanabilir. Tarihler Türkiye saatidir.</p>
    {campaigns.map(c=><details key={c.id} className="campaign-admin-item"><summary><strong>{c.name}</strong><span>{configured===null?"Kurulum bekliyor":campaignActive(c)?"Aktif":c.enabled?"Planlı / süresi dolmuş":"Pasif"} · Düzenle</span></summary>
      <CampaignForm campaign={c} products={products||[]} categories={categories||[]} version={row?.updated_at||""} writable={writable&&configured!==null}/>
      {configured!==null&&<form className="campaign-admin-controls" action={saveCampaign}><input type="hidden" name="id" value={c.id}/><input type="hidden" name="version" value={row?.updated_at||""}/><button className="admin-secondary-button" name="operation" value="toggle" disabled={!writable}>{c.enabled?"Durdur":"Etkinleştir"}</button><button className="admin-secondary-button" name="operation" value="delete" disabled={!writable}>Sil</button></form>}
    </details>)}</section>
    <section className="admin-section"><h2>Kargo ayarları</h2><p>Genel kargo kuralı. İsterseniz ücretsiz kargoyu durdurup tutar eşiği belirleyebilirsiniz.</p>
    <form className="campaign-admin-form" action={saveCampaignShipping}><input type="hidden" name="version" value={row?.updated_at||""}/>
      <label>Kargo kuralı<select name="shippingMode" defaultValue={permanentFree?"free":"threshold"}><option value="free">Her siparişte ücretsiz</option><option value="threshold">Belirli tutar üzeri ücretsiz</option></select></label>
      <label>Standart kargo (TL)<input type="number" name="fee" min="0" step=".01" placeholder="Örn. 149" defaultValue={permanentFree?"":Number(commerce.shippingFee??0)}/></label>
      <label>Ücretsiz kargo eşiği (TL)<input type="number" name="threshold" min="0" step=".01" placeholder="Örn. 5000" defaultValue={permanentFree?"":Number(commerce.freeShippingThreshold??5000)}/></label>
      <button className="admin-primary-button" type="submit" disabled={!writable}>Kargo ayarlarını kaydet</button>
    </form></section>
    <section className="admin-section"><h2>Yeni kampanya</h2><CampaignForm products={products||[]} categories={categories||[]} version={row?.updated_at||""} writable={writable&&configured!==null}/></section>
  </main>;
}

