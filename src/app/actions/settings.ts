"use server";

import { revalidatePath } from "next/cache";
import { requireActionUser } from "@/app/actions/shared";
import { fromZodError, type ActionResult } from "@/lib/action-result";
import { settingsSchema } from "@/lib/validators";

export async function updateSettingsAction(formData: FormData): Promise<ActionResult> {
  try {
    const payload = settingsSchema.parse({
      preferredCurrency: formData.get("preferredCurrency"),
      themePreference: formData.get("themePreference"),
    });

    const { supabase, user } = await requireActionUser();
    const { error } = await supabase
      .from("profiles")
      .update({
        preferred_currency: payload.preferredCurrency.toUpperCase(),
        theme_preference: payload.themePreference,
      })
      .eq("id", user.id);

    if (error) {
      return {
        message: error.message,
        ok: false,
      };
    }

    revalidatePath("/settings");
    revalidatePath("/profile");
    revalidatePath("/dashboard");

    return {
      message: "Settings saved.",
      ok: true,
    };
  } catch (error) {
    if (error instanceof Error && "issues" in error) {
      return fromZodError(error as never);
    }

    return {
      message: error instanceof Error ? error.message : "Unable to save settings.",
      ok: false,
    };
  }
}
