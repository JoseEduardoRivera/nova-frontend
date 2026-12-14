import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock, Inline } from "@/components/docs/CodeBlock";
import styles from "@/components/docs/docs.module.css";
import { PageBuilder } from "@/components/PageBuilder";
import { registry } from "@/components/registry";

export const metadata: Metadata = {
  title: "Block reference · Dynamic Page Renderer",
  description: "Every block type, its props and a live example.",
};

export default function BlockReference() {
  return (
    <>
      <h1>Block reference</h1>
      <p className="lead">
        Every block type, the props it accepts and a live example. This page is generated from the same definitions the
        renderer uses, so it cannot drift from what actually works.
      </p>
      <p>
        <strong>Reading the tables:</strong> “max N” is a length limit; text longer than that makes the block invalid
        (for lists, extra items are ignored). A <em>link</em> is a normal address; see{" "}
        <Link href="/docs/safety#links">Links</Link> for what is allowed.
      </p>

      {Object.entries(registry).map(([type, def]) => {
        const json = JSON.stringify({ type, props: def.meta.example }, null, 2);
        return (
          <section key={type} id={type} className={styles.block}>
            <h2>
              {def.meta.label} <code>{type}</code>
            </h2>
            <p>{def.meta.summary}</p>

            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Prop</th>
                  <th scope="col">Value</th>
                  <th scope="col">Required</th>
                  <th scope="col">What it does</th>
                </tr>
              </thead>
              <tbody>
                {def.meta.fields.map((field) => (
                  <tr key={field.name}>
                    <th scope="row">
                      <code>{field.name}</code>
                    </th>
                    <td>{field.type}</td>
                    <td>{field.required ? "Yes" : "No"}</td>
                    <td>
                      <Inline text={field.description} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <CodeBlock label="Example" code={json} />

            <p className={styles.previewLabel}>Result</p>
            <div className={styles.preview}>
              <PageBuilder blocks={[{ type, props: def.meta.example }]} silent />
            </div>
          </section>
        );
      })}
    </>
  );
}
