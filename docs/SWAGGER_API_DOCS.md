# Cohort LMS API Documentation with Swagger

## Overview

This project now includes comprehensive API documentation using **Swagger/OpenAPI 3.0**. The documentation covers all 100+ API endpoints across the Learning Management System.

## Accessing the Documentation

### Swagger UI (Interactive)
Visit the interactive Swagger UI to explore and test the APIs:
```
http://localhost:3000/api-docs
```

### Swagger JSON (OpenAPI Spec)
Get the raw OpenAPI specification:
```
http://localhost:3000/api/docs/swagger.json
```

## Features

### ✅ Complete API Coverage

The Swagger documentation includes **all major API endpoints**:

#### Authentication
- `/api/auth/signup` - Register organization and admin user
- `/api/auth/providers` - Get available auth providers

#### Admin APIs (26+ endpoints)
- **Courses**: Create, read, update, delete courses
- **Cohorts**: Manage cohorts, assign mentors, enroll learners
- **Users**: User management, role management
- **Learners**: Import, manage learner profiles
- **Mentors**: Mentor analytics, documents, payments
- **Feedback**: View and respond to feedback
- **Placements**: Track student placements
- **Dashboard**: Comprehensive admin dashboard data

#### Learner APIs (15+ endpoints)
- **Dashboard**: Personalized learner dashboard
- **Courses**: View enrolled courses and modules
- **Assignments**: View and submit assignments
- **Assessments**: Take quizzes and exams
- **Progress**: Track content progress
- **Certificates**: View earned certificates
- **Attendance**: View attendance records

#### Mentor APIs (12+ endpoints)
- **Dashboard**: Mentor-specific dashboard
- **Cohorts**: View assigned cohorts and analytics
- **Assignments**: Create and manage assignments
- **Submissions**: Grade student submissions
- **Learners**: Add notes, track progress
- **Attendance**: Mark and override attendance

#### Super Admin APIs (10+ endpoints)
- **Organizations**: Manage all organizations
- **Analytics**: Platform-wide analytics
- **Logs**: Audit logs and security
- **Platform Health**: System monitoring

#### Shared APIs
- **Sessions**: Live session management
- **AI Assistant**: AI-powered conversations
- **Calendar**: Event scheduling
- **Notifications**: User notifications
- **Announcements**: Organization announcements
- **Profile**: User profile and preferences
- **Subscriptions**: Payment and plan management
- **Upload**: File upload handling

### 📊 Comprehensive Schema Definitions

The documentation includes detailed schema definitions for:
- User, Organization, Course, Cohort
- Module, Content, Assignment, Submission
- Live Session, Attendance Record
- Assessment, Certificate
- Feedback, Placement, Notification
- AI Conversation, Subscription Plan
- And many more...

### 🔐 Security Schemes

Two authentication methods are documented:
1. **Cookie Auth**: Session-based authentication (default)
2. **Bearer Auth**: JWT token authentication

### 🏷️ Organized by Tags

APIs are categorized by functional area:
- Authentication
- Users, Organizations
- Courses, Modules, Contents
- Cohorts, Assignments, Submissions
- Sessions, Attendance
- Assessments, Certificates
- Feedback, Placements
- Notifications, Announcements
- AI Assistant, Calendar
- Analytics, Profile
- Subscriptions
- Admin, Mentor, Learner
- Super Admin

## File Structure

```
app/
├── lib/
│   ├── swagger.ts              # Main Swagger configuration
│   └── swagger-paths.ts        # API path documentation (JSDoc format)
├── api/
│   └── docs/
│       └── swagger.json/
│           └── route.ts        # Swagger JSON endpoint
└── api-docs/
    └── page.tsx                # Swagger UI page
```

## Key Components

### 1. Swagger Configuration (`app/lib/swagger.ts`)

Contains:
- OpenAPI 3.0 specification
- Server configuration
- Security schemes (Bearer Auth, Cookie Auth)
- 30+ detailed schema definitions
- 26 organized tags for API categorization

### 2. API Path Documentation (`app/lib/swagger-paths.ts`)

Uses JSDoc/Swagger annotations to document:
- HTTP methods (GET, POST, PUT, DELETE)
- Path parameters
- Query parameters
- Request body schemas
- Response definitions
- Security requirements

