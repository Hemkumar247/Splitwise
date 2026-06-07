"use server";

import { revalidatePath } from "next/cache";
import { requireActionUser } from "@/app/actions/shared";
import { fromZodError, type ActionResult } from "@/lib/action-result";
import { acceptedReceiptTypes, receiptBucketName } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { roundCurrency, sanitizeFileName } from "@/lib/utils";
import { expenseParticipantSchema, expenseSchema, parseJsonField } from "@/lib/validators";

function resolveEqualShares(amount: number, participantIds: string[]) {
  const cents = Math.round(amount * 100);
  const baseShare = Math.floor(cents / participantIds.length);
  let remainder = cents - baseShare * participantIds.length;

  return participantIds.map((participantId) => {
    const shareInCents = baseShare + (remainder > 0 ? 1 : 0);
    remainder = Math.max(0, remainder - 1);

    return {
      participantId,
      shareAmount: roundCurrency(shareInCents / 100),
      sharePercentage: null,
    };
  });
}

function resolvePercentageShares(
  amount: number,
  participants: Array<{ participantId: string; sharePercentage?: number }>,
) {
  const total = roundCurrency(
    participants.reduce(
      (sum, participant) => sum + (participant.sharePercentage ?? 0),
      0,
    ),
  );

  if (Math.abs(total - 100) > 0.05) {
    throw new Error("Percentage splits need to total exactly 100%.");
  }

  let runningAmount = 0;

  return participants.map((participant, index) => {
    const percentage = participant.sharePercentage ?? 0;
    const shareAmount =
      index === participants.length - 1
        ? roundCurrency(amount - runningAmount)
        : roundCurrency((amount * percentage) / 100);

    runningAmount = roundCurrency(runningAmount + shareAmount);

    return {
      participantId: participant.participantId,
      shareAmount,
      sharePercentage: percentage,
    };
  });
}

function resolveExactShares(
  amount: number,
  participants: Array<{ participantId: string; shareAmount?: number }>,
) {
  const shares = participants.map((participant) => ({
    participantId: participant.participantId,
    shareAmount: roundCurrency(participant.shareAmount ?? 0),
    sharePercentage: null,
  }));

  const total = roundCurrency(
    shares.reduce((sum, participant) => sum + participant.shareAmount, 0),
  );

  if (Math.abs(total - amount) > 0.05) {
    throw new Error("Exact splits need to add up to the full expense amount.");
  }

  return shares;
}

async function getAccessibleParticipantIds(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const [{ data: memberships }, { data: friendships }] = await Promise.all([
    supabase.from("group_members").select("group_id,user_id"),
    supabase
      .from("friendships")
      .select("*")
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
      .eq("status", "accepted"),
  ]);

  const friendIds =
    friendships?.map((friendship) =>
      friendship.requester_id === userId
        ? friendship.addressee_id
        : friendship.requester_id,
    ) ?? [];

  return {
    friendIds,
    memberships: memberships ?? [],
  };
}

