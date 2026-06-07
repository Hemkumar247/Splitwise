"use server";

import { ZodError } from "zod";
import { revalidatePath } from "next/cache";
import { requireActionUser } from "@/app/actions/shared";
import { fromZodError, type ActionResult } from "@/lib/action-result";
import { groupSchema, inviteMemberSchema } from "@/lib/validators";

export async function createGroupAction(
  formData: FormData,
): Promise<ActionResult<{ groupId: string }>> {
  try {
    const payload = groupSchema.parse({
      description: formData.get("description"),
      name: formData.get("name"),
    });

    const { supabase, user } = await requireActionUser();
    const { data: group, error: groupError } = await supabase
      .from("groups")
      .insert({
        created_by: user.id,
        description: payload.description || null,
        name: payload.name,
      })
      .select("*")
      .single();

    if (groupError || !group) {
      return {
        message: groupError?.message ?? "Unable to create the group.",
        ok: false,
      };
    }

    revalidatePath("/groups");
    revalidatePath("/dashboard");

    return {
      data: {
        groupId: group.id,
      },
      message: `${group.name} is ready.`,
      ok: true,
    };
  } catch (error) {
    if (error instanceof ZodError) {
      return fromZodError(error) as unknown as ActionResult<{ groupId: string }>;
    }

    return {
      message: error instanceof Error ? error.message : "Unable to create the group.",
      ok: false,
    };
  }
}

export async function inviteGroupMemberAction(
  formData: FormData,
): Promise<ActionResult> {
  try {
    const payload = inviteMemberSchema.parse({
      expenseId: String(formData.get("expenseId") ?? "").toUpperCase(),
      groupId: formData.get("groupId"),
    });

    const { supabase, user } = await requireActionUser();

    const [{ data: membership }, { data: targetProfile, error: profileError }] =
      await Promise.all([
        supabase
          .from("group_members")
          .select("*")
          .eq("group_id", payload.groupId)
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("profiles")
          .select("*")
          .eq("expense_id", payload.expenseId)
          .maybeSingle(),
      ]);

    if (!membership) {
      return {
        message: "You need to be a member of the group before inviting others.",
        ok: false,
      };
    }

    if (profileError || !targetProfile) {
      return {
        message: "We could not find that Expense ID.",
        ok: false,
      };
    }

    const { data: existingMember } = await supabase
      .from("group_members")
      .select("*")
      .eq("group_id", payload.groupId)
      .eq("user_id", targetProfile.id)
      .maybeSingle();

    if (existingMember) {
      return {
        message: `${targetProfile.full_name ?? targetProfile.email} is already in the group.`,
        ok: false,
      };
    }

    const { error: insertError } = await supabase.from("group_members").insert({
      group_id: payload.groupId,
      invited_by: user.id,
      role: "member",
      user_id: targetProfile.id,
    });

    if (insertError) {
      return {
        message: insertError.message,
        ok: false,
      };
    }

    revalidatePath("/groups");
    revalidatePath(`/group/${payload.groupId}`);

    return {
      message: `${targetProfile.full_name ?? targetProfile.email} joined the group.`,
      ok: true,
    };
  } catch (error) {
    if (error instanceof ZodError) {
      return fromZodError(error);
    }

    return {
      message: error instanceof Error ? error.message : "Unable to invite the member.",
      ok: false,
    };
  }
}
