'use client'

import { useState, useMemo } from 'react'
import { BookOpen, Menu, X } from 'lucide-react'
import { DarkModeToggle } from '@/app/components/DarkModeToggle'
import { getCategories, getEndpointById } from '@/app/lib/api-registry'
import ApiDocsSidebar from '@/app/components/api-docs/ApiDocsSidebar'
import AuthTokenInput from '@/app/components/api-docs/AuthTokenInput'
import EndpointCard from '@/app/components/api-docs/EndpointCard'
import RequestForm from '@/app/components/api-docs/RequestForm'
import type { ApiResponse } from '@/app/components/api-docs/RequestForm'
import ResponseViewer from '@/app/components/api-docs/ResponseViewer'

export default function ApiDocsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [authToken, setAuthToken] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [response, setResponse] = useState<ApiResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const categories = useMemo(() => getCategories(), [])
  const selectedEndpoint = selectedId ? getEndpointById(selectedId) : null

  function handleSelectEndpoint(id: string) {
    setSelectedId(id)
    setResponse(null)
    setIsLoading(false)
    setSidebarOpen(false)
  }

  function handleResponse(res: ApiResponse) {
    setResponse(res)
    setIsLoading(false)
  }

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 lg:hidden dark:hover:bg-stone-800"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <BookOpen className="h-5 w-5 text-neutral-700 dark:text-neutral-300" />
          <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            API Documentation
          </h1>
        </div>
        <DarkModeToggle />
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - desktop */}
        <aside className="hidden w-72 shrink-0 border-r border-stone-200 bg-white lg:block dark:border-stone-800 dark:bg-stone-900">
          <ApiDocsSidebar
            categories={categories}
            selectedEndpointId={selectedId}
            onSelectEndpoint={handleSelectEndpoint}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        </aside>

        {/* Sidebar - mobile overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              className="absolute inset-0 bg-black/30"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="relative z-50 h-full w-72 border-r border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
              <ApiDocsSidebar
                categories={categories}
                selectedEndpointId={selectedId}
                onSelectEndpoint={handleSelectEndpoint}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
              />
            </aside>
          </div>
        )}

        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-6">
          {selectedEndpoint ? (
            <div className="mx-auto max-w-3xl space-y-4">
              <AuthTokenInput token={authToken} onTokenChange={setAuthToken} />
              <EndpointCard endpoint={selectedEndpoint} />
              <RequestForm
                endpoint={selectedEndpoint}
                authToken={authToken}
                onResponse={handleResponse}
              />
              <ResponseViewer response={response} isLoading={isLoading} />
            </div>
          ) : (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <BookOpen className="mx-auto h-12 w-12 text-stone-300 dark:text-stone-600" />
                <h2 className="mt-4 text-lg font-medium text-stone-500 dark:text-stone-400">
                  Select an endpoint
                </h2>
                <p className="mt-1 text-sm text-stone-400 dark:text-stone-500">
                  Choose an API endpoint from the sidebar to view details and test it
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
