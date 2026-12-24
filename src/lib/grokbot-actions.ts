"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { connectGrokbotAccount, disconnectGrokbotAccount } from "@/lib/grokbot";

export async function connectGrokbot() {
  await connectGrokbotAccount();
  revalidatePath("/settings");
  redirect("/settings?grokbot=connected");
}

export async function disconnectGrokbot() {
  await disconnectGrokbotAccount();
  revalidatePath("/settings");
  redirect("/settings?grokbot=disconnected");
}
