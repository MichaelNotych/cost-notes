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

## Storybook

Components have stories next to them (`frontend/src/components/**/*.stories.js`); config lives in `frontend/.storybook/`.

```bash
cd frontend && npm run storybook        # dev server on :6006
cd frontend && npm run build-storybook  # static build, also the quickest check that stories compile
```

- When you add or change a component in `src/components`, add or update its story in the same change. Cover the states that matter (variants, empty, error, loading, pending) rather than every prop combination.
- Demo data lives in `src/stories/fixtures.js`. Reuse it instead of inlining objects, so stories look consistent.
- Every story starts on a fixed "today" (`TODAY` in the fixtures, Wed 16 Dec 2026) with the app's localStorage keys cleared and no toasts. A story can pick another day with `parameters.date`. Don't swap in a frozen clock (mockdate, fake timers): Vue's event handling needs `Date.now()` to keep moving (see `.storybook/today.js`).
- Stories don't load the real router or call the API: `.storybook/preview.js` installs a stand-in router and the toast plugin. Components that use Pinia stores don't have stories yet.
- Stories aren't app UI, so adding or editing them doesn't require regenerating the landing screenshots.
