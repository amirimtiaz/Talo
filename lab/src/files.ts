// File contents stay in the browser. The heavier readers load only after file selection.
const maxBytes = 10 * 1024 * 1024
export const maxChars = 60000
export class ImportError extends Error {}
export async function extractResume(file: File): Promise<string> {
  const ext = file.name.toLowerCase().split('.').pop()
  if (!file.size)
    throw new ImportError('This file is empty. Choose a different file or paste your resume.')
  if (file.size > maxBytes) throw new ImportError('Choose a file smaller than 10 MB or paste the text.')
  try {
    let raw: string
    if (ext === 'pdf')
      raw = await (await import('./readPdf')).pdfText(new Uint8Array(await file.arrayBuffer()))
    else if (ext === 'docx')
      raw = await (await import('./readWord')).wordText(new Uint8Array(await file.arrayBuffer()))
    else if (ext === 'txt') raw = await file.text()
    else
      throw new ImportError('Choose a PDF, DOCX or TXT file. Open Talo JSON backups from the file menu.')
    const text = raw
      .replace(/\r\n?/g, '\n')
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
      .replace(/\u00ad/g, '')
      .replace(/\u00a0/g, ' ')
      .trim()
    if (!/[\p{L}]{2}/u.test(text) || text.includes('\ufffd'))
      throw new ImportError(
        'No readable text was found. For a scan, use a text-based copy or paste the text.',
      )
    if (text.length > maxChars)
      throw new ImportError('This document is too long. Paste the resume portion only.')
    return text
  } catch (e) {
    if (e instanceof ImportError) throw e
    if (e instanceof Error && e.name === 'PasswordException')
      throw new ImportError('This PDF is locked. Choose an unlocked copy or paste the text.')
    throw new ImportError(
      'Couldn’t read this file. Try a text-based PDF, a DOCX file or paste the text.',
    )
  }
}
