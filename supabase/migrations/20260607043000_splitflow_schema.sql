create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  expense_id text not null unique,
  avatar_url text,
  preferred_currency text not null default 'USD',
  theme_preference text not null default 'system',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_expense_id_format check (expense_id ~ '^EXP_[A-Z0-9]{6}$'),
  constraint profiles_theme_preference_check check (theme_preference in ('system', 'light', 'dark'))
);

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint friendships_status_check check (status in ('pending', 'accepted', 'declined')),
  constraint friendships_not_self check (requester_id <> addressee_id)
);

create unique index if not exists friendships_unique_pair_idx
  on public.friendships (
    least(requester_id, addressee_id),
    greatest(requester_id, addressee_id)
  );

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member',
  invited_by uuid references public.profiles(id) on delete set null,
  joined_at timestamptz not null default timezone('utc', now()),
  constraint group_members_role_check check (role in ('owner', 'member')),
  constraint group_members_unique unique (group_id, user_id)
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  paid_by uuid not null references public.profiles(id) on delete restrict,
  description text not null,
  notes text,
  amount numeric(12, 2) not null check (amount > 0),
  currency_code text not null default 'USD',
  split_type text not null,
  expense_date timestamptz not null default timezone('utc', now()),
  bill_path text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint expenses_split_type_check check (split_type in ('equal', 'percentage', 'exact'))
);

create table if not exists public.expense_splits (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.expenses(id) on delete cascade,
  participant_id uuid not null references public.profiles(id) on delete cascade,
  share_amount numeric(12, 2) not null check (share_amount >= 0),
  share_percentage numeric(5, 2),
  settled_amount numeric(12, 2) not null default 0 check (settled_amount >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.settlements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  payer_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  note text,
  recorded_by uuid not null references public.profiles(id) on delete cascade,
  settled_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  constraint settlements_not_self check (payer_id <> receiver_id)
);

create index if not exists friendships_requester_idx on public.friendships(requester_id);
create index if not exists friendships_addressee_idx on public.friendships(addressee_id);
create index if not exists groups_created_by_idx on public.groups(created_by);
create index if not exists group_members_group_idx on public.group_members(group_id);
create index if not exists group_members_user_idx on public.group_members(user_id);
create index if not exists expenses_group_idx on public.expenses(group_id);
create index if not exists expenses_paid_by_idx on public.expenses(paid_by);
create index if not exists expenses_created_by_idx on public.expenses(created_by);
create index if not exists expense_splits_expense_idx on public.expense_splits(expense_id);
create index if not exists expense_splits_participant_idx on public.expense_splits(participant_id);
create index if not exists settlements_group_idx on public.settlements(group_id);
create index if not exists settlements_payer_idx on public.settlements(payer_id);
create index if not exists settlements_receiver_idx on public.settlements(receiver_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.generate_expense_id()
returns text
language plpgsql
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text := 'EXP_';
  idx int;
begin
  loop
    candidate := 'EXP_';

    for idx in 1..6 loop
      candidate := candidate
        || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;

    exit when not exists (
      select 1
      from public.profiles
      where expense_id = candidate
    );
  end loop;

  return candidate;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    email,
    full_name,
    expense_id
  )
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    public.generate_expense_id()
  );

  return new;
end;
$$;

create or replace function public.is_group_member(target_group_id uuid, target_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = target_group_id
      and user_id = target_user_id
  );
$$;

create or replace function public.can_access_expense(target_expense_id uuid, target_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.expenses e
    where e.id = target_expense_id
      and (
        (e.group_id is not null and public.is_group_member(e.group_id, target_user_id))
        or e.created_by = target_user_id
        or e.paid_by = target_user_id
        or exists (
          select 1
          from public.expense_splits es
          where es.expense_id = e.id
            and es.participant_id = target_user_id
        )
      )
  );
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

drop trigger if exists friendships_set_updated_at on public.friendships;
create trigger friendships_set_updated_at
before update on public.friendships
for each row
execute function public.set_updated_at();

drop trigger if exists groups_set_updated_at on public.groups;
create trigger groups_set_updated_at
before update on public.groups
for each row
execute function public.set_updated_at();

drop trigger if exists expenses_set_updated_at on public.expenses;
create trigger expenses_set_updated_at
before update on public.expenses
for each row
execute function public.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;
alter table public.settlements enable row level security;

create policy "profiles_select_authenticated"
on public.profiles
for select
to authenticated
using (true);

create policy "profiles_insert_self"
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

create policy "profiles_update_self"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "friendships_select_involved_users"
on public.friendships
for select
to authenticated
using (requester_id = auth.uid() or addressee_id = auth.uid());

