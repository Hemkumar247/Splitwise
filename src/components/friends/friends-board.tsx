"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { respondToFriendRequestAction, sendFriendRequestAction } from "@/app/actions/friends";
import { EmptyState } from "@/components/shared/empty-state";
import { SubmitButton } from "@/components/shared/submit-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatRelativeTime } from "@/lib/format";
import type { FriendSummary } from "@/types/app";
import { Users } from "lucide-react";

type FriendsBoardProps = {
  accepted: FriendSummary[];
  incoming: FriendSummary[];
  outgoing: FriendSummary[];
};

type OptimisticFriendState = {
  accepted: FriendSummary[];
  incoming: FriendSummary[];
  outgoing: FriendSummary[];
};

type OptimisticAction =
  | { type: "request"; expenseId: string }
  | { type: "respond"; friendshipId: string; status: "accepted" | "declined" };

export function FriendsBoard({
  accepted,
  incoming,
  outgoing,
}: FriendsBoardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimisticState, updateOptimisticState] = useOptimistic<
    OptimisticFriendState,
    OptimisticAction
  >(
    {
      accepted,
      incoming,
      outgoing,
    },
    (state, action) => {
      if (action.type === "request") {
        return {
          ...state,
          outgoing: [
            {
              createdAt: new Date().toISOString(),
              direction: "outgoing",
              friendshipId: crypto.randomUUID(),
              profile: {
                avatar_url: null,
                email: "Pending lookup",
                expense_id: action.expenseId,
                full_name: "Pending request",
                id: crypto.randomUUID(),
                preferred_currency: "USD",
              },
              status: "pending",
            },
            ...state.outgoing,
          ],
        };
      }

      const target = state.incoming.find(
        (friend) => friend.friendshipId === action.friendshipId,
      );

      return {
        accepted:
          action.status === "accepted" && target
            ? [
                {
                  ...target,
                  direction: "accepted",
                  status: "accepted",
                },
                ...state.accepted,
              ]
            : state.accepted,
        incoming: state.incoming.filter(
          (friend) => friend.friendshipId !== action.friendshipId,
        ),
        outgoing: state.outgoing,
      };
    },
  );

  async function handleRequestAction(formData: FormData) {
    const expenseId = String(formData.get("expenseId") ?? "").toUpperCase();

    startTransition(async () => {
      updateOptimisticState({
        expenseId,
        type: "request",
      });

      const result = await sendFriendRequestAction(formData);

      if (!result.ok) {
        toast.error(result.message);
        router.refresh();
        return;
      }

      toast.success(result.message);
      router.refresh();
    });
  }

  function handleResponse(friendshipId: string, status: "accepted" | "declined") {
    startTransition(async () => {
      updateOptimisticState({
        friendshipId,
        status,
        type: "respond",
      });

      const formData = new FormData();
      formData.set("friendshipId", friendshipId);
      formData.set("status", status);

      const result = await respondToFriendRequestAction(formData);

      if (!result.ok) {
        toast.error(result.message);
        router.refresh();
        return;
      }

      toast.success(result.message);
      router.refresh();
    });
  }

  const FriendList = ({ items }: { items: FriendSummary[] }) =>
    items.length === 0 ? (
      <EmptyState
        icon={Users}
        title="Nothing here yet"
        description="Try adding a friend with their Expense ID or wait for someone to invite you."
      />
    ) : (
      <div className="space-y-2 sm:space-y-3">
        {items.map((item) => (
          <div
            key={item.friendshipId}
            className="glass-panel rounded-[1.4rem] sm:rounded-[1.7rem] p-3 sm:p-4"
          >
            {/* Top row: avatar + info + status badge */}
            <div className="flex items-center gap-3">
              <Avatar className="size-9 sm:size-10 shrink-0">
                <AvatarImage
                  src={item.profile.avatar_url ?? undefined}
                  alt={item.profile.full_name ?? item.profile.email}
                />
                <AvatarFallback className="text-xs">
                  {(item.profile.full_name ?? item.profile.email).slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {item.profile.full_name ?? item.profile.email}
                </p>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {item.profile.expense_id}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatRelativeTime(item.createdAt)}
                </p>
              </div>
              <Badge
                className="shrink-0 text-xs"
                variant={
                  item.status === "accepted"
                    ? "success"
                    : item.direction === "incoming"
                      ? "warning"
                      : "neutral"
                }
              >
                {item.status}
              </Badge>
            </div>

            {/* Action buttons for incoming requests */}
            {item.direction === "incoming" ? (
              <div className="mt-3 flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleResponse(item.friendshipId, "accepted")}
                  disabled={isPending}
                >
                  Accept
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleResponse(item.friendshipId, "declined")}
                  disabled={isPending}
                >
                  Decline
                </Button>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    );

  return (
    <div className="grid gap-6 lg:grid-cols-[0.88fr_1.12fr]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Add a friend</CardTitle>
          <CardDescription>
            Send a friend request with the other person&apos;s unique Expense ID.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleRequestAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="expenseId">Expense ID</Label>
              <Input
                id="expenseId"
                name="expenseId"
                placeholder="EXP_83FK29"
                required
              />
            </div>
            <SubmitButton className="w-full" busyLabel="Sending request...">
              Send request
            </SubmitButton>
          </form>
        </CardContent>
      </Card>

      <Tabs defaultValue="accepted">
        <TabsList>
          <TabsTrigger value="accepted">Friends</TabsTrigger>
          <TabsTrigger value="incoming">Incoming</TabsTrigger>
          <TabsTrigger value="outgoing">Outgoing</TabsTrigger>
        </TabsList>
        <TabsContent value="accepted">
          <FriendList items={optimisticState.accepted} />
        </TabsContent>
        <TabsContent value="incoming">
          <FriendList items={optimisticState.incoming} />
        </TabsContent>
        <TabsContent value="outgoing">
          <FriendList items={optimisticState.outgoing} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
