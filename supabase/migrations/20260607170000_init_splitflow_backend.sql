create schema if not exists private;

revoke all on schema private from public;
revoke all on schema private from anon;
revoke all on schema private from authenticated;

create type public.group_role as enum ('owner', 'member');
create type public.expense_split_method as enum ('equal', 'custom');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  user_code text not null unique,
  display_name text,
  avatar_path text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_user_code_format check (user_code ~ '^[A-Z0-9]{8}$')
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  invite_code text not null unique,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint groups_invite_code_format check (invite_code ~ '^[A-Z0-9]{10}$')
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.group_role not null default 'member',
  created_at timestamptz not null default timezone('utc', now()),
  primary key (group_id, user_id)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  paid_by uuid not null references public.profiles (id) on delete restrict,
  created_by uuid not null references public.profiles (id) on delete restrict,
  title text not null,
  notes text,
  total_amount numeric(12, 2) not null check (total_amount > 0),
  currency_code text not null default 'USD',
  split_method public.expense_split_method not null default 'equal',
  receipt_path text,
  spent_at date not null default current_date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint expenses_currency_code_format check (currency_code ~ '^[A-Z]{3}$')
);

create table public.expense_splits (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  participant_id uuid not null references public.profiles (id) on delete restrict,
  share_amount numeric(12, 2) not null check (share_amount >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  primary key (expense_id, participant_id)
);

create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  from_user_id uuid not null references public.profiles (id) on delete restrict,
  to_user_id uuid not null references public.profiles (id) on delete restrict,
  created_by uuid not null references public.profiles (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  note text,
  settled_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint settlements_distinct_users check (from_user_id <> to_user_id)
);

create index group_members_user_id_idx
  on public.group_members (user_id, group_id);

create index expenses_group_id_spent_at_idx
  on public.expenses (group_id, spent_at desc);

create index expense_splits_participant_id_idx
  on public.expense_splits (participant_id, expense_id);

create index settlements_group_id_idx
  on public.settlements (group_id, settled_at desc);

create or replace function private.generate_public_code(code_length integer)
returns text
language plpgsql
set search_path = ''
as $$
declare
  candidate text;
begin
  loop
    candidate := upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for code_length));
    exit when candidate is not null;
  end loop;

  return candidate;
end;
$$;

create or replace function private.generate_user_code()
returns text
language plpgsql
set search_path = ''
as $$
declare
  candidate text;
begin
  loop
    candidate := private.generate_public_code(8);
    exit when not exists (
      select 1
      from public.profiles
      where user_code = candidate
    );
  end loop;

  return candidate;
end;
$$;

create or replace function private.generate_group_code()
returns text
language plpgsql
set search_path = ''
as $$
declare
  candidate text;
begin
  loop
    candidate := private.generate_public_code(10);
    exit when not exists (
      select 1
      from public.groups
      where invite_code = candidate
    );
  end loop;

  return candidate;
end;
$$;

alter table public.profiles
  alter column user_code set default private.generate_user_code();

alter table public.groups
  alter column invite_code set default private.generate_group_code();

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace function private.handle_new_group()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.created_by, 'owner')
  on conflict (group_id, user_id) do nothing;

  return new;
end;
$$;

create or replace function private.is_group_member(target_group_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = target_group_id
      and user_id = target_user_id
  );
$$;

create or replace function private.is_group_owner(target_group_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = target_group_id
      and user_id = target_user_id
      and role = 'owner'
  );
$$;

create or replace function private.can_access_expense(target_expense_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.expenses
    where id = target_expense_id
      and private.is_group_member(group_id, target_user_id)
  );
$$;

create or replace function private.can_manage_expense(target_expense_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.expenses
    where id = target_expense_id
      and (
        created_by = target_user_id
        or private.is_group_owner(group_id, target_user_id)
      )
  );
$$;

create or replace function private.assert_expense_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_group_member(new.group_id, new.created_by) then
    raise exception 'Expense creator must be a member of the group';
  end if;

  if not private.is_group_member(new.group_id, new.paid_by) then
    raise exception 'Expense payer must be a member of the group';
  end if;

  return new;
end;
$$;

create or replace function private.assert_split_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_group_id uuid;
begin
  select group_id
  into target_group_id
  from public.expenses
  where id = new.expense_id;

  if target_group_id is null then
    raise exception 'Expense does not exist for split';
  end if;

  if not private.is_group_member(target_group_id, new.participant_id) then
    raise exception 'Split participant must be a member of the expense group';
  end if;

  return new;
end;
$$;

create or replace function private.assert_settlement_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_group_member(new.group_id, new.created_by) then
    raise exception 'Settlement creator must be a member of the group';
  end if;

  if not private.is_group_member(new.group_id, new.from_user_id) then
    raise exception 'Settlement sender must be a member of the group';
  end if;

  if not private.is_group_member(new.group_id, new.to_user_id) then
    raise exception 'Settlement recipient must be a member of the group';
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure private.handle_new_user();

drop trigger if exists groups_add_owner_membership on public.groups;
create trigger groups_add_owner_membership
  after insert on public.groups
  for each row execute procedure private.handle_new_group();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute procedure private.set_updated_at();

drop trigger if exists groups_set_updated_at on public.groups;
create trigger groups_set_updated_at
  before update on public.groups
  for each row execute procedure private.set_updated_at();

drop trigger if exists expenses_set_updated_at on public.expenses;
create trigger expenses_set_updated_at
  before update on public.expenses
  for each row execute procedure private.set_updated_at();

drop trigger if exists settlements_set_updated_at on public.settlements;
create trigger settlements_set_updated_at
  before update on public.settlements
  for each row execute procedure private.set_updated_at();

drop trigger if exists expenses_assert_membership on public.expenses;
create trigger expenses_assert_membership
  before insert or update on public.expenses
  for each row execute procedure private.assert_expense_membership();

