import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

let client: SupabaseClient | null = null;

/**
 * Cliente Supabase lazy: evita derrubar o bundle inteiro quando o `.env` não existe.
 */
export function getSupabase(): SupabaseClient {
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      "VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY são obrigatórios. " +
        "Copie apps/web/.env.example para apps/web/.env e preencha com os dados do projeto Supabase."
    );
  }
  client ??= createClient(supabaseUrl, supabasePublishableKey);
  return client;
}
