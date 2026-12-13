# The Living Magazine, 3D edition

## Match the original project
- Add a separate `/magazine` page and leave `/lookbook` unchanged.
- Recreate the original project's three-dimensional magazine on a warm tabletop, with curved turning pages, paper texture, shadows, drag, swipe, click, and arrow-key navigation.
- Include contents, page thumbnails, zoom, fullscreen, optional page-turn sound, and an accessible scrolling reading mode.
- Use The Jewels of India editorial content and existing regional photography instead of the reference project's Meridian articles.

## Editorial issue
- Create a polished first issue with a photographic cover, contents, editor's letter, regional features, full-page photography, and a closing note.
- Use Bodoni Moda, Source Serif 4, and DM Sans with warm ivory paper, dark ink, and antique gold accents.
- Add a Magazine link to the main navigation and unique page metadata plus a sitemap entry.

## Password-protected access
- Let visitors open the cover and contents before asking for access.
- Add email/password reader accounts and a request-access form for new readers.
- Save requests privately in the existing `access_requests` table.
- Add a password-protected `/admin` page with verified administrator checks and request approval controls.
- Only approved readers can open the remaining magazine pages; server-side checks protect approval and reader access.
- Configure the sole administrator after the requested admin email is provided.

## Verification
- Test page turning, drag, keyboard navigation, contents, thumbnails, reading mode, and phone and desktop layouts.
- Test request submission, reader sign-in, access enforcement, and administrator approval with a test account.
- Run the existing jewellery and magazine tests and check the preview for errors.
