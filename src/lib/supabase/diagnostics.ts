import "server-only";

type SupabaseDiagnostic = {
  operation: string;
  table: "profiles" | "conversations" | "messages";
  error: { code?: string };
};

function safeCategory(code?: string) {
  switch (code) {
    case "PGRST205": return "schema_cache_missing_relation";
    case "42P01": return "database_relation_missing";
    case "42883": return "database_function_missing";
    case "42501": return "permission_or_rls_denied";
    case "23505": return "unique_constraint_conflict";
    case "23503": return "foreign_key_constraint_failed";
    default: return "supabase_operation_failed";
  }
}

/** Server-only diagnostics. Never log raw PostgREST text, details, hints, or user data. */
export function logSupabaseError({ operation, table, error }: SupabaseDiagnostic) {
  console.error("[supabase.database]", {
    operation,
    table,
    code: error.code ?? "unknown",
    message: safeCategory(error.code),
  });
}
