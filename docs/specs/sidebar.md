# Sidebar

## Problem Statement

A reader moving between application sections needs to see the available destinations and find the current one.

## Solution

A labelled navigation sidebar presents links in groups.

## Functional Requirements

### sidebar::REQ-001 Navigate application sections

- sidebar::REQ-001/AC-01: In the labelled navigation landmark, links appear in the supplied group and item order. A group can have a visible heading.
- sidebar::REQ-001/AC-02: The current destination is announced as the current page and has a flat `--accent-strong` ground, including under the pointer. Other links have a transparent ground at rest and the `--accent` wash under the pointer. All links use the surface text colour and weight. With no matching current destination, every link uses its ordinary appearance.
- sidebar::REQ-001/AC-03: Each link follows the caller's URL with pointer or keyboard. Moving keyboard focus leaves the current destination unchanged.

- sidebar::REQ-001/AC-04: The sidebar has 2px of vertical and 8px of horizontal padding. Each link has 7px of vertical and 8px of horizontal padding and `rounded-md` corners. Adjacent links in a group are 1px apart.

## Implementation Decisions

The application supplies the current destination so nested routes and aliases can share a navigation item. The sidebar occupies the space its parent assigns. Application layout and routing remain with the caller.
