import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { getRegionBySlug } from "@/lib/regionSlug";
import { getCsvRegion } from "@/data/csvJewelry";
import { ImageLightbox } from "@/components/ImageLightbox";
import { RegionNotFound } from "@/components/RegionNotFound";
import { StylePhoto } from "@/components/StylePhoto";

export const Route = createFileRoute("/state/$slug")({
  staticData: { sitemap: true },
  loader: ({ params }) => {
    const info = getRegionBySlug(params.slug);
    if (!info) throw notFound();
    return { name: info.name };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Region not found | The Jewels of India" }, { name: "robots", content: "noindex" }],
      };
    }
    const title = `${loaderData.name} Jewellery | The Jewels of India`;
    const description = `Famous traditional jewellery styles of ${loaderData.name}, with images, descriptions and sources.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: RegionNotFound,
  component: StatePage,
});

function StatePage() {
  const { slug } = Route.useParams();
  const info = getRegionBySlug(slug);
  if (!info) return <RegionNotFound />;
  const csv = getCsvRegion(info.name);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);

  const groupLabel =
    info.group === "state" ? "State" : info.group === "ut" ? "Union Territory" : "Islands";

  const pieces = csv
    ? csv.pieces.map((p) => ({
        name: p.name,
        description: p.description,
        imageUrl: p.imageUrl,
        source: p.source,
      }))
    : info.styles.map((s) => ({
        name: s.name,
        description: s.description,
        imageUrl: s.imageUrl ?? "",
        source: s.sourceLabel ?? "",
      }));

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-dvh"
      style={{
        color: "var(--ink)",
      }}
    >
      <div className="mx-auto max-w-7xl px-[11px] py-6 sm:px-[17px] sm:py-10">
        <Link
          to="/"
          search={{ region: slug }}
          className="inline-flex min-h-11 items-center gap-2 text-sm text-[color:var(--text-muted)] transition hover:text-[color:var(--gold-text)]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Map
        </Link>

        <header className="mt-6">
          <p className="label-gold">
            {groupLabel}
          </p>
          <h1 className="mt-2 font-display text-4xl leading-tight sm:text-6xl">{info.name}</h1>
          <p className="mt-2 text-sm text-[color:var(--text-muted)] sm:text-base">
            Capital: <span className="text-[color:var(--text-secondary)]">{info.capital}</span>
          </p>
          <div className="mt-5 h-px w-24 bg-[color:var(--gold)]" />
        </header>

        <section className="mt-8">
          <h2 className="font-serif text-2xl text-[color:var(--ink)] sm:text-3xl">
            Famous Jewellery Styles
          </h2>

          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pieces.map((p) => (
              <article
                key={p.name}
                className="rounded-2xl border border-[color:var(--gold-border)] bg-[color:var(--ivory-deep)] p-5 shadow-sm transition hover:border-[color:var(--gold)] hover:shadow-md"
              >
                <h3 className="min-w-0 break-words font-serif text-2xl leading-tight text-[color:var(--ink)] sm:text-3xl">
                  {p.name}
                </h3>

                <figure className="mt-4">
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-[color:var(--gold-border)]">
                    <StylePhoto name={p.name} region={info.name} imageUrl={p.imageUrl} onOpen={setLightbox} />
                  </div>

                  {p.source ? (
                    <figcaption className="mt-2 text-center text-[11px] text-[color:var(--text-muted)]">
                      Source:{" "}
                      {/^https?:\/\//i.test(p.source) ? (
                        <a
                          href={p.source}
                          target="_blank"
                          rel="noreferrer"
                          className="underline decoration-[color:var(--gold)]/50"
                        >
                          {p.source.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0]}
                        </a>
                      ) : (
                        <span>{p.source}</span>
                      )}
                    </figcaption>
                  ) : null}
                </figure>

                <p className="mt-3 text-sm leading-relaxed text-[color:var(--text-secondary)]">
                  {p.description}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <ImageLightbox
        src={lightbox?.src ?? null}
        alt={lightbox?.alt ?? info.name}
        onClose={() => setLightbox(null)}
      />
    </main>
  );
}
