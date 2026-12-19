# ui-kit — project conventions

Cross-skill project facts are declared in `capabilities.toml` at the repository root.

## Invariants

- The kit serves no particular app: no token, entry point, variant or option exists for a single app; what
  only one app needs stays in that app (see `docs/specs/theming.md`, Implementation Decisions).
- No `docs/CONTEXT.md` and no `docs/adr/`: terms and architectural decisions go into the specs under
  `docs/specs/` (see `docs/agents/docs-layout.md`).
- No interface prototypes under `docs/prototypes/`; `/prototype` is for logic prototypes only (see
  `docs/agents/docs-layout.md`).
- A new UI component is not built before the owner has confirmed a design of its look, drawn in a Claude Design
  artifact kept outside the repository; it is then built to that design's look, its spec deciding its behaviour.
  That confirmed design is the component's confirmed interface prototype wherever a skill's prototype gate asks for
  one, and every new UI component needs it, whether or not the gate would place the component inside.
- A component whose look a change sets or changes counts as done only once the owner has confirmed that look on its
  Storybook stories.
- Before asking the owner to confirm a built UI component's look on its Storybook stories, the session that built it has Storybook running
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
