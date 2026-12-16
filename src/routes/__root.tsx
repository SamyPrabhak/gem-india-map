import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Menu, X } from "lucide-react";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col items-center justify-center px-4 py-12 text-center">
      <div className="relative flex flex-col items-center">
        {/* Diamond with shimmer, matching the splash animation */}
        <div className="relative h-24 w-24 sm:h-28 sm:w-28">
          <div className="diamond-glow absolute inset-0 rounded-full bg-[color:var(--gold)]/20 blur-2xl" />
          <div className="shimmer-bar pointer-events-none absolute inset-0 z-10 rounded-full" />
          <svg
            viewBox="0 0 120 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="relative h-full w-full drop-shadow-[0_14px_34px_rgba(201,162,75,0.35)]"
          >
            <path
              d="M28 40 Q60 34 92 40 L108 52 L60 112 L12 52 Z"
              fill="url(#diaFill404)"
              opacity="0.35"
            />
            <path
              d="M28 40 Q60 34 92 40 L108 52 L60 112 L12 52 Z"
              stroke="var(--gold)"
              strokeWidth="1.6"
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="none"
            />
            <path d="M12 52 L108 52" stroke="var(--gold)" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M40 37.5 L32 52" stroke="var(--gold)" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M60 34 L60 52" stroke="var(--gold)" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M80 37.5 L88 52" stroke="var(--gold)" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M32 52 L60 112" stroke="var(--gold)" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M60 52 L60 112" stroke="var(--gold)" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M88 52 L60 112" stroke="var(--gold)" strokeWidth="1.2" strokeLinecap="round" />
            <defs>
              <linearGradient id="diaFill404" x1="60" y1="34" x2="60" y2="112" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F5EDD8" />
                <stop offset="100%" stopColor="#C8A050" />
              </linearGradient>
            </defs>
          </svg>
          <span className="star-sparkle star-1">✦</span>
          <span className="star-sparkle star-2">✦</span>
          <span className="star-sparkle star-3">✦</span>
          <span className="star-sparkle star-4">✦</span>
        </div>

        <p className="label-gold mt-8">404</p>
        <h1 className="mt-2 font-display text-4xl leading-tight text-[color:var(--ink)] sm:text-5xl">
          Page Not Found
        </h1>
        <p className="mt-3 max-w-md font-serif text-sm text-[color:var(--text-muted)] sm:text-base">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center justify-center border border-[color:var(--gold-border)] bg-transparent px-6 py-2.5 text-sm font-medium text-[color:var(--gold-deep)] transition-colors hover:bg-[color:var(--gold)]/10"
        >
          Back to Map
        </Link>
      </div>

      <style>{`
        .diamond-glow {
          animation: glowPulse 2.4s ease-in-out infinite;
        }
        .shimmer-bar {
          background: linear-gradient(
            110deg,
            transparent 35%,
            rgba(255, 255, 255, 0.85) 50%,
            transparent 65%
          );
          animation: shimmerSweep 2s linear infinite;
          mix-blend-mode: overlay;
        }
        .star-sparkle {
          position: absolute;
          color: var(--gold);
          font-size: 13px;
          line-height: 1;
          opacity: 0;
          text-shadow: 0 0 8px rgba(200, 160, 80, 0.9);
          animation: starTwinkle 2.2s ease-in-out infinite;
          pointer-events: none;
        }
        .star-1 { top: 5%; left: 55%; animation-delay: 0s; }
        .star-2 { top: 22%; right: 0%; animation-delay: 0.3s; }
        .star-3 { bottom: 28%; right: 6%; animation-delay: 0.65s; }
        .star-4 { bottom: 12%; left: 12%; animation-delay: 1s; }

        @keyframes glowPulse {
          0%, 100% { transform: scale(0.92); opacity: 0.55; }
          50% { transform: scale(1.08); opacity: 0.85; }
        }
        @keyframes shimmerSweep {
          0% { transform: translateX(-100%) skewX(-20deg); }
          100% { transform: translateX(100%) skewX(-20deg); }
        }
        @keyframes starTwinkle {
          0% { opacity: 0; transform: scale(0.3) rotate(0deg); }
          25% { opacity: 1; transform: scale(1.2) rotate(45deg); }
          55% { opacity: 0.5; transform: scale(0.7) rotate(90deg); }
          80%, 100% { opacity: 0; transform: scale(0.3) rotate(135deg); }
        }
      `}</style>
    </div>
  );
}

