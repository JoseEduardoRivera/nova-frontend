import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { registry } from "@/components/registry";

export const metadata: Metadata = {
  title: "Docs · Dynamic Page Renderer",
  description: "How the JSON page builder works and how to use it.",
};

const minimal = `[
  {
    "type": "hero",
    "props": { "title": "Hello" }
  },
  {
    "type": "cta",
    "props": { "title": "Ready?", "buttonLabel": "Go", "href": "/" }
  }
]`;

const blockAnatomy = `{
  "id": "hero-main",
  "type": "hero",
  "props": { "title": "..." }
}`;

export default function DocsHome() {
  const types = Object.entries(registry);
  return (
    <>
      <h1>Getting started</h1>
      <p className="lead">
        This site builds a page from a list of <strong>blocks</strong> written as JSON. Nobody edits the page code:
        you describe the page as data, and one component draws it.
      </p>

      <h2 id="how-it-works">How it works</h2>
      <ol>
        <li>
          <strong>A JSON list describes the page.</strong> Each item is one block: a hero, a video, a pricing table…
        </li>
        <li>
          <strong>The type picks the component.</strong> <code>&quot;type&quot;: &quot;hero&quot;</code> is drawn by the
          Hero component.
        </li>
        <li>
          <strong>The content is checked first.</strong> Every block&apos;s <code>props</code> go through a validation
          step. Wrong or missing data is cleaned or the block is skipped.
        </li>
        <li>
          <strong>Nothing breaks the page.</strong> A block with a type we don&apos;t have, or with bad data, is skipped
          and the rest of the page still renders. See <Link href="/docs/safety">Errors &amp; safety</Link>.
        </li>
      </ol>

      <h2 id="first-page">Your first page</h2>
      <p>The smallest page is a list with one or two blocks:</p>
      <CodeBlock label="page.json" code={minimal} />
      <p>
        Want to see it? Open the <Link href="/sandbox">sandbox</Link>, paste this in, and the page appears next to
        it.
      </p>

      <h2 id="anatomy">Anatomy of a block</h2>
      <CodeBlock code={blockAnatomy} />
      <ul>
        <li>
          <code>type</code> (required): which component draws the block.
        </li>
        <li>
          <code>props</code>: the block&apos;s content. What goes inside depends on the type: see the{" "}
          <Link href="/docs/blocks">block reference</Link>.
        </li>
        <li>
          <code>id</code> (optional): any text that tells blocks apart.
        </li>
      </ul>

      <h2 id="types">Available block types</h2>
      <ul>
        {types.map(([type, def]) => (
          <li key={type}>
            <Link href={`/docs/blocks#${type}`}>
              <code>{type}</code>
            </Link>{" "}
            — {def.meta.summary}
          </li>
        ))}
      </ul>

      <h2 id="filtering">Filtering the home page by type</h2>
      <p>
        The home page can show only some block types by adding <code>?type=</code> to the address. This is useful to
        look at one block on its own.
      </p>
      <ul>
        <li>
          <Link href="/?type=hero">
            <code>/?type=hero</code>
          </Link>{" "}
          — only heroes
        </li>
        <li>
          <Link href="/?type=hero,pricing">
            <code>/?type=hero,pricing</code>
          </Link>{" "}
          — several types, separated by commas
        </li>
        <li>
          <Link href="/?type=hero&type=pricing">
            <code>/?type=hero&amp;type=pricing</code>
          </Link>{" "}
          — the same, repeating the parameter
        </li>
      </ul>
      <p>The chips under the navigation bar build these addresses for you.</p>

      <h2 id="navigation">Navigation bar and footer</h2>
      <p>
        The navigation bar and footer are not blocks. They come from a separate file, <code>site.json</code>, so
        filtering the blocks never hides your navigation.
      </p>

      <h2 id="sandbox">Playing in the sandbox</h2>
      <p>
        The <Link href="/sandbox">sandbox</Link> is an editor with a live preview:
      </p>
      <ul>
        <li>Type in the JSON box and the page updates a moment later.</li>
        <li>
          If the JSON is broken, you see the line and column, and the preview keeps showing the last good version.
        </li>
        <li>
          <strong>Add block</strong> inserts a ready-made example of any type. Each block in the list can be moved,
          duplicated or removed.
        </li>
        <li>
          Your draft is saved in your browser only. <strong>Download</strong> and <strong>Upload</strong> move it as a{" "}
          <code>.json</code> file. The sandbox never changes the real home page.
        </li>
      </ul>

      <h2 id="new-block">For developers: adding a new block type</h2>
      <ol>
        <li>
          Write a schema in <code>src/lib/schemas.ts</code> (what props are allowed, and their limits).
        </li>
        <li>
          Write the component in <code>src/components/blocks/</code>. Its props are the schema&apos;s output.
        </li>
        <li>
          Describe it in <code>src/lib/blockMeta.ts</code>: label, summary, field docs and a valid example.
        </li>
        <li>
          Add one line to <code>src/components/registry.ts</code>:{" "}
          <code>quote: defineBlock(quoteSchema, Quote, quoteMeta)</code>.
        </li>
      </ol>
      <p>
        That is all: the type now renders, appears in this documentation and in the sandbox&apos;s “Add block” list.
        Tests check that every example is valid and that the documented fields match the schema.
      </p>
    </>
  );
}
