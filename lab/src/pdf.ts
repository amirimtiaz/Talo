import { PDFDocument, PDFName, PDFString, rgb } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { files } from './fonts'
import { H, W, paintText, type Layout } from './layout'
import { safeURL } from './model'

function color(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}
export async function renderPdf(layout: Layout, title = 'Resume') {
  if (layout.missing.length)
    throw Error(
      'Unsupported characters in this font. Replace ' +
        layout.missing.slice(0, 10).join(' ') +
        ' before exporting.',
    )
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  pdf.setTitle(title)
  pdf.setCreator('Talo Resume Lab')
  const used = new Set(
    layout.pages
      .flat()
      .flatMap((l) =>
        l.marks.flatMap((m) => (m.type === 'text' ? paintText(m).map((v) => v.font) : [])),
      ),
  )
  const fonts = new Map(
    await Promise.all(
      [...used].map(
        async (id) =>
          [
            id,
            await pdf.embedFont(new Uint8Array(files[id]), {
              subset: true,
              features: { liga: false, kern: false, clig: false },
            }),
          ] as const,
      ),
    ),
  )
  for (const lines of layout.pages) {
    const page = pdf.addPage([W, H]),
      links = []
    for (const line of lines)
      for (const m of line.marks) {
        const y = H - line.y - m.y,
          fill = color(m.color)
        if (m.type === 'text') {
          for (const part of paintText(m))
            page.drawText(part.text, {
              x: part.x,
              y,
              font: fonts.get(part.font)!,
              size: m.size,
              color: fill,
            })
          const url = m.url && safeURL(m.url)
          if (url)
            links.push(
              pdf.context.register(
                pdf.context.obj({
                  Type: 'Annot',
                  Subtype: 'Link',
                  Rect: [m.x, y - m.size * 0.25, m.x + m.w, y + m.size * 0.85],
                  Border: [0, 0, 0],
                  A: { Type: 'Action', S: 'URI', URI: PDFString.of(url.replace(/([\\()])/g, '\\$1')) },
                }),
              ),
            )
        } else if (m.type === 'dot')
          page.drawCircle({ x: m.x + m.w / 2, y: y - m.h / 2, size: m.w / 2, color: fill })
        else page.drawRectangle({ x: m.x, y: y - m.h, width: m.w, height: m.h, color: fill })
      }
    if (links.length) page.node.set(PDFName.of('Annots'), pdf.context.obj(links))
  }
  return pdf.save()
}
