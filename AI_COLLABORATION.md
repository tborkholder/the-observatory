# Human-led AI-assisted engineering

The Observatory documents how an experienced software engineer can work with modern AI tools while remaining accountable for the product. It is not a claim that every line is manually authored, or that AI output is inherently correct.

| Responsibility | Human project owner | AI collaborator |
|---|---|---|
| Product direction | Defines goals, audience, priorities, accepts decisions | Proposes alternatives, identifies trade-offs and drafts specifications |
| Architecture | Approves boundaries, constraints and risk | Designs options and implements within agreed contracts |
| Development | Reviews and steers changes, handles real-world validation | Implements bounded tasks, refactors and writes tests |
| Quality | Determines readiness and accepts release | Executes available checks, reports evidence, flags unknowns; does not invent pass results |
| Publication | Approves factual claims, rights, privacy, deployment and license | Sanitizes proposed artifacts, stages changes and documents provenance |

## Evidence protocol
Use task IDs and concise specifications, explicit acceptance criteria, traceable commits/PRs, ADRs for meaningful choices, and task reports recording actual validation and unresolved issues. Mark substantive AI participation in reports and appropriate commit trailers or PR descriptions when attribution is accurate. Human approval is not inferred from an AI-generated report. Avoid fabricated AI contribution percentages, unsupported productivity claims, false authorship, or synthetic testimonials.

## Public boundary
Publish sanitized summaries and examples, not raw prompt histories, credentials, proprietary code, private personal conversations or employer/customer artifacts. Keep independent project rights separate. Model outputs are untrusted proposals: validate code, dependencies, generated content, URLs and data. No model credentials in browser bundles; no arbitrary execution of uncontrolled AI output.

## Foundation disclosure
The initial private visual concept and proposed foundation documents/contract checks were drafted and implemented with ChatGPT assistance under Travis Borkholder's requested direction. The owner selected the Observatory concept and AI engineering direction. Final acceptance, public-content review and release decisions remain with the owner.
