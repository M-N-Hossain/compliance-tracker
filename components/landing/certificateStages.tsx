import { formatDate } from "@/utils/date";
import type { ExampleRow } from "@/utils/landing";
import StatusBadge from "./statusBadge";

const stage = "text-muted mb-3 font-mono text-xs tracking-wider uppercase";
const mark = "bg-warn-soft rounded px-1";

function Arrow() {
  return (
    <span
      aria-hidden="true"
      className="text-brand flex rotate-90 items-center justify-center self-center text-3xl lg:rotate-0"
    >
      &rarr;
    </span>
  );
}

// A picture of the upload flow. Nothing here is a real form or a real model answer.
export default function CertificateStages({ certificate }: { certificate: ExampleRow }) {
  const expiry = certificate.expiryDate ? formatDate(certificate.expiryDate) : "";

  return (
    <figure
      id="stages"
      tabIndex={-1}
      className="mx-auto max-w-5xl scroll-mt-20 px-6 focus:outline-none"
    >
      <div className="grid gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <div>
          <p className={stage}>1. Your PDF</p>
          <div className="border-line rounded-sm border bg-white p-6 text-center shadow-lg">
            <p className="text-lg font-semibold tracking-wide uppercase">Certificate</p>
            <p className="mt-4">
              <span className={mark}>Food safety (HACCP)</span>
            </p>
            <p className="text-muted mt-4 text-sm">Issued to Example Bakery</p>
            <p className="mt-2 text-sm">
              Valid until <span className={mark}>{expiry}</span>
            </p>
          </div>
        </div>
        <Arrow />
        <div>
          <p className={stage}>2. You check it</p>
          <div className="border-brand rounded-xl border-2 bg-white p-5 text-sm">
            <p className="text-brand font-medium">Suggested by AI</p>
            <p className="text-muted mt-3">Type</p>
            <p className="border-field rounded-md border px-3 py-2">Food safety (HACCP)</p>
            <p className="text-muted mt-3">Expiry date</p>
            <p className="border-field rounded-md border px-3 py-2">{expiry}</p>
            <p className="bg-brand mt-4 rounded-md py-2.5 text-center font-medium text-white">
              Save
            </p>
          </div>
        </div>
        <Arrow />
        <div>
          <p className={stage}>3. It is on your list</p>
          <div className="border-line rounded-xl border bg-white p-5">
            <p className="font-medium">{certificate.name}</p>
            <p className="text-muted mt-1 mb-3 text-sm">{certificate.detail}</p>
            <StatusBadge status={certificate.status}>{certificate.badge}</StatusBadge>
          </div>
        </div>
      </div>
      <figcaption className="text-muted mt-4 text-sm">Example with made-up data</figcaption>
    </figure>
  );
}
