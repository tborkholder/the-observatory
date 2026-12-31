# The Observatory

**Travis Borkholder | Software Engineer & Creator**

*I build systems. And worlds.*

The Observatory is an interactive portfolio and a public engineering case study: a navigable star chart in which worlds represent software projects, games, creative technology and AI-assisted engineering.

The site is deliberately usable without its animated experience. A recruiter can reach a résumé, case study and contact in seconds; an engineer can inspect architecture, trade-offs, evidence and reproducible demonstrations; a curious visitor can explore a universe of work.

## Project state

**The [homepage and Time Machine](docs/architecture/TIME_MACHINE.md) merged in PR #16. [Task 1.0A](docs/tasks/TASK_1.0A_DEPLOYMENT_AND_RECOVERY.md) adds local deployment and recovery rehearsal for review.** The home chart uses Canvas 2D for visuals and native buttons for selection. Without the enhancement, the original SVG, project index, featured links and individual HTML case studies remain available. The [résumé page](http://127.0.0.1:4173/resume/) offers an approved PDF by native download. The site has not been deployed.

- Intended production domain: https://theborkholder.com (deployment pending).
- Professional profile: https://www.linkedin.com/in/travis-borkholder
- [Project constitution](docs/CONSTITUTION.md)
- [Architecture](docs/architecture/ARCHITECTURE.md)
- [Project registry contract](docs/specifications/PROJECT_REGISTRY.md)
- [Milestones and release gates](docs/milestones/ROADMAP.md)
- [VPS provisioning and operations runbook](docs/operations/VPS_RUNBOOK.md)
- [Completed Task 0.1A](docs/task_reports/TASK_0.1A_REPORT.md)
- [Task 0.2 interactive star chart](docs/tasks/TASK_0.2_INTERACTIVE_STAR_CHART.md)
- [Task 0.3 plan](docs/tasks/TASK_0.3_CONTENT_AND_EVIDENCE.md)
- [Accepted Task 0.3A review preview](docs/task_reports/TASK_0.3A_REPORT.md)
- [Accepted Task 0.3B initial worlds and evidence](docs/task_reports/TASK_0.3B_REPORT.md)
- [Accepted Task 0.3C professional pages and résumé](docs/task_reports/TASK_0.3C_REPORT.md)
- [Task 0.4 release-hardening specification](docs/tasks/TASK_0.4_RELEASE_HARDENING.md)
- [Task 0.4A final visual refinements](docs/tasks/TASK_0.4A_FINAL_VISUAL_REFINEMENTS.md)
- [Release hardening design](docs/architecture/RELEASE_HARDENING.md)
- [Windows operator guide](docs/operations/OPERATOR.md) and [recovery checklist](docs/operations/RECOVERY.md)
- [Isolated rehearsal and operator checklist](docs/operations/RELEASE.md)
- [Review preview architecture](docs/architecture/REVIEW_PREVIEW.md)
- [Content and evidence](docs/specifications/CONTENT_AND_EVIDENCE.md)
- [Star chart architecture](docs/architecture/STAR_CHART_ARCHITECTURE.md) and [visual/interaction design](docs/specifications/STAR_CHART_DESIGN.md)
- [AI collaboration](AI_COLLABORATION.md)
- [Development rules for humans and agents](AGENTS.md)
- [Decision records](docs/decisions/0001-static-progressive-enhancement.md)

## Local preview and checks

For an exact PR worktree, a verified Actions download or the owner-only private staging procedure, follow the [review preview guide](docs/operations/REVIEW_PREVIEW.md). Successful PR and main checks publish public-safe artifacts for 14 days. Use the tested checkout SHA and manifest digest from the run summary. A PR merge SHA can differ from the branch head. No automatic deployment occurs.

Use Node.js 22.12.0+ and npm (on Windows use `npm.cmd` and `npx.cmd` if needed). The build and preview use only Node. Playwright and axe are locked development tools for browser and accessibility regression checks.

```sh
npm ci
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:browser
npm run preview
```

On Linux use `npx playwright install --with-deps chromium firefox webkit` for system libraries. Browser tests use loopback port 14173 and temporary fixture servers on OS-assigned ports. Preview binds only to [127.0.0.1:4173](http://127.0.0.1:4173/). Use `npm run preview -- 4174` for a different port. Rebuild and restart after edits. Each successful build replaces the disposable `dist/` folder. Keep previews local. Canonicals and the sitemap describe intended paths only. Both previews send `X-Robots-Tag: noindex, nofollow` on every response. Normal HTML is indexable if served without that header. Keep the preview private. Use one integer port from 0 to 65535. Port 0 prints a free loopback URL. For a busy port, stop only your own preview with Ctrl+C or choose another port. Rebuild, restart and refresh to see changes.

The homepage opens in its standard presentation. Time Machine begins at `/?era=1990s`. Use the timeline for `2000s`, `2010s`, `2020s` or `Today` and close it to return. Try `help` in the 1990s command field. Dev layer shows a local snapshot. The optional presentations share the same static selected work and project paths.

On the homepage, open a world summary by click, tap, Enter or Space. **View case study** follows the canonical route. Try [the selected Observatory](http://127.0.0.1:4173/?world=the-observatory) or browse Projects without JavaScript.

Previous and Next appear only when worlds span multiple pages. **Reset selection** appears whenever the URL contains a `world` parameter, even if the value is unknown or repeated. Reset removes all `world` parameters, preserves other parameters and the fragment, then disappears. Back and Forward restore the matching control state.

Add a public-safe record to [registry.json](src/content/registry.json) and a plain-text entry in [studies.json](src/content/studies.json) under the same immutable ID. Follow the [registry contract](docs/specifications/PROJECT_REGISTRY.md). The builder checks exact internal routes and reviewed external URLs in [site.mjs](src/content/site.mjs). Review rights, claims and destinations with the owner before publication. Use synthetic data only in isolated tests.

## Contributions and licensing

See [CONTRIBUTING.md](CONTRIBUTING.md), [AI_COLLABORATION.md](AI_COLLABORATION.md), [LICENSE](LICENSE), and [CONTENT_RIGHTS.md](CONTENT_RIGHTS.md). Original repository software is MIT-licensed; the owner's name, branding, personal portfolio material, creative assets and third-party materials are not supplied under that software license unless explicitly designated.
