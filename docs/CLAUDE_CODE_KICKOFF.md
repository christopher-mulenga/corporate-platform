# Claude Code kickoff prompt (paste as the first message in the project folder)

Read CLAUDE.md completely, then docs/ARCHITECTURE.md, docs/PROJECT_AUDIT.md and docs/DEVELOPMENT_LOG.md.
Also read docs/MASTER_DIRECTIVE.md (the owner's original directive) if present.

You are starting GATE 1 only. Do not install dependencies, create application code, or modify any existing files
yet.

1. Run the 16 inspection commands in docs/PROJECT_AUDIT.md section 3 and record the REAL output in sections 3-5.
   Do not print the contents of .env. Do not invent results; if a command fails, record the failure.
2. If an existing project or uncommitted changes are found, STOP and report. Propose an integration plan and wait
   for my approval.
3. If the folder is a clean, empty project containing only the foundation files, tell me:
   - what the inspection found,
   - which of the open decisions in docs/ARCHITECTURE.md section 9 block Gate 2,
   - whether Node meets the version in package.json "engines".
4. Append a Gate 1 entry to docs/DEVELOPMENT_LOG.md using the template, with command evidence.
5. Report using the gate report format in CLAUDE.md section 9 and state "approved" or "not approved". Do not
   self-approve; wait for me.

Rules that apply throughout: no unverified claims, no destructive operations, no invented company information,
every dependency version checked before install (Gate 2, not now).
