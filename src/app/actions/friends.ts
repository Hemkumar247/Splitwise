"use server";

import { revalidatePath } from "next/cache";
import { requireActionUser } from "@/app/actions/shared";
import { fromZodError, type ActionResult } from "@/lib/action-result";
import { friendRequestSchema, friendResponseSchema } from "@/lib/validators";

export async function sendFriendRequestAction(
  formData: FormData,
): Promise<ActionResult<{ expenseId: string }>> {
  try {
    const payload = friendRequestSchema.parse({
      expenseId: String(formData.get("expenseId") ?? "").toUpperCase(),
    });

    const { supabase, user } = await requireActionUser();

    const { data: targetProfile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("expense_id", payload.expenseId)
      .single();

    if (profileError || !targetProfile) {
      return {
        message: "We could not find a user with that Expense ID.",
        ok: false,
      };
    }

    if (targetProfile.id === user.id) {
      return {
        message: "You cannot add yourself.",
        ok: false,
      };
    }

    const { data: existingFriendship } = await supabase
      .from("friendships")
      .select("*")
      .or(
        `and(requester_id.eq.${user.id},addressee_id.eq.${targetProfile.id}),and(requester_id.eq.${targetProfile.id},addressee_id.eq.${user.id})`,
      )
      .maybeSingle();

    if (existingFriendship?.status === "accepted") {
      return {
        message: `${targetProfile.full_name ?? targetProfile.email} is already in your network.`,
        ok: false,
      };
    }

    if (existingFriendship?.status === "pending") {
      return {
        message: "A friend request is already pending.",
        ok: false,
      };
    }

    if (existingFriendship) {
      const { error: updateError } = await supabase
        .from("friendships")
        .update({
          addressee_id: targetProfile.id,
          requester_id: user.id,
          status: "pending",
        })
        .eq("id", existingFriendship.id);

      if (updateError) {
        return {
          message: updateError.message,
          ok: false,
        };
      }
    } else {
      const { error: insertError } = await supabase.from("friendships").insert({
        addressee_id: targetProfile.id,
        requester_id: user.id,
        status: "pending",
      });

      if (insertError) {
        return {
          message: insertError.message,
          ok: false,
        };
      }
    }

    revalidatePath("/friends");
    revalidatePath("/groups");

    return {
      data: {
        expenseId: payload.expenseId,
      },
      message: `Request sent to ${targetProfile.full_name ?? targetProfile.email}.`,
      ok: true,
    };
  } catch (error) {
    if (error instanceof Error && "issues" in error) {
      return fromZodError<{ expenseId: string }>(error as never);
    }

    return {
      message: error instanceof Error ? error.message : "Unable to send friend request.",
      ok: false,
    };
  }
}

export async function respondToFriendRequestAction(
  formData: FormData,
): Promise<ActionResult> {
  try {
    const payload = friendResponseSchema.parse({
      friendshipId: formData.get("friendshipId"),
      status: formData.get("status"),
    });

    const { supabase, user } = await requireActionUser();

    const { data: friendship, error: friendshipError } = await supabase
      .from("friendships")
      .select("*")
      .eq("id", payload.friendshipId)
      .single();

    if (friendshipError || !friendship) {
      return {
        message: "Friend request not found.",
        ok: false,
      };
    }

    if (friendship.addressee_id !== user.id) {
      return {
        message: "Only the invited user can respond to this request.",
        ok: false,
      };
    }

    const { error: updateError } = await supabase
      .from("friendships")
      .update({
        status: payload.status,
      })
      .eq("id", friendship.id);

    if (updateError) {
      return {
        message: updateError.message,
        ok: false,
      };
    }

    revalidatePath("/friends");
    revalidatePath("/dashboard");

    return {
      message:
        payload.status === "accepted"
          ? "Friend request accepted."
          : "Friend request declined.",
      ok: true,
    };
  } catch (error) {
    if (error instanceof Error && "issues" in error) {
      return fromZodError(error as never);
    }

    return {
      message: error instanceof Error ? error.message : "Unable to respond right now.",
      ok: false,
    };
  }
}
