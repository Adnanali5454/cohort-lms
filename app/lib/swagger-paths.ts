/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     tags: [Authentication]
 *     summary: Register a new organization and admin user
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password, companyName]
 *             properties:
 *               name: { type: string, example: 'John Doe' }
 *               email: { type: string, format: email, example: 'john@example.com' }
 *               password: { type: string, format: password, minLength: 6 }
 *               companyName: { type: string, example: 'Acme Academy' }
 *     responses:
 *       200:
 *         description: User and organization created successfully
 *       400:
 *         description: Validation error or user already exists
 */

/**
 * @swagger
 * /api/auth/providers:
 *   get:
 *     tags: [Authentication]
 *     summary: Get available authentication providers
 *     responses:
 *       200:
 *         description: List of auth providers
 */

/**
 * @swagger
 * /api/users/me:
 *   get:
 *     tags: [Users]
 *     summary: Get current authenticated user
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Current user data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/admin/dashboard:
 *   get:
 *     tags: [Admin]
 *     summary: Get admin dashboard data
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data including users, courses, cohorts, feedback, placements
 *       403:
 *         description: Forbidden - admin role required
 */

/**
 * @swagger
 * /api/admin/courses:
 *   get:
 *     tags: [Admin, Courses]
 *     summary: Get all courses for organization
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [draft, active, archived] }
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [live, hybrid, recorded] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Paginated list of courses
 *   post:
 *     tags: [Admin, Courses]
 *     summary: Create a new course
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               duration: { type: string }
 *               type: { type: string, enum: [live, hybrid, recorded] }
 *               status: { type: string, enum: [draft, active, archived] }
 *               thumbnailUrl: { type: string }
 *               modules:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     title: { type: string }
 *                     description: { type: string }
 *                     order: { type: integer }
 *     responses:
 *       201:
 *         description: Course created successfully
 *       400:
 *         description: Validation error
 */

/**
 * @swagger
 * /api/admin/courses/{id}:
 *   get:
 *     tags: [Admin, Courses]
 *     summary: Get course by ID
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Course details
 *       404:
 *         description: Course not found
 *   put:
 *     tags: [Admin, Courses]
 *     summary: Update course
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               status: { type: string }
 *     responses:
 *       200:
 *         description: Course updated
 *   delete:
 *     tags: [Admin, Courses]
 *     summary: Delete course
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Course deleted
 */

/**
 * @swagger
 * /api/admin/courses/{id}/modules:
 *   get:
 *     tags: [Admin, Modules]
 *     summary: Get modules for a course
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of modules
 *   post:
 *     tags: [Admin, Modules]
 *     summary: Create a new module
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               order: { type: integer }
 *               duration: { type: string }
 *     responses:
 *       201:
 *         description: Module created
 */

/**
 * @swagger
 * /api/admin/modules/{id}/contents:
 *   get:
 *     tags: [Admin, Contents]
 *     summary: Get contents for a module
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of contents
 *   post:
 *     tags: [Admin, Contents]
 *     summary: Add content to module
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, type]
 *             properties:
 *               title: { type: string }
 *               type: { type: string, enum: [video, audio, pdf, image, doc, slide, youtube, link] }
 *               url: { type: string }
 *               duration: { type: string }
 *               audience: { type: string, enum: [all, mentor, learner] }
 *               isDownloadable: { type: boolean }
 *     responses:
 *       201:
 *         description: Content added
 */

/**
 * @swagger
 * /api/admin/cohorts:
 *   get:
 *     tags: [Admin, Cohorts]
 *     summary: Get all cohorts
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [upcoming, active, completed, archived] }
 *     responses:
 *       200:
 *         description: List of cohorts
 *   post:
 *     tags: [Admin, Cohorts]
 *     summary: Create a new cohort
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, courseId, startDate, endDate]
 *             properties:
 *               name: { type: string }
 *               courseId: { type: string }
 *               mentorId: { type: string }
 *               startDate: { type: string, format: date-time }
 *               endDate: { type: string, format: date-time }
 *     responses:
 *       201:
 *         description: Cohort created
 */

/**
 * @swagger
 * /api/admin/cohorts/{id}/assign-mentor:
 *   post:
 *     tags: [Admin, Cohorts]
 *     summary: Assign mentor to cohort
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [mentorId]
 *             properties:
 *               mentorId: { type: string }
 *     responses:
 *       200:
 *         description: Mentor assigned
 */

