'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import { type ReactNode } from 'react'

interface Props {
  id: string
  children: (dragHandle: ReactNode) => ReactNode
}

export function SortableModuleItem({ id, children }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const dragHandle = (
    <button
      ref={setActivatorNodeRef as React.RefCallback<HTMLButtonElement>}
      {...attributes}
      {...listeners}
      className="shrink-0 cursor-grab touch-none rounded-lg p-1 text-stone-300 hover:bg-stone-100 hover:text-stone-500 active:cursor-grabbing dark:hover:bg-stone-800 dark:hover:text-stone-400"
      aria-label="Drag to reorder module"
      title="Drag to reorder"
    >
      <GripVertical className="h-4 w-4" />
    </button>
  )

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={
        isDragging
          ? 'z-50 rounded-xl opacity-75 shadow-xl ring-2 ring-stone-400 dark:ring-stone-500'
          : ''
      }
    >
      {children(dragHandle)}
    </div>
  )
}
