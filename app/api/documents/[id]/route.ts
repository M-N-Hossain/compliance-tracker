import { NextResponse } from "next/server";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import { r2, R2_BUCKET } from "@/lib/r2";
import { checklistCategories } from "@/utils/category";
import { parseConfirmPayload } from "@/utils/confirmPayload";
import { syncPendingRequirement } from "@/lib/pendingRequirements";

// PATCH /api/documents/:id
// The confirm endpoint: saves the type, expiry date and checklist item the user confirmed.
// Body: { certificateType: string,
//         expiryDate: "YYYY-MM-DD" | null,      (null = "no expiry date")
//         requirementTemplateId: number | null } (null = "not on my checklist")
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }
  const company = user.company;
  if (!company) {
    return NextResponse.json({ error: "Set up your company first" }, { status: 400 });
  }

  // parsing id
  const { id } = await params;
  const documentId = Number(id);
  if (!Number.isInteger(documentId)) {
    return NextResponse.json({ error: "Invalid document id" }, { status: 400 });
  }

  // IDOR protection: find the document only if it belongs to this company.
  // Not theirs and doesn't exist look identical: 404 either way.
  const document = await prisma.document.findFirst({
    where: { id: documentId, companyId: company.id },
  });
  if (!document) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  // Read the body. Malformed JSON throws, so guard it.
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Expected JSON" }, { status: 400 });
  }

  // Check the shape of all three values. Nothing the browser sends is trusted.
  const parsed = parseConfirmPayload(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const { certificateType, expiryDate, requirementTemplateId: templateId } = parsed.data;

  // If a template was chosen, it must be on THIS company's checklist:
  // its own category or general.
  if (templateId !== null) {
    if (!company.category) {
      return NextResponse.json({ error: "Set up your company first" }, { status: 400 });
    }
    const template = await prisma.requirementTemplate.findFirst({
      where: {
        id: templateId,
        category: { in: checklistCategories(company.category) },
        // A retired item may not be chosen again, except the one this document already has.
        OR: [{ retiredAt: null }, { id: document.requirementTemplateId ?? -1 }],
      },
    });
    if (!template) {
      return NextResponse.json({ error: "Not on your checklist" }, { status: 400 });
    }
  }

  // Everything checked: save the user's decision, all three values in one write.
  const updated = await prisma.document.update({
    where: { id: document.id },
    data: {
      extractedType: certificateType,
      expiryDate,
      requirementTemplateId: templateId,
    },
  });

  // most provably we remove it.
  try {
    await syncPendingRequirement(updated.id);
  } catch (err) {
    console.error("Syncing pending requirement failed:", err);
  }

  return NextResponse.json({
    id: updated.id,
    requirementTemplateId: updated.requirementTemplateId,
  });
}

// DELETE /api/documents/:id
// Removes the file from R2 and the record from the database. It cannot be undone.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }
  const company = user.company;
  if (!company) {
    return NextResponse.json({ error: "Set up your company first" }, { status: 400 });
  }

  const { id } = await params;
  const documentId = Number(id);
  if (!Number.isInteger(documentId)) {
    return NextResponse.json({ error: "Invalid document id" }, { status: 400 });
  }

  // Same ownership check as above: not theirs and does not exist look identical.
  const document = await prisma.document.findFirst({
    where: { id: documentId, companyId: company.id },
  });
  if (!document) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  // Every file is stored under its company's folder. A key outside it means the record is wrong,
  // and deleting whatever it points at could remove another company's file.
  if (!document.fileUrl.startsWith(`company-${company.id}/`)) {
    console.error("Refused to delete a document whose file is outside its company's folder:", {
      documentId: document.id,
    });
    return NextResponse.json({ error: "Could not delete this document." }, { status: 500 });
  }

  // The file goes first, then the record. R2 treats deleting a missing file as success, so if
  // the second step fails, trying again finishes the job. The other order could leave a record
  // whose file is gone, and "View PDF" would break with no way to clean it up.
  try {
    await r2.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: document.fileUrl }));
  } catch (err) {
    console.error("Deleting the file from storage failed:", (err as Error)?.name);
    return NextResponse.json(
      { error: "Could not delete the file. Nothing was removed, please try again." },
      { status: 502 },
    );
  }

  try {
    await prisma.$transaction([
      // A request still waiting for an admin exists only because of this document. A decided one
      // stays as a record, and its link to the document is cleared by the database.
      prisma.pendingRequirement.deleteMany({
        where: { documentId: document.id, status: "PENDING_REVIEW" },
      }),
      prisma.document.delete({ where: { id: document.id } }),
    ]);
  } catch (err) {
    console.error("Deleting the document record failed:", (err as Error)?.name);
    return NextResponse.json(
      { error: "The file was removed but the record was not. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
