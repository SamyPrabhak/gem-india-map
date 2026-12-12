# The Living Magazine

## Page and design
- Add a separate `/magazine` page and keep the existing regional `/lookbook` unchanged.
- Build the supplied dark editorial design: cinematic cover, quote, eight full-screen chapters, closing essay, Full Record grid, and final link to the map.
- Use Playfair Display, Cormorant Garamond, and Inter with the specified black, gold, and cream palette.
- Draw original thin-line SVG jewel illustrations; add no stock photography or placeholder copy.
- Add chapter-specific color worlds, alternating layouts, mobile illustration stacking, and a cream closing chapter.

## Reading experience
- Add scroll snapping, fade-and-rise entrances, a slim reading-progress line, hover chapter index, and arrow-key navigation.
- Respect reduced-motion preferences and keep the page usable on phone and desktop.
- Add a sticky magazine bar and a Magazine link in the site navigation.

## Access and administration
- Keep the cover and Chapter 01 open, then present the access-request overlay.
- Save validated name, email, and connection responses to Lovable Cloud in `access_requests`.
- Add password-protected `/admin`, with server-side admin-role checks and controls to approve requests.
- Use the requested admin email for the sole administrator once provided.
- Recognize approved readers by email unless the pending reader-account answer chooses accounts instead.
- Keep request details private through row-level security and verified server functions.

## Metadata and verification
- Give `/magazine` unique search/social metadata and a sitemap entry; keep `/admin` and authentication pages out of the sitemap.
- Test the public form, admin approval, approved-reader access, keyboard navigation, chapter scrolling, and responsive layouts.
- Run the existing jewellery tests and confirm the site builds without errors.
