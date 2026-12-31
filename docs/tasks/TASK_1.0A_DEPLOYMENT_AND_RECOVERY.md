# Task 1.0A — Deployment and recovery tooling

**Review scope** · One operations PR following merged PR #16. Human usability review and production authorization are independent. No changes to website output, application dependencies, CI permissions or hosting. No remote shell, site probe, real backup, privileged execution, publishing, DNS, merge or launch.

Use the [release design](../architecture/RELEASE_HARDENING.md), [ADR 0006](../decisions/0006-review-artifacts-and-private-staging.md) and [release checklist](../operations/RELEASE.md). The verified regression reference is the main push at `e34d0887b2af4ddbf3f2a5340e62be749808eda8`, [run 52817137215](https://github.com/tborkholder/the-observatory/actions/runs/52817137215), artifact 18269140330. Use independently recorded ZIP and manifest digests. A digest from the download alone supplies no trust. Keep real records, downloads and logs private.

## Acceptance

1. A Windows operator can plan without writes or network, verify the exact main push with a separate clean reviewed candidate checkout and rehearse on disposable Linux. Enforce the typed record, GitHub association, archive, complete canonical package and binary pins. Report evidence and gaps locally. No live mode, host or target input.
2. Reuse strict extraction, candidate verification and the existing loopback Caddy lab. Exercise unprivileged exclusive installation, read-only releases, saved prior identity, atomic replacement, contention, interrupted operations, real failed health checks, withdrawal, checked rollback, failed recovery, restart and synthetic backup restoration. Stop on questionable state.
3. Expose repeatable disposable health checks. Document first installation, updates, encrypted recovery, separate host and TLS verification, DNS rollback and retention. Exercise encrypted synthetic recovery when available.
4. Preserve all 47 Node and 114 browser cases. Add offline identity, safety and recovery regressions. Run install, tests, build, browser checks, packaging, verification and real operator commands. Compare both clean builds with the verified 25-file reference by exact path and bytes. Stop on divergence. Keep CI offline with respect to the reference.

See the [operator guide](../operations/OPERATOR.md) and [task report](../task_reports/TASK_1.0A_REPORT.md). Re-establish provenance and rehearse the selected main artifact after merge. Owner acceptance pending.
