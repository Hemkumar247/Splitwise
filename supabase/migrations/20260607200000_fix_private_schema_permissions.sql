-- Grant usage on private schema to authenticated users
grant usage on schema private to authenticated;

-- Drop and recreate the group select policy to allow group creators to select
-- their newly inserted groups before the AFTER INSERT trigger populates membership.
drop policy if exists "group members can view groups" on public.groups;

create policy "group members can view groups"
  on public.groups
  for select
  to authenticated
  using (
    created_by = auth.uid() or 
    (select private.is_group_member(id, auth.uid()))
  );

-- Drop old legacy policies from the initial schema to resolve conflicts and infinite recursion
drop policy if exists "profiles_select_authenticated" on public.profiles;
drop policy if exists "profiles_insert_self" on public.profiles;
drop policy if exists "profiles_update_self" on public.profiles;

drop policy if exists "friendships_select_involved_users" on public.friendships;
drop policy if exists "friendships_insert_requester" on public.friendships;
drop policy if exists "friendships_update_involved_users" on public.friendships;

drop policy if exists "groups_select_members" on public.groups;
drop policy if exists "groups_insert_creator" on public.groups;
drop policy if exists "groups_update_members" on public.groups;
drop policy if exists "groups_delete_creator" on public.groups;

drop policy if exists "group_members_select_group_members" on public.group_members;
drop policy if exists "group_members_insert_member_or_existing_member" on public.group_members;
drop policy if exists "group_members_update_group_members" on public.group_members;

drop policy if exists "expenses_select_accessible" on public.expenses;
drop policy if exists "expenses_insert_creator" on public.expenses;
drop policy if exists "expenses_update_creator" on public.expenses;
drop policy if exists "expenses_delete_creator" on public.expenses;

drop policy if exists "expense_splits_select_accessible_expense" on public.expense_splits;
drop policy if exists "expense_splits_insert_expense_creator" on public.expense_splits;
drop policy if exists "expense_splits_update_expense_creator" on public.expense_splits;

drop policy if exists "settlements_select_involved_users" on public.settlements;
drop policy if exists "settlements_insert_recorder" on public.settlements;
drop policy if exists "settlements_update_recorder" on public.settlements;
drop policy if exists "settlements_delete_recorder" on public.settlements;
