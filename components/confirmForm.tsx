"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { NOT_ON_CHECKLIST, NOT_DECIDED } from "@/utils/match";

// The most characters the server accepts for a type (see utils/confirmPayload.ts).
const MAX_TYPE_LENGTH = 200;

// The form's starting values. The form does not know where they came from:
// the upload card passes Gemini's suggestion, and an unconfirmed row passes empty values.
export type ConfirmFormValues = {
  type: string;
  date: string; // "YYYY-MM-DD" as plain text, so no time zone can shift it. "" means empty.
  noExpiry: boolean; // never true by default: only the user may say there is no expiry date
  match: string; // dropdown value: a template id as text, NOT_ON_CHECKLIST or NOT_DECIDED
};

type Props = {
  documentId: number;
  templates: { id: number; name: string }[];
  initialValues: ConfirmFormValues;
  initiallySaved: boolean; // true when these values are already in the database
  label: string; // tells screen readers which document this form is for
  actions?: React.ReactNode; // given by a list row: links beside Edit, and the form becomes a panel
  onDeleted?: () => void; // called after the document is deleted, so a card can close itself
};

// One document's type, expiry date and checklist item, with one Save button.
export default function ConfirmForm({
  documentId,
  templates,
  initialValues,
  initiallySaved,
  label,
  actions,
  onDeleted,
}: Props) {
  const router = useRouter();

  // A page can show many of these forms, so each needs its own ids for its labels.
  const id = useId();

  // What the user has on screen right now.
  const [values, setValues] = useState(initialValues);
  // What the database holds, so the button can say "Saved" only when it is true.
  const [savedValues, setSavedValues] = useState<ConfirmFormValues | null>(
    initiallySaved ? initialValues : null,
  );
  const [saving, setSaving] = useState(false);
  // Deleting cannot be undone, so the first click only asks, and the second one deletes.
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  // Saved documents start closed, behind an Edit button. Unsaved ones must be answered, so open.
  const [open, setOpen] = useState(!initiallySaved);

  // Changes one field and clears any old error, because the user is fixing it.
  function update(change: Partial<ConfirmFormValues>) {
    setValues((current) => ({ ...current, ...change }));
    setError("");
  }

  // All three questions must be answered. The server checks again, because a browser can lie.
  const isComplete =
    values.type.trim() !== "" &&
    (values.noExpiry || values.date !== "") &&
    values.match !== NOT_DECIDED;

  // Saved means what is on screen matches what the database holds, field by field.
  const isSaved =
    savedValues !== null &&
    values.type.trim() === savedValues.type.trim() &&
    values.noExpiry === savedValues.noExpiry &&
    values.date === savedValues.date &&
    values.match === savedValues.match;

  const canSave = !saving && !deleting && isComplete && !isSaved;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // otherwise the browser reloads the page

    // Pressing Enter submits even when the button is disabled, so check here too.
    if (!canSave) return;

    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/documents/${documentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certificateType: values.type,
          // null means the user ticked "No expiry date", which is different from leaving it out.
          expiryDate: values.noExpiry ? null : values.date,
          // null means "Not on my checklist".
          requirementTemplateId: values.match === NOT_ON_CHECKLIST ? null : Number(values.match),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save");
        return;
      }
      setSavedValues(values);
      router.refresh(); // reloads the server data, so the dashboard counts stay right
    } catch {
      setError("Something went wrong, please try again");
    } finally {
      setSaving(false);
    }
  }

  // Throws away unsaved edits, so the form never reopens showing values nobody saved.
  function handleCancel() {
    setValues(savedValues ?? initialValues);
    setError("");
    setConfirmingDelete(false);
    setOpen(false);
  }

  // Removes the PDF from storage and the record from the database, in the server.
  async function handleDelete() {
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/documents/${documentId}`, { method: "DELETE" });
      // A server that fell over may send no body, and then res.json() throws.
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Could not delete");
        // Close the question, so the message is not hidden below it and a retry is one click away.
        setConfirmingDelete(false);
        return;
      }
      onDeleted?.();
      router.refresh(); // the row disappears, and the dashboard counts stay right
    } catch {
      setError("Something went wrong, please try again");
      setConfirmingDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      {/* The row's buttons. In a row, this and the form are separate items of its flex layout. */}
      {(actions || !open) && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          {/* Closed: the page shows the saved values as text, and this is the way in. */}
          {!open && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={`Edit: ${label}`}
              className="border-field text-body hover:bg-canvas min-h-8 rounded-md border px-3.5 text-[13px] font-medium"
            >
              Edit
            </button>
          )}
          {actions}
        </div>
      )}

      {/* The form. Beside row buttons it becomes a full-width panel under the row's text. */}
      {open && (
        <form
          onSubmit={handleSubmit}
          aria-label={label}
          className={`flex flex-col gap-3 ${
            actions ? "border-line bg-canvas/50 basis-full rounded-lg border p-4" : ""
          }`}
        >
          {/* auto-fit: as many 200px+ columns as fit, so fields sit side by side in a wide row
            and stack in the narrow upload card or on a phone. */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] items-start gap-3">
            {/* Certificate type. React shows this as plain text, so HTML in it never runs. */}
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-type`} className="text-sm font-medium">
                Certificate type
              </label>
              <input
                id={`${id}-type`}
                type="text"
                value={values.type}
                maxLength={MAX_TYPE_LENGTH}
                onChange={(e) => update({ type: e.target.value })}
                className="border-field min-h-11 w-full rounded-lg border bg-white px-2.5 text-sm"
              />
            </div>

            {/* Expiry date, or an explicit "there is none". Ticking the box clears the date. */}
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-date`} className="text-sm font-medium">
                Expiry date
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  id={`${id}-date`}
                  type="date"
                  value={values.date}
                  disabled={values.noExpiry}
                  onChange={(e) => update({ date: e.target.value })}
                  className="border-field min-h-11 rounded-lg border bg-white px-2.5 text-sm disabled:opacity-50"
                />
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={values.noExpiry}
                    onChange={(e) =>
                      update({
                        noExpiry: e.target.checked,
                        date: e.target.checked ? "" : values.date,
                      })
                    }
                  />
                  No expiry date
                </label>
              </div>
            </div>

            {/* What this document covers: an item on the company's checklist. */}
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-match`} className="text-sm font-medium">
                Covers
              </label>
              <select
                id={`${id}-match`}
                value={values.match}
                onChange={(e) => update({ match: e.target.value })}
                className="border-field min-h-11 w-full rounded-lg border bg-white px-2.5 text-sm"
              >
                <option value={NOT_DECIDED} disabled>
                  Choose what it covers...
                </option>
                {templates.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.name}
                  </option>
                ))}
                <option value={NOT_ON_CHECKLIST}>Not on my checklist</option>
              </select>
            </div>
          </div>

          {/* The button's look follows the same three states as its text. */}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="submit"
              disabled={!canSave}
              className={`min-h-8 rounded-md px-3.5 text-[13px] ${
                canSave
                  ? "bg-brand hover:bg-brand-dark font-medium text-white"
                  : "border-line bg-canvas text-muted border"
              }`}
            >
              {saving ? "Saving..." : isSaved ? "Saved" : "Save"}
            </button>

            {/* Only a saved document has something to go back to. */}
            {initiallySaved && (
              <button
                type="button"
                onClick={handleCancel}
                disabled={deleting}
                className="text-muted hover:text-ink min-h-8 px-2.5 text-[13px]"
              >
                Cancel
              </button>
            )}

            {/* After Cancel in the same row, so without Cancel it moves into its place. */}
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              disabled={saving || deleting || confirmingDelete}
              aria-label={`Delete: ${label}`}
              className="text-bad hover:bg-bad-soft min-h-8 rounded-md border border-[#d9a6a1] bg-white px-3.5 text-[13px] font-medium disabled:opacity-50"
            >
              Delete
            </button>
          </div>

          {confirmingDelete && (
            <div className="bg-bad-soft flex flex-col gap-2 rounded-lg p-3 text-sm">
              <p className="text-bad font-medium">
                Delete this document and its PDF? This cannot be undone.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="bg-bad min-h-8 rounded-md px-3.5 text-[13px] font-medium text-white disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Yes, delete"}
                </button>
                {/* The safe answer gets the focus, so Enter cannot delete by accident. */}
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={deleting}
                  autoFocus
                  className="border-line text-body min-h-8 rounded-md border bg-white px-3.5 text-[13px]"
                >
                  Keep it
                </button>
              </div>
            </div>
          )}

          {/* The server's reason, when it refuses. */}
          {error && <p className="text-bad text-xs">{error}</p>}
        </form>
      )}
    </>
  );
}
