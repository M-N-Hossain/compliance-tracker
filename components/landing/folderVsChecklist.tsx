import type { ExampleRow } from "@/utils/landing";
import StatusBadge from "./statusBadge";

const LOOSE_FILES = [
  { name: "scan_0042.pdf", tilt: "-rotate-3" },
  { name: "certificate FINAL (2).pdf", tilt: "rotate-2 ml-8" },
  { name: "haccp_old.pdf", tilt: "-rotate-1 ml-3" },
  { name: "inspection.pdf", tilt: "rotate-3 ml-12" },
];

export default function FolderVsChecklist({ rows }: { rows: ExampleRow[] }) {
  return (
    <section
      id="why-it-matters"
      tabIndex={-1}
      className="mx-auto grid max-w-5xl scroll-mt-20 gap-4 px-6 py-20 focus:outline-none md:grid-cols-2"
    >
      <div className="border-field rounded-2xl border border-dashed p-6">
        <h2 className="text-2xl font-semibold">A folder of files</h2>
        <p className="text-muted mt-1">Which one is current? What is not there at all?</p>
        <ul className="mt-6 space-y-3">
          {LOOSE_FILES.map((file) => (
            <li
              key={file.name}
              className={`border-line text-muted w-fit rounded-md border bg-white px-4 py-3 font-mono text-sm shadow-sm ${file.tilt}`}
            >
              {file.name}
            </li>
          ))}
        </ul>
      </div>
      <figure className="border-brand-line bg-brand-soft rounded-2xl border p-6">
        <h2 className="text-2xl font-semibold">A checklist</h2>
        <p className="text-body mt-1">What needs attention is on top.</p>
        <ul className="mt-6 space-y-2">
          {rows.map((row) => (
            <li
              key={row.name}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-4 py-3"
            >
              <p className="flex-[1_1_180px] text-sm font-medium">{row.name}</p>
              <StatusBadge status={row.status}>{row.badge}</StatusBadge>
            </li>
          ))}
        </ul>
        <figcaption className="text-body mt-4 text-sm">Example with made-up data</figcaption>
      </figure>
    </section>
  );
}
