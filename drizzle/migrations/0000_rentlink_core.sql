create type public.app_role as enum ('tenant','landlord','agent','admin');
create type public.property_type as enum ('apartment','house','studio','single_room','hostel','commercial');
create type public.listing_status as enum ('draft','under_review','available','reserved','occupied','rejected','suspended');
create type public.enquiry_status as enum ('new','responded','closed');
create type public.report_status as enum ('open','reviewed','dismissed');

-- Roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own roles, admins read all" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (phone is null or char_length(phone) <= 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Users read own profile, admins read all" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Users update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Audit log
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_entity_idx on public.audit_logs (entity_id, created_at desc);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "Admins read audit log" on public.audit_logs for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  wanted text := coalesce(new.raw_user_meta_data ->> 'role', 'tenant');
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), nullif(left(coalesce(new.raw_user_meta_data ->> 'phone', ''), 30), ''))
  on conflict (id) do nothing;
  if wanted not in ('tenant', 'landlord', 'agent') then wanted := 'tenant'; end if;
  insert into public.user_roles (user_id, role) values (new.id, wanted::public.app_role) on conflict do nothing;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (new.id, 'account.created', 'user', new.id, jsonb_build_object('role', wanted));
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Properties
create table public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid,
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 4000),
  property_type public.property_type not null,
  price_ugx integer not null check (price_ugx > 0),
  bedrooms integer not null default 0 check (bedrooms between 0 and 30),
  bathrooms integer not null default 0 check (bathrooms between 0 and 30),
  address text not null default '' check (char_length(address) <= 200),
  area text not null check (char_length(area) between 2 and 80),
  district text not null check (char_length(district) between 2 and 80),
  latitude double precision check (latitude is null or latitude between -90 and 90),
  longitude double precision check (longitude is null or longitude between -180 and 180),
  amenities text[] not null default '{}',
  image_urls text[] not null default '{}',
  status public.listing_status not null default 'under_review',
  is_verified boolean not null default false,
  is_sample boolean not null default false,
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 30),
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index properties_status_created_idx on public.properties (status, created_at desc, id);
create index properties_owner_idx on public.properties (owner_id, created_at desc);
create index properties_district_idx on public.properties (district);
create index properties_price_idx on public.properties (price_ugx);
grant select (id, owner_id, title, description, property_type, price_ugx, bedrooms, bathrooms, address, area, district,
  latitude, longitude, amenities, image_urls, status, is_verified, is_sample, created_at, updated_at) on public.properties to anon;
grant select, insert, update, delete on public.properties to authenticated;
grant all on public.properties to service_role;
alter table public.properties enable row level security;

create policy "Visitors see public listings" on public.properties for select to anon
  using (status in ('available', 'reserved', 'occupied'));
create policy "Signed-in users see public listings, their own, or all as admin" on public.properties for select to authenticated
  using (status in ('available', 'reserved', 'occupied') or owner_id = (select auth.uid())
    or (select public.has_role((select auth.uid()), 'admin')));
create policy "Landlords, agents and admins create their own listings" on public.properties for insert to authenticated
  with check (owner_id = (select auth.uid()) and (
    (select public.has_role((select auth.uid()), 'landlord')) or (select public.has_role((select auth.uid()), 'agent'))
    or (select public.has_role((select auth.uid()), 'admin'))));
create policy "Owners and admins update listings" on public.properties for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owners and admins delete listings" on public.properties for delete to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- Only a reviewer can approve, reject, suspend or verify; owners move a live listing between available/reserved/occupied.
create or replace function public.guard_property_changes()
returns trigger language plpgsql set search_path = public as $$
declare
  uid uuid := auth.uid();
  is_admin boolean;
begin
  if uid is null then return new; end if;
  is_admin := public.has_role(uid, 'admin');
  if tg_op = 'INSERT' then
    if not is_admin then
      new.is_verified := false; new.is_sample := false; new.review_note := null;
      if new.status not in ('draft', 'under_review') then new.status := 'under_review'; end if;
    end if;
  else
    new.updated_at := now();
    if not is_admin then
      new.is_verified := old.is_verified; new.is_sample := old.is_sample;
      new.owner_id := old.owner_id; new.review_note := old.review_note;
      if new.status <> old.status then
        if old.status in ('available', 'reserved', 'occupied') and new.status in ('available', 'reserved', 'occupied', 'draft') then null;
        elsif old.status in ('draft', 'rejected') and new.status in ('draft', 'under_review') then null;
        elsif old.status = 'under_review' and new.status = 'draft' then null;
        else raise exception 'This status change needs a RentLink reviewer' using errcode = '42501';
        end if;
      end if;
    end if;
  end if;
  return new;
