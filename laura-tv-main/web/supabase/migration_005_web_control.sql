-- LauraTV control layer, part 1. Run in the Supabase SQL editor after migrations 002-004. Safe to run twice.

-- 1) Announcements can target everyone, the Android app, or the website.
alter table public.app_announcements add column if not exists platform text not null default 'all';
do $$ begin
  alter table public.app_announcements add constraint announcement_platform_valid check (platform in ('all','android','web'));
exception when duplicate_object then null; end $$;

-- 2) Audience stats split by platform (the website reports itself as 'web').
create or replace function public.admin_stats()
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_laura_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  select jsonb_build_object(
    'online_now', count(*) filter (where last_seen > now() - interval '5 minutes'),
    'today',      count(*) filter (where last_seen > now() - interval '1 day'),
    'week',       count(*) filter (where last_seen > now() - interval '7 days'),
    'total',      count(*),
    'new_today',  count(*) filter (where first_seen > now() - interval '1 day'),
    'versions',   coalesce((
      select jsonb_agg(jsonb_build_object('version_code', v, 'users', c) order by v desc)
      from (select version_code v, count(*) c from public.app_presence
            where last_seen > now() - interval '7 days' and platform <> 'web' group by version_code) s), '[]'::jsonb),
    'by_platform', coalesce((
      select jsonb_agg(jsonb_build_object('platform', p, 'online_now', online, 'today', today, 'total', total) order by p)
      from (select case when platform = 'web' then 'web' else 'android' end p,
                   count(*) filter (where last_seen > now() - interval '5 minutes') online,
                   count(*) filter (where last_seen > now() - interval '1 day') today,
                   count(*) total
            from public.app_presence group by 1) x), '[]'::jsonb)
  ) into r from public.app_presence;
  return r;
end; $$;
revoke all on function public.admin_stats() from public;
grant execute on function public.admin_stats() to authenticated;

-- 3) Remote settings. The website (and later the app) read these; only the owner can change them.
--    Rows: 'global' (both), 'web', 'app'. Nothing secret belongs in here: it is publicly readable.
create table if not exists public.app_config (
  key text primary key check (key in ('global','web','app')),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
alter table public.app_config enable row level security;

drop policy if exists "public can read config" on public.app_config;
create policy "public can read config" on public.app_config for select to anon, authenticated using (true);
drop policy if exists "owner can insert config" on public.app_config;
create policy "owner can insert config" on public.app_config for insert to authenticated with check (public.is_laura_admin());
drop policy if exists "owner can update config" on public.app_config;
create policy "owner can update config" on public.app_config for update to authenticated using (public.is_laura_admin()) with check (public.is_laura_admin());
drop policy if exists "owner can delete config" on public.app_config;
create policy "owner can delete config" on public.app_config for delete to authenticated using (public.is_laura_admin());

create or replace function public.touch_app_config() returns trigger language plpgsql as $$
begin new.updated_at = now(); new.updated_by = auth.uid(); return new; end; $$;
drop trigger if exists app_config_touch on public.app_config;
create trigger app_config_touch before insert or update on public.app_config for each row execute function public.touch_app_config();

insert into public.app_config(key, value) values
  ('global', '{}'),
  ('web',    '{"devtools_guard": true, "providers": {"order": [], "disabled": []}}'),
  ('app',    '{"providers": {"order": [], "disabled": []}}')
on conflict (key) do nothing;
