# Talo Resume Lab

The Talo career workspace and its React editor share one versioned resume document. The same layout function measures every line for both the on-screen SVG and the downloadable, selectable PDF. The editor runs without an account, API key, database or font CDN.

## Run the demo

Use Node 24 and npm. From the lab folder run these commands.

    npm ci
    npm run typecheck
    npm test
    npm run build
    npm start

Open http://127.0.0.1:5173/ and rebuild after changes. The output in dist works on a static host. The local server is for development only.

Choose **Upgrade my resume** or **Track applications** for a browser-local workspace or **Explore demo** for a separate session with sample roles. Open Resume Lab in the navigation. For applications, contacts, weekly goals, dashboard definitions, the Google server option and private hosting, see the repository README.

1. The starting template and stage follow your onboarding choices. Standard opens in Student / Early Career by default. Use Design to choose a career stage and one of eight templates or Custom. Each card shows its specialty. The selected template shows the roles and industries it suits.
2. Choose Import your resume in Design, Content or the file menu. Upload a PDF with selectable text, DOCX or TXT, or paste text. Pick the stage and style, check the extracted text and confirm the import. The file menu also offers a blank resume and Talo JSON backups.
3. Click a line on the resume to open its editor. Reorder sections, entries, bullets and skill categories. On a phone, use Editor and Resume to switch views. Occupation / Industries, location and citizenship are optional under the name.
4. In AI Review, open a suggestion, compare the revision, check the facts and apply it. Undo restores the original. The sparkle button opens a specific bullet.
5. Save creates a named, editable version. Open Saved resumes to reopen it, export it or link it to an application. In Applications, add applications, change their stage, and keep contacts, follow-ups and notes.
6. Export PDF creates a US Letter PDF. Choose Download PDF, Open PDF or Print / Save as PDF. If the device supports file sharing, Share / Save to Files is also available. Fit one page tries a combination of readable margins, font size and spacing. If the text needs more space, the editor keeps multiple pages.
7. Save JSON backup preserves editable data, formatting and contact links. Use it for lossless transfers.

## Examples and styling

| Design | Student / Early Career | Career Professional | Best suited for |
| --- | --- | --- | --- |
| Standard | Zoe Martinez | Ethan Williams | Technical program management, business analysis and operations |
| Simple | Jordan Park | Maya Chen | Product management, growth and design |
| Jake’s | Noah Kim | Sofia Reyes | Software engineering, AI/ML and cloud infrastructure |
| Versatile | Arjun Patel | Lucas Rivera | Data analytics, data engineering, statistics and research |
| Business | Priya Shah | Roy Mustang | Investment banking, management consulting and private equity |
| Elegant | Camille Laurent | Nadia Brooks | Corporate strategy, consulting and strategic finance |
| Modern | Leah Nguyen | Marcus Reed | Business operations, process improvement and financial planning |
| All-Rounder | Lila Morgan | Samir Gupta | Interdisciplinary technology and business roles and rotational programs |
| Custom | Avery Flores | Devon Clarke | Design, portfolio work and mixed fields |

The eighteen examples are fictional. Each has its own education, experience and skill groups. Replace the sample contact details before sharing a resume. The product, engineering, data and interdisciplinary examples include projects. Use Add section to include a project or venture in another industry.

Student / Early Career pins Education first and Work Experience second when present. The leadership heading is Extracurricular Activities & Leadership. Career Professional uses Experience and Leadership. Professional examples can open with a short summary. Professional sections can be reordered. All-Rounder places Skills last by default. Jake’s offers dedicated Honors & Awards and Relevant Coursework fields under each school. Both are optional and use bold labels. A blank detail is omitted from the PDF.

Switching templates or stages changes the example while browsing untouched samples. Once you edit content, rename the document, import a resume or add a target job, the editor keeps your details when switching. An import starts a new draft after confirmation. Load example in the file menu returns to the selected stage and template. Save a JSON backup before replacing a draft you want to keep permanently.

The default contact line contains the phone number, LinkedIn, email and Website. Engineering, data and generalist examples include GitHub. Only LinkedIn, GitHub and website links appear blue and underlined. Phone and email stay clickable in the PDF. Long contact lines shrink to 8.5 pt before wrapping. Locations sit beside organizations and dates beside roles.

## Template finder and layout controls

In Design, take the four-question quiz and review the proposed order before applying it. Years suggest the stage, which you can override. Product, design, engineering and data recommendations include Projects. Strong professional experience goes just below an existing summary. Applying a recommendation preserves authored content. The Custom card offers an example for each stage and a confirmed Start blank action.

Click the resume or use the line picker in Content. Choose a family, size or style, or reset just that line. One authored line includes its wrapped continuations. A job title and date, for example, share a row. Drag a section handle on the sheet or in Content, or focus a handle and press an arrow key. Undo and redo work for these changes. JSON backups include the optional lineStyles and manualOrder fields. Hosts can call lineKey, moveSection, recommendedTemplate and recommend.

