# Section-by-Section Implementation Prompt

Use this template for incremental implementation. Replace `[SECTION_NAME]` and attach the appropriate instruction file.

---

I'm implementing Cohort LMS, a multi-tenant LMS application, section by section.

**Current milestone:** [SECTION_NAME]

Please implement this section following the attached instructions (`instructions/incremental/[XX]-[section].md`).

## Context

This project uses:
- [List your tech stack choices here]
- Tailwind CSS v4 (no tailwind.config.js)
- lucide-react for icons
- Inter + JetBrains Mono fonts

## What's Already Done

[List previously completed milestones]

## What I Need

1. Implement the components described in the instructions
2. Wire up the TypeScript types
3. Use the sample data for development
4. Follow the test specifications for TDD

## Design Notes

- Monochromatic design: neutral for primary actions, gray for backgrounds
- Support light and dark mode with Tailwind `dark:` variants
- All components should be props-based
- No navigation chrome in section components (shell handles that)

Please proceed with implementation and let me know if you have any questions about requirements.

---

## Milestone Checklist

Use this to track your progress:

- [ ] 01 - Foundation (setup, design system, data model)
- [ ] 02 - Shell (sidebar navigation, user menu)
- [ ] 03 - Learner Experience
- [ ] 04 - Mentor Dashboard
- [ ] 05 - Admin Console
- [ ] 06 - Organization Settings
- [ ] 07 - AI Assistant
