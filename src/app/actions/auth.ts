"use server";

import { ZodError } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { emptyActionState, fromZodError, type ActionResult } from "@/lib/action-result";
import { loginSchema, signUpSchema } from "@/lib/validators";

export async function loginAction(
  _previousState: ActionResult = emptyActionState,
  formData: FormData,
): Promise<ActionResult> {
  void _previousState;

  try {
    const payload = loginSchema.parse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: payload.email,
      password: payload.password,
    });

    if (error) {
      return {
        message: error.message,
        ok: false,
      };
    }
  } catch (error) {
    if (error instanceof ZodError) {
      return fromZodError(error);
    }

    return {
      message: "Unable to sign in right now. Please try again.",
      ok: false,
    };
  }

  redirect("/dashboard");
}

export async function signUpAction(
  _previousState: ActionResult = emptyActionState,
  formData: FormData,
): Promise<ActionResult> {
  void _previousState;

  try {
    const payload = signUpSchema.parse({
      email: formData.get("email"),
      fullName: formData.get("fullName"),
      password: formData.get("password"),
    });

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: {
          full_name: payload.fullName,
        },
      },
    });

    if (error) {
      return {
        message: error.message,
        ok: false,
      };
    }

    if (!data.session) {
      redirect("/login?status=account-created");
    }
  } catch (error) {
    if (error instanceof ZodError) {
      return fromZodError(error);
    }

    return {
      message: "Unable to create your account right now. Please try again.",
      ok: false,
    };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
