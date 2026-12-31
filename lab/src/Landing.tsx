import { useEffect, useRef, useState, useMemo } from 'react'
import {
  Play,
  Plus,
  Minus,
  Menu,
  X,
  FileText,
  PanelsTopLeft,
  Sparkles,
  Bookmark,
  CalendarDays,
  UsersRound,
  Settings2,
  Loader2,
} from 'lucide-react'
import { Brand, CompanyLogo } from './Brand'
import { Dashboard, type Route } from './Dashboard'
import { sampleJobs } from './demoSpace'
import { exampleFor, type Template } from './model'
import { typeset } from './layout'
import { Paper } from './Paper'
import { installFonts } from './fonts'

import { Modal } from './Save'

export const navLinks = [
  ['dashboard', 'Overview', PanelsTopLeft],
  ['applications', 'Applications', Bookmark],
  ['calendar', 'Follow-ups', CalendarDays],
  ['contacts', 'Contacts', UsersRound],
  ['editor', 'Resume Lab', Sparkles],
  ['resumes', 'Saved resumes', FileText],
  ['settings', 'Settings', Settings2],
] as const

export function Waves() {
  return (
    <svg className="ta-waves" aria-hidden="true" viewBox="0 0 1600 760" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#fbfcff" />
          <stop offset=".65" stopColor="#edf2ff" />
          <stop offset="1" stopColor="#c4cfff" />
        </linearGradient>
        <linearGradient id="ice" x1="0" x2="0.26" y1="0" y2="1">
          <stop stopColor="#d3f7ff" />
          <stop offset=".19" stopColor="#a2dcff" />
          <stop offset=".4" stopColor="#7997ff" />
          <stop offset=".63" stopColor="#b4b9ff" />
          <stop offset=".89" stopColor="#eceaff" />
        </linearGradient>
        <linearGradient id="bluefold" x1=".11" x2=".33" y1=".04" y2=".74">
          <stop stopColor="#effeff" />
          <stop offset=".15" stopColor="#bbecff" />
          <stop offset=".35" stopColor="#73c6ff" />
          <stop offset=".54" stopColor="#4b87ff" />
          <stop offset=".68" stopColor="#5363f9" />
          <stop offset="1" stopColor="#a79bff" />
        </linearGradient>
        <linearGradient id="violetfold" x1=".86" x2=".68" y1="0" y2=".7">
          <stop stopColor="#e4d9ff" />
          <stop offset=".17" stopColor="#b4abff" />
          <stop offset=".35" stopColor="#9274fa" />
          <stop offset=".53" stopColor="#6c59ff" />
          <stop offset=".74" stopColor="#94baff" />
          <stop offset="1" stopColor="#dceaff" />
        </linearGradient>
        <linearGradient id="pearl" x1=".05" x2=".88" y1=".7" y2=".34">
          <stop stopColor="#f9faff" />
          <stop offset=".1" stopColor="#dce8ff" />
          <stop offset=".35" stopColor="#a6c3ff" />
          <stop offset=".72" stopColor="#f9f6ff" />
          <stop offset="1" stopColor="#d0c7fc" />
        </linearGradient>
        <linearGradient id="glow" x1=".9" x2=".76" y1="0" y2=".7">
          <stop stopColor="#fcfaff" />
          <stop offset=".12" stopColor="#f4e5ff" />
          <stop offset=".38" stopColor="#c8b1ff" />
          <stop offset=".86" stopColor="#919fff" />
        </linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0H1600V760H0Z" />
      <path fill="url(#ice)" opacity=".46" d="M-120 18C192 260 350 584 1010 558L830 760H0Z" />
      <path fill="url(#glow)" opacity=".55" d="M1750 -125C1355 76 1430 474 643 506V760H1710Z" />
      <path fill="url(#bluefold)" d="M-140 61C183 245 206 496 722 535L737 760H-140Z" />
      <path fill="url(#violetfold)" d="M1760 -45C1336 148 1555 485 654 476L658 760H1700Z" />
      <path fill="url(#ice)" d="M-17 272C150 327 238 620 726 515L733 760H-35Z" />
      <path fill="url(#glow)" d="M1636 176C1419 269 1405 520 897 586L900 760H1640Z" />
      <path fill="url(#bluefold)" d="M-5 324C125 356 256 578 549 523C265 651 106 561 -5 487Z" />
      <path
        fill="url(#pearl)"
        d="M-15 549C134 261 402 515 793 540C1228 550 1358 562 1610 238L1620 761H-40Z"
      />
      <path fill="url(#violetfold)" opacity=".64" d="M1610 343C1472 443 1428 489 1064 556L1660 710Z" />
      <g fill="none" stroke="#fff" strokeWidth="1.15">
        {Array.from({ length: 26 }, (_, i) => (
          <path
            key={i}
            opacity={0.46 - 0.014 * i}
            d={
              'M-25 ' +
              (177 + i * 4.1) +
              ' C165 ' +
              (317 + i * 3.3) +
              ' 300 ' +
              (526 + i * 7) +
              ' 665 527'
            }
          />
        ))}
        {Array.from({ length: 25 }, (_, i) => (
          <path
            key={i}
            opacity={0.48 - 0.017 * i}
            d={
              'M1660 ' +
              (79 + i * 4) +
              ' C1403 ' +
              (163 + i * 6) +
              ' 1395 ' +
              (520 + i * 4.7) +
              ' 970 508'
            }
          />
        ))}
      </g>
    </svg>
  )
}

