import assert from "node:assert/strict";
import {bestCampaign,initialCampaigns,readCampaigns} from "../../src/lib/store-campaigns.ts";
const tier=initialCampaigns.find(c=>c.id==="tiered-25-50");
const flower=initialCampaigns.find(c=>c.id==="flower-bogo");
const four=initialCampaigns.find(c=>c.id==="four-gift");
const line=(slug,unitPrice,qty=1,categoryId="cat1")=>({slug,unitPrice,qty,categoryId});
const now=Date.parse("2026-12-04T12:00:00+03:00");
const testCases=[
 ["one",[tier],[line("a",1000)],0,false],
 ["two",[tier],[line("a",1000),line("b",800)],200,false],
 ["three",[tier],[line("c",600),line("a",1000),line("b",800)],500,false],
 ["three same qty",[tier],[line("a",999,3)],749.25,false],
 ["four cheapest two",[tier],[line("a",1000),line("b",800),line("c",600),line("d",400)],350,false],
 ["repeat six",[{...tier,repeat:true}],[line("a",1000,6)],1500,false],
 ["BOGO five",[flower],[line("elmas-urun-6",2399,5)],4798,false],
 ["best only",[tier,flower],[line("elmas-urun-6",2399,2)],2399,false],
 ["four distinct",[four],[line("a",1000),line("b",900),line("c",800),line("d",700)],700,false],
 ["four not distinct",[four],[line("a",1000,4)],0,false],
 ["percent rounding",[{...tier,kind:"percent",value:12.5,minQty:1}],[line("a",12.35)],1.54,false],
 ["category",[{...tier,scope:"categories",targets:["cat1"]}],[line("a",1000),line("b",800,1,"cat2"),line("c",600)],150,false],
 ["selected products",[{...tier,scope:"products",targets:["a","c"]}],[line("a",1000),line("b",800),line("c",600)],150,false],
 ["fixed cap",[{...tier,kind:"fixed",value:9000,minQty:1}],[line("a",1000)],999.99,false],
 ["minimum",[{...tier,minSubtotal:5000}],[line("a",1000,3)],0,false],
 ["disabled",[{...tier,enabled:false}],[line("a",1000,3)],0,false],
 ["not started",[{...tier,startsAt:"2026-12-05T00:00:00+03:00"}],[line("a",1000,3)],0,false],
 ["expired",[{...tier,endsAt:"2026-12-04T12:00:00+03:00"}],[line("a",1000,3)],0,false],
 ["free shipping",[tier,{...tier,id:"shipping",kind:"free_shipping",minQty:1,minSubtotal:1500}],[line("a",1000,2)],250,true],
 ["shipping unmet",[{...tier,id:"shipping",kind:"free_shipping",minQty:1,minSubtotal:1500}],[line("a",1000)],0,false],
];
for(const [name,campaigns,lines,amount,shipping] of testCases){
 assert.equal(readCampaigns(campaigns)?.length,campaigns.length,name);
 const r=bestCampaign(campaigns,lines,now); assert.equal(r.amount,amount,name);assert.equal(r.freeShipping,shipping,name);
}
assert.throws(()=>readCampaigns([{...tier,rates:[0,101]}]));
assert.throws(()=>readCampaigns([tier,tier]));
console.log("PASS "+testCases.length+" calculation cases + 2 invalid configurations");
if(process.argv.includes("--sql")) {
 console.log("begin;");
 for(const [name,campaigns,lines,amount,shipping] of testCases) {
  const json=v=>"'"+JSON.stringify(v).replaceAll("'","''")+"'::jsonb";
  console.log("do $$declare r jsonb;begin r:=public.calculate_store_campaigns("+json(campaigns)+","+json(lines)+",'2026-12-04 12:00:00+03'::timestamptz);if (r->>'amount')::numeric<>"+amount+" or (r->>'freeShipping')::boolean<>"+shipping+" then raise exception 'FAIL "+name+" %',r;end if;end$$;");
 }
 console.log("rollback;\\echo PASS "+testCases.length+" JavaScript / PostgreSQL calculation parity cases");
}

