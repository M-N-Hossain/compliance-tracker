import type { PrismaClient } from "../app/generated/prisma/client";
import { LEGACY_REQUIREMENTS, REQUIREMENTS } from "./requirementData";

// Brings the requirement table in line with requirementData.ts. Safe to run again and again,
// because the migrate service runs the seed on every start.
//
// A dummy row that no document uses is deleted. One that a document uses is RETIRED instead:
// deleting it would either fail on the link or silently drop a document the user confirmed.
export async function syncRequirements(prisma: PrismaClient) {
  for (const row of REQUIREMENTS) {
    await prisma.requirementTemplate.upsert({
      where: { category_name: { category: row.category, name: row.name } },
      // retiredAt: null brings back a row that was retired and is now wanted again.
      update: { ...row, retiredAt: null },
      create: row,
    });
  }

  let deleted = 0;
  let retired = 0;
  for (const legacy of LEGACY_REQUIREMENTS) {
    const found = await prisma.requirementTemplate.findUnique({
      where: { category_name: legacy },
      include: { _count: { select: { documents: true } } },
    });
    if (!found) continue;

    if (found._count.documents === 0) {
      await prisma.requirementTemplate.delete({ where: { id: found.id } });
      deleted++;
    } else if (!found.retiredAt) {
      await prisma.requirementTemplate.update({
        where: { id: found.id },
        data: { retiredAt: new Date() },
      });
      retired++;
    }
  }

  return { upserted: REQUIREMENTS.length, deleted, retired };
}
