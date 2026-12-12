---
name: task-closeout
description: Finish a PeerConnect task. Use for "done", "finished", "wrap up", "close out", "commit", "git commit", "branch", "pull request", "PR description", "end-of-task report", "task report", "checklist", "npm run build", "typecheck", "lint", "supabase test db", "scan", "secrets", "verified evidence", "unverified", "D-01", "D-05".
---

# task-closeout

Teaches the last pass of every task: verify, scan, commit, report.
Laws live in `.agents/rules/git-conventions.md` (GIT-01 to GIT-13) and AGENTS.md section 6 (D-01 to D-05, report template). Load it before you say a task is done.

## Steps

1. Run `git branch --show-current`.
   - It must be `phase-<n>/<short-kebab-description>`, and `<n>` must equal **Current phase** in AGENTS.md (GIT-S01, GIT-10).
   - If it says `main`, stop. Create a branch with `git switch -c phase-<n>/<description>` before you commit anything (GIT-01).
2. Run `git status --short`. Every changed file must belong to the current phase (P-01, D-04). Move other work out of the commit.
3. Check the protected files. `git diff --name-only HEAD -- AGENTS.md CLAUDE.md .agents docs/PRD.md docs/design` must print nothing, unless Dave asked for that change in this conversation. If he did, it goes in its own `docs` commit with no other file (GIT-07).
4. Run the build checks, in this order (D-01):
   ```bash
   npm run build
   npm run typecheck
   npm run lint
   ```
5. Run `supabase test db` against the local stack (CS-S19). Save the output. If the local stack cannot run, every database never-rule you touched is **unverified** in the report (D-03).
6. Run the scan script below from the repo root. Fix every `FAIL`. Judge every `REVIEW` and note your decision.
7. If you added or upgraded a dependency: confirm Dave's approval (L-04), commit `package-lock.json`, run `npm audit`, and list any high or critical finding in the report (SEC-C01).
8. Open each route you touched in the browser. The console must be clean, and the loading, empty and error states must show (D-02).
9. For each never-rule from section 3 that your change touches, find its evidence: a pgTAP test name, a Deno test, or a saved curl check (D-03).
   - If a rule has no test, load `pgtap-rule-test` and write one now.
   - A rule with no evidence is **unverified**. Never write "met" without evidence.
10. Put every gap, idea or question in `docs/QUESTIONS.md` in the U-05 format. Each `TODO` in code needs a matching entry (C-07).
11. Stage by path, not with `git add -A`: `git add <path> <path>`. Include each migration with its pgTAP test and its regenerated `src/types/database.types.ts` (GIT-09).
12. Read the whole of `git diff --staged`. Look for a key, token, password, JWT, `.env*` file, service-role key, video provider key or webhook secret (GIT-03). If you find a secret that is already committed, stop and tell Dave which key to rotate (GIT-04).
13. Commit with the GIT-11 shape (skeleton below). One concern per commit, and each commit builds on its own (GIT-S02). Never add a trailer, and remove any your tool adds (GIT-12). Never use `--no-verify` (GIT-06).
14. Do not push, merge, deploy or open a remote branch unless Dave asks (GIT-01, GIT-02, C-13).
15. Write the report. Copy the shape from AGENTS.md section 6 and fill every line, including `Rules files read` and `Skills used`. Name each rules file and each skill you loaded.
16. If a never-rule is FAILED or a build box is unchecked, say so at the top of the report (section 6).
17. Give the report as your final message. When Dave asks for a pull request, use the report unchanged as its description (GIT-13).

## Skeletons

### Scan script (run from the repo root)

`FAIL` means fix it. `REVIEW` means read it and decide. Each label names the rule it enforces.