function Preview({ show }: { show: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, size] = useState(0.84)
  const jobs = useMemo(() => sampleJobs(), [])
  useEffect(() => {
    const observer = new ResizeObserver((entries) => size(entries[0].contentRect.width / 1210))
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <div id="product" className="ta-product" ref={ref}>
      <div className="ta-frame" style={{ height: scale * 721 }}>
        <div
          className="ta-shot"
          inert={true}
          aria-hidden="true"
          style={{ transform: 'scale(' + scale + ')' }}
        >
          <div className="ta-side">
            <Brand />
            <nav>
              {navLinks.map(([id, label, Icon], i) => (
                <div key={id}>
                  {i === 0 && <small>Workspace</small>}
                  {i === 4 && <small>Resumes</small>}
                  <button aria-pressed={i === 0}>
                    <Icon size={19} />
                    {label}
                  </button>
                </div>
              ))}
            </nav>
            <div className="ta-who">
              <span>MC</span>
              <div>
                Maya Chen<small>Example workspace</small>
              </div>
            </div>
          </div>
          <Dashboard
            profile={{
              name: 'Maya Chen',
              target: 'Product Manager',
              stage: 'professional',
              goal: 10,
              field: 'product',
            }}
            jobs={jobs}
            people={[]}
            inPreview
          />
        </div>
        <button
          className="ta-tour-launch"
          aria-label="Open interactive demo of Maya’s example dashboard"
          onClick={show}
        />
      </div>
    </div>
  )
}

function TemplateExample({ template }: { template: Template }) {
  const layout = useMemo(() => typeset(exampleFor(template, 'student')), [template])
  return (
    <div className="ta-page-sample">
      <Paper lines={layout.pages[0] || []} />
    </div>
  )
}
function Templates({ visit }: { visit: (template: Template) => void }) {
  const [template, choose] = useState<Template>('Standard')
  const [ready, prepare] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        observer.disconnect()
        installFonts()
          .then(() => prepare(true))
          .catch(() => {})
      },
      { rootMargin: '320px' },
    )
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <section id="templates" className="ta-showcase" ref={ref}>
      <div className="ta-showtext">
        <span className="ta-eyebrow">
          <Sparkles size={17} />
          Resume Lab
        </span>
        <h2>
          One resume for <em>each role.</em>
        </h2>
        <p>
          Start with your own resume or choose from nine editable designs. Check your bullets against a
          job description, then attach the version you sent to the application.
        </p>
        <div className="ta-template-picks">
          {(['Standard', 'Business', 'Simple', 'Jake’s'] as Template[]).map((x) => (
            <button key={x} aria-pressed={template === x} onClick={() => choose(x)}>
              {x}
            </button>
          ))}
        </div>
        <button className="ta-dark" onClick={() => visit(template)}>
          Try Resume Lab
        </button>
      </div>
      <div className="ta-showpaper">{ready && <TemplateExample template={template} />}</div>
    </section>
  )
}

