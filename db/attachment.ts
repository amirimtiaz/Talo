// A same-origin file response for embedded/mobile browsers that block blob downloads.
// The body is returned only to its sender. No files are logged or retained.
export async function attachment(req: Request) {
  if (!req.headers.get('oai-authenticated-user-id'))
    return new Response('Sign in and try again.', { status: 401 })
  const origin = req.headers.get('origin')
  if (origin && origin !== new URL(req.url).origin) return new Response(null, { status: 403 })
  const invalid = () =>
    new Response('Could not open this export. Try Save to Files or Print from the editor.', {
      status: 400,
    })
  if (Number(req.headers.get('content-length')) > 6000000) return invalid()
  try {
    const form = await req.formData()
    const name = String(form.get('name') || '')
    const pdf = name.endsWith('.pdf')
    const encoded = String(form.get('data') || '')
    if (!/^[\w-]{1,126}\.(json|pdf)$/.test(name) || encoded.length > 5500000) return invalid()
    const bytes = Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0))
    if (pdf) {
      if (new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-') return invalid()
    } else if (JSON.parse(new TextDecoder().decode(bytes))?.version !== 1) return invalid()
    const disposition = pdf && form.get('view') === 'inline' ? 'inline' : 'attachment'
    return new Response(bytes, {
      headers: {
        'Content-Type': pdf ? 'application/pdf' : 'application/json',
        'Content-Disposition': disposition + '; filename="' + name + '"',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'self'",
      },
    })
  } catch {
    return invalid()
  }
}
