import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ImageOff, Loader2, X } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";

interface Props {
  query: string;
}

const MAX_IMAGES = 3;
const cache = new Map<string, string[]>();

// Curated Wikipedia article titles per region — we fetch the hero image
// (originalimage / thumbnail) from each summary to guarantee scenic photos
// of well-known places instead of random maps/flags from the state article.
const LANDMARKS: Record<string, string[]> = {
  "Andhra Pradesh": ["Tirumala Venkateswara Temple", "Araku Valley", "Borra Caves"],
  "Arunachal Pradesh": ["Tawang Monastery", "Sela Pass", "Ziro Valley"],
  Assam: ["Kaziranga National Park", "Kamakhya Temple", "Majuli"],
  Bihar: ["Mahabodhi Temple", "Nalanda mahavihara", "Vikramshila"],
  Chhattisgarh: ["Chitrakote Falls", "Tirathgarh Falls", "Bastar district"],
  Goa: ["Basilica of Bom Jesus", "Dudhsagar Falls", "Palolem Beach"],
  Gujarat: ["Rann of Kutch", "Somnath temple", "Statue of Unity"],
  Haryana: ["Sultanpur National Park", "Kurukshetra", "Pinjore Gardens"],
  "Himachal Pradesh": ["Rohtang Pass", "Shimla", "Manali"],
  "Jammu and Kashmir": ["Dal Lake", "Gulmarg", "Pahalgam"],
  "Jammu & Kashmir": ["Dal Lake", "Gulmarg", "Pahalgam"],
  Jharkhand: ["Hundru Falls", "Betla National Park", "Dassam Falls"],
  Karnataka: ["Mysore Palace", "Hampi", "Kodagu district"],
  Kerala: ["Alleppey", "Munnar", "Padmanabhaswamy Temple"],
  "Madhya Pradesh": ["Khajuraho Group of Monuments", "Sanchi Stupa", "Bhimbetka rock shelters"],
  Maharashtra: ["Gateway of India", "Ajanta Caves", "Ellora Caves"],
  Manipur: ["Loktak Lake", "Kangla Fort", "Shirui Kashong Peak"],
  Meghalaya: ["Nohkalikai Falls", "Cherrapunji", "Living root bridge"],
  Mizoram: ["Aizawl", "Phawngpui", "Reiek"],
  Nagaland: ["Kohima", "Hornbill Festival", "Dzükou Valley"],
  Odisha: ["Konark Sun Temple", "Jagannath Temple, Puri", "Chilika Lake"],
  Punjab: ["Golden Temple", "Wagah", "Jallianwala Bagh"],
  Rajasthan: ["Hawa Mahal", "Amer Fort", "Jaisalmer Fort"],
  Sikkim: ["Kangchenjunga", "Tsomgo Lake", "Rumtek Monastery"],
  "Tamil Nadu": ["Meenakshi Temple", "Brihadeeswarar Temple", "Marina Beach"],
  Telangana: ["Charminar", "Golconda Fort", "Ramoji Film City"],
  Tripura: ["Ujjayanta Palace", "Neermahal", "Unakoti"],
  "Uttar Pradesh": ["Taj Mahal", "Varanasi", "Fatehpur Sikri"],
  Uttarakhand: ["Nainital", "Kedarnath Temple", "Valley of Flowers National Park"],
  "West Bengal": ["Victoria Memorial, Kolkata", "Howrah Bridge", "Darjeeling"],
  Chandigarh: ["Rock Garden of Chandigarh", "Sukhna Lake", "Capitol Complex, Chandigarh"],
  Delhi: ["India Gate", "Red Fort", "Qutub Minar"],
  
  "Andaman & Nicobar Islands": ["Radhanagar Beach", "Cellular Jail", "Havelock Island"],
  Lakshadweep: ["Agatti Island", "Bangaram Island", "Kavaratti"],
};

