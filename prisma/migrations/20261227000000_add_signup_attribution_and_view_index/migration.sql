-- AlterTable
ALTER TABLE "User" ADD COLUMN     "signupLandingPath" TEXT,
ADD COLUMN     "signupRef" TEXT,
ADD COLUMN     "signupReferrer" TEXT,
ADD COLUMN     "signupUtmCampaign" TEXT,
ADD COLUMN     "signupUtmMedium" TEXT,
ADD COLUMN     "signupUtmSource" TEXT;

-- CreateIndex
CREATE INDEX "ResumeView_resumeId_viewedAt_idx" ON "ResumeView"("resumeId", "viewedAt");

