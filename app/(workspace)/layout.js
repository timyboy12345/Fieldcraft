import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import { WorkspaceProvider } from "./workspace-session";

export default async function WorkspaceLayout({ children }) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error) throw error;
  if (!user) redirect("/login");

  return <WorkspaceProvider initialUser={user}>{children}</WorkspaceProvider>;
}
