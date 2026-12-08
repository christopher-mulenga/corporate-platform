# Project Audit

## 1. Status banner

> **The target development environment has NOT been inspected.** This document was prepared in a sandboxed chat
> without access to the owner's Windows 11 machine, Git repository, or any existing project. Every "Result" cell in
> section 3 is intentionally blank (`NOT YET RUN`). Do not fill any of them from assumption. They must be completed
> by running the commands in Claude Code on the actual machine (Gate 1).

## 2. What is known (from the owner's directive, not from inspection)

- Development OS: Windows 11 (directive §18).
- Intended stack: Next.js, React, TypeScript, Tailwind, shadcn/ui, Payload CMS, PostgreSQL, Docker, Cloudflare,
  GitHub Actions (directive §5).
- Company identity is not yet supplied (directive §7).
- Whether an existing project/source code/database exists: **unknown**.

## 3. Inspection protocol (run in the project directory; record real output)

Run non-destructive commands only. Record output under "Result". PowerShell shown; bash equivalents in comments.

| # | Question | Command | Result |
|---|---|---|---|
| 1 | Current directory and contents | `Get-Location; Get-ChildItem -Force` (`pwd; ls -la`) | NOT YET RUN |
| 2 | Is it a Git repo? remote? | `git rev-parse --is-inside-work-tree; git remote -v` | NOT YET RUN |
| 3 | Active branch | `git branch --show-current` | NOT YET RUN |
| 4 | Uncommitted changes | `git status --short` | NOT YET RUN |
| 5 | Recent history | `git log --oneline -n 15` | NOT YET RUN |
| 6 | Existing project files | `Get-ChildItem package.json, tsconfig.json, next.config.*, payload.config.* -ErrorAction SilentlyContinue` | NOT YET RUN |
| 7 | Languages in use | list top-level source dirs; `git ls-files` extension counts | NOT YET RUN |
| 8 | Node version (need ≥ 24.22.1) | `node --version` | NOT YET RUN |
| 9 | Package managers | `pnpm --version; npm --version; corepack --version` | NOT YET RUN |
| 10 | Dependencies installed? | `Test-Path node_modules` | NOT YET RUN |
| 11 | Docker available (WSL2 backend)? | `docker --version; docker compose version` | NOT YET RUN |
| 12 | PostgreSQL available locally? | `docker ps` / `psql --version` | NOT YET RUN |
| 13 | Env configuration present? | `Test-Path .env, .env.example` (do NOT print `.env`) | NOT YET RUN |
| 14 | Existing docs/assets/tests | `Get-ChildItem docs, public, tests -ErrorAction SilentlyContinue` | NOT YET RUN |
| 15 | WSL2 / repo location (perf) | `wsl -l -v; (Get-Location).Path` | NOT YET RUN |
| 16 | Disk, path length, line endings | `git config core.autocrlf; git config core.longpaths` | NOT YET RUN |

Branching rule from results:
- **Empty directory:** initialise (`git init`, default branch `main`), copy the foundation, proceed to Gate 2.
- **Existing project:** STOP. Summarise its contents and propose an integration path (section 6) for owner approval.
  Do not overwrite, delete or reformat anything.
- **Dirty working tree:** commit or stash with owner approval first.

## 4. Environment findings

`NOT YET INSPECTED`. (Fill after section 3.)

## 5. Existing project condition

`NOT YET INSPECTED`.

## 6. Architectural recommendations

1. Adopt the modular monolith in `docs/ARCHITECTURE.md`. If an existing app is found, integrate by adding Payload to
   the existing Next.js app **only if** its Next.js version falls within Payload's supported range; otherwise upgrade
   Next first on a branch.
2. Keep the repository inside the WSL2 filesystem for file-watch speed and Linux parity with CI/containers.
3. Use pnpm via Corepack; pin it with `corepack use pnpm@<verified-version>` at Gate 2 (this writes `packageManager`).
4. Docker Desktop with the WSL2 backend for local PostgreSQL/Mailpit.

## 7. Identified risks

See `docs/ARCHITECTURE.md` §7.2 (C1-C20). Highest-impact now: C5 (admin approach), C6 (MFA), C1/C2/C11
(version compatibility and build behaviour, only provable by installing and building), C16 (first-user takeover).

## 8. Required dependencies and tooling (to verify on the machine)

Node.js ≥ 24.22.1, pnpm (via Corepack), Git, Docker Desktop (WSL2), a GitHub repository, (later) Playwright browsers,
k6 binary. Packages: see `docs/ARCHITECTURE.md` §6.

## 9. Proposed implementation sequence

Gates 1-12 per `CLAUDE.md` §9. Immediate order: complete this audit → owner decisions D-OPEN-1/2/3 → Gate 2.

## 10. External research performed (2026-12-07, web sources, not machine inspection)

Payload 3.94.2 is the latest stable 3.x; Payload 4 is beta; Next.js 16.4.5 is the patched LTS (Nov 2026 security
release); Payload's documented Next.js ranges include 16.2.6+. Details and uncertainties: `docs/ARCHITECTURE.md` §7.

## 11. Completion

Gate 1 completion requires sections 4-5 filled with real output and owner sign-off. **Currently: not complete.**
