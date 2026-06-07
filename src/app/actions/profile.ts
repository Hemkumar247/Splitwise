"use server";

import { revalidatePath } from "next/cache";
import { requireActionUser } from "@/app/actions/shared";
import { fromZodError, type ActionResult } from "@/lib/action-result";
import { profileSchema } from "@/lib/validators";

export async function updateProfileAction(formData: FormData): Promise<ActionResult> {
  try {
    const payload = profileSchema.parse({
      avatarUrl: formData.get("avatarUrl"),
      fullName: formData.get("fullName"),
    });

    const { supabase, user } = await requireActionUser();
    const { error } = await supabase
      .from("profiles")
      .update({
        avatar_url: payload.avatarUrl || null,
        full_name: payload.fullName,
      })
      .eq("id", user.id);

    if (error) {
      return {
        message: error.message,
        ok: false,
      };
    }

    revalidatePath("/profile");
    revalidatePath("/settings");
    revalidatePath("/dashboard");

    return {
      message: "Profile updated.",
      ok: true,
    };
  } catch (error) {
    if (error instanceof Error && "issues" in error) {
      return fromZodError(error as never);
    }

    return {
      message: error instanceof Error ? error.message : "Unable to update profile.",
      ok: false,
    };
  }
}
