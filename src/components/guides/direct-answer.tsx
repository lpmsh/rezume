/**
 * Short, product-neutral answer to the page's question, placed directly under
 * the H1 in MDX: `<DirectAnswer>Two or three sentences.</DirectAnswer>`.
 */
export function DirectAnswer({ children }: { children: React.ReactNode }) {
  return (
    <section
      aria-label="Short answer"
      className="my-6 rounded-2xl border border-violet-100 bg-violet-50/50 px-5 py-4 text-[15px] leading-relaxed text-neutral-800 [&>p]:my-0 [&>p+p]:mt-3"
    >
      {children}
    </section>
  );
}
