import { AlertTriangle } from "lucide-react";
import { useAppSelector } from "@/store/hooks";
import { isSupabaseConfigured } from "@/lib/supabase";

export function DataSourceBanner() {
  const rulesErr = useAppSelector((s) => s.rules.fetchError);
  const historyErr = useAppSelector((s) => s.history.fetchError);
  const adrsErr = useAppSelector((s) => s.adrs.fetchError);
  const teamsErr = useAppSelector((s) => s.teams.fetchError);
  const selectedTeamId = useAppSelector((s) => s.teams.selectedTeamId);
  const fetchError = teamsErr ?? rulesErr ?? historyErr ?? adrsErr;

  if (!isSupabaseConfigured) {
    return (
      <div className="flex shrink-0 items-start gap-2 border-b border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden />
        <p>
          <span className="font-medium">Supabase não configurado.</span> Copie{" "}
          <code className="rounded bg-black/30 px-1 py-0.5 text-xs">
            .env.example
          </code>{" "}
          para{" "}
          <code className="rounded bg-black/30 px-1 py-0.5 text-xs">.env</code> na raiz{" "}
          e reinicie o Vite.
        </p>
      </div>
    );
  }

  if (!fetchError && !selectedTeamId) {
    return (
      <div className="flex shrink-0 items-start gap-2 border-b border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-sm text-indigo-100">
        <p>Selecione um time para carregar as informações.</p>
      </div>
    );
  }

  if (!fetchError) return null;

  const hint =
    /fetch|network|failed/i.test(fetchError) || fetchError.includes("ECONNREFUSED")
      ? " Confira SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no arquivo .env da raiz."
      : "";

  return (
    <div className="flex shrink-0 items-start gap-2 border-b border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden />
      <p>
        <span className="font-medium">Não foi possível falar com o Supabase.</span>{" "}
        {fetchError}.{hint}
      </p>
    </div>
  );
}
