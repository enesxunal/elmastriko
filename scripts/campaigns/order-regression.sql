-- Run only against the disposable synthetic fixture.
update public.site_settings set value=value||'{"shippingFee":0,"freeShippingThreshold":0}'::jsonb where key='commerce';
update public.inventory set stock=100;
insert into public.categories(id,slug,name) values('99999999-9999-4999-8999-999999999999','qa-category','Synthetic');
insert into public.products(id,slug,name,base_price,category_id,is_active) values('55555555-5555-4555-8555-555555555555','regular-qa','Synthetic regular',1000,'99999999-9999-4999-8999-999999999999',true);
insert into public.product_variants(id,product_id,size,color,price,is_active) values('66666666-6666-4666-8666-666666666666','55555555-5555-4555-8555-555555555555','M','Test',1000,true);
insert into public.inventory(variant_id,stock) values('66666666-6666-4666-8666-666666666666',100);
do $$
declare r jsonb; cnt integer; reserved_before numeric; payload jsonb:='{"email":"campaign-qa@example.invalid","phone":"05550000000","shipping":{"fullName":"Synthetic","city":"Ankara","district":"Test","addressLine":"Test"},"items":[{"slug":"regular-qa","qty":3,"size":"M","color":"Test"}]}'; c jsonb:='[{"id":"qa-tier","name":"QA tier","enabled":true,"scope":"all","targets":[],"kind":"tiered","rates":[0,25,50],"value":0,"repeat":false,"minQty":2,"minSubtotal":0,"startsAt":null,"endsAt":null}]';
begin
 r:=public.create_store_order('{"email":"legacy-qa@example.invalid","phone":"05550000000","shipping":{"fullName":"Synthetic","city":"Ankara","district":"Test","addressLine":"Test"},"items":[{"slug":"elmas-urun-6","qty":2,"size":"M","color":"Test"}]}');
 if (r->>'grandTotal')::numeric<>2399 then raise exception 'legacy BOGO mismatch %',r;end if;
 raise notice 'PASS no config retains existing BOGO + free shipping';
 update public.site_settings set value=value||jsonb_build_object('campaigns',c) where key='commerce';
 r:=public.create_store_order(payload||'{"expectedGrandTotal":2250}');
 if (r->>'grandTotal')::numeric<>2250 or (r->>'discountTotal')::numeric<>750 or r->>'campaignId'<>'qa-tier' then raise exception 'tier mismatch %',r;end if;
 if (select grand_total from public.orders where id=(r->>'orderId')::uuid)<>2250 then raise exception 'stored payment mismatch';end if;
 raise notice 'PASS correct tier price persisted with stock reservation';
 select count(*) into cnt from public.orders;select sum(reserved) into reserved_before from public.inventory;
 begin perform public.create_store_order(payload||'{"expectedGrandTotal":3000}');raise exception 'expected mismatch';exception when raise_exception then if sqlerrm<>'campaign_price_changed' then raise;end if;end;
 if (select count(*) from public.orders)<>cnt or (select sum(reserved) from public.inventory)<>reserved_before then raise exception 'stale price created partial order';end if;
 raise notice 'PASS stale quote rejection rolls back order and reservation';
 begin perform public.create_store_order(payload);raise exception 'expected missing quote rejection';exception when raise_exception then if sqlerrm<>'campaign_price_changed' then raise;end if;end;
 if (select count(*) from public.orders)<>cnt then raise exception 'missing quote created order';end if;
 raise notice 'PASS old client cannot charge stale amount after activation';
 r:=public.create_store_order(payload||'{"expectedGrandTotal":2250,"affiliateCode":"INVALID"}');
 if r->>'affiliateCode' is not null or (r->>'grandTotal')::numeric<>2250 then raise exception 'stacking mismatch';end if;
 raise notice 'PASS product campaign excludes affiliate code';
 update public.site_settings set value=value||'{"campaigns":[]}'::jsonb where key='commerce';
 r:=public.create_store_order(payload||'{"expectedGrandTotal":3000}');
 if (r->>'discountTotal')::numeric<>0 then raise exception 'disabled campaigns mismatch';end if;
 raise notice 'PASS disabled campaign leaves normal price';
 if has_function_privilege('anon','public.create_store_order_legacy_20261204(jsonb)','execute') or has_function_privilege('authenticated','public.create_store_order_legacy_20261204(jsonb)','execute') then raise exception 'legacy RPC publicly executable';end if;
 if not has_function_privilege('anon','public.create_store_order(jsonb)','execute') then raise exception 'guest checkout inaccessible';end if;
 raise notice 'PASS direct legacy RPC blocked; guest checkout available';
end$$;

