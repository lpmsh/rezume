import type { GuideFaqItem } from "./schema";

/**
 * Marketing copy about Rezume itself, shared by the homepage, the about page,
 * and the machine-readable `/llms.txt` + `/llms-full.txt` files so every
 * surface describes the product the same way.
 */

export const PRODUCT_TAGLINE = "Your resume, one link.";

export const PRODUCT_SUMMARY =
  "Rezume is free, dead-simple resume hosting. Upload your resume as a PDF, claim a short URL like rezume.so/yourname, and share that one link on job applications, LinkedIn, email, and anywhere else. When you update your resume, upload the new PDF and the link stays the same.";

export interface HowItWorksStep {
  title: string;
  body: string;
}

export const HOW_IT_WORKS: HowItWorksStep[] = [
  {
    title: "Claim your URL",
    body: "Pick a short handle based on your name, like rezume.so/janedoe. It's yours for good.",
  },
  {
    title: "Upload your PDF",
    body: "Sign in with Google and upload the resume you already have. No templates or redesign required.",
  },
  {
    title: "Share one link",
    body: "Put it on applications, LinkedIn, your email signature, or print it as a QR code.",
  },
  {
    title: "Update anytime",
    body: "Upload a new version whenever you revise it. The link never changes, so nobody has an outdated copy.",
  },
];

export const PRODUCT_FEATURES: string[] = [
  "A permanent, readable URL for your resume (rezume.so/yourname)",
  "Replace the PDF anytime without changing the link",
  "Keep several resume versions and choose which one your link shows",
  "View analytics: total views, last 7 and 30 days, top referrers, and mobile vs desktop",
  "Downloadable QR code for your resume link",
  "A branded link preview card when your link is shared on social apps and messengers",
  "Opens instantly in any browser, on any device, with no account needed to view",
];

export const HOME_FAQ: GuideFaqItem[] = [
  {
    q: "What is Rezume?",
    a: "Rezume is a resume hosting service. You upload your resume as a PDF and get one permanent link, like rezume.so/yourname, that you can share anywhere and update anytime.",
  },
  {
    q: "Is Rezume free?",
    a: "Yes. Claiming your link, uploading your resume, and sharing it are free.",
  },
  {
    q: "How do I create a resume link?",
    a: "Type the URL you want on the homepage, claim it, sign in with Google, and upload your resume PDF. Your link is live as soon as the upload finishes.",
  },
  {
    q: "Can I update my resume without changing the link?",
    a: "Yes. Upload a new PDF from your dashboard and anyone who opens your link sees the latest version. The URL never changes.",
  },
  {
    q: "Can I see who viewed my resume?",
    a: "You can see how many times your resume was viewed, views over the last 7 and 30 days, which sites the views came from, and whether viewers were on mobile or desktop. Repeat views from the same visitor are de-duplicated so the numbers aren't inflated.",
  },
  {
    q: "What file types does Rezume support?",
    a: "PDF only, up to 5 MB. PDF keeps your formatting exactly as you designed it, on every device.",
  },
  {
    q: "Do viewers need an account to open my resume?",
    a: "No. Anyone with your link can view your resume in their browser, no sign-up or app required.",
  },
  {
    q: "Is a resume link better than attaching a PDF?",
    a: "A link is always current, works where attachments don't (LinkedIn, forms, chat), and tells you when your resume is opened. An attachment is a frozen copy you can't update or track.",
  },
];
