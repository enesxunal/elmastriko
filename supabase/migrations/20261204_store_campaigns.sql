-- Atomic campaign calculation, using only stored item prices and administrator configuration.
-- Preserve the installed production order function rather than overwrite inventory or checkout logic.
begin;
create or replace function public.calculate_store_campaigns(p_campaigns jsonb,p_lines jsonb,p_at timestamptz)
returns jsonb language plpgsql stable set search_path=public,pg_temp as $campaign$
declare
 c jsonb; prices numeric[]; slots numeric[]; rates numeric[]; eligible_count integer; distinct_count integer;
 subtotal numeric; total numeric; discount numeric; best numeric:=0; best_id text:=''; best_name text:='';
 free_shipping boolean:=false; n integer; units integer;
begin
 if jsonb_typeof(p_campaigns) is distinct from 'array' or jsonb_array_length(p_campaigns)>50
   or jsonb_typeof(p_lines) is distinct from 'array' then raise exception 'invalid_campaign_config'; end if;
 select coalesce(sum((l->>'unitPrice')::numeric*(l->>'qty')::integer),0),coalesce(sum((l->>'qty')::integer),0)
 into total,units from jsonb_array_elements(p_lines) l;
 if total<0 or units>10000 or exists(select 1 from jsonb_array_elements(p_lines) l where (l->>'qty')::integer not between 1 and 99 or (l->>'unitPrice')::numeric<0 or l->>'unitPrice' is null) then
   raise exception 'invalid_campaign_lines'; end if;
 for c in select value from jsonb_array_elements(p_campaigns) loop
   if not coalesce((c->>'enabled')::boolean,false) or (c->>'startsAt' is not null and p_at<(c->>'startsAt')::timestamptz)
     or (c->>'endsAt' is not null and p_at>=(c->>'endsAt')::timestamptz) then continue; end if;
   if c->>'kind'='free_shipping' then
     if units>=(c->>'minQty')::integer and total>=(c->>'minSubtotal')::numeric then free_shipping:=true; end if;
     continue;
   end if;
   select array_agg((l->>'unitPrice')::numeric order by (l->>'unitPrice')::numeric desc),
      coalesce(sum((l->>'unitPrice')::numeric),0),count(*)::integer,count(distinct l->>'slug')::integer
     into prices,subtotal,eligible_count,distinct_count
     from jsonb_array_elements(p_lines) l
     cross join lateral generate_series(1,(l->>'qty')::integer) u
     where c->>'scope'='all'
       or (c->>'scope'='products' and (c->'targets') ? (l->>'slug'))
       or (c->>'scope'='categories' and (c->'targets') ? (l->>'categoryId'));
   if eligible_count<(c->>'minQty')::integer or subtotal<(c->>'minSubtotal')::numeric then continue; end if;
   discount:=0;
   case c->>'kind'
    when 'percent' then discount:=round(subtotal*(c->>'value')::numeric/100,2);
    when 'fixed' then discount:=(c->>'value')::numeric;
    when 'distinct_gift' then if distinct_count>=(c->>'minQty')::integer then discount:=prices[eligible_count]; end if;
    when 'tiered' then
      select array_agg(value::numeric order by ordinality) into rates from jsonb_array_elements_text(c->'rates') with ordinality;
      n:=cardinality(rates);
      if n<2 or n>10 or rates[1]<>0 or exists(select 1 from unnest(rates) r where r<0 or r>100) then raise exception 'invalid_campaign_rates'; end if;
      select array_agg(rate order by rate) into slots from (
        select case when (c->>'repeat')::boolean then rates[1+((i-1)%n)] else coalesce(rates[i],0) end as rate
        from generate_series(1,eligible_count) g(i)
      ) s;
      select coalesce(sum(round(prices[j]*slots[j]/100,2)),0) into discount from generate_series(1,eligible_count) g(j);
    else raise exception 'invalid_campaign_kind';
   end case;
   discount:=least(greatest(0,round(discount,2)),subtotal,greatest(0,total-0.01));
   if discount>best then best:=discount;best_id:=c->>'id';best_name:=c->>'name';end if;
 end loop;
 return jsonb_build_object('amount',best,'id',best_id,'label',best_name,'freeShipping',free_shipping);
end;
$campaign$;
revoke all on function public.calculate_store_campaigns(jsonb,jsonb,timestamptz) from public,anon,authenticated,service_role;