drop trigger if exists expense_splits_assert_membership on public.expense_splits;
create trigger expense_splits_assert_membership
  before insert or update on public.expense_splits
  for each row execute procedure private.assert_split_membership();

drop trigger if exists settlements_assert_membership on public.settlements;
create trigger settlements_assert_membership
  before insert or update on public.settlements
  for each row execute procedure private.assert_settlement_membership();

grant usage on schema public to authenticated, service_role;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.groups to authenticated;
grant select, insert, update, delete on public.group_members to authenticated;
grant select, insert, update, delete on public.expenses to authenticated;
grant select, insert, update, delete on public.expense_splits to authenticated;
grant select, insert, update, delete on public.settlements to authenticated;

grant all on public.profiles to service_role;
grant all on public.groups to service_role;
grant all on public.group_members to service_role;
grant all on public.expenses to service_role;
grant all on public.expense_splits to service_role;
grant all on public.settlements to service_role;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;
alter table public.settlements enable row level security;

create policy "authenticated users can view profiles"
  on public.profiles
  for select
  to authenticated
  using (true);

create policy "users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

create policy "users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "group members can view groups"
  on public.groups
  for select
  to authenticated
  using ((select private.is_group_member(id, auth.uid())));

create policy "users can create groups they own"
  on public.groups
  for insert
  to authenticated
  with check (auth.uid() = created_by);

create policy "group owners can update groups"
  on public.groups
  for update
  to authenticated
  using ((select private.is_group_owner(id, auth.uid())))
  with check ((select private.is_group_owner(id, auth.uid())));

create policy "group owners can delete groups"
  on public.groups
  for delete
  to authenticated
  using ((select private.is_group_owner(id, auth.uid())));

create policy "group members can view memberships"
  on public.group_members
  for select
  to authenticated
  using ((select private.is_group_member(group_id, auth.uid())));

create policy "group owners can add memberships"
  on public.group_members
  for insert
  to authenticated
  with check ((select private.is_group_owner(group_id, auth.uid())));

create policy "group owners can update memberships"
  on public.group_members
  for update
  to authenticated
  using ((select private.is_group_owner(group_id, auth.uid())))
  with check ((select private.is_group_owner(group_id, auth.uid())));

create policy "group owners can delete memberships"
  on public.group_members
  for delete
  to authenticated
  using ((select private.is_group_owner(group_id, auth.uid())));

create policy "group members can view expenses"
  on public.expenses
  for select
  to authenticated
  using ((select private.is_group_member(group_id, auth.uid())));

create policy "group members can create expenses"
  on public.expenses
  for insert
  to authenticated
  with check (
    auth.uid() = created_by
    and (select private.is_group_member(group_id, auth.uid()))
  );

create policy "expense creators and group owners can update expenses"
  on public.expenses
  for update
  to authenticated
  using (
    auth.uid() = created_by
    or (select private.is_group_owner(group_id, auth.uid()))
  )
  with check (
    auth.uid() = created_by
    or (select private.is_group_owner(group_id, auth.uid()))
  );

create policy "expense creators and group owners can delete expenses"
  on public.expenses
  for delete
  to authenticated
  using (
    auth.uid() = created_by
    or (select private.is_group_owner(group_id, auth.uid()))
  );

create policy "group members can view expense splits"
  on public.expense_splits
  for select
  to authenticated
  using ((select private.can_access_expense(expense_id, auth.uid())));

create policy "expense creators and group owners can manage expense splits"
  on public.expense_splits
  for insert
  to authenticated
  with check ((select private.can_manage_expense(expense_id, auth.uid())));

create policy "expense creators and group owners can update expense splits"
  on public.expense_splits
  for update
  to authenticated
  using ((select private.can_manage_expense(expense_id, auth.uid())))
  with check ((select private.can_manage_expense(expense_id, auth.uid())));

create policy "expense creators and group owners can delete expense splits"
  on public.expense_splits
  for delete
  to authenticated
  using ((select private.can_manage_expense(expense_id, auth.uid())));

create policy "group members can view settlements"
  on public.settlements
  for select
  to authenticated
  using ((select private.is_group_member(group_id, auth.uid())));

create policy "group members can create settlements"
  on public.settlements
  for insert
  to authenticated
  with check (
    auth.uid() = created_by
    and (select private.is_group_member(group_id, auth.uid()))
  );

create policy "settlement creators and group owners can update settlements"
  on public.settlements
  for update
  to authenticated
  using (
    auth.uid() = created_by
    or (select private.is_group_owner(group_id, auth.uid()))
  )
  with check (
    auth.uid() = created_by
    or (select private.is_group_owner(group_id, auth.uid()))
  );

create policy "settlement creators and group owners can delete settlements"
  on public.settlements
  for delete
  to authenticated
  using (
    auth.uid() = created_by
    or (select private.is_group_owner(group_id, auth.uid()))
  );

insert into storage.buckets (id, name, public)
values ('expense-receipts', 'expense-receipts', false)
on conflict (id) do nothing;

create policy "authenticated users can upload their own receipts"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'expense-receipts'
    and (storage.foldername(name))[1] = (select auth.jwt() ->> 'sub')
  );

create policy "users can view their own receipts"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'expense-receipts'
    and owner_id = (select auth.jwt() ->> 'sub')
  );

create policy "users can replace their own receipts"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'expense-receipts'
    and owner_id = (select auth.jwt() ->> 'sub')
  )
  with check (
    bucket_id = 'expense-receipts'
    and (storage.foldername(name))[1] = (select auth.jwt() ->> 'sub')
  );

create policy "users can delete their own receipts"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'expense-receipts'
    and owner_id = (select auth.jwt() ->> 'sub')
  );
