import "server-only";

type SupabaseDiagnostic = {
  operation: string;
  table: "profiles" | "conversations" | "messages";
  error: { code?: string; status?: number; message?: string };
};

function safeDatabaseMessage(code?: string, status?: number, rawMessage?: string): string {
  // Inspect only for classification. The original server/provider message is never logged.
  const normalized = rawMessage?.toLowerCase() ?? "";

  if (status === 401) {
    return "Supabase authentication failed; verify the API key and project URL match.";
  }

  if (code === "42501") {
    if (normalized.includes("row-level security")) {
      return "A row-level security policy rejected the database operation.";
    }
    if (normalized.startsWith("permission denied")) {
      return "The database role is missing a required table or column grant.";
    }
    return "Database permission or row-level security rejected the operation.";
  }

  if (status === 403) {
    return "Supabase permissions or row-level security denied the operation.";
  }

  switch (code) {
    case "PGRST205":
      return "Relation is missing from the PostgREST schema cache or is not exposed.";
    case "42P01":
      return "Database relation does not exist.";
    case "PGRST301":
    case "PGRST302":
    case "PGRST303":
      return "JWT/API key was rejected; verify the Supabase key and project URL match.";
    case "PGRST204":
      return "Requested column is missing from the PostgREST schema cache.";
    default:
      return "Supabase database operation failed.";
  }
}

/** Server-only diagnostics. Never log raw details, hints, tokens, or user content. */
export function logSupabaseError({ operation, table, error }: SupabaseDiagnostic) {
  const code = error.code ?? "unknown";
  console.error("[supabase.database]", {
    operation,
    table,
    code,
    message: safeDatabaseMessage(error.code, error.status, error.message),
  });
}
