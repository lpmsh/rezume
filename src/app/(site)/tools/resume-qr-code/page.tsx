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
import { ResumeQrGenerator } from "@/components/tools/resume-qr-generator";

export const dynamic = "force-static";

const PATH = "/tools/resume-qr-code";
const TITLE = "Free Resume QR Code Generator (No Sign-Up)";
const DESCRIPTION =
  "Make a QR code for your resume link in seconds. Free, no sign-up, runs in your browser. Download PNG or SVG, with print-size tips. By Rezume (rezume.so).";
const AUTHOR_URL = `https://x.com/${TWITTER_HANDLE.replace(/^@/, "")}`;

export const metadata = buildMetadata({
  title: `${TITLE} | Rezume (rezume.so)`,
  absoluteTitle: true,
  description: DESCRIPTION,
  canonical: PATH,
  image: { title: "Resume QR Code Generator", subtitle: "Free tool by Rezume (rezume.so)" },
});

const FAQ: GuideFaqItem[] = [
  {
    q: "Should I put a QR code on my resume?",
    a: "Yes, if the resume will be printed: a QR code lets someone at a career fair or interview open your full resume, portfolio, or LinkedIn from paper in one scan. On a resume you upload or email, a clickable link does the same job better, so print the link as text next to the code too.",
  },
  {
    q: "What size should a QR code be on a resume?",
    a: "Print it at least 2 cm (about 0.8 in) wide, and 2.5 cm (1 in) is safer. Keep the white border around the code, use black on a white background, and test it with your phone from a printed copy before you hand any out.",
  },
  {
    q: "Do QR codes from this generator expire?",
    a: "No. The link is stored directly in the pattern, so there is no redirect service that can expire or start charging. The code only stops working if the page it points to moves or goes offline, which is why it should point to a link that never changes.",
  },
  {
    q: "Should I download the PNG or the SVG?",
    a: "Use the SVG for print and design tools like Figma, Illustrator, or Canva, because it stays sharp at any size. Use the PNG (1200 px wide) for Word, Google Docs, slides, and anywhere SVG isn't accepted.",
  },
  {
    q: "Is this QR code generator free? Do I need an account?",
    a: "It's free with no sign-up and no watermark. The code is generated in your browser, so the link you type is not sent to Rezume's servers.",
  },
  {
    q: "Can I see how many people scanned my resume QR code?",
    a: "The QR code itself doesn't track scans. If it points to a Rezume (rezume.so) link, every visit to your resume page, including visits from a scan, shows up in your Rezume dashboard view count.",
  },
];

const TIPS = [
  "Print the code at least 2 cm (0.8 in) wide; 2.5 cm (1 in) or larger is safer. As a rule of thumb, a code scans from about 10 times its width away.",
  "Keep the white border (quiet zone) around the code, and print dark on light. Don't invert the colors.",
  "Put the link as text next to the code, for anyone who would rather type it or is reading a PDF.",
  "Test it: print one copy, scan it with your phone camera, and check it opens the right page before printing more.",
];

function softwareApplicationSchema(): JsonLdObject {
  return {
    "@type": "SoftwareApplication",
    name: "Resume QR Code Generator by Rezume (rezume.so)",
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

export default function ResumeQrCodePage() {
  return (
    <>
      <JsonLd data={[softwareApplicationSchema(), faqPageSchema(FAQ.map((f) => ({ question: f.q, answer: f.a })))]} />
      <MarketingShell>
        <article className="mx-auto w-full max-w-3xl px-4 py-10">
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Free resume QR code generator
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
            To make a QR code for your resume, paste the link to your resume
            (a Rezume page, your LinkedIn profile, a portfolio, or a shared PDF)
            below and download the code as a PNG or SVG. It&apos;s free, needs
            no sign-up, and runs entirely in your browser. Print it at least
            2 cm (0.8 in) wide and scan a printed copy with your phone before
            you send it anywhere.
          </p>

          <div className="mt-8">
            <ResumeQrGenerator />
            <noscript>
              <p className="mt-3 text-sm text-neutral-500">
                The generator needs JavaScript to draw the code. Turn it on to
                create and download your QR code.
              </p>
            </noscript>
          </div>

          <section className="mt-12">
            <h2 className="mb-4 text-xl font-semibold tracking-tight text-neutral-900">
              How big to print it, and what to check
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-neutral-700">
              {TIPS.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>

          <GuideCta
            source="tool-resume-qr-code"
            heading="QR codes break when the link changes"
            subheading="Point yours at a permanent rezume.so link. Update your PDF anytime and the same code keeps working."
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
