# BookVerse redesign plan

Stage 2 (the admin area) starts after the redesign direction is chosen and built.
This file records the two directions, what was checked, and the picture list.

## The two directions

Both use the same five colours: ink `#171A2B`, library green `#1F3D36`, oxblood `#6E1F2C`,
lamp gold `#E0A83A`, paper `#F7F1E3`. Both use a gold bookmark button for the main action,
stamped outline buttons, torn paper edges, wax seals, library cards and book spines as genre
tabs. Both are drawn at 360 px with a bottom navigation bar and no sideways scrolling.

| | Direction A: After Hours | Direction B: The Reading Room |
| --- | --- | --- |
| Mood | The library at night | The same library in daylight |
| Surfaces | Ink and green rooms, full-bleed photos | Cream paper pages, torn photos |
| Display font | Fraunces | Playfair Display |
| Reading font | Lora | Merriweather |
| Control font | DM Sans | Work Sans |
| Genre tabs | Books standing up as spines | Book spines laid flat on a shelf |
| Card header | Locker-style card on paper | Library card tucked into the photo |

Mockups: `design/directions/a.html`, `design/directions/b.html`, `design/directions/compare.html`.
360 px screenshots: `design/directions/final/` (`a-home.png`, `a-book.png`, `a-dashboard.png`,
`b-home.png`, `b-book.png`, `b-dashboard.png`).

Mockup content uses the app's own catalogue data: The Salt Road (Amaka Obi), The Harbour Agent
and Dry Season Boys (Tunde Bakare), Small Gods of the Market and Cocoa Season (Ifeoma Eze), the
reviews by Ada Nwosu and Bisi Adeleke, the reading rooms The Reading Room and Quiet Readers, and
the author's two books, one live and one draft. No invented numbers or reviews.

## What was checked

- Each screen is 360 px wide, page scroll width is 360 px, and no element crosses the right edge
  (checked in the browser for all six screens, after fixes).
- All mockup fonts and pictures loaded in the browser.
- Screenshots were read at full size and fixed after review: wrapped card headers, a wrapped
  bookmark label in the bottom bar, a ribbon touching the chapter label, a paper seam between two
  green sections, clipped text on tiny cover thumbnails, a wrapped label on the desk card.
- Not yet checked: real device rendering, the moving parts (dashboard book drop, page turn,
  ribbon drop, cover tilt), data saver, contrast measurements.

## Picture list (30)

Style: one consistent look, editorial film photography, real Nigerian and African people, homes
and places, warm lamplight, no text, no logos. Generated samples live in `design/directions/img/`
and are not in the app yet.

| No. | Picture | Where | Status |
| --- | --- | --- | --- |
| 1 | Reader by a lamp | Welcome, screen 1 | To make |
| 2 | Writer at a desk | Welcome, screen 2 | Sample made (A dashboard / A home) |
| 3 | Book circle | Welcome, screen 3 | To make |
| 4 | Library at night | Home hero (A) | Sample made |
| 5 | Rainy window | Reading room band (A) | Sample made |
| 6 | Market bookstall | Home hero (B) | Sample made |
| 7 | Romance | Genre art | To make |
| 8 | Thriller | Genre art | To make |
| 9 | Fantasy | Genre art | To make |
| 10 | Mystery | Genre art | To make |
| 11 | Poetry | Genre art | To make |
| 12 | Business | Genre art | To make |
| 13 | Faith | Genre art | To make |
| 14 | History | Genre art | To make |
| 15 | Children | Genre art | To make |
| 16 | Literary fiction | Genre art | Sample made (hands with old book, B) |
| 17 | Paper | Backgrounds | Code texture (sample) |
| 18 | Linen | Backgrounds | To make |
| 19 | Wood shelf | Backgrounds | Code texture (sample) |
| 20 | Torn edge | Backgrounds | Code shape (sample) |
| 21 | Ink wash | Backgrounds | To make |
| 22 | Stars | Backgrounds | To make |
| 23 | Empty library | Empty screens | To make |
| 24 | Empty wallet | Empty screens | To make |
| 25 | Empty messages | Empty screens | To make |
| 26 | Empty notifications | Empty screens | To make |
| 27 | Sign up | Sign-up page | To make |
| 28 | Sign in | Sign-in page | To make |
| 29 | Reading clubs | Reading rooms | Sample made (reader in armchair, B) |
| 30 | Author celebration | After publishing | To make |

Files from the user, if she has them: her author portrait, photos of reading rooms or events she
runs, and any brand photos she owns. Her book covers already go through the existing upload.

Video: none needed. The moving parts are built in code, not video.

## Choice: Direction A, After Hours (with the illustrated pictures)

The user picked Direction A and asked for her own uploaded art instead of the AI photos, with
picture sections that scroll through many different pictures, plus the old pictures that were
already in the app.

The her-uploaded files are not on disk in the workspace, so the app uses the illustrated
pictures that were already in `public/img` (same style: `burgundy-nook`, `night-sky-reader`,
`coffee-stack`, `book-mind`, `book-ladder`, `bookverse-muse`, `library-wall`, `author-desk`).
They are listed in `src/lib/art.ts` and shown in swipeable picture scrolls (`PictureScroll`).

The redesign is now built in the app for Home, Book page and Dashboard:
`src/app/after-hours.css`, `src/lib/art.ts`, `src/components/AfterHours.tsx`,
`src/app/page.tsx`, `src/app/books/[slug]/page.tsx`, `src/app/dashboard/page.tsx`,
`src/components/SiteHeader.tsx` (AfterHoursFooter).
360 px screenshots: `shots/home-360.png`, `shots/book2-360.png`, `shots/dash-360b.png`.

## Process after the choice

1. Build the chosen direction in the app, screen by screen, keeping all working features, data,
   sign-in, payments and roles.
2. For each screen: build, screenshot at 360 px, critique it honestly, fix, then move on.
3. Make the remaining pictures in one style, compress them, load them only when needed, and add a
   data saver mode.
4. Add the motion (dashboard book drop once a day and always skippable, page turn, ribbon drop,
   cover tilt) and switch it off for reduced motion.
5. Then Stage 2: admin area at /admin.
