import Link from "next/link";
import { Suspense } from "react";
import { FilterBar } from "@/components/FilterBar";
import { PageBuilder } from "@/components/PageBuilder";
import data from "@/data/data.json";
import { filterBlocks, listTypes, parseTypeParam } from "@/lib/filter";
import { resolveBlocks } from "@/lib/resolveBlocks";
import styles from "./page.module.css";

// Not async on purpose: with Cache Components, awaiting `searchParams` (runtime data) happens
// inside <Suspense> so the shell can still be prerendered.
export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<p className={styles.loading}>Loading page…</p>}>
      <PageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PageContent({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const { type } = await searchParams;
  const selected = parseTypeParam(type);

  const visible = filterBlocks(data, selected);
  const resolved = resolveBlocks(visible);
  const skipped = resolved.filter((b) => b.kind === "unknown");

  return (
    <>
      <FilterBar available={listTypes(data).filter((t) => resolveBlocks([{ type: t }])[0]?.kind === "known")} selected={selected} />
      <main>
        {visible.length === 0 ? (
          <section className={styles.empty}>
            <h2>No blocks match “{selected.join(", ")}”</h2>
            <p>Try another type or clear the filter.</p>
            <Link href="/">Clear filter</Link>
          </section>
        ) : (
          <PageBuilder blocks={visible} />
        )}
      </main>
      <footer className={styles.footer} data-testid="render-summary">
        Rendered {resolved.length - skipped.length} of {resolved.length} blocks
        {skipped.length > 0 && (
          <>
            {" "}
            · skipped: {skipped.map((b) => (b.kind === "unknown" ? (b.type ?? "invalid") : "")).join(", ")} (no component)
          </>
        )}
      </footer>
    </>
  );
}
