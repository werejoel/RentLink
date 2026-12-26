begin;

drop trigger if exists on_auth_user_created on auth.users;

-- Remove dependent tables before properties.
drop table if exists public.listing_reports;
drop table if exists public.enquiries;
drop table if exists public.favourites;
drop table if exists public.properties;
drop table if exists public.profiles;
drop table if exists public.user_roles;
drop table if exists public.audit_logs;

drop function if exists public.handle_new_user();
drop function if exists public.guard_property_changes();
drop function if exists public.audit_property_changes();
drop function if exists public.set_updated_at();
drop function if exists public.has_role(uuid, public.app_role);

drop type if exists public.report_status;
drop type if exists public.enquiry_status;
drop type if exists public.listing_status;
drop type if exists public.property_type;
drop type if exists public.app_role;

commit;