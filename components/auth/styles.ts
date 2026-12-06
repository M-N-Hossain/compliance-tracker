// Class names shared by the auth screens, so the four forms cannot drift apart.
// The inputs have only a bottom line, so the focus ring is drawn as an outline.
const focusRing =
  "focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2";

export const authStyles = {
  form: "flex w-full max-w-110 flex-col gap-5",
  eyebrow: "text-muted font-mono text-xs tracking-wider uppercase",
  heading: "text-[32px] leading-tight font-semibold",
  lead: "text-muted mt-2 leading-relaxed",
  label: "flex flex-col gap-1.5 text-sm font-medium",
  hint: "text-muted text-sm font-normal",
  field: `border-field bg-canvas min-h-12 rounded-t-md border-0 border-b-2 px-3.5 font-normal ${focusRing}`,
  textarea: `border-field bg-canvas resize-y rounded-t-md border-0 border-b-2 px-3.5 py-3 font-normal ${focusRing}`,
  primary: `bg-brand hover:bg-brand-dark min-h-12 rounded-md font-semibold text-white disabled:opacity-50 ${focusRing}`,
  secondary: `border-brand text-brand hover:bg-brand-soft min-h-12 self-start rounded-md border-2 bg-white px-5 font-semibold disabled:opacity-50 ${focusRing}`,
  error: "bg-bad-soft text-bad rounded-md px-3 py-2.5 text-sm",
  footer: "text-muted text-center text-sm",
  link: "text-brand hover:text-brand-dark font-medium underline-offset-2 hover:underline",
};
