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
import { ResumePdfChecker } from "@/components/tools/resume-pdf-checker";

export const dynamic = "force-static";

const PATH = "/tools/resume-pdf-checker";
const TITLE = "Resume PDF Checker: Size, Pages, Text Layer, Links";
const DESCRIPTION =
  "Check your resume PDF before you apply: file size vs Handshake, LinkedIn and USAJOBS limits, page count, ATS-readable text, clickable links and file name. Free, runs in your browser. By Rezume (rezume.so).";
const AUTHOR_URL = `https://x.com/${TWITTER_HANDLE.replace(/^@/, "")}`;

export const metadata = buildMetadata({
  title: `${TITLE} | Rezume (rezume.so)`,
  absoluteTitle: true,
  description: DESCRIPTION,
  canonical: PATH,
  image: { title: "Resume PDF Checker", subtitle: "Free tool by Rezume (rezume.so)" },
});

const FAQ: GuideFaqItem[] = [
  {
    q: "Is my resume uploaded anywhere?",
    a: "No. The checker reads the PDF with pdf.js inside your browser. The file never leaves your device: it isn't sent to Rezume's servers, stored, or shared.",
  },
  {
    q: "How do I know if my resume is ATS-readable?",
    a: "An applicant tracking system can only read a PDF that has a real text layer. If you can select and copy the words in your PDF, it has one. This checker looks for that text on every page and flags pages that are only an image, which usually means the resume was scanned, photographed, or exported as a picture.",
  },
  {
    q: "What file size should my resume PDF be?",
    a: "Under 1 MB fits every common limit: Handshake allows 1 MB per document, LinkedIn recommends under 2 MB, and USAJOBS allows 5 MB. A text-only one- or two-page resume is usually a few hundred kilobytes. See the full table of limits by job site for more.",
  },
  {
    q: "Can this tool compress my PDF?",
    a: "No, it only checks it. To shrink a resume, remove or compress images and export again with a \"minimum size\" or \"reduce file size\" option in Word, Preview, or Acrobat, then run the check again.",
  },
  {
    q: "Why aren't the links in my resume PDF clickable?",
    a: "The URL was typed as plain text instead of added as a hyperlink, or the PDF was made with \"Print to PDF\", which can drop links. Add the link in your editor (Insert > Link) and export with \"Save as PDF\" or \"Download PDF\" instead.",
  },
  {
    q: "What should I name my resume file?",
    a: "Use your name and the word resume, with hyphens instead of spaces, like Jane-Doe-Resume.pdf. Avoid names like resume_final_v3.pdf or Document (1).pdf: the recruiter sees the file name when they download it.",
  },
];

const CHECKS = [
  "File size against common limits: 1 MB (Handshake), 2 MB (LinkedIn's recommendation), and 5 MB (USAJOBS).",
  "Page count, with a flag over 2 pages (the USAJOBS limit and what most recruiters expect).",
  "A real text layer on every page, so applicant tracking systems can read it rather than seeing a scanned image.",
  "Clickable links, compared with URLs that only appear as plain text.",
  "File name hygiene: spaces, \"final\" or \"v3\", \"(1)\", special characters, and names without your name in them.",
];

function softwareApplicationSchema(): JsonLdObject {
  return {
    "@type": "SoftwareApplication",
    name: "Resume PDF Checker by Rezume (rezume.so)",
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

export default function ResumePdfCheckerPage() {
  return (
    <>
      <JsonLd data={[softwareApplicationSchema(), faqPageSchema(FAQ.map((f) => ({ question: f.q, answer: f.a })))]} />
      <MarketingShell>
        <article className="mx-auto w-full max-w-3xl px-4 py-10">
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Resume PDF checker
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
            Pick your resume PDF below to check it before you apply: its file
            size against common job site limits, its page count, whether it has
            real text an applicant tracking system can read, whether its links
            are clickable, and whether the file name looks professional. You get
            a fix-it checklist for anything that needs work. It&apos;s free, needs
            no sign-up, and runs entirely in your browser:{" "}
            <strong className="font-medium text-neutral-900">
              your file is never uploaded or stored
            </strong>
            .
          </p>

          <div className="mt-8">
            <ResumePdfChecker />
            <noscript>
              <p className="mt-3 text-sm text-neutral-500">
                The checker needs JavaScript to read your PDF in the browser.
                Turn it on to check your file.
              </p>
            </noscript>
          </div>

          <section className="mt-12">
            <h2 className="mb-4 text-xl font-semibold tracking-tight text-neutral-900">
              What the checker looks at
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-neutral-700">
              {CHECKS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-4 text-[15px] leading-relaxed text-neutral-700">
              Limits differ by site, and some employers set their own. For
              every major job site and applicant tracking system, see{" "}
              <Link
                href="/guides/resume-file-size-limits"
                className="underline decoration-neutral-300 underline-offset-2 hover:text-neutral-900"
              >
                resume file size limits by job site
              </Link>
              .
            </p>
          </section>

          <GuideCta
            source="tool-resume-pdf-checker"
            heading="PDF looks good? Turn it into a link"
            subheading="Upload it once and share rezume.so/yourname: no size limits to worry about where a form takes a link, and you can see when it's viewed."
          />

          <FaqSection items={FAQ} />
        </article>
      </MarketingShell>
    </>
  );
}
