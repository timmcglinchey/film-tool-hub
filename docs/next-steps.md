# Next steps

GitHub access came back on 12 November 2026. Everything built offline is now published: 22 tools in six stages.

## To do
0. **Google connection: check on the live site, then decide on staying signed in.** Since 11 December 2026 a page refresh keeps the Drive connection (see "Staying connected to Google Drive" in `docs/handover.md`). Check it on filmtoolhub.com: sign in, refresh, and the account picture should keep its green dot with no Google window. Google still ends the connection after an hour. Removing that would need a small Cloudflare Worker on the site's domain that keeps a Google refresh token (in a secure cookie) and hands the page a fresh connection when asked. Same permissions, so no new Google review, but it needs the OAuth client secret and a few steps in Google Cloud and Cloudflare.
1. **Shared projects: built 12 November 2026, needs a real-world check.** Share button, "Shared with me", merging saves and one editor per tool are in (see `docs/handover.md`). Still to do:
   - Tim switches on the **Google Picker API** in Google Cloud (test users are no longer needed: the app is published).
   - Try it on the live site with two real Google accounts (it could only be tested against a pretend Google Drive). Things to watch: the file chooser opening on the shared file, and Google's sharing email arriving.
   - Possible later improvement: save shared projects automatically every few minutes, so crew see each other's work without anyone pressing Save.
   - **Documentation** (built 13 November 2026) also needs this check: save a document signed in and look for it in Drive under Film Tool Hub → Documentation; then, in a shared project, check a second account sees it and can open it.
2. **Crew, roles and progress** (build after sharing):
   - **Done 13 November 2026** (see `docs/handover.md`): crew list with names and roles; Conversations in every tool with tagging; the My work page; crew names offered in the Call Sheet, Risk Assessment and Location Recce; Script Coverage reader and comment names; sign-off in Documentation. All of it needs the same real-world check with two accounts.
   - **Default owners:** each document defaults to who completes it and who signs it off, worked out from the roles. These can be changed per project.
   - **Statuses:** Not started → In progress → Ready for review → Signed off. "Changes requested" is also possible. A document edited after sign-off is flagged as "changed since sign-off".
   - **Project board:** shows every document with who's doing it, its status and its due date.
   - **Update requests:** the Producer, 1st AD, Director or owner can request an update from a crew member, with a note and a due date. Overdue items are highlighted. Emails are written in the person's own mail app, so no extra Google permission is needed.
   - **Sign-off on exports:** the name and date of the sign-off print on PDF exports.
   - Optional **tutor view** (to be decided).
3. **Casting Tracker privacy:** it stores actors' names, emails, phone numbers and headshots. `privacy.html` now covers this and the Share box warns the owner. Still to decide: limiting who in a crew can open this tool (fits with the roles work above).
4. **Ideas (built 24 November 2026), possible next steps:**
   - try it on a phone and a computer with a real Google account: an idea caught on one should appear on the other;
   - voice notes and idea mood boards stay on the device they were made on until the idea graduates. If students move between devices a lot, they could also be kept in Drive;
   - decide whether projects should also get automatic snapshots like ideas (projects have named drafts and a locked current version).
5. **Later launch steps:**
   - prove ownership of the domain in Google Search Console, then submit https://filmtoolhub.com/sitemap.xml there;
   - logo, sitemap, robots.txt, home page description and privacy policy: done 23 November 2026;
   - in Google Cloud, make sure filmtoolhub.com is the only authorised domain and origin (plus www);
   - publish the Google app and get it verified: branding verified 26 November 2026.
