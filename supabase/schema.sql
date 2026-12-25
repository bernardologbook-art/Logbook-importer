-- Pilot Logbook · Friends backend. Paste this whole file into Supabase → SQL Editor → Run.
-- Safe to run once on a new project.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);

create table public.shares (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 30000),
  updated_at timestamptz not null default now()
);

create table public.friendships (
  id bigint generated always as identity primary key,
  requester uuid not null references public.profiles(id) on delete cascade,
  addressee uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  check (requester <> addressee)
);
create unique index friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));

alter table public.profiles    enable row level security;
alter table public.shares      enable row level security;
alter table public.friendships enable row level security;

-- helpers (security definer so policies can look at friendships without recursion)
create function public.are_friends(a uuid, b uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from friendships f where f.status = 'accepted'
    and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a)))
$$;
create function public.is_related(a uuid, b uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from friendships f
    where (f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))
$$;

-- profiles: you see yourself and people you have a request/friendship with. Nobody can list everyone.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_related(id, auth.uid()));
create policy profiles_insert on public.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_delete on public.profiles for delete to authenticated using (id = auth.uid());

-- shares: your own row, plus the rows of accepted friends
create policy shares_select on public.shares for select to authenticated
  using (user_id = auth.uid() or public.are_friends(user_id, auth.uid()));
create policy shares_insert on public.shares for insert to authenticated with check (user_id = auth.uid());
create policy shares_update on public.shares for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy shares_delete on public.shares for delete to authenticated using (user_id = auth.uid());

-- friendships: only the two people involved. Only the addressee can accept. Either can delete.
create policy fs_select on public.friendships for select to authenticated using (auth.uid() in (requester, addressee));
create policy fs_insert on public.friendships for insert to authenticated with check (requester = auth.uid() and status = 'pending');
create policy fs_update on public.friendships for update to authenticated
  using (addressee = auth.uid() and status = 'pending') with check (addressee = auth.uid() and status = 'accepted');
create policy fs_delete on public.friendships for delete to authenticated using (auth.uid() in (requester, addressee));

-- find one pilot by exact handle (no browsing of all users)
create function public.find_profile(h text) returns table (id uuid, handle text, name text)
language sql security definer stable set search_path = public as $$
  select p.id, p.handle, p.name from profiles p where p.handle = lower(h) and p.id <> auth.uid()
$$;

-- delete my account and everything online (cascades to profile, shares, friendships)
create function public.delete_me() returns void
language sql security definer set search_path = public, auth as $$
  delete from auth.users where id = auth.uid()
$$;

revoke all on function public.find_profile(text), public.delete_me(), public.are_friends(uuid,uuid), public.is_related(uuid,uuid) from public, anon;
grant execute on function public.find_profile(text), public.delete_me(), public.are_friends(uuid,uuid), public.is_related(uuid,uuid) to authenticated;
