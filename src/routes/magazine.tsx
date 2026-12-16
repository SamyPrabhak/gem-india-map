import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  LoaderCircle,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { Issue, Page } from "@/content/issues";
import { flippedForPage, leafCount, parsePageHash, spreadLabel, visiblePages } from "@/magazine/leafMath";
import { playFlip } from "@/magazine/sound";
import type { SceneHandlers, SceneState } from "@/magazine/MagazineScene";
import { ReadingView } from "@/magazine/ReadingView";
import { PasswordDialog } from "@/magazine/PasswordDialog";
import { getMagazineIssue } from "@/lib/magazine.functions";
import { previewIssue, publicIssue } from "@/magazine/publicIssue";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";

const MagazineScene = lazy(() => import("@/magazine/MagazineScene").then((module) => ({ default: module.MagazineScene })));
const title = "The Living Magazine | The Jewels of India";
const description = "Turn the pages of The Living Magazine, a three-dimensional editorial journey through India's regional jewellery traditions.";

export const Route = createFileRoute("/magazine")({
  ssr: false,
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { property: "og:url", content: "https://jewelsofindiamap.com/magazine" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://jewelsofindiamap.com/magazine" }],
  }),
  component: MagazineReader,
});

function thumbOf(page: Page) {
  return page.image ?? page.portrait ?? page.items?.find((item) => item.image)?.image;
}

function Thumb({ page, number }: { page: Page; number: number }) {
  const src = thumbOf(page);
  return (
    <span className="relative block h-14 w-10 overflow-hidden bg-paper">
      {src ? (
        <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <span className="block p-1 text-left font-display text-[7px] leading-tight text-ink">{page.title}</span>
      )}
      <span className="absolute bottom-0 right-0 bg-background/80 px-0.5 font-sans text-[8px] text-foreground">{number}</span>
    </span>
  );
}

