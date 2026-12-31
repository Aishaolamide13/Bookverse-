# BookVerse image assets

All images live in `public/img/`. They are served from the app, so no external link can break.
`ImageFrame` (`src/components/ImageFrame.tsx`) shows a labelled placeholder with the size when
an image is missing.

Formats: WebP or JPG. Keep each file under 400 KB.

| Slot | Where it shows | Recommended size | Current file |
| --- | --- | --- | --- |
| Home reading nook | Home page hero, tall frame | 1600 × 2000 px (4:5) | `reading-nook.jpg` (temporary) |
| Home library banner | Full-width banner under the hero | 2400 × 1000 px (12:5) | `hero-library.webp` (temporary) |
| Onboarding 1 – Discover | `/welcome` slide one | 1200 × 1600 px (3:4) | `onboarding-discover.webp` (temporary) |
| Onboarding 2 – Your voice | `/welcome` slide two | 1200 × 1600 px (3:4) | `onboarding-voice.webp` (temporary) |
| Onboarding 3 – Community | `/welcome` slide three | 1200 × 1600 px (3:4) | `onboarding-community.webp` (temporary) |
| Genre covers | Discover genre rail | 1200 × 1600 px (3:4) | not used yet |
| Author portraits | Author pages, service profiles | 1000 × 1000 px (1:1) | avatar initials as fallback |
| Book covers | Shelf and book pages | 1200 × 1800 px (2:3) | generated cover art from the database |
| Marketplace portfolios | Service listings | 1600 × 1200 px (4:3) | not used yet |
| Community banners | Reading room pages | 1600 × 900 px (16:9) | not used yet |
| Promotional artwork | Studio templates | 1080 × 1350 px (4:5) | built-in poster templates |
| Reader desk banner | `/dashboard` for readers | 1200 × 800 px (3:2) | `burgundy-nook.webp` (temporary) |
| Author desk banner | `/dashboard` and `/dashboard/books` for authors | 900 × 1600 px (9:16) | `author-desk.webp` (temporary) |
| Library banner | `/dashboard/library` top | 1200 × 1600 px (3:4) | `library-wall.webp` (temporary) |
| Muse portrait | Reader desk side panel | 1200 × 1600 px (3:4) | `bookverse-muse.webp` (temporary) |
| Writer's hour | Author desk side panel | 1200 × 1600 px (3:4) | `coffee-stack.webp` (temporary) |
| Empty desk art | Desk and library empty states | 1600 × 900 px (16:9 crop) | `book-ladder.webp` (temporary) |
| Night sky reader | Ready for the tour or a community page | 1200 × 1800 px (2:3) | `night-sky-reader.webp` (temporary) |
| Book mind | Ready for the assistant or a profile page | 1200 × 1800 px (2:3) | `book-mind.webp` (temporary) |

## How to replace an image

1. Name the file as in the table and put it in `public/img/`.
2. Keep the same ratio, or change `ratio` in the component that uses `ImageFrame`.
3. Rebuild or redeploy.

Use your own photography and commissioned illustrations where possible. The generated images
are placeholders until your brand library is ready.
