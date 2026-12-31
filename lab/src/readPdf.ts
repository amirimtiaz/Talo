import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import 'pdfjs-dist/legacy/build/pdf.worker.mjs'
import { safeURL } from './schema'
import { ImportError } from './files'
type Fragment = { x: number; y: number; w: number; h: number; s: string }
type WebLink = { rect: number[]; url?: string }
function joinLine(pieces: Fragment[], links: WebLink[]) {
  const ordered = pieces.sort((a, b) => a.x - b.x)
  let row = '',
    end = 0
  for (const { x, w, h, s: label } of ordered) {
    const gap = x - end
    if (row && gap > Math.max(8, h * 0.95)) row += '\t'
    else if (row && gap > h * 0.14 && !/\s$/.test(row) && !/^\s/.test(label)) row += ' '
    row += label
    end = x + w
  }
  // PDF readers may combine all four contact runs into one item.
  const y = ordered[0].y
  const web = links
    .filter((l) => l.url && l.rect && l.rect[1] - 2 <= y && y <= l.rect[3] + 2)
    .sort((a, b) => a.rect[0] - b.rect[0])
    .map((l) => safeURL(l.url!))
    .filter((url) => url.startsWith('http'))
  return row
    .trim()
    .replace(
      /(^|[|\s·])((?:linkedin|github|portfolio|website|personal site))(?=$|[|\s·])/gi,
      (whole, prefix: string, label: string) => {
        const match = web.find((url) =>
          /linkedin|github/i.test(label)
            ? new URL(url).hostname.includes(label.toLowerCase())
            : !/linkedin|github/i.test(new URL(url).hostname),
        )
        return match ? prefix + match : whole
      },
    )
}
export async function pdfText(bytes: Uint8Array) {
  // No external worker, fonts, print actions or PDF scripting. Only text and contact links are read.
  const task = getDocument({
    data: bytes,
    useWorkerFetch: false,
    disableFontFace: true,
    isOffscreenCanvasSupported: false,
    verbosity: 0,
    useSystemFonts: false,
    isEvalSupported: false,
  })
  try {
    const pdf = await task.promise
    if (pdf.numPages > 10)
      throw new ImportError(
        'This file has more than 10 pages. Choose a shorter PDF or paste just your resume.',
      )
    const result: string[] = []
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber)
      const [content, annotations] = await Promise.all([
        page.getTextContent(),
        page.getAnnotations({ intent: 'display' }),
      ])
      const pieces: Fragment[] = []
      for (const item of content.items) {
        if (!('str' in item) || !item.str.trim()) continue
        pieces.push({
          x: item.transform[4],
          y: item.transform[5],
          w: item.width,
          h: item.height || 10,
          s: item.str,
        })
      }
      if (!pieces.length)
        throw new ImportError(
          'Page ' +
            pageNumber +
            ' has no selectable text. Use a text-based copy or paste the full resume.',
        )
      pieces.sort((a, b) => b.y - a.y)
      const rows: Fragment[][] = []
      for (const piece of pieces) {
        const current = rows.at(-1)
        if (!current || Math.abs(current[0].y - piece.y) > Math.min(3, piece.h * 0.35))
          rows.push([piece])
        else current.push(piece)
      }
      let inEntries = false,
        indent = Infinity,
        priorY = Infinity
      for (const row of rows) {
        let line = joinLine(row, annotations)
        if (!line || /^(?:page\s*)?\d+\s*(?:\/|of)\s*\d+$/i.test(line)) continue
        const x = row[0].x
        if (
          /^(?:.*experience|education|projects|leadership(?: & extracurricular activities)?|extracurricular.*|employment|work history|volunteer.*)$/i.test(
            line,
          )
        ) {
          inEntries = true
          indent = Infinity
        } else if (
          /^(?:.*skills|skills.*|summary|profile|additional information.*|certifications)$/i.test(line)
        )
          inEntries = false
        else if (inEntries) {
          // Some PDFs paint bullet circles as paths. Reconstruct hanging indents from text positions.
          indent = Math.min(indent, x)
          if (x - indent > 6 && !line.includes('\t') && !/^[•◦▪●\-–·]/.test(line)) {
            const prev = result.at(-1) ?? ''
            const continuation =
              priorY - row[0].y < row[0].h * 1.6 &&
              !/[.!?]$/.test(prev) &&
              !prev.includes('\t') &&
              /^(?:[•▪·]|[a-z])/.test(prev)
            if (!continuation) line = '• ' + line
          }
        }
        result.push(line)
        priorY = row[0].y
      }
      page.cleanup()
    }
    return result.join('\n')
  } finally {
    await task.destroy()
  }
}
