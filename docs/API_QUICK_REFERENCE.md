# 🚀 Cohort LMS API - Quick Reference Card

> **Quick Access**: Copy this file to your second monitor or print it for instant API reference!

## 📍 Essential URLs

```
🏠 Application:      http://localhost:3000
📖 API Docs:         http://localhost:3000/api-docs
📄 OpenAPI JSON:     http://localhost:3000/api/docs/swagger.json
🗄️  Database UI:      npm run db:studio
```

---

## 🔐 Authentication

### Public Endpoints (No Auth Required)
```
POST   /api/auth/signup              # Register new org + admin
GET    /api/auth/providers            # List auth providers
GET    /api-docs                      # Swagger UI
GET    /api/docs/swagger.json         # OpenAPI spec
```

### Auth Headers
```bash
# Cookie (browser sessions)
Cookie: next-auth.session-token=<token>

# Bearer Token (API clients)
Authorization: Bearer <jwt-token>
```

---

## 👨‍💼 Admin APIs (26+ endpoints)

### Dashboard
```
GET    /api/admin/dashboard           # Complete overview with stats
```

### Courses
```
GET    /api/admin/courses             # List all courses (?page, ?status, ?type, ?search)
POST   /api/admin/courses             # Create course
GET    /api/admin/courses/{id}        # Get course details
PUT    /api/admin/courses/{id}        # Update course
DELETE /api/admin/courses/{id}        # Delete course
```

### Modules & Content
```
GET    /api/admin/courses/{id}/modules         # List modules
POST   /api/admin/courses/{id}/modules         # Create module
GET    /api/admin/modules/{id}                 # Get module
PUT    /api/admin/modules/{id}                 # Update module
DELETE /api/admin/modules/{id}                 # Delete module
GET    /api/admin/modules/{id}/contents        # List content
POST   /api/admin/modules/{id}/contents        # Add content
DELETE /api/admin/contents/{id}                # Delete content
```

### Cohorts
```
GET    /api/admin/cohorts                      # List cohorts (?status)
POST   /api/admin/cohorts                      # Create cohort
GET    /api/admin/cohorts/{id}                 # Get cohort
PUT    /api/admin/cohorts/{id}                 # Update cohort
DELETE /api/admin/cohorts/{id}                 # Delete cohort
POST   /api/admin/cohorts/{id}/assign-mentor   # Assign mentor
POST   /api/admin/cohorts/{id}/enroll          # Enroll learner
```

### Users
```
GET    /api/admin/users                        # List users (?role, ?search)
POST   /api/admin/users                        # Create user
GET    /api/admin/users/{id}                   # Get user
PUT    /api/admin/users/{id}                   # Update user
DELETE /api/admin/users/{id}                   # Delete user
POST   /api/admin/users/{id}/role              # Change role
POST   /api/admin/users/{id}/avatar            # Upload avatar
GET    /api/admin/users/search                 # Search users
```

### Learners
```
GET    /api/admin/learners                     # List learners
GET    /api/admin/learners/{id}                # Get learner details
POST   /api/admin/learners/import              # Bulk import learners
```

### Mentors
```
GET    /api/admin/mentors                      # List mentors
GET    /api/admin/mentors/{id}                 # Get mentor details
GET    /api/admin/mentors/{id}/analytics       # Mentor analytics
GET    /api/admin/mentors/{id}/documents       # List documents
POST   /api/admin/mentors/{id}/documents       # Upload document
GET    /api/admin/mentors/{id}/payments        # Payment history
POST   /api/admin/mentors/{id}/payments        # Record payment
```

### Feedback & Placements
```
GET    /api/admin/feedback                     # List feedback (?type)
POST   /api/admin/feedback/{id}/respond        # Respond to feedback
GET    /api/admin/placements                   # List placements
POST   /api/admin/placements                   # Add placement
PUT    /api/admin/placements/{id}              # Update placement
DELETE /api/admin/placements/{id}              # Delete placement
```

### Reports & Settings
```
GET    /api/admin/reports                      # Generate reports
GET    /api/admin/settings                     # Org settings
PUT    /api/admin/settings                     # Update settings
```

---

## 🎓 Learner APIs (15+ endpoints)

### Dashboard & Courses
```
GET    /api/learner/dashboard                  # Personalized dashboard
GET    /api/learner/courses                    # Enrolled courses
GET    /api/learner/courses/{id}               # Course details + progress
GET    /api/learner/cohorts                    # My cohorts
GET    /api/learner/cohorts/{id}               # Cohort details
```

