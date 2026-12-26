-- Weekly UGX 12,000 mobile-money subscriptions. Payment rows are server-owned.
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active_until timestamptz not null,
  updated_at timestamptz not null default now()
);
revoke all on public.subscriptions from public, anon, authenticated;
grant all on public.subscriptions to service_role;
alter table public.subscriptions enable row level security;

create table if not exists public.mobile_money_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('mtn_momo', 'airtel_money')),
  phone text not null check (char_length(phone) between 9 and 12),
  amount_ugx integer not null default 12000 check (amount_ugx = 12000),
  status text not null default 'pending' check (status in ('pending', 'successful', 'failed')),
  provider_status text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists mobile_money_payments_user_recent_idx
  on public.mobile_money_payments (user_id, created_at desc, id);
revoke all on public.mobile_money_payments from public, anon, authenticated;
grant all on public.mobile_money_payments to service_role;
alter table public.mobile_money_payments enable row level security;

create or replace function public.finish_mobile_money_payment(
  p_payment_id uuid,
  p_provider_status text,
  p_succeeded boolean
)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  payment public.mobile_money_payments%rowtype;
  resulting_expiry timestamptz;
begin
  select * into payment
  from public.mobile_money_payments
  where id = p_payment_id
  for update;

  if not found then
    raise exception 'Payment not found';
  end if;

  if payment.status = 'successful' then
    select active_until into resulting_expiry
    from public.subscriptions where user_id = payment.user_id;
    return resulting_expiry;
  end if;

  if payment.status = 'failed' then
    return null;
  end if;

  if p_succeeded then
    insert into public.subscriptions as existing_subscription (user_id, active_until, updated_at)
    values (payment.user_id, now() + interval '7 days', now())
    on conflict (user_id) do update
      set active_until = greatest(existing_subscription.active_until, now()) + interval '7 days',
          updated_at = now()
    returning active_until into resulting_expiry;

    update public.mobile_money_payments
      set status = 'successful', provider_status = p_provider_status, paid_at = now()
      where id = p_payment_id;
    return resulting_expiry;
  end if;

  update public.mobile_money_payments
    set status = 'failed', provider_status = p_provider_status
    where id = p_payment_id;
  return null;
end;
$$;
revoke all on function public.finish_mobile_money_payment(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.finish_mobile_money_payment(uuid, text, boolean) to service_role;

-- Only public discovery fields remain directly readable. The server uses service_role
-- after verifying the caller's active subscription to read the private fields.
revoke select on public.properties from public, anon, authenticated;
grant select (
  id, owner_id, title, property_type, price_ugx, bedrooms, bathrooms, area, district,
  image_urls, status, is_verified, is_sample, created_at, updated_at
) on public.properties to anon, authenticated;
