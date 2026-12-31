<p align="center">
  <img src="./lab/src/talo.svg" width="64" height="64" alt="">
</p>
<h1 align="center">Talo</h1>
<p align="center">
  Build a resume for each role, track your applications, and know when to follow up.
</p>
<p align="center">
  <a href="https://talo-seven.vercel.app/"><strong>Open Talo</strong></a> &nbsp;·&nbsp;
  <a href="https://talo-seven.vercel.app/#/demo/dashboard"><strong>Explore the demo</strong></a> &nbsp;·&nbsp;
  <a href="#run-locally">Run locally</a> &nbsp;·&nbsp;
  <a href="#documentation">Documentation</a>
</p>

## How Talo works

Talo is a job search workspace for students and professionals. Each application keeps the job description, recruiter, next step, and **the exact resume you sent** together. You can tailor a new draft tomorrow and still pull up the version an interviewer has in front of them.

**Try it in the [demo](https://talo-seven.vercel.app/#/demo/dashboard).** Hover over or tap **Offers** in the application funnel. Open a company to see the role, draft a reply, or set a follow-up. Then open **Applications → Focus** to see which tasks need attention first. The demo uses fictional records in a separate tab session.

| Feature | What you can do |
| --- | --- |
| [Resume Lab](https://talo-seven.vercel.app/#/editor) | Import a text-based PDF, DOCX, or TXT file, choose from nine templates, reorder sections, and export a selectable PDF. |
| Resume review | Check bullets for evidence of impact, compare a draft with a job description, and see how a parser might read it. |
| [Applications](https://talo-seven.vercel.app/#/applications) | Move roles through Saved, Applied, Interview, Offer, and Closed. Switch between the board, list, and Focus views. |
| [Overview](https://talo-seven.vercel.app/#/dashboard) | Track a weekly goal and see which companies reached each stage of the funnel. |
| Interview prep and outreach | Practice role-specific questions, find examples in a linked resume, draft messages, and download calendar reminders. |

To connect your own resume to a role, choose **Save** in Resume Lab, then **Saved resumes → Link to job**. Select an existing application or create one.

## Where your data goes

The [public app](https://talo-seven.vercel.app/) stores your workspace in the current browser on that device. No account is required. Before clearing browser data, save editable **JSON** backups of the resumes you want to keep and export applications as **CSV** in Settings. A resume backup contains one document and its target text.

Feedback uses local rules. The recruiter and ATS views simulate a review and cannot predict a hiring decision. Talo leaves sending messages to you.

## Run locally

Use **Node.js 24** and **npm**. The standalone app needs no API keys or database.

```sh
git clone https://github.com/amirimtiaz/Talo.git
cd Talo
npm --prefix lab ci
npm --prefix lab run build
npm --prefix lab start
```

Open [localhost on port 5173](http://127.0.0.1:5173/). Rebuild after editing the app. Run the following checks from the repository root.

```sh
npm --prefix lab run typecheck
npm test
```

## Documentation

| Guide | Contents |
| --- | --- |
| [Resume Lab](lab/README.md) | React component API, templates, import formats, typography, scoring, and PDF layout |
| [Google sign-in](google/README.md) | Optional Node server with Google OAuth, Auth.js sessions, and SQLite storage |
| [Vercel configuration](vercel.json) | Build commands for the public app, which publishes only `lab/dist/` |
| [Third-party notices](lab/THIRD_PARTY.md) | Font sources, dependency licenses, and company marks |

<details>
<summary><strong>Development and hosting notes</strong></summary>

The React and TypeScript client lives in [lab/src](lab/src). The editor uses the same layout calculations for its on-screen SVG and PDF export. To use it in another React project, run `npm pack` inside `lab/` and follow the [integration guide](lab/README.md).

The public deployment builds from the repository root using [vercel.json](vercel.json). The Google server and the hosted Worker are separate deployment options. Each has its own storage.

### Hosted Worker

The [Worker](worker) serves the app through a trusted identity gateway. It requires a D1 database bound as `DB`. Apply the [migrations](drizzle/) in order. The [storage service](db/service.ts) scopes records to the signed-in owner, checks revisions, and protects linked resume versions from deletion.

Before using another hosting provider, replace the gateway identity lookup in [the page](app/page.tsx), [workspace service](db/service.ts), and [export handler](db/attachment.ts) with verified server sessions. Never trust client-supplied identity headers. The working draft stays in the browser. Explicitly saved versions go to the account.

Run these commands from the repository root for the Worker build.

```sh
npm ci
npm --prefix lab ci
npm --prefix lab run typecheck
npx tsc --noEmit
npm test
npm run build
```

The [editor tests](lab/test) cover rendering, imports, and resume workflows. The [workspace tests](test/storage.test.ts) use an in-memory database to exercise account isolation, version conflicts, and linked records.

</details>
