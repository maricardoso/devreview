import { createHash } from "node:crypto";
import { getSupabase } from "./supabase.js";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export function createCacheKey(cacheType: string, teamId: string, input: string): string {
  return createHash("sha256")
    .update(`${cacheType}:${teamId}:${input.trim().toLowerCase()}`)
    .digest("hex");
}

export async function getCachedResult<T>(
  cacheKey: string,
  cacheType: string,
  teamId: string
): Promise<T | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("review_cache")
    .select("result, expires_at")
    .eq("cache_key", cacheKey)
    .eq("cache_type", cacheType)
    .eq("team_id", teamId)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (error) throw new Error(`Falha ao consultar o cache: ${error.message}`);
  return (data?.result as T | undefined) ?? null;
}

export async function setCachedResult(
  cacheKey: string,
  cacheType: string,
  teamId: string,
  result: unknown
): Promise<void> {
  const supabase = getSupabase();
  const now = new Date();
  const { error } = await supabase
    .from("review_cache")
    .upsert(
      {
        cache_key: cacheKey,
        cache_type: cacheType,
        team_id: teamId,
        result,
        expires_at: new Date(now.getTime() + CACHE_TTL_MS).toISOString(),
        updated_at: now.toISOString(),
      },
      { onConflict: "cache_key" }
    );

  if (error) throw new Error(`Falha ao salvar o cache: ${error.message}`);
}
