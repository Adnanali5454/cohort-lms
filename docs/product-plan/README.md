# Cohort LMS - Implementation Package

This package contains everything needed to build Cohort LMS in your target codebase.

## Quick Start

1. **Read the product overview** (`product-overview.md`) to understand what you're building
2. **Choose your implementation approach:**
   - **One-shot**: Use `prompts/one-shot-prompt.md` for a coding agent to build everything at once
   - **Incremental**: Use `prompts/section-prompt.md` with section-specific instructions for milestone-by-milestone implementation

## Package Contents

```
product-plan/
├── README.md                  # You are here
├── product-overview.md        # Product description and features
├── prompts/
│   ├── one-shot-prompt.md     # Prompt for full implementation
│   └── section-prompt.md      # Template for incremental implementation
├── instructions/
│   ├── one-shot-instructions.md   # All milestones combined
│   └── incremental/               # Milestone-by-milestone
│       ├── 01-foundation.md       # Setup, design system, data model
│       ├── 02-shell.md            # Application shell
│       ├── 03-learner-experience.md
│       ├── 04-mentor-dashboard.md
│       ├── 05-admin-console.md
│       ├── 06-organization-settings.md
│       └── 07-ai-assistant.md
├── design-system/
│   ├── tokens.css             # CSS custom properties
│   ├── tailwind-colors.md     # Tailwind color config
│   └── fonts.md               # Typography setup
├── data-model/
│   ├── README.md              # Entity descriptions
│   ├── types.ts               # Combined TypeScript interfaces
│   └── sample-data.json       # Sample data for all sections
├── shell/
│   ├── README.md              # Shell specification
│   └── components/            # Shell React components
└── sections/
    └── [section-name]/
        ├── README.md          # Section specification
        ├── types.ts           # TypeScript interfaces
        ├── sample-data.json   # Sample data
        ├── components/        # React components
        └── tests.md           # TDD test specifications
```

## Implementation Order

1. **Foundation** - Project setup, Tailwind config, Google Fonts, design tokens
2. **Shell** - Sidebar navigation, user menu, layout structure
3. **Learner Experience** - Core learning dashboard
4. **Mentor Dashboard** - Cohort and learner management
5. **Admin Console** - Organization-level management
6. **Organization Settings** - Branding, integrations, features
7. **AI Assistant** - Chat interface for learner support

## Tech Stack Assumptions

This package assumes:
- React 18+
- Tailwind CSS v4
- TypeScript
- lucide-react for icons

Your implementation agent will ask clarifying questions about:
- Authentication approach (OAuth, JWT, etc.)
- User model and database
- API architecture
- State management preferences
- Routing solution

## Design System

- **Primary color**: neutral (monochromatic)
- **Secondary color**: zinc
- **Neutral color**: gray
- **Heading font**: Inter
- **Body font**: Inter
- **Mono font**: JetBrains Mono

Components support light and dark mode via Tailwind's `dark:` variants.

## Notes

- All components are props-based and portable
- Sample data is provided for development and testing
- Test specifications follow TDD approach
- Screenshots are available in the Design OS project for visual reference
