const STEPS = ["Account", "Verify email", "Company"];

// Shows where the new user is in sign-up. current is 1, 2 or 3.
export default function SignupSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label="Sign-up steps" className="flex w-full max-w-110 flex-wrap gap-x-5 gap-y-2">
      {STEPS.map((label, index) => {
        const number = index + 1;
        const done = number < current;
        const active = number === current;
        return (
          <li
            key={label}
            aria-current={active ? "step" : undefined}
            className="flex items-center gap-2.5"
          >
            <span
              className={`flex size-8 items-center justify-center rounded-full border-2 text-sm font-medium ${
                done || active
                  ? "bg-brand border-brand text-white"
                  : "border-field text-muted bg-white"
              }`}
            >
              {done ? (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3 8.5l3.2 3L13 4.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                number
              )}
            </span>
            <span className={active ? "text-ink font-semibold" : "text-muted font-medium"}>
              {label}
              {/* Screen readers get the state, because colour alone is not enough. */}
              {done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
