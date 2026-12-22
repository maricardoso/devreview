export type RuleSeverity = "error" | "warning" | "info";
export type RuleCategory =
  | "style"
  | "architecture"
  | "security"
  | "performance";
export type AdrStatus = "proposed" | "accepted" | "deprecated";
export type UserRole = "admin" | "member";

export interface Team {
  id: string;
  name: string;
  archived_at: string | null;
}

export interface AdminUser {
  user_id: string;
  email: string;
  role: UserRole;
  email_confirmed: boolean;
}

export interface TeamMembership {
  user_id: string;
  team_id: string;
  created_at: string;
  created_by: string | null;
}

export interface ReviewRule {
  id: string;
  team_id: string;
  created_by: string | null;
  created_by_email: string | null;
  category: RuleCategory;
  rule: string;
  severity: RuleSeverity;
  active: boolean;
}

export interface ReviewHistory {
  id: string;
  pr_url: string;
  pr_number: number;
  repo: string;
  review_summary: string | null;
  issues_found: number;
  reviewed_at: string;
}

export interface Adr {
  id: string;
  team_id: string;
  title: string;
  context: string;
  decision: string;
  status: AdrStatus;
  created_at: string;
  created_by: string | null;
  created_by_email: string | null;
}
