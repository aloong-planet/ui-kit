# Sidebar

## Problem Statement

A reader moving between application sections needs to see the available destinations and find the current one.

## Solution

A labelled navigation sidebar presents links in groups.

## Functional Requirements

### sidebar::REQ-001 Navigate application sections

- sidebar::REQ-001/AC-01: In the labelled navigation landmark, links appear in the supplied group and item order. A group can have a visible heading.
- sidebar::REQ-001/AC-02: The current destination is visually distinguished and announced as the current page. With no matching current destination all links have their ordinary appearance.
- sidebar::REQ-001/AC-03: Each link follows the caller's URL with pointer or keyboard. Moving keyboard focus leaves the current destination unchanged.

## Implementation Decisions

The application supplies the current destination so nested routes and aliases can share a navigation item. The sidebar occupies the space its parent assigns. Application layout and routing remain with the caller.
