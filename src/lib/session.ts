import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const getCurrentSession = cache(async () => {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  return {
    supabase,
    session,
  };
});

export async function requireSession() {
  const context = await getCurrentSession();

  if (!context.session) {
    redirect("/login");
  }

  return context;
}

export async function getCurrentProfile() {
  const context = await getCurrentSession();

  if (!context.session) {
    return null;
  }

  const { data: profile, error } = await context.supabase
    .from("profiles")
    .select("*")
    .eq("id", context.session.user.id)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    ...context,
    profile,
  };
}

export async function requireProfile() {
  const context = await getCurrentProfile();

  if (!context?.session) {
    redirect("/login");
  }

  if (!context.profile) {
    throw new Error(
      "Profile not found. Make sure the Supabase migration has been applied before signing in.",
    );
  }

  return context;
}
