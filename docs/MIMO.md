# Mimo, the BookVerse mascot

Mimo is the official animated mascot and personal assistant of BookVerse. Mimo appears as a small floating companion in the bottom-right corner on desktop, and as a small companion above the dock on phones. Tapping Mimo opens the chat panel (a bottom sheet on phones).

## What is included

- **Character component** (`src/components/mimo/MimoCharacter.tsx`) with eight states: `welcome`, `reading`, `writing`, `celebration`, `thinking`, `explaining`, `idle`, `error`.
- **Assets** in `public/mimo/`:
  - `mimo-<state>.webp` (fast display image)
  - `mimo-<state>.png` (PNG fallback)
- **Video support**: an uploaded MP4 or WebM for a state replaces the image. If the video fails, the image is shown. If the uploaded image fails, the built-in PNG is shown. A state never shows a broken image or an empty box.
- **Floating assistant** (`src/components/mimo/MimoAssistant.tsx`): speech bubble, chat panel, quick actions, suggested questions, typing and thinking indicators, clear conversation, minimize and close, hide option.
- **Personalised greetings**: uses the signed-in user's first name and the browser's local time. Role greetings exist for readers, authors, editors and service providers, publishers, designers, promoters and reviewers. Lines rotate so the same greeting does not repeat every time.
- **Voice** (`src/lib/speech.ts`): optional text-to-speech using the browser's built-in voice. Off by default. Controls: voice toggle, per-message Speak/Stop, replay last reply, voice picker. The chosen voice and on/off state are saved in local preferences and on the user's account (`users.mimo_prefs`).
- **AI chat**: uses the existing BookVerse AI chat endpoints. When the AI key is not configured, Mimo gives ready-made help and says clearly that advanced AI help is unavailable. Failed AI calls say what failed and never pretend to have succeeded.
- **Guided onboarding** (`src/components/mimo/MimoOnboarding.tsx`): four steps, welcome and explaining animations, spotlight highlight, next, back, skip, finish and progress indicator. Completion is saved in `users.mimo_prefs.onboardingDone`.
- **Contextual reactions**: only after real events — book saved/uploaded, book published, first sale, sale, empty library, empty author dashboard, AI thinking, upload failure, new order/proposal, completed order, wallet entry, errors.
- **Admin controls** at `/admin/mimo` (admin sign-in and 2FA required).

## Administrator: uploading the eight animation files

1. Sign in at `/admin/login` with an admin account and the 6-digit authenticator code.
2. Open **Mimo mascot** in the admin menu.
3. For each state card:
   - Click **Replace image** / **Upload image** to upload a PNG, JPG or WebP (max 5 MB).
   - Click **Replace animation** / **Upload animation** to upload a muted looping MP4 or WebM (max 4 MB).
   - The preview updates when the upload completes. Uploads are live immediately.
   - **Remove animation** returns that state to the image fallback. **Remove image** returns to the built-in image.
4. Edit greeting messages, contextual messages, onboarding steps and global controls, then click **Save Mimo settings**.

### Recommended animation specs

- Square canvas, 512 x 512 or 1024 x 1024.
- Short loop, 2 to 5 seconds, no audio.
- MP4 (H.264) or WebM (VP9). Keep each file under 4 MB.
- The clip should start and end on the same pose so the loop is smooth.

### Files and storage

Uploaded assets are stored through the existing BookVerse file storage (`files` table, served by `/api/files/[id]`), not in a third-party CDN. Database rows:

- `mimo_assets` (one row per state, image and video file ids)
- `mimo_settings` (single `global` row: enabled, greetings, contextual, onboarding, settings)
- `users.mimo_prefs` (per-user voice, onboarding and intent preferences)

Only admins with a valid admin session can upload, replace or remove assets or change messages. Every change is written to the admin audit log.

## Voice and future premium speech

The first provider is the browser's built-in speech synthesis (`window.speechSynthesis`). It is free and needs no keys. A premium provider can be added later on the server: return audio from a protected route and play it in `src/lib/speech.ts`. API keys must stay on the server and never in the browser.

## Environment

- No new environment variables are needed.
- AI chat uses the existing AI key (for example `GEMINI_API_KEY`; on Vercel the existing `Gemini` variable is also read). Without a key, Mimo still works with ready-made help.
