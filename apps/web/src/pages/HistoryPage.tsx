import { useEffect, useState } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { SeverityBadge } from "@/components/shared/SeverityBadge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchHistory, setRepoFilter } from "@/store/slices/historySlice";
import { RuleSeverity } from "@/types";
import { useAuth } from "@/auth/AuthContext";
import { getSupabase } from "@/lib/supabase";

function issueSeverity(issues: number): RuleSeverity {
  if (issues >= 4) return "error";
  if (issues > 0) return "warning";
  return "info";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function HistoryPage() {
  const dispatch = useAppDispatch();
  const { role } = useAuth();
  const { items: history, repoFilter, fetchError } = useAppSelector((s) => s.history);
  const selectedTeamId = useAppSelector((s) => s.teams.selectedTeamId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [prUrl, setPrUrl] = useState("");
  const [prNumber, setPrNumber] = useState("");
  const [repo, setRepo] = useState("");
  const [issuesFound, setIssuesFound] = useState("0");
  const [summary, setSummary] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedTeamId) return;
    dispatch(fetchHistory(selectedTeamId));
  }, [dispatch, selectedTeamId]);

  function openNewReview() {
    setEditingId(null);
    setPrUrl("");
    setPrNumber("");
    setRepo("");
    setIssuesFound("0");
    setSummary("");
    setActionError(null);
    setDialogOpen(true);
  }

  function openEditReview(review: (typeof history)[number]) {
    setEditingId(review.id);
    setPrUrl(review.pr_url);
    setPrNumber(String(review.pr_number));
    setRepo(review.repo);
    setIssuesFound(String(review.issues_found));
    setSummary(review.review_summary ?? "");
    setActionError(null);
    setDialogOpen(true);
  }

  async function saveReview() {
    const number = Number(prNumber);
    const issues = Number(issuesFound);
    if (
      role !== "admin" ||
      !selectedTeamId ||
      !prUrl.trim() ||
      !repo.trim() ||
      !Number.isInteger(number) ||
      number < 1 ||
      !Number.isInteger(issues) ||
      issues < 0
    ) {
      setActionError("Informe um PR, repositório, número e quantidade de issues válidos.");
      return;
    }

    setSaving(true);
    setActionError(null);
    try {
      const payload = {
        team_id: selectedTeamId,
        pr_url: prUrl.trim(),
        pr_number: number,
        repo: repo.trim(),
        issues_found: issues,
        review_summary: summary.trim() || null,
      };
      const { error } = editingId
        ? await getSupabase().from("review_history").update(payload).eq("id", editingId)
        : await getSupabase()
            .from("review_history")
            .insert({ ...payload, reviewed_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
      setDialogOpen(false);
      await dispatch(fetchHistory(selectedTeamId)).unwrap();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Não foi possível salvar o review."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteReview(id: string) {
    if (
      role !== "admin" ||
      !selectedTeamId ||
      !window.confirm("Excluir este registro de review permanentemente?")
    ) {
      return;
    }
    setActionError(null);
    try {
      const { error } = await getSupabase()
        .from("review_history")
        .delete()
        .eq("id", id);
      if (error) throw new Error(error.message);
      await dispatch(fetchHistory(selectedTeamId)).unwrap();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Não foi possível excluir o review."
      );
    }
  }

  const filtered = history.filter(
    (r) =>
      repoFilter === "" ||
      r.repo.toLowerCase().includes(repoFilter.toLowerCase())
  );

  const totalIssues = filtered.reduce((acc, r) => acc + r.issues_found, 0);
  const avgIssues =
    filtered.length > 0 ? (totalIssues / filtered.length).toFixed(1) : "0";

  return (
    <div className="flex flex-col overflow-y-auto">
      <Header
        title="Histórico de Reviews"
        action={role === "admin" ? (
          <Button size="sm" className="gap-2 bg-indigo-600 hover:bg-indigo-500" onClick={openNewReview}>
            <Plus className="h-4 w-4" />
            Novo Review
          </Button>
        ) : undefined}
      />

      <div className="flex-1 space-y-4 p-6">
        {(fetchError || actionError) && (
          <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            {actionError ?? fetchError}
          </p>
        )}
        {/* Metrics */}
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg border border-gray-800 bg-gray-900 px-4 py-3">
            <p className="text-xs text-gray-400">Total de Reviews</p>
            <p className="mt-1 text-2xl font-bold text-white">
              {filtered.length}
            </p>
          </div>
          <div className="rounded-lg border border-gray-800 bg-gray-900 px-4 py-3">
            <p className="text-xs text-gray-400">Total de Issues</p>
            <p className="mt-1 text-2xl font-bold text-white">{totalIssues}</p>
          </div>
          <div className="rounded-lg border border-gray-800 bg-gray-900 px-4 py-3">
            <p className="text-xs text-gray-400">Média por PR</p>
            <p className="mt-1 text-2xl font-bold text-white">{avgIssues}</p>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center gap-3">
          <Input
            value={repoFilter}
            onChange={(e) => dispatch(setRepoFilter(e.target.value))}
            placeholder="Filtrar por repositório..."
            className="w-72 border-gray-700 bg-gray-900 text-white placeholder:text-gray-600"
          />
          <span className="ml-auto text-xs text-gray-500">
            {filtered.length} review{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-gray-800 bg-gray-900">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800 hover:bg-transparent">
                <TableHead className="text-gray-400">PR</TableHead>
                <TableHead className="text-gray-400">Repositório</TableHead>
                <TableHead className="w-24 text-gray-400">Issues</TableHead>
                <TableHead className="text-gray-400">Resumo</TableHead>
                <TableHead className="w-28 text-gray-400">Data</TableHead>
                <TableHead className="w-12 text-gray-400" />
                {role === "admin" && <TableHead className="w-20 text-gray-400" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((review) => (
                <TableRow
                  key={review.id}
                  className="border-gray-800 hover:bg-gray-800/50"
                >
                  <TableCell className="font-mono text-sm font-medium text-white">
                    #{review.pr_number}
                  </TableCell>
                  <TableCell className="text-sm text-gray-300">
                    {review.repo}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white">
                        {review.issues_found}
                      </span>
                      <SeverityBadge severity={issueSeverity(review.issues_found)} />
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <p className="truncate text-sm text-gray-400">
                      {review.review_summary}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {formatDate(review.reviewed_at)}
                  </TableCell>
                  <TableCell>
                    <a
                      href={review.pr_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-gray-500 hover:text-indigo-400 transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </TableCell>
                  {role === "admin" && (
                    <TableCell>
                      <div className="flex">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Editar PR #${review.pr_number}`}
                          onClick={() => openEditReview(review)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Excluir PR #${review.pr_number}`}
                          className="text-red-300 hover:text-red-200"
                          onClick={() => void deleteReview(review.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow className="border-gray-800">
                  <TableCell
                    colSpan={role === "admin" ? 7 : 6}
                    className="py-10 text-center text-sm text-gray-500"
                  >
                    Nenhum review encontrado para este repositório.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="border-gray-800 bg-gray-900 text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar review" : "Novo review"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {actionError && <p role="alert" className="text-sm text-red-300">{actionError}</p>}
            <div className="space-y-1.5">
              <Label htmlFor="review-pr-url" className="text-gray-300">URL do PR</Label>
              <Input id="review-pr-url" type="url" required value={prUrl} onChange={(event) => setPrUrl(event.target.value)} className="border-gray-700 bg-gray-800 text-white" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="review-pr-number" className="text-gray-300">Número do PR</Label>
                <Input id="review-pr-number" type="number" min="1" value={prNumber} onChange={(event) => setPrNumber(event.target.value)} className="border-gray-700 bg-gray-800 text-white" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="review-issues" className="text-gray-300">Issues encontradas</Label>
                <Input id="review-issues" type="number" min="0" value={issuesFound} onChange={(event) => setIssuesFound(event.target.value)} className="border-gray-700 bg-gray-800 text-white" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="review-repo" className="text-gray-300">Repositório</Label>
              <Input id="review-repo" value={repo} onChange={(event) => setRepo(event.target.value)} placeholder="org/repo" className="border-gray-700 bg-gray-800 text-white" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="review-summary" className="text-gray-300">Resumo</Label>
              <Input id="review-summary" value={summary} onChange={(event) => setSummary(event.target.value)} className="border-gray-700 bg-gray-800 text-white" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" disabled={saving} onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button disabled={saving} onClick={() => void saveReview()}>
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
