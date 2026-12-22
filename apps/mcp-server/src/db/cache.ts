import { createHash } from "node:crypto";
import { getSupabase } from "./supabase.js";

const DEFAULT_CACHE_TTL_HOURS = 24;

export function getCacheTtlMs(): number {
  const configured = process.env.ADR_CACHE_TTL_HOURS;
  if (!configured) return DEFAULT_CACHE_TTL_HOURS * 60 * 60 * 1000;

  const ttlHours = Number(configured);
  if (!Number.isInteger(ttlHours) || ttlHours < 1) {
    throw new Error("ADR_CACHE_TTL_HOURS deve ser um inteiro maior ou igual a 1.");
  }
  return ttlHours * 60 * 60 * 1000;
}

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
        expires_at: new Date(now.getTime() + getCacheTtlMs()).toISOString(),
        updated_at: now.toISOString(),
      },
      { onConflict: "cache_key" }
    );

  if (error) throw new Error(`Falha ao salvar o cache: ${error.message}`);
}
