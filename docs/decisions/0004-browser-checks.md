# ADR 0004 — Browser and accessibility checks

**Status** Accepted for development verification through the owner’s merge of [PR #3](https://github.com/tborkholder/the-observatory/pull/3) and authorization to proceed to 0.2 planning; no production accessibility certification.

Node tests verify files and data contracts. Browser history, keyboard focus, touch and layout require real rendering engines. Use Playwright Test across Chromium, Firefox and WebKit and axe-core via its Playwright adapter for an initial WCAG scan. Keep both development-only and pin exact versions in npm with a lockfile. Run axe with scripting enabled separately from the script-disabled flows.

A manual-only matrix is harder to repeat in CI. A client framework or separate bundler adds no value to these checks. Browser downloads cost CI time and require system libraries on Linux. Automated results still require manual review of real devices, assistive technology, contrast and zoom. No deployment or production dependency follows from this proposal.
