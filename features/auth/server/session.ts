import { createClient } from "@/lib/supabase/server";
import { normalizeAppRole, type AppRole } from "@/features/auth/types";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: AppRole;
};

export type SessionContext = {
  supabase: SupabaseServerClient;
  user: SessionUser;
};

async function fetchSessionContext(): Promise<SessionContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, role")
    .eq("id", user.id)
    .single();

  return {
    supabase,
    user: {
      id: user.id,
      email: user.email ?? "",
      name: profile?.name ?? user.email?.split("@")[0] ?? "Staff Member",
      role: normalizeAppRole(profile?.role),
    },
  };
}

export async function getSessionContext() {
  return fetchSessionContext();
}

export async function requireSessionContext(): Promise<SessionContext> {
  const context = await fetchSessionContext();

  if (!context) {
    throw new Error("Unauthorized");
  }

  return context;
}