### Assignments
```
GET    /api/learner/assignments                # List assignments
GET    /api/learner/assignments/{id}           # Assignment details
POST   /api/learner/assignments/{id}/submit    # Submit assignment
```

### Assessments
```
GET    /api/learner/assessments                # Available assessments
GET    /api/learner/assessments/{id}           # Assessment details
POST   /api/learner/assessments/{id}/attempt   # Start/submit attempt
```

### Progress & Certificates
```
GET    /api/learner/progress                   # Overall progress
POST   /api/learner/progress                   # Update content progress
GET    /api/learner/certificates               # My certificates
```

### Attendance
```
GET    /api/learner/attendance                 # Attendance records
```

---

## 👨‍🏫 Mentor APIs (12+ endpoints)

### Dashboard & Cohorts
```
GET    /api/mentor/dashboard                   # Mentor overview
GET    /api/mentor/cohorts                     # Assigned cohorts
GET    /api/mentor/cohorts/{id}                # Cohort details
GET    /api/mentor/cohorts/{id}/analytics      # Cohort analytics
POST   /api/mentor/cohorts/{id}/enroll         # Enroll learner
```

### Assignments & Grading
```
GET    /api/mentor/assignments                 # List assignments
POST   /api/mentor/assignments                 # Create assignment
GET    /api/mentor/assignments/{id}            # Assignment details
PUT    /api/mentor/assignments/{id}            # Update assignment
GET    /api/mentor/assignments/{id}/submissions # View submissions
POST   /api/mentor/submissions/{id}/grade      # Grade submission
```

### Learner Management
```
GET    /api/mentor/learners/search             # Search learners
GET    /api/mentor/learners/{id}/progress      # Learner progress
GET    /api/mentor/learners/{id}/notes         # View notes
POST   /api/mentor/learners/{id}/notes         # Add note
```

### Attendance
```
GET    /api/mentor/attendance                  # Attendance records
POST   /api/mentor/attendance                  # Mark attendance
POST   /api/mentor/attendance/{id}/override    # Override record
```

### Analytics & Announcements
```
GET    /api/mentor/analytics                   # Mentor analytics
GET    /api/mentor/announcements               # View announcements
POST   /api/mentor/announcements               # Create announcement
```

### Courses (if enabled)
```
GET    /api/mentor/courses                     # Assigned courses
GET    /api/mentor/courses/{id}                # Course details
```

---

## 🛡️ Super Admin APIs (10+ endpoints)

### Dashboard & Organizations
```
GET    /api/superadmin/dashboard               # Platform overview
GET    /api/superadmin/organizations           # All organizations
GET    /api/superadmin/organizations/{id}      # Org details
POST   /api/superadmin/organizations/{id}/activate    # Activate org
POST   /api/superadmin/organizations/{id}/suspend     # Suspend org
```

### Users & Analytics
```
GET    /api/superadmin/users                   # All users
GET    /api/superadmin/users/{id}              # User details
GET    /api/superadmin/analytics               # Platform analytics
```

### Monitoring
```
GET    /api/superadmin/logs                    # Audit logs (?page, ?limit)
GET    /api/superadmin/platform-health         # System health
GET    /api/superadmin/security                # Security metrics
GET    /api/superadmin/settings                # Platform settings
PUT    /api/superadmin/settings                # Update settings
```

---

## 🔄 Shared APIs (20+ endpoints)

### Sessions
```
GET    /api/sessions                           # List sessions (?cohortId, ?status)
POST   /api/sessions                           # Create session
GET    /api/sessions/{id}                      # Session details
PUT    /api/sessions/{id}                      # Update session
DELETE /api/sessions/{id}                      # Cancel session
```

### AI Assistant
```
GET    /api/ai/conversations                   # List conversations
POST   /api/ai/conversations                   # New conversation
GET    /api/ai/conversations/{id}              # Get conversation
DELETE /api/ai/conversations/{id}              # Delete conversation
GET    /api/ai/conversations/{id}/messages     # List messages
POST   /api/ai/conversations/{id}/messages     # Send message
GET    /api/ai/suggested-questions             # Get suggestions
GET    /api/ai/context                         # Get AI context
```

### Calendar & Events
```
GET    /api/calendar                           # Calendar events (?start, ?end)
```

### Notifications
```
GET    /api/notifications                      # List notifications (?read)
POST   /api/notifications/{id}/read            # Mark as read
```

### Announcements
```
GET    /api/announcements                      # View announcements
POST   /api/announcements                      # Create announcement (admin/mentor)
```

