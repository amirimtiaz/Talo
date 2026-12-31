# Talo · Career workspace

Talo 1.1.0 brings the job tracker and Resume Lab into one workspace. The React app in `lab/` includes a landing page, an isolated demo, a dashboard, an application board, contacts, follow-ups, a resume library and settings. The editor remains available as a separate React component. The outer project hosts the same app with account storage and authenticated downloads.

**Upgrade my resume** opens Resume Lab. **Track applications** opens the application tracker. New visitors to the Google build return to the section they chose after sign-in. **Get started** opens the dashboard. Choose a career stage, industry and weekly goal in **Settings**. **Explore demo** opens fictional examples in the current tab's session storage. Closing the demo returns to the landing page. Its edits remain separate from personal records. The demo never writes examples into the account database.

## Deploy to Vercel

Import this repository at its root. The root `vercel.json` builds the standalone app in `lab/` and publishes only `lab/dist/`. Use Node 24. No hosted identity or database is required. This deployment stores workspace data in the current browser, with a separate sample session in **Explore demo**. Download JSON backups before clearing browser data. The Google and private site servers below are separate targets, excluded from Vercel.

To reproduce the Vercel build locally, run these commands from the root.

    npm --prefix lab ci --include=dev
    npm --prefix lab run build

## Which version to run

- The static app in `lab/` needs no credentials. It keeps personal records on this device.
- The private hosted app uses the platform's verified ChatGPT identity and existing database. No extra sign-in provider runs behind that gateway.
- The independent Git distribution also includes `google/`. This optional Node server runs the same app with direct Google sign-in, Auth.js sessions and its own SQLite file. Its README lists the required OAuth settings. Its database starts empty and has no connection to the private deployment.

## Run the standalone app

Use Node 24 and npm. From this repository run

    cd lab
    npm ci
    npm test
    npm run build
    npm start

Open http://127.0.0.1:5173/ in a browser. The standalone build uses that browser's storage. For the package API, style controls, import, scoring, ATS checks and template examples, see [the editor guide](lab/README.md). To install the component into another React app, run `npm pack` in `lab/`, install the resulting archive in the host and import the package and stylesheet. Keep the full bundle and its notices together. Review [font and distribution restrictions](lab/THIRD_PARTY.md) before sharing any build.

## Try a complete application

1. Edit the sample or import a resume. Use **Save** to name a version. Changes to the draft leave that version intact.
2. Under **Saved resumes**, choose **Link to job**. Add a company and role, or select an existing application. The application points to that exact version.
3. Open **Applications** and move a role through Saved, Applied, Interview, Offer or Closed. Use the stage selector on a phone, or drag a card on desktop. Open a role to edit the contact, posting URL, next step, date and notes. **Follow-ups due** includes active roles due today or earlier in the device's local time. The tracker does not contact recruiters, sync mail or send automatic reminders.
4. Use **Open linked resume** to bring a copy back into the editor. Save the revised copy under a new name. To delete a linked version, first remove or change the link on each application.
5. Use **Export PDF** or **Saved resumes → PDF**. On supported phones use **Share / Save to Files**. The file menu also offers an editable JSON backup. Import that backup with **Open Talo JSON**. A resume backup contains the one document and its target text. It excludes the job tracker and other versions.

## Dashboard, contacts and follow-ups

- Select a date range in **Overview**. The funnel groups roles by the date tracking began. Each count includes roles that reached or passed that stage, including subsequently closed applications. Conversion rates use the previous stage as their denominator. Hover over or tap the chart to see companies and roles. Open a role directly or select a count to inspect every record in that stage. Correcting a role back to an earlier open stage resets downstream milestones. The app has no historical event log for records created before this upgrade. Until the first new edit, it uses the last edit as the tracking date for those roles.
- In **Applications → Focus**, due tasks come first, followed by offers and interviews. A proposed step stays a suggestion until you accept it and save. Reopen the saved role to download an all-day calendar event. **Message** drafts outreach without sending it. **Interview** matches prompts to the role description and looks for related experience in the linked resume. These tools use local text rules.
- The weekly goal counts dated submissions in the device's current Monday–Sunday week through today. Adjust a submission date in the application. Set the target in **Settings**, where you can also export applications as a CSV.
- A company name matches against 258 bundled marks, including common name variations. Matching runs on the device. Upload a PNG, JPEG or WebP on the company field for an unlisted employer. The workspace reuses a saved logo on matching records. Initials appear when no image matches.
- **Contacts** lists people on applications alongside independent network contacts. An application can copy contact information. Edits to the original contact leave those copies intact. Each role or person has one next step. **Follow-ups** shows overdue and upcoming tasks. Marking a task done clears its next step and date. It sends no messages.
- Paste the posting under **Job description** and choose **Save & review resume for this role**. Review opens a copy of the linked version, or the current draft if unlinked. The ATS view is a local simulation. Save the revised document and choose the version to link.
- Use **Ctrl+K** or **⌘K** to search across records. The nine template designs, early-career and professional examples, PDF and editable backup features remain available.

## Develop the hosted workspace

For the full application, start in the repository root. Install both locked dependency sets.

    npm ci
    npm --prefix lab ci
    npm --prefix lab run typecheck
    npx tsc --noEmit
    npm test
    npm run build

The build prepares the client bundle under `public/talo/` and builds the Vinext app and Worker. For development use `npm run dev` and restart after changing the bundled editor source. Without an identity, local development uses device mode. The hosted production page requires sign-in.

- The Worker expects a D1 database bound as `DB`. Provision storage for your own deployment and apply the migrations under `drizzle/` in order. Generate future changes with `npm run db:generate`. Keep previously deployed migration files unchanged.
- The hosting gateway supplies the authenticated user ID. For a different hosting provider, replace the gateway identity lookup in `app/page.tsx`, `db/service.ts` and `db/attachment.ts` with verified server sessions. Never expose a server that trusts a client-supplied identity header.
- The hosted editor retains the working draft in browser storage under the previous key. Explicit saves, applications, network contacts and preferences go to the signed-in account. Reopen a version under **Saved resumes** when switching devices. A browser draft is local to that browser profile. Avoid shared profiles for personal information.
- On the first authenticated workspace request the server creates one member row with a verified identity, join time and available email. Opening a demo skips registration. The same member can open the workspace repeatedly without duplicate registrations.
- The server scopes reads, writes and links to an owner. It checks revisions on edits and blocks deletion of linked versions. Each write is batched with a read, and the client checks the returned revision. Conflicts require a refresh and review. The email link opens a mail app with the contact address only.
- The browser generates selectable PDFs and JSON. In account mode **Download** and **Open PDF** can make an authenticated, uncached round trip through `/api/export`. The handler returns the supplied bytes without storing the file. **Local download** and the native share sheet use the browser's file directly.
- This is an individual job-search prototype. The server currently returns the owner's whole list after a write. Add pagination and a retention policy before supporting large shared workspaces.

## Tests

`npm test` runs the editor suite and the workspace tests. The latter use the checked-in SQL migrations with an in-memory SQLite adapter. They cover ownership, account round trips, job links, competing edits, blocked device storage and file responses. No production records or login credentials are needed.
