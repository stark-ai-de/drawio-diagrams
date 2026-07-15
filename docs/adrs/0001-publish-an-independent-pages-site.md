# ADR-0001: Publish an independent Pages site

Status: Accepted
Date: 2026-07-15
Owner: stark-ai-de
Gist: Give `drawio-diagrams` a repository and Pages lifecycle of its own.

## Decision

We will publish the `drawio-diagrams` microsite from the dedicated public repository `stark-ai-de/drawio-diagrams`, with its own static source, validation, GitHub Actions workflow, Pages environment, and project URL.

## Why

- GitHub Pages permits one project site per repository.
- Independent ownership prevents either site build or deployment from replacing or blocking the other.
- A self-contained static site keeps the runtime small, auditable, and resilient.

## Options

- Chosen: standalone repository and project site.
- Rejected: a second workflow in `agent-skills`; it would deploy to the same Pages site.
- Rejected: a catalog subpath; it would remain coupled to the catalog build and release.

## Consequences

- Good: failures and releases are isolated; cross-links remain possible.
- Tradeoff: skill facts can drift unless updates are reviewed against the canonical skill repository.
- Risk: marketing claims can outlive benchmark evidence.

## Follow-up

- Validate claims and source links during every site change.
