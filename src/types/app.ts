import type { Database } from "@/lib/supabase/database.types";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type FriendshipRow = Database["public"]["Tables"]["friendships"]["Row"];
export type GroupRow = Database["public"]["Tables"]["groups"]["Row"];
export type GroupMemberRow = Database["public"]["Tables"]["group_members"]["Row"];
export type ExpenseRow = Database["public"]["Tables"]["expenses"]["Row"];
export type ExpenseSplitRow =
  Database["public"]["Tables"]["expense_splits"]["Row"];
export type SettlementRow = Database["public"]["Tables"]["settlements"]["Row"];

export type ProfileSummary = Pick<
  ProfileRow,
  "id" | "full_name" | "email" | "expense_id" | "avatar_url" | "preferred_currency"
>;

export type FriendSummary = {
  friendshipId: string;
  direction: "incoming" | "outgoing" | "accepted";
  profile: ProfileSummary;
  status: FriendshipRow["status"];
  createdAt: string;
};

export type GroupMemberSummary = {
  membershipId: string;
  joinedAt: string;
  role: GroupMemberRow["role"];
  profile: ProfileSummary;
};

export type GroupSummary = {
  group: GroupRow;
  memberCount: number;
  members: GroupMemberSummary[];
};

export type ExpenseParticipantShare = {
  id: string;
  participantId: string;
  profile: ProfileSummary;
  settledAmount: number;
  shareAmount: number;
  sharePercentage: number | null;
};

export type ExpenseItem = {
  expense: ExpenseRow;
  paidBy: ProfileSummary;
  participants: ExpenseParticipantShare[];
};

export type SettlementItem = {
  settlement: SettlementRow;
  payer: ProfileSummary;
  receiver: ProfileSummary;
};

export type BalanceSummary = {
  amount: number;
  counterparty: ProfileSummary;
  direction: "owed_to_you" | "you_owe";
};

export type SettlementSuggestion = {
  amount: number;
  from: ProfileSummary;
  to: ProfileSummary;
};

export type ActivityItem = {
  amount: number;
  currencyCode: string;
  direction: "owed_to_you" | "you_owe" | "settled";
  href: string;
  id: string;
  subtitle: string;
  timestamp: string;
  title: string;
  type: "expense" | "settlement";
};

export type DashboardMetrics = {
  friendsCount: number;
  groupsCount: number;
  recentActivity: ActivityItem[];
  totalOwed: number;
  totalOwing: number;
};

export type ExpenseParticipantInput = {
  participantId: string;
  shareAmount?: number;
  sharePercentage?: number;
};
