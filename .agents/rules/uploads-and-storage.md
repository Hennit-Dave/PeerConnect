# Uploads and Storage — PeerConnect

**Scope:** files, images, recordings, binary data, static assets, third-party resources, and how much data the app may store.
**Read before:** adding any file input, image, attachment, avatar, download, recording, storage bucket, static asset, font, script or embed.
**Authority:** This file adds detail to AGENTS.md "Not in the MVP", L-02 and N-18. AGENTS.md wins on any conflict. The PRD wins on WHAT. Stop and ask on a conflict (AGENTS.md U-01). Rule IDs here start with `UP-`.

**The short version.** The MVP has **no user uploads of any kind.** Chat is text-only (PRD §8). Profile photos are not in the MVP. The PRD defines no Storage bucket. Everything below either enforces that or says exactly what must be true if Dave later approves an upload feature.

**Two tiers.** **Laws** fail the task if broken, even when the code works. **Style** is fixed in review.

---

## Laws

### No uploads in the MVP

- **UP-01.** Never add a file upload. That means no `<input type="file">`, no drag-and-drop zone, no paste-an-image handler, no Supabase Storage bucket, no signed upload URL and no upload Edge Function. (PRD §8; AGENTS.md Not in the MVP)
- **UP-02.** Never store files, images or base64 data in a Postgres column, in `notifications.payload`, or in `localStorage` or IndexedDB. User content in the database is text only, within the length caps in database-schema.md DB-17.
- **UP-03.** Never record a call. Never enable recording, transcription or live streaming on a video room, and never store a recording (security.md SEC-15). Sessions between students are private.
- **UP-04.** Never add avatars, profile photos or cover images. Use the initials avatar (design-system-rule.md DS-17).
- **UP-05.** Never accept or show attachments, images, GIFs, stickers or link previews in chat (PRD §8).

### No third parties by accident

- **UP-06.** Load no image, font, script, stylesheet or video from a third-party host at runtime. That includes CDNs, hotlinked images, social widgets and tracking pixels. A request to a third party tells it who visited (AGENTS.md N-18). It also breaks the offline shell. The only third-party resources are the Supabase API and the Digital Samba call frame (security.md SEC-13).
- **UP-07.** Serve fonts from this app (design-system-rule.md DS-12) and icons from the one approved icon set. Add no remote icon fonts.
- **UP-08.** Never cache user content in the service worker or browser storage. The service worker holds only the static app shell (AGENTS.md B-10).

### Size and growth on a free plan

- **UP-09.** Keep the project inside the free limits: 500 MB of database and 1 GB of file storage on Supabase Free. The caps in database-schema.md DB-17 and the 20-messages-per-minute limit exist for this reason. Never raise a cap, remove a cap, or store unbounded text.
- **UP-10.** Do not add cleanup, archive or retention jobs. The PRD defines none and a deletion job is a data-loss risk. If you see a growth risk (for example the `messages` table), add it to `docs/QUESTIONS.md` and keep going.

### If Dave approves uploads later

These rules apply **only after Dave approves an upload feature in writing**, and the feature is still built phase by phase (AGENTS.md P-01). Until then, UP-01 to UP-05 hold and nothing here is built.

- **UP-11.** The bucket is private. Never public. Files are served by short-lived signed URLs.
- **UP-12.** Paths are `{user_id}/{uuid}.{ext}`. Never use the original file name in a path. Never trust a client-supplied extension or MIME type: check the file's actual type on the server against an allow-list (`image/jpeg`, `image/png`, `image/webp`).
- **UP-13.** The maximum size is 2 MB per file, enforced by the bucket and again on the server. Reject larger files before they are stored.
- **UP-14.** Strip EXIF and location data from every image before it is stored or shown. A photo's GPS position can reveal where a student lives.
- **UP-15.** Storage policies follow database-schema.md DB-02 to DB-04: `TO authenticated`, own folder only, and `is_suspended = false`. Never write a policy that lets anyone list other users' files.
- **UP-16.** Update the Guidelines page data statement (PRD §14) and the report/block flow to cover uploaded content before the feature ships.

---

## Style

- **UP-S01.** Static assets live in `public/`: the app icons (192 px and 512 px, plus a maskable icon), the web app manifest, and nothing else.
- **UP-S02.** Optimise any image you add to `public/`. Keep each file small. Prefer SVG for icons and logos.
- **UP-S03.** Give every image a text alternative, or an empty `alt` when it is decorative.
