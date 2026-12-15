# Tailwind Color Usage

Cohort LMS uses Tailwind's built-in color palette. No custom colors are defined.

## Primary Palette

### Neutral (Primary Actions)
Used for: Primary buttons, active states, important text

```
Light mode: bg-neutral-900 text-white
Dark mode:  bg-neutral-100 text-neutral-900
```

Examples:
- Primary buttons: `bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200`
- Active nav item: `bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900`
- User avatars: `bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900`

### Stone (Backgrounds & Borders)
Used for: Page backgrounds, cards, borders, muted text

```
Light backgrounds: bg-stone-50
Dark backgrounds:  bg-stone-950 or bg-stone-900

Light borders: border-stone-200
Dark borders:  border-stone-800

Light muted text: text-stone-500
Dark muted text:  text-stone-400
```

### Zinc (Secondary)
Used for: Secondary elements, subtle differentiators

Available but used sparingly for variety when needed.

## Semantic Colors

### Success (Green)
```
Light: bg-green-100 text-green-700
Dark:  bg-green-900/30 text-green-400
```

### Error (Red)
```
Light: bg-red-50 text-red-600
Dark:  bg-red-900/20 text-red-400
```

### Warning (Amber)
```
Light: bg-amber-100 text-amber-700
Dark:  bg-amber-900/30 text-amber-400
```

## Common Patterns

### Cards
```tsx
<div className="rounded-xl border border-stone-200 bg-stone-50 p-6 dark:border-stone-800 dark:bg-stone-900">
```

### Buttons (Primary)
```tsx
<button className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200">
```

### Buttons (Secondary)
```tsx
<button className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800">
```

### Input Fields
```tsx
<input className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-neutral-900 placeholder-stone-500 focus:border-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-500 dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100 dark:placeholder-stone-400">
```

### Status Badges
```tsx
// Active
<span className="rounded-full bg-neutral-900 px-2.5 py-0.5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">

// Success/Connected
<span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">

// Warning/Draft
<span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">

// Error/At Risk
<span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-600 dark:bg-red-900/20 dark:text-red-400">

// Neutral/Inactive
<span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400">
```

## Dark Mode

Enable dark mode by adding the `dark` class to the `<html>` element:

```html
<html class="dark">
```

All components use Tailwind's `dark:` variant for dark mode styling.
