'use client'

import { useState, useEffect } from 'react'
import { Lock, Eye, EyeOff } from 'lucide-react'

interface AuthTokenInputProps {
  token: string
  onTokenChange: (token: string) => void
}

const STORAGE_KEY = 'api-docs-auth-token'

export default function AuthTokenInput({ token, onTokenChange }: AuthTokenInputProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) onTokenChange(saved)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleChange(value: string) {
    onTokenChange(value)
    localStorage.setItem(STORAGE_KEY, value)
  }

  return (
    <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-center gap-2 mb-2">
        <Lock className="h-4 w-4 text-stone-500" />
        <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
          Authorization
        </span>
      </div>
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          value={token}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Bearer token (optional — cookies are sent automatically)"
          className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-4 pr-10 text-sm font-mono focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/20 dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100"
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-300"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
        Log in via /login first — cookies are sent automatically. Use this field to override with a manual Bearer token.
      </p>
    </div>
  )
}