-- One migration only; transaction rolls back if the existing function cannot be preserved.
alter function public.create_store_order(jsonb) rename to create_store_order_legacy_20261204;
revoke all on function public.create_store_order_legacy_20261204(jsonb) from public,anon,authenticated,service_role;
create function public.create_store_order(payload jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $order$
declare
 config jsonb; result jsonb; priced jsonb; promo jsonb; oid uuid; subtotal numeric;
 discount numeric:=0; shipping numeric; total numeric; at_time timestamptz:=statement_timestamp();
 affiliate public.influencers%rowtype; v_code text:=upper(trim(coalesce(payload->>'affiliateCode','')));
begin
 select value->'campaigns' into config from public.site_settings where key='commerce' for share;
 if config is null or config='null'::jsonb then return public.create_store_order_legacy_20261204(payload); end if;
 if jsonb_typeof(config) is distinct from 'array' then raise exception 'invalid_campaign_config'; end if;
 -- The preserved checkout function handles authentication, catalog pricing, addresses,
 -- and the existing inventory/reservation safeguards. The final discount is computed in
 -- this same transaction, so any error rolls back the entire order.
 result:=public.create_store_order_legacy_20261204(payload - 'affiliateCode');
 oid:=(result->>'orderId')::uuid;
 if oid is null then raise exception 'campaign_order_missing'; end if;
 select jsonb_agg(jsonb_build_object('slug',p.slug,'categoryId',p.category_id,'qty',oi.quantity,'unitPrice',oi.unit_price)),
    coalesce(sum(oi.quantity*oi.unit_price),0)
 into priced,subtotal from public.order_items oi join public.products p on p.id=oi.product_id where oi.order_id=oid;
 if priced is null or subtotal is distinct from (result->>'subtotal')::numeric then raise exception 'campaign_order_mismatch'; end if;
 promo:=public.calculate_store_campaigns(config,priced,at_time);
 discount:=(promo->>'amount')::numeric;
 -- Automatic product discounts never stack with affiliate discounts.
 if discount=0 and v_code<>'' then
   select * into affiliate from public.influencers where influencers.code=v_code and status='active' and email is not null limit 1;
   if affiliate.id is null then raise exception 'invalid_affiliate_code'; end if;
   discount:=least(round(subtotal*affiliate.discount_percent/100,2),greatest(0,subtotal-0.01));
   insert into public.influencer_orders(order_id,influencer_id,code,discount_amount,commission_base,commission_amount)
   values(oid,affiliate.id,v_code,discount,round((subtotal-discount)/(1+affiliate.vat_percent/100),2),
     round(((subtotal-discount)/(1+affiliate.vat_percent/100))*affiliate.commission_percent/100,2));
 else v_code:=''; end if;
 shipping:=case when (promo->>'freeShipping')::boolean then 0 else public.store_shipping_fee(subtotal-discount,at_time) end;
 total:=round(subtotal-discount+shipping,2);
 if total<=0 then raise exception 'campaign_total_invalid'; end if;
 -- Never charge a newly changed price without letting the shopper review it.
 if payload->>'expectedGrandTotal' is null or (payload->>'expectedGrandTotal')::numeric<>total then
   raise exception 'campaign_price_changed'; end if;
 update public.orders set discount_total=discount,shipping_fee=shipping,grand_total=total,updated_at=now()
 where id=oid and payment_status='pending' and status='awaiting_payment';
 if not found or not exists(select 1 from public.orders where id=oid and grand_total=total and discount_total=discount and shipping_fee=shipping) then raise exception 'campaign_order_update_failed'; end if;
 return result||jsonb_build_object('discountTotal',discount,'giftDiscount',(promo->>'amount')::numeric,'shippingFee',shipping,'grandTotal',total,'affiliateCode',nullif(v_code,''),'campaignId',nullif(promo->>'id',''),'campaignLabel',nullif(promo->>'label',''));
end;
$order$;
revoke all on function public.create_store_order(jsonb) from public;
grant execute on function public.create_store_order(jsonb) to anon,authenticated,service_role;
create function public.store_campaign_engine_ready() returns boolean language sql stable set search_path=public,pg_temp as $$select true$$;
revoke all on function public.store_campaign_engine_ready() from public;
grant execute on function public.store_campaign_engine_ready() to authenticated,service_role;
notify pgrst,'reload schema';
commit;

