import type { SupabaseClient } from "@supabase/supabase-js";
import { buildSettlementSuggestions, getUserBalancesFromSuggestions } from "@/lib/settlements";
import type { Database } from "@/lib/supabase/database.types";
import type {
  ActivityItem,
  DashboardMetrics,
  ExpenseItem,
  ExpenseRow,
  ExpenseSplitRow,
  FriendSummary,
  FriendshipRow,
  GroupMemberRow,
  GroupMemberSummary,
  GroupRow,
  GroupSummary,
  ProfileRow,
  ProfileSummary,
  SettlementItem,
  SettlementSuggestion,
} from "@/types/app";

type TypedSupabase = SupabaseClient<Database>;

function unique(values: string[]) {
  return Array.from(new Set(values));
}

function profileToSummary(profile: ProfileRow): ProfileSummary {
  return {
    avatar_url: profile.avatar_url,
    email: profile.email,
    expense_id: profile.expense_id,
    full_name: profile.full_name,
    id: profile.id,
    preferred_currency: profile.preferred_currency,
  };
}

async function loadProfilesMap(supabase: TypedSupabase, ids: string[]) {
  const uniqueIds = unique(ids).filter(Boolean);

  if (uniqueIds.length === 0) {
    return new Map<string, ProfileRow>();
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .in("id", uniqueIds);

  if (error) {
    throw new Error(error.message);
  }

  return new Map(data.map((profile) => [profile.id, profile]));
}

function mapFriendships(
  userId: string,
  friendships: FriendshipRow[],
  profiles: Map<string, ProfileRow>,
) {
  return friendships
    .map<FriendSummary | null>((friendship) => {
      const isRequester = friendship.requester_id === userId;
      const counterpartyId = isRequester
        ? friendship.addressee_id
        : friendship.requester_id;
      const counterparty = profiles.get(counterpartyId);

      if (!counterparty) {
        return null;
      }

      const direction =
        friendship.status === "accepted"
          ? "accepted"
          : isRequester
            ? "outgoing"
            : "incoming";

      return {
        createdAt: friendship.created_at,
        direction,
        friendshipId: friendship.id,
        profile: profileToSummary(counterparty),
        status: friendship.status,
      };
    })
    .filter((friendship): friendship is FriendSummary => friendship !== null)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

async function loadExpenseItems(
  supabase: TypedSupabase,
  options?: { groupId?: string },
) {
  let expenseQuery = supabase
    .from("expenses")
    .select("*")
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (options?.groupId) {
    expenseQuery = expenseQuery.eq("group_id", options.groupId);
  }

  const { data: expenses, error: expensesError } = await expenseQuery;

  if (expensesError) {
    throw new Error(expensesError.message);
  }

  if (expenses.length === 0) {
    return [];
  }

  const expenseIds = expenses.map((expense) => expense.id);

  const { data: splits, error: splitsError } = await supabase
    .from("expense_splits")
    .select("*")
    .in("expense_id", expenseIds);

  if (splitsError) {
    throw new Error(splitsError.message);
  }

  const profileIds = unique(
    expenses
      .flatMap((expense) => [expense.paid_by, expense.created_by])
      .concat(splits.map((split) => split.participant_id)),
  );

  const profilesMap = await loadProfilesMap(supabase, profileIds);

  return mapExpenses(expenses, splits, profilesMap);
}

function mapExpenses(
  expenses: ExpenseRow[],
  splits: ExpenseSplitRow[],
  profilesMap: Map<string, ProfileRow>,
) {
  return expenses
    .map<ExpenseItem | null>((expense) => {
      const payer = profilesMap.get(expense.paid_by);

      if (!payer) {
        return null;
      }

      const participants = splits
        .filter((split) => split.expense_id === expense.id)
        .map((split) => {
          const profile = profilesMap.get(split.participant_id);

          if (!profile) {
            return null;
          }

          return {
            id: split.id,
            participantId: split.participant_id,
            profile: profileToSummary(profile),
            settledAmount: split.settled_amount,
            shareAmount: split.share_amount,
            sharePercentage: split.share_percentage,
          };
        })
        .filter((participant) => participant !== null);

      return {
        expense,
        paidBy: profileToSummary(payer),
        participants,
      };
    })
    .filter((expense): expense is ExpenseItem => expense !== null);
}

async function loadSettlementItems(
  supabase: TypedSupabase,
  options?: { groupId?: string },
) {
  let settlementQuery = supabase
    .from("settlements")
    .select("*")
    .order("settled_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (options?.groupId) {
    settlementQuery = settlementQuery.eq("group_id", options.groupId);
  }

  const { data: settlements, error } = await settlementQuery;

  if (error) {
    throw new Error(error.message);
  }

  if (settlements.length === 0) {
    return [];
  }

  const profilesMap = await loadProfilesMap(
    supabase,
    settlements.flatMap((settlement) => [
      settlement.payer_id,
      settlement.receiver_id,
      settlement.recorded_by,
    ]),
  );

  return settlements
    .map<SettlementItem | null>((settlement) => {
      const payer = profilesMap.get(settlement.payer_id);
      const receiver = profilesMap.get(settlement.receiver_id);

      if (!payer || !receiver) {
        return null;
      }

      return {
        payer: profileToSummary(payer),
        receiver: profileToSummary(receiver),
        settlement,
      };
    })
    .filter((settlement): settlement is SettlementItem => settlement !== null);
}

function buildActivityFeed(
  userId: string,
  expenses: ExpenseItem[],
  settlements: SettlementItem[],
) {
  const expenseActivity: ActivityItem[] = expenses.map(({ expense, participants }) => {
    const userShare = participants.find(
      (participant) => participant.participantId === userId,
    );

    const amount =
      expense.paid_by === userId
        ? participants
            .filter((participant) => participant.participantId !== userId)
            .reduce((total, participant) => total + participant.shareAmount, 0)
        : userShare?.shareAmount ?? 0;

    return {
      amount,
      currencyCode: expense.currency_code,
      direction: expense.paid_by === userId ? "owed_to_you" : "you_owe",
      href: expense.group_id ? `/group/${expense.group_id}` : "/expenses",
      id: expense.id,
      subtitle: expense.group_id
        ? `Shared inside a group expense`
        : `Direct split with friends`,
      timestamp: expense.created_at,
      title: expense.description,
      type: "expense",
    };
  });

  const settlementActivity: ActivityItem[] = settlements.map(
    ({ settlement, payer, receiver }) => ({
      amount: settlement.amount,
      currencyCode: "USD",
      direction: "settled",
      href: settlement.group_id ? `/group/${settlement.group_id}` : "/expenses",
      id: settlement.id,
      subtitle:
        settlement.payer_id === userId
          ? `You settled with ${receiver.full_name ?? receiver.email}`
          : `${payer.full_name ?? payer.email} settled with you`,
      timestamp: settlement.settled_at,
      title: "Settlement recorded",
      type: "settlement",
    }),
  );

  return [...expenseActivity, ...settlementActivity]
    .sort((left, right) => right.timestamp.localeCompare(left.timestamp))
    .slice(0, 8);
}

function sumBalancesByDirection(suggestions: SettlementSuggestion[], userId: string) {
  const balances = getUserBalancesFromSuggestions(userId, suggestions);

  return balances.reduce(
    (totals, balance) => {
      if (balance.direction === "owed_to_you") {
        totals.totalOwed += balance.amount;
      } else {
        totals.totalOwing += balance.amount;
      }

      return totals;
    },
    {
      totalOwed: 0,
      totalOwing: 0,
    },
  );
}

export async function getFriendsData(supabase: TypedSupabase, userId: string) {
  const { data: friendships, error } = await supabase
    .from("friendships")
    .select("*")
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const counterpartIds = friendships.map((friendship) =>
    friendship.requester_id === userId
      ? friendship.addressee_id
      : friendship.requester_id,
  );
  const profilesMap = await loadProfilesMap(supabase, counterpartIds);
  const items = mapFriendships(userId, friendships, profilesMap);

  return {
    accepted: items.filter((item) => item.status === "accepted"),
    incoming: items.filter((item) => item.direction === "incoming"),
    outgoing: items.filter((item) => item.direction === "outgoing"),
  };
}

export async function getGroupsData(supabase: TypedSupabase, userId: string) {
  const { data: memberships, error: membershipError } = await supabase
    .from("group_members")
    .select("*")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true });

  if (membershipError) {
    throw new Error(membershipError.message);
  }

  if (memberships.length === 0) {
    return [];
  }

  const groupIds = memberships.map((membership) => membership.group_id);

  const { data: groups, error: groupsError } = await supabase
    .from("groups")
    .select("*")
    .in("id", groupIds)
    .order("created_at", { ascending: false });

  if (groupsError) {
    throw new Error(groupsError.message);
  }

  const { data: allMembers, error: allMembersError } = await supabase
    .from("group_members")
    .select("*")
    .in("group_id", groupIds)
    .order("joined_at", { ascending: true });

  if (allMembersError) {
    throw new Error(allMembersError.message);
  }

  const profilesMap = await loadProfilesMap(
    supabase,
    allMembers.map((member) => member.user_id),
  );

  return mapGroups(groups, allMembers, profilesMap);
}

