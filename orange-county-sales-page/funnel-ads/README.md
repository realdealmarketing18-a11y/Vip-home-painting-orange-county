# Gallagher funnel ads (Remotion)

Three 16-second 9:16 ads for the 3-step funnel, built from the approved funnel-post copy:

| Composition | Ad | Shot recipe per beat |
|---|---|---|
| Ad1-ScrollStopper | Step 1, Scroll Stopper | multiplane depth + blur-slide hook · chip-grid single-select blackout · before/after slider scrub · list reveal |
| Ad2-CuriosityBuilder | Step 2, Curiosity Builder | marker-underline title · deck deal fly-in · card stack fan · blinds-slice wipe |
| Ad3-CTA-HeadlineA / -HeadlineB | Step 3, CTA (two headlines) | lead-word zoom assemble · list stack press · beat step list theme cycle · logo shrink wordmark lockup |

First cut: the "after" image is `organic-placeholder.jpg`, not the final 4K render. Swap `public/img/after.jpg` when the render is in and re-render.

```
npm install
npx remotion render src/index.ts Ad1-ScrollStopper out/Ad1-ScrollStopper.mp4
```
Sound effects come from the video-shotcraft library (free for commercial use).
