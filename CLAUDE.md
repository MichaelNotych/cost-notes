# Cost Notes

## Landing page screenshots

The landing page (`frontend/src/views/LandingView.vue`, route `/welcome`) shows app screenshots from `frontend/public/landing/*.png`. They are generated, not hand-made, so they go stale whenever the app's UI changes.

After finishing any change to the frontend UI (views, components, styles), regenerate them before wrapping up:

```bash
cd frontend && SCREENSHOTS=1 npx playwright test e2e/landing-screenshots.spec.js
```

- The spec (`frontend/e2e/landing-screenshots.spec.js`) runs on the isolated e2e stack (its own MongoDB, API and Vite ports from `e2e/support/ports.cjs`), seeds a demo account and saves every landing image at 780×1688. It needs `mongod` installed. It never touches dev data.
- Look at the regenerated PNGs before committing, and commit them together with the UI change.
- When a screen shown on the landing changes, or a new feature gets a screenshot, update the spec (and the `showcase` list in `LandingView.vue`) rather than adding images by hand.
- The normal `npm test` run skips this spec unless `SCREENSHOTS=1` is set.
