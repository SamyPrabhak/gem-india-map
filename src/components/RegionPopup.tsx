import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { toRegionSlug } from "@/lib/regionSlug";
import { X, ArrowLeft } from "lucide-react";
import type { JewelryInfo } from "@/data/jewelry";
import { StateImageCarousel } from "@/components/StateImageCarousel";
import { StateSummary } from "@/components/StateSummary";
import { JewelryPieceImage } from "@/components/JewelryPieceImage";
import { JewelryPieceDetails } from "@/components/JewelryPieceDetails";
import { ImageLightbox } from "@/components/ImageLightbox";
import { StylePhoto } from "@/components/StylePhoto";
import { getCsvRegion, getPopupPieces } from "@/data/csvJewelry";



interface Props {
  info: JewelryInfo | null;
  onClose: () => void;
}

export function RegionPopup({ info, onClose }: Props) {
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  if (!info) return null;

  const csv = getCsvRegion(info.name);

  const groupLabel =
    info.group === "state" ? "State" : info.group === "ut" ? "Union Territory" : "Islands";


  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1000] bg-[color:var(--ink)]/40 backdrop-blur-sm" />
        <Dialog.Content
          className="fixed inset-0 z-[1001] flex h-dvh w-full max-w-2xl flex-col overflow-hidden border border-[color:var(--gold-border)] bg-[color:var(--ivory)] shadow-2xl sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-auto sm:max-h-[90dvh] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl"
          onOpenAutoFocus={() => {
            returnFocusRef.current = document.activeElement as HTMLElement | null;
          }}
          onCloseAutoFocus={(event) => {
            const target = returnFocusRef.current;
            if (target?.isConnected) {
              event.preventDefault();
              target.focus();
            }
          }}
          onEscapeKeyDown={(event) => {
            if (lightbox) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (lightbox) event.preventDefault();
          }}
        >
        {/* Header */}
        <div className="sticky top-0 z-10 grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b border-[color:var(--gold-border)] bg-[color:var(--ivory)] px-4 py-4 sm:px-8 sm:py-6">
          <div className="min-w-0">
            <p className="label-gold">
              {groupLabel}
            </p>
            <Dialog.Title asChild>
              <h1 className="mt-1 break-words font-display text-3xl leading-tight text-[color:var(--ink)] sm:text-5xl md:text-6xl">
                {info.name}
              </h1>
            </Dialog.Title>
            <Dialog.Description asChild>
              <p className="mt-1 text-sm text-[color:var(--text-muted)] sm:text-base">
                Capital: <span className="text-[color:var(--text-secondary)]">{info.capital}</span>
              </p>
            </Dialog.Description>
          </div>
          <Dialog.Close
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[color:var(--text-muted)] transition hover:bg-[color:var(--gold)]/10 hover:text-[color:var(--ink)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </Dialog.Close>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-8 sm:py-8">
          {/* About */}
          <section className="mt-2">
            <h2 className="label-gold">
              About the {info.group === "island" ? "Region" : groupLabel}
            </h2>
            <div className="mt-4">
              <StateImageCarousel query={info.name} />
            </div>
            <StateSummary
              query={info.name}
              fallback={info.about}
              override={csv?.about ?? info.aboutOverride}
            />

          </section>

          {/* Jewellery data from spreadsheet */}
          <JewelryPieceDetails stateName={info.name} />



          {/* Famous Jewellery Styles */}
          <section className="mt-8">
            <h2 className="font-serif text-xl text-[color:var(--ink)] sm:text-2xl">
              Famous Jewellery Styles
            </h2>
            <div className="mt-4 flex flex-col gap-3">
              {csv
                ? getPopupPieces(csv).map((p) => (
                    <article
                      key={p.name}
                      className="rounded-xl border border-[color:var(--gold-border)] bg-[color:var(--ivory-deep)] p-4 shadow-sm transition hover:border-[color:var(--gold)] hover:shadow-md sm:p-5"
                    >
                      <h3 className="min-w-0 break-words font-serif text-2xl leading-tight text-[color:var(--ink)] sm:text-3xl">
                        {p.name}
                      </h3>
                      <figure className="mt-3">
                        <div className="relative mx-auto aspect-[4/5] w-full max-w-xs overflow-hidden rounded-xl border border-[color:var(--gold-border)]">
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
                  ))
                : info.styles.map((s, idx) => (
                <article
                  key={s.name}
                  className="rounded-xl border border-[color:var(--gold-border)] bg-[color:var(--ivory-deep)] p-4 shadow-sm transition hover:border-[color:var(--gold)] hover:shadow-md sm:p-5"
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-serif text-2xl leading-tight text-[color:var(--ink)] sm:text-3xl">
                        {s.name}
                      </h3>
                      <p className="text-xs italic text-[color:var(--gold-deep)] sm:text-sm">
                        {s.tagline}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--text-secondary)]">
                    {s.description}
                  </p>
                  <JewelryPieceImage
                    regionName={info.name}
                    styleName={idx === 0 ? undefined : s.name}
                    imageUrl={s.imageUrl}
                    sourceLabel={s.sourceLabel}
                  />
                </article>
              ))}
            </div>
            <div className="mt-5 flex justify-center">
              <Link
                to="/state/$slug"
                params={{ slug: toRegionSlug(info.name) }}
                onClick={onClose}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[color:var(--gold)] px-5 py-2.5 font-sans text-sm font-medium text-[color:var(--gold-deep)] transition hover:bg-[color:var(--gold)] hover:text-[color:var(--ink)]"
              >
                View More
              </Link>
            </div>
          </section>



        </div>

        {/* Footer actions */}
        <div className="sticky bottom-0 z-10 flex shrink-0 flex-col-reverse gap-3 border-t border-[color:var(--gold-border)] bg-[color:var(--ivory)] px-4 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-8">
          <button
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[color:var(--gold)] px-5 py-3 font-sans text-sm font-medium text-[color:var(--ink)] shadow transition hover:bg-[color:var(--gold-deep)] hover:text-[color:var(--ivory)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to Map
          </button>
        </div>
        </Dialog.Content>
      </Dialog.Portal>
      <ImageLightbox
        src={lightbox?.src ?? null}
        alt={lightbox?.alt ?? info.name}
        onClose={() => setLightbox(null)}
      />
    </Dialog.Root>
  );
}

export default RegionPopup;
