'use client'

import { useState } from 'react'
import { Terminal, Copy, Check, ChevronDown, ChevronRight } from 'lucide-react'
import type { ApiResponse } from './RequestForm'

interface ResponseViewerProps {
  response: ApiResponse | null
  isLoading: boolean
}

function statusColor(status: number): string {
  if (status >= 200 && status < 300) return 'text-emerald-600 dark:text-emerald-400'
  if (status >= 400 && status < 500) return 'text-amber-600 dark:text-amber-400'
  if (status >= 500) return 'text-red-600 dark:text-red-400'
  return 'text-stone-600 dark:text-stone-400'
}

function statusBg(status: number): string {
  if (status >= 200 && status < 300) return 'bg-emerald-50 dark:bg-emerald-900/20'
  if (status >= 400 && status < 500) return 'bg-amber-50 dark:bg-amber-900/20'
  if (status >= 500) return 'bg-red-50 dark:bg-red-900/20'
  return 'bg-stone-50 dark:bg-stone-800'
}

export default function ResponseViewer({ response, isLoading }: ResponseViewerProps) {
  const [copied, setCopied] = useState(false)
  const [showHeaders, setShowHeaders] = useState(false)

  if (isLoading) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-center gap-3 text-stone-400">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-stone-300 border-t-neutral-600 dark:border-stone-600 dark:border-t-neutral-300" />
          <span className="text-sm">Waiting for response...</span>
        </div>
      </div>
    )
  }

  if (!response) {
    return (
      <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-8 dark:border-stone-700 dark:bg-stone-900/50">
        <div className="flex flex-col items-center justify-center gap-2 text-stone-400">
          <Terminal className="h-8 w-8" />
          <span className="text-sm">Execute a request to see the response</span>
        </div>
      </div>
    )
  }

  const bodyStr =
    typeof response.body === 'string'
      ? response.body
      : JSON.stringify(response.body, null, 2)

  async function handleCopy() {
    await navigator.clipboard.writeText(bodyStr)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="rounded-lg border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
      {/* Status bar */}
      <div
        className={`flex items-center justify-between px-5 py-3 ${statusBg(response.status)} rounded-t-lg`}
      >
        <div className="flex items-center gap-3">
          <span className={`text-sm font-bold font-mono ${statusColor(response.status)}`}>
            {response.status}
          </span>
          <span className="text-sm text-stone-600 dark:text-stone-400">
            {response.statusText}
          </span>
        </div>
        {response.duration > 0 && (
          <span className="rounded-full bg-white/60 px-2 py-0.5 text-xs font-mono text-stone-600 dark:bg-stone-800/60 dark:text-stone-400">
            {response.duration}ms
          </span>
        )}
      </div>

      {/* Headers (collapsible) */}
      {Object.keys(response.headers).length > 0 && (
        <div className="border-b border-stone-200 dark:border-stone-800">
          <button
            type="button"
            onClick={() => setShowHeaders(!showHeaders)}
            className="flex w-full items-center gap-2 px-5 py-2 text-xs text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300"
          >
            {showHeaders ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            Headers ({Object.keys(response.headers).length})
          </button>
          {showHeaders && (
            <div className="px-5 pb-3">
              {Object.entries(response.headers).map(([key, value]) => (
                <div key={key} className="flex gap-2 text-xs font-mono">
                  <span className="text-stone-500 dark:text-stone-400">{key}:</span>
                  <span className="text-neutral-700 dark:text-neutral-300">{value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Body */}
      <div className="relative">
        <button
          type="button"
          onClick={handleCopy}
          className="absolute right-3 top-3 rounded-md border border-stone-200 bg-white p-1.5 text-stone-400 hover:text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:hover:text-stone-300"
          title="Copy response"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
        <pre className="overflow-x-auto p-5 text-xs font-mono leading-relaxed text-neutral-800 dark:text-neutral-200">
          {bodyStr}
        </pre>
      </div>
    </div>
  )
}
