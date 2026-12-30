# Observatory star chart — design v0.2

**Status:** proposed for owner visual and interaction review · **Date:** 2026-12-28

See [0.4B](../architecture/TIME_MACHINE.md) for the revised composition, on-demand summary and optional era controls. These supersede the original persistent selection panel described below.

## Experience

The Observatory is a map of a developer's work, not a game menu or a résumé with decorative animation. The original visual concept establishes a creator star, orbiting project worlds, direct selection and a selected-world panel. The reviewed 0.1A shell establishes the midnight-blue backdrop, mint accents, serif hero headline, restrained cards and simple navigation. Combine these without importing private prototype code or assets.

| Element | Design |
|---|---|
| Identity | Keep Travis Borkholder, Software Engineer & Creator, “I build systems. And worlds.” and approved short introduction. Preserve View projects and Résumé fast travel. |
| Creator star | Luminous warm-gold core, subtle halo, central visual anchor; optional small readable “The Creator” identity label tied to Travis. Not a fake project or control. |
| Project worlds | Original procedural shaded spheres with registry palettes and seeds; visually distinct when content permits. Quiet ellipses suggest orbit groups; no claim of astronomical simulation. |
| Selection | Mint outline/halo and an explicit selected state, with readable project names. Gold, clearly visible keyboard focus distinct from selection. Labels are native DOM text; do not rely on color, hover or Canvas text alone. |
| Controls | Native Pause motion / Resume motion, Reset selection as applicable; Previous / Next when multiple worlds exist. Show visible range or selection count only if useful. Never show unavailable controls as working actions. |
| Selected world | Category and lifecycle, title, summary, owner role and a plain View case study link. No invented metrics, demos or inaccessible actions. |
| Fast travel | Existing header, direct project index, case-study routes, footer and featured list remain intact. Recruiters can skip the chart entirely. |

## Layout

Desktop at sufficient width: identity and CTA left, living scene right; the detail panel sits immediately below the hero/chart. Give the chart room (roughly 55–60% of hero if feasible). Stack rather than compress if the real space is insufficient. Keep shell content width, type and spacing compatible with 0.1A, adjusting hero layout only as needed.

```text
[ Observatory brand                          existing navigation ]

  TRAVIS BORKHOLDER                [       STAR CHART       ]
  I build systems.                 [                        ]
  And worlds.                      [  world ●   ☀    ● world]
  Introduction                     [     quiet orbit lines  ]
  [ View projects ]  Résumé         [  motion / reset        ]

  [ Selected project: name, category / lifecycle, role, summary ]
  [ Previous ]             [ View case study ]           [ Next ]

  Featured worlds (native project links)
  Existing footer
```

Mobile: keep brand/navigation, identity and both primary actions first; chart next, then selected panel and featured links. Fit width including labels and controls, no forced fullscreen, horizontal drag or scroll. Page visible worlds if needed; Previous/Next reaches every project. Preserve CTA prominence at 320 CSS px and at 200% zoom. Navigation may wrap more evenly if required; no site-wide redesign.

## Interaction and feedback

1. Page is usable at first paint; the original static planet and links remain if enhancement cannot initialize.
2. Successful enhancement initially shows the default world (first featured in stable order, otherwise first) or valid URL selection. The selected panel is readable even with motion paused.
3. Select a labeled world by tapping, clicking or keyboard. Highlight it and update the panel; stay on home. Only View case study travels to the canonical detail. Back returns to the previous selected world.
4. Previous/Next wraps among all approved projects including those not on the current chart page; Reset selection returns to default. In the current one-world catalog, hide Previous/Next and hide or disable Reset when there is nothing to reset. An empty catalog keeps the ordinary shell. Do not create placeholder planets.
5. Subtle glow/twinkle is permitted only while motion is eligible; world positions and target geometry are fixed between layouts. Pause is always available when animation is supported. Reduced-motion users receive a stationary scene from the start; if motion is system-disabled, convey that state without presenting a misleading Resume action.

## Visual acceptance

- It reads immediately as a stellar observatory, not a graphing utility. Warm central glow and mint accents, with restrained orbit density and generous negative space. Primary professional identity and CTA remain readable and dominant.
- At least one real-world capture at desktop/mobile and one populated synthetic test capture (six distinct fictional records confined to isolated build). Inspect 320/390/768/1024/1440 CSS px, long labels, 200% zoom, touch and keyboard selection. Look for clipping, overlap, alignment, visible focus, selected-state contrast and layout shifts.
- Use existing CSS tokens and native controls; no new font download, external art, commercial game materials or fake project names in the public catalog. No animation that rearranges targets during interaction. More cinematic travel, camera manipulation and 3D are deferred.

The owner approves this direction before implementation, and actual screenshots before the milestone is accepted. The suggested layout proportions, paging thresholds, warm-gold star/mint selection and query-state convention are design proposals, not previously approved requirements.

## 0.4A owner-approved refinement direction (pre-launch)

See [Task 0.4A](../tasks/TASK_0.4A_FINAL_VISUAL_REFINEMENTS.md). Keep fixed planet/button/label geometry, visible keyboard focus and semantic fast travel, but make ambient eligible motion perceptible: restrained breathing creator corona, sparse seeded star twinkles, subtle cached atmospheric/surface movement confined to planet discs, and a gentle selected-world halo. Static reduced-motion or paused scenes must retain the same identity and clear selection. No orbital/positional animation, cinematic navigation, new project worlds or external assets. The shared brand mark and name form one aligned native home link, with hover underline limited to the name if used. Actual visual review remains required.
