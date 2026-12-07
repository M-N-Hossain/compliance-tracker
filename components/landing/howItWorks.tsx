const STEPS = [
  {
    title: "Describe your business",
    text: "The AI suggests a business type. You confirm it or pick another.",
  },
  { title: "Get your checklist", text: "You see the certificates listed for your type." },
  {
    title: "Upload your PDFs",
    text: "The AI reads the type and expiry date and suggests which item each file covers.",
  },
  {
    title: "Check and save",
    text: "Correct anything that is wrong. Nothing counts until you press Save.",
  },
  {
    title: "Open your dashboard",
    text: "What needs attention is on top, with a warning from 30 days before expiry.",
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      tabIndex={-1}
      className="mx-auto max-w-5xl scroll-mt-20 px-6 py-16 focus:outline-none"
    >
      <h2 className="text-3xl font-semibold">How it works</h2>
      <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS.map((step, index) => (
          <li key={step.title} className="border-line rounded-xl border bg-white p-4">
            <h3 className="font-semibold">
              {index + 1}. {step.title}
            </h3>
            <p className="text-muted mt-1.5 text-sm">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
