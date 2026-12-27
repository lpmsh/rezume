import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  NoSuchKey,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID!;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID!;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY!;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME!;

const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

/**
 * Build the R2 object key for a resume.
 * Format: resumes/{userId}/{resumeId}.pdf
 */
function buildKey(userId: string, resumeId: string): string {
  return `resumes/${userId}/${resumeId}.pdf`;
}

/**
 * Upload a PDF resume to R2.
 * Returns the object key stored in the bucket.
 */
export async function uploadResume(
  userId: string,
  resumeId: string,
  file: Buffer,
  displayName: string
): Promise<string> {
  const key = buildKey(userId, resumeId);

  await r2.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: file,
      ContentType: "application/pdf",
      ContentDisposition: `inline; filename="${displayName}.pdf"`,
    })
  );

  return key;
}

/**
 * Get a resume PDF as a readable stream for inline viewing or download.
 */
export async function getResume(r2Key: string) {
  const response = await r2.send(
    new GetObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: r2Key,
    })
  );

  return {
    body: response.Body,
    contentType: response.ContentType,
    contentDisposition: response.ContentDisposition,
    contentLength: response.ContentLength,
  };
}

/**
 * Generate a pre-signed URL for direct browser access to a resume PDF.
 * Defaults to 1 hour expiry.
 */
export async function getResumeUrl(
  r2Key: string,
  expiresIn: number = 3600
): Promise<string> {
  return getSignedUrl(
    r2,
    new GetObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: r2Key,
      ResponseContentType: "application/pdf",
    }),
    { expiresIn }
  );
}

/**
 * Delete a resume PDF from R2.
 */
export async function deleteResume(r2Key: string): Promise<void> {
  await r2.send(
    new DeleteObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: r2Key,
    })
  );
}

/**
 * Object key of a resume's page-1 image, derived from its PDF key.
 * Format: previews/{userId}/{resumeId}.webp
 */
export function previewKey(r2Key: string): string {
  return r2Key.replace(/^resumes\//, "previews/").replace(/\.pdf$/, ".webp");
}

/**
 * Upload the page-1 image of a resume to R2.
 */
export async function uploadResumePreview(
  r2Key: string,
  image: Buffer
): Promise<void> {
  await r2.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: previewKey(r2Key),
      Body: image,
      ContentType: "image/webp",
    })
  );
}

/**
 * Get a resume's page-1 image, or null if none has been generated.
 */
export async function getResumePreview(r2Key: string) {
  try {
    return await getResume(previewKey(r2Key));
  } catch (error) {
    if (error instanceof NoSuchKey) return null;
    throw error;
  }
}

/**
 * Delete a resume's page-1 image from R2. Succeeds if there is none.
 */
export async function deleteResumePreview(r2Key: string): Promise<void> {
  await deleteResume(previewKey(r2Key));
}

/**
 * Check if a resume PDF exists in R2.
 */
export async function resumeExists(r2Key: string): Promise<boolean> {
  try {
    await r2.send(
      new HeadObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: r2Key,
      })
    );
    return true;
  } catch {
    return false;
  }
}