export const Route = createRootRoute({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "google-site-verification", content: "32V7046H2srKI4qssVlqMzoTGWWYydeIqaIKPxiMKus" },
      { name: "google-site-verification", content: "xO3pMEZdI5i4K71sABcxFmn8oRKmLsy-QzSN57AXw9U" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "The Jewels of India" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },

      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,wght@0,400;0,600;0,700;1,400&family=Cormorant+Garamond:wght@500;600&family=DM+Sans:wght@400;500;600;700&family=Philosopher:wght@400;700&family=Source+Serif+4:ital,wght@0,400;0,600;1,400&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "The Jewels of India",
          alternateName: ["Jewels of India", "JewelsOfIndia"],
          url: "https://jewelsofindiamap.com",
          inLanguage: "en",
          description:
            "An interactive political map of India's states, union territories and islands, sharing the famous regional jewellery traditions of each region.",
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  return (
    <header
      className="px-4 pt-4 sm:px-5 md:bg-[color:var(--ivory)]/90 md:px-5 md:py-4 md:backdrop-blur-sm"
      onKeyDown={(event) => {
        if (event.key === "Escape" && menuOpen) {
          setMenuOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 rounded-[24px] border border-[color:var(--gold-border)]/45 bg-[color:var(--ivory)]/95 px-4 py-3 shadow-lg backdrop-blur-sm md:flex md:items-baseline md:justify-between md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="min-w-0 font-display text-xl font-semibold leading-tight text-[color:var(--ink)] sm:whitespace-nowrap sm:text-2xl md:text-3xl"
        >
          The Jewels of <span className="text-[color:var(--gold)]">India</span>
        </Link>
        <button
          ref={menuButton}
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="page-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm text-[color:var(--gold-deep)] transition-colors hover:bg-[color:var(--gold)]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--gold)] md:hidden"
        >
          {menuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
        </button>
        <nav
          id="page-navigation"
          aria-label="Main navigation"
          className={`${menuOpen ? "flex" : "hidden"} col-span-2 mt-2 flex-col items-center gap-1 border-t border-[color:var(--gold-border)]/45 px-2 pb-1 pt-2 text-center md:mt-0 md:flex md:shrink-0 md:flex-row md:items-baseline md:gap-4 md:border-0 md:p-0`}
        >
          <div className="flex min-h-11 items-center justify-center gap-3 md:min-h-0 md:flex-col md:items-end md:gap-0">
            <Link
              to="/magazine"
              onClick={() => setMenuOpen(false)}
              activeProps={{ className: "!text-[color:var(--gold)] hover:!text-[color:var(--gold-deep)]" }}
              inactiveProps={{ className: "!text-[color:var(--gold-deep)] hover:!text-[color:var(--ink)]" }}
              className="label-gold flex min-h-11 items-center !text-sm font-medium transition !leading-none md:min-h-0"
            >
              Magazine
            </Link>
            <div className="relative md:-mt-1 md:self-end">
              <span className="new-badge">New</span>
              <span className="badge-sparkle sparkle-1">✦</span>
              <span className="badge-sparkle sparkle-2">✦</span>
              <span className="badge-sparkle sparkle-3">✦</span>
            </div>
          </div>
          <Link
            to="/directory"
            onClick={() => setMenuOpen(false)}
            activeProps={{ className: "!text-[color:var(--gold)] hover:!text-[color:var(--gold-deep)]" }}
            inactiveProps={{ className: "!text-[color:var(--gold-deep)] hover:!text-[color:var(--ink)]" }}
            className="label-gold flex min-h-11 items-center !text-sm font-medium transition !leading-none md:min-h-0"
          >
            Directory
          </Link>
        </nav>
      </div>
    </header>
  );
}

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <Header />
        {children}
        <footer className="border-t border-[color:var(--gold-border)] px-4 py-6 text-center text-xs text-[color:var(--text-muted)]">
          <p>© 2026 Samyuktha Subbian Prabhakaran. All rights reserved.</p>
        </footer>
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return <Outlet />;
}
