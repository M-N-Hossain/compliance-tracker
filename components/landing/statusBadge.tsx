import type { ComplianceStatus } from "@/utils/status";

const STYLE: Record<ComplianceStatus, string> = {
  EXPIRED: "bg-bad-soft text-bad",
  MISSING: "bg-canvas text-body",
  EXPIRING_SOON: "bg-warn-soft text-warn",
  COVERED: "bg-ok-soft text-ok",
};

export default function StatusBadge({
  status,
  children,
}: {
  status: ComplianceStatus;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-sm font-medium whitespace-nowrap ${STYLE[status]}`}
    >
      {children}
    </span>
  );
}
