import { build } from 'esbuild'
import fs from 'node:fs/promises'
const opts = {
  bundle: true,
  splitting: true,
  chunkNames: 'chunks/[name]-[hash]',
  format: 'esm',
  target: 'es2022',
  jsx: 'automatic',
  loader: { '.woff': 'binary', '.woff2': 'dataurl', '.svg': 'dataurl' },
  minify: true,
  legalComments: 'eof',
  logLevel: 'info',
}
// Clear generated chunks and declarations from earlier releases.
for (const folder of ['dist', 'lib']) {
  await fs.rm(folder + '/chunks', { recursive: true, force: true })
}
for (const f of await fs.readdir('lib').catch(() => [])) {
  if (f.endsWith('.d.ts')) await fs.rm('lib/' + f)
}
await fs.mkdir('dist', { recursive: true })
await fs.mkdir('lib', { recursive: true })
await Promise.all([
  build({
    ...opts,
    entryPoints: ['src/index.ts'],
    external: ['react', 'react-dom', 'react/jsx-runtime'],
    outdir: 'lib',
    banner: { js: "'use client';" },
  }),
  build({
    ...opts,
    entryPoints: { lab: 'demo/main.tsx' },
    outdir: 'dist',
    define: { 'process.env.NODE_ENV': '"production"' },
  }),
])
await fs.copyFile('demo/index.html', 'dist/index.html')
await fs.copyFile('src/talo.svg', 'dist/talo.svg')
let licenses = await fs.readFile('src/type/NOTICE.txt', 'utf8')
licenses += '\n\n' + (await fs.readFile('THIRD_PARTY.md', 'utf8'))
for (const type of [
  '@fontsource/eb-garamond',
  '@fontsource/libre-caslon-text',
  '@fontsource/neuton',
  '@fontsource/roboto',
  '@fontsource/nunito',
  '@fontsource-variable/inter',
  'pdf-lib',
  '@pdf-lib/fontkit',
  'lucide-react',
  'react',
  'react-dom',
  'scheduler',
  'pako',
  '@pdf-lib/standard-fonts',
  '@pdf-lib/upng',
  'tslib',
  'pdfjs-dist',
  'fflate',
  'xmlchars',
]) {
  const file = (await fs.readdir('node_modules/' + type)).find((f) => /^license(\.\w+)?$/i.test(f))
  if (!file && type === '@pdf-lib/fontkit') {
    const mit = await fs.readFile('node_modules/pdf-lib/LICENSE.md', 'utf8')
    licenses +=
      '\n\n@pdf-lib/fontkit\n\n' + mit.replace('2019 Andrew Dillon', 'Andrew Dillon and Devon Govett')
    continue
  }
  if (!file) throw Error('License missing for ' + type)
  licenses += '\n\n' + type + '\n\n' + (await fs.readFile('node_modules/' + type + '/' + file, 'utf8'))
}
licenses += '\n\n' + (await fs.readFile('src/saxes-notice.txt', 'utf8'))
await Promise.all(['dist', 'lib'].map((d) => fs.writeFile(d + '/licenses.txt', licenses)))
