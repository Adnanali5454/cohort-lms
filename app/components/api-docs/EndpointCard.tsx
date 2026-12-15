'use client'

import type { EndpointDefinition } from '@/app/lib/api-registry-types'
import MethodBadge from './MethodBadge'

interface EndpointCardProps {
  endpoint: EndpointDefinition
}

const authLabels: Record<string, string> = {
  none: 'No auth required',
  any: 'Any authenticated user',
  admin: 'Admin',
  mentor: 'Mentor',
  learner: 'Learner',
  super_admin: 'Super Admin',
}

export default function EndpointCard({ endpoint }: EndpointCardProps) {
  return (
    <div className="rounded-lg border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex flex-wrap items-center gap-3">
        <MethodBadge method={endpoint.method} />
        <code className="text-sm font-mono font-medium text-neutral-900 dark:text-neutral-100">
          {endpoint.path}
        </code>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
            endpoint.auth === 'none'
              ? 'bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400'
              : 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400'
          }`}
        >
          {authLabels[endpoint.auth] || endpoint.auth}
        </span>
      </div>
      <p className="mt-2 text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {endpoint.summary}
      </p>
      {endpoint.description && (
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          {endpoint.description}
        </p>
      )}
    </div>
  )
}
