const PROMISES = [
  {
    title: "It only suggests",
    text: "What the AI reads from your file appears in fields you can edit.",
  },
  {
    title: "You decide",
    text: "The type, date and checklist item are saved only when you confirm them.",
  },
  {
    title: "Unknown goes to a person",
    text: "A certificate that matches nothing on your checklist can be reviewed by an admin.",
  },
];

export default function AiControl() {
  return (
    <section
      id="ai-control"
      tabIndex={-1}
      className="bg-brand-dark scroll-mt-20 text-white focus:outline-none"
    >
      <div className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-3xl font-semibold">AI you stay in control of</h2>
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {PROMISES.map((promise) => (
            <li key={promise.title} className="border-brand-line border-t pt-4">
              <h3 className="font-semibold">{promise.title}</h3>
              <p className="text-brand-soft mt-2 text-sm">{promise.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
