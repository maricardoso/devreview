import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { SeverityBadge } from "@/components/shared/SeverityBadge";
import { CategoryBadge } from "@/components/shared/CategoryBadge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchRules,
  setCategoryFilter,
  setSeverityFilter,
  openModal,
  closeModal,
} from "@/store/slices/rulesSlice";
import { RuleCategory, RuleSeverity } from "@/types";
import { useAuth } from "@/auth/AuthContext";
import { getSupabase } from "@/lib/supabase";

export function RulesPage() {
  const dispatch = useAppDispatch();
  const { role, user } = useAuth();
  const { items: rules, categoryFilter, severityFilter, isModalOpen, editingRuleId, fetchError } =
    useAppSelector((s) => s.rules);
  const selectedTeamId = useAppSelector((s) => s.teams.selectedTeamId);

  const [formRule, setFormRule] = useState("");
  const [formCategory, setFormCategory] = useState<RuleCategory>("style");
  const [formSeverity, setFormSeverity] = useState<RuleSeverity>("warning");
  const [formActive, setFormActive] = useState(true);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedTeamId) return;
    dispatch(fetchRules(selectedTeamId));
  }, [dispatch, selectedTeamId]);

  const editingRule = editingRuleId
    ? rules.find((r) => r.id === editingRuleId)
    : null;
  const canManageRule = (rule: (typeof rules)[number]) =>
    role === "admin" || rule.created_by === user?.id;

  function handleOpenNew() {
    setSaveError(null);
    setFormRule("");
    setFormCategory("style");
    setFormSeverity("warning");
    setFormActive(true);
    dispatch(openModal(null));
  }

  function handleOpenEdit(id: string) {
    setSaveError(null);
    const rule = rules.find((r) => r.id === id);
    if (rule) {
      setFormRule(rule.rule);
      setFormCategory(rule.category);
      setFormSeverity(rule.severity);
      setFormActive(rule.active);
      dispatch(openModal(id));
    }
  }

  async function handleSave() {
    const canSave =
      role === "admin" ||
      (role === "member" &&
        (!editingRuleId || editingRule?.created_by === user?.id));
    if (!selectedTeamId || !canSave || !formRule.trim()) return;

    setSaving(true);
    setSaveError(null);
    try {
      const supabase = getSupabase();
      const payload = {
        team_id: selectedTeamId,
        rule: formRule.trim(),
        category: formCategory,
        severity: formSeverity,
        active: formActive,
      };
      const { error } = editingRuleId
        ? await supabase
            .from("review_rules")
            .update(payload)
            .eq("id", editingRuleId)
        : await supabase.from("review_rules").insert(payload);

      if (error) throw new Error(error.message);
      dispatch(closeModal());
      await dispatch(fetchRules(selectedTeamId)).unwrap();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Não foi possível salvar a regra."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    const ruleToDelete = rules.find((rule) => rule.id === editingRuleId);
    if (
      !editingRuleId ||
      !selectedTeamId ||
      !ruleToDelete ||
      !canManageRule(ruleToDelete) ||
      !window.confirm("Excluir esta regra permanentemente?")
    ) {
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      const { error } = await getSupabase()
        .from("review_rules")
        .delete()
        .eq("id", editingRuleId);
      if (error) throw new Error(error.message);
      dispatch(closeModal());
      await dispatch(fetchRules(selectedTeamId)).unwrap();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Não foi possível excluir a regra."
      );
    } finally {
      setSaving(false);
    }
  }

  const filtered = rules.filter((rule) => {
    const matchCategory =
      categoryFilter === "all" || rule.category === categoryFilter;
    const matchSeverity =
      severityFilter === "all" || rule.severity === severityFilter;
    return matchCategory && matchSeverity;
  });

  return (
    <div className="flex flex-col overflow-y-auto">
      <Header
        title="Regras de Review"
        action={role ? (
          <Button
            size="sm"
            className="gap-2 bg-indigo-600 hover:bg-indigo-500"
            onClick={handleOpenNew}
            disabled={!selectedTeamId}
          >
            <Plus className="h-4 w-4" />
            Nova Regra
          </Button>
        ) : undefined}
      />

      <div className="flex-1 space-y-4 p-6">
        {fetchError && (
          <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            {fetchError}
          </p>
        )}
        {/* Filters */}
        <div className="flex items-center gap-3">
          <Select
            value={categoryFilter}
            onValueChange={(v) =>
              dispatch(setCategoryFilter(v as RuleCategory | "all"))
            }
          >
            <SelectTrigger className="w-44 border-gray-700 bg-gray-900 text-sm">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent className="border-gray-700 bg-gray-900">
              <SelectItem value="all">Todas categorias</SelectItem>
              <SelectItem value="style">Estilo</SelectItem>
              <SelectItem value="architecture">Arquitetura</SelectItem>
              <SelectItem value="security">Segurança</SelectItem>
              <SelectItem value="performance">Performance</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={severityFilter}
            onValueChange={(v) =>
              dispatch(setSeverityFilter(v as RuleSeverity | "all"))
            }
          >
            <SelectTrigger className="w-40 border-gray-700 bg-gray-900 text-sm">
              <SelectValue placeholder="Severidade" />
            </SelectTrigger>
            <SelectContent className="border-gray-700 bg-gray-900">
              <SelectItem value="all">Todas severidades</SelectItem>
              <SelectItem value="error">Erro</SelectItem>
              <SelectItem value="warning">Aviso</SelectItem>
              <SelectItem value="info">Info</SelectItem>
            </SelectContent>
          </Select>

          <span className="ml-auto text-xs text-gray-500">
            {filtered.length} regra{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-gray-800 bg-gray-900">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800 hover:bg-transparent">
                <TableHead className="text-gray-400">Regra</TableHead>
                <TableHead className="w-36 text-gray-400">Categoria</TableHead>
                <TableHead className="w-28 text-gray-400">Severidade</TableHead>
                <TableHead className="text-gray-400">Criada por</TableHead>
                <TableHead className="w-24 text-gray-400">Status</TableHead>
                {role && <TableHead className="w-16 text-gray-400" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((rule) => (
                <TableRow
                  key={rule.id}
                  className="border-gray-800 hover:bg-gray-800/50"
                >
                  <TableCell className="text-sm text-white">
                    {rule.rule}
                  </TableCell>
                  <TableCell>
                    <CategoryBadge category={rule.category} />
                  </TableCell>
                  <TableCell>
                    <SeverityBadge severity={rule.severity} />
                  </TableCell>
                  <TableCell className="text-sm text-gray-400">
                    {rule.created_by_email ?? "Dados preexistentes"}
                  </TableCell>
                  <TableCell>
                    <span
                      className={
                        rule.active
                          ? "inline-flex items-center rounded-full border border-green-500/30 bg-green-500/20 px-2.5 py-0.5 text-xs font-medium text-green-400"
                          : "inline-flex items-center rounded-full border border-gray-600/30 bg-gray-600/20 px-2.5 py-0.5 text-xs font-medium text-gray-400"
                      }
                    >
                      {rule.active ? "Ativa" : "Inativa"}
                    </span>
                  </TableCell>
                  {role && (
                    <TableCell>
                      {canManageRule(rule) && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-gray-500 hover:text-white"
                          onClick={() => handleOpenEdit(rule.id)}
                          aria-label={`Editar regra: ${rule.rule}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow className="border-gray-800">
                  <TableCell
                    colSpan={role ? 6 : 5}
                    className="py-10 text-center text-sm text-gray-500"
                  >
                    Nenhuma regra encontrada com os filtros selecionados.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Modal */}
      <Dialog open={Boolean(role) && isModalOpen} onOpenChange={() => dispatch(closeModal())}>
        <DialogContent className="border-gray-800 bg-gray-900 text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingRule ? "Editar Regra" : "Nova Regra"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {saveError && <p role="alert" className="text-sm text-red-300">{saveError}</p>}
            <div className="space-y-1.5">
              <Label htmlFor="rule-text" className="text-gray-300">
                Descrição da regra
              </Label>
              <Input
                id="rule-text"
                value={formRule}
                onChange={(e) => setFormRule(e.target.value)}
                placeholder="Ex: Nunca expor tokens em código-fonte"
                className="border-gray-700 bg-gray-800 text-white placeholder:text-gray-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-gray-300">Categoria</Label>
                <Select
                  value={formCategory}
                  onValueChange={(v) => setFormCategory(v as RuleCategory)}
                >
                  <SelectTrigger className="border-gray-700 bg-gray-800 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-gray-700 bg-gray-900">
                    <SelectItem value="style">Estilo</SelectItem>
                    <SelectItem value="architecture">Arquitetura</SelectItem>
                    <SelectItem value="security">Segurança</SelectItem>
                    <SelectItem value="performance">Performance</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-gray-300">Severidade</Label>
                <Select
                  value={formSeverity}
                  onValueChange={(v) => setFormSeverity(v as RuleSeverity)}
                >
                  <SelectTrigger className="border-gray-700 bg-gray-800 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-gray-700 bg-gray-900">
                    <SelectItem value="error">Erro</SelectItem>
                    <SelectItem value="warning">Aviso</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rule-status" className="text-gray-300">
                Status
              </Label>
              <Select
                value={formActive ? "active" : "inactive"}
                onValueChange={(value) => setFormActive(value === "active")}
              >
                <SelectTrigger
                  id="rule-status"
                  aria-label="Status da regra"
                  className="border-gray-700 bg-gray-800 text-white"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-gray-700 bg-gray-900">
                  <SelectItem value="active">Ativa</SelectItem>
                  <SelectItem value="inactive">Inativa</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            {editingRule && canManageRule(editingRule) && (
              <Button
                variant="destructive"
                className="mr-auto"
                disabled={saving}
                onClick={() => void handleDelete()}
              >
                <Trash2 className="h-4 w-4" />
                Excluir
              </Button>
            )}
            <Button
              variant="ghost"
              disabled={saving}
              className="text-gray-400 hover:text-white"
              onClick={() => dispatch(closeModal())}
            >
              Cancelar
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-500"
              disabled={saving || !formRule.trim()}
              onClick={() => void handleSave()}
            >
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
