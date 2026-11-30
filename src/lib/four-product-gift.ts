/** Four distinct products: one unit of the cheapest item is free. */
export function fourProductGift(lines: Array<{slug:string;qty:number;unitPrice:number|null}>): number {
  const eligible=lines.filter(x=>x.qty>0 && x.unitPrice!==null && Number.isFinite(x.unitPrice) && x.unitPrice>=0);
  if (new Set(eligible.map(x=>x.slug)).size<4) return 0;
  return Math.min(...eligible.map(x=>x.unitPrice as number));
}

/** Server pricing also validates these exact stable product slugs. */
export const FLOWER_CARDIGAN_SLUGS = new Set([
  "elmas-urun-6",
  "kahve-vizon-cicek-desenli-kapusonlu-hirka",
  "siyah-gri-cicek-desenli-kapusonlu-hirka",
]);

type PricedLine = { slug:string; qty:number; unitPrice:number|null };

/** One cheapest eligible unit free for every two flower cardigans in the basket. */
export function flowerCardiganGift(lines:PricedLine[]):number {
  const unitPrices=lines.filter(x=>FLOWER_CARDIGAN_SLUGS.has(x.slug) && Number.isInteger(x.qty) && x.qty>0 && x.unitPrice!==null && Number.isFinite(x.unitPrice) && x.unitPrice>=0)
    .flatMap(x=>Array(Math.min(x.qty,99)).fill(x.unitPrice as number) as number[]).sort((a,b)=>a-b);
  return unitPrices.slice(0,Math.floor(unitPrices.length/2)).reduce((sum,price)=>sum+price,0);
}

export function bestGiftPromotion(lines:PricedLine[]):{amount:number; label:string} {
  const four=fourProductGift(lines);
  const flower=flowerCardiganGift(lines);
  return flower>=four && flower>0
    ? {amount:flower,label:"Çiçek desenli kapüşonlu hırka — 1 Alana 1 Bedava"}
    : {amount:four,label:"4 farklı ürün — en ucuz 1 ürün hediye"};
}

/** Black Friday excludes the three BOGO models. Both promotions can apply to different lines. */
export function concurrentCampaignDiscount(lines: PricedLine[]) {
  const gift = flowerCardiganGift(lines);
  const regularSubtotal = lines.filter(x=>!FLOWER_CARDIGAN_SLUGS.has(x.slug)).reduce((sum,x)=>sum+(x.unitPrice ?? 0)*x.qty,0);
  const blackFriday = Math.round(regularSubtotal * 25) / 100;
  return { gift, blackFriday, total: Math.round((gift+blackFriday)*100)/100 };
}
