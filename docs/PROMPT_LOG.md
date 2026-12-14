# Prompt Log: Dynamic Page Renderer

**Candidate:** Jose Eduardo Rivera Carrera
**Tool used:** Claude Code (desktop)

## 1. Strategy

Before asking for code I fixed the shape of the solution:

- `data.json` mimics a CMS response: an array of `{ type, props }`.
- One `PageBuilder` maps `type -> component` through a **registry**, so adding a block is one line.
- The CMS payload is **untrusted**: it is typed `unknown` and validated, never assumed correct.
- I asked for one addition that the assignment does not mention: **filtering by type through `searchParams`**
  (`/?type=hero,pricing`), because it is the natural way to explore a block list.
- I flagged requirement **#3 (unknown component type)** as the part to be careful with: the test must prove the app
  survives, not just assert that a render call exists.

## 2. Prompt chain

| Step | My prompt (translated; original in Spanish) | What the AI did | What I did with it |
|------|---------------------------------------------|-----------------|--------------------|
| 01 | "Use the empty Next 16 project in the directory; first identify the directory." | Found two Next 16 projects, picked the untouched one (`next16-app`) and noted the other one has content. | Confirmed the choice. |
| 02 | Pasted the assignment + "it looks like a simple map render; a `searchParams` filter by type usually helps; be careful with point 3." | Read the project's `AGENTS.md` and the bundled Next 16 docs before coding. Found that the project has `cacheComponents: true`, so awaiting `searchParams` must happen inside `<Suspense>`, and that Vitest cannot render `async` Server Components. | Accepted. This drove two decisions: the page is not async and awaits inside `<Suspense>`, and `PageBuilder` is a synchronous component so it can be unit-tested. |
| 03 | (Part of 02) "careful with point 3" | Wrote 62 tests, including: unknown `slider` type, prototype keys (`constructor`, `__proto__`...), wrong case, malformed entries, non-array payloads, bad props, a block that throws, duplicate ids, `javascript:` links, HTML in text. | **Did not trust the tests until they could fail.** Mutation check below. |

### Mutation check of the "unknown type" tests

I broke the implementation on purpose and confirmed the suite catches it (then restored the code):

| Mutation | Result |
|----------|--------|
| `type in registry` instead of `Object.hasOwn` | 5 tests fail (all prototype keys) |
| Treat every type as known (no unknown handling) | 12 tests fail |
| Remove the error boundary | 1 test fails (a throwing block takes down siblings) |
| Restored code | 62 / 62 pass |

## 3. Glass box: the registry lookup

```ts
export function isKnownType(type: unknown): type is string {
  return typeof type === "string" && Object.hasOwn(registry, type);
}
```

A naive `registry[block.type]` looks right and passes the happy path, but `registry` is a plain object, so a CMS value of
`"constructor"` or `"toString"` resolves to a function on `Object.prototype`. React would then try to render it.
`Object.hasOwn` only accepts the registry's own keys. The `typeof` check first rejects non-strings
(`123`, `null`) so the function never indexes with a weird key.

`resolveBlocks()` is the pure step that uses it: it turns `unknown` into a list of `known | unknown` entries and cannot
throw whatever it receives. `PageBuilder` renders from that list, and each known block is wrapped in an error boundary
as a second line of defence if a component throws at render time.

## 4. Security and integrity check

| Concern | Where it is handled |
|---------|---------------------|
| Untrusted CMS payload | Validated in `resolveBlocks`; every block reads its props through `asString` / `asArray` / `isRecord` |
| Prototype-key lookup | `Object.hasOwn` (tested with 5 keys) |
| `javascript:` / `data:` URLs from the CMS | `safeHref` allows only http(s), mailto, `/path` and `#anchor` (tested) |
| HTML / script in CMS text | React escapes text; no `dangerouslySetInnerHTML` anywhere (tested with an `<img onerror>` payload) |
| URL input (`?type=`) | Trimmed, lower-cased, de-duplicated, capped at 10 values of up to 32 chars; only compared, never evaluated |
| One bad block blanks the page | Error boundary per block (tested) |
| Container | Multi-stage build, non-root user, read-only root FS, `cap_drop: ALL`, `no-new-privileges` |

Things the AI got wrong or I had to correct while building:

- First version of `data.json`-driven filtering did not account for `cacheComponents`; the docs required the `Suspense` structure.
- `vite-tsconfig-paths` printed a deprecation notice; replaced with Vite's native `resolve.tsconfigPaths`.

Known limits: props are validated defensively but not against a full schema (a Zod schema per block would be the next step);
`console.warn` for skipped blocks logs on every server render.

## 5. Iteration 2: Zod, navbar/footer and carousel

| Step | My prompt (translated) | What the AI did | What I did with it |
|------|------------------------|-----------------|--------------------|
| 04 | "Before starting: which improvements do you see and what can be expanded? Maybe more component types like carousels, contact forms, the navbar." | Listed improvements (Zod per block, typed contracts, async `getPage`, error pages, CI) and new components with trade-offs. Warned that implementing a `slider` would clash with the unknown-type example. | Chose items 1, 2 and 3 (Zod, navbar/footer, carousel). **Rejected the contact form** to keep scope and the video focused. |
| 05 | "ok, 1 2 and 3, 4 no" | Built the Zod contract and refactored the registry to `defineBlock(schema, Component)`. Named the new block `carousel` so `slider` stays the assignment's unsupported example and the unknown-type tests did not change meaning. | Accepted. |

