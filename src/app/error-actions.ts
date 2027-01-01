"use server";

export async function logAppErrorDigest(digest?: string) {
  if (!digest || !/^[a-zA-Z0-9_-]{1,100}$/.test(digest)) return;
  console.error("[app.error-boundary]", { digest });
}
