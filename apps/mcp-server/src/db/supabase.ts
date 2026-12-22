import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error(
      "SUPABASE_URL e SUPABASE_SECRET_KEY são obrigatórios. " +
        "Copie .env.example para .env na raiz e preencha com os dados do projeto Supabase."
    );
  }

  client ??= createClient(supabaseUrl, supabaseSecretKey);
  return client;
}