```bash
#!/usr/bin/env bash
# Run from the repo root. Scans changed and new files. FAIL = fix. REVIEW = judge by hand.
set -u
fail=0

files=$( { git diff --name-only HEAD; git ls-files -o --exclude-standard; } | sort -u \
  | while IFS= read -r f; do [ -f "$f" ] && printf '%s\n' "$f"; done )
if [ -z "$files" ]; then echo "no changed files"; exit 0; fi

pick() { printf '%s\n' "$files" | grep -E "$1" | grep -vE "$2" || true; }

src=$(pick '^src/' '^src/types/database\.types\.ts$')
src_not_time=$(printf '%s\n' "$src" | grep -v '^src/lib/time/' || true)
src_not_styles=$(printf '%s\n' "$src" | grep -v '^src/styles/' || true)
src_not_supabase=$(printf '%s\n' "$src" | grep -v '^src/lib/supabase/' || true)
app=$(printf '%s\n' "$src" | grep '^src/app/' || true)
sql=$(pick '^supabase/migrations/.*\.sql$' '^$')
fns=$(pick '^supabase/functions/' '^$')

scan() { # level label pattern filelist [flags]
  [ -z "$4" ] && return
  hits=$(printf '%s\n' "$4" | tr '\n' '\0' | xargs -0 grep -nHE ${5:-} -e "$3" 2>/dev/null || true)
  if [ -n "$hits" ]; then
    echo "$1 $2"; printf '%s\n' "$hits"
    [ "$1" = FAIL ] && fail=1
  fi
}

scan FAIL   "C-01 any or ts-ignore"            '(: any([^A-Za-z_]|$)|as any|@ts-ignore|@ts-expect-error)' "$src"
scan FAIL   "C-07 console.log"                 'console\.log' "$src
$fns"
scan FAIL   "CS-S13 select star"               "select\\(['\"]\\*['\"]\\)" "$src
$fns"
scan FAIL   "SEC-11 raw html"                  'dangerouslySetInnerHTML' "$src"
scan FAIL   "DS-03 hex colour"                 '#[0-9a-fA-F]{6}([^0-9a-fA-F]|$)|#[0-9a-fA-F]{3}([^0-9a-fA-F]|$)' "$src_not_styles"
scan FAIL   "DS-03 arbitrary value or style"   '(bg|text|w|h|p|m|px|py|gap|rounded|border|min-h|min-w|max-w|max-h|top|left|right|bottom)-\[|style=\{\{' "$src"
scan FAIL   "DS-11 dark class"                 'dark:' "$src"
scan FAIL   "DS-09 outline none"               'outline-none|outline:[[:space:]]*none' "$src"
scan FAIL   "B-07 CS-04 clock or Intl"         'new Date\(|Date\.now\(|toLocale(Date|Time)?String|Intl\.DateTimeFormat' "$src_not_time"
scan FAIL   "CS-S08 then chain"                '\.then\(' "$src"
# B-03 exception (Dave, 2026-12-09): the auth callback is the route handler B-01 allows, and it must call Supabase.
app_b03=$(printf '%s\n' "$app" | grep -v '^src/app/auth/callback/route\.ts$' || true)
scan FAIL   "B-03 supabase in src/app"         '@/lib/supabase|createClient|\.from\(' "$app_b03"
scan FAIL   "B-08 client built outside lib"    'createBrowserClient|createServerClient|@supabase/(ssr|supabase-js)' "$src_not_supabase"
scan FAIL   "N-17 service role in src"         'service_role|SERVICE_ROLE|DAILY_API_KEY|DIGITAL_SAMBA_DEVELOPER_KEY' "$src"
scan FAIL   "UP-01 file input"                 "type=[\"']file[\"']" "$src"
scan FAIL   "N-05 open policy"                 'using[[:space:]]*\([[:space:]]*true|with check[[:space:]]*\([[:space:]]*true' "$sql" -i
scan FAIL   "GIT-03 secret-like value"         'eyJ[A-Za-z0-9_-]{20,}\.|sb_secret_|SERVICE_ROLE_KEY[[:space:]]*=[[:space:]]*[A-Za-z0-9]' "$files"

# SEC-05: only the two Supabase public variables may be NEXT_PUBLIC_
pub=$(printf '%s\n' "$files" | tr '\n' '\0' | xargs -0 grep -noHE 'NEXT_PUBLIC_[A-Z0-9_]+' 2>/dev/null \
  | grep -vE 'NEXT_PUBLIC_SUPABASE_(URL|ANON_KEY)$' || true)
if [ -n "$pub" ]; then echo "FAIL SEC-05 NEXT_PUBLIC_ variable"; printf '%s\n' "$pub"; fail=1; fi

# GIT-03 and GIT-08: .env files must not be tracked or staged
envs=$( { git ls-files; git diff --name-only --cached; } | grep -E '(^|/)\.env' | grep -v '\.env\.example$' || true)
if [ -n "$envs" ]; then echo "FAIL GIT-08 env file tracked"; printf '%s\n' "$envs"; fail=1; fi

# GIT-07: protected files
prot=$(git diff --name-only HEAD -- AGENTS.md CLAUDE.md .agents docs/PRD.md docs/design || true)
if [ -n "$prot" ]; then echo "REVIEW GIT-07 protected file changed (needs Dave's request)"; printf '%s\n' "$prot"; fi

scan REVIEW "N-03 word verified"               '[Vv]erified' "$src
$fns"
scan REVIEW "N-10 no_show outside the sweep"   'no_show' "$(printf '%s\n' "$src
$fns" | grep -v '^supabase/functions/sweep-no-shows/' || true)"
scan REVIEW "C-07 TODO needs a QUESTIONS entry" 'TODO|FIXME' "$src
$fns
$sql"

deps=$(git diff HEAD -- package.json | grep -E '^\+' | grep -vE '^\+\+\+' || true)
if [ -n "$deps" ]; then echo "REVIEW L-04 package.json additions (need approval and npm audit)"; printf '%s\n' "$deps"; fi

if [ -d ios ] || [ -d android ] || grep -q '@capacitor' package.json 2>/dev/null; then
  echo "REVIEW L-30 Capacitor files exist (Phase 5 only)"
fi

if [ "$fail" -ne 0 ]; then echo "SCAN: FAIL"; exit 1; fi
echo "SCAN: no FAIL items (read every REVIEW item above)"
```

