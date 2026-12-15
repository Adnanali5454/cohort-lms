'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { ApiCategory } from '@/app/lib/api-registry-types'
import MethodBadge from './MethodBadge'

interface CategorySectionProps {
  category: ApiCategory
  selectedEndpointId: string | null
  onSelectEndpoint: (id: string) => void
  defaultOpen?: boolean
}

export default function CategorySection({
  category,
  selectedEndpointId,
  onSelectEndpoint,
  defaultOpen = false,
}: CategorySectionProps) {
  const containsSelected = category.endpoints.some(
    (e) => e.id === selectedEndpointId
  )
  const [open, setOpen] = useState(defaultOpen || containsSelected)

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wider text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300"
      >
        <div className="flex items-center gap-2">
          {open ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
          {category.name}
        </div>
        <span className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-500 dark:bg-stone-800 dark:text-stone-400">
          {category.endpoints.length}
        </span>
      </button>

      {open && (
        <div className="space-y-0.5">
          {category.endpoints.map((endpoint) => {
            const isSelected = endpoint.id === selectedEndpointId
            return (
              <button
                key={endpoint.id}
                type="button"
                onClick={() => onSelectEndpoint(endpoint.id)}
                className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? 'bg-stone-100 dark:bg-stone-800'
                    : 'hover:bg-stone-50 dark:hover:bg-stone-800/50'
                }`}
              >
                <MethodBadge method={endpoint.method} />
                <span className="truncate text-xs font-mono text-neutral-700 dark:text-neutral-300">
                  {endpoint.path.replace('/api/', '/')}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