function MagazineReader() {
  const initialPage = useRef(parsePageHash(window.location.hash) ?? 1);
  const [issue, setIssue] = useState<Issue>(publicIssue);
  const [access, setAccess] = useState<"checking" | "locked" | "unlocked">("checking");
  const [accessOpen, setAccessOpen] = useState(false);
  const [flipped, setFlipped] = useState(() => flippedForPage(Math.min(initialPage.current, 3), publicIssue.pages.length));
  const [side, setSide] = useState<"left" | "right">(() => initialPage.current === 2 ? "left" : "right");
  const [zoom, setZoom] = useState<SceneState["zoom"]>(null);
  const [muted, setMuted] = useState(false);
  const [thumbs, setThumbs] = useState(false);
  const [toc, setToc] = useState(false);
  const [reading, setReading] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [ready, setReady] = useState(false);
  const mobile = useIsMobile();
  const jumpTimer = useRef<number | null>(null);
  const pendingPage = useRef<number | null>(initialPage.current > 3 ? initialPage.current : null);
  const pages = issue.pages.length;
  const leafTotal = leafCount(pages);

  const state = useRef<SceneState>({ flipped, mobile, side, zoom });
  state.current = { flipped, mobile, side, zoom };

  const sound = useCallback((volume?: number) => {
    if (!muted) playFlip(volume);
  }, [muted]);

  const requestPage = useCallback((page: number) => {
    pendingPage.current = page;
    setAccessOpen(true);
  }, []);

  const go = useCallback((nextFlipped: number, nextSide?: "left" | "right") => {
    if (jumpTimer.current !== null) {
      window.clearInterval(jumpTimer.current);
      jumpTimer.current = null;
    }
    const bounded = Math.max(0, Math.min(leafTotal, nextFlipped));
    if (bounded > 1 && access !== "unlocked") {
      requestPage(visiblePages(bounded, pages)[0] ?? 4);
      return;
    }
    if (bounded !== state.current.flipped) sound();
    setFlipped(bounded);
    setSide(bounded === 0 ? "right" : bounded === leafTotal ? "left" : nextSide ?? "left");
  }, [access, leafTotal, pages, requestPage, sound]);

  const next = useCallback(() => {
    const { flipped: current, side: currentSide, mobile: isMobile } = state.current;
    if (!isMobile) return go(current + 1);
    if (current === 0) return go(1, "left");
    if (currentSide === "left" && current < leafTotal) return setSide("right");
    if (current < leafTotal) go(current + 1, "left");
  }, [go, leafTotal]);

  const previous = useCallback(() => {
    const { flipped: current, side: currentSide, mobile: isMobile } = state.current;
    if (!isMobile) return go(current - 1);
    if (currentSide === "right" && current > 0) return setSide("left");
    if (current > 0) go(current - 1, "right");
  }, [go]);

  const jump = useCallback((page: number) => {
    const target = flippedForPage(page, pages);
    if (target > 1 && access !== "unlocked") {
      setToc(false);
      setThumbs(false);
      requestPage(page);
      return;
    }
    if (jumpTimer.current) window.clearInterval(jumpTimer.current);
    const targetSide: "left" | "right" = page === 1 ? "right" : page === pages || page % 2 === 0 ? "left" : "right";
    setToc(false);
    setThumbs(false);
    setZoom(null);
    jumpTimer.current = window.setInterval(() => {
      const current = state.current.flipped;
      if (current === target) {
        if (jumpTimer.current) window.clearInterval(jumpTimer.current);
        jumpTimer.current = null;
        setSide(target === 0 ? "right" : target === leafTotal ? "left" : targetSide);
        return;
      }
      if (!muted) playFlip(0.08);
      const nextFlipped = current + Math.sign(target - current);
      if (nextFlipped === target) {
        if (jumpTimer.current !== null) window.clearInterval(jumpTimer.current);
        jumpTimer.current = null;
        setSide(target === 0 ? "right" : target === leafTotal ? "left" : targetSide);
      }
      setFlipped(nextFlipped);
    }, 85);
  }, [access, leafTotal, muted, pages, requestPage]);

  const unlock = useCallback((fullIssue: Issue) => {
    setIssue(fullIssue);
    setAccess("unlocked");
    setAccessOpen(false);
    setReady(false);
    const requested = pendingPage.current ?? parsePageHash(window.location.hash);
    pendingPage.current = null;
    if (requested && requested > 3) {
      const target = flippedForPage(requested, fullIssue.pages.length);
      setFlipped(target);
      setSide(requested % 2 === 0 ? "left" : "right");
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMagazineIssue()
      .then((result) => {
        if (!active) return;
        if (result.unlocked) unlock(result.issue);
        else {
          setAccess("locked");
          if (pendingPage.current) setAccessOpen(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setAccess("locked");
        if (pendingPage.current) setAccessOpen(true);
      });
    return () => {
      active = false;
    };
  }, [unlock]);

  const handlers = useRef<SceneHandlers>(null as unknown as SceneHandlers);
  handlers.current = {
    canDrag: (direction) => {
      const { flipped: current, side: currentSide, mobile: isMobile } = state.current;
      if (direction > 0 && current >= leafTotal) return false;
      if (direction < 0 && current <= 0) return false;
      if (!isMobile) return true;
      return direction > 0 ? currentSide === "right" : currentSide === "left";
    },
    commit: (direction) => go(state.current.flipped + direction, direction > 0 ? "left" : "right"),
    turn: (direction) => (direction > 0 ? next() : previous()),
    swipe: (direction) => (direction > 0 ? next() : previous()),
    jump,
    zoom: (nextZoom) => setZoom((current) => (current ? null : nextZoom)),
  };

  const visible = visiblePages(flipped, pages);
  const currentPage = mobile ? (visible.length === 2 ? (side === "left" ? visible[0] : visible[1]) : visible[0]) : visible[0];
  useEffect(() => {
    if (currentPage && !(access !== "unlocked" && pendingPage.current)) {
      history.replaceState(null, "", `#page-${currentPage}`);
    }
  }, [access, accessOpen, currentPage]);

  useEffect(() => {
    const onHash = () => {
      const page = parsePageHash(window.location.hash);
      if (page && page !== currentPage) jump(page);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [currentPage, jump]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (reading || accessOpen) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        previous();
      } else if (event.key === "Escape") {
        setZoom(null);
        setToc(false);
        setThumbs(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [accessOpen, next, previous, reading]);

  useEffect(() => {
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => document.removeEventListener("fullscreenchange", onFullscreen);
  }, []);

  useEffect(() => () => {
    if (jumpTimer.current) window.clearInterval(jumpTimer.current);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };

  const tocPage = issue.pages.find((page) => page.type === "toc");
  const spreads: number[][] = Array.from({ length: leafTotal + 1 }, (_, index) => visiblePages(index, pages));
  const label = mobile ? `${currentPage ?? 1} / ${pages}` : spreadLabel(flipped, pages);
  const zoomKey = `${zoom}-${mobile}-${access}`;
  const buttonClass = "inline-flex h-9 w-9 items-center justify-center rounded-full text-foreground/80 transition hover:bg-foreground/10 hover:text-foreground disabled:opacity-30";

  return (
    <main className="magazine-shell fixed inset-0 overflow-hidden bg-background text-foreground" data-scene-ready={ready ? "" : undefined}>
      <h1 className="sr-only">The Living Magazine, The Jewels of India, Issue 01</h1>
      <div className="absolute inset-0 touch-none">
        <Suspense fallback={<div className="flex h-full items-center justify-center font-sans text-sm text-muted-foreground">Opening the issue</div>}>
          <MagazineScene
            key={access === "unlocked" ? "full-issue" : "preview-issue"}
            issue={issue}
            flipped={flipped}
            state={state}
            handlers={handlers}
            zoomKey={zoomKey}
            onReady={() => setReady(true)}
          />
        </Suspense>
      </div>

      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-4">
        <div className="pointer-events-auto min-w-0">
          <Link to="/" className="font-display text-xl leading-none tracking-tight transition hover:text-primary sm:text-2xl">JEWELS</Link>
          <p className="mt-1 hidden font-sans text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:block">Issue 01 · December 2026</p>
        </div>
        <div className="pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-card/75 p-1 shadow-float backdrop-blur-md">
          <Button variant="ghost" className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 font-sans text-sm hover:bg-foreground/10 sm:px-3" onClick={() => setToc(true)}>
            <List className="h-4 w-4" /> <span className="hidden lg:inline">Contents</span>
          </Button>
          <Button variant="ghost" className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 font-sans text-sm hover:bg-foreground/10 sm:px-3" onClick={() => setReading(true)}>
            <BookOpen className="h-4 w-4" /> <span className="hidden lg:inline">Reading mode</span>
          </Button>
          <Button variant="ghost" className={buttonClass} aria-label={muted ? "Turn sound on" : "Mute sound"} aria-pressed={muted} onClick={() => setMuted((value) => !value)}>
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" className={buttonClass} aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"} onClick={toggleFullscreen}>
            {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {access === "checking" && (
        <div className="absolute right-4 top-20 flex items-center gap-2 rounded-full bg-card/70 px-3 py-2 font-sans text-xs text-muted-foreground backdrop-blur">
          <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> Checking reader access
        </div>
      )}

      {thumbs && (
        <nav aria-label="Magazine spreads" className="absolute inset-x-0 bottom-20 flex justify-center px-4">
          <div className="flex max-w-full gap-2 overflow-x-auto rounded-xl border border-border bg-card/85 p-2 shadow-float backdrop-blur-md">
            {spreads.map((spread, index) => (
              <Button variant="ghost"
                key={index}
                onClick={() => jump(spread[0] ?? 1)}
                aria-label={`Go to page ${spread.join(" and ")}`}
                className={`flex h-auto shrink-0 gap-px rounded p-1 transition ${index === flipped ? "bg-primary/30 ring-1 ring-primary" : "hover:bg-foreground/10"}`}
              >
                {spread.map((number) => {
                  const page = issue.pages[number - 1];
                  return page ? <Thumb key={number} page={page} number={number} /> : null;
                })}
              </Button>
            ))}
          </div>
        </nav>
      )}

      <div className="absolute inset-x-0 bottom-4 flex justify-center px-3">
        <div className="flex items-center gap-1 rounded-full border border-border bg-card/80 p-1 shadow-float backdrop-blur-md">
          <Button variant="ghost" className={buttonClass} aria-label="Previous page" onClick={previous} disabled={flipped === 0 && side === "right"}><ChevronLeft className="h-5 w-5" /></Button>
          <span className="min-w-20 text-center font-sans text-sm tabular-nums sm:min-w-24" aria-live="polite">{label}</span>
          <Button variant="ghost" className={buttonClass} aria-label="Next page" onClick={next} disabled={flipped === leafTotal}><ChevronRight className="h-5 w-5" /></Button>
          <span className="mx-1 h-5 w-px bg-border" />
          <Button variant="ghost" className={buttonClass} aria-label="Show all spreads" aria-pressed={thumbs} onClick={() => setThumbs((value) => !value)}><LayoutGrid className="h-4 w-4" /></Button>
        </div>
      </div>

      {ready && flipped === 0 && !accessOpen && (
        <p className="pointer-events-none absolute inset-x-4 bottom-20 text-center font-sans text-xs text-muted-foreground">
          {mobile ? "Swipe to turn · double-tap to zoom" : "Drag a corner or click an edge to turn · arrow keys · double-click to zoom"}
        </p>
      )}

      {toc && tocPage && (
        <div role="dialog" aria-modal="true" aria-label="Contents" className="absolute inset-0 z-40 flex items-center justify-center bg-background/75 p-4 backdrop-blur-sm" onClick={() => setToc(false)}>
          <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-lg bg-paper p-6 text-ink shadow-float sm:p-8" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-accent-ink">Issue 01</p>
                <h2 className="mt-1 font-display text-5xl">Contents</h2>
              </div>
              <Button variant="ghost" aria-label="Close contents" className="rounded-full p-2 hover:bg-ink/10" onClick={() => setToc(false)}><X className="h-5 w-5" /></Button>
            </div>
            <ol className="mt-6 divide-y divide-ink/15">
              {tocPage.entries?.map((entry) => (
                <li key={entry.page}>
                  <Button variant="ghost" className="flex h-auto w-full justify-start gap-4 whitespace-normal py-3 text-left transition hover:opacity-70" onClick={() => jump(entry.page)}>
                    <span className="w-8 font-display text-2xl text-accent-ink">{String(entry.page).padStart(2, "0")}</span>
                    <span>
                      <span className="block font-sans text-[10px] uppercase tracking-[0.2em] opacity-60">{entry.section}</span>
                      <span className="block font-serif text-lg font-semibold">{entry.title}</span>
                      <span className="block font-serif text-sm italic opacity-70">{entry.dek}</span>
                    </span>
                  </Button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {reading && <ReadingView issue={access === "unlocked" ? issue : previewIssue} onClose={() => setReading(false)} />}
      {accessOpen && <PasswordDialog onClose={() => { pendingPage.current = null; setAccessOpen(false); }} onUnlock={unlock} />}
    </main>
  );
}