export type Identity = {
  source: 'hosted' | 'local' | 'google'
  signedIn: boolean
  name: string
  storageId?: string
  login?: string
  logout?: string
}
const questions = [
  [
    'Can I import a resume I already have?',
    'Yes. Import a text-based PDF, DOCX or TXT file, or paste your text in Resume Lab. Check the extracted content before you import it. You can still change the layout or edit individual lines.',
  ],
  [
    'How does Talo measure my progress?',
    'Your funnel counts roles you added during the selected period and shows how many reached each stage. Your weekly goal counts applications by the date you submitted them, starting Monday.',
  ],
  [
    'Can I keep a different resume for each application?',
    'Yes. Save a named version and choose Link to job. Editing your draft later leaves the version on that application unchanged.',
  ],
  [
    'Does Talo send follow-ups for me?',
    'You choose a next step and a date. Talo lists it on your dashboard and follow-up calendar. You decide when to contact someone.',
  ],
  [
    'What happens to the data in the demo?',
    'The demo opens with fictional applications in a separate browser session. Your demo edits stay in that tab and never go into your personal workspace.',
  ],
]
export function Landing({
  identity,
  enter,
  preview,
  error,
}: {
  identity: Identity
  enter: (page: Route) => void
  preview: (route: Route, template?: Template) => void
  error: string
}) {
  const [menu, expand] = useState(false)
  const [login, sign] = useState(false)
  const [pending, wait] = useState(false)
  const [trouble, fail] = useState('')
  const showWorkspace = identity.signedIn
  const [destination, setDestination] = useState<Route>('dashboard')
  const start = (page: Route) => {
    if (identity.signedIn || identity.source === 'local') {
      enter(page)
      return
    }
    setDestination(page)
    fail('')
    sign(true)
  }
  const primary = () => start('dashboard')
  const next =
    destination === 'editor'
      ? 'Resume Lab'
      : destination === 'applications'
        ? 'your applications'
        : 'your dashboard'
  async function google() {
    wait(true)
    fail('')
    try {
      const response = await fetch('/auth/csrf', { cache: 'no-store' })
      const json = (await response.json()) as { csrfToken?: string }
      if (!response.ok || !json.csrfToken) throw Error()
      const form = document.createElement('form')
      form.action = '/auth/signin/google'
      form.method = 'post'
      form.target = '_top'
      for (const [name, value] of Object.entries({
        csrfToken: json.csrfToken,
        callbackUrl: location.origin + '/?welcome=' + destination,
      })) {
        const input = document.createElement('input')
        input.type = 'hidden'
        input.name = name
        input.value = value
        form.appendChild(input)
      }
      document.body.appendChild(form)
      form.submit()
    } catch {
      wait(false)
      fail('Could not start sign-in. Please try again.')
    }
  }
  const reveal = (id: string) => {
    expand(false)
    document.getElementById(id)?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <div className="ta-landing">
      <div className="ta-cover">
        <header className="ta-top">
          <Brand />
          <nav data-open={menu}>
            <button onClick={() => reveal('product')}>Product</button>
            <button onClick={() => reveal('templates')}>Resume Lab</button>
            <button onClick={() => reveal('faq')}>FAQ</button>
          </nav>
          <div className="ta-right">
            {!showWorkspace && (
              <button
                className="ta-sign"
                onClick={() => {
                  setDestination('dashboard')
                  sign(true)
                }}
              >
                {identity.source === 'local' ? 'Local access' : 'Sign in'}
              </button>
            )}
            <button className="ta-dark" onClick={primary}>
              {showWorkspace ? 'Open workspace' : 'Get started'}
            </button>
            <button
              className="ta-mobile-nav"
              aria-label="Toggle menu"
              aria-expanded={menu}
              onClick={() => expand(!menu)}
            >
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </header>
        <div className="ta-sky">
          <Waves />
        </div>
        <div className="ta-hero">
          <div className="ta-floats" aria-hidden="true">
            {['Google', 'Figma', 'Spotify', 'Slack', 'Notion', 'Microsoft'].map((name, i) => (
              <div key={name} className={'ta-tile tile-' + i}>
                <CompanyLogo company={name} />
              </div>
            ))}
          </div>
          <h1>
            Your job search,
            <br />
            all in <em>one place.</em>
          </h1>
          <p>
            Build tailored resumes, track applications, and stay on top of every follow-up with Talo.
          </p>
          <div className="ta-hero-actions">
            <button className="tl-primary" onClick={() => start('editor')}>
              <FileText size={18} />
              Upgrade my resume
            </button>
            <button className="tl-outline" onClick={() => start('applications')}>
              <PanelsTopLeft size={18} />
              Track applications
            </button>
          </div>
          <button className="tx-demo" onClick={() => preview('dashboard')}>
            <Play size={13} fill="currentColor" />
            Explore demo
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
        <Preview show={() => preview('dashboard')} />
      </div>
      <Templates visit={(template) => preview('editor', template)} />
      <section id="faq" className="ta-faq">
        <h2>
          Questions, <em>answered.</em>
        </h2>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={19} />
                <Minus size={19} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <footer>
        <Brand />
        <span>© {new Date().getFullYear()} Talo</span>
        <button onClick={() => preview('dashboard')}>Explore demo</button>
        <button onClick={primary}>{showWorkspace ? 'Open workspace' : 'Get started'}</button>
      </footer>
      {login && (
        <Modal
          title={identity.source === 'local' ? 'Local workspace' : 'Sign in to Talo'}
          close={() => sign(false)}
        >
          <div className="tl-window-body ta-signin">
            <Brand />
            {identity.source === 'google' ? (
              <>
                <p>Continue to {next}. Your progress will be saved to your account.</p>
                <button disabled={pending} className="tl-outline" onClick={google}>
                  {pending ? <Loader2 size={18} /> : <CompanyLogo company="Google" size={24} />}Continue
                  with Google
                </button>
                {trouble && <p role="alert">{trouble}</p>}
              </>
            ) : identity.source === 'hosted' ? (
              <>
                <p>
                  Sign in to open {next}. You can choose Continue with Google on the ChatGPT sign-in
                  screen.
                </p>
                <a
                  className="tl-primary"
                  href={identity.login?.replace('dashboard', destination)}
                  target="_top"
                >
                  Continue with ChatGPT
                </a>
              </>
            ) : (
              <>
                <p>
                  This local installation keeps your data in this browser. You can also explore a
                  temporary demo.
                </p>
                <button className="tl-primary" onClick={() => enter(destination)}>
                  Continue on this device
                </button>
              </>
            )}
            <button onClick={() => preview(destination)} className="tl-soft">
              Explore demo
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
