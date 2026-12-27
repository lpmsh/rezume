import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { JsonLd, breadcrumbSchema, buildMetadata } from "@/lib/seo";
import { FREE_TOOLS, toolPath } from "@/lib/content/tools";
import { MarketingShell } from "@/components/guides/marketing-shell";

export const dynamic = "force-static";

export const metadata: Metadata = buildMetadata({
  title: "Free Resume Tools | Rezume (rezume.so)",
  absoluteTitle: true,
  description:
    "Free resume tools from Rezume (rezume.so): turn your resume link into a QR code for a printed resume or business card. No sign-up required.",
  canonical: "/tools",
  image: { title: "Free Resume Tools", subtitle: "From Rezume (rezume.so)" },
});

export default function ToolsIndexPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Tools", url: "/tools" },
        ])}
      />
      <MarketingShell>
        <div className="mx-auto w-full max-w-3xl px-4 py-10">
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Free resume tools
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-500">
            Small, free tools from Rezume (rezume.so) for sharing your resume.
            No sign-up, nothing stored.
          </p>

          <div
            className={`mt-8 grid gap-3 ${FREE_TOOLS.length > 1 ? "sm:grid-cols-2" : ""}`}
          >
            {FREE_TOOLS.map((tool) => (
              <Link
                key={tool.slug}
                href={toolPath(tool)}
                className="group rounded-2xl border border-neutral-200 bg-white p-5 transition-colors hover:border-violet-200 hover:bg-violet-50/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-base font-semibold text-neutral-900">
                    {tool.name}
                  </p>
                  <ArrowUpRight className="size-4 shrink-0 text-neutral-300 transition-colors group-hover:text-violet-500" />
                </div>
                <p className="mt-1 text-sm text-neutral-500">
                  {tool.description}
                </p>
              </Link>
            ))}
          </div>

          <p className="mt-10 text-sm text-neutral-500">
            Looking for how-tos?{" "}
            <Link
              href="/guides"
              className="text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-500"
            >
              Read the resume link guides
            </Link>
            .
          </p>
        </div>
      </MarketingShell>
    </>
  );
}
