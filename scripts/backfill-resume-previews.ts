/**
 * Create the page-1 image for resumes uploaded before images existed.
 *
 *   bun scripts/backfill-resume-previews.ts           # list what is missing
 *   bun scripts/backfill-resume-previews.ts --write   # create them
 *
 * Needs DATABASE_URL (read only) and the R2_* variables. Safe to re-run: it
 * skips resumes that already have an image.
 */
import { createResumePreview } from "../src/lib/create-resume-preview";
import { prisma } from "../src/lib/prisma";
import { getResume, previewKey, resumeExists } from "../src/lib/r2";

const write = process.argv.includes("--write");
const counts = { existing: 0, missing: 0, created: 0, failed: 0 };

const resumes = await prisma.resume.findMany({
  where: { r2Key: { not: "" } },
  select: { id: true, r2Key: true },
  orderBy: { createdAt: "asc" },
});

for (const resume of resumes) {
  if (await resumeExists(previewKey(resume.r2Key))) {
    counts.existing++;
    continue;
  }
  counts.missing++;
  if (!write) continue;

  try {
    const { body } = await getResume(resume.r2Key);
    await createResumePreview(resume, await body!.transformToByteArray());
    counts.created++;
  } catch (error) {
    counts.failed++;
    console.error(resume.id, error);
  }
}

console.log(write ? "Done" : "Dry run, nothing written", counts);
await prisma.$disconnect();
