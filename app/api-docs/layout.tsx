import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'API Documentation',
}

export default function ApiDocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
      {children}
    </div>
  )
}
