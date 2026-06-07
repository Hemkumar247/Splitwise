"use server";

import { revalidatePath } from "next/cache";
import { requireActionUser } from "@/app/actions/shared";
import { fromZodError, type ActionResult } from "@/lib/action-result";
import { settlementSchema } from "@/lib/validators";

export async function recordSettlementAction(
  formData: FormData,
): Promise<ActionResult<{ settlementId: string }>> {
  try {
    const payload = settlementSchema.parse({
      amount: formData.get("amount"),
      groupId: formData.get("groupId"),
      note: formData.get("note"),
      payerId: formData.get("payerId"),
      receiverId: formData.get("receiverId"),
      settledAt: formData.get("settledAt"),
    });

    if (payload.payerId === payload.receiverId) {
      return {
        message: "The payer and receiver need to be different people.",
        ok: false,
      };
    }

    const { supabase, user } = await requireActionUser();

    if (payload.groupId) {
      const { data: membership } = await supabase
        .from("group_members")
        .select("*")
        .eq("group_id", payload.groupId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (!membership) {
        return {
          message: "You do not have access to that group.",
          ok: false,
        };
      }
    } else {
      const { data: friendships } = await supabase
        .from("friendships")
        .select("*")
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
        .eq("status", "accepted");

      const allowedIds = new Set([
        user.id,
        ...(friendships ?? []).map((friendship) =>
          friendship.requester_id === user.id
            ? friendship.addressee_id
            : friendship.requester_id,
        ),
      ]);

      if (!allowedIds.has(payload.payerId) || !allowedIds.has(payload.receiverId)) {
        return {
          message: "Direct settlements can only happen with accepted friends.",
          ok: false,
        };
      }
    }

    const settlementId = crypto.randomUUID();
    const { error } = await supabase.from("settlements").insert({
      amount: payload.amount,
      group_id: payload.groupId || null,
      id: settlementId,
      note: payload.note || null,
      payer_id: payload.payerId,
      receiver_id: payload.receiverId,
      recorded_by: user.id,
      settled_at: new Date(payload.settledAt).toISOString(),
    });

    if (error) {
      return {
        message: error.message,
        ok: false,
      };
    }

    revalidatePath("/dashboard");
    revalidatePath("/expenses");
    if (payload.groupId) {
      revalidatePath(`/group/${payload.groupId}`);
    }

    return {
      data: {
        settlementId,
      },
      message: "Settlement recorded.",
      ok: true,
    };
  } catch (error) {
    if (error instanceof Error && "issues" in error) {
      return fromZodError<{ settlementId: string }>(error as never);
    }

    return {
      message: error instanceof Error ? error.message : "Unable to record the settlement.",
      ok: false,
    };
  }
}