create policy "friendships_insert_requester"
on public.friendships
for insert
to authenticated
with check (requester_id = auth.uid() and requester_id <> addressee_id);

create policy "friendships_update_involved_users"
on public.friendships
for update
to authenticated
using (requester_id = auth.uid() or addressee_id = auth.uid())
with check (requester_id = auth.uid() or addressee_id = auth.uid());

create policy "groups_select_members"
on public.groups
for select
to authenticated
using (public.is_group_member(id));

create policy "groups_insert_creator"
on public.groups
for insert
to authenticated
with check (created_by = auth.uid());

create policy "groups_update_members"
on public.groups
for update
to authenticated
using (created_by = auth.uid() or public.is_group_member(id))
with check (created_by = auth.uid() or public.is_group_member(id));

create policy "groups_delete_creator"
on public.groups
for delete
to authenticated
using (created_by = auth.uid());

create policy "group_members_select_group_members"
on public.group_members
for select
to authenticated
using (public.is_group_member(group_id));

create policy "group_members_insert_member_or_existing_member"
on public.group_members
for insert
to authenticated
with check (
  user_id = auth.uid()
  or exists (
    select 1
    from public.group_members gm
    where gm.group_id = group_members.group_id
      and gm.user_id = auth.uid()
  )
);

create policy "group_members_update_group_members"
on public.group_members
for update
to authenticated
using (public.is_group_member(group_id))
with check (public.is_group_member(group_id));

create policy "expenses_select_accessible"
on public.expenses
for select
to authenticated
using (public.can_access_expense(id));

create policy "expenses_insert_creator"
on public.expenses
for insert
to authenticated
with check (
  created_by = auth.uid()
  and (
    group_id is null
    or public.is_group_member(group_id)
  )
);

create policy "expenses_update_creator"
on public.expenses
for update
to authenticated
using (created_by = auth.uid())
with check (created_by = auth.uid());

create policy "expenses_delete_creator"
on public.expenses
for delete
to authenticated
using (created_by = auth.uid());

create policy "expense_splits_select_accessible_expense"
on public.expense_splits
for select
to authenticated
using (public.can_access_expense(expense_id));

create policy "expense_splits_insert_expense_creator"
on public.expense_splits
for insert
to authenticated
with check (
  exists (
    select 1
    from public.expenses e
    where e.id = expense_splits.expense_id
      and e.created_by = auth.uid()
  )
);

create policy "expense_splits_update_expense_creator"
on public.expense_splits
for update
to authenticated
using (
  exists (
    select 1
    from public.expenses e
    where e.id = expense_splits.expense_id
      and e.created_by = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.expenses e
    where e.id = expense_splits.expense_id
      and e.created_by = auth.uid()
  )
);

create policy "settlements_select_involved_users"
on public.settlements
for select
to authenticated
using (
  payer_id = auth.uid()
  or receiver_id = auth.uid()
  or recorded_by = auth.uid()
  or (group_id is not null and public.is_group_member(group_id))
);

create policy "settlements_insert_recorder"
on public.settlements
for insert
to authenticated
with check (
  recorded_by = auth.uid()
  and (
    group_id is null
    or public.is_group_member(group_id)
  )
);

create policy "settlements_update_recorder"
on public.settlements
for update
to authenticated
using (recorded_by = auth.uid())
with check (recorded_by = auth.uid());

create policy "settlements_delete_recorder"
on public.settlements
for delete
to authenticated
using (recorded_by = auth.uid());

insert into storage.buckets (id, name, public)
values ('expense-bills', 'expense-bills', false)
on conflict (id) do nothing;

create policy "expense_bills_select_accessible_expense"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'expense-bills'
  and public.can_access_expense(((storage.foldername(name))[1])::uuid)
);

create policy "expense_bills_insert_creator"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'expense-bills'
  and exists (
    select 1
    from public.expenses e
    where e.id = ((storage.foldername(name))[1])::uuid
      and e.created_by = auth.uid()
  )
);

create policy "expense_bills_update_creator"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'expense-bills'
  and exists (
    select 1
    from public.expenses e
    where e.id = ((storage.foldername(name))[1])::uuid
      and e.created_by = auth.uid()
  )
)
with check (
  bucket_id = 'expense-bills'
  and exists (
    select 1
    from public.expenses e
    where e.id = ((storage.foldername(name))[1])::uuid
      and e.created_by = auth.uid()
  )
);

create policy "expense_bills_delete_creator"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'expense-bills'
  and exists (
    select 1
    from public.expenses e
    where e.id = ((storage.foldername(name))[1])::uuid
      and e.created_by = auth.uid()
  )
);