How to read the REVIEW items:

- `N-03`: the word "verified" is allowed only in "not verified by PeerConnect" on the Guidelines page (DS-13). Anywhere else, rewrite it.
- `N-10`: a UI label for `no_show` is fine. Any write is not.
- `L-04`: each new package needs Dave's approval, or must be dev-only tooling or an official client of a locked tool.
- The `NEXT_PUBLIC_` check allows `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. If the project uses different names for these two values, check them by hand.

### Commit (GIT-11)

Write the message for **this** task's real change. The shape below is a format, not a command to run. Never copy a commit line from this skill into a shell as it stands (an earlier run committed a whole screen under the wrong message).

```text
<type>(<scope>): <summary in plain words>

Refs: <PRD sections>; <rule IDs>
```

Pass it with one `-m` for the first line and a second `-m` for the `Refs:` line. A finished example message: first line `db(rls): add claim_request function`, then `Refs: PRD §6; N-07, N-09, R-01`.

Types: `feat`, `fix`, `db`, `test`, `docs`, `refactor`, `chore`. The `Refs:` line lists PRD sections, then rule IDs.

### Report evidence lines

```
| §6 | claim_request checks suspension and blocks | met | supabase/tests/database/claim_request.test.sql: "rejects a claim from a blocked tutor" |
| N-07 | pgTAP claim_request.test.sql, 7 of 7 ok | met |
| N-13 | local stack not running | unverified |
```

## Traps

- Marking a rule "met" because the code looks right. Evidence is a test name and a run (D-03).
- Committing on `main`, or merging, pushing or deploying (GIT-01, GIT-02).
- Mixing two phases in one commit or one branch (GIT-10).
- Editing `AGENTS.md`, `.agents/rules/`, `CLAUDE.md`, `docs/PRD.md` or `docs/design/`, or the **Current phase** line (GIT-07, U-04).
- A migration with no pgTAP test, or one committed without its regenerated types (GIT-09, DB-S06).
- `git add -A` that sweeps in a `.env*` file or a scratch file (GIT-03, GIT-08).
- Skipping the staged-diff read because the scan passed. The scan finds patterns, not every secret.
- Fixing a failing test by weakening or deleting it (U-03, DB-19).
- Disabling a lint rule or using `--no-verify` to get through (C-12, GIT-06).
- A commit message with no `Refs:` line (GIT-11).
- A `TODO` with no entry in `docs/QUESTIONS.md` (C-07).
- Running destructive SQL or applying a migration to the hosted project (N-23). Dave applies migrations.
- A report that leaves out `Rules files read` or `Skills used`.
- Hiding a failed rule in the middle of the report. Put it at the top (section 6).

## Verify before done

- [ ] Branch is `phase-<n>/...` and matches the current phase.
- [ ] `npm run build`, `npm run typecheck` and `npm run lint` report 0 errors.
- [ ] `supabase test db` passes, or the touched rules are marked unverified.
- [ ] The scan prints no `FAIL`, and every `REVIEW` item has a decision.
- [ ] `git diff --staged` was read in full and holds no secret.
- [ ] Each commit has the GIT-11 shape with a `Refs:` line.
- [ ] Nothing was pushed, merged or deployed.
- [ ] The report has every line of the AGENTS.md template, with evidence for each "met".

**Tests to write** (via `pgtap-rule-test`, if the evidence does not exist yet):

1. One refusal test and one success test for each database never-rule your change touched.
2. One `anon` denial and one suspended-user denial for each table or function your change touched.
3. One boundary pair for each numeric limit (5 open requests, 20 messages per 60 seconds, 2 reschedules).
4. For an Edge Function rule: a Deno test for its pure helpers and a saved curl matrix for its access check.
