import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import { visibleTemplates } from "@/utils/category";
import { formatDate } from "@/utils/date";
import { initialMatchValue, NOT_DECIDED } from "@/utils/match";
import { getStatus } from "@/utils/status";
import UploadForm from "@/components/uploadForm";
import ConfirmForm from "@/components/confirmForm";

// The filter chips are links with ?filter=..., so the server does the filtering
// and nothing needs client code. Anything unknown falls back to showing everything.
type Filter = "all" | "unconfirmed" | "expiring";

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter: filterParam } = await searchParams;
  const filter: Filter =
    filterParam === "unconfirmed" || filterParam === "expiring" ? filterParam : "all";

  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.emailVerifiedAt) redirect("/verify-email");

  const company = user.company;
  if (!company || !company.category) redirect("/company/setup");

  // Company's checklist items for dropdown's choices.
  const templateOptions = await prisma.requirementTemplate.findMany({
    where: visibleTemplates(company.category, company.id),
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  // Every document of THIS company, newest first.
  const rows = await prisma.document.findMany({
    where: { companyId: company.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      extractedType: true,
      createdAt: true,
      expiryDate: true,
      requirementTemplateId: true,
      pendingRequirement: { select: { status: true } },
    },
  });

  // Work out each row's dropdown value and deadline state once.
  const now = new Date();
  const documents = rows.map((doc) => {
    const value = initialMatchValue({
      requirementTemplateId: doc.requirementTemplateId,
      hasPendingRequest: doc.pendingRequirement !== null,
    });
    // Only a confirmed row with a date has a deadline worth warning about.
    const deadline =
      value !== NOT_DECIDED && doc.expiryDate ? getStatus(true, doc.expiryDate, now).status : null;
    return { ...doc, value, deadline };
  });

  // Undecided documents first (they need action), the rest after.
  const sorted = [
    ...documents.filter((d) => d.value === NOT_DECIDED),
    ...documents.filter((d) => d.value !== NOT_DECIDED),
  ];
  const notConfirmed = documents.filter((d) => d.value === NOT_DECIDED).length;
  const expiringCount = documents.filter(
    (d) => d.deadline === "EXPIRING_SOON" || d.deadline === "EXPIRED",
  ).length;

  const shown = sorted.filter((d) =>
    filter === "unconfirmed"
      ? d.value === NOT_DECIDED
      : filter === "expiring"
        ? d.deadline === "EXPIRING_SOON" || d.deadline === "EXPIRED"
        : true,
  );

  const chips: { key: Filter; label: string; count: number; href: string }[] = [
    { key: "all", label: "All", count: documents.length, href: "/documents" },
    {
      key: "unconfirmed",
      label: "Not confirmed",
      count: notConfirmed,
      href: "/documents?filter=unconfirmed",
    },
    {
      key: "expiring",
      label: "Expiring or expired",
      count: expiringCount,
      href: "/documents?filter=expiring",
    },
  ];

  return (
    <>
      {/* The header's green continues into the hero, like the login page's left panel. */}
      <section className="bg-brand pt-3 pb-20 text-white">
        {/* md:pl-52 starts the text just after the logo word in the header (48px + its width). */}
        <div className="px-6 md:pr-12 md:pl-52">
          <h1 className="text-3xl font-semibold">Documents</h1>
          <p className="text-brand-soft mt-2 max-w-xl">
            Upload a certificate, then check the details and confirm them. Nothing counts until you
            save.
          </p>
        </div>
      </section>

      <main className="text-ink mx-auto -mt-12 flex max-w-5xl flex-col gap-6 px-6 pb-16">
        {/* The card needs to know when its document stops being undecided. */}
        <UploadForm
          templates={templateOptions}
          confirmedIds={documents.filter((d) => d.value !== NOT_DECIDED).map((d) => d.id)}
        />

        <section className="border-line overflow-hidden rounded-xl border bg-white">
          <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b px-5 pt-5 pb-3.5">
            <h2 className="text-lg font-semibold">Your documents</h2>
            <nav aria-label="Filter documents" className="flex flex-wrap gap-2">
              {chips.map((c) => (
                <Link
                  key={c.key}
                  href={c.href}
                  aria-current={filter === c.key ? "page" : undefined}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${
                    filter === c.key ? "bg-brand text-white" : "bg-canvas text-body hover:bg-line"
                  }`}
                >
                  {c.label} {c.count}
                </Link>
              ))}
            </nav>
          </div>

          {documents.length === 0 ? (
            <p className="text-muted px-5 py-6 text-sm">No documents uploaded yet.</p>
          ) : shown.length === 0 ? (
            <p className="text-muted px-5 py-6 text-sm">No documents match this filter.</p>
          ) : (
            <ul>
              {shown.map((doc) => {
                // An empty type no longer means the AI failed: it may just not be confirmed yet.
                const name = doc.extractedType ?? "Unnamed document";
                const pending = doc.pendingRequirement?.status;
                const undecided = doc.value === NOT_DECIDED;
                // The linked item's name, for the read-only "Covers" line.
                const covers = templateOptions.find(
                  (t) => t.id === doc.requirementTemplateId,
                )?.name;
                // The first 10 characters are the UTC date, so no time zone can shift it by a day.
                const date = doc.expiryDate ? doc.expiryDate.toISOString().slice(0, 10) : "";

                return (
                  <li
                    key={doc.id}
                    className={`border-line/60 flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 last:border-b-0 ${
                      undecided ? "bg-warn-faint" : ""
                    }`}
                  >
                    <div className="flex flex-[1_1_280px] items-start gap-3.5">
                      <span
                        aria-hidden="true"
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                          undecided ? "bg-warn-soft text-warn" : "bg-brand-soft text-brand"
                        }`}
                      >
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                          <path d="M14 3v5h5" />
                        </svg>
                      </span>
                      <div>
                        <p className="flex flex-wrap items-center gap-2 font-medium">
                          <span>{name}</span>
                          {doc.deadline === "EXPIRED" && (
                            <span className="bg-bad-soft text-bad rounded-full px-2.5 py-0.5 text-xs font-semibold">
                              Expired
                            </span>
                          )}
                          {doc.deadline === "EXPIRING_SOON" && (
                            <span className="bg-warn-soft text-warn rounded-full px-2.5 py-0.5 text-xs font-semibold">
                              Expiring soon
                            </span>
                          )}
                          {doc.deadline === "COVERED" && (
                            <span className="bg-ok-soft text-ok rounded-full px-2.5 py-0.5 text-xs font-semibold">
                              Valid
                            </span>
                          )}
                        </p>
                        <p className="text-muted text-sm">
                          Uploaded {formatDate(doc.createdAt)}
                          {/* Only a confirmed row has an expiry answer worth stating. */}
                          {!undecided &&
                            ` · ${doc.expiryDate ? `Expires ${formatDate(doc.expiryDate)}` : "No expiry date"}`}
                        </p>

                        {/* One status line, only when there's something to say */}
                        {undecided && (
                          <p className="text-warn mt-1 text-sm font-medium">Not confirmed yet</p>
                        )}
                        {covers && <p className="text-muted mt-1 text-sm">Covers: {covers}</p>}
                        {!undecided &&
                          doc.requirementTemplateId === null &&
                          pending === "PENDING_REVIEW" && (
                            <p className="text-warn mt-1 text-sm font-medium">
                              Waiting for admin review
                            </p>
                          )}
                        {!undecided &&
                          doc.requirementTemplateId === null &&
                          pending === "REJECTED" && (
                            <p className="text-muted mt-1 text-sm">
                              Admin decided this is not a checklist item
                            </p>
                          )}
                      </div>
                    </div>

                    {/* key: a fresh form whenever the database values change after a save.
                      It places View PDF beside Edit, and its panel under the row's text. */}
                    <ConfirmForm
                      key={`${doc.id}-${doc.value}-${doc.extractedType}-${date}`}
                      documentId={doc.id}
                      templates={templateOptions}
                      initialValues={{
                        type: doc.extractedType ?? "",
                        date,
                        // A decided row with no date means the user said so. An undecided one
                        // means nobody has said anything yet, so the box stays unticked.
                        noExpiry: !undecided && !doc.expiryDate,
                        match: doc.value,
                      }}
                      initiallySaved={!undecided}
                      label={`Confirm ${name}`}
                      actions={
                        <a
                          href={`/api/documents/${doc.id}/file`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-brand hover:text-brand-dark text-sm font-medium underline-offset-2 hover:underline"
                        >
                          View PDF
                        </a>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
