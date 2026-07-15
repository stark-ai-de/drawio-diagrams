---
status: "accepted"
owner: "stark-ai-de"
repo: "stark-ai-de/drawio-diagrams"
created: "2026-07-15"
updated: "2026-07-15"
---

# drawio-diagrams dedicated site spec

## Scope

- Build a production-quality, single-page microsite for the public `drawio-diagrams` Agent Skill.
- Publish it as the project site `https://stark-ai-de.github.io/drawio-diagrams/` from its own repository and Pages workflow.
- Demonstrate architecture-first content selection, adaptive themes, icon-first diagrams, semantic animation, editable output, and deterministic review.
- Link to the canonical skill source and the existing Agent Skills catalog without importing from either at build time.

## Non-goals

- Do not change or deploy `stark-ai-de/agent-skills` or its existing Pages site.
- Do not copy the Agents365 site, its diagrams, text, or assets.
- Do not claim universal feature superiority; Agents365 has a broader importer/exporter toolbox.
- Do not add analytics, forms, cookies, runtime APIs, CDNs, or a framework dependency.

## Acceptance criteria

- The page has a distinctive blueprint-review visual direction, a working light/dark theme, a reduced-motion-safe animated diagram, keyboard-accessible controls, responsive layouts down to 320 px, and no horizontal overflow.
- Claims distinguish verified local evidence from future benchmark results. Current proof includes 100 eval scenarios and 243 declared artifact assertions across 20 visual cases.
- An honest comparison explains the focus on architecture quality and artifact robustness.
- Install, source, catalog, benchmark-method, and skip-navigation paths are clear and functional.
- Canonical, Open Graph, manifest, favicon, robots, sitemap, and custom 404 assets use the `/drawio-diagrams/` base path.
- Production uses only local HTML, CSS, JavaScript, SVG, and generated metadata.
- CI validates internal links, base paths, metadata, accessibility hooks, asset budgets, and forbidden external runtime dependencies.

## Validation commands

```bash
npm test
npm run build
```

After publishing, verify the Pages API, Actions run, live canonical URL, desktop and mobile screenshots, keyboard navigation, light/dark modes, and reduced motion.

## Source challenge

- GitHub documents a maximum of one project Pages site per repository, so ADR-0001 requires a separate repository.
- The Agents365 repository at commit `9f52925770334e9bd2794e40a7fa64c234e9f545` is broader in import/export helpers; the local skill is stronger in its documented architecture-content, adaptive-design, accessibility, preservation, and validation contracts.
- Eval counts describe corpus coverage, not a completed competitor win. The site must label the head-to-head method as a protocol until results exist.

## ADR gate

ADR-0001 accepts the repository and deployment boundary. No other durable decision is required.

## User verification

The maintainer explicitly requested a dedicated promotional Pages site that neither affects nor is affected by the existing Agent Skills site. One-way links between them are allowed.

## Risks

- Skill features and evidence counts may drift from the canonical repository.
- Motion or dense diagrams may harm readability if reduced-motion and mobile checks regress.
- Absolute “best” language would overstate the current benchmark evidence.

## Done when

The standalone repository is public, its own workflow is green, Pages reports the dedicated URL, the live browser checks pass, and the existing Agent Skills Pages workflow and source remain unchanged.
