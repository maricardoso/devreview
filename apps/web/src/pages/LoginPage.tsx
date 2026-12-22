import { FormEvent, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useAuth } from "@/auth/AuthContext";
import { isSupabaseConfigured } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);

    try {
      if (mode === "signIn") {
        await signIn(email, password);
        window.history.replaceState(null, "", "/");
      } else {
        setMessage(await signUp(email, password));
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Não foi possível autenticar a conta."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 p-6 text-white">
        <p>Configure o Supabase no arquivo .env para entrar.</p>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-950 p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-5 rounded-lg border border-gray-800 bg-gray-900 p-6"
      >
        <div>
          <h1 className="text-xl font-semibold text-white">DevReview</h1>
          <p className="mt-1 text-sm text-gray-400">
            {mode === "signIn" ? "Entre na sua conta" : "Crie uma conta de membro"}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-100"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>{error}</p>
          </div>
        )}

        {message && (
          <p role="status" className="text-sm text-green-300">
            {message}
          </p>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="auth-email" className="text-gray-300">
            E-mail
          </Label>
          <Input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="border-gray-700 bg-gray-800 text-white"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="auth-password" className="text-gray-300">
            Senha
          </Label>
          <Input
            id="auth-password"
            type="password"
            autoComplete={mode === "signIn" ? "current-password" : "new-password"}
            minLength={8}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="border-gray-700 bg-gray-800 text-white"
          />
        </div>

        <Button
          type="submit"
          disabled={submitting}
          className="w-full bg-indigo-600 hover:bg-indigo-500"
        >
          {submitting
            ? "Aguarde..."
            : mode === "signIn"
              ? "Entrar"
              : "Criar conta"}
        </Button>

        <button
          type="button"
          className="w-full text-sm text-indigo-300 hover:text-indigo-200"
          onClick={() => {
            setMode(mode === "signIn" ? "signUp" : "signIn");
            setError(null);
            setMessage(null);
          }}
        >
          {mode === "signIn"
            ? "Ainda não tem conta? Cadastre-se"
            : "Já tem conta? Entrar"}
        </button>
      </form>
    </main>
  );
}
