#!/bin/bash
# Offline integration against real repository commerce migrations and a local pricing snapshot.
# No production env, DB credentials, or provider network calls.
set -euo pipefail
name="elmas-campaign-schema-qa-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$name" --network none -e POSTGRES_HOST_AUTH_METHOD=trust postgres:15 >/dev/null
for i in $(seq 1 30);do if docker exec "$name" pg_isready -U postgres >/dev/null 2>&1;then break;fi;sleep 1;done
sql(){ docker exec -i "$name" psql -X -v ON_ERROR_STOP=1 -U postgres -At "$@"; }
sql >/dev/null <<'SQL'
create role anon;create role authenticated;create role service_role;
create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create function auth.role() returns text language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claim.role',true),''),current_user::text)$$;
create function auth.jwt() returns jsonb language sql stable as $$select '{}'::jsonb$$;
create schema storage;create table storage.buckets(id text primary key,name text,public boolean);create table storage.objects(id uuid primary key,bucket_id text);
SQL
for f in 20260922_initial_schema 20260922_admin_cms 20260922_order_rpc 20260923_admin_role_hardening 20260923_order_stock_shipping_hardening 20261015_influencer_program 20261015_influencer_order_rpc 20261021_october_free_shipping;do
 echo "Applying $f"; sql < "supabase/migrations/$f.sql" >/dev/null
done
# The analytics-dependent measurement migration is intentionally not applied here;
# these are its actual commerce columns, needed by the stock migration.
sql -c "alter table public.orders add column is_test boolean not null default false, add column archived_at timestamptz, add column paid_at timestamptz;" >/dev/null
sql < supabase/migrations/20261021_order_inventory_atomic.sql >/dev/null
# These local snapshots have not been reconciled against the live schema yet.
sql < ../elmas-triko/supabase/migrations/20261027_four_distinct_gift.sql >/dev/null
sql <<'SQL'
insert into public.site_settings(key,value) values('commerce','{"shippingFee":149,"freeShippingThreshold":5000,"currency":"TRY"}') on conflict(key) do update set value=excluded.value;
insert into public.products(id,slug,name,base_price,is_active) values('11111111-1111-4111-8111-111111111111','elmas-urun-6','Synthetic cardigan',2399,true);
insert into public.product_variants(id,product_id,size,color,price,is_active) values('22222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111111','M','Test',2399,true);
insert into public.inventory(variant_id,stock) values('22222222-2222-4222-8222-222222222222',4);
SQL
sql < ../elmas-triko/supabase/migrations/20261029_campaign_performance.sql >/dev/null
sql < ../elmas-triko/supabase/migrations/20261118123000_flower_cardigan_bogo.sql >/dev/null

sql < supabase/migrations/20261204_store_campaigns.sql
node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/campaigns/verify-campaigns.mjs --sql | tail -n +2 | sql
sql < scripts/campaigns/order-regression.sql
