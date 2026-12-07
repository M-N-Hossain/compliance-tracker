import { BUSINESS_TYPES } from "@/utils/landing";

export default function WhoItHelps() {
  return (
    <section
      id="who-its-for"
      tabIndex={-1}
      className="border-line scroll-mt-20 border-y bg-white focus:outline-none"
    >
      <div className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-3xl font-semibold">Who it helps</h2>
        <div className="mt-6">
          {BUSINESS_TYPES.map((type) => (
            // Native <details>: opens by mouse and keyboard without any client JavaScript.
            <details key={type.category} className="group border-line border-t py-2">
              {/* "flex" removes the native triangle, so an arrow is drawn instead. Safari
                  needs its own marker hidden, or it would show two. */}
              <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-4 [&::-webkit-details-marker]:hidden">
                <span
                  aria-hidden="true"
                  className="text-brand -mr-1 inline-block transition-transform group-open:rotate-90"
                >
                  &#9656;
                </span>
                <span className="text-lg font-semibold">{type.name}</span>
                <span className="text-muted text-sm">{type.who}</span>
              </summary>
              <ul className="text-body list-disc space-y-1 pb-3 pl-6 text-sm">
                {type.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
        <p className="text-muted mt-3 text-sm">
          A starting checklist, not legal advice or a complete list.
        </p>
      </div>
    </section>
  );
}
