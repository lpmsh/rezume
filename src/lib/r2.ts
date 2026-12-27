import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  NoSuchKey,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { inlinePdfDisposition } from "@/lib/content-disposition";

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
      ContentDisposition: inlinePdfDisposition(displayName),
    })
  );

  return key;
}

/**
 * Get a resume PDF as a readable stream for inline viewing or download.
 * `body` is undefined when there is no stored file.
 *
 * An empty key means the upload never finished. It must not reach the S3
 * client, which would turn it into a request against the bucket itself.
 */
export async function getResume(r2Key: string) {
  if (!r2Key) {
    return { body: undefined, contentLength: undefined };
  }

  try {
    const response = await r2.send(
      new GetObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: r2Key,
      })
    );
    return { body: response.Body, contentLength: response.ContentLength };
  } catch (error) {
    if (error instanceof NoSuchKey) {
      return { body: undefined, contentLength: undefined };
    }
    throw error;
  }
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
  if (!r2Key) return;

  await r2.send(
    new DeleteObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: r2Key,
    })
  );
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
