# Sidebar

## Problem Statement

A reader moving between application sections needs to see the available destinations and find the current one.

## Solution

A labelled navigation sidebar presents links in groups.

## Functional Requirements

### sidebar::REQ-001 Navigate application sections

- sidebar::REQ-001/AC-01: In the labelled navigation landmark, links appear in the supplied group and item order. A group can have a visible heading.
- sidebar::REQ-001/AC-02: The current destination is announced as the current page and is drawn as [selection-look::REQ-011](selection-look.md) draws the sidebar's current page, its label in medium weight, including under the pointer. Other links have no ground at rest and the ground of selection-look::REQ-011 under the pointer, and `--foreground` text. With no matching current destination, every link uses its ordinary appearance.
- sidebar::REQ-001/AC-03: Each link follows the caller's URL with pointer or keyboard. Moving keyboard focus leaves the current destination unchanged.

- sidebar::REQ-001/AC-04: The sidebar has 8px of padding. Each link has 7px of vertical and 8px of horizontal padding and `rounded-xl` corners. Adjacent links in a group are 1px apart. A group's heading is `text-xs` medium in `--muted-foreground`, its text in line with the links' labels.

## Implementation Decisions

The application supplies the current destination so nested routes and aliases can share a navigation item. The sidebar occupies the space its parent assigns. Application layout and routing remain with the caller.
