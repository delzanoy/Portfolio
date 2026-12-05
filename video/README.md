# Case-study films

Films for the portfolio case studies, made from real runs of the product.

**One script, two outputs.** Each touchpoint is written once, as an autopilot
script inside the product (Kushari: `src/lib/autopilot/scripts/`). The case study
plays that script live in an embed on desktop, and this folder records the same
run and cuts it into the film that phones see.

## Pipeline

1. **Build the demo** in `~/kushari-next`: `node scripts/build-demo.mjs`, then copy
   `out/` to the portfolio's `public/kushari-app/`.
2. **Serve it:** run the `kushari-static` launch config, which serves `public/` on port 4174.
3. **Record:** `npm run record:onboarding`.
   - The page clock runs at 1/8 speed: timers, rAF, `performance.now`, and CSS/WAAPI animations.
   - A CDP screencast catches every frame at 2880×1800.
   - Frames are re-timed to app time and resampled to a constant 60fps. That gives `public/takes/<name>/frames` plus `manifest.json` with each step's frame.
   - First run on a machine: `npx playwright install chromium-headless-shell`.
4. **Cut:** `npm run studio` to preview, then `npm run render:onboarding`. Films use the step marks from the take (`markFrame`), so edits follow a re-recorded take.
5. **Card preview:** `npm run render:onboarding-card` makes the isometric macro loop for the touchpoint card (`src/IsometricMacro.tsx`: tilted plane, focus band, slow camera, vignette, grain).
6. **Publish:** copy the film and poster from `out/` to `public/media/kushari/`.

Raw takes and renders are not committed (`public/takes`, `out`). Clear the
Playwright cache after a recording session.
