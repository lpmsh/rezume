import type { GuideSource } from "@/lib/content/schema";

/** Visible list of the primary sources a guide's facts were checked against. */
export function GuideSources({ sources }: { sources: GuideSource[] }) {
  if (sources.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="mb-3 text-xl font-semibold tracking-tight text-neutral-900">
        Sources
      </h2>
      <ol className="ml-5 list-decimal space-y-1.5 text-sm text-neutral-600">
        {sources.map((source) => (
          <li key={source.url} className="pl-1">
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-violet-600 underline decoration-violet-200 underline-offset-2 transition-colors hover:text-violet-700"
            >
              {source.title}
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
