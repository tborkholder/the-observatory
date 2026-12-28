# The Observatory

**Travis Borkholder | Software Engineer & Creator**

*I build systems. And worlds.*

The Observatory is an interactive portfolio and a public engineering case study: a navigable star chart in which worlds represent software projects, games, creative technology and AI-assisted engineering.

The site is deliberately usable without its animated experience. A recruiter can reach a résumé, case study and contact in seconds; an engineer can inspect architecture, trade-offs, evidence and reproducible demonstrations; a curious visitor can explore a universe of work.

## Project state

**Foundation v0.1 — pre-implementation.** The initial VPS and private Caddy smoke test have been verified by the owner; the production site has not been deployed. A private visual concept has already been tested on desktop. It is not the production application. This repository records the initial engineering baseline and contracts; production UI, deployment and browser acceptance are planned for milestone 0.1 onward. There is no claim that the site is complete.

- Intended production domain: https://theborkholder.com (deployment pending).
- Professional profile: https://www.linkedin.com/in/travis-borkholder
- [Project constitution](docs/CONSTITUTION.md)
- [Architecture](docs/architecture/ARCHITECTURE.md)
- [Project registry contract](docs/specifications/PROJECT_REGISTRY.md)
- [Milestones and release gates](docs/milestones/ROADMAP.md)
- [VPS provisioning and operations runbook](docs/operations/VPS_RUNBOOK.md)
- [First implementation task: 0.1A](docs/tasks/TASK_0.1A_PRODUCTION_SHELL.md)
- [AI collaboration](AI_COLLABORATION.md)
- [Development rules for humans and agents](AGENTS.md)
- [Decision records](docs/decisions/0001-static-progressive-enhancement.md)

## Local foundation checks

Requires Node.js 22 or newer (tested locally with the available Node version; CI will target Node 22). No runtime framework or dependencies are required for this foundation.

```sh
npm test
```

The checks exercise the project registry contract and verify the core documentation exists. They are not browser tests, a production build or a release certification. The first implementation milestone adds the web application and browser tests.

## Contributions and licensing

See [CONTRIBUTING.md](CONTRIBUTING.md), [AI_COLLABORATION.md](AI_COLLABORATION.md), [LICENSE](LICENSE), and [CONTENT_RIGHTS.md](CONTENT_RIGHTS.md). Original repository software is MIT-licensed; the owner's name, branding, personal portfolio material, creative assets and third-party materials are not supplied under that software license unless explicitly designated.
