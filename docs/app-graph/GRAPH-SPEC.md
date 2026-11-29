# App graph spec

How to describe a whole application (its features, screens, components, state, API, backend and data, and how they connect) as one JSON file that `viewer.html` can browse.

Use it in two ways:

- **By hand:** follow the steps in [Process](#process).
- **With an AI agent:** give it this file plus access to the target codebase, and use the [prompt template](#prompt-template) at the end.

The reference example is [`app-graph.json`](app-graph.json) (CostNotes: Vue 3 + Pinia PWA, Express + Mongoose).

---

## 1. File shape

One JSON object. Only `nodes` and `edges` are required; everything else improves the viewer.

```jsonc
{
  "meta":          { "name": "...", "description": "...", "updated": "YYYY-MM-DD", "source": "..." },
  "defaultPreset": "pages",
  "categories":    { "<key>": { "label", "color", "description" }, ... },
  "presets":       [ { "id", "label", "description", ... }, ... ],
  "types":         { "<nodeType>": { "label", "color" }, ... },
  "edgeTypes":     { "<edgeType>": { "label", "color" }, ... },
  "nodes":         [ { "id", "type", "label", ... }, ... ],
  "edges":         [ { "from", "to", "type", "label"? }, ... ]
}
```

Key order matters in three places:

| Object | What its order controls |
|---|---|
| `types` | Column order in the layered map (left → right) and the order of type legends. Use it for the layer order (see §3). |
| `edgeTypes` | Order of relation sections on a drill-down page ("Renders", "Calls action", …). |
| `categories` | Order of category sections and map bands. |

Colours are any CSS colour; hex like `#60a5fa` is safest. Choose colours that read well on a dark background (Tailwind 300–500 shades work).

### `meta`

| Field | Use |
|---|---|
| `name` | Title in the sidebar, e.g. `"Acme — app graph"`. |
| `description` | One or two sentences: what the app is and how to read the graph. |
| `updated` | Date the graph was last regenerated. |
| `source` | Which folders and stacks it was built from. |

### `nodes`

| Field | Required | Notes |
|---|---|---|
| `id` | yes | Unique, stable string. Use the [id conventions](#id-conventions). |
| `type` | yes | A key of `types`. |
| `label` | yes | Short human name shown on cards and the map (≤ 30 chars ideally). |
| `description` | recommended | 1–2 plain sentences: what it does and anything non-obvious. No code. |
| `file` | recommended | Repo-relative path, e.g. `frontend/src/views/CalendarView.vue`. |
| `category` | features | A key of `categories`. Put it on every feature; other nodes may have one. |
| `notes` | optional | String or array of strings: problems, risks, dead code, surprises (shown with ⚠). |
| `data` | optional | Any structured details: route path, props, emitted events, request body, model fields. Shown as a collapsible tree; string values equal to another node's id become links. |
| *any other field* | optional | Treated as part of `data`. |

### `edges`

| Field | Required | Notes |
|---|---|---|
| `from` | yes | Source node id (`source` also accepted). |
| `to` | yes | Target node id (`target` also accepted). |
| `type` | yes | A key of `edgeTypes`. |
| `label` | optional | A few words of context: `"onMounted"`, `"on network error"`, `"period=Nw"`, `"one per day"`. Shown next to the item in trees and cards. |

Two edges between the same pair are fine if they mean different things, e.g. two `emits_to` edges with different event names.

An edge pointing at an unknown id makes the viewer create a grey "missing" node and a parse warning. The [validator](#6-validate) catches this before you open the viewer.

**Inline alternative:** a node may carry `"links": { "<edgeType>": ["targetId", ...] }` instead of entries in `edges`. Prefer the top-level `edges` list: it's easier to review.

---

## 2. Edge direction rule

**Every edge points from the thing that does or contains to the thing it uses.** Read it as a sentence: *`from` —type→ `to`*.

| Edge | Reads as | Direction |
|---|---|---|
| `implemented_by` | Feature *is implemented by* screen/component/action | feature → implementer |
| `routes_to` | Router *routes to* screen | router → screen |
| `navigates_to` | Nav bar / screen *navigates to* screen | origin → destination |
| `renders` | Screen *renders* component / dialog | parent → child |
| `emits_to` | Component *emits event to* parent | child → listener (label = event name) |
| `reads` | Component *reads* getter / store state | reader → state |
| `calls` | Component *calls* action; action *calls* action | caller → callee |
| `has` | Store *has* action / getter | store → member |
| `persists` | Store / module *reads/writes* storage key | owner → storage |
| `uses` | Module *uses* helper / plugin / service | user → used |
| `requests` | Action / screen *makes HTTP request to* endpoint | client → endpoint |
| `guarded_by` | Endpoint *is guarded by* middleware | endpoint → middleware |
| `handled_by` | Endpoint *is handled by* service (label = function) | endpoint → service |
| `queries` | Service *queries* model / table | service → model |
| `references` | Model *references* model (foreign key / ref) | child → parent |
| `listens` | Module *listens to* external event | listener → source |

Because edges point "downstream", the presets can walk from a page or feature down to the database, and "Used by" (incoming edges) answers the reverse question.

---

## 3. Layers (node types)

Use these types in this order (it's the left-to-right order of the map). Drop layers the project doesn't have; rename only if the stack truly differs.

| Order | Type | What goes in it | Typical count |
|---|---|---|---|
| 1 | `feature` | User-facing capabilities, in user language ("Add expense", "Calendar heatmap"). | 10–25 |
| 2 | `screen` | Routed pages / top-level views. `data.path` = route. | 3–15 |
| 3 | `overlay` | Modals, bottom sheets, drawers, dialogs with their own behaviour. | 0–10 |
| 4 | `component` | Feature-level components (not generic UI). | 5–40 |
| 5 | `atom` | Generic UI primitives (buttons, inputs). Group trivial ones, e.g. one "Icons (13)" node. | 0–15 |
| 6 | `composable` | Hooks / composables / view helpers with logic. | 0–10 |
| 7 | `module` | App bootstrap, router, HTTP client, plugins, config, PWA setup. | 3–10 |
| 8 | `store` | State containers (Pinia/Redux/Zustand stores, contexts). `data.state` = field names. | 1–10 |
| 9 | `getter` | Derived state / selectors worth naming. | 0–20 |
| 10 | `action` | Store actions / thunks / mutations that do real work. | 5–40 |
| 11 | `storage` | Persistent client storage keys (localStorage, IndexedDB stores, cookies). | 0–10 |
| 12 | `endpoint` | One node per HTTP route / RPC method / GraphQL operation. `label` = `"METHOD /path"`. | 5–60 |
| 13 | `middleware` | Auth, validation, error handling, the server app itself. | 2–8 |
| 14 | `service` | Backend services / controllers' business logic. `data.functions` = names. | 3–20 |
| 15 | `model` | DB models / tables / collections. `data.fields` = name → type. | 2–20 |
| 16 | `external` | Third-party APIs, browser/OS events, queues, other systems. | 0–10 |

Granularity rules:

- **One node per thing a developer would name in conversation.** A store action, yes. A one-line helper inside a component, no.
- **Aggregate trivia.** 13 icon components become one `atom:icons` node with `data.files`.
- **Keep it browsable:** ~80–200 nodes and ~150–400 edges is the useful range. Over that, merge or drop low-value nodes (atoms, trivial getters).

### Id conventions

`<type-prefix>:<name>`, stable across regenerations:

| Type | Prefix | Example |
|---|---|---|
| feature | `feature:` | `feature:add-expense` (kebab-case) |
| screen | `screen:` | `screen:calendar` |
| overlay | `overlay:` | `overlay:edit-expense` |
| component / atom | `comp:` / `atom:` | `comp:WeekHeatmap`, `atom:AppButton` |
| composable | `composable:` | `composable:useNumberFormat` |
| module | `mod:` | `mod:router`, `mod:axios` |
| store / getter / action | `store:` / `getter:` / `action:` | `store:expenses`, `getter:expenses.groupedExpenses`, `action:expenses.addExpense` |
| storage | `ls:` (or `idb:`, `cookie:`) | `ls:cn_user` |
| endpoint | `api:` | `api:POST /expense`, `api:GET /expenses/totals` |
| middleware | `mw:` | `mw:auth` |
| service / model / external | `svc:` / `model:` / `ext:` | `svc:expense`, `model:Expense`, `ext:stripe` |

---

## 4. Features and categories

Features are the most important layer: they're what a non-developer looks for.

- Write features from the user's point of view: "Offline queue & auto-sync", not "queueExpense action".
- Each feature gets a `description` that explains the behaviour, including limits and edge cases ("Optimistic delete, restored if the request fails").
- Link each feature with `implemented_by` edges to the **few most specific** nodes that realise it: the screen or dialog, the key component, the key action and the key endpoint. Don't link generic pieces (shared form components, base stores) or every page will claim every feature.
- Give every feature a `category`. Aim for 4–8 categories with 1–6 features each. Typical buckets:
  - **Core workflow** (the main thing users do), e.g. "Recording expenses"
  - **Insights / history / reporting**
  - **Organizing / settings / configuration**
  - **Offline, sync & performance**
  - **Account & security**
  - **Shell & platform** (navigation, notifications, install, i18n)

```json
"categories": {
  "capture":  { "label": "Recording expenses", "color": "#f472b6", "description": "Adding, editing and deleting expenses in any currency." },
  "insights": { "label": "Insights & history", "color": "#60a5fa", "description": "Ways to look back at spending." }
}
```

---

## 5. Presets

Presets are the entry points of the viewer. Each one shows the same graph from a different angle, both as drill-down cards and on the map.

### Kinds

**View preset** (no `mode`): filters the full graph.

| Field | Meaning |
|---|---|
| `showTypes` / `hideTypes` | Node types to keep or hide (use one of the two). |
| `showEdgeTypes` / `hideEdgeTypes` | Same for relations. |
| `layout` | `"layered"` (columns by type) or `"force"`. |

The drill-down start screen shows every node of the first visible type.

**Grouped preset** (`"mode": "groups"`): one column (map) or card (drill-down) per *root*, each with a tree of what that root reaches.

| Field | Meaning |
|---|---|
| `roots` | `{ "ids": [...], "types": [...] }` (or a plain array of ids). Ids come first, then every node of the listed types. |
| `follow` | Edge types to walk outwards from each root. These become the main children on drill-down pages. |
| `include` | Node types allowed in the tree. Others are neither shown nor walked through. Omit to allow all. |
| `depth` | Max levels in the map tree (default 3). |
| `attach` | Object or array of `{ "label", "edge", "types" }`. Lists nodes that point *into* anything in the root's tree via `edge` and are of `types`, e.g. features of a page or callers of an endpoint. Shown as a header list / tags. |
| `groupBy` | `"category"` sorts roots into category sections and bands. Drill-down start screens also do this automatically when the roots have categories. |

Behaviours to design around:

- Other roots are **leaves** inside a tree: a page that links to another page doesn't absorb it, and its features aren't attached.
- Every preset needs `id`, `label` and a `description` that tells the reader what they're looking at.

### Recommended set

Include these, adjusted to the project's layers. `defaultPreset` should be `"pages"` for UI apps, `"endpoints"` for API-only services.

```json
"defaultPreset": "pages",
"presets": [
  { "id": "all", "label": "Everything", "description": "Every node and relation, one column per layer." },
  {
    "id": "pages", "label": "Pages", "mode": "groups",
    "description": "One column per page plus the always-visible shell: the features each page delivers, what it renders, which store actions it uses, and the API endpoints those call.",
    "roots": { "ids": ["comp:App"], "types": ["screen"] },
    "follow": ["renders", "navigates_to", "calls", "reads", "requests"],
    "include": ["screen", "overlay", "component", "store", "getter", "action", "endpoint"],
    "depth": 5,
    "attach": { "label": "Features", "edge": "implemented_by", "types": ["feature"] }
  },
  {
    "id": "features", "label": "Features", "mode": "groups", "groupBy": "category",
    "description": "One column per feature, grouped by category: what implements it, down through the API to services and models.",
    "roots": { "types": ["feature"] },
    "follow": ["implemented_by", "calls", "requests", "handled_by", "queries"],
    "include": ["screen", "overlay", "component", "store", "getter", "action", "module", "storage", "endpoint", "service", "model", "external"],
    "depth": 4
  },
  {
    "id": "endpoints", "label": "API endpoints", "mode": "groups",
    "description": "One column per endpoint: who calls it, and the middleware, services, models and external calls behind it.",
    "roots": { "types": ["endpoint"] },
    "follow": ["guarded_by", "handled_by", "uses", "queries", "requests", "references"],
    "depth": 4,
    "attach": { "label": "Called by", "edge": "requests", "types": ["action", "screen", "module"] }
  },
  { "id": "state-api", "label": "State & API", "description": "Stores, getters, actions, client storage and the endpoints they call.", "showTypes": ["store", "getter", "action", "storage", "endpoint"], "layout": "layered" },
  { "id": "backend", "label": "Backend", "description": "Endpoints, middleware, services, models and external APIs.", "showTypes": ["endpoint", "middleware", "service", "model", "external"], "layout": "layered" }
]
```

If the app has a layout or shell that is always on screen (root component, nav bar, global dialogs), make it a root of "Pages" via `roots.ids` so global features (add button, toasts, navigation) have a home.

---

## 6. Notes (issues)

`notes` turn the graph into a lightweight review. While mapping, record anything a new developer would want to know:

- **Bugs you can see from the code:** wrong status check, function called but not exported, unscoped DB queries (missing user/tenant filter).
- **Dead code:** unused components, actions, getters, endpoints the frontend never calls.
- **Unreachable UI:** routes with no link to them, missing logout, and so on.
- **Mismatches:** client vs server validation, docs vs behaviour, stale copy.
- **Risky shortcuts:** hard-coded values, debug logging, missing cascades.

Each note is one concrete sentence naming the cause. Write "PUT /expense/:id isn't scoped to req.userId, so any signed-in user can edit another's expense", not "security issue". Don't add notes for style or opinions.

---

## 7. Process

1. **Inventory the codebase.** List files by area (routes/pages, components, state, API client, server routes, services, models). Read router config, store files, API client, server entry and route files fully; skim components for imports, emitted events and store usage.
2. **Write the backend layers first** (endpoints → middleware → services → models → externals), with `data` holding request/response shapes and model fields. They're the most mechanical.
3. **Write client state:** stores, actions (with what they request and persist), getters, storage keys.
4. **Write the UI:** screens with routes, overlays, components, and what each renders, emits, reads and calls. Record edge labels for lifecycle hooks and conditions.
5. **Write modules and externals:** bootstrap, router, HTTP client (token refresh, interceptors), PWA/service worker, browser events.
6. **Derive features** from what you mapped, link them with `implemented_by`, and categorise them.
7. **Add notes** collected along the way.
8. **Add presets**, adjusting `follow`/`include` to the layers you actually used.
9. **Validate** (below) and fix every error.
10. **Sanity-check** in the viewer: open each preset, open each page in the drill-down, and confirm each page's features and children look right. If a page lists features it doesn't have, an `implemented_by` edge points at something too generic; retarget it.

---

## 8. Validate

Save as `validate-graph.mjs` and run `node validate-graph.mjs app-graph.json`:

```js
import { readFileSync } from 'node:fs'

const g = JSON.parse(readFileSync(process.argv[2] ?? 'app-graph.json', 'utf8'))
const errors = []
const warn = []
const ids = new Set()

for (const n of g.nodes ?? []) {
	if (!n.id || !n.type || !n.label) errors.push(`node missing id/type/label: ${JSON.stringify(n).slice(0, 80)}`)
	if (ids.has(n.id)) errors.push(`duplicate id ${n.id}`)
	ids.add(n.id)
	if (g.types && !g.types[n.type]) errors.push(`${n.id}: type "${n.type}" not in types`)
	if (n.category && !g.categories?.[n.category]) errors.push(`${n.id}: category "${n.category}" not in categories`)
	if (n.type === 'feature' && g.categories && !n.category) warn.push(`${n.id}: feature without category`)
	if (!n.description && ['feature', 'screen'].includes(n.type)) warn.push(`${n.id}: no description`)
}

const degree = new Map()
for (const e of g.edges ?? []) {
	for (const end of [e.from, e.to]) {
		if (!ids.has(end)) errors.push(`edge ${e.from} -${e.type}-> ${e.to}: unknown node "${end}"`)
		degree.set(end, (degree.get(end) ?? 0) + 1)
	}
	if (g.edgeTypes && !g.edgeTypes[e.type]) errors.push(`edge ${e.from} -> ${e.to}: type "${e.type}" not in edgeTypes`)
}
for (const id of ids) if (!degree.get(id)) warn.push(`${id}: no relations (fine only if it's dead code with a note)`)

const presetIds = new Set()
for (const p of g.presets ?? []) {
	if (presetIds.has(p.id)) errors.push(`duplicate preset id ${p.id}`)
	presetIds.add(p.id)
	for (const id of p.roots?.ids ?? []) if (!ids.has(id)) errors.push(`preset ${p.id}: root "${id}" not found`)
	const typeLists = [p.roots?.types, p.include, p.showTypes, p.hideTypes, ...[].concat(p.attach ?? []).map((a) => a.types)]
	for (const t of typeLists.flat().filter(Boolean)) if (g.types && !g.types[t]) errors.push(`preset ${p.id}: unknown type "${t}"`)
	const edgeLists = [p.follow, p.showEdgeTypes, p.hideEdgeTypes, ...[].concat(p.attach ?? []).map((a) => a.edge)]
	for (const t of edgeLists.flat().filter(Boolean)) if (g.edgeTypes && !g.edgeTypes[t]) errors.push(`preset ${p.id}: unknown edge type "${t}"`)
}
if (g.defaultPreset && !presetIds.has(g.defaultPreset)) errors.push(`defaultPreset "${g.defaultPreset}" not in presets`)

console.log(`${ids.size} nodes, ${g.edges?.length ?? 0} edges, ${presetIds.size} presets`)
warn.forEach((w) => console.log('warn:', w))
errors.forEach((e) => console.log('ERROR:', e))
process.exit(errors.length ? 1 : 0)
```

Done means: no errors; warnings only for nodes you deliberately left unlinked (with a note saying why).

---

## 9. Other stacks

The layers map onto most stacks; keep the type keys so presets and the viewer work unchanged.

| Stack | `screen` | `component` | `store` / `action` | `endpoint` | `service` / `model` |
|---|---|---|---|---|---|
| React + Redux/RTK | route components | components | slices / thunks, RTK Query hooks | REST routes | — |
| Next.js | `app/**/page.tsx` | components | Zustand/context, server actions as `action` | route handlers, server actions | Prisma models as `model` |
| React Native / Flutter | navigator screens | widgets | providers / blocs | API client calls | — |
| Django / Rails | templates or SPA pages | partials | — | URL routes / controllers | views/services, ORM models |
| Backend-only API | — | — | — | routes / RPC / GraphQL ops | services, repositories, models; queues as `external` |
| CLI tool | commands as `screen` | sub-commands / prompts | config/state as `store` | — | modules, external services |

For GraphQL, make one `endpoint` per query/mutation (`api:query getExpenses`). For event-driven backends, add an `event` type between `service` and `model` with `publishes` / `consumes` edges, and add it to the relevant presets' `follow`.

---

## 10. Minimal example

```json
{
  "meta": { "name": "Todo — app graph", "description": "Features → UI → state → API → data." },
  "defaultPreset": "pages",
  "categories": { "core": { "label": "Managing todos", "color": "#f472b6", "description": "Create and finish todos." } },
  "presets": [
    { "id": "all", "label": "Everything", "description": "Every node and relation." },
    {
      "id": "pages", "label": "Pages", "mode": "groups", "description": "What each page shows and calls.",
      "roots": { "types": ["screen"] }, "follow": ["renders", "calls", "requests"], "depth": 4,
      "attach": { "label": "Features", "edge": "implemented_by", "types": ["feature"] }
    }
  ],
  "types": {
    "feature":  { "label": "Feature", "color": "#f472b6" },
    "screen":   { "label": "Screen", "color": "#60a5fa" },
    "component":{ "label": "Component", "color": "#a78bfa" },
    "action":   { "label": "Store action", "color": "#10b981" },
    "endpoint": { "label": "API endpoint", "color": "#fb923c" },
    "model":    { "label": "Model", "color": "#ef4444" }
  },
  "edgeTypes": {
    "implemented_by": { "label": "implemented by", "color": "#f472b6" },
    "renders":        { "label": "renders", "color": "#a78bfa" },
    "calls":          { "label": "calls action", "color": "#10b981" },
    "requests":       { "label": "HTTP request", "color": "#fb923c" },
    "queries":        { "label": "queries", "color": "#ef4444" }
  },
  "nodes": [
    { "id": "feature:add-todo", "type": "feature", "category": "core", "label": "Add todo", "description": "Type a title and press Enter." },
    { "id": "screen:home", "type": "screen", "label": "HomeView", "file": "src/views/Home.vue", "description": "The todo list with an input on top.", "data": { "path": "/" } },
    { "id": "comp:TodoInput", "type": "component", "label": "TodoInput", "file": "src/components/TodoInput.vue" },
    { "id": "action:todos.add", "type": "action", "label": "add", "file": "src/stores/todos.js" },
    { "id": "api:POST /todos", "type": "endpoint", "label": "POST /todos", "data": { "body": ["title"] } },
    { "id": "model:Todo", "type": "model", "label": "Todo", "data": { "fields": { "title": "String", "done": "Boolean" } } }
  ],
  "edges": [
    { "from": "feature:add-todo", "to": "comp:TodoInput", "type": "implemented_by" },
    { "from": "screen:home", "to": "comp:TodoInput", "type": "renders" },
    { "from": "comp:TodoInput", "to": "action:todos.add", "type": "calls", "label": "on Enter" },
    { "from": "action:todos.add", "to": "api:POST /todos", "type": "requests" },
    { "from": "api:POST /todos", "to": "model:Todo", "type": "queries" }
  ]
}
```

---

## Prompt template

Paste this to an AI coding agent working in the target repository, with this spec file attached:

```text
Read GRAPH-SPEC.md fully, then build an app graph for this repository following it exactly.

- Read the code; don't guess. Every node needs a real file (except features and externals), and every edge must be something you saw in the code.
- Use the layer order, id conventions and edge direction rules from the spec. Drop layers this project doesn't have.
- Derive 10–25 user-facing features, link each to its most specific implementers with implemented_by, and put them into 4–8 categories.
- Record concrete notes for bugs, dead code, unreachable UI and mismatches you notice while reading.
- Include the recommended presets, adapted to the layers you used. If there's an always-visible shell, add it as a root of "Pages".
- Write the result to docs/app-graph/app-graph.json, run the validator from section 8, and fix every error.
- Finish with a short summary: counts per type, the categories, and the list of notes.
```

Then copy `viewer.html` next to the generated `app-graph.json` and open it through a local server (`npx serve docs/app-graph`) or with **Open file…**.
