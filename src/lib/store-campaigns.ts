export type CampaignKind = "percent" | "fixed" | "tiered" | "distinct_gift" | "free_shipping";
export type Campaign = {
  id: string; name: string; enabled: boolean; kind: CampaignKind;
  scope: "all" | "products" | "categories"; targets: string[];
  value: number; rates: number[]; repeat: boolean; minQty: number; minSubtotal: number;
  startsAt: string | null; endsAt: string | null;
};
export type CampaignLine = {slug:string; categoryId?:string|null; qty:number; unitPrice:number|null};
const cents = (v:number) => Math.round(v*100);
const finite = (v:unknown, min:number, max:number): v is number => typeof v==="number" && Number.isFinite(v) && v>=min && v<=max;
const kinds = ["percent","fixed","tiered","distinct_gift","free_shipping"];
export function validCampaign(x:unknown): x is Campaign {
  if (!x || typeof x !== "object") return false;
  const c=x as Campaign;
  const date=(v:unknown)=>v===null || (typeof v==="string" && Number.isFinite(Date.parse(v)));
  return typeof c.id==="string" && /^[a-zA-Z0-9_-]{1,80}$/.test(c.id) && typeof c.name==="string" && c.name.trim().length>0 && c.name.length<=100
    && typeof c.enabled==="boolean" && kinds.includes(c.kind) && ["all","products","categories"].includes(c.scope)
    && Array.isArray(c.targets) && c.targets.length<=500 && c.targets.every(t=>typeof t==="string" && t.length>0 && t.length<=200)
    && (c.scope==="all" || c.targets.length>0) && (c.kind!=="free_shipping" || c.scope==="all")
    && finite(c.value,0,c.kind==="percent"?99:1000000) && (c.kind!=="percent" && c.kind!=="fixed" || c.value>0)
    && Array.isArray(c.rates) && c.rates.length>=2 && c.rates.length<=10 && c.rates.every(r=>finite(r,0,100))
    && (c.kind!=="tiered" || (c.rates[0]===0 && c.rates.some(r=>r>0) && c.rates.every((r,i)=>i===0||r>=c.rates[i-1])))
    && typeof c.repeat==="boolean" && finite(c.minQty,c.kind==="distinct_gift"?2:1,99) && Number.isInteger(c.minQty)
    && finite(c.minSubtotal,0,10000000) && date(c.startsAt) && date(c.endsAt)
    && (!c.startsAt || !c.endsAt || Date.parse(c.startsAt)<Date.parse(c.endsAt));
}
export function readCampaigns(value:unknown): Campaign[] | null {
  if (value===undefined || value===null) return null;
  if (!Array.isArray(value) || value.length>50 || !value.every(validCampaign) || new Set(value.map(c=>c.id)).size!==value.length) throw new Error("invalid_campaign_config");
  return value;
}
const base: Omit<Campaign,"id"|"name"|"kind">={enabled:true,scope:"all",targets:[],value:0,rates:[0,25,50],repeat:false,minQty:1,minSubtotal:0,startsAt:null,endsAt:null};
export const initialCampaigns:Campaign[]=[
  {...base,id:"flower-bogo",name:"Çiçek desenli kapüşonlu hırka — 1 Alana 1 Bedava",kind:"tiered",scope:"products",targets:["elmas-urun-6","kahve-vizon-cicek-desenli-kapusonlu-hirka","siyah-gri-cicek-desenli-kapusonlu-hirka"],rates:[0,100],repeat:true,minQty:2},
  {...base,id:"four-gift",name:"4 farklı ürün — en ucuz 1 ürün hediye",kind:"distinct_gift",minQty:4},
  {...base,id:"tiered-25-50",name:"2. ürüne %25, 3. ürüne %50",kind:"tiered",rates:[0,25,50],enabled:true,minQty:2}
];
export function campaignActive(c:Campaign, now=Date.now()) {
  return c.enabled && (!c.startsAt || now>=Date.parse(c.startsAt)) && (!c.endsAt || now<Date.parse(c.endsAt));
}
export function campaignMatches(c:Campaign,line:Pick<CampaignLine,"slug"|"categoryId">) {
  return c.scope==="all" || (c.scope==="products"?c.targets.includes(line.slug):c.targets.includes(line.categoryId||""));
}
export function bestCampaign(campaigns:Campaign[], lines:CampaignLine[], now=Date.now()) {
  let best={amount:0,label:"",id:""};
  const valid=lines.filter(l=>Number.isInteger(l.qty)&&l.qty>0&&l.qty<=99&&l.unitPrice!==null&&Number.isFinite(l.unitPrice)&&l.unitPrice>=0);
  const total=valid.reduce((s,l)=>s+cents(l.unitPrice!)*l.qty,0);
  let freeShipping=false;
  for(const c of campaigns) {
    if(!campaignActive(c,now)) continue;
    if(c.kind==="free_shipping") continue;
    const eligible=valid.filter(l=>campaignMatches(c,l));
    const units=eligible.flatMap(l=>Array(l.qty).fill(cents(l.unitPrice!)) as number[]).sort((a,b)=>b-a);
    const subtotal=units.reduce((s,p)=>s+p,0);
    if(units.length<c.minQty || subtotal<cents(c.minSubtotal)) continue;
    let amount=0;
    if(c.kind==="percent") amount=Math.round(subtotal*c.value/100);
    if(c.kind==="fixed") amount=cents(c.value);
    if(c.kind==="distinct_gift"&&new Set(eligible.map(l=>l.slug)).size>=c.minQty) amount=units.at(-1)||0;
    if(c.kind==="tiered") {
      // Discount slots apply to the cheapest eligible items; the most expensive
      // items remain full price. For repeat, each completed/partial group has its own rates.
      const slots=units.map((_,i)=>c.repeat?c.rates[i%c.rates.length]:(c.rates[i]||0)).sort((a,b)=>a-b);
      amount=units.reduce((s,p,i)=>s+Math.round(p*slots[i]/100),0);
    }
    amount=Math.min(amount,subtotal,Math.max(0,total-1));
    if(amount>cents(best.amount)) best={amount:amount/100,label:c.name,id:c.id};
  }
  freeShipping=campaigns.some(c=>c.kind==="free_shipping"&&campaignActive(c,now)&&valid.reduce((s,l)=>s+l.qty,0)>=c.minQty&&total>=cents(c.minSubtotal));
  return {...best,freeShipping};
}
export function campaignDateInput(value:string|null) {
  return value ? new Date(Date.parse(value)+3*3600*1000).toISOString().slice(0,16) : "";
}


export function campaignProductLabels(campaigns:Campaign[]|null,product:Pick<CampaignLine,"slug"|"categoryId">,now=Date.now()) {
  return (campaigns??[]).filter(c=>c.kind!=="free_shipping"&&campaignActive(c,now)&&campaignMatches(c,product)).map(c=>c.name);
}
