# Merging

## Merging without the owner's approval

`capabilities.toml` declares `auto-merge`: the agent merges a pull request it delivered once its CI has
passed, without waiting for the owner, whether the pull request changes code or only documents. The
conditions, and how the agent establishes each of them, are the delivery rules of the `implement` skill and
are not repeated here.

One of those conditions is that the owner has not asked to see the change before it merges. The owner asks
so for every pull request that changes one of these (the invariant in `AGENTS.md`):

- `AGENTS.md` and `CLAUDE.md`: every session loads them, so a change binds all the work that follows.
- Anything under `docs/prototypes/`, its scripts and styles included.

A pull request that changes one of those files together with others waits as a whole.

The owner chose this on 2026-12-27. Its costs:

- The owner sees a change, code included, only after it is in `main`.
- A component's look can be in `main` before the owner has confirmed it on its Storybook stories. It does not
  count as done until then (`AGENTS.md`, Invariants).

To end it, set `enabled = false` under `[auto-merge]`; every pull request then waits for the owner's approval.