### Profile
```
GET    /api/profile                            # User profile
PUT    /api/profile                            # Update profile
GET    /api/profile/preferences                # Get preferences
PUT    /api/profile/preferences                # Update preferences
GET    /api/profile/admin                      # Admin profile
GET    /api/profile/mentor                     # Mentor profile
PUT    /api/profile/mentor                     # Update mentor profile
GET    /api/profile/learner                    # Learner profile
PUT    /api/profile/learner                    # Update learner profile
GET    /api/profile/mentor/availability        # Mentor availability
PUT    /api/profile/mentor/availability        # Set availability
```

### File Upload
```
POST   /api/upload                             # Upload file
```

### Subscriptions & Payments
```
GET    /api/subscriptions/plans                # List plans (public)
GET    /api/subscriptions                      # Org subscription
POST   /api/payments/create-order              # Create payment order
POST   /api/payments/verify                    # Verify payment
```

### Onboarding
```
POST   /api/onboarding/complete                # Complete onboarding
```

### General
```
GET    /api/users/me                           # Current user
GET    /api/analytics                          # General analytics
GET    /api/feature-flags                      # Feature flags
GET    /api/integrations                       # List integrations
```

---

## 📊 Common Query Parameters

```
?page=1              # Page number (pagination)
?limit=20            # Items per page
?search=keyword      # Search term
?status=active       # Filter by status
?type=live           # Filter by type
?role=learner        # Filter by role
?cohortId=xyz        # Filter by cohort
?start=2024-01-01    # Start date
?end=2024-12-31      # End date
?read=false          # Filter by read status
```

---

## 📝 Common Request Body Examples

### Create Course
```json
{
  "title": "Full Stack Web Development",
  "description": "Learn MERN stack",
  "duration": "12 weeks",
  "type": "live",
  "status": "draft",
  "thumbnailUrl": "https://..."
}
```

### Create Cohort
```json
{
  "name": "Cohort Jan 2024",
  "courseId": "course-id",
  "mentorId": "mentor-id",
  "startDate": "2024-01-15T00:00:00Z",
  "endDate": "2024-04-15T00:00:00Z"
}
```

### Create Assignment
```json
{
  "cohortId": "cohort-id",
  "title": "Build a Todo App",
  "description": "Create a React todo app",
  "dueDate": "2024-02-01T23:59:59Z",
  "maxScore": 100,
  "submissionType": "file",
  "moduleId": "module-id"
}
```

### Submit Assignment
```json
{
  "content": "Assignment completed",
  "fileUrl": "https://s3.../submission.pdf"
}
```

### Grade Submission
```json
{
  "score": 85,
  "feedback": "Great work! Consider improving..."
}
```

### Create Session
```json
{
  "title": "React Hooks Deep Dive",
  "description": "Advanced React hooks",
  "scheduledAt": "2024-02-05T10:00:00Z",
  "duration": 90,
  "cohortIds": ["cohort-1", "cohort-2"],
  "meetingLink": "https://zoom.us/..."
}
```

### Update Progress
```json
{
  "contentId": "content-id",
  "isCompleted": true,
  "progress": 100,
  "lastPosition": 0
}
```

---

## 🔍 Response Codes

```
200  OK                 - Success
201  Created            - Resource created
400  Bad Request        - Invalid input
401  Unauthorized       - Not authenticated
403  Forbidden          - Insufficient permissions
404  Not Found          - Resource not found
500  Internal Error     - Server error
```

---

## 💡 Pro Tips

### 1. Test APIs Interactively
Visit http://localhost:3000/api-docs and use "Try it out"

### 2. Import to Postman
```
Import → URL → http://localhost:3000/api/docs/swagger.json
```

### 3. Generate TypeScript Types
```bash
npx openapi-typescript http://localhost:3000/api/docs/swagger.json -o types/api.ts
```

### 4. Check Database
```bash
npm run db:studio  # Opens Prisma Studio at localhost:5555
```

### 5. Quick Auth Test
```bash
# Login to get session cookie, then:
curl http://localhost:3000/api/users/me \
  -H "Cookie: $(grep session .cookies)"
```

---

## 📚 Additional Resources

- **Full README**: [README.md](../README.md)
- **Detailed API Docs**: [SWAGGER_API_DOCS.md](./SWAGGER_API_DOCS.md)
- **Database Schema**: [prisma/schema.prisma](../prisma/schema.prisma)
- **OpenAPI Spec**: [app/lib/swagger.ts](../app/lib/swagger.ts)

---

**Print this card or keep it open for quick API reference during development!** 🚀

Last Updated: February 2026 | v1.0.0
