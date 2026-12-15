'use client'

import type { FieldType } from '@/app/lib/api-registry-types'

export default function TypeBadge({ type }: { type: FieldType | string }) {
  return (
    <span className="inline-block rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-mono text-stone-600 dark:bg-stone-800 dark:text-stone-400">
      {type}
    </span>
  )
}
