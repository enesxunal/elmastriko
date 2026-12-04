"use server";
import { requireAdmin } from "@/lib/admin";
import { initialCampaigns, readCampaigns, validCampaign, type Campaign } from "@/lib/store-campaigns";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const path="/yonetim/kampanyalar";
const fail=(s:string):never=>redirect(path+"?error="+encodeURIComponent(s));
export async function saveCampaign(fd:FormData) {
  const {supabase,user}=await requireAdmin();
  const {data:ready,error:readyError}=await supabase.rpc("store_campaign_engine_ready");
  if(readyError||ready!==true) fail("Kampanya fiyatlandırma altyapısı henüz etkin değil. Kaydetme yapılmadı.");
  const {data:row,error}=await supabase.from("site_settings").select("value,updated_at").eq("key","commerce").single();
  if(error||!row) return fail("Mağaza ayarları okunamadı.");
  if(String(fd.get("version"))!==row.updated_at) return fail("Ayarlar değişmiş. Sayfayı yenileyip tekrar deneyin.");
  const value=row.value as Record<string,unknown>;
  let campaigns:Campaign[];
  try {campaigns=readCampaigns(value.campaigns)??initialCampaigns;} catch {return fail("Kampanya kaydı geçersiz. Teknik destek ile görüşün.");}
  const id=String(fd.get("id")||crypto.randomUUID());
  const operation=String(fd.get("operation")||"save");
  if(operation==="delete") {
    campaigns=campaigns.filter(c=>c.id!==id);
  } else if(operation==="toggle") {
    campaigns=campaigns.map(c=>c.id===id?{...c,enabled:!c.enabled}:c);
  } else if(operation==="activate_defaults") {
    if(value.campaigns!==undefined&&value.campaigns!==null) return fail("Kampanyalar zaten yapılandırılmış.");
  } else {
    const get=(k:string)=>String(fd.get(k)||"").trim();
    const scope=get("scope") as Campaign["scope"];
    const kind=get("kind") as Campaign["kind"];
    const date=(k:string)=>get(k)?get(k)+":00+03:00":null;
    const campaign:Campaign={
      id,name:get("name"),kind,enabled:fd.has("enabled"),scope,
      targets:scope==="all"?[]:fd.getAll(scope==="products"?"products":"categories").map(String),
      value:kind==="fixed"||kind==="percent"?Number(get("value")):0,
      rates:kind==="tiered"?get("rates").split(",").map(s=>s.trim()===""?NaN:Number(s)):[0,25,50],
      repeat:fd.has("repeat"),minQty:Number(get("minQty")||1),minSubtotal:Number(get("minSubtotal")||0),
      startsAt:date("startsAt"),endsAt:date("endsAt"),
    };
    if(!validCampaign(campaign)) return fail("Kampanya alanlarını kontrol edin. İndirim, kapsam, adet veya tarih geçersiz.");
    if(scope!=="all") {
      const {data,error}=await supabase.from(scope==="products"?"products":"categories").select(scope==="products"?"slug":"id").in(scope==="products"?"slug":"id",campaign.targets);
      if(error||data?.length!==new Set(campaign.targets).size) return fail("Seçilen ürün veya kategori bulunamadı.");
    }
    campaigns=[...campaigns.filter(c=>c.id!==id),campaign];
  }
  try {readCampaigns(campaigns);} catch {return fail("En fazla 50 geçerli kampanya kaydedilebilir.");}
  const {data:saved,error:saveError}=await supabase.from("site_settings").update({value:{...value,campaigns},updated_by:user.id,updated_at:new Date().toISOString()}).eq("key","commerce").eq("updated_at",row.updated_at).select("key");
  if(saveError||saved?.length!==1) return fail("Kayıt yapılamadı veya başka bir yönetici ayarları değiştirdi.");
  await supabase.from("audit_logs").insert({actor_id:user.id,action:operation,entity_type:"store_campaign",entity_id:id,metadata:{campaignCount:campaigns.length}});
  revalidatePath(path); revalidatePath("/sepet"); revalidatePath("/checkout");
  redirect(path+"?saved=1");
}


export async function saveCampaignShipping(fd:FormData) {
  const {supabase,user}=await requireAdmin();
  const {data:ready,error:readyError}=await supabase.rpc("store_campaign_engine_ready");
  if(readyError||ready!==true) return fail("Fiyatlandırma altyapısı henüz etkin değil.");
  const {data:row,error}=await supabase.from("site_settings").select("value,updated_at").eq("key","commerce").single();
  if(error||!row||String(fd.get("version"))!==row.updated_at) return fail("Ayarlar değişmiş. Sayfayı yenileyin.");
  const free=fd.get("shippingMode")==="free";
  const fee=free?0:Number(fd.get("fee")), threshold=free?0:Number(fd.get("threshold"));
  if(!Number.isFinite(fee)||!Number.isFinite(threshold)||fee<0||threshold<0||fee>1000000||threshold>10000000||(!free&&(fee<=0||threshold<=0))) return fail("Kargo ücreti ve ücretsiz kargo eşiği pozitif olmalıdır.");
  const value={...(row.value as Record<string,unknown>),shippingFee:Math.round(fee*100)/100,freeShippingThreshold:Math.round(threshold*100)/100};
  const {data:saved,error:saveError}=await supabase.from("site_settings").update({value,updated_by:user.id,updated_at:new Date().toISOString()}).eq("key","commerce").eq("updated_at",row.updated_at).select("key");
  if(saveError||saved?.length!==1)return fail("Kargo ayarı kaydedilemedi.");
  await supabase.from("audit_logs").insert({actor_id:user.id,action:"update",entity_type:"store_shipping",entity_id:"commerce",metadata:{fee,threshold}});
  revalidatePath(path);redirect(path+"?view=shipping&saved=1");
}