## Recruiter Analysis / ATS

Use ATS to scan the exported PDF or select a separate original file for a read-only check. Only the staged resume and job description are part of the saved draft. Original files, extracted results, the role title and custom filters stay in memory. The demo performs this work locally. General mode ignores the target description. It compares parsed contact, job and education fields with the document and reviews the strength of the evidence. Expand Extracted text to inspect the reader’s output.

Specific role adds a job description, a target role and optional comma-separated required and preferred terms. Exact searches normalize case and whitespace and respect word boundaries. Required terms use AND and preferred terms use OR. The separate evidence review uses a curated vocabulary and related phrases. Manually verify qualifications, seniority, unfamiliar terms and any suggested gaps. The parser can make errors, especially with columns or unusual headings. The feature cannot reproduce a particular employer’s settings, verify eligibility, assign an official score or predict a decision.

Hosts can use scanResume with a document and its typeset layout, plus an optional search profile and original file. Use reviewText for extracted plain text and searchTerms for literal search. Results are heuristic and intended for candidate coaching.

The design draws on [Lever’s field extraction guide](https://help.lever.co/s/article/Understanding-Resume-Parsing), Greenhouse’s [parsing limitations](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse), [candidate filtering](https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering) and [application review](https://support.greenhouse.io/hc/en-us/articles/4401963991707-Application-review-stage).

## Resume import

The file is processed locally. The browser loads the PDF or Word reader only when needed. No original upload is retained by the demo. Importing stores the parsed document using the same draft storage and onChange behavior as manual edits. A pasted role or location may be populated in the optional fields when present in the source.

Files can be up to 10 MB with up to 60,000 characters of text and up to 10 PDF pages. Scanned images and encrypted documents need a text-based copy. English-language heading and date heuristics work best for single-column resumes. Check text order on columns, unusual headings and complex tables. The review dialog shows what will be imported and allows corrections. If a line is misclassified, place section titles on separate lines, separate employer and location with a vertical bar, put role and date on the following line and start bullets with a dash. Profile links need a destination URL. A fallback block holds text with no recognized headings.

Skills use one line per category in the original v1 text field. For example, a programming category can be entered as `Programming: Python, Java, SQL`. The editor also supports adding, renaming, moving and removing individual groups. Existing explicit labels take priority on import. Plain lists are grouped with template-specific rules. Review the Other group for unfamiliar tools.

Programmatic hosts can read `profiles` and `examplesByStage`. Use `exampleFor(template, stage)` to get a copy, `blank(template, stage)` to start empty, and `changeStage(doc, stage)` to change stages. The default stage is `'student'`. Pass `'professional'` for the second set of examples. `examples` points to the student collection. The optional `stage` field travels with v1 backups.

Use `extractResume(file)` to get text and `parseResume(text, template, stage)` to get an editable doc, warnings and bulletCount. Use `groupSkills(text, template)` to categorize a list of skills. Ship all generated JavaScript chunks alongside the entry module.

The Standard and Elegant names use Libre Caslon Text. Standard retains Classic Serif for its headings and body. Business uses Business Roman with a lower header. Jake’s uses TeX Roman with a plain header and inset bullets. Versatile and Modern use EB Garamond. All-Rounder uses Classic Serif. Older font identifiers remain valid. See THIRD_PARTY.md for coverage and redistribution notes.

Numbers in achievements and summaries appear in bold. Academic grades sit below degrees with only the GPA label in bold. Abbreviated months get a period when rendered. Formatting a personal resume does not reorder or rewrite its bullet text.

Drafts from 0.1.0 through 1.0.0 remain compatible. An untouched two-stage example updates in place. Earlier default examples open Student / Standard. The editor infers the stage for older custom drafts from their first section. Classic maps to Elegant. Gold and Clean map to Simple. Gold highlight colors are discarded. The Talo mark and canvas decoration stay out of exports.

## Mount the full app

The standalone app owns the page and uses hash routing. Render it once in a client component. The default identity uses local storage. In the hosted project the server passes the signed-in state, display name and sign-in and sign-out paths. The private API checks identity separately for every request. A browser flag never grants account access.

    import { TaloApp } from '@talo/resume-lab'
    import '@talo/resume-lab/style.css'

    export default function App() {
      return <TaloApp />
    }

## Embed only the editor and tracker

The package has no dependency on a specific router, auth service, database or AI provider. Run npm pack in this folder. In a React 18 or 19 application install the resulting tarball with npm install followed by its path. The compiled module includes fonts and the PDF exporter. The reader modules load on demand. Serve lib/licenses.txt with your distribution. For a Next.js application, mount the editor on a client route and load its stylesheet once. Leave the lab out of the initial bundle of unrelated routes.

~~~~tsx
'use client'

import { ResumeLab, type Resume, type ReviewBullet } from '@talo/resume-lab'
import '@talo/resume-lab/style.css'

type EditorProps = {
  resumeId: string
  initial: Resume
  saveDraft: (doc: Resume) => void
  review?: ReviewBullet
}

export function ApplicationEditor({resumeId, initial, saveDraft, review}: EditorProps) {
  return (
    <ResumeLab
      key={resumeId}
      initialDocument={initial}
      onChange={saveDraft}
      reviewBullet={review}
      className="application-editor"
    />
  )
}
~~~~

Mount once the record is loaded. A changed React key remounts the editor with a fresh undo stack. Change the key when changing user, version or document. Set the height on your wrapper class to fit a CRM panel. The default is the viewport height.

- Pass blank() for an empty editor. With no initialDocument the demo loads a fictional example.
- readResume(value) validates a v1 document and returns a copy. The schema and limits live in src/schema.ts. Use stable IDs and keep the special education, experience and skills IDs when renaming those sections.
- onChange supplies an initial snapshot and subsequent committed edits. Debounce writes in the host and handle save conflicts there. The host owns authorization, retention, backups, and account deletion.
- The optional storageKey reads and writes one plaintext draft in browser local storage. A stored draft takes priority on mount. Omit it for server-managed drafts. The demo keeps named versions and job records under a distinct key ending in :records. Undo and unaccepted suggestions are temporary. Clearing site data removes all device-only records. Avoid entering personal information on shared devices.
- The default workspaceMode is device. Provide a unique storageKey for each user and workspace. Use workspaceMode="account" only with the authenticated workspace and export routes included in the parent project or equivalent services. In that mode named versions and job records are private to the signed-in account. The draft remains local when a storageKey is set.
- Each job can link to one saved snapshot. Editing the draft leaves that snapshot intact. The PDF is generated on demand. Hosts can call pdfFile(doc) or backupFile(doc) to create their own file actions.
- The application board and list share the same records. The follow-up filter uses the device calendar and excludes closed roles. It sends no messages.

## Feedback

AI Review works locally in English without credentials. It combines a small classifier trained from hand-labeled example sentences with writing rules. The Bullets tab prioritizes repeated claims, weak openings and missing outcomes. Open a suggestion to compare the original and proposed text. You can supply an observed result, edit the suggestion, or leave the bullet untouched. Changing detected quantities requires confirmation. Always check units, meaning, scope and credit as well. Nothing replaces a bullet until you apply it.

A single bullet can receive 30 points for an action, 30 for an outcome, 20 for quantitative evidence and 20 for clarity. The document score is a separate weighted average. It includes the variety of the writing and document structure. Education bullets are excluded from writing scores.

| Criterion | Points | Check |
| --- | ---: | --- |
| Outcomes | 30 | Share of bullets with a likely result, discounting goals and forecasts |
| Ownership | 20 | Share that start with a specific action |
| Evidence | 15 | Share with a quantity or comparison, excluding common dates and versions |
| Clarity | 10 | Share with 5 to 28 words and no excess phrasing detected |
| Variety | 10 | Share without near-duplicates or an opening verb used three or more times |
| Structure | 15 | Name, email, phone, education or experience, sections, job details and readable layout |

Job match accepts a job description or a short list of skills. It recognizes common phrases and aliases and looks for them in bullets first, then in skills, roles and other sections. Select a matched term to inspect the supporting text. The target is stored with the draft and JSON backup and never appears in the PDF. Keyword coverage has no effect on the score. The matcher can miss related skills or misunderstand context. Use the scores as editing prompts. They do not predict hiring or ATS decisions.

## Optional generative review

When the browser reports an already installed, available LanguageModel, the workshop can offer an on-device rewrite. It skips models requiring a download. The button uses the original bullet, role and up to 4,000 characters of the target. The standalone demo has no remote AI service or embedded key.

The host can provide a ReviewBullet callback for richer rewrites. This replaces the on-device button with an explicit provider request. No requests run while typing. The callback gets a single bullet, its role, the optional target, and an AbortSignal. It should return a reason and a rewrite. For example, the following client adapter calls a route owned by the host.

~~~~ts
import type { ReviewBullet } from '@talo/resume-lab'

export const review: ReviewBullet = async ({bullet, role, target, signal}) => {
  const response = await fetch('/api/resume/review', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({bullet, role, target}),
    signal
  })
  if (!response.ok) throw Error('Review is unavailable')
  return response.json()
}
~~~~

Supply the authenticated endpoint in the host. Keep provider keys on the server. Limit requests, validate all text lengths and response types, avoid raw resume logs, and ask the model to preserve scope, dates, uncertainty and every numerical claim. The prototype ships without this endpoint. The local reviewer works independently.

## Limits and testing

Only the bundled Latin fonts and US Letter are supported. Unsupported characters produce a visible warning before export. The static build has no account sync. Neither mode supports OCR or automatic merging of simultaneous edits. Tests import and compare all eighteen exported resumes, exercise DOCX tables and links, and cover document validation, link handling, local suggestions and grading, wrapping and overflow, font handling and all nine PDF layouts.
