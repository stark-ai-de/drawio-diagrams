# drawio-diagrams site

Independent, dependency-free GitHub Pages site for the public
[`drawio-diagrams`](https://github.com/stark-ai-de/agent-skills/tree/main/skills/engineering-workflows/drawio-diagrams)
Agent Skill.

```bash
npm test
npm run build
```

Source lives in `site/`; the build copies validated files to `dist/`. The site has
its own Pages workflow and does not import from or deploy the Agent Skills catalog.

Expected production URL: <https://stark-ai-de.github.io/drawio-diagrams/>.

One-time Pages bootstrap for a fresh repository:

```bash
gh api --method POST repos/stark-ai-de/drawio-diagrams/pages -f build_type=workflow
```

Licensed under Apache-2.0.
