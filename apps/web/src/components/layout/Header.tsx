import { useState } from "react";
import { TeamSelector } from "./TeamSelector";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface HeaderProps {
  title: string;
  action?: React.ReactNode;
}

export function Header({ title, action }: HeaderProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [signOutError, setSignOutError] = useState<string | null>(null);

  async function handleSignOut() {
    try {
      setSignOutError(null);
      await signOut();
      navigate("/", { replace: true });
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Não foi possível encerrar a sessão."
      );
    }
  }

  return (
    <>
      <header className="flex items-center justify-between border-b border-gray-800 bg-gray-900 px-6 py-4">
        <h1 className="text-lg font-semibold text-white">{title}</h1>
        <div className="flex items-center gap-3">
          <TeamSelector />
          {action && <div>{action}</div>}
          <span className="hidden text-xs text-gray-500 sm:inline">{user?.email}</span>
          <Button
            size="sm"
            variant="ghost"
            className="text-gray-400 hover:text-white"
            onClick={() => void handleSignOut()}
          >
            Sair
          </Button>
        </div>
      </header>
      {signOutError && (
        <p role="alert" className="border-b border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-100">
          {signOutError}
        </p>
      )}
    </>
  );
}
