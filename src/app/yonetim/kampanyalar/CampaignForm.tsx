"use client";
import {useState} from "react";
import {useFormStatus} from "react-dom";
import Link from "next/link";
import {Percent, Tag, Gift, Layers, Truck, ShoppingBag, Plus, X, ChevronDown, Check} from "lucide-react";
import {bestCampaign, campaignDateInput, validCampaign, type Campaign} from "@/lib/store-campaigns";
import {saveCampaign} from "./actions";

type Mode=Campaign["kind"]|"bogo";
type Option={id:string;name:string};
const modes=[
  {id:"percent",title:"Yüzde indirim",description:"Örn. tüm ürünlerde %20",Icon:Percent},
  {id:"fixed",title:"TL indirim",description:"Örn. sepette 200 TL",Icon:Tag},
  {id:"bogo",title:"Alana bedava",description:"Örn. 1 alana 1 bedava",Icon:Gift},
  {id:"tiered",title:"Kademeli indirim",description:"2. ürüne %25, 3. ürüne %50",Icon:Layers},
  {id:"distinct_gift",title:"En ucuz ürün hediye",description:"Örn. 4 farklı ürün al",Icon:ShoppingBag},
  {id:"free_shipping",title:"Ücretsiz kargo",description:"Tüm veya belirli tutar üzeri sepetler",Icon:Truck}
] as const;
const money=(n:number)=>new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY",maximumFractionDigits:2}).format(n);
const back="/yonetim/kampanyalar";
function Submit({disabled,editing}:{disabled:boolean;editing:boolean}){
  const {pending}=useFormStatus();
  return <button type="submit" className="admin-primary-button cp-submit" disabled={disabled||pending}>{pending?"Kaydediliyor…":editing?"Değişiklikleri kaydet":"Kampanyayı oluştur"}</button>;
}
function TargetPicker({options,selected,onChange,name}:{options:Option[];selected:string[];onChange:(v:string[])=>void;name:string}){
  const [query,setQuery]=useState("");
  const filtered=options.filter(p=>p.name.toLocaleLowerCase("tr-TR").includes(query.toLocaleLowerCase("tr-TR")));
  return <div className="cp-target-picker">
    <div className="cp-target-head"><input aria-label="Ürün veya kategori ara" placeholder="Ara..." value={query} onChange={e=>setQuery(e.target.value)}/><span>{selected.length} seçildi</span></div>
    <div className="cp-target-list">{filtered.length?filtered.map(p=><label key={p.id} className="cp-target"><input type="checkbox" checked={selected.includes(p.id)} onChange={e=>onChange(e.target.checked?[...selected,p.id]:selected.filter(id=>id!==p.id))}/><span>{p.name}</span></label>):<p>Sonuç bulunamadı.</p>}</div>
    {selected.map(id=><input key={id} type="hidden" name={name} value={id}/>)}
    {selected.some(id=>!options.some(p=>p.id===id))&&<p className="cp-help">Bazı eski seçimler katalogda bulunamadı. <button type="button" className="cp-text-button" onClick={()=>onChange(selected.filter(id=>options.some(p=>p.id===id)))}>Eksik seçimleri kaldır</button></p>}
  </div>;
}
export default function CampaignForm({campaign:c,products,categories,version,writable}:{campaign?:Campaign;products:{slug:string;name:string}[];categories:Option[];version:string;writable:boolean}){
  const giftPreset=!!c&&c.kind==="tiered"&&c.repeat&&c.rates.includes(100)&&c.rates.every(r=>r===0||r===100);
  const [mode,setMode]=useState<Mode>(giftPreset?"bogo":c?.kind||"tiered");
  const [name,setName]=useState(c?.name||"");
  const [scope,setScope]=useState<Campaign["scope"]>(c?.scope||"all");
  const [selectedProducts,setSelectedProducts]=useState(c?.scope==="products"?c.targets:[]);
  const [selectedCategories,setSelectedCategories]=useState(c?.scope==="categories"?c.targets:[]);
  const [rates,setRates]=useState<string[]>((c?.rates||[0,25,50]).map(String));
  const [buy,setBuy]=useState(giftPreset?String(c!.rates.filter(r=>r===0).length):"1");
  const [get,setGet]=useState(giftPreset?String(c!.rates.filter(r=>r===100).length):"1");
  const [value,setValue]=useState(String(c?.value||20));
  const [minQty,setMinQty]=useState(String(c?.minQty||2));
  const [minSubtotal,setMinSubtotal]=useState(String(c?.minSubtotal||0));
  const [repeat,setRepeat]=useState(c?.repeat||false);
  const [enabled,setEnabled]=useState(c?.enabled??true);
  const [timing,setTiming]=useState<"always"|"scheduled">(c?.startsAt||c?.endsAt?"scheduled":"always");
  const [start,setStart]=useState(campaignDateInput(c?.startsAt||null));
  const [end,setEnd]=useState(campaignDateInput(c?.endsAt||null));
  const [advanced,setAdvanced]=useState(!!c&&(c.minSubtotal>0||(c.kind==="tiered"&&c.repeat&&!giftPreset)||(c.kind!=="distinct_gift"&&c.minQty!==(c.kind==="tiered"?2:1)&&!giftPreset)));
  const kind=mode==="bogo"?"tiered":mode;
  const validGift=Number.isInteger(Number(buy))&&Number(buy)>=1&&Number.isInteger(Number(get))&&Number(get)>=1&&Number(buy)+Number(get)<=10;
  const numericRates=mode==="bogo"?(validGift?[...Array(Number(buy)).fill(0),...Array(Number(get)).fill(100)] as number[]:[NaN,NaN]):mode==="tiered"?rates.map(s=>s.trim()===""?NaN:Number(s)):[0,25,50];
  const effectiveQty=mode==="bogo"?(c&&giftPreset&&buy===String(c.rates.filter(r=>r===0).length)&&get===String(c.rates.filter(r=>r===100).length)?Number(minQty):Number(buy)+Number(get)):Number(minQty);
  const targets=scope==="products"?selectedProducts:scope==="categories"?selectedCategories:[];
  const previewCampaign:Campaign={id:c?.id||"preview",name:name.trim()||"Örnek kampanya",enabled:true,kind,scope:mode==="free_shipping"?"all":scope,targets:mode==="free_shipping"?[]:targets,value:kind==="percent"||kind==="fixed"?Number(value):0,rates:numericRates,repeat:mode==="bogo"?true:mode==="tiered"&&repeat,minQty:effectiveQty,minSubtotal:Number(minSubtotal),startsAt:null,endsAt:null};
  const ruleValid=validCampaign(previewCampaign);
  const exampleCount=Math.min(99,Math.max(1,Number.isInteger(effectiveQty)?effectiveQty:1,kind==="tiered"?numericRates.length:kind==="free_shipping"?1:3));
  const sample=Array.from({length:exampleCount},(_,i)=>({slug:"ornek-"+i,qty:1,unitPrice:1000,categoryId:"ornek"}));
  const quote=ruleValid?bestCampaign([{...previewCampaign,scope:"all",targets:[]}],sample):null;
  const dateValid=timing==="always"||((!!start||!!end)&&(!start||!end||start<end));
  function chooseMode(next:Mode){
    if(next===mode)return;
    setMode(next);
    setMinQty(next==="distinct_gift"?"4":next==="tiered"?"2":next==="bogo"?"2":"1");
    if(next==="free_shipping")setScope("all");
    if(next==="tiered"){setRates(["0","25","50"]);setRepeat(false);}
    if(next==="bogo"){setBuy("1");setGet("1");}
    if(next==="percent")setValue("20");
    if(next==="fixed")setValue("200");
  }
  return <form className="cp-editor" action={saveCampaign}>
    <input type="hidden" name="id" value={c?.id||""}/><input type="hidden" name="version" value={version}/><input type="hidden" name="kind" value={kind}/><input type="hidden" name="rates" value={numericRates.join(",")}/><input type="hidden" name="minQty" value={String(effectiveQty)}/><input type="hidden" name="minSubtotal" value={minSubtotal}/><input type="hidden" name="scope" value={mode==="free_shipping"?"all":scope}/>
    {previewCampaign.repeat&&<input type="hidden" name="repeat" value="on"/>}
    <div className="cp-editor-main">
      <section className="cp-panel"><div className="cp-step"><span>1</span><div><h2>Kampanya türü</h2><p>Nasıl bir indirim yapmak istiyorsunuz?</p></div></div>
        <div className="cp-mode-grid" role="group" aria-label="Kampanya türü">{modes.map(({id,title,description,Icon})=><button key={id} type="button" aria-pressed={mode===id} className={"cp-mode"+(mode===id?" selected":"")} onClick={()=>chooseMode(id)}><div className="cp-mode-top"><Icon size={19}/>{mode===id&&<Check size={16}/>}</div><strong>{title}</strong><small>{description}</small></button>)}</div>
        <label className="cp-field">Kampanya adı<input name="name" required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="Örn. Çok al, az öde"/><small>Müşteriler bu adı sepetlerinde görür.</small></label>
      </section>
      <section className="cp-panel"><div className="cp-step"><span>2</span><div><h2>İndirim kuralları</h2><p>İndirim miktarını belirleyin.</p></div></div>
        {(mode==="percent"||mode==="fixed")&&<label className="cp-field">{mode==="percent"?"İndirim oranı (%)":"İndirim tutarı (TL)"}<input name="value" type="number" min=".01" max={mode==="percent"?99:1000000} step=".01" required value={value} onChange={e=>setValue(e.target.value)}/></label>}
        {mode==="tiered"&&<><div className="cp-tiers">{rates.map((rate,i)=><div className="cp-tier" key={i}><span className="cp-tier-label">{i+1}. ürün</span><div className="cp-percent-input"><input aria-label={String(i+1)+". ürün indirim yüzdesi"} type="number" min={i===0?0:Number(rates[i-1])||0} max={100} step=".01" required value={rate} disabled={i===0} onChange={e=>setRates(r=>r.map((v,j)=>j===i?e.target.value:v))}/><span>%</span></div>{i===0?<small>Normal fiyat</small>:<small>İndirim</small>}{i>=2&&<button className="cp-icon-button" type="button" aria-label={String(i+1)+". ürün kademesini kaldır"} onClick={()=>setRates(r=>r.filter((_,j)=>j!==i))}><X size={16}/></button>}</div>)}</div><button className="cp-text-button" type="button" disabled={rates.length>=10} onClick={()=>setRates(r=>[...r,r.at(-1)||"0"])}><Plus size={16}/> Ürün kademesi ekle</button><p className="cp-help">En yüksek indirim en ucuz uygun ürüne uygulanır. Oranlar azalan sırada olamaz.</p></>}
        {mode==="bogo"&&<><div className="cp-two"><label className="cp-field">Kaç ürün alana?<input type="number" min={1} max={9} step={1} required value={buy} onChange={e=>setBuy(e.target.value)}/></label><label className="cp-field">Kaç ürün bedava?<input type="number" min={1} max={9} step={1} required value={get} onChange={e=>setGet(e.target.value)}/></label></div><p className="cp-help">Her grupta ucuz ürünler hediye edilir. Grup toplamı en fazla 10 ürün.</p></>}
        {mode==="distinct_gift"&&<><label className="cp-field">Kaç farklı ürün alınmalı?<input type="number" min={2} max={99} step={1} required value={minQty} onChange={e=>setMinQty(e.target.value)}/></label><p className="cp-help">Koşul sağlandığında en ucuz ürünün bir adedi ücretsiz olur.</p></>}
        {mode==="free_shipping"&&<label className="cp-field">Ücretsiz kargo için minimum sepet (TL)<input type="number" min={0} max={10000000} step=".01" value={minSubtotal} onChange={e=>setMinSubtotal(e.target.value)} required/><small>Her sipariş için ücretsiz kargo istiyorsanız 0 bırakın.</small></label>}
        <details className="cp-advanced" open={advanced} onToggle={e=>setAdvanced(e.currentTarget.open)}><summary>Gelişmiş ayarlar <ChevronDown size={15}/></summary><div className="cp-two">
          {mode!=="distinct_gift"&&mode!=="bogo"&&<label className="cp-field">En az ürün adedi<input type="number" min={1} max={99} required value={minQty} onChange={e=>setMinQty(e.target.value)}/></label>}
          {mode!=="free_shipping"&&<label className="cp-field">Minimum uygun ürün tutarı (TL)<input type="number" min={0} max={10000000} step=".01" required value={minSubtotal} onChange={e=>setMinSubtotal(e.target.value)}/></label>}
          {mode==="tiered"&&<label className="cp-check"><input type="checkbox" checked={repeat} onChange={e=>setRepeat(e.target.checked)}/> İndirimi sonraki ürün gruplarında tekrarla</label>}
        </div></details>
      </section>
      {mode!=="free_shipping"&&<section className="cp-panel"><div className="cp-step"><span>3</span><div><h2>Hangi ürünlerde geçerli?</h2><p>Kampanyanın kapsamını seçin.</p></div></div><div className="cp-radio-stack">{([{id:"all",label:"Tüm ürünler"},{id:"categories",label:"Belirli kategoriler"},{id:"products",label:"Seçili ürünler"}] as const).map(o=><label key={o.id} className={"cp-radio"+(scope===o.id?" selected":"")}><input type="radio" name="scope-ui" checked={scope===o.id} onChange={()=>setScope(o.id)}/>{o.label}</label>)}</div>
        {scope==="products"&&<TargetPicker key="products" options={products.map(p=>({id:p.slug,name:p.name}))} selected={selectedProducts} onChange={setSelectedProducts} name="products"/>}
        {scope==="categories"&&<TargetPicker key="categories" options={categories} selected={selectedCategories} onChange={setSelectedCategories} name="categories"/>}
      </section>}
      <section className="cp-panel"><div className="cp-step"><span>{mode==="free_shipping"?3:4}</span><div><h2>Kampanya süresi</h2><p>Ne zaman geçerli olacağını belirleyin.</p></div></div>
        <div className="cp-radio-stack"><label className={"cp-radio"+(timing==="always"?" selected":"")}><input type="radio" name="timing-ui" checked={timing==="always"} onChange={()=>setTiming("always")}/> Süresiz</label><label className={"cp-radio"+(timing==="scheduled"?" selected":"")}><input type="radio" name="timing-ui" checked={timing==="scheduled"} onChange={()=>setTiming("scheduled")}/> Tarih aralığı / planlı</label></div>
        {timing==="scheduled"&&<div className="cp-two"><label className="cp-field">Başlangıç (boş = hemen)<input name="startsAt" type="datetime-local" value={start} onChange={e=>setStart(e.target.value)}/></label><label className="cp-field">Bitiş (boş = süresiz)<input name="endsAt" type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)}/></label><small className="cp-help">Tarihler Türkiye saatine göredir.</small></div>}
        <label className="cp-check cp-enable"><input type="checkbox" name="enabled" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> Kaydettikten sonra kampanyayı etkinleştir</label>
      </section>
    </div>
    <aside className="cp-preview cp-panel"><div className="cp-preview-eyebrow">CANLI ÖNİZLEME</div><h2>{name.trim()||"Yeni kampanya"}</h2><p>Her biri 1.000 TL olan {exampleCount} uygun {mode==="distinct_gift"?"farklı ürün":"ürün"} üzerinden örnek hesap.</p>
      <div className="cp-preview-line"><span>Ara toplam</span><strong>{money(exampleCount*1000)}</strong></div>
      {quote&&<><div className="cp-preview-line"><span>İndirim</span><strong className="cp-green">−{money(quote.amount)}</strong></div><div className="cp-preview-total"><span>Ürün toplamı</span><strong>{money(exampleCount*1000-quote.amount)}</strong></div>{mode==="free_shipping"&&<p className="cp-help">{quote.freeShipping?"Bu örnekte kargo ücretsiz.":"Bu örnek ücretsiz kargo koşulunu karşılamıyor."}</p>}</>}
      {!ruleValid&&<p className="cp-validation">İndirim oranlarını, adetleri ve ürün seçimini kontrol edin.</p>}
      {!dateValid&&<p className="cp-validation">Geçerli bir başlangıç veya bitiş tarihi seçin.</p>}
      <p className="cp-help">Örnek hesap yalnızca bu kampanyayı gösterir. Kargo ve diğer kampanyalar hariçtir.</p>
      <div className="cp-preview-actions"><Submit disabled={!writable||!ruleValid||!name.trim()||!dateValid} editing={!!c}/><Link className="cp-cancel" href={back}>Vazgeç</Link></div>
    </aside>
  </form>;
}

