-- Run once in the Supabase SQL editor. Then create your user under Authentication and add it as admin (last line).
create table if not exists public.admins (user_id uuid primary key references auth.users on delete cascade);
create table if not exists public.site (id int primary key default 1 check (id = 1), data jsonb not null);
create table if not exists public.projects (id text primary key, position int not null, data jsonb not null);
create table if not exists public.visits (
  id bigint generated always as identity primary key, at timestamptz not null default now(), visitor uuid not null,
  page text not null check (length(page) <= 60), referrer text not null default '' check (length(referrer) <= 80));
create index if not exists visits_at on public.visits (at);

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

alter table public.admins enable row level security;   -- no policies: nobody can read or change it through the site
alter table public.site enable row level security;
alter table public.projects enable row level security;
alter table public.visits enable row level security;
revoke all on public.admins, public.site, public.projects, public.visits from anon, authenticated;
grant select on public.site, public.projects to anon, authenticated;
grant insert, update on public.site to authenticated;
grant insert, update, delete on public.projects to authenticated;
grant insert (visitor, page, referrer) on public.visits to anon, authenticated;
grant select on public.visits to authenticated;

create policy "everyone reads the site" on public.site for select using (true);
create policy "admin edits the site" on public.site for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "everyone reads projects" on public.projects for select using (true);
create policy "admin edits projects" on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "anyone adds a visit" on public.visits for insert with check (true);
create policy "admin reads visits" on public.visits for select to authenticated using (public.is_admin());

-- Saves the whole project list in one step, so it can never be half saved.
create or replace function public.save_projects(list jsonb, site_data jsonb) returns void language plpgsql set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  insert into public.site (id, data) values (1, site_data) on conflict (id) do update set data = excluded.data;
  delete from public.projects where true;
  insert into public.projects (id, position, data) select e.v ->> 'id', e.n, e.v from jsonb_array_elements(list) with ordinality e(v, n);
end $$;

create or replace function public.visit_stats(tz text) returns json language plpgsql stable set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return (select json_build_object(
    'visitors', (select count(distinct visitor) from public.visits),
    'views', (select count(*) from public.visits),
    'today', (select count(distinct visitor) from public.visits where (at at time zone tz)::date = (now() at time zone tz)::date),
    'days', (select json_agg(json_build_object('day', d.d::date::text, 'visitors', (select count(distinct v.visitor) from public.visits v where (v.at at time zone tz)::date = d.d::date), 'views', (select count(*) from public.visits v where (v.at at time zone tz)::date = d.d::date)) order by d.d)
      from generate_series((now() at time zone tz)::date - 13, (now() at time zone tz)::date, interval '1 day') d(d)),
    'pages', (select coalesce(json_agg(x), '[]') from (select page as name, count(*) as n from public.visits group by page order by n desc limit 8) x),
    'referrers', (select coalesce(json_agg(x), '[]') from (select referrer as name, count(*) as n from public.visits where referrer <> '' group by referrer order by n desc limit 8) x)));
end $$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.save_projects(jsonb, jsonb), public.visit_stats(text) from public, anon;
grant execute on function public.save_projects(jsonb, jsonb), public.visit_stats(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('media', 'media', true, 52428800, array['video/mp4', 'video/webm', 'image/jpeg']) on conflict (id) do nothing;
create policy "admin uploads videos" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());

-- After creating your user: insert into public.admins select id from auth.users where email = 'YOUR EMAIL';