/**
 * @swagger
 * /api/admin/cohorts/{id}/enroll:
 *   post:
 *     tags: [Admin, Cohorts]
 *     summary: Enroll learner in cohort
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [learnerId]
 *             properties:
 *               learnerId: { type: string }
 *     responses:
 *       200:
 *         description: Learner enrolled
 */

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     tags: [Admin, Users]
 *     summary: Get all users in organization
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: role
 *         schema: { type: string, enum: [learner, mentor, admin] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of users
 *   post:
 *     tags: [Admin, Users]
 *     summary: Create a new user
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, role]
 *             properties:
 *               name: { type: string }
 *               email: { type: string, format: email }
 *               role: { type: string, enum: [learner, mentor, admin] }
 *               password: { type: string }
 *     responses:
 *       201:
 *         description: User created
 */

/**
 * @swagger
 * /api/admin/learners:
 *   get:
 *     tags: [Admin, Users]
 *     summary: Get all learners
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of learners
 */

/**
 * @swagger
 * /api/admin/learners/import:
 *   post:
 *     tags: [Admin, Users]
 *     summary: Bulk import learners
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               learners:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     name: { type: string }
 *                     email: { type: string }
 *     responses:
 *       200:
 *         description: Learners imported
 */

/**
 * @swagger
 * /api/admin/mentors:
 *   get:
 *     tags: [Admin, Users]
 *     summary: Get all mentors
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of mentors
 */

/**
 * @swagger
 * /api/admin/mentors/{id}/analytics:
 *   get:
 *     tags: [Admin, Analytics]
 *     summary: Get mentor analytics
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Mentor analytics data
 */

/**
 * @swagger
 * /api/admin/feedback:
 *   get:
 *     tags: [Admin, Feedback]
 *     summary: Get all feedback
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [course, session] }
 *     responses:
 *       200:
 *         description: List of feedback
 */

/**
 * @swagger
 * /api/admin/feedback/{id}/respond:
 *   post:
 *     tags: [Admin, Feedback]
 *     summary: Respond to feedback
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [response]
 *             properties:
 *               response: { type: string }
 *     responses:
 *       200:
 *         description: Response added
 */

/**
 * @swagger
 * /api/admin/placements:
 *   get:
 *     tags: [Admin, Placements]
 *     summary: Get all placements
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of placements
 *   post:
 *     tags: [Admin, Placements]
 *     summary: Add a placement record
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, courseId, cohortName, company, role, placementDate]
 *             properties:
 *               userId: { type: string }
 *               courseId: { type: string }
 *               cohortName: { type: string }
 *               company: { type: string }
 *               role: { type: string }
 *               ctc: { type: string }
 *               placementDate: { type: string, format: date-time }
 *     responses:
 *       201:
 *         description: Placement added
 */

/**
 * @swagger
 * /api/learner/dashboard:
 *   get:
 *     tags: [Learner]
 *     summary: Get learner dashboard data
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Complete learner dashboard with enrollments, progress, assignments, assessments
 */

/**
 * @swagger
 * /api/learner/courses:
 *   get:
 *     tags: [Learner, Courses]
 *     summary: Get learner's enrolled courses
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of enrolled courses
 */

/**
 * @swagger
 * /api/learner/courses/{id}:
 *   get:
 *     tags: [Learner, Courses]
 *     summary: Get course details with progress
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Course details with learner progress
 */

/**
 * @swagger
 * /api/learner/assignments:
 *   get:
 *     tags: [Learner, Assignments]
 *     summary: Get learner's assignments
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of assignments
 */

/**
 * @swagger
 * /api/learner/assignments/{id}/submit:
 *   post:
 *     tags: [Learner, Assignments]
 *     summary: Submit assignment
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               content: { type: string }
 *               fileUrl: { type: string }
 *     responses:
 *       200:
 *         description: Assignment submitted
 */

/**
 * @swagger
 * /api/learner/assessments:
 *   get:
 *     tags: [Learner, Assessments]
 *     summary: Get available assessments
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of assessments
 */

/**
 * @swagger
 * /api/learner/assessments/{id}/attempt:
 *   post:
 *     tags: [Learner, Assessments]
 *     summary: Start or submit assessment attempt
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               answers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     questionId: { type: string }
 *                     answer: { type: object }
 *     responses:
 *       200:
 *         description: Attempt started or submitted
 */

/**
 * @swagger
 * /api/learner/progress:
 *   get:
 *     tags: [Learner]
 *     summary: Get learner progress
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Progress data
 *   post:
 *     tags: [Learner]
 *     summary: Update content progress
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [contentId]
 *             properties:
 *               contentId: { type: string }
 *               isCompleted: { type: boolean }
 *               progress: { type: number }
 *               lastPosition: { type: integer }
 *     responses:
 *       200:
 *         description: Progress updated
 */

