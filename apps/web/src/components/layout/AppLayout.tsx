import { useEffect, useRef, useState } from "react";
import { Sidebar } from "./Sidebar";
import { DataSourceBanner } from "./DataSourceBanner";
import { useAppDispatch } from "@/store/hooks";
import {
  clearTeams,
  fetchTeams,
  saveDefaultTeam,
  setDefaultTeamError,
  setDefaultTeamId,
  setSelectedTeamId,
} from "@/store/slices/teamsSlice";
import { clearRules } from "@/store/slices/rulesSlice";
import { clearHistory } from "@/store/slices/historySlice";
import { clearAdrs } from "@/store/slices/adrsSlice";
import { useAuth } from "@/auth/AuthContext";
import { LoginPage } from "@/pages/LoginPage";
import { Button } from "@/components/ui/button";
import { GitPullRequest, ShieldAlert } from "lucide-react";
import { useAppSelector } from "@/store/hooks";
import { getSupabase } from "@/lib/supabase";
import { useNavigate } from "react-router-dom";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, role, loading, roleError, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [teamsLoadedForUserId, setTeamsLoadedForUserId] = useState<string | null>(
    null
  );
  const { items: teams, hasLoaded: teamsLoaded } = useAppSelector(
    (state) => state.teams
  );
  const preferenceLoadedForUser = useRef<string | null>(null);

  useEffect(() => {
    if (!loading && !user && window.location.pathname !== "/") {
      navigate("/", { replace: true });
    }
  }, [loading, navigate, user]);

  useEffect(() => {
    if (user && role) {
      let active = true;
      setTeamsLoadedForUserId(null);
      void dispatch(fetchTeams()).then((action) => {
        if (active && fetchTeams.fulfilled.match(action)) {
          setTeamsLoadedForUserId(user.id);
        }
      });
      return () => {
        active = false;
      };
    }

    setTeamsLoadedForUserId(null);
    dispatch(clearTeams());
    dispatch(clearRules());
    dispatch(clearHistory());
    dispatch(clearAdrs());
  }, [dispatch, user, role]);

  useEffect(() => {
    if (!user || !role) {
      preferenceLoadedForUser.current = null;
      return;
    }
    const userId = user.id;
    if (
      !teamsLoaded ||
      teamsLoadedForUserId !== userId ||
      preferenceLoadedForUser.current === userId
    ) {
      return;
    }

    preferenceLoadedForUser.current = userId;
    let active = true;

    async function loadDefaultTeam() {
      try {
        const { data, error } = await getSupabase()
          .from("user_preferences")
          .select("default_team_id")
          .eq("user_id", userId)
          .maybeSingle();
        if (error) throw new Error(error.message);
        if (!active) return;

        const preferredTeam = teams.find(
          (team) => team.id === data?.default_team_id
        );
        const teamToSelect = preferredTeam ?? teams[0];
        dispatch(setDefaultTeamId(preferredTeam?.id ?? null));
        if (teamToSelect) {
          dispatch(setSelectedTeamId(teamToSelect.id));
          if (!preferredTeam) {
            dispatch(
              saveDefaultTeam({
                userId,
                teamId: teamToSelect.id,
                notify: false,
              })
            );
          }
        }
      } catch (error) {
        if (!active) return;
        dispatch(
          setDefaultTeamError(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar seu time padrão."
          )
        );
        if (teams[0]) dispatch(setSelectedTeamId(teams[0].id));
      }
    }

    void loadDefaultTeam();
    return () => {
      active = false;
    };
  }, [dispatch, role, teams, teamsLoaded, teamsLoadedForUserId, user]);

  async function handleSignOut() {
    try {
      setSignOutError(null);
      await signOut();
      dispatch(clearTeams());
      dispatch(clearRules());
      dispatch(clearHistory());
      dispatch(clearAdrs());
      navigate("/", { replace: true });
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Não foi possível encerrar a sessão."
      );
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 text-sm text-gray-300">
        Verificando sessão...
      </div>
    );
  }

  if (!user) return <LoginPage />;

  if (!role) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-950 p-6 text-white">
        <section className="w-full max-w-lg rounded-xl border border-gray-800 bg-gray-900 p-8 shadow-2xl shadow-black/20">
          <div className="flex items-center gap-3 border-b border-gray-800 pb-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600">
              <GitPullRequest className="h-5 w-5 text-white" aria-hidden />
            </div>
            <span className="text-lg font-semibold tracking-tight">DevReview</span>
          </div>

          <div className="flex gap-4 py-6">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10">
              <ShieldAlert className="h-5 w-5 text-amber-400" aria-hidden />
            </div>
            <div className="space-y-2">
              <h1 className="text-lg font-semibold text-white">
                Não foi possível confirmar seu acesso
              </h1>
              <p className="text-sm leading-6 text-gray-400">
                Sua sessão está ativa, mas não conseguimos carregar as permissões
                desta conta. Tente novamente ou saia para entrar com outra conta.
              </p>
            </div>
          </div>

          {roleError && (
            <details className="mb-5 rounded-lg border border-gray-800 bg-gray-950/60 p-3">
              <summary className="cursor-pointer text-xs font-medium text-gray-400 hover:text-gray-200">
                Detalhes do erro
              </summary>
              <p role="alert" className="mt-2 break-words font-mono text-xs text-gray-500">
                {roleError}
              </p>
            </details>
          )}

          {signOutError && (
            <p role="alert" className="mb-5 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
              Não foi possível encerrar a sessão: {signOutError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              className="border-gray-700 bg-transparent text-gray-200 hover:bg-gray-800"
              onClick={() => void handleSignOut()}
            >
              Sair
            </Button>
            <Button
              className="bg-indigo-600 text-white hover:bg-indigo-500"
              onClick={() => window.location.reload()}
            >
              Tentar novamente
            </Button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <div className="flex h-screen bg-gray-950 text-white overflow-hidden">
      <Sidebar />
      <main className="flex flex-1 flex-col overflow-hidden">
        {signOutError && (
          <p role="alert" className="border-b border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-100">
            {signOutError}
          </p>
        )}
        <DataSourceBanner />
        {children}
      </main>
    </div>
  );
}
