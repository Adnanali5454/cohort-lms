# Milestone 1: Foundation

## Overview
Set up the project with Tailwind CSS, fonts, and the data model types.

## Tasks

### 1. Project Setup
- Create React + TypeScript project (Next.js, Vite, or your preferred setup)
- Install required dependencies:
  ```bash
  npm install tailwindcss lucide-react
  ```

### 2. Tailwind CSS v4 Configuration

Add to your main CSS file:
```css
@import "tailwindcss";

@custom-variant dark (&:is(.dark *));
```

Note: Tailwind v4 does NOT use tailwind.config.js.

### 3. Typography Setup

Add Google Fonts to your HTML head:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

Add CSS custom properties:
```css
:root {
  --font-heading: 'Inter', system-ui, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}

body {
  font-family: var(--font-body);
}

h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-heading);
}

code, pre {
  font-family: var(--font-mono);
}
```

### 4. Color Palette

Use Tailwind's built-in colors:
- **Primary (actions)**: `neutral-*` classes
- **Secondary**: `zinc-*` classes
- **Backgrounds/borders**: `gray-*` or `stone-*` classes
- **Success**: `green-*`
- **Error**: `red-*`
- **Warning**: `amber-*`

### 5. Data Model Types

Copy the types from `data-model/types.ts` to your project. These define all the entities:
- Organization, User, Course, Cohort
- Module, Content, LiveSession
- Assignment, Assessment, Submission
- Progress, Certificate, Feedback
- Placement, Announcement

### 6. Dark Mode Toggle

Implement a simple dark mode toggle:
```tsx
function toggleDarkMode() {
  document.documentElement.classList.toggle('dark')
}
```

## Acceptance Criteria

- [ ] Project builds without errors
- [ ] Tailwind CSS is working (test with a simple `bg-neutral-900 text-white` element)
- [ ] Inter font is loading correctly
- [ ] Dark mode toggle works
- [ ] TypeScript types are imported without errors
