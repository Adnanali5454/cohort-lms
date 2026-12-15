'use client'

import { Search } from 'lucide-react'
import type { ApiCategory } from '@/app/lib/api-registry-types'
import CategorySection from './CategorySection'

interface ApiDocsSidebarProps {
  categories: ApiCategory[]
  selectedEndpointId: string | null
  onSelectEndpoint: (id: string) => void
  searchQuery: string
  onSearchChange: (query: string) => void
}

export default function ApiDocsSidebar({
  categories,
  selectedEndpointId,
  onSelectEndpoint,
  searchQuery,
  onSearchChange,
}: ApiDocsSidebarProps) {
  const filtered = searchQuery
    ? categories
        .map((cat) => ({
          ...cat,
          endpoints: cat.endpoints.filter(
            (e) =>
              e.path.toLowerCase().includes(searchQuery.toLowerCase()) ||
              e.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
              e.id.toLowerCase().includes(searchQuery.toLowerCase())
          ),
        }))
        .filter((cat) => cat.endpoints.length > 0)
    : categories

  return (
    <div className="flex h-full flex-col">
      {/* Search */}
      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search endpoints..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/20 dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100"
          />
        </div>
      </div>

      {/* Category list */}
      <div className="flex-1 overflow-y-auto px-1 pb-4">
        {filtered.length === 0 ? (
          <p className="px-3 py-4 text-center text-xs text-stone-400">
            No endpoints found
          </p>
        ) : (
          <div className="space-y-1">
            {filtered.map((cat) => (
              <CategorySection
                key={cat.name}
                category={cat}
                selectedEndpointId={selectedEndpointId}
                onSelectEndpoint={onSelectEndpoint}
                defaultOpen={filtered.length === 1}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