Problems found while building, and how they were resolved:

1. **`z.unknown().transform()` made list keys required** (Zod 4): a block with no `items` key failed validation.
   Caught by the tests; fixed with `.optional()` in `lenientList`.
2. **Cap applied before filtering** (my first `lenientList` sliced the input *then* validated, so a bad item consumed a slot).
   My own test expected `[{n:1},{n:2}]` and caught it. It now validates until `max` valid items, scanning at most 100 entries.
3. **Misleading test**: "several unknown types" used `carousel`, which is now a real type; renamed to `gallery`.
4. **Sticky stacking**: the new sticky navbar overlapped the sticky filter bar; fixed with a shared `--nav-h` variable.
5. **JSX typo in the first Navbar draft** (`<nav>` never closed) caught by the typechecker before running anything.

Mutation checks added in this iteration (each makes the suite fail, then code restored):

| Mutation | Tests that fail |
|----------|-----------------|
| Skip Zod validation (accept any props) | 7 |
| Do not sanitise hrefs in the schema | 4 |
| Carousel clamps instead of wrapping | 2 |

Updated security notes: CMS `theme` is an enum (no injected classes), all hrefs (including navbar/footer) go through
`safeHref` inside the schema, external footer links get `rel="noopener noreferrer"`, string lengths and list sizes are capped,
and an invalid `site.json` degrades to an empty shell instead of crashing the layout.

## 6. Iteration 3: `video` block

| Step | My prompt (translated) | What the AI did | What I did with it |
|------|------------------------|-----------------|--------------------|
| 06 | "Can you add a type for video? It can be wrapped in a gradient card, I really like the red-to-orange gradient you used in the slider. Props: title, video and description, and maybe social media buttons." | Added a `video` block (red-to-orange gradient card, 16:9 frame, social pills), a Zod schema and a URL parser. Reused the carousel's rose gradient. | Accepted. The security design was the part I reviewed. |

The risky input here is the **video URL**: put raw into an `<iframe src>` it lets the CMS embed any site. Design decisions:

- The CMS value is only a *link*. `parseVideoUrl` allow-lists YouTube/Vimeo (https) and plain media files, and **rebuilds** the embed URL
  from a validated id (`youtube-nocookie.com`, `player.vimeo.com`). CMS query params (`autoplay=1`...) are not passed through.
- Rejected on purpose (all in `tests/video.test.ts`): `http:`, `javascript:`, `data:`, `youtube.com.evil.example`,
  `evil.example/youtube.com/...`, `https://youtube.com@evil.example`, ids with quotes, protocol-relative files, `.mp4` only in the query string.
- The iframe is `sandbox`ed without top navigation, popups, forms or modals, `loading="lazy"`, strict referrer policy.
- Social buttons: https only and the host must belong to the declared platform (`x` -> `x.com`/`twitter.com`).
  Invalid buttons are dropped, valid ones kept (lenient list, max 6).
- A bad video URL makes the **whole block invalid** (it is skipped, siblings render) because a video card without a video is meaningless.

Mutation checks: loosening the host check (`includes("youtube.com")`) fails the look-alike test; not checking social hosts fails 5;
adding `allow-top-navigation` to the sandbox fails the sandbox test; letting CMS params through fails 9.

## 7. Iteration 4: sandbox and in-site docs

| Step | My prompt (translated) | What the AI did | What I did with it |
|------|------------------------|-----------------|--------------------|
| 07 | "What would it take to add a sandbox section to edit the JSON, maybe even add more elements of the same type, in a separate section reachable from the navbar?" | Laid out three levels (A: textarea + preview, B: structured editing + persistence, C: server-side saving) with risks of each. | Chose **level B** and asked for a `/docs` section "so anyone can understand the documentation". |

Design decisions:

- **Same pipeline as production.** The sandbox preview is the real `<PageBuilder>`; the editor text is untrusted input, so every Zod rule, URL allow-list and error boundary applies. Nothing is saved on a server, so there is no write-side attack surface.
- **Pure logic first.** Parsing, limits, add/duplicate/move/remove and storage live in `src/lib/sandbox.ts` and are tested without a DOM. Operations never mutate their input and keep ids unique.
- **Failure behaviour.** Invalid JSON never blanks the preview (last valid version stays) and never reaches `localStorage`; corrupt or oversized saved data and blocked storage are ignored. Prototype-pollution keys (`__proto__`) in pasted JSON do not pollute `Object.prototype`.
- **Self-documenting registry.** `defineBlock(schema, component, meta)` now requires a `meta` (label, summary, field docs, valid example). `/docs/blocks` and the sandbox's "Add block" templates are generated from it, and tests check that documented props equal the schema's keys, documented-required props are really required, and every example renders as a known block.
- **Skipped blocks are visible in the sandbox** (`forceVisible`) even in a production build, because authors need the feedback; visitors of the real page still see nothing. `silent` stops the preview from spamming the console on each keystroke.

Mutation checks: removing the known-type guard in `addBlock` fails 1 test; removing the "top level must be an array" check fails 6; replacing the preview with an empty one on invalid JSON fails 3; leaving the controls enabled while invalid fails 1.