/**
 * @swagger
 * /api/learner/certificates:
 *   get:
 *     tags: [Learner, Certificates]
 *     summary: Get learner's certificates
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of certificates
 */

/**
 * @swagger
 * /api/learner/attendance:
 *   get:
 *     tags: [Learner, Attendance]
 *     summary: Get learner attendance records
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Attendance records
 */

/**
 * @swagger
 * /api/mentor/dashboard:
 *   get:
 *     tags: [Mentor]
 *     summary: Get mentor dashboard data
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Mentor dashboard with cohorts, assignments, sessions
 */

/**
 * @swagger
 * /api/mentor/cohorts:
 *   get:
 *     tags: [Mentor, Cohorts]
 *     summary: Get mentor's cohorts
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of cohorts
 */

/**
 * @swagger
 * /api/mentor/cohorts/{id}/analytics:
 *   get:
 *     tags: [Mentor, Analytics]
 *     summary: Get cohort analytics
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Cohort analytics
 */

/**
 * @swagger
 * /api/mentor/assignments:
 *   get:
 *     tags: [Mentor, Assignments]
 *     summary: Get mentor's assignments
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of assignments
 *   post:
 *     tags: [Mentor, Assignments]
 *     summary: Create assignment
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [cohortId, title, dueDate]
 *             properties:
 *               cohortId: { type: string }
 *               title: { type: string }
 *               description: { type: string }
 *               dueDate: { type: string, format: date-time }
 *               maxScore: { type: integer }
 *               submissionType: { type: string }
 *     responses:
 *       201:
 *         description: Assignment created
 */

/**
 * @swagger
 * /api/mentor/assignments/{id}/submissions:
 *   get:
 *     tags: [Mentor, Submissions]
 *     summary: Get assignment submissions
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of submissions
 */

/**
 * @swagger
 * /api/mentor/submissions/{id}/grade:
 *   post:
 *     tags: [Mentor, Submissions]
 *     summary: Grade a submission
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [score]
 *             properties:
 *               score: { type: integer }
 *               feedback: { type: string }
 *     responses:
 *       200:
 *         description: Submission graded
 */

/**
 * @swagger
 * /api/mentor/learners/{id}/notes:
 *   get:
 *     tags: [Mentor]
 *     summary: Get notes for a learner
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of notes
 *   post:
 *     tags: [Mentor]
 *     summary: Add note for learner
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [cohortId, content]
 *             properties:
 *               cohortId: { type: string }
 *               content: { type: string }
 *               flagType: { type: string, enum: [at_risk, needs_support, excellent] }
 *     responses:
 *       201:
 *         description: Note added
 */

/**
 * @swagger
 * /api/mentor/attendance:
 *   get:
 *     tags: [Mentor, Attendance]
 *     summary: Get attendance records
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Attendance records
 *   post:
 *     tags: [Mentor, Attendance]
 *     summary: Mark attendance
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sessionId: { type: string }
 *               learnerId: { type: string }
 *               attended: { type: boolean }
 *     responses:
 *       200:
 *         description: Attendance marked
 */

/**
 * @swagger
 * /api/mentor/attendance/{id}/override:
 *   post:
 *     tags: [Mentor, Attendance]
 *     summary: Override attendance record
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason: { type: string }
 *               attended: { type: boolean }
 *     responses:
 *       200:
 *         description: Attendance overridden
 */

/**
 * @swagger
 * /api/sessions:
 *   get:
 *     tags: [Sessions]
 *     summary: Get all sessions
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: cohortId
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [scheduled, in_progress, completed, cancelled] }
 *     responses:
 *       200:
 *         description: List of sessions
 *   post:
 *     tags: [Sessions]
 *     summary: Create a new session
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, scheduledAt]
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               scheduledAt: { type: string, format: date-time }
 *               duration: { type: integer }
 *               cohortIds: { type: array, items: { type: string } }
 *               invitees: { type: array, items: { type: object } }
 *     responses:
 *       201:
 *         description: Session created
 */

/**
 * @swagger
 * /api/sessions/{id}:
 *   get:
 *     tags: [Sessions]
 *     summary: Get session details
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Session details
 *   put:
 *     tags: [Sessions]
 *     summary: Update session
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               status: { type: string }
 *               meetingLink: { type: string }
 *     responses:
 *       200:
 *         description: Session updated
 *   delete:
 *     tags: [Sessions]
 *     summary: Delete/cancel session
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Session cancelled
 */

