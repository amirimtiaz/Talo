import { createContext, useContext, useRef, useState } from 'react'
import { Camera, X } from 'lucide-react'
import { marks } from './marks'
import { initials } from './pipeline'
const norm = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[.,]+/g, '')
    .replace(
      /(?:\s+(?:incorporated|technologies|inc|corporation|corp|company|llc|limited|ltd|plc|co|group))+\s*$/,
      '',
    )
    .replace(/[^a-z0-9]/g, '')
const catalog = new Map(marks.map(([n, u]) => [norm(n), u]))
const aliases: Record<string, string> = {
  googlellc: 'Google',
  applecomputer: 'Apple',
  jpmorganchase: 'Chase',
  goldmansachsbank: 'Goldman Sachs',
  bofaamerica: 'Bank of America',
  deltalines: 'Delta',
  deltaairlines: 'Delta',
  generalelectric: 'General Electric',
  ge: 'General Electric',
  meta: 'Meta',
  msft: 'Microsoft',
  stripepayments: 'Stripe',
  microsoftazure: 'Microsoft',
  hpinc: 'HP',
  salesforcecom: 'Salesforce',
  sonyinteractiveentertainment: 'PlayStation',
  wellsfargobank: 'Wells Fargo',
  delltechnologies: 'Dell',
  electronicarts: 'EA',
  aws: 'Amazon Web Services',
  alphabet: 'Google',
  metaplatforms: 'Meta',
  facebook: 'Meta',
  amazoncom: 'Amazon',
  amex: 'American Express',
  bofa: 'Bank of America',
  bofasecurities: 'Bank of America',
  chasebank: 'Chase',
  snap: 'Snapchat',
  snapinc: 'Snapchat',
  googlecloudplatform: 'Google Cloud',
  samsungelectronics: 'Samsung',
  mcdonalds: 'McDonalds',
  pwc: 'PwC',
  att: 'AT&T',
  verizoncommunications: 'Verizon',
  ericssonmobile: 'Ericsson',
  twitter: 'X',
  redhat: 'Red Hat',
  nvidia: 'Nvidia',
  intuitquickbooks: 'Intuit',
  ibm: 'IBM',
  adobesystems: 'Adobe',
  appliedmaterials: 'Applied Materials',
  ciscosystems: 'Cisco',
  teslamotors: 'Tesla',
  united: 'United Airlines',
  unitedparcelservice: 'UPS',
  openai: 'OpenAI',
}
for (const [k, v] of Object.entries(aliases)) {
  const asset = catalog.get(norm(v))
  if (asset && !catalog.has(k)) catalog.set(k, asset)
}
export const companyMark = (company: string) =>
  catalog.get(norm(company)) || catalog.get(norm(company.split(/\s+[-–—|]\s+|\s+\(/)[0]))
export const CompanyMarks = createContext<ReadonlyMap<string, string>>(new Map())
export function uploadedMarks(
  items: ReadonlyArray<{ data: { company: string; logo?: string }; updated: string }>,
) {
  const custom = new Map<string, string>()
  for (const { data } of [...items]
    .filter((a) => a.data.logo && a.data.company)
    .sort((a, b) => a.updated.localeCompare(b.updated))) {
    const key = norm(data.company)
    if (key && data.logo) custom.set(key, data.logo)
  }
  return custom
}
function useLogo(company: string, logo?: string) {
  const shared = useContext(CompanyMarks)
  return logo || shared.get(norm(company)) || companyMark(company)
}
export function CompanyLogo({
  company,
  logo,
  size = 38,
}: {
  company: string
  logo?: string
  size?: number
}) {
  const src = useLogo(company, logo)
  const tone = ['#4545cf', '#006775', '#b34565', '#7a49b3', '#285ca4'][
    (company.toLowerCase().charCodeAt(0) || 0) % 5
  ]
  return (
    <span
      className="ta-emblem"
      style={{
        width: size,
        height: size,
        color: tone,
        fontSize: size * 0.37,
        background: src ? 'white' : tone + '10',
      }}
      aria-hidden="true"
    >
      {src ? <img src={src} alt="" draggable={false} /> : initials(company)}
    </span>
  )
}
export function Suggestions() {
  return (
    <datalist id="ta-companies">
      {marks.map(([name]) => (
        <option key={name} value={name} />
      ))}
    </datalist>
  )
}
async function logoFile(file: File) {
  if (!['image/webp', 'image/jpeg', 'image/png'].includes(file.type) || file.size > 5000000)
    throw Error()
  const picture = await createImageBitmap(file)
  try {
    if (!picture.width || !picture.height || picture.width * picture.height > 25000000) throw Error()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 112
    const ctx = canvas.getContext('2d')!
    const k = 112 / Math.max(picture.width, picture.height)
    const w = picture.width * k,
      h = picture.height * k
    ctx.drawImage(picture, (112 - w) / 2, (112 - h) / 2, w, h)
    const data = canvas.toDataURL('image/webp', 0.9)
    if (data.length > 64000) throw Error()
    return data
  } finally {
    picture.close()
  }
}
export function CompanyInput({
  company,
  logo,
  change,
  optional = false,
  onBusy,
}: {
  company: string
  logo?: string
  optional?: boolean
  onBusy?: (loading: boolean) => void
  change: (company: string, logo: string) => void
}) {
  const current = useLogo(company, logo)
  const picker = useRef<HTMLInputElement>(null),
    [error, fail] = useState(''),
    [loading, wait] = useState(false)
  return (
    <div className="ta-company-field">
      <button
        type="button"
        disabled={loading}
        title="Choose a PNG, JPG or WebP logo"
        aria-label="Upload company logo"
        onClick={() => picker.current?.click()}
      >
        <CompanyLogo company={company} logo={logo} size={46} />
        <Camera size={16} />
      </button>
      <label className="tl-field">
        Company
        <input
          type="text"
          required={!optional}
          maxLength={300}
          value={company}
          list="ta-companies"
          autoComplete="off"
          disabled={loading}
          placeholder="Company name"
          onChange={(e) => {
            fail('')
            change(e.target.value, '')
          }}
        />
      </label>
      <Suggestions />
      <input
        hidden
        ref={picker}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          wait(true)
          onBusy?.(true)
          fail('')
          try {
            change(company, await logoFile(f))
          } catch {
            fail('Try a PNG, JPG or WebP under 5 MB.')
          } finally {
            wait(false)
            onBusy?.(false)
          }
        }}
      />
      <div className="ta-upload">
        {loading ? (
          'Reading logo…'
        ) : logo ? (
          <button type="button" onClick={() => change(company, '')}>
            <X size={13} />
            Remove custom logo
          </button>
        ) : (
          <button type="button" onClick={() => picker.current?.click()}>
            {current ? 'Change logo' : 'Upload logo'}
          </button>
        )}
      </div>
      {error && (
        <span className="ta-logo-error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
export function Brand() {
  return (
    <span className="ta-brand">
      <i aria-hidden="true" />
      talo
    </span>
  )
}
