type SupabaseDiagnostic = {
  operation: string;
  table: "profiles" | "conversations" | "messages";
  error: { code?: string; message?: string; details?: string; hint?: string };
};

/** Server-only safe diagnostics: no tokens, authorization codes, or user content. */
export function logSupabaseError({ operation, table, error }: SupabaseDiagnostic) {
  console.error("[supabase.database]", {
    operation,
    table,
    code: error.code ?? "unknown",
    message: error.message ?? "Supabase operation failed",
    details: error.details,
    hint: error.hint,
  });
}