/**
 * @swagger
 * /api/ai/conversations:
 *   get:
 *     tags: [AI Assistant]
 *     summary: Get user's AI conversations
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of conversations
 *   post:
 *     tags: [AI Assistant]
 *     summary: Create new AI conversation
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *     responses:
 *       201:
 *         description: Conversation created
 */

/**
 * @swagger
 * /api/ai/conversations/{id}/messages:
 *   get:
 *     tags: [AI Assistant]
 *     summary: Get conversation messages
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of messages
 *   post:
 *     tags: [AI Assistant]
 *     summary: Send message to AI
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [content]
 *             properties:
 *               content: { type: string }
 *     responses:
 *       200:
 *         description: AI response
 */

/**
 * @swagger
 * /api/calendar:
 *   get:
 *     tags: [Calendar]
 *     summary: Get calendar events
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: start
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: end
 *         schema: { type: string, format: date-time }
 *     responses:
 *       200:
 *         description: Calendar events
 */

/**
 * @swagger
 * /api/notifications:
 *   get:
 *     tags: [Notifications]
 *     summary: Get user notifications
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: read
 *         schema: { type: boolean }
 *     responses:
 *       200:
 *         description: List of notifications
 */

/**
 * @swagger
 * /api/announcements:
 *   get:
 *     tags: [Announcements]
 *     summary: Get announcements
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of announcements
 */

/**
 * @swagger
 * /api/profile:
 *   get:
 *     tags: [Profile]
 *     summary: Get user profile
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: User profile
 *   put:
 *     tags: [Profile]
 *     summary: Update user profile
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               bio: { type: string }
 *               phone: { type: string }
 *     responses:
 *       200:
 *         description: Profile updated
 */

/**
 * @swagger
 * /api/profile/preferences:
 *   get:
 *     tags: [Profile]
 *     summary: Get user preferences
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: User preferences
 *   put:
 *     tags: [Profile]
 *     summary: Update preferences
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               timezone: { type: string }
 *               language: { type: string }
 *               emailNotifications: { type: boolean }
 *     responses:
 *       200:
 *         description: Preferences updated
 */

/**
 * @swagger
 * /api/upload:
 *   post:
 *     tags: [Upload]
 *     summary: Upload file
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *               type: { type: string }
 *               referenceId: { type: string }
 *     responses:
 *       200:
 *         description: File uploaded
 */

/**
 * @swagger
 * /api/subscriptions/plans:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Get subscription plans
 *     responses:
 *       200:
 *         description: List of plans
 */

/**
 * @swagger
 * /api/subscriptions:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Get organization subscription
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Subscription details
 */

/**
 * @swagger
 * /api/payments/create-order:
 *   post:
 *     tags: [Subscriptions]
 *     summary: Create payment order
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [planId]
 *             properties:
 *               planId: { type: string }
 *     responses:
 *       200:
 *         description: Order created
 */

/**
 * @swagger
 * /api/payments/verify:
 *   post:
 *     tags: [Subscriptions]
 *     summary: Verify payment
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [razorpay_payment_id, razorpay_order_id, razorpay_signature]
 *             properties:
 *               razorpay_payment_id: { type: string }
 *               razorpay_order_id: { type: string }
 *               razorpay_signature: { type: string }
 *     responses:
 *       200:
 *         description: Payment verified
 */

/**
 * @swagger
 * /api/superadmin/dashboard:
 *   get:
 *     tags: [Super Admin]
 *     summary: Get super admin dashboard
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Super admin dashboard data
 */

/**
 * @swagger
 * /api/superadmin/organizations:
 *   get:
 *     tags: [Super Admin]
 *     summary: Get all organizations
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of organizations
 */

/**
 * @swagger
 * /api/superadmin/organizations/{id}/activate:
 *   post:
 *     tags: [Super Admin]
 *     summary: Activate organization
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Organization activated
 */

/**
 * @swagger
 * /api/superadmin/organizations/{id}/suspend:
 *   post:
 *     tags: [Super Admin]
 *     summary: Suspend organization
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Organization suspended
 */

/**
 * @swagger
 * /api/superadmin/analytics:
 *   get:
 *     tags: [Super Admin, Analytics]
 *     summary: Get platform analytics
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Platform-wide analytics
 */

/**
 * @swagger
 * /api/superadmin/logs:
 *   get:
 *     tags: [Super Admin]
 *     summary: Get audit logs
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Audit logs
 */

export {}