export async function createExpenseAction(
  formData: FormData,
): Promise<ActionResult<{ expenseId: string }>> {
  try {
    const participants = parseJsonField(
      formData.get("participants"),
      expenseParticipantSchema.array().min(2),
    );
    const payload = expenseSchema.parse({
      amount: formData.get("amount"),
      currencyCode: String(formData.get("currencyCode") ?? "USD").toUpperCase(),
      description: formData.get("description"),
      expenseDate: formData.get("expenseDate"),
      groupId: formData.get("groupId"),
      notes: formData.get("notes"),
      paidBy: formData.get("paidBy"),
      participants,
      splitType: formData.get("splitType"),
    });

    const { supabase, user } = await requireActionUser();
    const { friendIds, memberships } = await getAccessibleParticipantIds(
      supabase,
      user.id,
    );

    const participantIds = Array.from(
      new Set(payload.participants.map((participant) => participant.participantId)),
    );

    if (!participantIds.includes(payload.paidBy)) {
      return {
        message: "The payer needs to be one of the selected participants.",
        ok: false,
      };
    }

    if (payload.groupId) {
      const groupMemberIds = memberships
        .filter((membership) => membership.group_id === payload.groupId)
        .map((membership) => membership.user_id);

      if (!groupMemberIds.includes(user.id)) {
        return {
          message: "You do not have access to that group.",
          ok: false,
        };
      }

      const invalidParticipant = participantIds.find(
        (participantId) => !groupMemberIds.includes(participantId),
      );

      if (invalidParticipant) {
        return {
          message: "Every selected participant needs to belong to the group.",
          ok: false,
        };
      }
    } else {
      const allowedIds = new Set([user.id, ...friendIds]);
      const invalidParticipant = participantIds.find(
        (participantId) => !allowedIds.has(participantId),
      );

      if (invalidParticipant) {
        return {
          message: "Direct expenses can only include accepted friends.",
          ok: false,
        };
      }
    }

    const resolvedSplits =
      payload.splitType === "equal"
        ? resolveEqualShares(payload.amount, participantIds)
        : payload.splitType === "percentage"
          ? resolvePercentageShares(payload.amount, payload.participants)
          : resolveExactShares(payload.amount, payload.participants);

    const expenseId = crypto.randomUUID();
    const expenseInsert = {
      amount: payload.amount,
      created_by: user.id,
      currency_code: payload.currencyCode,
      description: payload.description,
      expense_date: new Date(payload.expenseDate).toISOString(),
      group_id: payload.groupId || null,
      id: expenseId,
      notes: payload.notes || null,
      paid_by: payload.paidBy,
      split_type: payload.splitType,
    } as const;

    const { error: expenseError } = await supabase.from("expenses").insert(expenseInsert);

    if (expenseError) {
      return {
        message: expenseError.message,
        ok: false,
      };
    }

    const bill = formData.get("bill");
    if (bill instanceof File && bill.size > 0) {
      if (!acceptedReceiptTypes.includes(bill.type) || bill.size > 5 * 1024 * 1024) {
        await supabase.from("expenses").delete().eq("id", expenseId);

        return {
          message: "Bills must be a JPG, PNG, or PDF up to 5MB.",
          ok: false,
        };
      }

      const billPath = `${expenseId}/${Date.now()}-${sanitizeFileName(bill.name)}`;
      const { error: uploadError } = await supabase.storage
        .from(receiptBucketName)
        .upload(billPath, bill, {
          contentType: bill.type,
          upsert: false,
        });

      if (uploadError) {
        await supabase.from("expenses").delete().eq("id", expenseId);

        return {
          message: uploadError.message,
          ok: false,
        };
      }

      await supabase
        .from("expenses")
        .update({
          bill_path: billPath,
        })
        .eq("id", expenseId);
    }

    const { error: splitsError } = await supabase.from("expense_splits").insert(
      resolvedSplits.map((split) => ({
        expense_id: expenseId,
        participant_id: split.participantId,
        share_amount: split.shareAmount,
        share_percentage: split.sharePercentage,
      })),
    );

    if (splitsError) {
      await supabase.from("expenses").delete().eq("id", expenseId);

      return {
        message: splitsError.message,
        ok: false,
      };
    }

    revalidatePath("/dashboard");
    revalidatePath("/expenses");
    revalidatePath("/groups");
    if (payload.groupId) {
      revalidatePath(`/group/${payload.groupId}`);
    }

    return {
      data: {
        expenseId,
      },
      message: "Expense split created.",
      ok: true,
    };
  } catch (error) {
    if (error instanceof Error && "issues" in error) {
      return fromZodError<{ expenseId: string }>(error as never);
    }

    return {
      message: error instanceof Error ? error.message : "Unable to create the expense.",
      ok: false,
    };
  }
}
