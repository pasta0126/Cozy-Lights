# Specs — Cozy Lights

Spec-Driven Development (SDD). **No code is written for a feature until its specs are approved.**

## Structure

```
specs/
  00-product.md               Vision, scope and principles (apply to everything)
  NNN-feature-name/
    requirements.md           WHAT: user stories + acceptance criteria (EARS)
    design.md                 HOW: architecture, decisions, risks
    tasks.md                  Implementation plan, traceable to requirements
```

## Workflow

1. **requirements.md** → review → approved
2. **design.md** → review → approved
3. **tasks.md** → review → approved
4. Implementation, task by task; each task references the requirements it covers (`R1.2`).
5. If something changes during implementation, **the spec is updated first**.

## Document status

Every document states its status in its header: `Draft` · `In review` · `Approved`.

## Language

All documentation, code, comments and the app's user interface are in **English**.

## Criteria format (EARS)

- **Ubiquitous:** The system SHALL …
- **Event-driven:** WHEN <event>, the system SHALL …
- **State-driven:** WHILE <state>, the system SHALL …
- **Optional feature:** WHERE <condition/platform>, the system SHALL …
- **Unwanted behavior:** IF <abnormal situation>, THEN the system SHALL …

## Feature index

| ID  | Feature                                   | Status |
|-----|-------------------------------------------|--------|
| 001 | [MVP: Top mode (top-edge festoons)](001-mvp-top-mode/) | Done · released in 1.0.0 |
| 002 | [Release 1.0](002-release-1.0/) | Done · released as 1.0.0 |
| 003 | [Bulb styles and ornaments](003-bulb-styles/) | Released in 1.3.0, corrected in 1.3.1 · user check pending |
| 004 | [Full mode (all four edges)](004-full-mode/) | Released in 1.1.0 · user check pending |
| 005 | [Light effects (programs)](005-effects/) | Released in 1.2.0 · user check pending |
| 006 | [Preferences](006-preferences/) | Released in 1.1.0 · user check pending |
| 008 | [Microsoft Store](008-microsoft-store/) | Released in 1.5.0 · first Store submission pending |
| 009 | [About window](009-about/) | Released in 1.2.0 · user check pending |
| 010 | [Snowfall](010-snow/) | Released in 1.4.0 · user check pending |
| 011 | [Lights stay on top after login](011-layer-after-login/) | Released in 1.4.1 · user check pending |
