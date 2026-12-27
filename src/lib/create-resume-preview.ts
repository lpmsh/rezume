import { prisma } from "@/lib/prisma";
import { deleteResumePreview, uploadResumePreview } from "@/lib/r2";
import { renderResumePreview } from "@/lib/resume-preview";

/**
 * Render and store the page-1 image for a stored resume PDF.
 *
 * The resume can be deleted while this runs. DELETE removes the row before the
 * image, so checking the row after storing means one side always cleans up.
 */
export async function createResumePreview(
  resume: { id: string; r2Key: string },
  pdf: Uint8Array
): Promise<void> {
  const image = await renderResumePreview(pdf);
  await uploadResumePreview(resume.r2Key, image);

  const current = await prisma.resume.findUnique({
    where: { id: resume.id },
    select: { id: true },
  });
  if (!current) {
    await deleteResumePreview(resume.r2Key);
  }
}
