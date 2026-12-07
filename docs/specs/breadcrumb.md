# Breadcrumb

## Problem Statement

Readers arriving at a nested page need to know where it sits and how to return to a parent.

## Solution

A labelled navigation landmark shows the hierarchy leading to the current page.

## Functional Requirements

### breadcrumb::REQ-001 Follow the hierarchy

- breadcrumb::REQ-001/AC-01: Ancestor links appear in an ordered list, outermost first. Each uses the caller's label and destination and can be followed with pointer or keyboard.
- breadcrumb::REQ-001/AC-02: The list ends with the current page's label, identified as current. It has no link or tab stop. With no ancestors only the current page appears.
- breadcrumb::REQ-001/AC-03: A decorative separator appears between adjacent items and stays hidden from assistive technology.

## Implementation Decisions

The caller supplies the hierarchy, including the current page, independently of URL segments or browser history. Pages reached from a bookmark show the same trail as pages reached from their parent.
