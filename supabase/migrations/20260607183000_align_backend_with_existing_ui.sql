create type public.friendship_status as enum ('pending', 'accepted', 'declined');
create type public.theme_preference as enum ('system', 'light', 'dark');

create or replace function private.generate_expense_id()
returns text
language plpgsql
set search_path = ''
as $$
declare
  candidate text;
begin
  loop
    candidate := 'EXP_' || substring(private.generate_public_code(6) from 1 for 6);
    exit when not exists (
      select 1
      from public.profiles
      where expense_id = candidate
    );
  end loop;

  return candidate;
end;
$$;

alter table public.profiles
  add column if not exists full_name text,
  add column if not exists email text,
  add column if not exists expense_id text,
  add column if not exists avatar_url text,
  add column if not exists preferred_currency text default 'USD',
  add column if not exists theme_preference public.theme_preference default 'system';

update public.profiles
set full_name = coalesce(full_name, display_name);

update public.profiles
set avatar_url = coalesce(avatar_url, avatar_path);

update public.profiles as profiles
set email = coalesce(profiles.email, users.email, '')
from auth.users as users
where profiles.id = users.id
  and (profiles.email is null or profiles.email = '');

alter table public.profiles
  alter column expense_id set default private.generate_expense_id();

update public.profiles
set expense_id = private.generate_expense_id()
where expense_id is null;

alter table public.profiles
  alter column email set not null,
  alter column expense_id set not null,
  alter column preferred_currency set default 'USD',
  alter column preferred_currency set not null,
  alter column theme_preference set default 'system',
  alter column theme_preference set not null;

create unique index if not exists profiles_expense_id_idx
  on public.profiles (expense_id);

alter table public.profiles
  drop constraint if exists profiles_expense_id_format;

alter table public.profiles
  add constraint profiles_expense_id_format
  check (expense_id ~ '^EXP_[A-Z0-9]{6}$');

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved_name text;
begin
  resolved_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'display_name',
    split_part(coalesce(new.email, ''), '@', 1)
  );

  insert into public.profiles (id, display_name, full_name, email)
  values (new.id, resolved_name, resolved_name, coalesce(new.email, ''))
  on conflict (id) do update
  set
    display_name = coalesce(public.profiles.display_name, excluded.display_name),
    full_name = coalesce(public.profiles.full_name, excluded.full_name),
    email = excluded.email;

  return new;
end;
$$;

create or replace function private.sync_profile_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.full_name := coalesce(new.full_name, new.display_name);
  new.display_name := coalesce(new.display_name, new.full_name);
  new.avatar_url := coalesce(new.avatar_url, new.avatar_path);
  new.avatar_path := coalesce(new.avatar_path, new.avatar_url);
  return new;
end;
$$;

drop trigger if exists profiles_sync_legacy_fields on public.profiles;
create trigger profiles_sync_legacy_fields
  before insert or update on public.profiles
  for each row execute procedure private.sync_profile_fields();

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status public.friendship_status not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint friendships_distinct_users check (requester_id <> addressee_id)
);

create unique index if not exists friendships_pair_idx
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

drop trigger if exists friendships_set_updated_at on public.friendships;
create trigger friendships_set_updated_at
  before update on public.friendships
  for each row execute procedure private.set_updated_at();

alter table public.group_members
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists joined_at timestamptz default timezone('utc', now()),
  add column if not exists invited_by uuid references public.profiles (id) on delete set null;

update public.group_members
set
  id = coalesce(id, gen_random_uuid()),
  joined_at = coalesce(joined_at, created_at);

alter table public.group_members
  alter column id set not null,
  alter column joined_at set not null;

create unique index if not exists group_members_id_idx
  on public.group_members (id);

alter type public.expense_split_method rename value 'custom' to 'exact';
alter type public.expense_split_method add value if not exists 'percentage';

alter table public.expenses rename column title to description;
alter table public.expenses rename column total_amount to amount;
alter table public.expenses rename column spent_at to expense_date;
alter table public.expenses rename column split_method to split_type;
alter table public.expenses rename column receipt_path to bill_path;

alter table public.expenses
  alter column group_id drop not null,
  alter column expense_date type timestamptz using (expense_date::timestamptz),
  alter column expense_date set default timezone('utc', now());

alter table public.expense_splits
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists settled_amount numeric(12, 2) not null default 0,
  add column if not exists share_percentage numeric(5, 2);

update public.expense_splits
set id = coalesce(id, gen_random_uuid());