end $$;
create trigger properties_guard before insert or update on public.properties
  for each row execute function public.guard_property_changes();

create or replace function public.audit_property_changes()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (auth.uid(), 'listing.created', 'property', new.id, jsonb_build_object('status', new.status));
  elsif tg_op = 'DELETE' then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (auth.uid(), 'listing.removed', 'property', old.id, jsonb_build_object('status', old.status, 'title', old.title));
    return old;
  elsif new.status <> old.status or new.is_verified <> old.is_verified then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (auth.uid(), 'listing.status_changed', 'property', new.id,
      jsonb_build_object('from', old.status, 'to', new.status, 'verified', new.is_verified, 'reason', new.review_note));
  end if;
  return new;
end $$;
revoke execute on function public.audit_property_changes() from public, anon, authenticated;
create trigger properties_audit after insert or update or delete on public.properties
  for each row execute function public.audit_property_changes();

-- Favourites
create table public.favourites (
  user_id uuid not null,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);
create index favourites_property_idx on public.favourites (property_id);
grant select, insert, delete on public.favourites to authenticated;
grant all on public.favourites to service_role;
alter table public.favourites enable row level security;
create policy "Users read own favourites" on public.favourites for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add own favourites" on public.favourites for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users remove own favourites" on public.favourites for delete to authenticated using (user_id = (select auth.uid()));

