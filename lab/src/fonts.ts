import fontkit from '@pdf-lib/fontkit'
import type { Family } from './model'
import n from '@fontsource/neuton/files/neuton-latin-400-normal.woff'
import ni from '@fontsource/neuton/files/neuton-latin-400-italic.woff'
import nb from '@fontsource/neuton/files/neuton-latin-700-normal.woff'
import r from '@fontsource/roboto/files/roboto-latin-400-normal.woff'
import ri from '@fontsource/roboto/files/roboto-latin-400-italic.woff'
import rb from '@fontsource/roboto/files/roboto-latin-500-normal.woff'
import g from '@fontsource/eb-garamond/files/eb-garamond-latin-400-normal.woff'
import gi from '@fontsource/eb-garamond/files/eb-garamond-latin-400-italic.woff'
import gb from '@fontsource/eb-garamond/files/eb-garamond-latin-700-normal.woff'
import c from '@fontsource/libre-caslon-text/files/libre-caslon-text-latin-400-normal.woff'
import ci from '@fontsource/libre-caslon-text/files/libre-caslon-text-latin-400-italic.woff'
import cb from '@fontsource/libre-caslon-text/files/libre-caslon-text-latin-700-normal.woff'
import u from '@fontsource/nunito/files/nunito-latin-400-normal.woff'
import ui from '@fontsource/nunito/files/nunito-latin-400-italic.woff'
import ub from '@fontsource/nunito/files/nunito-latin-700-normal.woff'
import texRegular from './type/TeXRoman-Regular.woff'
import texItalic from './type/TeXRoman-Italic.woff'
import texBold from './type/TeXRoman-Bold.woff'
import texCaps from './type/TeXRoman-Caps.woff'
import texDisplay from './type/TeXRoman-Display.woff'
import serifRegular from './type/ClassicSerif-Regular.woff'
import serifItalic from './type/ClassicSerif-Italic.woff'
import serifBold from './type/ClassicSerif-Bold.woff'
import serifCaps from './type/ClassicSerif-Caps.woff'
import serifDisplay from './type/ClassicSerif-Display.woff'
import businessRegular from './type/BusinessRoman-Regular.woff'
import businessItalic from './type/BusinessRoman-Italic.woff'
import businessBold from './type/BusinessRoman-Bold.woff'
// Keep the document format compatible with the original preview. Only open
// typefaces are embedded in the distributed browser and PDF builds.
export const familyLabel = (family: Family) =>
  family === 'Times New Roman' ? 'Classic Serif (Times style)' :
  family === 'Reference Serif' ? 'EB Garamond (Reference)' : family
const families: Record<Family, Uint8Array[]> = {
  'Times New Roman': [serifRegular, serifItalic, serifBold],
  'Reference Serif': [g, gi, gb, gi],
  'Business Roman': [businessRegular, businessItalic, businessBold],
  'TeX Roman': [texRegular, texItalic, texBold, texCaps, texDisplay],
  'Classic Serif': [serifRegular, serifItalic, serifBold, serifCaps, serifDisplay],
  Neuton: [n, ni, nb],
  Roboto: [r, ri, rb],
  'EB Garamond': [g, gi, gb],
  'Libre Caslon Text': [c, ci, cb],
  Nunito: [u, ui, ub],
}
export const files = Object.fromEntries(
  Object.entries(families).flatMap(([key, fonts]) =>
    fonts.map((bytes, i) => [fontID(key as Family, i), bytes]),
  ),
)
export function fontID(key: Family, i = 0) {
  return 'Talo' + key.replaceAll(' ', '') + i
}
let installed: Promise<void> | null = null
export function installFonts() {
  return (installed ??= Promise.all(
    Object.entries(files).map(async ([key, bytes]) => {
      const face = new FontFace(key, new Uint8Array(bytes).buffer)
      await face.load()
      document.fonts.add(face)
    }),
  ).then(() => {}))
}
const cache = new Map<string, Record<number, number>>()
const loaders = new Map<string, ReturnType<typeof fontkit.create>>()
function getFont(id: string) {
  let font = loaders.get(id)
  if (!font) {
    font = fontkit.create(files[id])
    loaders.set(id, font)
  }
  return font
}
// These private document subsets only cover letters in the original artwork.
// Keep additional text editable with the corresponding open face. The same runs
// are used for measurement, the on-screen SVG, and selectable PDF text.
const fallbacks: Record<string, string> = {}
for (const i of [0, 1, 2]) {
  fallbacks[fontID('Times New Roman', i)] = fontID('Classic Serif', i)
  fallbacks[fontID('Reference Serif', i)] = fontID('EB Garamond', i)
}
fallbacks[fontID('Reference Serif', 3)] = fontID('EB Garamond', 1)
function resolve(id: string, code: number) {
  return fallbacks[id] && !getFont(id).hasGlyphForCodePoint(code) ? fallbacks[id] : id
}
export function fontRuns(text: string, id: string) {
  if (!fallbacks[id]) return [{ text, font: id }]
  const out: { text: string; font: string }[] = []
  for (const c of text) {
    const font = resolve(id, c.codePointAt(0)!)
    const last = out.at(-1)
    if (last?.font === font) last.text += c
    else out.push({ text: c, font })
  }
  return out
}
export function unsupported(font: string, text: string) {
  return Array.from(text).filter((c) => {
    const cp = c.codePointAt(0)!
    return !getFont(resolve(font, cp)).hasGlyphForCodePoint(cp)
  })
}
export function width(text: string, id: string, size: number) {
  let table = cache.get(id)
  if (!table) {
    table = {}
    cache.set(id, table)
  }
  let len = 0
  for (const c of text) {
    const code = c.codePointAt(0)!
    if (table[code] === undefined) {
      const f = getFont(resolve(id, code))
      table[code] = f.glyphForCodePoint(code).advanceWidth / f.unitsPerEm
    }
    len += table[code]
  }
  return len * size
}
