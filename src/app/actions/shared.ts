"use server";

import { createClient } from "@/lib/supabase/server";

export async function requireActionUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("You need to sign in before continuing.");
  }

  return {
    supabase,
    user,
  };
}
