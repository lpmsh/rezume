import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  JsonLd,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  breadcrumbSchema,
  buildMetadata,
} from "@/lib/seo";
import { HOW_IT_WORKS, PRODUCT_FEATURES, PRODUCT_SUMMARY } from "@/lib/content/site";
import { MarketingShell } from "@/components/guides/marketing-shell";
import { GuideCta } from "@/components/guides/guide-cta";

export const dynamic = "force-static";

export const metadata: Metadata = buildMetadata({
  title: "About Rezume: Dead-Simple Resume Hosting",
  absoluteTitle: true,
  description:
    "Rezume turns your resume PDF into one permanent link like rezume.so/yourname. Learn what it does, how it works, and who builds it.",
  canonical: "/about",
  image: { title: "About Rezume", subtitle: "Your resume, one link" },
});

const prose = "mt-4 text-[15px] leading-relaxed text-neutral-700";
const h2 = "mt-10 mb-3 text-xl font-semibold tracking-tight text-neutral-900";
const link =
  "font-medium text-violet-600 underline decoration-violet-200 underline-offset-2 transition-colors hover:text-violet-700";

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={[
          {
            "@type": "AboutPage",
            name: "About Rezume",
            url: absoluteUrl("/about"),
            about: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
          },
          breadcrumbSchema([
            { name: "Home", url: "/" },
            { name: "About", url: "/about" },
          ]),
        ]}
      />
      <MarketingShell>
        <article className="mx-auto w-full max-w-3xl px-4 py-10">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-1 text-xs text-neutral-400"
          >
            <Link href="/" className="transition-colors hover:text-neutral-600">
              Home
            </Link>
            <ChevronRight className="size-3" />
            <span className="text-neutral-500">About</span>
          </nav>
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            About Rezume
          </h1>
          <p className={prose}>{PRODUCT_SUMMARY}</p>

          <h2 className={h2}>Why Rezume exists</h2>
          <p className={prose}>
            Sharing a resume is still mostly emailing a file called
            something like final_v3.pdf. The copy you sent is frozen the moment
            you hit send, it doesn&apos;t fit in a LinkedIn profile or a chat
            message, and you never find out whether anyone opened it. Rezume
            replaces the attachment with a single short link that always shows
            your latest resume and tells you when it gets viewed.
          </p>
          <p className={prose}>
            It is deliberately small. There are no templates or resume
            builders: you keep designing your resume however you like, and
            Rezume just gives it a permanent home on the web.
          </p>

          <h2 className={h2}>How it works</h2>
          <ol className="my-4 ml-5 list-decimal space-y-2 text-[15px] leading-relaxed text-neutral-700">
            {HOW_IT_WORKS.map((step) => (
              <li key={step.title} className="pl-1">
                <strong className="font-semibold text-neutral-900">
                  {step.title}.
                </strong>{" "}
                {step.body}
              </li>
            ))}
          </ol>

          <h2 className={h2}>What you get</h2>
          <ul className="my-4 ml-5 list-disc space-y-2 text-[15px] leading-relaxed text-neutral-700">
            {PRODUCT_FEATURES.map((feature) => (
              <li key={feature} className="pl-1">
                {feature}
              </li>
            ))}
          </ul>

          <h2 className={h2}>Who builds it</h2>
          <p className={prose}>
            Rezume is an independent product built and run by Liam Monaghan.
            Questions, feedback, or feature requests are welcome on X at{" "}
            <a
              href="https://x.com/lmon_25"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              @lmon_25
            </a>
            .
          </p>

          <h2 className={h2}>Learn more</h2>
          <p className={prose}>
            New to resume links? Start with{" "}
            <Link href="/guides/create-a-resume-link" className={link}>
              how to create a resume link
            </Link>
            , see{" "}
            <Link href="/guides/resume-link-for-linkedin" className={link}>
              how to add it to LinkedIn
            </Link>
            , or browse{" "}
            <Link href="/guides" className={link}>
              all guides
            </Link>
            .
          </p>

          <GuideCta source="about" />
        </article>
      </MarketingShell>
    </>
  );
}
