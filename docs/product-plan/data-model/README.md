# Data Model

## Entities

### Organization
A tenant (EdTech company, bootcamp, training provider) that uses the platform with its own branding, users, and isolated data. Each organization operates independently within the multi-tenant system.

### User
Anyone who logs into the platform belonging to an organization. Users have roles (learner, mentor, admin, super_admin) that determine their permissions and available features.

### Course
A structured learning program containing modules, content, assignments, and assessments. Courses define what is being taught and can be offered to multiple cohorts.

### Cohort
A batch of learners taking a course together with a defined start/end date, scheduled sessions, and assigned mentors. Cohorts are the heart of the system — they represent who is learning together.

### Module
A unit within a course containing ordered learning content. Modules organize the course material into logical sections that learners progress through sequentially.

### Content
Individual learning items within a module — videos (hosted or embedded), PDFs, external links, or live session links. Content can be locked/unlocked based on progress.

### LiveSession
A scheduled video session (Zoom/Google Meet) for a cohort. Sessions have a date/time, meeting link, and track attendance for participating learners.

### Assignment
A task that learners must complete and submit for mentor evaluation. Assignments have due dates, submission types (file or link), and scoring criteria.

### Assessment
A quiz or test with questions that can be auto-graded. Assessments may be timed and contribute to the learner's overall progress score.

### Submission
A learner's submitted work for an assignment or assessment. Submissions track the content submitted, grade received, mentor feedback, and status.

### Progress
Tracks a learner's journey through a course — content completion percentage, attendance rate, assignment status, and assessment scores. Used to determine certificate eligibility.

### Certificate
A completion credential issued when a learner finishes a course meeting the required criteria. Certificates are auto-generated using the organization's template and stored for download.

### Feedback
Post-session or post-course ratings and comments from learners. Captures satisfaction scores (CSAT), Net Promoter Score (NPS), and qualitative feedback.

### Placement
A job placement record for a learner who has completed training. Tracks the company, role, compensation (CTC), placement date, and any mentor notes.

### Announcement
Messages posted to a cohort by mentors or admins. Announcements keep learners informed about schedule changes, reminders, and important updates.

## Relationships

- Organization has many Users, Courses, and Cohorts
- Course belongs to an Organization
- Course has many Modules, Assignments, and Assessments
- Module belongs to a Course and has many Content items (ordered)
- Cohort belongs to an Organization and a Course
- Cohort has many Users (learners and mentors assigned)
- Cohort has many LiveSessions and Announcements
- LiveSession belongs to a Cohort
- Assignment belongs to a Course
- Assessment belongs to a Course
- Submission belongs to a User and either an Assignment or Assessment
- Progress belongs to a User and a Cohort (tracking their journey through that cohort's course)
- Certificate belongs to a User and a Course
- Feedback belongs to a User and either a LiveSession or Course
- Placement belongs to a User
- Announcement belongs to a Cohort and is created by a User (mentor/admin)

## Entity Diagram

```
Organization
├── Users (learner, mentor, admin)
├── Courses
│   ├── Modules
│   │   └── Content (video, pdf, link)
│   ├── Assignments
│   └── Assessments
└── Cohorts
    ├── Users (enrolled learners + assigned mentors)
    ├── LiveSessions
    │   └── Attendance
    ├── Progress (per learner)
    ├── Submissions
    ├── Announcements
    └── Feedback

User
├── Progress (per cohort)
├── Submissions
├── Certificates
├── Feedback
└── Placements
```
