import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setSelectedTeamId } from "@/store/slices/teamsSlice";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function TeamSelector() {
  const dispatch = useAppDispatch();
  const { items: teams, loading, selectedTeamId } = useAppSelector(
    (state) => state.teams
  );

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
              {team.name}{team.archived_at ? " (arquivado)" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
