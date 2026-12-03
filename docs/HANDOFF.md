# Handoff: where the work stands (2026-12-01)

Work is on `main` (D:\git-hub\Elanster-CMS) and pushed to GitHub; `feature/sections-kits-brain` points at the same commit.
Start the CMS from D: with `START-CMS.bat` (ports 3000 frontend, 3001 backend). An old copy also exists at
`C:\Users\hemal\Downloads\Elanster-cms` (old code) and a working copy at `C:\Users\hemal\Downloads\git-hub\Elanster-CMS` (same code as D:).

## Done
- Wix-style draft editor: left icon rail (Edit, Pages, Design, History, Add), page in a browser-like frame, right side = GitHub publish only.
  Top bar follows the choice: text (words box, colour, size, bold, align), picture (alt, Replace), block (background, corners),
  section (Background colour/photo, up, down, duplicate, hide, delete). Section frame + name tag + tool rail + "+ Add Section" on the page.
- Add section: Wix groups (Welcome, About, Portfolio, Services, Contact Info, Products, Features, Promote & Engage, Call to Action,
  Reviews & Credibility, Events, Restaurant, Blog & Resources, Pricing, Resume, Questions, Header & Footer, Blank), 324 designs
  (`backend/src/lib/sections.ts`), previews with the site's own photos, colours and contact details; Generate with AI; eye preview.
- New sections are filled from the site: photos (`sitephotos.ts`), name/phone/email/address/page links (`sitecontent.ts`).
- Build flows: home page at least 10 sections (plan rules + `section-home-length` check); /ai flow gets free online photos;
  photo filters for churches, clinics and restaurants (`stockphotos.ts`); design kits (`designkits.ts`), section rules and checks.
- Speed: draft reads cached (`draftcache.ts`): editor opens in about 1 s (about 4 s the first time).
- Saves no longer upload the photos: `site_drafts.files` keeps pictures as `{hash}` references (content once in `site_draft_blobs`),
  put back on read by `hydrateFiles()` (`drafthistory.ts`, with an in-memory picture cache). The row sent per save went from 1.7 MB
  to 16 KB on Northline Physio. Older rows with pictures inline still read fine and convert on their next save.
  Anything that reads a draft row must use `loadDraft()` (or `hydrateFiles()` in scripts), never `db.select().from(siteDrafts)` alone.
  Timing: `npx tsx --env-file=.env.local scripts/bench-save.ts <draftId>` (works on a temporary copy, checks undo/redo too).
- Check tool: `npx tsx --env-file=.env.local scripts/check-draft.ts <draftId> <folder>` (site check + real-browser check).
- Editor works like Wix Harmony: top bar follows the selection, floating bar on the page, floating Settings / Site Pages / Design /
  History panels, Ask AI panel (closable), Preview (desktop/tablet/phone), press-and-drag to adjust a picture, Publish window.
- Section library: 400 designs; `npx tsx scripts/check-sections.ts` checks every one at 375/768/1280 px (all pass).
- Motion: library and AI-generated sections come in animated; Animation panel "Animate all"; whole-site AI changes keep the kit files.
- Kits in every AI path: all 15 build kits can be chosen (each gets a fair share of 120,000 characters, kituse.ts readKits); the
  text-brief build ships the motion kit (motionkit.ts shipKit, BRIEF_KIT); the Claude build, Ask AI, Generate with AI and whole-site
  changes get the kits or the built-in standards plus the site's own motion (siteMotionNote). Redesign page has a kit picker.
- Media: Instagram Reels, TikTok, YouTube Shorts (portrait); social links add TikTok, Pinterest, Threads; library forms get the site email.
- Test drafts: "Website 1: Northline Physio (from a text brief)" 5ebffa47f45a3a844cbc10de and
  "Website 2: Trattoria Lucia (from a reference)" 4420bf5db7a512909552b7fe: both pass all 49 checks.

## Still open (most important first)
1. Saves still make about 10 small database round trips (0.5-1.4 s on this network). Not yet checked by hand in the editor
   after the photo fix; the editor response still sends all files (with photos) back to the browser, which is local and fast.
2. No working AI key: all tests ran in queue mode (`AI_PROVIDER=queue`, answers via `node scripts/ai-queue.cjs`).
   With a real key, re-run one build of each flow and read the build notes.
3. Online photos show places and food, rarely people; there is no people-photo search yet.
4. Clients must still give menu prices, team names, social links: sites ask for them in "missing" questions instead of inventing them.
   There is no screen yet where the client answers those questions and the site is updated.
5. Form inbox (done 2026-12-03): on publish/republish, mailto and post-nowhere forms are pointed at `/api/v1/forms/<signed key>`
   (`forminbox.ts`); messages land in `form_submissions` (table created) and show at /drafts/<id>/inbox. Set `CMS_PUBLIC_URL` to the
   CMS's public address in production, or forms post to the address the publish request came in on. Draft previews still use mailto.
   No email notification of new messages yet.
6. No icon library or icon picker; no video sections (background-video hero, video gallery).
7. Kits in every path are wired but not yet run with a real AI key (cost and quality of a 15-kit build not measured).
8. The build's refine step and fix pass were only tested with my answers; the AI-generated quality depends on the real model.
9. `render_screenshot` uses the browser without Google Fonts, so screenshots show fallback fonts (not a site problem).
10. The text-brief build (/ai) has no fix pass: its check warnings (glow, gradients, labels, contrast) ship as they are. The reference
    build has one (fixLoop) and the refine agent.
11. Changing a section's background in the editor does not adapt its text colour (a dark band switched to light keeps white text).
12. The anti-AI-look check flags gradients the reference itself uses ("keep the reference's look" and the check can disagree).

## Test builds (queue mode, Claude answering as the AI, 2026-12-01)
- "Test A: DataviCloud (text brief, all kits)" eeac1f9a4d5e765ea9f6f6c5: 4 pages, all 15 kits, motion kit; 5 check warnings (from the answer).
- "Test B: DataviCloud (Talvoriq reference, all kits)" 0707678def20170d88cbe26f: 5 pages, research, plan, fix pass, refine agent; 49/49 checks.
- Prompts and answers are in backend/.ai-queue. Bugs they exposed were fixed (tests/flowfixes.test.ts).

## Watch out
- Shell edits to files that contain `\b`, `\d` or `\n` inside strings have broken files before (backslashes lost). Use the editor
  tools or a script file, then run `npx tsc --noEmit` and `npm test` in `backend`.
- `renderCheck` writes screenshots into `reports/render/`; restore them with `git checkout -- reports/render/` before committing.
- Tests: `cd backend && npm test` (312 pass, none fail). Type-check: `npx tsc --noEmit` in backend and frontend.
