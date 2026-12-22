import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import type { UserRole } from "@/types";

interface AuthContextValue {
  user: User | null;
  role: UserRole | null;
  loading: boolean;
  roleError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<string>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [roleError, setRoleError] = useState<string | null>(null);
  const requestId = useRef(0);

  const loadSession = useCallback(async (session: Session | null) => {
    const currentRequestId = ++requestId.current;
    setUser(session?.user ?? null);
    setRole(null);
    setRoleError(null);

    if (!session) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await getSupabase()
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (currentRequestId !== requestId.current) return;

      if (error) {
        setRoleError(error.message);
      } else if (data?.role === "admin" || data?.role === "member") {
        setRole(data.role);
      } else {
        setRoleError(
          "Esta conta ainda não possui um papel. Solicite acesso a um administrador."
        );
      }
    } catch (error) {
      if (currentRequestId === requestId.current) {
        setRoleError(
          error instanceof Error ? error.message : "Não foi possível carregar o papel."
        );
      }
    }
    if (currentRequestId === requestId.current) setLoading(false);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    const supabase = getSupabase();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => {
        if (active) void loadSession(session);
      }, 0);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setRoleError(error.message);
        setLoading(false);
        return;
      }
      void loadSession(data.session);
    }).catch((error: unknown) => {
      if (!active) return;
      setRoleError(
        error instanceof Error ? error.message : "Não foi possível verificar a sessão."
      );
      setLoading(false);
    });

    return () => {
      active = false;
      requestId.current += 1;
      subscription.unsubscribe();
    };
  }, [loadSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await getSupabase().auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      if (error.message.toLowerCase().includes("email not confirmed")) {
        throw new Error(
          "E-mail ainda não confirmado. Solicite a confirmação local na tela de Administração."
        );
      }
      throw new Error(error.message);
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const { data, error } = await getSupabase().auth.signUp({
      email,
      password,
    });
    if (error) throw new Error(error.message);
    return data.session
      ? "Conta criada. Aguarde a confirmação do e-mail e a vinculação a um time pelo administrador."
      : "Conta criada e aguardando confirmação do e-mail pelo administrador local.";
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await getSupabase().auth.signOut();
    if (error) throw new Error(error.message);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, role, loading, roleError, signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth precisa ser usado dentro de AuthProvider.");
  return context;
}
