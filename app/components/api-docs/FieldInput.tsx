'use client'

import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import type { FieldDefinition } from '@/app/lib/api-registry-types'
import TypeBadge from './TypeBadge'

interface FieldInputProps {
  field: FieldDefinition
  value: unknown
  onChange: (value: unknown) => void
}

const inputClass =
  'w-full rounded-lg border border-stone-300 bg-white py-2 px-4 text-sm focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/20 dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100'

export default function FieldInput({ field, value, onChange }: FieldInputProps) {
  const [pwVisible, setPwVisible] = useState(false)

  const placeholder = field.example !== undefined ? String(field.example) : ''

  return (
    <div className="space-y-1">
      {/* Label row */}
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
          {field.name}
        </label>
        <TypeBadge type={field.type} />
        {field.required && (
          <span className="text-red-500 text-xs font-bold">*</span>
        )}
      </div>

      {/* Description */}
      {field.description && (
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {field.description}
          {field.minLength !== undefined && ` (min: ${field.minLength} chars)`}
          {field.maxLength !== undefined && ` (max: ${field.maxLength} chars)`}
        </p>
      )}

      {/* Input */}
      {renderInput()}
    </div>
  )

  function renderInput() {
    switch (field.type) {
      case 'string':
      case 'email':
        return (
          <input
            type={field.type === 'email' ? 'email' : 'text'}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={inputClass}
          />
        )

      case 'password':
        return (
          <div className="relative">
            <input
              type={pwVisible ? 'text' : 'password'}
              value={(value as string) ?? ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setPwVisible(!pwVisible)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-300"
            >
              {pwVisible ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        )

      case 'number':
        return (
          <input
            type="number"
            value={value !== undefined && value !== null ? Number(value) : ''}
            onChange={(e) =>
              onChange(e.target.value === '' ? undefined : Number(e.target.value))
            }
            placeholder={placeholder}
            min={field.min}
            max={field.max}
            className={inputClass}
          />
        )

      case 'boolean':
        return (
          <button
            type="button"
            role="switch"
            aria-checked={!!value}
            onClick={() => onChange(!value)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              value
                ? 'bg-neutral-900 dark:bg-neutral-100'
                : 'bg-stone-200 dark:bg-stone-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform dark:bg-stone-900 ${
                value ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        )

      case 'text':
        return (
          <textarea
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={4}
            className={inputClass}
          />
        )

      case 'enum':
        return (
          <select
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            className={inputClass}
          >
            <option value="">Select...</option>
            {field.enum?.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )

      case 'array':
        return (
          <input
            type="text"
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder || 'Comma-separated values'}
            className={inputClass}
          />
        )

      case 'object':
        return (
          <textarea
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder || 'JSON object'}
            rows={4}
            className={`${inputClass} font-mono text-xs`}
          />
        )

      default:
        return (
          <input
            type="text"
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={inputClass}
          />
        )
    }
  }
}