function mapGroups(
  groups: GroupRow[],
  members: GroupMemberRow[],
  profilesMap: Map<string, ProfileRow>,
) {
  return groups
    .map<GroupSummary>((group) => {
      const groupMembers = members
        .filter((member) => member.group_id === group.id)
        .map<GroupMemberSummary | null>((member) => {
          const profile = profilesMap.get(member.user_id);

          if (!profile) {
            return null;
          }

          return {
            joinedAt: member.joined_at,
            membershipId: member.id,
            profile: profileToSummary(profile),
            role: member.role,
          };
        })
        .filter((member): member is GroupMemberSummary => member !== null);

      return {
        group,
        memberCount: groupMembers.length,
        members: groupMembers,
      };
    })
    .sort((left, right) =>
      right.group.created_at.localeCompare(left.group.created_at),
    );
}

export async function getDashboardData(
  supabase: TypedSupabase,
  userId: string,
) {
  const [friends, groups, expenses, settlements, profileMap] = await Promise.all([
    getFriendsData(supabase, userId),
    getGroupsData(supabase, userId),
    loadExpenseItems(supabase),
    loadSettlementItems(supabase),
    loadProfilesMap(supabase, [userId]),
  ]);

  const profiles = [
    ...friends.accepted.map((friend) => friend.profile),
    ...groups.flatMap((group) => group.members.map((member) => member.profile)),
    profileToSummary(profileMap.get(userId)!),
  ];

  const suggestions = buildSettlementSuggestions(profiles, expenses, settlements);
  const totals = sumBalancesByDirection(suggestions, userId);

  const metrics: DashboardMetrics = {
    friendsCount: friends.accepted.length,
    groupsCount: groups.length,
    recentActivity: buildActivityFeed(userId, expenses, settlements),
    totalOwed: totals.totalOwed,
    totalOwing: totals.totalOwing,
  };

  return {
    groups: groups.slice(0, 4),
    metrics,
    suggestions: getUserBalancesFromSuggestions(userId, suggestions).slice(0, 5),
  };
}

