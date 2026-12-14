import type { Metadata } from "next";
import Link from "next/link";
import { SandboxEditor } from "@/components/sandbox/SandboxEditor";
import data from "@/data/data.json";
import styles from "./sandbox.module.css";

export const metadata: Metadata = {
  title: "Sandbox · Dynamic Page Renderer",
  description: "Edit the page JSON and see it rendered live.",
};

export default function SandboxPage() {
  return (
    <main id="main">
      <header className={styles.header}>
        <h1>Sandbox</h1>
        <p>
          Edit the JSON on the left and the page renders on the right. Everything runs in your browser: it never
          changes the real home page, and your draft is saved only on this device.
        </p>
        <p>
          New to the format? Read the <Link href="/docs">docs</Link> or the{" "}
          <Link href="/docs/blocks">block reference</Link>. Try changing a block&apos;s <code>type</code> to something
          that does not exist and watch what happens.
        </p>
      </header>
      <SandboxEditor defaultBlocks={data} />
    </main>
  );
}
