# Typography Setup

## Fonts

| Purpose | Font | Weight |
|---------|------|--------|
| Headings | Inter | 600, 700 |
| Body | Inter | 400, 500 |
| Monospace | JetBrains Mono | 400, 500 |

## Google Fonts Setup

Add to your HTML `<head>`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

## CSS Setup

```css
:root {
  --font-heading: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --font-body: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
}

body {
  font-family: var(--font-body);
}

h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-heading);
}

code, pre, kbd {
  font-family: var(--font-mono);
}
```

## Type Scale (Tailwind Classes)

| Class | Size | Use For |
|-------|------|---------|
| `text-xs` | 12px | Timestamps, badges, helper text |
| `text-sm` | 14px | Body text, form labels, buttons |
| `text-base` | 16px | Main body text |
| `text-lg` | 18px | Section headings, card titles |
| `text-xl` | 20px | Page section headers |
| `text-2xl` | 24px | Page titles |
| `text-3xl` | 30px | Metric values, large numbers |

## Font Weights

| Class | Weight | Use For |
|-------|--------|---------|
| `font-normal` | 400 | Body text |
| `font-medium` | 500 | Labels, nav items, card titles |
| `font-semibold` | 600 | Subheadings, important text |
| `font-bold` | 700 | Page titles, major headings |

## Common Patterns

### Page Title
```tsx
<h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
```

### Section Heading
```tsx
<h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
```

### Card Title
```tsx
<h3 className="font-medium text-neutral-900 dark:text-neutral-100">
```

### Body Text
```tsx
<p className="text-sm text-stone-600 dark:text-stone-400">
```

### Muted/Helper Text
```tsx
<p className="text-xs text-stone-500 dark:text-stone-400">
```

### Code/Technical Text
```tsx
<code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-sm dark:bg-stone-800">
```
