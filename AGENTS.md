# ui-kit — project conventions

Cross-skill project facts are declared in `capabilities.toml` at the repository root.

## Invariants

- The kit serves no particular app: no token, entry point, variant or option exists for a single app; what
  only one app needs stays in that app (see `docs/specs/theming.md`, Implementation Decisions).
- No `docs/CONTEXT.md` and no `docs/adr/`: terms and architectural decisions go into the specs under
  `docs/specs/` (see `docs/agents/docs-layout.md`).
- No interface prototypes under `docs/prototypes/`: a new UI component's look is first drawn in a Claude Design
  artifact, outside the repository, and the owner confirms that design before the component is built; the built
  component's look is then confirmed by the owner on its Storybook stories before it counts as done; `/prototype` is
  for logic prototypes only (see `docs/agents/docs-layout.md`).
- Before asking the owner to confirm a new UI component's look, the session that built it has Storybook running
  from the checkout of the component's branch (started with `pnpm dev` when none runs from there, with
  `STORYBOOK_PORT` set to a free port when 6006 is in use) and gives the owner links to the component's stories at
  the address Storybook reports. If Storybook stops before the owner answers, a compaction included, the session
  starts it again and sends the owner the new links.
- A pull request that changes `AGENTS.md`, `CLAUDE.md` or anything under `docs/prototypes/` waits for the
  owner's approval before it merges, even when it changes no executable content (see `docs/ops/merging.md`).

## Agent skills

### Issue tracker

Tickets are GitHub Issues on `aloong-planet/ui-kit`. See `docs/agents/issue-tracker.md`.

### Documentation layout

No glossary and no ADRs; specs hold behaviour, terms and decisions. See `docs/agents/docs-layout.md`.
