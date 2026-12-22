import { useEffect, useState } from "react";
import { Sidebar } from "./Sidebar";
import { DataSourceBanner } from "./DataSourceBanner";
import { useAppDispatch } from "@/store/hooks";
import { clearTeams, fetchTeams } from "@/store/slices/teamsSlice";
import { clearRules } from "@/store/slices/rulesSlice";
import { clearHistory } from "@/store/slices/historySlice";
import { clearAdrs } from "@/store/slices/adrsSlice";
import { useAuth } from "@/auth/AuthContext";
import { LoginPage } from "@/pages/LoginPage";
import { Button } from "@/components/ui/button";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const dispatch = useAppDispatch();
  const { user, role, loading, roleError, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState<string | null>(null);

  useEffect(() => {
    if (user && role) {
      dispatch(fetchTeams());
      return;
    }

    dispatch(clearTeams());
    dispatch(clearRules());
    dispatch(clearHistory());
    dispatch(clearAdrs());
  }, [dispatch, user, role]);

  async function handleSignOut() {
    try {
      setSignOutError(null);
      await signOut();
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
      <div className="flex min-h-screen items-center justify-center bg-gray-950 p-6 text-white">
        <div className="max-w-lg space-y-4 rounded-lg border border-gray-800 bg-gray-900 p-6">
          <p role="alert" className="text-sm text-red-200">
            {roleError ?? "A conta não possui um papel autorizado."}
          </p>
          {signOutError && <p role="alert" className="text-sm text-red-200">{signOutError}</p>}
          <Button onClick={() => void handleSignOut()} variant="ghost">
            Sair
          </Button>
        </div>
      </div>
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
