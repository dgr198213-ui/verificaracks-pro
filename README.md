# VerificaRacks Pro

Internal GSA office tool for traceable technical cataloguing and load-capacity calculations for industrial storage systems.

## Migration status

This repository receives a source snapshot from Lovable project `44be8107-7177-4876-b932-829259540023` at commit `3e058bcf85ebff5fcc4feff67b42c4ba59aa1582` (2026-12-17). This is a migration baseline, not a release: the source project reported `needs_attention` because its Lovable workspace ran out of credits. Build, type-check, tests, access control and database migration status must be audited before use.

The original Lovable project remains unchanged as a backup.

## Safety rules

- Never infer or invent load capacities, dimensions or technical properties.
- Every technical value must retain its source, revision, page and application conditions.
- Pending or unverified technical data must remain clearly marked.
- Do not apply database migrations until the target database and migration state have been inspected.
- Secrets and `.env` files must never be committed.

## Development

See `AGENTS.md` and `roadmap.md` for project-specific guidance and outstanding work.
