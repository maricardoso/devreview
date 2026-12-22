import { Star } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  saveDefaultTeam,
  setSelectedTeamId,
} from "@/store/slices/teamsSlice";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/auth/AuthContext";

export function TeamSelector() {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const {
    items: teams,
    loading,
    selectedTeamId,
    defaultTeamId,
    defaultTeamError,
    defaultTeamMessage,
    defaultTeamSaving,
  } = useAppSelector((state) => state.teams);
  const selectedTeam = teams.find((team) => team.id === selectedTeamId);

  function saveSelectedTeamAsDefault() {
    if (!user || !selectedTeamId) return;
    dispatch(saveDefaultTeam({ userId: user.id, teamId: selectedTeamId }));
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="active-team" className="text-sm text-gray-400">
        Time
      </label>
      <Select
        value={selectedTeamId ?? ""}
        onValueChange={(teamId) => dispatch(setSelectedTeamId(teamId))}
        disabled={loading || teams.length === 0}
      >
        <SelectTrigger
          id="active-team"
          aria-label="Selecionar time"
          className="w-52 border-gray-700 bg-gray-900 text-white"
        >
          <SelectValue
            placeholder={loading ? "Carregando times..." : "Selecione um time"}
          />
        </SelectTrigger>
        <SelectContent className="border-gray-700 bg-gray-900">
          {teams.map((team) => (
            <SelectItem key={team.id} value={team.id}>
              {team.name}
              {team.archived_at ? " (arquivado)" : ""}
              {team.id === defaultTeamId ? " (padrão)" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {teams.length > 1 && (
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className={
            defaultTeamId === selectedTeamId
              ? "h-9 w-9 text-amber-400 hover:text-amber-300"
              : "h-9 w-9 text-gray-500 hover:text-amber-300"
          }
          aria-label={
            defaultTeamId === selectedTeamId
              ? `${selectedTeam?.name ?? "Time"} é seu time padrão`
              : `Definir ${selectedTeam?.name ?? "time"} como padrão`
          }
          aria-pressed={defaultTeamId === selectedTeamId}
          title={
            defaultTeamId === selectedTeamId
              ? "Time padrão"
              : "Definir como time padrão"
          }
          disabled={!selectedTeamId || defaultTeamSaving || defaultTeamId === selectedTeamId}
          onClick={saveSelectedTeamAsDefault}
        >
          <Star
            className="h-4 w-4"
            fill={defaultTeamId === selectedTeamId ? "currentColor" : "none"}
            aria-hidden
          />
        </Button>
      )}
      {(defaultTeamError || defaultTeamMessage) && (
        <span
          role={defaultTeamError ? "alert" : "status"}
          className={`max-w-40 text-xs ${
            defaultTeamError ? "text-red-300" : "text-green-300"
          }`}
        >
          {defaultTeamError ?? defaultTeamMessage}
        </span>
      )}
    </div>
  );
}
