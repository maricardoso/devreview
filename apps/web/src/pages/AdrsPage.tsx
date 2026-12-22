import { useEffect, useState } from "react";
import { FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchAdrs, setStatusFilter } from "@/store/slices/adrsSlice";
import { AdrStatus } from "@/types";
import { cn } from "@/lib/utils";
import { useAuth } from "@/auth/AuthContext";
import { getSupabase } from "@/lib/supabase";

const statusConfig: Record<
  AdrStatus,
  { label: string; className: string }
> = {
  proposed: {
    label: "Proposta",
    className:
      "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30",
  },
  accepted: {
    label: "Aceita",
    className:
      "bg-green-500/20 text-green-400 border border-green-500/30",
  },
  deprecated: {
    label: "Depreciada",
    className:
      "bg-gray-500/20 text-gray-400 border border-gray-500/30",
  },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const tabItems: { value: AdrStatus | "all"; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "proposed", label: "Propostas" },
  { value: "accepted", label: "Aceitas" },
  { value: "deprecated", label: "Depreciadas" },
];

export function AdrsPage() {
  const dispatch = useAppDispatch();
  const { role, user } = useAuth();
  const { items: adrs, statusFilter, fetchError } = useAppSelector((s) => s.adrs);
  const selectedTeamId = useAppSelector((s) => s.teams.selectedTeamId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [context, setContext] = useState("");
  const [decision, setDecision] = useState("");
  const [formStatus, setFormStatus] = useState<AdrStatus>("proposed");
  const [actionError, setActionError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedTeamId) return;
    dispatch(fetchAdrs(selectedTeamId));
  }, [dispatch, selectedTeamId]);

  function openNewAdr() {
    setEditingId(null);
    setTitle("");
    setContext("");
    setDecision("");
    setFormStatus("proposed");
    setActionError(null);
    setDialogOpen(true);
  }

  function openEditAdr(adr: (typeof adrs)[number]) {
    setEditingId(adr.id);
    setTitle(adr.title);
    setContext(adr.context);
    setDecision(adr.decision);
    setFormStatus(adr.status);
    setActionError(null);
    setDialogOpen(true);
  }

  const canManageAdr = (adr: (typeof adrs)[number]) =>
    role === "admin" || adr.created_by === user?.id;

  async function saveAdr() {
    const canSave =
      role === "admin" ||
      (role === "member" &&
        (!editingId || adrs.find((adr) => adr.id === editingId)?.created_by === user?.id));
    if (!role || !canSave || !selectedTeamId || !title.trim() || !context.trim() || !decision.trim()) {
      setActionError("Preencha título, contexto e decisão.");
      return;
    }

    setSaving(true);
    setActionError(null);
    try {
      const payload = {
        title: title.trim(),
        context: context.trim(),
        decision: decision.trim(),
        status: formStatus,
      };
      const { error } = editingId
        ? await getSupabase().from("adrs").update(payload).eq("id", editingId)
        : await getSupabase().from("adrs").insert({
            ...payload,
            team_id: selectedTeamId,
          });
      if (error) throw new Error(error.message);
      setDialogOpen(false);
      await dispatch(fetchAdrs(selectedTeamId)).unwrap();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Não foi possível salvar a ADR."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteAdr(id: string) {
    const adr = adrs.find((item) => item.id === id);
    if (
      !role ||
      !adr ||
      !canManageAdr(adr) ||
      !selectedTeamId ||
      !window.confirm("Excluir esta ADR permanentemente?")
    ) {
      return;
    }
    setActionError(null);
    try {
      const { error } = await getSupabase().from("adrs").delete().eq("id", id);
      if (error) throw new Error(error.message);
      await dispatch(fetchAdrs(selectedTeamId)).unwrap();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Não foi possível excluir a ADR."
      );
    }
  }

  const filtered =
    statusFilter === "all"
      ? adrs
      : adrs.filter((a) => a.status === statusFilter);

  const countByStatus = (status: AdrStatus) =>
    adrs.filter((a) => a.status === status).length;

  return (
    <div className="flex flex-col overflow-y-auto">
      <Header
        title="ADRs — Decisões de Arquitetura"
        action={role ? (
          <Button size="sm" className="gap-2 bg-indigo-600 hover:bg-indigo-500" onClick={openNewAdr}>
            <Plus className="h-4 w-4" />
            Nova ADR
          </Button>
        ) : undefined}
      />

      <div className="flex-1 space-y-5 p-6">
        {(fetchError || actionError) && (
          <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            {actionError ?? fetchError}
          </p>
        )}
        {/* Tabs filter */}
        <Tabs
          value={statusFilter}
          onValueChange={(v) => dispatch(setStatusFilter(v as AdrStatus | "all"))}
        >
          <TabsList className="bg-gray-900 border border-gray-800">
            {tabItems.map(({ value, label }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="data-[state=active]:bg-gray-800 data-[state=active]:text-white text-gray-400"
              >
                {label}
                {value !== "all" && (
                  <span className="ml-1.5 text-xs text-gray-600">
                    ({countByStatus(value as AdrStatus)})
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Cards grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((adr) => {
            const { label, className: statusClass } = statusConfig[adr.status];
            return (
              <div
                key={adr.id}
                className="flex flex-col rounded-lg border border-gray-800 bg-gray-900 p-5 transition-colors hover:border-gray-700"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-semibold leading-snug text-white">
                    {adr.title}
                  </h3>
                  <span
                    className={cn(
                      "flex-shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
                      statusClass
                    )}
                  >
                    {label}
                  </span>
                </div>
                {canManageAdr(adr) && (
                  <div className="mt-2 flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Editar ADR ${adr.title}`}
                      onClick={() => openEditAdr(adr)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Excluir ADR ${adr.title}`}
                      className="text-red-300 hover:text-red-200"
                      onClick={() => void deleteAdr(adr.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}

                {/* Date */}
                <p className="mt-1 text-xs text-gray-600">
                  {formatDate(adr.created_at)}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Criada por: {adr.created_by_email ?? "Dados preexistentes"}
                </p>

                {/* Context */}
                <div className="mt-3 flex-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Contexto
                  </p>
                  <p className="mt-1 text-sm text-gray-400 line-clamp-2">
                    {adr.context}
                  </p>
                </div>

                {/* Decision */}
                <div className="mt-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Decisão
                  </p>
                  <p className="mt-1 text-sm italic text-gray-400 line-clamp-2">
                    {adr.decision}
                  </p>
                </div>

                {/* Footer */}
                <div className="mt-4 flex items-center gap-1.5 text-gray-600">
                  <FileText className="h-3 w-3" />
                  <span className="text-xs">ADR-{adr.id.slice(0, 3).toUpperCase()}</span>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="col-span-full py-16 text-center text-sm text-gray-500">
              Nenhuma ADR encontrada para este filtro.
            </div>
          )}
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="border-gray-800 bg-gray-900 text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar ADR" : "Nova ADR"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {actionError && <p role="alert" className="text-sm text-red-300">{actionError}</p>}
            <div className="space-y-1.5">
              <Label htmlFor="adr-title" className="text-gray-300">Título</Label>
              <Input id="adr-title" value={title} onChange={(event) => setTitle(event.target.value)} className="border-gray-700 bg-gray-800 text-white" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adr-context" className="text-gray-300">Contexto</Label>
              <textarea id="adr-context" value={context} onChange={(event) => setContext(event.target.value)} rows={4} className="w-full rounded-md border border-gray-700 bg-gray-800 p-2 text-sm text-white" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adr-decision" className="text-gray-300">Decisão</Label>
              <textarea id="adr-decision" value={decision} onChange={(event) => setDecision(event.target.value)} rows={4} className="w-full rounded-md border border-gray-700 bg-gray-800 p-2 text-sm text-white" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adr-status" className="text-gray-300">Status</Label>
              <select id="adr-status" value={formStatus} onChange={(event) => setFormStatus(event.target.value as AdrStatus)} className="w-full rounded-md border border-gray-700 bg-gray-800 p-2 text-sm text-white">
                <option value="proposed">Proposta</option>
                <option value="accepted">Aceita</option>
                <option value="deprecated">Depreciada</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" disabled={saving} onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button disabled={saving} onClick={() => void saveAdr()}>
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
