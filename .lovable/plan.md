# Create the Lookbook page

## Scope
- Add a new `/lookbook` page and a Lookbook link in the main navigation.
- Build a responsive editorial gallery using existing regional jewellery photographs and descriptions.
- Let visitors filter the gallery by region, open photographs in the existing lightbox, and continue to the relevant state page.
- Match the site's ivory, gold, Masakali, and Philosopher design system without changing existing pages beyond navigation.

## Implementation
- Create `src/routes/lookbook.tsx` with a curated selection from `src/data/csvJewelry.ts`.
- Reuse `StylePhoto` and `ImageLightbox` for consistent image loading, fallbacks, and enlargement.
- Add page-specific title, description, social metadata, canonical URL, and sitemap inclusion.
- Record the Lookbook task in `roadmap.md`.

## Verification
- Check desktop and phone layouts, region filters, photograph enlargement, state-page links, and navigation.
- Confirm there is no horizontal overflow or browser error and review the build log.