### 3. Swagger JSON Route (`app/api/docs/swagger.json/route.ts`)

Exposes the compiled OpenAPI specification as JSON for:
- Integration with API testing tools (Postman, Insomnia)
- Code generation
- External documentation systems

### 4. Swagger UI Page (`app/api-docs/page.tsx`)

Interactive documentation interface featuring:
- Beautiful gradient header
- Searchable/filterable API list
- "Try it out" functionality
- Request/response examples
- Schema visualization

## Usage Examples

### Testing an API Endpoint

1. Navigate to `http://localhost:3000/api-docs`
2. Find the endpoint (e.g., `/api/admin/courses`)
3. Click "Try it out"
4. Fill in parameters
5. Click "Execute"
6. View the response

### Importing to Postman

1. Open Postman
2. Import → Link
3. Enter: `http://localhost:3000/api/docs/swagger.json`
4. All endpoints will be imported with schemas

### Code Generation

Use tools like:
- **openapi-generator** - Generate client SDKs
- **swagger-codegen** - Generate server stubs
- **openapi-typescript** - Generate TypeScript types

```bash
# Example: Generate TypeScript types
npx openapi-typescript http://localhost:3000/api/docs/swagger.json --output types/api.ts
```

## API Endpoint Summary

### By Role

| Role | Endpoint Count | Main Features |
|------|---------------|---------------|
| **Public** | 3 | Signup, auth providers, API docs |
| **Admin** | 26+ | Full system management |
| **Learner** | 15+ | Learning, assignments, progress |
| **Mentor** | 12+ | Teaching, grading, analytics |
| **Super Admin** | 10+ | Platform management |
| **Shared** | 20+ | Sessions, AI, calendar, profile |

### Total: 100+ Documented Endpoints

## Security

All API endpoints (except public routes) require authentication via:
- NextAuth session cookies
- Or JWT Bearer tokens

The middleware automatically:
- Validates user authentication
- Checks role-based permissions
- Redirects unauthorized requests

## Development

### Adding New API Documentation

1. Create your API route in `app/api/`
2. Add JSDoc comments in `app/lib/swagger-paths.ts`:

```typescript
/**
 * @swagger
 * /api/your-endpoint:
 *   get:
 *     tags: [YourTag]
 *     summary: Your endpoint description
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Success response
 */
```

3. If needed, add schema to `app/lib/swagger.ts`:

```typescript
YourSchema: {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' }
  }
}
```

4. Restart dev server - documentation updates automatically

### Testing Documentation Changes

```bash
# Start dev server
npm run dev

# Visit Swagger UI
open http://localhost:3000/api-docs

# Check JSON spec
curl http://localhost:3000/api/docs/swagger.json
```

## Dependencies

```json
{
  "dependencies": {
    "swagger-ui-react": "^5.31.2",
    "swagger-jsdoc": "^6.2.8"
  },
  "devDependencies": {
    "@types/swagger-ui-react": "^5.18.0",
    "@types/swagger-jsdoc": "^6.0.4"
  }
}
```

## Public Access

The following routes are publicly accessible (no auth required):
- `/api-docs` - Swagger UI
- `/api/docs/swagger.json` - OpenAPI JSON spec
- `/api/auth/*` - Authentication endpoints
- `/login`, `/signup` - Auth pages

This is configured in `middleware.ts`.

## Benefits

✅ **Developer Experience**
- Instant API reference
- Interactive testing
- Clear request/response examples

✅ **Team Collaboration**
- Single source of truth
- Standardized documentation
- Easy onboarding

✅ **API Governance**
- Type-safe contracts
- Validation standards
- Versioning support

✅ **Integration**
- Import to Postman/Insomnia
- Generate client SDKs
- API mocking

## Future Enhancements

- [ ] Add response examples
- [ ] Include error code documentation
- [ ] Add rate limiting info
- [ ] Document webhook endpoints
- [ ] Add API versioning
- [ ] Generate TypeScript types from schemas
- [ ] Add authentication flow examples
- [ ] Include performance metrics

## Support

For questions or issues with the API documentation:
1. Check the Swagger UI at `/api-docs`
2. Review this documentation
3. Check the OpenAPI spec at `/api/docs/swagger.json`

---

**Last Updated**: February 2026
**OpenAPI Version**: 3.0.0
**API Version**: 1.0.0