async function fetchSummaryImage(title: string): Promise<string | null> {
  const enc = encodeURIComponent(title.replace(/ /g, "_"));
  try {
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${enc}`);
    if (!res.ok) return null;
    const data: { originalimage?: { source: string }; thumbnail?: { source: string } } =
      await res.json();
    return data.originalimage?.source ?? data.thumbnail?.source ?? null;
  } catch {
    return null;
  }
}

async function fetchStateImages(query: string): Promise<string[]> {
  const cached = cache.get(query);
  if (cached) return cached;
  const titles = LANDMARKS[query];
  if (titles && titles.length) {
    const results = await Promise.all(titles.map(fetchSummaryImage));
    const urls = results.filter((u): u is string => !!u).slice(0, MAX_IMAGES);
    cache.set(query, urls);
    return urls;
  }
  // Fallback: pull the region's own page hero image only.
  const hero = await fetchSummaryImage(query);
  const urls = hero ? [hero] : [];
  cache.set(query, urls);
  return urls;
}

export function StateImageCarousel({ query }: Props) {
  const [images, setImages] = useState<string[] | null>(null);
  const [error, setError] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [api, setApi] = useState<CarouselApi | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!api) return;
    setSelectedIndex(api.selectedScrollSnap());
    const onSelect = () => setSelectedIndex(api.selectedScrollSnap());
    api.on("select", onSelect);
    api.on("reInit", onSelect);
    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  useEffect(() => {
    let cancelled = false;
    setImages(null);
    setError(false);
    fetchStateImages(query)
      .then((imgs) => {
        if (!cancelled) setImages(imgs);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  if (error || (images && images.length === 0)) {
    return (
      <div className="flex h-40 items-center justify-center gap-2 rounded-xl border border-[color:var(--gold-border)] bg-[color:var(--ivory-deep)]/60 text-sm text-[color:var(--text-muted)] sm:h-52">
        <ImageOff className="h-4 w-4" aria-hidden="true" /> No images available
      </div>
    );
  }

  if (!images) {
    return (
      <div role="status" className="flex h-40 items-center justify-center rounded-xl border border-[color:var(--gold-border)] bg-[color:var(--ivory-deep)]/60 text-[color:var(--text-muted)] sm:h-52">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        <span className="sr-only">Loading photos of {query}</span>
      </div>
    );
  }

  return (
    <>
      <Carousel opts={{ loop: true }} setApi={setApi} className="w-full" aria-label={`${query} photos`}>
        <CarouselContent>
          {images.map((src, i) => (
            <CarouselItem key={src}>
              <button
                type="button"
                onClick={() => setLightbox(src)}
                className="group block w-full overflow-hidden rounded-xl border border-[color:var(--gold-border)] bg-[color:var(--ivory-deep)]/60"
                aria-label={`Open photo ${i + 1} of ${query}`}
              >
                <img
                  src={src}
                  alt={`${query}, photo ${i + 1}`}
                  loading="lazy"
                  className="h-40 w-full cursor-zoom-in object-cover transition duration-300 group-hover:scale-[1.02] sm:h-56 md:h-64"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                />
              </button>
            </CarouselItem>
          ))}
        </CarouselContent>
        {images.length > 1 && (
          <>
            <CarouselPrevious className="left-2 h-11 w-11 border-transparent bg-[color:var(--gold)] text-[color:var(--ink)] hover:bg-[color:var(--gold-deep)] hover:text-[color:var(--ivory)]" />
            <CarouselNext className="right-2 h-11 w-11 border-transparent bg-[color:var(--gold)] text-[color:var(--ink)] hover:bg-[color:var(--gold-deep)] hover:text-[color:var(--ivory)]" />
          </>
        )}
      </Carousel>
      {images.length > 1 && (
        <div className="mt-1 flex items-center justify-center" role="group" aria-label={`${query} photo pagination`}>
          {images.map((_, i) => {
            const active = i === selectedIndex;
            return (
              <button
                key={i}
                type="button"
                aria-pressed={active}
                aria-label={`Go to photo ${i + 1}`}
                onClick={() => api?.scrollTo(i)}
                className="flex h-11 w-11 items-center justify-center rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 rounded-full transition-all ${
                    active
                      ? "w-6 bg-[color:var(--gold-deep)]"
                      : "w-2 bg-[color:var(--gold-deep)]/60 hover:bg-[color:var(--gold-deep)]"
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}

      <Dialog.Root
        open={lightbox !== null}
        onOpenChange={(open) => {
          if (!open) setLightbox(null);
        }}
      >
        {lightbox ? (
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[1100] bg-[color:var(--ink)]/85 backdrop-blur-sm" />
            <Dialog.Content
              className="fixed inset-0 z-[1101] flex items-center justify-center p-4"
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
              onClick={(event) => {
                if (event.target === event.currentTarget) setLightbox(null);
              }}
            >
              <Dialog.Title className="sr-only">Enlarged photo of {query}</Dialog.Title>
              <Dialog.Description className="sr-only">
                Press Escape or use the close button to return to the region details.
              </Dialog.Description>
              <Dialog.Close
                className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-[color:var(--gold)] text-[color:var(--ink)] shadow transition hover:bg-[color:var(--gold-deep)] hover:text-[color:var(--ivory)]"
                aria-label="Close enlarged photo"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </Dialog.Close>
              <img
                src={lightbox}
                alt={query}
                className="max-h-[92vh] max-w-[95vw] rounded-lg object-contain shadow-2xl"
              />
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </Dialog.Root>
    </>
  );
}

export default StateImageCarousel;
