export type RuleCategory =
  | "style"
  | "architecture"
  | "security"
  | "performance";

export type RuleSeverity = "error" | "warning" | "info";

export interface ReviewRuleMock {
  id: string;
  teamId: string;
  category: RuleCategory;
  rule: string;
  severity: RuleSeverity;
  active: boolean;
}

export interface TeamContextMock {
  teamId: string;
  teamName: string;
  summary: string;
}

export const TEAM_CONTEXT: TeamContextMock = {
  teamId: "11111111-1111-1111-1111-111111111111",
  teamName: "Frontend",
  summary:
    "Time responsavel pela interface do DevReview e pelos padroes de frontend.",
};

export const MOCK_RULES: readonly ReviewRuleMock[] = [
  {
    id: "rule-security-001",
    teamId: TEAM_CONTEXT.teamId,
    category: "security",
    rule: "Nunca expor chaves de API ou tokens em codigo-fonte",
    severity: "error",
    active: true,
  },
  {
    id: "rule-architecture-001",
    teamId: TEAM_CONTEXT.teamId,
    category: "architecture",
    rule: "Separar logica de negocio da camada de apresentacao",
    severity: "error",
    active: true,
  },
  {
    id: "rule-performance-001",
    teamId: TEAM_CONTEXT.teamId,
    category: "performance",
    rule: "Evitar renderizacoes desnecessarias em componentes React",
    severity: "warning",
    active: true,
  },
  {
    id: "rule-style-001",
    teamId: TEAM_CONTEXT.teamId,
    category: "style",
    rule: "Usar nomenclatura camelCase para variaveis e funcoes",
    severity: "warning",
    active: true,
  },
];
