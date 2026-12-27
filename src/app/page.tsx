import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  JsonLd,
  buildMetadata,
  faqPageSchema,
  softwareApplicationSchema,
} from "@/lib/seo";
import { getAllGuides } from "@/lib/content/guides";
import {
  HOME_FAQ,
  HOW_IT_WORKS,
  PRODUCT_FEATURES,
  PRODUCT_SUMMARY,
} from "@/lib/content/site";
import { SlugClaim } from "@/components/home/slug-claim";
import { HeaderActions } from "@/components/home/header-actions";
import { FaqSection } from "@/components/guides/faq-section";
import { ValueProps } from "@/components/guides/value-props";
import { SiteFooter } from "@/components/guides/marketing-shell";

export const metadata = buildMetadata({
  title: "Rezume | Your resume, one link. Free resume hosting",
  absoluteTitle: true,
  description:
    "Free resume hosting: upload your PDF, claim rezume.so/yourname, and share one permanent link. Update your resume anytime, the URL never changes. See who views it.",
  canonical: "/",
});

export default async function LandingPage() {
  const guides = await getAllGuides();
  const featuredGuides = guides.filter(
    (g) => g.frontmatter.cluster !== "audience",
  );
  const audienceGuides = guides.filter(
    (g) => g.frontmatter.cluster === "audience",
  );

  return (
    <div className="w-full min-h-dvh flex flex-col items-center">
      <JsonLd
        data={[
          softwareApplicationSchema({
            description: PRODUCT_SUMMARY,
            featureList: PRODUCT_FEATURES,
          }),
          faqPageSchema(
            HOME_FAQ.map((item) => ({ question: item.q, answer: item.a })),
          ),
        ]}
      />
      <div className="px-4 py-4 max-w-xl w-full flex flex-col">
        <header className="w-full flex justify-between items-center">
          <Link href="/" className="flex items-center gap-x-2">
            <div className="size-5 bg-violet-500 rounded-md" />
            <span className="text-sm font-semibold text-black">Rezume</span>
          </Link>
          <nav className="flex items-center gap-x-3 text-sm">
            <Link
              href="/guides"
              className="text-neutral-500 hover:text-black transition-colors"
            >
              Guides
            </Link>
            <HeaderActions />
          </nav>
        </header>

        <main>
          <section className="min-h-[60dvh] flex flex-col justify-center pt-16 pb-8">
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
              Your resume, one link.
            </h1>
            <p className="mt-3 text-neutral-800 text-base leading-relaxed">
              One link for your resume. Upload a PDF, claim your URL, share it
              anywhere. Update anytime, the link never changes.
            </p>
            <SlugClaim />
            <p className="text-xs text-neutral-400">
              Free. Sign in with Google to claim your link.
            </p>
          </section>

          <section aria-labelledby="how-it-works" className="py-10">
            <h2
              id="how-it-works"
              className="text-xl font-semibold tracking-tight text-neutral-900"
            >
              How it works
            </h2>
            <ol className="mt-5 space-y-5">
              {HOW_IT_WORKS.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-sm font-semibold text-violet-600">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[15px] font-medium text-neutral-900">
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-neutral-500">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="why-a-link" className="py-10">
            <h2
              id="why-a-link"
              className="text-xl font-semibold tracking-tight text-neutral-900"
            >
              Why a resume link beats a PDF attachment
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-neutral-600">
              {PRODUCT_SUMMARY}
            </p>
            <ValueProps />
            <ul className="ml-5 list-disc space-y-2 text-[15px] leading-relaxed text-neutral-700">
              {PRODUCT_FEATURES.map((feature) => (
                <li key={feature} className="pl-1">
                  {feature}
                </li>
              ))}
            </ul>
          </section>

          <FaqSection items={HOME_FAQ} />

          {guides.length > 0 && (
            <section aria-labelledby="guides" className="py-12">
              <h2
                id="guides"
                className="text-xl font-semibold tracking-tight text-neutral-900"
              >
                Guides to sharing your resume online
              </h2>
              <ul className="mt-4 divide-y divide-neutral-100 border-y border-neutral-100">
                {featuredGuides.map((guide) => (
                  <li key={guide.frontmatter.slug}>
                    <Link
                      href={`/guides/${guide.frontmatter.slug}`}
                      className="group flex items-center justify-between gap-3 py-3 text-[15px] text-neutral-800 transition-colors hover:text-violet-600"
                    >
                      {guide.frontmatter.title}
                      <ArrowUpRight className="size-4 shrink-0 text-neutral-300 transition-colors group-hover:text-violet-500" />
                    </Link>
                  </li>
                ))}
              </ul>
              {audienceGuides.length > 0 && (
                <p className="mt-4 text-sm leading-relaxed text-neutral-500">
                  By profession:{" "}
                  {audienceGuides.map((guide, i) => (
                    <span key={guide.frontmatter.slug}>
                      {i > 0 && ", "}
                      <Link
                        href={`/guides/${guide.frontmatter.slug}`}
                        className="text-violet-600 underline decoration-violet-200 underline-offset-2 hover:text-violet-700"
                      >
                        {guide.frontmatter.title.replace(/^The best resume link for /i, "")}
                      </Link>
                    </span>
                  ))}
                  .{" "}
                  <Link
                    href="/guides"
                    className="font-medium text-neutral-700 hover:text-black"
                  >
                    All guides →
                  </Link>
                </p>
              )}
            </section>
          )}
        </main>

        <SiteFooter className="pb-6 pt-4" />
      </div>
    </div>
  );
}
