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
  artifact kept outside the repository; the session that asks for the confirmation records the design's link and
  the version the owner confirmed in a comment on the ticket's issue, and the component is built to that version's
  look, its spec deciding its behaviour.
- A design the owner has confirmed in a Claude Design artifact is the confirmed interface prototype for any
  interface point it shows, wherever a skill asks for or relies on a user-confirmed interface prototype; a new UI
  component needs one whether or not a skill's prototype gate would place it inside.
- A component whose look a change sets or changes counts as done only once the owner has confirmed that look on its
  Storybook stories.
- Before asking the owner to confirm a look on Storybook stories, the session whose change set or changed that look
  has Storybook running from the checkout of that change's branch (started with `pnpm dev` when none runs from
  there, with `STORYBOOK_PORT` set to a free port when 6006 is in use) and gives the owner links to the stories at
  the address Storybook reports. If Storybook stops before the owner answers, a compaction included, the session
  starts it again and sends the owner the new links.
- A pull request that changes `AGENTS.md`, `CLAUDE.md` or anything under `docs/prototypes/` waits for the
  owner's approval before it merges, even when it changes no executable content (see `docs/ops/merging.md`).

## Agent skills

### Issue tracker

Tickets are GitHub Issues on `aloong-planet/ui-kit`. See `docs/agents/issue-tracker.md`.

### Documentation layout

No glossary and no ADRs; specs hold behaviour, terms and decisions. See `docs/agents/docs-layout.md`.