alter table public.expense_splits
  alter column id set not null;

create unique index if not exists expense_splits_id_idx
  on public.expense_splits (id);

alter table public.expense_splits
  drop constraint if exists expense_splits_share_percentage_range;

alter table public.expense_splits
  add constraint expense_splits_share_percentage_range
  check (share_percentage is null or (share_percentage >= 0 and share_percentage <= 100));

alter table public.settlements rename column from_user_id to payer_id;
alter table public.settlements rename column to_user_id to receiver_id;
alter table public.settlements rename column created_by to recorded_by;

alter table public.settlements
  alter column group_id drop not null;

create or replace function private.are_friends(left_user_id uuid, right_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.friendships
    where status = 'accepted'
      and (
        (requester_id = left_user_id and addressee_id = right_user_id)
        or (requester_id = right_user_id and addressee_id = left_user_id)
      )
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
      and (
        (group_id is not null and private.is_group_member(group_id, target_user_id))
        or created_by = target_user_id
        or paid_by = target_user_id
        or exists (
          select 1
          from public.expense_splits
          where expense_id = target_expense_id
            and participant_id = target_user_id
        )
      )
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
        or (
          group_id is not null
          and private.is_group_owner(group_id, target_user_id)
        )
      )
  );
$$;

create or replace function private.can_access_settlement(target_settlement_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.settlements
    where id = target_settlement_id
      and (
        (group_id is not null and private.is_group_member(group_id, target_user_id))
        or payer_id = target_user_id
        or receiver_id = target_user_id
        or recorded_by = target_user_id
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
  if new.group_id is not null then
    if not private.is_group_member(new.group_id, new.created_by) then
      raise exception 'Expense creator must be a member of the group';
    end if;

    if not private.is_group_member(new.group_id, new.paid_by) then
      raise exception 'Expense payer must be a member of the group';
    end if;
  elsif new.created_by <> new.paid_by and not private.are_friends(new.created_by, new.paid_by) then
    raise exception 'Direct expenses require the payer to be an accepted friend';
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
  target_creator_id uuid;
begin
  select group_id, created_by
  into target_group_id, target_creator_id
  from public.expenses
  where id = new.expense_id;

  if target_creator_id is null then
    raise exception 'Expense does not exist for split';
  end if;

  if target_group_id is not null then
    if not private.is_group_member(target_group_id, new.participant_id) then
      raise exception 'Split participant must be a member of the expense group';
    end if;
  elsif new.participant_id <> target_creator_id
    and not private.are_friends(target_creator_id, new.participant_id) then
    raise exception 'Direct split participants must be accepted friends';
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
  if new.group_id is not null then
    if not private.is_group_member(new.group_id, new.recorded_by) then
      raise exception 'Settlement recorder must be a member of the group';
    end if;

    if not private.is_group_member(new.group_id, new.payer_id) then
      raise exception 'Settlement payer must be a member of the group';
    end if;

    if not private.is_group_member(new.group_id, new.receiver_id) then
      raise exception 'Settlement receiver must be a member of the group';
    end if;
  else
    if new.recorded_by <> new.payer_id
      and not private.are_friends(new.recorded_by, new.payer_id) then
      raise exception 'Direct settlement payer must be an accepted friend';
    end if;

    if new.recorded_by <> new.receiver_id
      and not private.are_friends(new.recorded_by, new.receiver_id) then
      raise exception 'Direct settlement receiver must be an accepted friend';
    end if;
  end if;

  return new;
end;
$$;

grant select, insert, update, delete on public.friendships to authenticated;
grant all on public.friendships to service_role;

alter table public.friendships enable row level security;

drop policy if exists "group members can view groups" on public.groups;
drop policy if exists "users can create groups they own" on public.groups;
drop policy if exists "group owners can update groups" on public.groups;
drop policy if exists "group owners can delete groups" on public.groups;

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

drop policy if exists "group members can view memberships" on public.group_members;
drop policy if exists "group owners can add memberships" on public.group_members;
drop policy if exists "group owners can update memberships" on public.group_members;
drop policy if exists "group owners can delete memberships" on public.group_members;

create policy "group members can view memberships"
  on public.group_members
  for select
  to authenticated
  using ((select private.is_group_member(group_id, auth.uid())));

create policy "group members can add memberships"
  on public.group_members
  for insert
  to authenticated
  with check ((select private.is_group_member(group_id, auth.uid())));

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

drop policy if exists "group members can view expenses" on public.expenses;
drop policy if exists "group members can create expenses" on public.expenses;
drop policy if exists "expense creators and group owners can update expenses" on public.expenses;
drop policy if exists "expense creators and group owners can delete expenses" on public.expenses;

create policy "authenticated users can view accessible expenses"
  on public.expenses
  for select
  to authenticated
  using ((select private.can_access_expense(id, auth.uid())));

create policy "authenticated users can create expenses"
  on public.expenses
  for insert
  to authenticated
  with check (
    auth.uid() = created_by
    and (
      group_id is null
      or (select private.is_group_member(group_id, auth.uid()))
    )
  );

create policy "authenticated users can update expenses they manage"
  on public.expenses
  for update
  to authenticated
  using ((select private.can_manage_expense(id, auth.uid())))
  with check ((select private.can_manage_expense(id, auth.uid())));

create policy "authenticated users can delete expenses they manage"
  on public.expenses
  for delete
  to authenticated
  using ((select private.can_manage_expense(id, auth.uid())));

drop policy if exists "group members can view expense splits" on public.expense_splits;
drop policy if exists "expense creators and group owners can manage expense splits" on public.expense_splits;
drop policy if exists "expense creators and group owners can update expense splits" on public.expense_splits;
drop policy if exists "expense creators and group owners can delete expense splits" on public.expense_splits;

create policy "authenticated users can view accessible expense splits"
  on public.expense_splits
  for select
  to authenticated
  using ((select private.can_access_expense(expense_id, auth.uid())));

create policy "authenticated users can insert expense splits they manage"
  on public.expense_splits
  for insert
  to authenticated
  with check ((select private.can_manage_expense(expense_id, auth.uid())));

create policy "authenticated users can update expense splits they manage"
  on public.expense_splits
  for update
  to authenticated
  using ((select private.can_manage_expense(expense_id, auth.uid())))
  with check ((select private.can_manage_expense(expense_id, auth.uid())));

create policy "authenticated users can delete expense splits they manage"
  on public.expense_splits
  for delete
  to authenticated
  using ((select private.can_manage_expense(expense_id, auth.uid())));

drop policy if exists "group members can view settlements" on public.settlements;
drop policy if exists "group members can create settlements" on public.settlements;
drop policy if exists "settlement creators and group owners can update settlements" on public.settlements;
drop policy if exists "settlement creators and group owners can delete settlements" on public.settlements;

create policy "authenticated users can view accessible settlements"
  on public.settlements
  for select
  to authenticated
  using ((select private.can_access_settlement(id, auth.uid())));

create policy "authenticated users can create settlements"
  on public.settlements
  for insert
  to authenticated
  with check (
    auth.uid() = recorded_by
    and (
      group_id is null
      or (select private.is_group_member(group_id, auth.uid()))
    )
  );

create policy "authenticated users can update settlements they manage"
  on public.settlements
  for update
  to authenticated
  using (
    recorded_by = auth.uid()
    or (
      group_id is not null
      and (select private.is_group_owner(group_id, auth.uid()))
    )
  )
  with check (
    recorded_by = auth.uid()
    or (
      group_id is not null
      and (select private.is_group_owner(group_id, auth.uid()))
    )
  );

create policy "authenticated users can delete settlements they manage"
  on public.settlements
  for delete
  to authenticated
  using (
    recorded_by = auth.uid()
    or (
      group_id is not null
      and (select private.is_group_owner(group_id, auth.uid()))
    )
  );

create policy "users can view their friendships"
  on public.friendships
  for select
  to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid());

create policy "users can send friendships"
  on public.friendships
  for insert
  to authenticated
  with check (requester_id = auth.uid() and requester_id <> addressee_id);

create policy "participants can update friendships"
  on public.friendships
  for update
  to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid())
  with check (requester_id = auth.uid() or addressee_id = auth.uid());

create policy "participants can delete friendships"
  on public.friendships
  for delete
  to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid());

insert into storage.buckets (id, name, public)
values ('expense-bills', 'expense-bills', false)
on conflict (id) do nothing;

create policy "authenticated users can upload expense bills"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'expense-bills');

create policy "users can view their own expense bills"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'expense-bills'
    and owner_id = (select auth.jwt() ->> 'sub')
  );

create policy "users can update their own expense bills"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'expense-bills'
    and owner_id = (select auth.jwt() ->> 'sub')
  )
  with check (bucket_id = 'expense-bills');

create policy "users can delete their own expense bills"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'expense-bills'
    and owner_id = (select auth.jwt() ->> 'sub')
  );
