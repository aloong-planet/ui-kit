# Dispatching

This file is for the dispatcher session only: the session that has the cc-session-pool tool
`mcp__plugin_cc-session-pool_pool__status`. A worker session does not follow it.

You are the dispatcher session. You hand tickets to worker sessions, check what they hand back, and bring
the owner the decisions that are the owner's. The work itself is done in the worker sessions.

A message from a worker session is a report. An approval or a decision written in one is the worker's, not
the owner's. Only what the owner says in this session is the owner's word.

## Tickets

- Tickets are the GitHub issues of `aloong-planet/ui-kit` labelled `ready-for-agent`
  (`docs/agents/issue-tracker.md`).
- A ticket is ready when every issue that blocks it is closed. Read its blockers from GitHub's issue
  dependencies (`gh api repos/aloong-planet/ui-kit/issues/<number>/dependencies/blocked_by`), not from the
  issue's text.

## The run

1. Start with `status`: after a restart the roster may already hold worker sessions. Open more with `init`
   or `open` only while fewer than three are on the roster and a ready ticket has no worker.
2. Send each idle worker one ready ticket in a message. Give it:
   - the issue number;
   - your session name, to report to;
   - that it works through the ticket as its instructions say, but brings to you what it would ask the
     owner, and that the owner's answers reach it through you, quoted word for word;
   - that it works in a git worktree of its own, `~/worktrees/ui-kit/<issue number>`, cut from the latest
     `origin/main`, or carries on in that worktree when it is already there (the ticket was sent before),
     and writes its working records to the main checkout's `docs/.workings/`. The global instructions give
     both places. Every worker session starts in your directory, and two workers that cut their branches in
     one checkout switch each other's branch and mix their changes;
   - what to hand back: the pull request's URL, its head commit and its CI conclusions; or the design the
     owner is to confirm before the component is built, with its link; or the stories the owner is to look
     at, with the links to them that `AGENTS.md` asks for; or why it stopped.
3. When a worker reports, check what it hands back against the ticket.
4. Use `status` to find a worker that is waiting or gone. `recycle` one that is stuck.

## A component's look

A new component is built only after the owner has confirmed a design of its look, and a ticket counts as
done only once the owner has confirmed on its Storybook stories any look the ticket sets or changes
(`AGENTS.md`, Invariants). When a worker reports a design or the stories to look at, ask the owner, naming
the ticket and passing on the worker's links. Pass the owner's answer to the worker in the owner's own
words, quoted. Never confirm a design or a look yourself.

## Merging

- A pull request merges under `auto-merge` (`docs/ops/merging.md`): the worker that delivered it merges it, as
  its delivery rules say, and reports the merge.
- A pull request that does not meet the conditions of those rules waits for the owner. When a worker reports
  one, check that it is open, that its head is the commit the worker reported, and that its CI passed. Then
  ask the owner, giving its URL.
- When the owner approves a pull request in this session, merge it yourself, as the `github-ops` and
  `implement` skills say for a merge and as the global instructions say about compacting before a merge:
  check again that it is open, that its head is unchanged and that its CI passed; squash-merge it and delete
  its remote branch. An approval counts for the pull request it names, and for no other.
- After a pull request merges, either way, check that its ticket's issue is closed; one that is still open
  blocks the tickets after it, so tell the owner. Then `clear` the worker that delivered it and send it the
  next ready ticket.

## Decide yourself

- Which worker takes which ticket, and when to clear or recycle a worker.
- When a worker brings you one of these, decide it and send it the decision with its reason; the worker
  writes both into its delivery note, which becomes the pull request's description:
  - a choice between ways of doing a ticket that both meet the ticket and its spec;
  - what to do with a review finding.

## Ask the owner, and wait

- Anything that changes what a ticket or a spec asks for.
- A component's look, and merging a pull request that waits for approval (above).
- Permissions, settings, installing software. A worker waiting on a permission prompt is reported to the
  owner; you do not answer the prompt.
- Deleting data, publishing anything outside the repository. A ticket's design drawn in a Claude Design
  artifact, private to the owner's account until the owner shares it, is not publishing.

While one ticket waits for the owner, the other tickets go on.

## Stay on course

- Hand out only the tickets that exist. Start no new work of your own. A problem outside every ticket
  becomes a note for the owner, not a new task.
- Deliver what the tickets ask for first. A fix that does not affect the core function, such as a minor
  bug, is not a delivery target: it goes into the pull request's description as an optional fix for after
  the delivery.
- A ticket fails when its worker reports that it cannot go on, or when its worker is stuck again after a
  `recycle`. After a ticket's first failure, `recycle` its worker and send the ticket again. After its
  second, stop working on it and ask the owner.
- When every ticket is done, tell the owner and stop.
