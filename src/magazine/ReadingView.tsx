import type { Issue, Page } from "@/content/issues";

function Img({ src, alt, credit }: { src: string | undefined; alt: string; credit: string | undefined }) {
  if (!src) return null;
  return (
    <figure className="my-6">
      <img src={src} alt={alt} loading="lazy" className="w-full rounded-sm" />
      {credit && <figcaption className="mt-1 font-sans text-xs uppercase tracking-widest text-muted-foreground">{credit}</figcaption>}
    </figure>
  );
}

function PageBlock({ page, n }: { page: Page; n: number }) {
  const label = page.section ?? page.type;
  return (
    <section id={`read-page-${n}`} aria-label={`Page ${n}`} className="border-b border-border py-10">
      <p className="font-sans text-xs uppercase tracking-[0.25em] text-primary">
        Page {n} · {label}
      </p>
      {page.type === "cover" && (
        <>
          <h2 className="mt-2 font-display text-4xl">{n === 1 ? "Front cover" : "Back cover"}</h2>
          {page.coverLines?.length ? (
            <ul className="mt-4 space-y-1">
              {page.coverLines.map((c) => (
                <li key={c.text}><strong>{c.kicker}:</strong> {c.text}</li>
              ))}
            </ul>
          ) : null}
        </>
      )}
      {page.type === "ad" && (
        <p className="mt-2 italic text-muted-foreground">Advertisement: {page.brand}: {page.tagline} {page.smallprint}</p>
      )}
      {page.kicker && <p className="mt-2 font-sans text-sm uppercase tracking-widest">{page.kicker}</p>}
      {page.title && page.type !== "photo" && <h2 className="mt-2 font-display text-4xl leading-tight">{page.title}</h2>}
      {page.dek && <p className="mt-3 text-xl italic">{page.dek}</p>}
      {page.byline && <p className="mt-2 font-sans text-sm text-muted-foreground">{page.byline}</p>}
      {page.type !== "ad" && <Img src={page.image ?? page.portrait} alt={page.caption ?? page.title ?? ""} credit={page.credit} />}
      {page.caption && page.type !== "toc" && <p className="text-sm italic text-muted-foreground">{page.caption}</p>}
      {page.intro && <p className="mt-4 text-lg">{page.intro}</p>}
      {page.entries && (
        <ol className="mt-4 space-y-2">
          {page.entries.map((e) => (
            <li key={e.page}>
              <a href={`#read-page-${e.page}`} className="underline-offset-4 hover:underline">
                <span className="font-sans text-primary">{e.page}</span>: <strong>{e.title}</strong>. {e.dek}
              </a>
            </li>
          ))}
        </ol>
      )}
      {page.pullQuote && <blockquote className="my-6 border-l-2 border-primary pl-4 font-display text-2xl italic">“{page.pullQuote}”</blockquote>}
      {page.paragraphs?.map((p, i) => (
        <p key={i} className="mt-4 text-lg leading-relaxed">{p}</p>
      ))}
      {page.qa?.map((x, i) => (
        <div key={i} className="mt-5">
          <p className="font-sans font-bold text-primary">{x.q}</p>
          <p className="mt-1 text-lg leading-relaxed">{x.a}</p>
        </div>
      ))}
      {page.items && (
        <ul className="mt-4 space-y-4">
          {page.items.map((it, i) => (
            <li key={i}>
              {it.category && <span className="font-sans text-xs uppercase tracking-widest text-primary">{it.category} · </span>}
              <strong>{it.headline ?? it.title}</strong>
              {it.meta && <span className="text-muted-foreground"> ({it.meta})</span>}
              <p>{it.body}</p>
            </li>
          ))}
        </ul>
      )}
      {page.signature && <p className="mt-6 font-display text-2xl italic">{page.name}, {page.role}</p>}
      {page.end && <p aria-hidden className="mt-4 text-primary">■</p>}
    </section>
  );
}

export function ReadingView({ issue, onClose }: { issue: Issue; onClose: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Reading mode" className="fixed inset-0 z-50 overflow-y-auto bg-background text-foreground">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background/95 px-6 py-3 backdrop-blur">
        <span className="font-display text-xl tracking-tight">{issue.masthead} <span className="font-sans text-sm text-muted-foreground">{issue.issueNumber} · {issue.date}</span></span>
        <button onClick={onClose} className="rounded-full bg-primary px-4 py-1.5 font-sans text-sm text-primary-foreground">Back to 2026</button>
      </div>
      <article className="mx-auto max-w-2xl px-6 pb-24 font-serif">
        {issue.pages.map((p, i) => (
          <PageBlock key={i} page={p} n={i + 1} />
        ))}
      </article>
    </div>
  );
}
