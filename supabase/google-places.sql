create table if not exists public.google_setup (
  id smallint primary key default 1 check (id = 1),
  audience text not null default 'admin' check (audience in ('off', 'admin', 'all'))
);
insert into public.google_setup (id) values (1) on conflict do nothing;

create table if not exists public.google_total (
  day date not null,
  kind text not null check (kind in ('map', 'search', 'place')),
  n integer not null default 0,
  primary key (day, kind)
);

create table if not exists public.google_user (
  day date not null,
  kind text not null check (kind in ('map', 'search', 'place')),
  user_id uuid not null references auth.users (id) on delete cascade,
  n integer not null default 0,
  primary key (user_id, day, kind)
);

create table if not exists public.place_spots (
  gid text primary key check (gid ~ '^[A-Za-z0-9_-]+$' and length(gid) between 10 and 300),
  lat double precision not null,
  lng double precision not null,
  at timestamptz not null default now()
);

alter table public.google_setup enable row level security;
alter table public.google_total enable row level security;
alter table public.google_user enable row level security;
alter table public.place_spots enable row level security;
revoke all on public.google_setup, public.google_total, public.google_user, public.place_spots from public, anon, authenticated;
grant select on public.google_setup to service_role;
grant select, insert, update, delete on public.place_spots to service_role;

create or replace function public.google_take(p_user uuid, p_kind text) returns boolean
language plpgsql security definer set search_path = '' as $fn$
declare
  today date := (now() at time zone 'America/Los_Angeles')::date;
  mine integer;
  total integer;
  month integer;
begin
  if p_user is null or p_kind not in ('map', 'search', 'place') then return false; end if;
  insert into public.google_total (day, kind) values (today, p_kind) on conflict do nothing;
  select n into total from public.google_total where day = today and kind = p_kind for update;
  if total >= 200 then return false; end if;
  select coalesce(sum(n), 0) into month from public.google_total where kind = p_kind and day >= date_trunc('month', today)::date;
  if month >= 5000 then return false; end if;
  select n into mine from public.google_user where user_id = p_user and day = today and kind = p_kind;
  if coalesce(mine, 0) >= (case p_kind when 'map' then 50 else 120 end) then return false; end if;
  insert into public.google_user as u (day, kind, user_id, n) values (today, p_kind, p_user, 1)
    on conflict (user_id, day, kind) do update set n = u.n + 1;
  update public.google_total set n = n + 1 where day = today and kind = p_kind;
  return true;
end
$fn$;
revoke all on function public.google_take(uuid, text) from public, anon, authenticated;
grant execute on function public.google_take(uuid, text) to service_role;

select cron.unschedule('wallet-google-cleanup') where exists (select 1 from cron.job where jobname = 'wallet-google-cleanup');
select cron.schedule('wallet-google-cleanup', '11 * * * *', $job$
  delete from public.place_spots where at < now() - interval '28 days';
  delete from public.google_user where day < current_date - 40;
  delete from public.google_total where day < current_date - 400;
$job$);
