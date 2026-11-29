# Toggle

> Related: [components](components.md)

## Problem Statement

A command such as Bold can be on or off independently of other commands. A group of mutually exclusive choices cannot express that state.

## Solution

`Toggle` is a standalone button whose pressed state is both visible and available to a screen reader.

## Functional Requirements

### toggle::REQ-001 Standalone pressed button

- toggle::REQ-001/AC-01: `@aloong-planet/ui` exports `Toggle` and `ToggleProps`. `children: string` is the required visible and accessible name. `className?: string` styles the button. The same label names both states; the button reports on/off separately with `aria-pressed`.
- toggle::REQ-001/AC-02: With neither state prop the toggle starts unpressed. `defaultPressed?: boolean` sets its initial state only. Activating one uncontrolled toggle changes only that toggle.
- toggle::REQ-001/AC-03: With `pressed: boolean`, the button shows and announces the state the caller supplies; changing the prop alone never calls the change callback. Passing both `pressed` and `defaultPressed` fails the type check.
- toggle::REQ-001/AC-04: A click, Enter or Space requests the opposite state exactly once through `onPressedChange?: (pressed: boolean) => void`. Keyboard focus remains on the button. Activating a toggle in a form does not submit the form.
- toggle::REQ-001/AC-05: `disabled?: boolean` prevents pointer and keyboard activation and reports no request; the supplied pressed state remains visible and exposed.
- toggle::REQ-001/AC-06: One text size, 28px tall with `text-sm` and `rounded-md` corners. At rest it has a `--background` ground, `--foreground` text and a `--border-strong` border. Hover uses the wash. While pressed it keeps the wash, a `--primary` border and semibold `--accent-foreground` text, even under the pointer. Weight, not colour alone, distinguishes pressed from unpressed.

## Failure modes and boundaries

- The app declines a press: toggle::REQ-001/AC-03. A command whose label instead describes the *next* action (Mute / Unmute) is an ordinary Button, not a stable-name pressed button.

## Implementation Decisions

The Mira `toggle` counterpart and shared states are specified in [components](components.md). An enclosing toggle group does not supply the button's pressed state. The control has no group value or radio navigation: a second activation can always request turning an enabled toggle off. It can serve as the trigger for the kit's [Tooltip](components.md) (`components::REQ-008`).