-- Enquiries
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  tenant_id uuid not null,
  contact_name text not null default '' check (char_length(contact_name) <= 120),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 30),
  message text not null check (char_length(message) between 1 and 1000),
  preferred_viewing_at timestamptz,
  status public.enquiry_status not null default 'new',
  created_at timestamptz not null default now()
);
create index enquiries_tenant_idx on public.enquiries (tenant_id, created_at desc);
create index enquiries_property_idx on public.enquiries (property_id, created_at desc);
grant select, insert, update, delete on public.enquiries to authenticated;
grant all on public.enquiries to service_role;
alter table public.enquiries enable row level security;
create policy "Tenant, listing owner and admins read enquiries" on public.enquiries for select to authenticated
  using (tenant_id = (select auth.uid())
    or property_id in (select id from public.properties where owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin')));
create policy "Tenants send their own enquiries" on public.enquiries for insert to authenticated
  with check (tenant_id = (select auth.uid()));
create policy "Listing owner and admins update enquiries" on public.enquiries for update to authenticated
  using (property_id in (select id from public.properties where owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin')))
  with check (property_id in (select id from public.properties where owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin')));
create policy "Tenants delete their own enquiries" on public.enquiries for delete to authenticated
  using (tenant_id = (select auth.uid()));

-- Listing reports
create table public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  reporter_id uuid not null,
  reason text not null check (char_length(reason) between 2 and 60),
  details text not null default '' check (char_length(details) <= 1000),
  status public.report_status not null default 'open',
  reviewed_by uuid,
  created_at timestamptz not null default now()
);
create index listing_reports_property_idx on public.listing_reports (property_id);
create index listing_reports_reporter_idx on public.listing_reports (reporter_id);
create index listing_reports_status_idx on public.listing_reports (status, created_at desc);
grant select, insert, update, delete on public.listing_reports to authenticated;
grant all on public.listing_reports to service_role;
alter table public.listing_reports enable row level security;
create policy "Reporter and admins read reports" on public.listing_reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Users file their own reports" on public.listing_reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open' and reviewed_by is null);
create policy "Admins update reports" on public.listing_reports for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Reporter and admins delete reports" on public.listing_reports for delete to authenticated
  using (reporter_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- Example homes, clearly marked as examples in the app
insert into public.properties (title, description, property_type, price_ugx, bedrooms, bathrooms, address, area, district, amenities, image_urls, status, is_sample, contact_phone, created_at) values
('Bright 2-bedroom apartment with balcony', 'Second-floor apartment in a quiet, gated block off Acacia Avenue. Open living room, fitted kitchen, both bedrooms self-contained. Water and security included in the rent.', 'apartment', 2800000, 2, 2, 'Off Acacia Avenue', 'Kololo', 'Kampala', array['Parking','Security guard','Balcony','Water included','Backup generator'], array['/__l5e/assets-v1/9717f204-3f43-42c4-89d0-d107aec09f64/rentlink-kololo.jpg'], 'available', true, '+256 700 000 101', now() - interval '1 day'),
('Tidy 1-bedroom near Ntinda Complex', 'Tiled one-bedroom on the first floor, ten minutes'' walk to Ntinda Complex and taxis to town. Prepaid Yaka meter, own water meter.', 'apartment', 900000, 1, 1, 'Kimera Road', 'Ntinda', 'Kampala', array['Tiled floors','Prepaid Yaka','Parking','Perimeter wall'], array['/__l5e/assets-v1/83152874-fa55-4b0f-990b-d41701ae31a1/rentlink-ntinda.jpg'], 'available', true, '+256 700 000 102', now() - interval '2 days'),
('3-bedroom family bungalow in own compound', 'Standalone bungalow with a paved compound, garden and space for two cars. Master bedroom is self-contained. Close to Kira Road and good schools.', 'house', 1500000, 3, 2, 'Kira–Kasangati Road', 'Kira', 'Wakiso', array['Own compound','Parking','Garden','Perimeter wall','Servant quarter'], array['/__l5e/assets-v1/ae8e6501-dbd2-4c6c-b6fd-494b0bf8e80d/rentlink-kira.jpg'], 'available', true, '+256 700 000 103', now() - interval '3 days'),
('Single hostel room, 5 minutes to Makerere', 'Self-contained single room in a student hostel in Kikoni. Bed, desk and wardrobe provided. Rent is per month; Wi-Fi and water included.', 'hostel', 450000, 1, 1, 'Kikoni Road', 'Makerere Kikoni', 'Kampala', array['Furnished','Wi-Fi','Water included','Security guard'], array['/__l5e/assets-v1/04843f0f-78a4-4ff8-98e9-fc8a332c1413/rentlink-kikoni.jpg'], 'available', true, '+256 700 000 104', now() - interval '4 days'),
('2-bedroom semi-detached house', 'One of four semi-detached units in a shared, paved compound. Two bedrooms, one self-contained, with a small veranda. Quiet neighbourhood.', 'house', 1100000, 2, 2, 'Najjera II', 'Najjera', 'Kampala', array['Shared compound','Parking','Veranda','Prepaid Yaka'], array['/__l5e/assets-v1/97c1370a-de02-4051-a78b-c4c55e074e9b/rentlink-najjera.jpg'], 'available', true, '+256 700 000 105', now() - interval '6 days'),
('Modern studio close to Village Mall', 'Open-plan studio with kitchenette and wooden floors, on the third floor with a lift. Walk to Village Mall and Bugolobi market.', 'studio', 1200000, 0, 1, 'Luthuli Avenue', 'Bugolobi', 'Kampala', array['Lift','Kitchenette','Backup generator','Parking','Security guard'], array['/__l5e/assets-v1/3e3a7d20-021c-46ed-9eef-5bb5c78162b7/rentlink-bugolobi.jpg'], 'available', true, '+256 700 000 106', now() - interval '8 days'),
('Ground-floor shop on a busy street', 'Street-facing shop unit with glass front and roller shutter, about 30 square metres. Heavy foot traffic from Makerere and Wandegeya market.', 'commercial', 1800000, 0, 1, 'Bombo Road', 'Wandegeya', 'Kampala', array['Street frontage','Roller shutter','Washroom','Prepaid Yaka'], array['/__l5e/assets-v1/917c52cf-3c15-4522-86c5-6d9029595c32/rentlink-wandegeya.jpg'], 'available', true, '+256 700 000 107', now() - interval '10 days'),
('4-bedroom house with garden near the lake', 'Two-storey family home on a large plot with mature trees and a partial view of Lake Victoria. All bedrooms self-contained, large balcony upstairs.', 'house', 3500000, 4, 4, 'Nsamizi Road', 'Entebbe', 'Wakiso', array['Garden','Parking','Balcony','Servant quarter','Water tank'], array['/__l5e/assets-v1/badc1751-1665-403d-8474-99867c9a0606/rentlink-entebbe.jpg'], 'available', true, '+256 700 000 108', now() - interval '13 days');