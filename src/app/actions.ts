"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function session() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return { supabase, userId: data.claims.sub };
}

export async function renameConversation(id: string, form: FormData) {
  const title = String(form.get("title") ?? "").trim().slice(0, 80);
  const { supabase } = await session();
  const { data } = title ? await supabase.from("conversations").update({ title }).eq("id", id).select("id") : { data: null };
  if (!data?.length) redirect(`/?c=${encodeURIComponent(id)}&error=rename`);
  revalidatePath("/");
}

export async function deleteConversation(id: string) {
  const { supabase } = await session();
  const { data } = await supabase.from("conversations").delete().eq("id", id).select("id");
  if (!data?.length) redirect(`/?c=${encodeURIComponent(id)}&error=delete`);
  revalidatePath("/");
  redirect("/");
}
