import "./campaigns.css";
import Link from "next/link";
import {Plus, Gift, Percent, Truck, Tag, Layers, ShoppingBag, Pencil, ArrowLeft} from "lucide-react";
import {requireAdmin} from "@/lib/admin";
import {initialCampaigns, readCampaigns, campaignActive, type Campaign} from "@/lib/store-campaigns";
import {saveCampaign} from "./actions";
import CampaignForm from "./CampaignForm";
import ShippingForm from "./ShippingForm";
import CampaignControls from "./CampaignControls";
const path="/yonetim/kampanyalar";
const money=(n:number)=>new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY",maximumFractionDigits:2}).format(n);
const date=(v:string)=>new Intl.DateTimeFormat("tr-TR",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Istanbul"}).format(new Date(v));
function describe(c:Campaign){
  if(c.kind==="percent")return {Icon:Percent,title:"Yüzde indirim",rule:"%"+c.value+" indirim"};
  if(c.kind==="fixed")return {Icon:Tag,title:"Sabit tutar",rule:money(c.value)+" indirim"};
  if(c.kind==="free_shipping")return {Icon:Truck,title:"Ücretsiz kargo",rule:c.minSubtotal>0?money(c.minSubtotal)+" ve üzeri":"Ücretsiz kargo"};
  if(c.kind==="distinct_gift")return {Icon:ShoppingBag,title:"En ucuz ürün hediye",rule:c.minQty+" farklı üründe 1 hediye"};
  if(c.repeat&&c.rates.includes(100)&&c.rates.every(r=>r===0||r===100))return {Icon:Gift,title:"Alana bedava",rule:c.rates.filter(r=>r===0).length+" alana "+c.rates.filter(r=>r===100).length+" bedava"};
  return {Icon:Layers,title:"Kademeli indirim",rule:c.rates.map((r,i)=>r>0?(i+1)+". ürüne %"+r:"").filter(Boolean).join(" · ")};
}
export default async function CampaignsPage({searchParams}:{searchParams:Promise<{saved?:string;error?:string;view?:string;edit?:string}>}) {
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
  const permanentFree=commerce.shippingFee!==null&&commerce.freeShippingThreshold!==null&&Number(commerce.shippingFee)===0&&Number(commerce.freeShippingThreshold)===0;
  const writable=!!row&&!error&&!productError&&!categoryError&&!readyError&&ready===true;
  const editing=params.edit?campaigns.find(c=>c.id===params.edit):undefined;
  const editor=params.view==="new"||!!editing;
  const shipping=params.view==="shipping"&&!editor;
  const active=campaigns.filter(c=>campaignActive(c)).length;
  const version=row?.updated_at||"";
  return <main className="admin-page cp-page">
    <div className="admin-page-head cp-page-head"><div><span>SATIŞ & PAZARLAMA</span><h1>{editing?"Kampanyayı düzenle":editor?"Yeni kampanya":shipping?"Kargo ayarları":"Kampanyalar"}</h1><p>Web mağazanızın indirimlerini tek yerden yönetin.</p></div>{editor?<Link className="admin-secondary-button cp-back" href={path}><ArrowLeft size={16}/> Kampanyalara dön</Link>:<Link className="admin-primary-button cp-new" href={path+"?view=new"}><Plus size={17}/> Yeni kampanya</Link>}</div>
    {params.saved&&<div role="status" className="admin-alert">Değişiklikler kaydedildi.</div>}
    {params.error&&<div role="alert" className="admin-alert error">{params.error}</div>}
    {!writable&&<div role="alert" className="admin-alert error">Fiyatlandırma altyapısı veya katalog bağlantısı hazır değil. Kayıt işlemleri kapalı.</div>}
    {configured===null&&<section className="cp-panel"><h2>İlk kurulum</h2><p>Mevcut ürün kampanyaları ile 2. ürüne %25, 3. ürüne %50 kampanyasını birlikte etkinleştirin. Ücretsiz kargo mevcut ayarlarından korunur.</p><form action={saveCampaign}><input type="hidden" name="version" value={version}/><button className="admin-primary-button" name="operation" value="activate_defaults" disabled={!writable}>İlk kampanyaları etkinleştir</button></form></section>}
    {!editor&&<nav className="cp-tabs" aria-label="Kampanya yönetimi"><Link href={path} aria-current={!shipping?"page":undefined} className={!shipping?"active":""}>Kampanyalar <span>{campaigns.length}</span></Link><Link href={path+"?view=shipping"} aria-current={shipping?"page":undefined} className={shipping?"active":""}>Kargo ayarları</Link></nav>}
    {editor?<CampaignForm key={editing?.id||"new"} campaign={editing} products={products||[]} categories={categories||[]} version={version} writable={writable&&configured!==null}/>:shipping?<ShippingForm permanentFree={permanentFree} fee={Number(commerce.shippingFee??0)} threshold={Number(commerce.freeShippingThreshold??0)} version={version} writable={writable}/>:<>
      <div className="cp-stats"><div><span>Toplam kampanya</span><strong>{campaigns.length}</strong></div><div><span>Şu anda aktif</span><strong>{configured===null?0:active}</strong></div><div><span>Genel kargo</span><strong>{permanentFree?"Ücretsiz":"Standart"}</strong><Link href={path+"?view=shipping"}>Ayarları değiştir</Link></div></div>
      <div className="cp-list-head"><div><h2>Mevcut kampanyalar</h2><p>Kampanyayı seçerek düzenleyebilir veya durdurabilirsiniz.</p></div></div>
      <section className="cp-cards">{campaigns.map(c=>{const {Icon,title,rule}=describe(c);const status=configured===null?"Kurulum bekliyor":!c.enabled?"Pasif":campaignActive(c)?"Aktif":c.endsAt&&Date.parse(c.endsAt)<=Date.now()?"Süresi doldu":"Planlandı";return <article className="cp-card" key={c.id}>
        <div className="cp-card-top"><span className="cp-type-icon"><Icon size={20}/></span><span className={"cp-status"+(status==="Aktif"?" active":"")}>{status}</span></div>
        <div className="cp-card-body"><small>{title}</small><h3>{c.name}</h3><strong className="cp-card-rule">{rule}</strong></div>
        <div className="cp-card-info"><span>{c.scope==="all"?"Tüm ürünler":c.targets.length+(c.scope==="products"?" seçili ürün":" seçili kategori")}</span><span>{c.startsAt?"Başlangıç: "+date(c.startsAt):"Hemen başlar"}</span><span>{c.endsAt?"Bitiş: "+date(c.endsAt):"Süresiz"}</span>{c.minSubtotal>0&&<span>En az {money(c.minSubtotal)}</span>}</div>
        <div className="cp-card-footer"><Link className="cp-edit" href={path+"?edit="+encodeURIComponent(c.id)}><Pencil size={14}/> Düzenle</Link>{configured!==null&&<CampaignControls id={c.id} enabled={c.enabled} version={version} writable={writable}/>}</div>
      </article>})}
      {!campaigns.length&&<div className="cp-panel"><p>Henüz kampanya yok.</p><Link className="admin-primary-button" href={path+"?view=new"}>İlk kampanyayı oluştur</Link></div>}</section>
      <p className="cp-list-note">Sepette en avantajlı tek ürün indirimi uygulanır. İndirim koduyla birleştirilmez; kargo indirimi ayrıca uygulanabilir.</p>
    </>}
  </main>;
}

