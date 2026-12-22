import { Check, Star } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/auth/AuthContext";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { saveDefaultTeam } from "@/store/slices/teamsSlice";

export function UserSettingsPage() {
  const dispatch = useAppDispatch();
  const { user, role } = useAuth();
  const {
    items: teams,
    loading,
    defaultTeamId,
    defaultTeamError,
    defaultTeamMessage,
    defaultTeamSaving,
    selectedTeamId,
  } = useAppSelector((state) => state.teams);

  function chooseDefaultTeam(teamId: string) {
    if (user) dispatch(saveDefaultTeam({ userId: user.id, teamId }));
  }

  return (
    <div className="flex flex-col overflow-y-auto">
      <Header title="Minhas configurações" />
      <div className="flex-1 space-y-6 p-6">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-white">Time padrão</h2>
          <p className="max-w-2xl text-sm leading-6 text-gray-400">
            Ao entrar, o DevReview seleciona esse time nos filtros das telas. Você
            pode alterá-lo a qualquer momento.
          </p>
        </section>

        {(defaultTeamError || defaultTeamMessage) && (
          <p
            role={defaultTeamError ? "alert" : "status"}
            className={`rounded border p-3 text-sm ${
              defaultTeamError
                ? "border-red-500/40 bg-red-500/10 text-red-200"
                : "border-green-500/30 bg-green-500/10 text-green-200"
            }`}
          >
            {defaultTeamError ?? defaultTeamMessage}
          </p>
        )}

        <section className="space-y-3">
          <div>
            <h2 className="text-base font-semibold text-white">Times disponíveis</h2>
            <p className="mt-1 text-sm text-gray-500">
              {role === "admin"
                ? "Administradores podem escolher qualquer time."
                : "Aqui aparecem os times vinculados à sua conta."}
            </p>
          </div>

          <div className="divide-y divide-gray-800 rounded-lg border border-gray-800 bg-gray-900">
            {teams.map((team) => {
              const isDefault =
                team.id === defaultTeamId ||
                (!defaultTeamId && team.id === selectedTeamId);

              return (
                <div
                  key={team.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-800">
                      {isDefault ? (
                        <Star
                          className="h-4 w-4 fill-amber-400 text-amber-400"
                          aria-hidden
                        />
                      ) : (
                        <Check className="h-4 w-4 text-gray-500" aria-hidden />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{team.name}</p>
                      <p className="text-xs text-gray-500">
                        {team.archived_at ? "Arquivado" : "Ativo"}
                        {isDefault ? " · Padrão atual" : ""}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={isDefault ? "secondary" : "outline"}
                    disabled={isDefault || defaultTeamSaving}
                    onClick={() => chooseDefaultTeam(team.id)}
                  >
                    {isDefault ? "Time padrão" : "Definir como padrão"}
                  </Button>
                </div>
              );
            })}
            {!loading && teams.length === 0 && (
              <p className="p-4 text-sm text-gray-500">
                Nenhum time disponível para esta conta.
              </p>
            )}
            {loading && (
              <p className="p-4 text-sm text-gray-500">Carregando times...</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
