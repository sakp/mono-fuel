#!/usr/bin/env node
// Run before you commit or push to a public repository:
//
//   npm run check:secrets
//
// It looks for secrets in everything git would publish (tracked files plus
// untracked files that are not ignored) AND in every commit already in history:
//
//   1. the actual values from your local .env* files (never printed),
//   2. credential-shaped strings (JWTs, private keys, DB URLs with passwords, ...),
//   3. .env files that are tracked, or present but not git-ignored.
//
// It only ever prints key names, pattern names and file paths: never a secret.
// Exit code 1 means something was found; fix it before you push.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function git(args, { allowNoMatch = false } = {}) {
  try {
    return execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 512 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
  } catch (err) {
    if (allowNoMatch && err.status === 1) return "";
    throw err;
  }
}

if (!existsSync(path.join(root, ".git"))) {
  console.error("Not a git repository: nothing to scan.");
  process.exit(2);
}

const findings = [];
const flag = (what, where) => findings.push(`  LEAK  ${what}  ->  ${where}`);

// ---------------------------------------------------------------- 1. env files
const envFiles = readdirSync(root).filter((f) => /^\.env(\..+)?$/.test(f) && f !== ".env.example" && statSync(path.join(root, f)).isFile());

// Values too generic to be a useful needle (they appear in ordinary source code).
const GENERIC = new Set(["postgres", "production", "development", "localhost", "public", "true", "false"]);

const secrets = []; // { key, value }
for (const file of envFiles) {
  const tracked = git(["ls-files", "--", file]).trim() !== "";
  if (tracked) flag(file, "is TRACKED by git (run: git rm --cached " + file + ")");
  try {
    git(["check-ignore", "-q", "--", file]);
  } catch {
    flag(file, "is NOT in .gitignore");
  }
  for (const raw of readFileSync(path.join(root, file), "utf8").split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(raw);
    if (!m) continue;
    let value = m[2];
    if (/^(".*"|'.*')$/.test(value)) value = value.slice(1, -1);
    if (value.length < 6 || GENERIC.has(value.toLowerCase()) || value.includes("\n")) continue;
    secrets.push({ key: `${m[1]} (${file})`, value });
  }
}

// ---------------------------------------------------------------- 2. patterns
const PATTERNS = [
  ["JSON Web Token (e.g. Supabase key)", /eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/],
  ["private key block", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["database URL with a password", /postgres(?:ql)?:\/\/[^\s:@/'"]+:[^\s@/'"]+@/],
  ["Supabase secret/publishable key", /sb_(?:secret|publishable)_[A-Za-z0-9_-]{10,}/],
  ["GitHub token", /gh[pousr]_[A-Za-z0-9]{30,}/],
  ["AWS access key", /AKIA[0-9A-Z]{16}/],
  ["Slack token", /xox[abprs]-[A-Za-z0-9-]{10,}/],
  ["Vercel token", /\bvc[apir]_[A-Za-z0-9]{20,}\b/],
];
// The same patterns in git-grep (POSIX ERE) syntax, for scanning history.
const ERE = [
  ["JSON Web Token (e.g. Supabase key)", "eyJ[A-Za-z0-9_-]{15,}\\.[A-Za-z0-9_-]{15,}\\.[A-Za-z0-9_-]{10,}"],
  ["private key block", "-----BEGIN [A-Z ]*PRIVATE KEY-----"],
  ["database URL with a password", "postgres(ql)?://[^[:space:]:@/'\"]+:[^[:space:]@/'\"]+@"],
  ["Supabase secret/publishable key", "sb_(secret|publishable)_[A-Za-z0-9_-]{10,}"],
  ["GitHub token", "gh[pousr]_[A-Za-z0-9]{30,}"],
  ["AWS access key", "AKIA[0-9A-Z]{16}"],
  ["Slack token", "xox[abprs]-[A-Za-z0-9-]{10,}"],
  ["Vercel token", "vc[apir]_[A-Za-z0-9]{20,}"],
];

// ---------------------------------------------------------------- scan: working tree
// Exactly what `git add -A` would publish: tracked + untracked-but-not-ignored.
const files = git(["ls-files", "-z", "--cached", "--others", "--exclude-standard"])
  .split("\0")
  .filter((f) => f && existsSync(path.join(root, f)) && statSync(path.join(root, f)).isFile());

for (const file of files) {
  const size = statSync(path.join(root, file)).size;
  if (size > 5 * 1024 * 1024) continue;
  const buf = readFileSync(path.join(root, file));
  if (buf.includes(0)) continue; // binary
  const text = buf.toString("utf8");
  for (const s of secrets) if (text.includes(s.value)) flag(`value of ${s.key}`, `${file} (working tree)`);
  for (const [name, re] of PATTERNS) if (re.test(text)) flag(name, `${file} (working tree)`);
}

// ---------------------------------------------------------------- scan: history
const revs = git(["rev-list", "--all"]).split("\n").filter(Boolean);
const short = (rev) => rev.slice(0, 7);
function grepHistory(args, label) {
  for (let i = 0; i < revs.length; i += 200) {
    const out = git(["grep", "-I", "-l", ...args, ...revs.slice(i, i + 200), "--"], { allowNoMatch: true });
    for (const line of out.split("\n").filter(Boolean)) {
      const sep = line.indexOf(":");
      flag(label, `${line.slice(sep + 1)} (commit ${short(line.slice(0, sep))})`);
    }
  }
}
if (revs.length) {
  for (const s of secrets) grepHistory(["-F", "-e", s.value], `value of ${s.key}`);
  for (const [name, ere] of ERE) grepHistory(["-E", "-e", ere], name);
}

// ---------------------------------------------------------------- report
const scanned = `${files.length} files, ${revs.length} commit${revs.length === 1 ? "" : "s"}, ${secrets.length} secret values, ${PATTERNS.length} patterns`;
if (findings.length) {
  console.error(`Secret scan FAILED (${scanned}):\n${[...new Set(findings)].join("\n")}`);
  console.error("\nDo not push. Remove the value, rotate the credential if it was ever committed, and rewrite history if needed.");
  process.exit(1);
}
console.log(`Secret scan passed (${scanned}). Nothing found.`);
