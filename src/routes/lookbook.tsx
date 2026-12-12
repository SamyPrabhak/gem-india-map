import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { ImageLightbox } from "@/components/ImageLightbox";
import { StylePhoto } from "@/components/StylePhoto";
import { csvRegions } from "@/data/csvJewelry";
import { toRegionSlug } from "@/lib/regionSlug";

const title = "Lookbook | The Jewels of India";
const description =
  "Explore a visual lookbook of India's regional jewellery traditions, from Rajasthani Borla to Tamil Nadu Jadanagam, with photographs and cultural stories.";

const selections = [
  { region: "Rajasthan", piece: "Borla / Maang tikka" },
  { region: "Tamil Nadu", piece: "Jadanagam (Hair Accessory)" },
  { region: "Punjab", piece: "ChandBali" },
  { region: "Maharashtra", piece: "Brahmani Nath" },
  { region: "Kerala", piece: "Palakka mala" },
  { region: "West Bengal", piece: "Mantasha" },
  { region: "Assam", piece: "Loka Paro" },
  { region: "Gujarat", piece: "Kundan Butti" },
  { region: "Karnataka", piece: "Gandaberunda pendant" },
  { region: "Telangana", piece: "Guttapusalu Necklace" },
  { region: "Jammu & Kashmir", piece: "Dejihor" },
  { region: "Nagaland", piece: "Naga Beaded Jewelry" },
];

const lookbookItems = selections.flatMap((selection) => {
  const region = csvRegions.find((item) => item.state === selection.region);
  const piece = region?.pieces.find((item) => item.name === selection.piece);
  return region && piece ? [{ ...piece, region: region.state }] : [];
});

const regions = lookbookItems.map((item) => item.region);

export const Route = createFileRoute("/lookbook")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://jewelsofindiamap.com/lookbook" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://jewelsofindiamap.com/lookbook" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Lookbook",
          description,
          url: "https://jewelsofindiamap.com/lookbook",
          isPartOf: {
            "@type": "WebSite",
            name: "The Jewels of India",
            url: "https://jewelsofindiamap.com",
          },
        }),
      },
    ],
  }),
  component: LookbookPage,
});

function LookbookPage() {
  const [region, setRegion] = useState("All regions");
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const items = region === "All regions" ? lookbookItems : lookbookItems.filter((item) => item.region === region);

  return (
    <main className="min-h-screen text-[color:var(--ink)]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <header className="mx-auto max-w-3xl text-center">
          <p className="label-gold">A visual journey across India</p>
          <h1 className="mt-3 font-display text-4xl leading-tight sm:text-6xl md:text-7xl">Lookbook</h1>
          <div className="mx-auto mt-5 h-px w-10 bg-[color:var(--gold)]" aria-hidden="true" />
          <p className="mt-5 font-serif text-base leading-relaxed text-[color:var(--text-secondary)] sm:text-lg">
            Jewellery as memory, identity, and art. Discover the details and regional stories behind each piece.
          </p>
        </header>

        <section className="mt-10 border-y border-[color:var(--gold-border)] py-5 sm:mt-14" aria-label="Lookbook filters">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="label-gold" aria-live="polite">
              {items.length} {items.length === 1 ? "piece" : "pieces"} in view
            </p>
            <label className="flex w-full items-center gap-3 sm:w-auto">
              <span className="shrink-0 font-serif text-sm text-[color:var(--text-secondary)]">Explore by region</span>
              <select
                value={region}
                onChange={(event) => setRegion(event.target.value)}
                className="min-h-11 min-w-0 flex-1 rounded-full border border-[color:var(--gold-border)] bg-[color:var(--ivory)] px-4 py-2 font-serif text-sm text-[color:var(--ink)] outline-none transition focus:border-[color:var(--gold)] focus:ring-1 focus:ring-[color:var(--gold)] sm:flex-none"
              >
                <option>All regions</option>
                {regions.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3" aria-label="Jewellery Lookbook">
          {items.map((item) => (
            <article key={`${item.region}-${item.name}`} className="min-w-0 border-t border-[color:var(--gold-border)] pt-3">
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="label-gold">{item.region}</p>
                <span className="font-serif text-xs text-[color:var(--text-muted)]" aria-hidden="true">
                  {String(lookbookItems.indexOf(item) + 1).padStart(2, "0")}
                </span>
              </div>
              <figure>
                <div className="lookbook-photo relative aspect-[4/5] w-full overflow-hidden border border-[color:var(--gold-border)] bg-[color:var(--ivory-deep)]">
                  <StylePhoto name={item.name} region={item.region} imageUrl={item.imageUrl} onOpen={setLightbox} />
                </div>
                <figcaption className="mt-4">
                  <h2 className="break-words font-serif text-2xl leading-tight text-[color:var(--ink)]">{item.name}</h2>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[color:var(--text-secondary)]">{item.description}</p>
                  {item.source ? (
                    <p className="mt-3 text-[11px] text-[color:var(--text-muted)]">
                      Source:{" "}
                      {/^https?:\/\//i.test(item.source) ? (
                        <a
                          href={item.source}
                          target="_blank"
                          rel="noreferrer"
                          className="underline decoration-[color:var(--gold)]/50 underline-offset-2"
                        >
                          {item.source.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0]}
                        </a>
                      ) : (
                        item.source
                      )}
                    </p>
                  ) : null}
                </figcaption>
              </figure>
              <Link
                to="/state/$slug"
                params={{ slug: toRegionSlug(item.region) }}
                className="mt-5 inline-flex min-h-11 items-center gap-1.5 font-serif text-sm text-[color:var(--gold-deep)] transition-colors hover:text-[color:var(--gold)]"
              >
                Discover {item.region} <ArrowUpRight className="h-4 w-4" />
              </Link>
            </article>
          ))}
        </section>
      </div>

      <ImageLightbox
        src={lightbox?.src ?? null}
        alt={lightbox?.alt ?? "Traditional Indian jewellery"}
        onClose={() => setLightbox(null)}
      />
    </main>
  );
}
