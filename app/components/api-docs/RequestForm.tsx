'use client'

import { useState } from 'react'
import { Play, Loader2 } from 'lucide-react'
import type { EndpointDefinition } from '@/app/lib/api-registry-types'
import FieldInput from './FieldInput'

export interface ApiResponse {
  status: number
  statusText: string
  headers: Record<string, string>
  body: unknown
  duration: number
}

interface RequestFormProps {
  endpoint: EndpointDefinition
  authToken: string
  onResponse: (response: ApiResponse) => void
}

export default function RequestForm({
  endpoint,
  authToken,
  onResponse,
}: RequestFormProps) {
  const [bodyValues, setBodyValues] = useState<Record<string, unknown>>({})
  const [queryValues, setQueryValues] = useState<Record<string, unknown>>({})
  const [pathValues, setPathValues] = useState<Record<string, unknown>>({})
  const [isLoading, setIsLoading] = useState(false)

  function updateBody(name: string, value: unknown) {
    setBodyValues((prev) => ({ ...prev, [name]: value }))
  }

  function updateQuery(name: string, value: unknown) {
    setQueryValues((prev) => ({ ...prev, [name]: value }))
  }

  function updatePath(name: string, value: unknown) {
    setPathValues((prev) => ({ ...prev, [name]: value }))
  }

  async function handleExecute() {
    setIsLoading(true)
    try {
      // Build URL with path params
      let url = endpoint.path
      if (endpoint.pathParams) {
        for (const param of endpoint.pathParams) {
          const val = pathValues[param.name]
          if (val) {
            url = url.replace(`[${param.name}]`, String(val))
          }
        }
      }

      // Add query params
      if (endpoint.queryParams) {
        const params = new URLSearchParams()
        for (const param of endpoint.queryParams) {
          const val = queryValues[param.name]
          if (val !== undefined && val !== '') {
            params.set(param.name, String(val))
          }
        }
        const qs = params.toString()
        if (qs) url += `?${qs}`
      }

      // Build headers
      const headers: Record<string, string> = {}
      if (endpoint.method !== 'GET') {
        headers['Content-Type'] = 'application/json'
      }
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`
      }

      // Build body
      let body: string | undefined
      if (endpoint.body && endpoint.method !== 'GET') {
        const bodyObj: Record<string, unknown> = {}
        for (const field of endpoint.body) {
          const val = bodyValues[field.name]
          if (val !== undefined && val !== '') {
            bodyObj[field.name] = val
          }
        }
        body = JSON.stringify(bodyObj)
      }

      const start = performance.now()
      const response = await fetch(url, {
        method: endpoint.method,
        headers,
        body,
        credentials: 'include',
      })
      const duration = Math.round(performance.now() - start)

      const responseHeaders: Record<string, string> = {}
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value
      })

      let responseBody: unknown
      const contentType = response.headers.get('content-type')
      if (contentType?.includes('application/json')) {
        responseBody = await response.json()
      } else {
        responseBody = await response.text()
      }

      onResponse({
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
        body: responseBody,
        duration,
      })
    } catch (err) {
      onResponse({
        status: 0,
        statusText: 'Network Error',
        headers: {},
        body: { error: err instanceof Error ? err.message : 'Request failed' },
        duration: 0,
      })
    } finally {
      setIsLoading(false)
    }
  }

  const hasPathParams = endpoint.pathParams && endpoint.pathParams.length > 0
  const hasQueryParams = endpoint.queryParams && endpoint.queryParams.length > 0
  const hasBody = endpoint.body && endpoint.body.length > 0

  return (
    <div className="rounded-lg border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
      {/* Path Parameters */}
      {hasPathParams && (
        <div className="border-b border-stone-200 p-5 dark:border-stone-800">
          <h3 className="mb-3 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Path Parameters
          </h3>
          <div className="space-y-4">
            {endpoint.pathParams!.map((param) => (
              <FieldInput
                key={param.name}
                field={{
                  name: param.name,
                  type: 'string',
                  description: param.description,
                  required: true,
                  example: param.example,
                }}
                value={pathValues[param.name]}
                onChange={(val) => updatePath(param.name, val)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Query Parameters */}
      {hasQueryParams && (
        <div className="border-b border-stone-200 p-5 dark:border-stone-800">
          <h3 className="mb-3 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Query Parameters
          </h3>
          <div className="space-y-4">
            {endpoint.queryParams!.map((param) => (
              <FieldInput
                key={param.name}
                field={{
                  name: param.name,
                  type: param.type === 'number' ? 'number' : 'string',
                  description: param.description,
                  required: param.required,
                  example: param.example,
                  enum: param.enum,
                }}
                value={queryValues[param.name]}
                onChange={(val) => updateQuery(param.name, val)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Request Body */}
      {hasBody && (
        <div className="border-b border-stone-200 p-5 dark:border-stone-800">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Request Body
            </h3>
            <span className="rounded bg-stone-100 px-2 py-0.5 text-[10px] font-mono text-stone-500 dark:bg-stone-800 dark:text-stone-400">
              application/json
            </span>
          </div>
          <div className="space-y-4">
            {endpoint.body!.map((field) => (
              <FieldInput
                key={field.name}
                field={field}
                value={bodyValues[field.name]}
                onChange={(val) => updateBody(field.name, val)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Execute Button */}
      <div className="p-5">
        <button
          type="button"
          onClick={handleExecute}
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-60 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Executing...
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              Execute
            </>
          )}
        </button>
      </div>
    </div>
  )
}
