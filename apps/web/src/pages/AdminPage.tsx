import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/auth/AuthContext";
import { useAppDispatch } from "@/store/hooks";
import { fetchTeams } from "@/store/slices/teamsSlice";
import { getSupabase } from "@/lib/supabase";
import type { AdminUser, Team, TeamMembership } from "@/types";

export function AdminPage() {
  const { role } = useAuth();
  const dispatch = useAppDispatch();
  const [teams, setTeams] = useState<Team[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [memberships, setMemberships] = useState<TeamMembership[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [selectedTeamByUser, setSelectedTeamByUser] = useState<Record<string, string>>({});
  const [membershipTeamFilter, setMembershipTeamFilter] = useState("all");
  const [newTeamName, setNewTeamName] = useState("");
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editingTeamName, setEditingTeamName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const filteredMemberships =
    membershipTeamFilter === "all"
      ? memberships
      : memberships.filter((membership) => membership.team_id === membershipTeamFilter);
  const membersNeedingAttention = users.filter(
    (user) =>
      user.role === "member" &&
      (!user.email_confirmed ||
        !memberships.some((membership) => membership.user_id === user.user_id))
  );
  const hasMembersWithoutTeam = membersNeedingAttention.some(
    (user) => !memberships.some((membership) => membership.user_id === user.user_id)
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabase();
      const [usersResult, teamsResult, membershipsResult] = await Promise.all([
        supabase.rpc("list_admin_users"),
        supabase.from("teams").select("id, name, archived_at").order("name"),
        supabase
          .from("team_memberships")
          .select("user_id, team_id, created_at, created_by"),
      ]);
      if (usersResult.error) throw new Error(usersResult.error.message);
      if (teamsResult.error) throw new Error(teamsResult.error.message);
      if (membershipsResult.error) throw new Error(membershipsResult.error.message);
      setUsers((usersResult.data ?? []) as AdminUser[]);
      setTeams((teamsResult.data ?? []) as Team[]);
      setMemberships((membershipsResult.data ?? []) as TeamMembership[]);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Não foi possível carregar os dados administrativos."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (role === "admin") void loadData();
  }, [loadData, role]);

  async function assignMember() {
    if (!selectedUserId || !selectedTeamId) return;
    setError(null);
    const { error: insertError } = await getSupabase()
      .from("team_memberships")
      .insert({ user_id: selectedUserId, team_id: selectedTeamId });
    if (insertError) {
      setError(insertError.message);
      return;
    }
    await loadData();
  }

  async function removeMember(userId: string, teamId: string) {
    if (!window.confirm("Remover este usuário do time?")) return;
    setError(null);
    const { error: deleteError } = await getSupabase()
      .from("team_memberships")
      .delete()
      .eq("user_id", userId)
      .eq("team_id", teamId);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    await loadData();
  }

  async function confirmEmail(userId: string) {
    setError(null);
    if (!memberships.some((membership) => membership.user_id === userId)) {
      setError("Vincule este membro a um time antes de confirmar o e-mail.");
      return;
    }
    const { error: confirmError } = await getSupabase()
      .rpc("confirm_member_email", { target_user_id: userId });
    if (confirmError) {
      setError(confirmError.message);
      return;
    }
    await loadData();
  }

  async function assignMemberToTeam(userId: string) {
    const teamId = selectedTeamByUser[userId];
    if (!teamId) return;
    setError(null);
    const { error: insertError } = await getSupabase()
      .from("team_memberships")
      .insert({ user_id: userId, team_id: teamId });
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setSelectedTeamByUser((current) => ({ ...current, [userId]: "" }));
    await loadData();
  }

  async function createTeam() {
    const name = newTeamName.trim();
    if (!name) return;
    setError(null);
    const { error: insertError } = await getSupabase()
      .from("teams")
      .insert({ name });
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setNewTeamName("");
    await loadData();
    dispatch(fetchTeams());
  }

  async function saveTeamName(teamId: string) {
    const name = editingTeamName.trim();
    if (!name) return;
    setError(null);
    const { error: updateError } = await getSupabase()
      .from("teams")
      .update({ name })
      .eq("id", teamId);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setEditingTeamId(null);
    await loadData();
    dispatch(fetchTeams());
  }

  async function setTeamArchived(team: Team, archived: boolean) {
    const action = archived ? "arquivar" : "reativar";
    if (!window.confirm(`Deseja ${action} o time "${team.name}"?`)) return;
    setError(null);
    const { error: updateError } = await getSupabase()
      .from("teams")
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq("id", team.id);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    await loadData();
    dispatch(fetchTeams());
  }

  if (role !== "admin") {
    return (
      <div className="p-6 text-sm text-gray-300" role="alert">
        Esta página está disponível somente para administradores.
      </div>
    );
  }

  return (
    <div className="flex flex-col overflow-y-auto">
      <Header title="Administração" />
      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        {error && (
          <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            {error}
          </p>
        )}

        <Tabs defaultValue="teams" className="space-y-5">
          <TabsList className="border border-gray-800 bg-gray-900">
            <TabsTrigger
              value="teams"
              className="text-gray-400 data-[state=active]:bg-gray-800 data-[state=active]:text-white"
            >
              Times
            </TabsTrigger>
            <TabsTrigger
              value="members"
              className="text-gray-400 data-[state=active]:bg-gray-800 data-[state=active]:text-white"
            >
              Membros
            </TabsTrigger>
          </TabsList>

          <TabsContent value="teams" className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">Times</h2>
              <p className="mt-1 text-sm text-gray-500">
                Crie, edite, arquive ou reative os times disponíveis.
              </p>
            </div>
          <div className="flex max-w-lg gap-2">
            <Input
              value={newTeamName}
              onChange={(event) => setNewTeamName(event.target.value)}
              placeholder="Nome do novo time"
              className="border-gray-700 bg-gray-900 text-white"
              aria-label="Nome do novo time"
            />
            <Button onClick={() => void createTeam()} disabled={!newTeamName.trim()}>
              Criar time
            </Button>
          </div>
          <div className="divide-y divide-gray-800 rounded-lg border border-gray-800 bg-gray-900">
            {teams.map((team) => (
              <div key={team.id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  {editingTeamId === team.id ? (
                    <div className="flex gap-2">
                      <Input
                        value={editingTeamName}
                        onChange={(event) => setEditingTeamName(event.target.value)}
                        aria-label={`Nome do time ${team.name}`}
                        className="border-gray-700 bg-gray-800 text-white"
                      />
                      <Button
                        size="sm"
                        disabled={!editingTeamName.trim()}
                        onClick={() => void saveTeamName(team.id)}
                      >
                        Salvar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingTeamId(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <p className="text-sm font-medium text-white">{team.name}</p>
                  )}
                  <p className="text-xs text-gray-500">{team.archived_at ? "Arquivado" : "Ativo"}</p>
                </div>
                <div className="flex gap-2">
                  {editingTeamId !== team.id && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingTeamName(team.name);
                        setEditingTeamId(team.id);
                      }}
                    >
                      Editar nome
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void setTeamArchived(team, !team.archived_at)}
                  >
                    {team.archived_at ? "Reativar" : "Arquivar"}
                  </Button>
                </div>
              </div>
            ))}
            {!loading && teams.length === 0 && (
              <p className="p-4 text-sm text-gray-500">Nenhum time cadastrado.</p>
            )}
          </div>
          </TabsContent>

          <TabsContent value="members" className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">Membros</h2>
              <p className="mt-1 text-sm text-gray-500">
                Filtre as associações por time e gerencie quem pode consultar cada time.
              </p>
            </div>
            {membersNeedingAttention.length > 0 && (
              <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4">
                <p className="text-sm font-medium text-yellow-200">
                  Membros que precisam de atenção
                </p>
                <div className="mt-3 space-y-2">
                  {membersNeedingAttention.map((user) => {
                    const hasTeam = memberships.some(
                      (membership) => membership.user_id === user.user_id
                    );
                    return (
                      <div
                        key={user.user_id}
                        className="flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm text-gray-300">{user.email}</p>
                          {!hasTeam && (
                            <p className="mt-1 text-xs text-yellow-100">
                              Vincule este membro a um time para que possa acessar as informações.
                            </p>
                          )}
                          {hasTeam && !user.email_confirmed && (
                            <p className="mt-1 text-xs text-yellow-100">
                              O e-mail ainda precisa ser confirmado.
                            </p>
                          )}
                        </div>
                        {!hasTeam ? (
                          <div className="flex flex-wrap gap-2">
                            <Select
                              value={selectedTeamByUser[user.user_id] ?? ""}
                              onValueChange={(teamId) =>
                                setSelectedTeamByUser((current) => ({
                                  ...current,
                                  [user.user_id]: teamId,
                                }))
                              }
                            >
                              <SelectTrigger
                                className="w-56 border-gray-700 bg-gray-900 text-white"
                                aria-label={`Time para ${user.email}`}
                              >
                                <SelectValue placeholder="Selecione um time" />
                              </SelectTrigger>
                              <SelectContent className="border-gray-700 bg-gray-900">
                                {teams.filter((team) => !team.archived_at).map((team) => (
                                  <SelectItem key={team.id} value={team.id}>
                                    {team.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={!selectedTeamByUser[user.user_id]}
                              onClick={() => void assignMemberToTeam(user.user_id)}
                            >
                              Vincular time
                            </Button>
                          </div>
                        ) : !user.email_confirmed ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void confirmEmail(user.user_id)}
                          >
                            Confirmar e-mail
                          </Button>
                        ) : null}
                      </div>
                    );
                  })}
                  {teams.every((team) => team.archived_at) && hasMembersWithoutTeam && (
                    <p className="text-xs text-yellow-100">
                      Crie ou reative um time para poder vincular esses membros.
                    </p>
                  )}
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1.5">
                <label htmlFor="membership-team-filter" className="text-xs text-gray-400">
                  Filtrar por time
                </label>
                <Select value={membershipTeamFilter} onValueChange={setMembershipTeamFilter}>
                  <SelectTrigger
                    id="membership-team-filter"
                    aria-label="Filtrar membros por time"
                    className="w-64 border-gray-700 bg-gray-900 text-white"
                  >
                    <SelectValue placeholder="Todos os times" />
                  </SelectTrigger>
                  <SelectContent className="border-gray-700 bg-gray-900">
                    <SelectItem value="all">Todos os times</SelectItem>
                    {teams.map((team) => (
                      <SelectItem key={team.id} value={team.id}>
                        {team.name}{team.archived_at ? " (arquivado)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 rounded-lg border border-gray-800 bg-gray-900 p-4">
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger className="w-64 border-gray-700 bg-gray-800 text-white">
                  <SelectValue placeholder="Selecione um usuário" />
                </SelectTrigger>
                <SelectContent className="border-gray-700 bg-gray-900">
                  {users.map((user) => (
                    <SelectItem key={user.user_id} value={user.user_id}>
                      {user.email} ({user.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedTeamId} onValueChange={setSelectedTeamId}>
                <SelectTrigger className="w-64 border-gray-700 bg-gray-800 text-white">
                  <SelectValue placeholder="Selecione um time" />
                </SelectTrigger>
                <SelectContent className="border-gray-700 bg-gray-900">
                  {teams.filter((team) => !team.archived_at).map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={() => void assignMember()}
                disabled={!selectedUserId || !selectedTeamId}
              >
                Associar
              </Button>
            </div>

            <div className="divide-y divide-gray-800 rounded-lg border border-gray-800 bg-gray-900">
              {filteredMemberships.map((membership) => {
                const user = users.find((item) => item.user_id === membership.user_id);
                const team = teams.find((item) => item.id === membership.team_id);
                return (
                  <div
                    key={`${membership.user_id}:${membership.team_id}`}
                    className="flex items-center justify-between gap-4 p-4"
                  >
                    <p className="text-sm text-gray-300">
                      {user?.email ?? membership.user_id} — {team?.name ?? membership.team_id}
                    </p>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-300 hover:text-red-200"
                      onClick={() => void removeMember(membership.user_id, membership.team_id)}
                    >
                      Remover
                    </Button>
                  </div>
                );
              })}
              {!loading && filteredMemberships.length === 0 && (
                <p className="p-4 text-sm text-gray-500">
                  Nenhum membro associado ao filtro selecionado.
                </p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
