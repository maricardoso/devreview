import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const envPath = path.join(repoRoot, ".env");
const credentialsPath = path.join(repoRoot, ".local", "test-user-credentials.json");

function loadEnvFile(contents) {
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}

loadEnvFile(await readFile(envPath, "utf8"));

const supabaseUrl = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!supabaseUrl || !secretKey) {
  throw new Error("SUPABASE_URL e SUPABASE_SECRET_KEY precisam estar definidos em .env.");
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const fixtures = [
  { email: "admin@admin.com", role: "admin" },
  {
    email: "member-frontend@devreview.test",
    role: "member",
    teamIds: ["11111111-1111-1111-1111-111111111111"],
  },
  {
    email: "member-backend@devreview.test",
    role: "member",
    teamIds: ["22222222-2222-2222-2222-222222222222"],
  },
  {
    email: "member-plataforma@devreview.test",
    role: "member",
    teamIds: ["33333333-3333-3333-3333-333333333333"],
  },
  {
    email: "member-backend-plataforma@devreview.test",
    role: "member",
    teamIds: [
      "22222222-2222-2222-2222-222222222222",
      "33333333-3333-3333-3333-333333333333",
    ],
  },
];

const { error: schemaError } = await supabase
  .from("user_roles")
  .select("user_id")
  .limit(1);
if (schemaError) {
  throw new Error(
    `A migration de papéis e associações precisa estar aplicada antes do seed: ${schemaError.message}`
  );
}

const { data: teams, error: teamsError } = await supabase
  .from("teams")
  .select("id")
  .in("id", [...new Set(fixtures.flatMap((fixture) => fixture.teamIds ?? []))]);
if (teamsError) throw new Error(`Não foi possível validar os times: ${teamsError.message}`);
const existingTeamIds = new Set((teams ?? []).map((team) => team.id));
for (const fixture of fixtures) {
  for (const teamId of fixture.teamIds ?? []) {
    if (!existingTeamIds.has(teamId)) {
      throw new Error(`O time do seed não existe: ${teamId}`);
    }
  }
}

let savedCredentials = { generatedAt: null, accounts: [] };
try {
  savedCredentials = JSON.parse(await readFile(credentialsPath, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const savedByEmail = new Map(
  (savedCredentials.accounts ?? []).map((account) => [account.email, account])
);
const usersByEmail = new Map();
for (let page = 1; ; page += 1) {
  const { data, error } = await supabase.auth.admin.listUsers({
    page,
    perPage: 1000,
  });
  if (error) throw new Error(`Não foi possível listar usuários: ${error.message}`);
  for (const user of data.users) {
    if (user.email) usersByEmail.set(user.email.toLowerCase(), user);
  }
  if (data.users.length < 1000) break;
}

for (const fixture of fixtures) {
  let user = usersByEmail.get(fixture.email);
  if (!user) {
    const password = randomBytes(24).toString("base64url");
    const { data, error } = await supabase.auth.admin.createUser({
      email: fixture.email,
      password,
      email_confirm: true,
    });
    if (error) throw new Error(`Não foi possível criar ${fixture.email}: ${error.message}`);
    user = data.user;
    usersByEmail.set(fixture.email, user);
    savedByEmail.set(fixture.email, { email: fixture.email, password });
    savedCredentials = {
      generatedAt: new Date().toISOString(),
      accounts: [...savedByEmail.values()],
    };
    await mkdir(path.dirname(credentialsPath), { recursive: true });
    await writeFile(credentialsPath, `${JSON.stringify(savedCredentials, null, 2)}\n`, {
      encoding: "utf8",
      mode: 0o600,
    });
    console.log(`Criado: ${fixture.email}`);
  } else {
    console.log(`Já existe; senha mantida: ${fixture.email}`);
  }

  const { error: roleError } = await supabase.from("user_roles").upsert(
    {
      user_id: user.id,
      role: fixture.role,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (roleError) {
    throw new Error(`Não foi possível atribuir papel a ${fixture.email}: ${roleError.message}`);
  }

  for (const teamId of fixture.teamIds ?? []) {
    const { error: membershipError } = await supabase
      .from("team_memberships")
      .upsert(
        { user_id: user.id, team_id: teamId },
        { onConflict: "user_id,team_id", ignoreDuplicates: true }
      );
    if (membershipError) {
      throw new Error(
        `Não foi possível associar ${fixture.email} ao time ${teamId}: ${membershipError.message}`
      );
    }
  }
}

const admin = usersByEmail.get("admin@admin.com");
const { count: unownedRuleCount, error: unownedCountError } = await supabase
  .from("review_rules")
  .select("id", { count: "exact", head: true })
  .is("created_by", null);
if (unownedCountError) {
  throw new Error(`Não foi possível verificar regras sem autor: ${unownedCountError.message}`);
}
if (unownedRuleCount) {
  const { error: ownerError } = await supabase
    .from("review_rules")
    .update({
      created_by: admin.id,
      created_by_email: admin.email,
    })
    .is("created_by", null);
  if (ownerError) {
    throw new Error(`Não foi possível atribuir regras sem autor ao admin: ${ownerError.message}`);
  }
}

console.log(`Credenciais novas salvas em ${path.relative(repoRoot, credentialsPath)}.`);
