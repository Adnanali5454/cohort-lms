# One-Shot Implementation Prompt

Copy and paste this prompt to your coding agent (Claude, Cursor, etc.) along with the `instructions/one-shot-instructions.md` file.

---

I need you to implement a complete LMS (Learning Management System) application called "Cohort LMS". This is a multi-tenant, cohort-based learning platform.

Before you begin implementation, please ask me clarifying questions about:

1. **Authentication & Authorization**
   - What auth provider should we use? (e.g., NextAuth, Clerk, Auth0, custom JWT)
   - Should we implement role-based access control from the start?

2. **Database & Backend**
   - What database should we use? (PostgreSQL, MongoDB, etc.)
   - What ORM/query builder? (Prisma, Drizzle, etc.)
   - Should we use a BaaS like Supabase or build custom APIs?

3. **Frontend Framework**
   - Are we using Next.js, Vite + React, or another setup?
   - What routing solution? (file-based, react-router, etc.)

4. **State Management**
   - What approach for client state? (React Query, SWR, Zustand, Redux?)
   - How should we handle form state?

5. **Deployment & Infrastructure**
   - Where will this be deployed? (Vercel, AWS, etc.)
   - Do we need to consider serverless constraints?

Once I answer these questions, proceed with implementation following the attached instructions. The instructions include:
- Product overview and data model
- Design system specifications
- Application shell components
- All section components with TypeScript types
- Test specifications for TDD approach

Key implementation notes:
- Use Tailwind CSS v4 (no tailwind.config.js)
- Support light and dark mode with `dark:` variants
- All components should be props-based for portability
- Follow the monochromatic design (neutral for primary, gray for backgrounds)
- Use Inter for headings/body, JetBrains Mono for code
- Icons from lucide-react

Please implement this step by step:
1. Project setup with design system
2. Application shell (sidebar navigation)
3. Learner Experience section
4. Mentor Dashboard section
5. Admin Console section
6. Organization Settings section
7. AI Assistant section

Run tests as specified in each section's tests.md file.
