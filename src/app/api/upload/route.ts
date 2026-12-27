import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { uploadResume } from "@/lib/r2";
import { redis } from "@/lib/redis";
import { auth } from "@/lib/auth";
import { MAX_PDF_SIZE, validatePdfUpload } from "@/lib/pdf-validation";

const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW = 3600; // 1 hour

export async function POST(request: NextRequest) {
  // Auth check
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  // Rate limiting
  const rateLimitKey = `upload:${userId}`;
  const uploadCount = await redis.incr(rateLimitKey);
  if (uploadCount === 1) {
    await redis.expire(rateLimitKey, RATE_LIMIT_WINDOW);
  }
  if (uploadCount > RATE_LIMIT_MAX) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Maximum 10 uploads per hour." },
      { status: 429 }
    );
  }

  // Parse form data
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const slug = formData.get("slug") as string | null;
  const displayName = formData.get("displayName") as string | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (!slug) {
    return NextResponse.json({ error: "Slug is required" }, { status: 400 });
  }

  if (!displayName) {
    return NextResponse.json(
      { error: "Display name is required" },
      { status: 400 }
    );
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (file.size > MAX_PDF_SIZE) {
    return NextResponse.json(
      { error: "File must be under 5MB" },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const validation = validatePdfUpload({
    name: file.name,
    type: file.type,
    bytes: buffer,
  });
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  // Create new resume, only set as primary if no existing primary
  const existingPrimary = await prisma.resume.findFirst({
    where: { userId, slug, isPrimary: true },
    select: { id: true },
  });

  const resume = await prisma.resume.create({
    data: {
      userId,
      slug,
      displayName,
      r2Key: "", // placeholder, will update after R2 upload
      fileSize: buffer.byteLength,
      mimeType: "application/pdf",
      isPrimary: !existingPrimary,
    },
  });

  let r2Key: string;
  try {
    r2Key = await uploadResume(userId, resume.id, buffer, displayName);
  } catch (error) {
    console.error("Resume upload to R2 failed", { resumeId: resume.id, error });
    await prisma.resume.delete({ where: { id: resume.id } });
    return NextResponse.json(
      { error: "Upload failed. Please try again." },
      { status: 500 }
    );
  }

  const updated = await prisma.resume.update({
    where: { id: resume.id },
    data: { r2Key },
  });

  return NextResponse.json({ resume: updated }, { status: 201 });
}
