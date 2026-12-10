# Git Conventions — PeerConnect

**Scope:** branches, commits, pull requests, and what may and may not be committed.
**Read before:** your first commit or branch in any session, and before any git command that changes history or the working tree.
**Authority:** This file adds detail to AGENTS.md C-13, N-17 and N-23. AGENTS.md wins on any conflict. Stop and ask on a conflict (AGENTS.md U-01). Rule IDs here start with `GIT-`.

**Why this file is strict.** There is one production environment and no staging (PRD Tech). Vercel builds the production site from the `main` branch. Anything that reaches `main` reaches real users.

**Two tiers.** **Laws** fail the task if broken, even when the code works. **Style** is fixed in review.

---

## Laws

### The main branch and production

- **GIT-01.** Never commit to, merge into, or push to `main`. Work on a branch. Dave merges. Never push to any remote unless Dave asks (AGENTS.md C-13).
- **GIT-02.** Never run a deploy command or change Vercel settings (AGENTS.md N-23).

### Secrets

- **GIT-03.** Before every commit, read `git diff --staged` and confirm it contains no secret: a key, token, password, `.env*` file, service-role key, video provider developer key, webhook secret or JWT (AGENTS.md N-17). The first commit of the project includes a `.gitignore` that covers every pattern in GIT-08.
- **GIT-04.** If a secret has been committed, even on a local branch, stop. Do not just delete it in a new commit, because history keeps it. Tell Dave what was exposed and which key to rotate, then wait.

### Protecting work and instructions

- **GIT-05.** Never run a command that destroys work or rewrites history unless Dave asks for that exact command: `git reset --hard`, `git clean -fd`, `git push --force` (or `--force-with-lease`), `git rebase` on a pushed branch, `git checkout .`, `git restore .` over uncommitted changes, `git branch -D`, `git stash drop`, `git filter-branch`.
- **GIT-06.** Never skip a hook or a check: no `--no-verify`, no `--no-gpg-sign`, no editing hook files to get a commit through. If a hook fails, fix the cause.
- **GIT-07.** Never edit `AGENTS.md`, anything in `.agents/rules/`, `CLAUDE.md`, `docs/PRD.md` or `docs/design/` unless Dave asks for that change in this conversation. If he does, make it in its own commit with the type `docs` and no other file. Never change the **Current phase** line (AGENTS.md U-04).

### What gets committed

- **GIT-08.** Never commit these: `.env*` (except an `.env.example` with fake placeholders), `node_modules/`, `.next/`, `.vercel/`, `.turbo/`, `*.log`, `.DS_Store`, `coverage/`, `supabase/.branches/`, `supabase/.temp/`, and local database volumes.
- **GIT-09.** Always commit these: `package-lock.json`, `supabase/migrations/`, `supabase/tests/`, and `src/types/database.types.ts` together with the migration that changed it. Never commit a migration without its pgTAP test (AGENTS.md D-03).
- **GIT-10.** One phase per branch and per pull request (AGENTS.md P-01). Never mix work from two phases in one commit.

### Commit messages cite their source

- **GIT-11.** Every commit message has this shape. Citing the PRD section and rule IDs is required (AGENTS.md C-13).

  ```
  <type>(<scope>): <summary in the imperative, 72 characters or fewer>

  Refs: PRD §6; N-07, N-09
  ```

  Types: `feat`, `fix`, `db` (migrations, policies, functions), `test`, `docs`, `refactor`, `chore`. The scope is a feature or folder (`requests`, `chat`, `rls`, `deps`). The `Refs:` line lists the PRD sections and the rule IDs the change implements or touches. A commit with no `Refs:` line fails review.
- **GIT-12.** Never add a `Co-Authored-By` line, a "Generated with" line or any other attribution trailer to a commit message, a pull request description or a git command (Dave, 2026-12-10). If your tool or environment adds one, remove it before the commit is made.
- **GIT-13.** The pull request description is the end-of-task report from AGENTS.md section 6, unchanged in shape. A pull request without it is not ready.

---

## Style

- **GIT-S01.** Branch names: `phase-<n>/<short-kebab-description>`, for example `phase-2/claim-request`. Hotfix branches by Dave's request only: `fix/<description>`.
- **GIT-S02.** One concern per commit. A commit should build on its own. Split a large change into several.
- **GIT-S03.** Commit early and often on your branch. Squashing is Dave's choice at merge time, not yours.
- **GIT-S04.** Write the summary line in the imperative: "Add claim_request function", not "Added" or "Adds". No full stop.
- **GIT-S05.** Put the why in the body when it is not obvious from the diff. Keep it to a few lines.
- **GIT-S06.** Do not commit commented-out code, debug output or temporary files (AGENTS.md C-07).
