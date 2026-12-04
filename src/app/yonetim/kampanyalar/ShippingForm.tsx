"use client";
import {useState} from "react";
import {useFormStatus} from "react-dom";
import {Truck, ShoppingBag} from "lucide-react";
import {saveCampaignShipping} from "./actions";
function Save({disabled}:{disabled:boolean}){
  const {pending}=useFormStatus();
  return <button className="admin-primary-button" disabled={disabled||pending}>{pending?"Kaydediliyor…":"Kargo ayarlarını kaydet"}</button>;
}
export default function ShippingForm({permanentFree,fee,threshold,version,writable}:{permanentFree:boolean;fee:number;threshold:number;version:string;writable:boolean}){
  const [mode,setMode]=useState(permanentFree?"free":"threshold");
  return <section className="cp-panel cp-shipping"><div className="cp-step"><span><Truck size={17}/></span><div><h2>Genel kargo ayarları</h2><p>Bu kural tüm web mağazası siparişlerinde geçerlidir.</p></div></div>
    <form action={saveCampaignShipping} className="cp-shipping-form"><input type="hidden" name="version" value={version}/><input type="hidden" name="shippingMode" value={mode}/>
      <div className="cp-mode-grid cp-shipping-options"><button type="button" className={"cp-mode"+(mode==="free"?" selected":"")} aria-pressed={mode==="free"} onClick={()=>setMode("free")}><Truck size={21}/><strong>Her siparişte ücretsiz</strong><small>Minimum tutar yok</small></button><button type="button" className={"cp-mode"+(mode==="threshold"?" selected":"")} aria-pressed={mode==="threshold"} onClick={()=>setMode("threshold")}><ShoppingBag size={21}/><strong>Belirli tutar üzeri ücretsiz</strong><small>Standart kargo ücreti belirleyin</small></button></div>
      {mode==="threshold"&&<div className="cp-two"><label className="cp-field">Standart kargo (TL)<input name="fee" type="number" min=".01" max={1000000} step=".01" required defaultValue={fee||""} placeholder="Örn. 149"/></label><label className="cp-field">Ücretsiz kargo eşiği (TL)<input name="threshold" type="number" min=".01" max={10000000} step=".01" required defaultValue={threshold||""} placeholder="Örn. 5000"/></label></div>}
      <Save disabled={!writable}/>
    </form>
  </section>;
}

