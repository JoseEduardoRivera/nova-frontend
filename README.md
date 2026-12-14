# Dynamic Page Renderer (Next.js 16 / React 19)

A mock **headless-CMS page builder**. `src/data/data.json` describes a page as an array of blocks
(`{ type, props }`); a single `PageBuilder` component maps each `type` to a React component.

- Unknown or malformed blocks **never crash the page** (assignment requirement #3).
- Blocks can be filtered by type with the URL: `/?type=hero`, `/?type=hero,pricing` or `/?type=hero&type=pricing`.

## Run

```bash
# Docker (host port 3001)
docker compose up -d --build
open http://localhost:3001

# Local
npm install
npm run dev      # http://localhost:3000
npm test         # 239 tests
npm run typecheck && npm run lint && npm run build
```

## How it works

```
data.json ──► page.tsx (async, reads ?type= inside <Suspense>)
                │  parseTypeParam → filterBlocks
                ▼
          <PageBuilder blocks=unknown>        (synchronous, unit-testable)
                │  resolveBlocks()  pure: classifies every entry
                ├─ known    → <BlockBoundary><registry[type] {...props}/></BlockBoundary>
                └─ unknown  → <UnknownBlock/>  (dashed note in dev, nothing in production) + console.warn
```

| File | Role |
|------|------|
| `src/components/PageBuilder.tsx` | Renders the block list; never throws |
| `src/components/registry.ts` | `type -> component` map. Adding a block = adding one line |
| `src/lib/resolveBlocks.ts` | Pure validation/classification of the CMS payload |
| `src/components/BlockBoundary.tsx` | Error boundary: one crashing block cannot blank the page |
| `src/lib/filter.ts` | `searchParams` parsing, filtering, chip URLs |
| `src/components/FilterBar.tsx` | Server component; chips are plain links (works without JS) |
| `src/lib/schemas.ts` | **Zod schema per block** + site config. Validates, trims, caps lengths and sanitises URLs |
| `src/components/blocks/Carousel.tsx` | Accessible carousel (the only client block besides the navbar) |
| `src/components/blocks/VideoBlock.tsx`, `src/lib/video.ts` | Video card (red-orange gradient) with social buttons; URL parsing/allow-list |
| `src/components/Navbar.tsx`, `Footer.tsx` | Driven by `src/data/site.json` (global config, not a block) |
| `src/lib/blockMeta.ts` | Docs + a valid example per block. Feeds `/docs`, the sandbox "Add block" templates and drift tests |
| `src/app/sandbox/`, `src/components/sandbox/SandboxEditor.tsx`, `src/lib/sandbox.ts` | **Sandbox** (`/sandbox`): JSON editor with live preview; pure logic (parse, limits, add/duplicate/move/remove, storage) is in `sandbox.ts` |
| `src/app/docs/` | **Docs** (`/docs`, `/docs/blocks`, `/docs/safety`): block reference is generated from the registry |
| `src/lib/blocks.ts` | Type guards + `safeHref` (blocks `javascript:` URLs from the CMS) |

### Design decisions

- **`PageBuilder` is synchronous.** Next's docs say Vitest cannot render `async` Server Components, so the
  async part (awaiting `searchParams`) lives in the page and the builder stays unit-testable.
- **Cache Components is on** (`cacheComponents: true`). `searchParams` is runtime data, so it is awaited
  inside `<Suspense>`: the shell is prerendered and the filtered content streams in (route shows as *Partial Prerender*).
- **The CMS payload is `unknown`**, not a trusted type. It is validated before use.
- **`Object.hasOwn(registry, type)`**, not `registry[type]`: a CMS value like `"constructor"` must not resolve to
  something on `Object.prototype`.
- **No raw HTML**: text is rendered by React (escaped), links go through `safeHref`.
- **Zod at the boundary.** Each registry entry is `defineBlock(schema, Component)`: TypeScript checks that the
  component's props match the schema's *output*. Scalars are strict (a bad block is skipped and logged with field
  names only, never values); lists are lenient (invalid items are dropped, valid ones kept, size capped).
- **Closed vocabularies instead of CMS-supplied styles.** The carousel `theme` is an enum (`indigo | rose | emerald`);
  unknown values fall back to `indigo`. The CMS can never inject a class name or inline style.
- **Navbar/footer are site config, not blocks**, so filtering the blocks (`?type=hero`) never hides the navigation.
- **The `video` block never trusts the URL.** `parseVideoUrl` accepts only https YouTube/Vimeo links (the embed URL is rebuilt
  from a validated id on `youtube-nocookie.com` / `player.vimeo.com`, CMS query params are dropped) or plain
  `.mp4/.webm/.ogg` files; look-alike hosts, `user@host` tricks, `http:`, `javascript:` and `data:` are rejected, and a
  bad URL invalidates the block. The iframe is sandboxed (no top navigation, popups, forms or modals).
- **Social buttons must match their platform**: an `x` button can only point at `x.com`/`twitter.com`, so a "YouTube"
  button can't lead to a look-alike domain. Links that fail are dropped, valid ones kept.
- **Carousel has no autoplay** (moving content is an accessibility problem) and follows the WAI-ARIA carousel pattern.
- `slider` is kept as the *unsupported* example on purpose (it is the one used in the assignment); the real block is `carousel`.

## Sandbox and docs

- **`/sandbox`** edits a copy of the page JSON in the browser (it never touches the real home page; nothing is sent to a server).
  Invalid JSON keeps the last valid preview and reports line/column; structure buttons (add, duplicate, move, remove) are disabled
  while the JSON is invalid; skipped blocks are listed with the reason and shown as a placeholder even in production.
  Limits: 50 blocks, 100,000 characters (also for uploaded files). The draft is saved in `localStorage` (only valid JSON, corrupt data ignored); Reset restores `data.json`; Download/Upload `.json`.
- **`/docs`** explains the format to non-developers. The block reference is generated from the same registry the renderer uses,
  and tests fail if a documented prop does not match its schema or an example stops being valid.

## Tests (the AI twist)

`tests/PageBuilder.test.tsx` covers the unknown-type requirement and its edge cases:

- JSON asks for a `slider` that has no component -> no throw, neighbours still render in order,
  placeholder + `console.warn`, nothing visible in production.
- Prototype keys (`constructor`, `__proto__`, `toString`...) and wrong case (`Hero`).
- Malformed entries (`null`, numbers, empty/numeric `type`), non-array payloads, bad `props`.
- A block that throws while rendering is isolated by the error boundary.
- `javascript:` links neutralised, HTML in text not injected.
- Invalid props (Zod): block skipped with a placeholder, siblings untouched, warning lists field names only.

Other suites: sandbox logic (`tests/sandbox.test.ts`), sandbox UI (`tests/SandboxEditor.test.tsx`), docs and doc/schema drift (`tests/docs.test.tsx`), video URL parsing and iframe hardening (`tests/video.test.ts`, `tests/VideoBlock.test.tsx`), schemas (`tests/schemas.test.ts`), carousel behaviour and keyboard (`tests/Carousel.test.tsx`),
navbar/footer and site-config fallback (`tests/Navbar.test.tsx`), filter and `searchParams` parsing (`tests/filter.test.ts`).

The tests were **mutation-checked**: breaking the unknown-type guard, using `type in registry`, removing the
error boundary, skipping Zod validation, not sanitising hrefs, breaking the carousel wrap-around, loosening the video host check or the iframe sandbox each makes the
suite fail (see `docs/PROMPT_LOG.md`).
