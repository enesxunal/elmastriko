"use client";
import {useState} from "react";
import {campaignDateInput,type Campaign} from "@/lib/store-campaigns";
import {saveCampaign} from "./actions";
export default function CampaignForm({campaign:c,products,categories,version,writable}:{campaign?:Campaign;products:{slug:string;name:string}[];categories:{id:string;name:string}[];version:string;writable:boolean}){
  const [kind,setKind]=useState<Campaign["kind"]>(c?.kind||"tiered");
  const [scope,setScope]=useState<Campaign["scope"]>(c?.scope||"all");
  return <form className="campaign-admin-form" action={saveCampaign}>
    <input type="hidden" name="id" value={c?.id||""}/><input type="hidden" name="version" value={version}/>
    <label>Kampanya adı<input name="name" required maxLength={100} defaultValue={c?.name||""} placeholder="Örn. Hafta sonu indirimi"/></label>
    <label>İndirim türü<select name="kind" value={kind} onChange={e=>{setKind(e.target.value as Campaign["kind"]);if(e.target.value==="free_shipping")setScope("all");}}><option value="tiered">Adede göre indirim / X al Y bedava</option><option value="percent">Yüzde indirim</option><option value="fixed">Sabit TL indirim</option><option value="distinct_gift">Farklı ürün al, en ucuzu bedava</option><option value="free_shipping">Ücretsiz kargo</option></select></label>
    {(kind==="percent"||kind==="fixed")&&<label>{kind==="percent"?"İndirim yüzdesi":"İndirim (TL)"}<input name="value" type="number" min="0.01" max={kind==="percent"?99:1000000} step="0.01" required defaultValue={c?.value||10}/></label>}
    {kind==="tiered"&&<><label>Ürün başına indirim oranları (%)<input name="rates" defaultValue={c?.rates.join(",")||"0,25,50"} required/><small>Örn. 0,25,50 veya 1 alana 1 bedava için 0,100. En yüksek indirim en ucuz uygun ürüne uygulanır.</small></label><label className="campaign-check"><input type="checkbox" name="repeat" defaultChecked={c?.repeat||false}/> Her ürün grubunda tekrarla</label></>}
    <label>Minimum {kind==="distinct_gift"?"farklı ürün":"ürün"} adedi<input name="minQty" type="number" min={kind==="distinct_gift"?2:1} max={99} required defaultValue={c?.minQty||(kind==="tiered"?2:1)}/></label>
    <label>Minimum uygun ürün tutarı (TL)<input name="minSubtotal" type="number" min={0} max={10000000} step=".01" required defaultValue={c?.minSubtotal||0}/></label>
    <label>Kapsam<select name="scope" value={scope} onChange={e=>setScope(e.target.value as Campaign["scope"])}><option value="all">Tüm ürünler</option>{kind!=="free_shipping"&&<><option value="products">Seçili ürünler</option><option value="categories">Seçili kategoriler</option></>}</select></label>
    {scope!=="all"&&<fieldset className="campaign-targets"><legend>{scope==="products"?"Ürünler":"Kategoriler"}</legend>{(scope==="products"?products.map(p=>({id:p.slug,name:p.name})):categories).map(p=><label key={p.id} className="campaign-check"><input name={scope} value={p.id} type="checkbox" defaultChecked={c?.targets.includes(p.id)}/>{p.name}</label>)}</fieldset>}
    <label>Başlangıç (isteğe bağlı)<input type="datetime-local" name="startsAt" defaultValue={campaignDateInput(c?.startsAt||null)}/></label>
    <label>Bitiş (boş = süresiz)<input type="datetime-local" name="endsAt" defaultValue={campaignDateInput(c?.endsAt||null)}/></label>
    <label className="campaign-check"><input name="enabled" type="checkbox" defaultChecked={c?.enabled??true}/> Etkin</label>
    <button className="admin-primary-button" type="submit" disabled={!writable}>{c?"Değişiklikleri kaydet":"Kampanya oluştur"}</button>
  </form>;
}

