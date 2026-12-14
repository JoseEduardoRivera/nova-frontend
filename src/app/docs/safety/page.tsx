import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/CodeBlock";
import styles from "@/components/docs/docs.module.css";

export const metadata: Metadata = {
  title: "Errors & safety · Dynamic Page Renderer",
  description: "What happens when the JSON is wrong, and how the renderer protects the page.",
};

const unknownExample = `[
  { "type": "hero", "props": { "title": "Still renders" } },
  { "type": "slider", "props": { } }
]`;

const warningExample = `[PageBuilder] skipped block: unsupported-type - slider (no component)
[PageBuilder] skipped block: invalid-props - hero (invalid props: title)`;

export default function Safety() {
  return (
    <>
      <h1>Errors &amp; safety</h1>
      <p className="lead">
        The JSON that describes a page can come from people who are not developers, or from another system. So the
        renderer assumes it can be wrong and makes sure that a mistake never takes the whole page down.
      </p>

      <h2 id="when-wrong">What happens when something is wrong</h2>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Situation</th>
            <th scope="col">Result</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">
              The <code>type</code> does not exist (for example <code>slider</code>)
            </th>
            <td>That block is skipped. All the other blocks render normally.</td>
          </tr>
          <tr>
            <th scope="row">A required prop is missing or has the wrong kind of value</th>
            <td>That block is skipped. The warning names the field, never its value.</td>
          </tr>
          <tr>
            <th scope="row">One item inside a list is wrong (a bad plan, slide or quote)</th>
            <td>Only that item is dropped. The valid ones stay.</td>
          </tr>
          <tr>
            <th scope="row">A text is longer than its limit</th>
            <td>The block is skipped (for lists, the extra items are ignored).</td>
          </tr>
          <tr>
            <th scope="row">An entry is not even a block (<code>null</code>, a number, no <code>type</code>)</th>
            <td>It is skipped.</td>
          </tr>
          <tr>
            <th scope="row">The whole JSON is not a list</th>
            <td>The page shows nothing instead of crashing. The sandbox tells you what is wrong.</td>
          </tr>
          <tr>
            <th scope="row">A block crashes while drawing</th>
            <td>Only that block disappears; its neighbours are untouched.</td>
          </tr>
        </tbody>
      </table>
      <p>
        For example, this list still renders the hero, and the <code>slider</code> is skipped:
      </p>
      <CodeBlock code={unknownExample} />

      <h2 id="seeing-skips">How you notice a skipped block</h2>
      <ul>
        <li>
          In <strong>development</strong> and in the <Link href="/sandbox">sandbox</Link>, a dashed note appears where the
          block would be.
        </li>
        <li>
          On the <strong>live site</strong>, visitors see nothing. The footer line of the home page says how many blocks
          were skipped, and why.
        </li>
        <li>The server log has one line per skipped block:</li>
      </ul>
      <CodeBlock code={warningExample} />

      <h2 id="links">Links</h2>
      <p>
        Any link in the JSON (buttons, the navigation bar, the footer) is checked before use. Allowed: addresses that
        start with <code>https://</code> or <code>http://</code>, <code>mailto:</code> links, paths on this site such as{" "}
        <code>/pricing</code>, and anchors such as <code>#top</code>. Anything else, including{" "}
        <code>javascript:</code> and <code>data:</code> addresses, is replaced by <code>#</code>, which does nothing.
      </p>

      <h2 id="video">Videos</h2>
      <p>
        A video block only needs a link. The page never inserts that link as it is: it recognises it and builds the
        embed address itself.
      </p>
      <ul>
        <li>Accepted: https YouTube and Vimeo links, and direct <code>.mp4</code>, <code>.webm</code>, <code>.ogg</code> files.</li>
        <li>
          Rejected: <code>http://</code> links, look-alike domains such as <code>youtube.com.evil.example</code>, links
          with hidden credentials, and any other website. A rejected video makes the whole block invalid.
        </li>
        <li>The player runs in a sandbox: it cannot navigate the page, open popups or submit forms.</li>
        <li>
          Social buttons must be https and their domain must match their platform, so a “YouTube” button cannot point
          somewhere else.
        </li>
      </ul>

      <h2 id="limits">Limits and closed choices</h2>
      <ul>
        <li>Texts and lists have maximum sizes (shown in the <Link href="/docs/blocks">block reference</Link>).</li>
        <li>
          Anything visual that the content can choose is a fixed list. For example a carousel slide&apos;s{" "}
          <code>theme</code> is <code>indigo</code>, <code>rose</code> or <code>emerald</code>; any other value becomes{" "}
          <code>indigo</code>. The content cannot add CSS classes or styles.
        </li>
        <li>
          Text is always drawn as text: HTML written inside a title or description is shown literally, never executed.
        </li>
        <li>
          Type names are matched exactly and only against the real list, so special names such as{" "}
          <code>constructor</code> or <code>__proto__</code> are treated as unknown.
        </li>
        <li>
          The sandbox accepts up to 50 blocks and 100,000 characters, so a huge paste cannot freeze your browser.
        </li>
      </ul>
    </>
  );
}
