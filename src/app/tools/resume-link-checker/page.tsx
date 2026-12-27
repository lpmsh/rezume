import Link from "next/link";
import {
  JsonLd,
  SITE_NAME,
  SITE_URL,
  TWITTER_HANDLE,
  absoluteUrl,
  buildMetadata,
  faqPageSchema,
  type JsonLdObject,
} from "@/lib/seo";
import type { GuideFaqItem } from "@/lib/content/schema";
import { MarketingShell } from "@/components/guides/marketing-shell";
import { GuideCta } from "@/components/guides/guide-cta";
import { FaqSection } from "@/components/guides/faq-section";
import { ResumeLinkChecker } from "@/components/tools/resume-link-checker";

export const dynamic = "force-static";

const PATH = "/tools/resume-link-checker";
const TITLE = "Resume Link Checker: Will Recruiters Be Able to Open It?";
const DESCRIPTION =
  "Free resume link checker. Paste your Google Drive, Dropbox, OneDrive, or iCloud resume link to see if recruiters hit a sign-in wall, a 404, or a slow page, with a fix-it checklist. By Rezume (rezume.so).";
const AUTHOR_URL = `https://x.com/${TWITTER_HANDLE.replace(/^@/, "")}`;

export const metadata = buildMetadata({
  title: `${TITLE} | Rezume (rezume.so)`,
  absoluteTitle: true,
  description: DESCRIPTION,
  canonical: PATH,
  image: { title: "Resume Link Checker", subtitle: "Free tool by Rezume (rezume.so)" },
});

const FAQ: GuideFaqItem[] = [
  {
    q: "Why can't a recruiter open my Google Drive resume link?",
    a: "Usually because General access on the file is set to \"Restricted\", so only people you added can open it. Anyone else sees a Google sign-in or \"You need access\" page. Open the file, click Share, set General access to \"Anyone with the link\" with the role Viewer, and copy the link again.",
  },
  {
    q: "How do I check if my resume link works for other people?",
    a: "Open it in a private or incognito window, where you aren't signed in to Google, Microsoft, Dropbox, or Apple. This checker does the same thing from a server: it opens the link once as a signed-out visitor and reports what it got back.",
  },
  {
    q: "Is a PDF link or a web page link better for a resume?",
    a: "Both work if they open without a sign-in. A direct PDF keeps your exact layout; a viewer page (Google Drive, Dropbox, a resume host) loads on any phone but adds the host's branding. What matters most is that it opens in one tap, over HTTPS, in a few seconds.",
  },
  {
    q: "What does a 404 on my resume link mean?",
    a: "The server says the file isn't there. The file was deleted, moved, or its share link was turned off, or the link was cut off when you copied it. Create a new share link and paste it in full.",
  },
  {
    q: "Does this tool save my link or my resume?",
    a: "No. The link is fetched once to produce the report and nothing is stored. Only the first 1 MB of the response is read, and private or internal network addresses are refused.",
  },
  {
    q: "Can it check iCloud Drive links?",
    a: "Partly. It can see if iCloud sends visitors to an Apple sign-in, but iCloud loads the file itself with JavaScript, so a passing result there doesn't prove sharing is on. Double-check iCloud links in a private window.",
  },
];

const CHECKLIST = [
  "Sharing is set to \"Anyone with the link\" (view only), not restricted to people you invited or your organization.",
  "The link opens in a private window on your phone, with no sign-in, \"request access\", or download prompt.",
  "It starts with https:// and loads in a few seconds on mobile data.",
  "The file is a PDF named like FirstName-LastName-Resume.pdf, under about 2 MB.",
  "You pasted the full link: nothing was cut off, and it isn't a link to the folder instead of the file.",
];

function softwareApplicationSchema(): JsonLdObject {
  return {
    "@type": "SoftwareApplication",
    name: "Resume Link Checker by Rezume (rezume.so)",
    description: DESCRIPTION,
    url: absoluteUrl(PATH),
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any (web browser)",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: { "@type": "Person", name: "Liam", sameAs: [AUTHOR_URL] },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };
}

export default function ResumeLinkCheckerPage() {
  return (
    <>
      <JsonLd data={[softwareApplicationSchema(), faqPageSchema(FAQ.map((f) => ({ question: f.q, answer: f.a })))]} />
      <MarketingShell>
        <article className="mx-auto w-full max-w-3xl px-4 py-10">
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Resume link checker
          </h1>
          <p className="mt-2 text-xs text-neutral-400">
            A free tool from Rezume (rezume.so), made by{" "}
            <a
              href={AUTHOR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-neutral-300 underline-offset-2 hover:text-neutral-600"
            >
              Liam
            </a>
          </p>

          <p className="mt-6 text-[15px] leading-relaxed text-neutral-700">
            To check whether a recruiter can open your resume link, paste it
            below. The checker opens it once as a signed-out visitor and tells
            you if it hits a Google Drive, Dropbox, OneDrive, or iCloud sign-in
            or permission page, returns a 404 or server error, isn&apos;t
            HTTPS, or loads slowly, and whether it serves a PDF or a web page.
            Each problem comes with the fix. It&apos;s free, needs no sign-up,
            and stores nothing.
          </p>

          <div className="mt-8">
            <ResumeLinkChecker />
            <noscript>
              <p className="mt-3 text-sm text-neutral-500">
                The checker needs JavaScript to run. Without it, open your link
                in a private window and use the checklist below.
              </p>
            </noscript>
          </div>

          <section className="mt-12">
            <h2 className="mb-4 text-xl font-semibold tracking-tight text-neutral-900">
              Fix-it checklist for a resume link
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-neutral-700">
              {CHECKLIST.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <GuideCta
            source="tool-resume-link-checker"
            heading="A resume link with no sharing settings to get wrong"
            subheading="Upload your PDF to Rezume and share rezume.so/yourname. It opens for anyone, no sign-in, and you can see when it's viewed."
          />

          <FaqSection items={FAQ} />

          <p className="mt-10 text-sm text-neutral-500">
            More on sharing your resume:{" "}
            <Link
              href="/guides/create-a-resume-link"
              className="underline decoration-neutral-300 underline-offset-2 hover:text-neutral-700"
            >
              how to create a resume link
            </Link>
            .
          </p>
        </article>
      </MarketingShell>
    </>
  );
}