export async function getGroupDetailData(
  supabase: TypedSupabase,
  userId: string,
  groupId: string,
) {
  const { data: group, error: groupError } = await supabase
    .from("groups")
    .select("*")
    .eq("id", groupId)
    .single();

  if (groupError) {
    return null;
  }

  const { data: memberships, error: membershipsError } = await supabase
    .from("group_members")
    .select("*")
    .eq("group_id", groupId)
    .order("joined_at", { ascending: true });

  if (membershipsError) {
    throw new Error(membershipsError.message);
  }

  const membersMap = await loadProfilesMap(
    supabase,
    memberships.map((membership) => membership.user_id),
  );
  const members = memberships
    .map<GroupMemberSummary | null>((membership) => {
      const profile = membersMap.get(membership.user_id);

      if (!profile) {
        return null;
      }

      return {
        joinedAt: membership.joined_at,
        membershipId: membership.id,
        profile: profileToSummary(profile),
        role: membership.role,
      };
    })
    .filter((member): member is GroupMemberSummary => member !== null);

  const [expenses, settlements] = await Promise.all([
    loadExpenseItems(supabase, { groupId }),
    loadSettlementItems(supabase, { groupId }),
  ]);

  const suggestions = buildSettlementSuggestions(
    members.map((member) => member.profile),
    expenses,
    settlements,
  );

  return {
    currentMember: members.find((member) => member.profile.id === userId) ?? null,
    expenses,
    group,
    members,
    settlements,
    suggestions,
  };
}

export async function getExpensesData(supabase: TypedSupabase, userId: string) {
  const [friends, groups, expenses, settlements, currentProfile] = await Promise.all([
    getFriendsData(supabase, userId),
    getGroupsData(supabase, userId),
    loadExpenseItems(supabase),
    loadSettlementItems(supabase),
    loadProfilesMap(supabase, [userId]),
  ]);

  const selectableProfiles = [
    profileToSummary(currentProfile.get(userId)!),
    ...friends.accepted.map((friend) => friend.profile),
  ];

  const suggestions = buildSettlementSuggestions(
    unique(selectableProfiles.map((profile) => profile.id)).map(
      (profileId) =>
        selectableProfiles.find((profile) => profile.id === profileId)!,
    ),
    expenses,
    settlements,
  );

  return {
    balances: getUserBalancesFromSuggestions(userId, suggestions),
    expenses,
    friends: friends.accepted,
    groups,
    settlements,
  };
}
