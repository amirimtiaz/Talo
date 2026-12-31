import { unzipSync, strFromU8 } from 'fflate'
import { SaxesParser } from 'saxes'
import { safeURL } from './schema'
import { ImportError } from './files'
const local = (tag: string) => tag.split(':').at(-1)!
function xml(data: Uint8Array) {
  const input = strFromU8(data)
  if (/<!DOCTYPE|<!ENTITY/i.test(input)) throw Error('Unsupported XML')
  return input
}
export function wordText(input: Uint8Array) {
  let size = 0,
    count = 0
  const files = unzipSync(input, {
    filter: (f) => {
      if (
        !/^word\/(?:(?:header\d+|footer\d+|document)\.xml|_rels\/(?:header\d+|footer\d+|document)\.xml\.rels)$/.test(
          f.name,
        )
      )
        return false
      size += f.originalSize
      if (size > 10000000 || ++count > 40)
        throw new ImportError('The Word document is too complex to read here. Paste the text instead.')
      return true
    },
  })
  if (!files['word/document.xml']) throw Error('Invalid document')
  const parts = Object.keys(files)
    .filter((k) => k.endsWith('.xml'))
    .sort((a, b) => order(a) - order(b))
  function order(k: string) {
    return k.includes('header') ? -1 : k.includes('footer') ? 1 : 0
  }
  const output: string[] = []
  for (const file of parts) {
    const links = new Map<string, string>()
    const rel = files[file.replace('word/', 'word/_rels/') + '.rels']
    if (rel) {
      const parser = new SaxesParser()
      parser.on('opentag', ({ name, attributes: a }) => {
        if (local(name) === 'Relationship' && a.Type?.endsWith('/hyperlink') && a.Id && a.Target) {
          const link = safeURL(a.Target)
          if (link.startsWith('http')) links.set(a.Id, link)
        }
      })
      parser.write(xml(rel)).close()
    }
    let line = '',
      text = false,
      listed = false,
      link = '',
      linkStart = 0,
      skip = 0
    let cells: string[] | undefined,
      cell: string[] = []
    const prefix = (s: string) => (listed && !/^[•\-·]/.test(s) ? '• ' + s : s)
    const finish = () => {
      const trimmed = line.trim()
      if (trimmed) (cells ? cell : output).push(prefix(trimmed))
      line = ''
      listed = false
    }
    const parser = new SaxesParser()
    parser.on('opentag', ({ name, attributes: a }) => {
      const tag = local(name)
      if (tag === 'del' || tag === 'moveFrom') {
        skip++
        return
      }
      if (skip) return
      if (tag === 'tr') cells = []
      if (tag === 'tc') cell = []
      if (tag === 't') text = true
      if (tag === 'br' || tag === 'cr') finish()
      if (tag === 'tab') line += '\t'
      if (
        (tag === 'numId' && (a['w:val'] ?? '1') !== '0') ||
        (tag === 'pStyle' && /ListBullet/.test(a['w:val'] ?? ''))
      )
        listed = true
      if (tag === 'hyperlink') {
        link = links.get(a['r:id']) ?? ''
        linkStart = line.length
      }
    })
    parser.on('text', (s) => {
      if (text && !skip) line += s
    })
    parser.on('closetag', ({ name }) => {
      const tag = local(name)
      if (tag === 'del' || tag === 'moveFrom') {
        skip--
        return
      }
      if (skip) return
      if (tag === 't') text = false
      if (tag === 'hyperlink') {
        if (
          link &&
          /^(?:linkedin|github|portfolio|website|personal site)$/i.test(line.slice(linkStart).trim())
        )
          line = line.slice(0, linkStart) + link
        link = ''
      }
      if (tag === 'p') finish()
      if (tag === 'tc' && cells) cells.push(cell.join('\n'))
      if (tag === 'tr' && cells) {
        // Align organization/location and role/date when the author used a table.
        const columns = cells.map((c) => c.split('\n'))
        if (columns.length === 2 && columns.every((c) => c.length <= 3)) {
          for (let i = 0; i < Math.max(...columns.map((c) => c.length)); i++)
            output.push(
              columns
                .map((c) => c[i] ?? '')
                .join('\t')
                .trim(),
            )
        } else output.push(...cells)
        cells = undefined
      }
    })
    parser.write(xml(files[file])).close()
  }
  return output.join('\n')
}
