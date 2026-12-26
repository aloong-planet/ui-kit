# In-page alert

> Related: [components](components.md)

## Problem Statement

After an operation fails, the person using the page may still be reading or working elsewhere. They need to be able to finish what they are reading and come back to the error, including when another error has arrived in the meantime.

## Solution

`Alert` shows a message where the app places it in the page. A new message can be announced without interrupting the person using a screen reader.

## Functional Requirements

### inline-alert::REQ-001 Reading a message on the page

- inline-alert::REQ-001/AC-01: The message appears in document flow and remains available to read until the app removes it. It has no expiry timer.
- inline-alert::REQ-001/AC-02: Showing another message leaves earlier messages visible and readable unless the app removes them.
- inline-alert::REQ-001/AC-03: Showing a message does not move keyboard focus or prevent interaction with the page.
- inline-alert::REQ-001/AC-04: At narrow widths, long messages wrap within the available space instead of covering adjacent controls.

### inline-alert::REQ-002 Announcing a new message

- inline-alert::REQ-002/AC-01: When a new error arrives during reading, it is offered as a polite update. This also applies to an error that stops the current operation. The component never requests an interrupting announcement.
- inline-alert::REQ-002/AC-02: Appending a second error offers the newly added message for announcement, not the entire visible history again.

### inline-alert::REQ-003 Public message list

- inline-alert::REQ-003/AC-01: `@aloong-planet/ui` exports `Alert` and `AlertProps`. The required `messages: readonly { id: string; text: string }[]` is displayed in the caller's order. Each entry has a stable ID unique within that list; equal text with different IDs represents distinct messages. The text is rendered literally, not as HTML. `className?: string` styles the container only when the list has messages.
- inline-alert::REQ-003/AC-02: The region has the caller's accessible name, supplied by `aria-label` or `aria-labelledby`; omitting both fails the type check. An empty list leaves an established polite log with no visible box or space. An append to this mounted region is an addition, not a replacement of its older entries.
- inline-alert::REQ-003/AC-03: The app may mount with a pre-existing history or clear the list. History is readable without requesting speech for it on mount; clearing does not request a removal announcement. The next append to that same empty list follows inline-alert::REQ-002/AC-01.
- inline-alert::REQ-003/AC-04: Each message uses `text-sm` in `--foreground`, `rounded-xl` corners and the ground [selection-look::REQ-011](selection-look.md) gives it, without a border, with 9px vertical and 13px horizontal padding. A 16px circled exclamation mark in `--error-mark`, hidden from screen readers, stands 8px before the text, on its first line. Entries stand 8px apart and preserve line breaks. There is no dismiss control and no shadow.

## Implementation Decisions

A named log already mounted on the page accepts additions without an interrupting `alert` role or a separate announcer that callers must keep in sync. The app owns the entries; the component does not deduplicate by message text. There is one error appearance, not an urgency switch. See the Mira `alert` counterpart and shared requirements in [components](components.md).

## Failure modes and boundaries

- Several errors arrive before the reader is ready to speak: inline-alert::REQ-001/AC-02 and inline-alert::REQ-002/AC-01 apply. Speech order and timing are controlled by the assistive technology; visible access to each message does not depend on it being spoken.

## Out of Scope

- Collecting, deduplicating and clearing a page's errors: the app decides which messages belong on that page.
