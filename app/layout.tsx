import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Talo · Your job search, all in one place',
  description: 'Build a resume, save tailored versions and track applications.',
  icons: { icon: '/talo/talo.svg' },
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="stylesheet" href="/talo/lab.css?v=11" />
      </head>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  )
}
