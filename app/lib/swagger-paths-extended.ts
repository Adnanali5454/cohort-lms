// =============================================================================
// Extended Swagger/OpenAPI 3.0 Path Definitions
// Covers all routes NOT documented in swagger-paths.ts
// =============================================================================

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN ROUTES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/admin/cohorts/{id}:
 *   get:
 *     tags: [Admin, Cohorts]
 *     summary: Get cohort by ID with full details
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Cohort details with course, mentor, learners, assignments, sessions, and announcements
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Cohort'
 *       403:
 *         description: Cohort does not belong to your organization
 *       404:
 *         description: Cohort not found
 *   patch:
 *     tags: [Admin, Cohorts]
 *     summary: Update a cohort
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
 *               name: { type: string }
 *               startDate: { type: string, format: date-time }
 *               endDate: { type: string, format: date-time }
 *               status: { type: string, enum: [upcoming, active, completed, archived] }
 *               mentorId: { type: string, nullable: true }
 *     responses:
 *       200:
 *         description: Cohort updated successfully
 *       403:
 *         description: Cohort does not belong to your organization
 *       404:
 *         description: Cohort not found
 *   delete:
 *     tags: [Admin, Cohorts]
 *     summary: Delete a cohort
 *     description: Cannot delete cohorts with enrolled learners. Archive instead.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Cohort deleted successfully
 *       400:
 *         description: Cannot delete cohort with enrolled learners
 *       404:
 *         description: Cohort not found
 */

/**
 * @swagger
 * /api/admin/users/{id}:
 *   get:
 *     tags: [Admin, Users]
 *     summary: Get user by ID with enrollments and stats
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: User details with enrollments, mentor cohorts, and stats
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       403:
 *         description: User does not belong to your organization
 *       404:
 *         description: User not found
 *   patch:
 *     tags: [Admin, Users]
 *     summary: Update a user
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
 *               name: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *               status: { type: string, enum: [active, inactive] }
 *     responses:
 *       200:
 *         description: User updated successfully
 *       400:
 *         description: Email is already in use
 *       404:
 *         description: User not found
 *   delete:
 *     tags: [Admin, Users]
 *     summary: Deactivate a user (soft delete)
 *     description: Sets user status to inactive. Cannot delete your own account.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: User deactivated successfully
 *       400:
 *         description: Cannot delete your own account
 *       404:
 *         description: User not found
 */

/**
 * @swagger
 * /api/admin/users/search:
 *   get:
 *     tags: [Admin, Users]
 *     summary: Search users by name or email for autocomplete
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema: { type: string, minLength: 2 }
 *         description: Search query (min 2 characters)
 *       - in: query
 *         name: role
 *         schema: { type: string, enum: [learner, mentor, admin] }
 *       - in: query
 *         name: cohortId
 *         schema: { type: string }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10, maximum: 50 }
 *     responses:
 *       200:
 *         description: List of matching users with enrolled cohorts
 *       400:
 *         description: Query must be at least 2 characters
 */

/**
 * @swagger
 * /api/admin/learners/{id}:
 *   get:
 *     tags: [Admin, Users]
 *     summary: Get learner details with full profile, enrollments, attendance, and submissions
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Comprehensive learner data including profile, stats, enrollments, submissions, certificates, attendance, mentor notes, and placements
 *       400:
 *         description: User is not a learner
 *       404:
 *         description: Learner not found
 *   patch:
 *     tags: [Admin, Users]
 *     summary: Update learner profile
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
 *               name: { type: string }
 *               phone: { type: string }
 *               bio: { type: string }
 *               mobile: { type: string }
 *               dateOfBirth: { type: string, format: date }
 *               gender: { type: string }
 *               address: { type: string }
 *               city: { type: string }
 *               state: { type: string }
 *               pincode: { type: string }
 *               country: { type: string }
 *               highestQualification: { type: string }
 *               fieldOfStudy: { type: string }
 *               university: { type: string }
 *               graduationYear: { type: integer }
 *               currentEmployer: { type: string }
 *               currentDesignation: { type: string }
 *               linkedinUrl: { type: string }
 *               githubUrl: { type: string }
 *               skills: { type: array, items: { type: string } }
 *               learningGoals: { type: string }
 *               adminNotes: { type: string }
 *     responses:
 *       200:
 *         description: Learner profile updated successfully
 *       404:
 *         description: Learner not found
 *   delete:
 *     tags: [Admin, Users]
 *     summary: Permanently delete a learner
 *     description: Permanently deletes the learner and all related data. Cannot delete learners with active enrollments.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Learner deleted successfully
 *       400:
 *         description: Cannot delete learner with active enrollments or user is not a learner
 *       404:
 *         description: Learner not found
 */

/**
 * @swagger
 * /api/admin/learners/{id}/enrollments:
 *   patch:
 *     tags: [Admin, Cohorts]
 *     summary: Transfer learner between cohorts
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Learner ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [cohortId, action]
 *             properties:
 *               cohortId: { type: string, description: Target cohort ID }
 *               action: { type: string, enum: [transfer] }
 *               oldCohortId: { type: string, description: Source cohort ID (required for transfer) }
 *     responses:
 *       200:
 *         description: Successfully transferred cohort
 *       400:
 *         description: Invalid action or missing required fields
 *       404:
 *         description: Learner or cohort not found
 */

/**
 * @swagger
 * /api/admin/mentors/{id}:
 *   get:
 *     tags: [Admin, Users]
 *     summary: Get mentor details with extended profile, cohorts, documents, and payments
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Comprehensive mentor data including profile, stats, cohorts, documents, and recent payments
 *       400:
 *         description: User is not a mentor
 *       404:
 *         description: Mentor not found
 *   patch:
 *     tags: [Admin, Users]
 *     summary: Update mentor extended profile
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
 *               name: { type: string }
 *               phone: { type: string }
 *               bio: { type: string }
 *               expertise: { type: array, items: { type: string } }
 *               skills: { type: array, items: { type: string } }
 *               yearsExperience: { type: integer }
 *               linkedinUrl: { type: string }
 *               websiteUrl: { type: string }
 *               dateOfBirth: { type: string, format: date }
 *               gender: { type: string }
 *               address: { type: string }
 *               city: { type: string }
 *               state: { type: string }
 *               pincode: { type: string }
 *               country: { type: string }
 *               employmentType: { type: string }
 *               compensation: { type: number }
 *               compensationType: { type: string }
 *               bankAccountName: { type: string }
 *               bankAccountNumber: { type: string }
 *               bankIfscCode: { type: string }
 *               adminNotes: { type: string }
 *     responses:
 *       200:
 *         description: Mentor profile updated successfully
 *       404:
 *         description: Mentor not found
 *   delete:
 *     tags: [Admin, Users]
 *     summary: Permanently delete a mentor
 *     description: Cannot delete mentors with active cohorts or pending payments.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Mentor deleted successfully
 *       400:
 *         description: Cannot delete mentor with active cohorts or pending payments
 *       404:
 *         description: Mentor not found
 */

/**
 * @swagger
 * /api/admin/mentors/{id}/payments:
 *   get:
 *     tags: [Admin, Subscriptions]
 *     summary: Get mentor payment history
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, paid, cancelled] }
 *     responses:
 *       200:
 *         description: Paginated payment records with summary (totalPaid, pendingAmount, counts)
 *       404:
 *         description: Mentor not found
 *   post:
 *     tags: [Admin, Subscriptions]
 *     summary: Add a new payment record for a mentor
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
 *             required: [amount, periodStart, periodEnd]
 *             properties:
 *               amount: { type: number }
 *               periodStart: { type: string, format: date-time }
 *               periodEnd: { type: string, format: date-time }
 *               classesCovered: { type: integer }
 *               hoursCovered: { type: number }
 *               status: { type: string, enum: [pending, paid], default: pending }
 *               notes: { type: string }
 *     responses:
 *       201:
 *         description: Payment record created
 *       404:
 *         description: Mentor not found
 *   patch:
 *     tags: [Admin, Subscriptions]
 *     summary: Update mentor payment status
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
 *             required: [paymentId, status]
 *             properties:
 *               paymentId: { type: string }
 *               status: { type: string, enum: [pending, paid, cancelled] }
 *               transactionId: { type: string }
 *               notes: { type: string }
 *     responses:
 *       200:
 *         description: Payment status updated
 *       404:
 *         description: Mentor or payment not found
 */

/**
 * @swagger
 * /api/admin/mentors/{id}/documents:
 *   get:
 *     tags: [Admin, Users]
 *     summary: Get mentor documents grouped by type
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of documents with type groupings and count
 *       404:
 *         description: Mentor not found
 *   post:
 *     tags: [Admin, Users]
 *     summary: Add a new document for a mentor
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
 *             required: [name, type, fileUrl, fileName]
 *             properties:
 *               name: { type: string }
 *               type: { type: string, enum: [aadhaar, pan, photo, resume, certificate, contract, other] }
 *               fileUrl: { type: string }
 *               fileName: { type: string }
 *               verifiedBy: { type: string, description: Verifier user ID }
 *     responses:
 *       201:
 *         description: Document added
 *       400:
 *         description: Invalid document type or missing fields
 *       404:
 *         description: Mentor not found
 *   delete:
 *     tags: [Admin, Users]
 *     summary: Delete a mentor document
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: documentId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Document deleted successfully
 *       404:
 *         description: Mentor or document not found
 *   patch:
 *     tags: [Admin, Users]
 *     summary: Verify or unverify a mentor document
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
 *             required: [documentId]
 *             properties:
 *               documentId: { type: string }
 *               isVerified: { type: boolean, default: true }
 *     responses:
 *       200:
 *         description: Document verification updated
 *       404:
 *         description: Mentor or document not found
 */

/**
 * @swagger
 * /api/admin/modules/{id}:
 *   get:
 *     tags: [Admin, Modules]
 *     summary: Get a specific module with contents
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Module details with ordered contents
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Module'
 *       403:
 *         description: Module does not belong to your organization
 *       404:
 *         description: Module not found
 *   patch:
 *     tags: [Admin, Modules]
 *     summary: Update a module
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
 *               duration: { type: string }
 *               order: { type: integer }
 *     responses:
 *       200:
 *         description: Module updated
 *       404:
 *         description: Module not found
 *   delete:
 *     tags: [Admin, Modules]
 *     summary: Delete a module
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Module deleted successfully
 *       404:
 *         description: Module not found
 */

/**
 * @swagger
 * /api/admin/contents/{id}:
 *   patch:
 *     tags: [Admin, Contents]
 *     summary: Update a content item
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
 *               type: { type: string, enum: [video, audio, pdf, image, doc, slide, youtube, link] }
 *               url: { type: string }
 *               duration: { type: string }
 *               fileSize: { type: integer }
 *               mimeType: { type: string }
 *               order: { type: integer }
 *               audience: { type: string, enum: [all, mentor, learner] }
 *               isDownloadable: { type: boolean }
 *     responses:
 *       200:
 *         description: Content updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Content'
 *       403:
 *         description: Content does not belong to your organization
 *       404:
 *         description: Content not found
 *   delete:
 *     tags: [Admin, Contents]
 *     summary: Delete a content item
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Content deleted successfully
 *       404:
 *         description: Content not found
 */

/**
 * @swagger
 * /api/admin/modules/reorder:
 *   post:
 *     tags: [Admin, Modules]
 *     summary: Reorder modules within a course
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [courseId, moduleIds]
 *             properties:
 *               courseId: { type: string }
 *               moduleIds:
 *                 type: array
 *                 items: { type: string }
 *                 description: Ordered list of module IDs (index 0 becomes order 1, etc.)
 *     responses:
 *       200:
 *         description: Module order updated successfully
 *       400:
 *         description: Invalid course or module IDs
 *       404:
 *         description: Course not found
 */

/**
 * @swagger
 * /api/admin/assignments:
 *   get:
 *     tags: [Admin, Assignments]
 *     summary: List all assignments for the organization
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
 *         name: cohortId
 *         schema: { type: string }
 *       - in: query
 *         name: courseId
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Paginated list of assignments with submission counts
 *   post:
 *     tags: [Admin, Assignments]
 *     summary: Create an assignment for a cohort or course
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, dueDate]
 *             properties:
 *               cohortId: { type: string }
 *               courseId: { type: string }
 *               title: { type: string }
 *               description: { type: string }
 *               dueDate: { type: string, format: date-time }
 *               maxScore: { type: integer, default: 100 }
 *               submissionType: { type: string, enum: [file, link, text], default: file }
 *     responses:
 *       201:
 *         description: Assignment created and learners notified
 *       400:
 *         description: Either a cohort or a course must be selected
 */

/**
 * @swagger
 * /api/admin/assignments/{id}:
 *   get:
 *     tags: [Admin, Assignments]
 *     summary: Get assignment details with submissions
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Assignment details with submissions, pending and graded counts
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Assignment'
 *       404:
 *         description: Assignment not found
 *   patch:
 *     tags: [Admin, Assignments]
 *     summary: Update an assignment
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
 *               dueDate: { type: string, format: date-time }
 *               maxScore: { type: integer }
 *               submissionType: { type: string, enum: [file, link, text] }
 *     responses:
 *       200:
 *         description: Assignment updated
 *       404:
 *         description: Assignment not found
 *   delete:
 *     tags: [Admin, Assignments]
 *     summary: Delete an assignment
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Assignment deleted successfully
 *       404:
 *         description: Assignment not found
 */

/**
 * @swagger
 * /api/admin/placements/{id}:
 *   patch:
 *     tags: [Admin, Placements]
 *     summary: Update a placement record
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
 *               company: { type: string }
 *               role: { type: string }
 *               ctc: { type: string }
 *               placementDate: { type: string, format: date-time }
 *               cohortId: { type: string }
 *               cohortName: { type: string }
 *               description: { type: string }
 *               testimonialPhotoUrl: { type: string }
 *               testimonialVideoUrl: { type: string }
 *               linkedinUrl: { type: string }
 *               isPublished: { type: boolean }
 *     responses:
 *       200:
 *         description: Placement updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Placement'
 *       404:
 *         description: Placement not found
 *   delete:
 *     tags: [Admin, Placements]
 *     summary: Delete a placement record
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Placement deleted successfully
 *       404:
 *         description: Placement not found
 */

/**
 * @swagger
 * /api/admin/settings:
 *   get:
 *     tags: [Admin]
 *     summary: Get organization settings including feature flags and integrations
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Organization settings with name, slug, branding, feature flags, and integrations
 *       404:
 *         description: Organization not found
 *   patch:
 *     tags: [Admin]
 *     summary: Update organization settings
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               logoUrl: { type: string }
 *               primaryColor: { type: string, example: '#6366f1' }
 *               secondaryColor: { type: string, example: '#8b5cf6' }
 *               customDomain: { type: string }
 *     responses:
 *       200:
 *         description: Settings updated successfully
 */

/**
 * @swagger
 * /api/admin/reports:
 *   get:
 *     tags: [Admin, Analytics]
 *     summary: Get organization reports by type
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [overview, courses, cohorts, learners, placements], default: overview }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Report data varying by type (overview stats, course metrics, cohort metrics, learner performance, or placement breakdown)
 *       400:
 *         description: Invalid report type
 */

/**
 * @swagger
 * /api/admin/reports/export:
 *   get:
 *     tags: [Admin, Analytics]
 *     summary: Export dashboard report as CSV
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: CSV file download with key metrics
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 */

// ─────────────────────────────────────────────────────────────────────────────
// MENTOR ROUTES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/mentor/cohorts/{id}:
 *   get:
 *     tags: [Mentor, Cohorts]
 *     summary: Get cohort details with learners, assignments, sessions, and stats
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Full cohort details including course modules, enrolled learners with progress, assignments, live sessions, and cohort stats
 *       403:
 *         description: You are not assigned to this cohort
 *       404:
 *         description: Cohort not found
 */

/**
 * @swagger
 * /api/mentor/cohorts/{id}/enroll:
 *   post:
 *     tags: [Mentor, Cohorts]
 *     summary: Enroll learners in a cohort
 *     description: Supports enrolling by email (single) or by learnerIds array. Skips already enrolled learners.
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
 *               email: { type: string, format: email, description: Single learner email }
 *               learnerIds:
 *                 type: array
 *                 items: { type: string }
 *                 description: Array of learner IDs to enroll
 *     responses:
 *       200:
 *         description: Learners enrolled successfully with enrolled and skipped counts
 *       400:
 *         description: Either email or learnerIds is required, or all learners already enrolled
 *       403:
 *         description: You are not assigned to this cohort
 *       404:
 *         description: Cohort not found
 */

/**
 * @swagger
 * /api/mentor/courses:
 *   get:
 *     tags: [Mentor, Courses]
 *     summary: Get courses linked to mentor's cohorts
 *     description: Returns deduplicated courses with modules, contents (mentor+all audience), and associated cohorts.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of courses with modules, contents, and cohort info
 */

/**
 * @swagger
 * /api/mentor/courses/{id}:
 *   get:
 *     tags: [Mentor, Courses]
 *     summary: Get a single course the mentor has access to
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Course details with modules, contents (mentor+all audience), and mentor's cohorts
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Course'
 *       403:
 *         description: You are not assigned to this course
 *       404:
 *         description: Course not found
 */

/**
 * @swagger
 * /api/mentor/assignments/{id}:
 *   get:
 *     tags: [Mentor, Assignments]
 *     summary: Get assignment details with submissions
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Assignment details with all submissions including learner info, pending and graded counts
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Assignment'
 *       403:
 *         description: You are not assigned to this cohort
 *       404:
 *         description: Assignment not found
 *   patch:
 *     tags: [Mentor, Assignments]
 *     summary: Update an assignment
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
 *               dueDate: { type: string, format: date-time }
 *               maxScore: { type: integer }
 *               submissionType: { type: string }
 *     responses:
 *       200:
 *         description: Assignment updated
 *       404:
 *         description: Assignment not found
 *   delete:
 *     tags: [Mentor, Assignments]
 *     summary: Delete an assignment
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Assignment deleted successfully
 *       404:
 *         description: Assignment not found
 */

/**
 * @swagger
 * /api/mentor/announcements:
 *   get:
 *     tags: [Mentor, Announcements]
 *     summary: Get announcements for mentor's cohorts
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
 *         name: cohortId
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Paginated list of announcements with author and read counts
 *   post:
 *     tags: [Mentor, Announcements]
 *     summary: Create an announcement for a cohort
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [cohortId, title, content]
 *             properties:
 *               cohortId: { type: string }
 *               title: { type: string }
 *               content: { type: string }
 *               isPinned: { type: boolean, default: false }
 *     responses:
 *       201:
 *         description: Announcement created and learners notified
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Announcement'
 *       403:
 *         description: You are not assigned to this cohort
 *       404:
 *         description: Cohort not found
 */

/**
 * @swagger
 * /api/mentor/learners/search:
 *   get:
 *     tags: [Mentor, Users]
 *     summary: Search learners in the organization for enrollment
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         required: true
 *         schema: { type: string, minLength: 2 }
 *       - in: query
 *         name: cohortId
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of matching active learners (max 10)
 *       400:
 *         description: Search query must be at least 2 characters
 */

/**
 * @swagger
 * /api/mentor/learners/{id}/progress:
 *   get:
 *     tags: [Mentor]
 *     summary: Get detailed progress for a learner across mentor's cohorts
 *     description: Returns enrollment progress, submissions, attendance, content progress, and mentor notes for each cohort.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Learner ID
 *       - in: query
 *         name: cohortId
 *         schema: { type: string }
 *         description: Filter by specific cohort
 *     responses:
 *       200:
 *         description: Learner info with per-cohort progress data including submissions, attendance, content completion, and notes
 *       403:
 *         description: You do not have access to this learner
 *       404:
 *         description: Learner enrollment in your cohorts not found
 */

/**
 * @swagger
 * /api/mentor/analytics:
 *   get:
 *     tags: [Mentor, Analytics]
 *     summary: Get comprehensive student performance analytics
 *     description: Returns per-batch analytics with detailed student performance metrics, efficiency scores, performance tiers, and overall mentor stats.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: cohortId
 *         schema: { type: string }
 *         description: Filter analytics for a specific cohort
 *     responses:
 *       200:
 *         description: Overall stats and per-batch analytics with student performance, rankings, and needs-attention lists
 */

// ─────────────────────────────────────────────────────────────────────────────
// LEARNER ROUTES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/learner/cohorts:
 *   get:
 *     tags: [Learner, Cohorts]
 *     summary: Get all enrolled cohorts with course, mentor, and next session info
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of enrolled cohorts grouped by status (active, upcoming, completed) with enrollment progress and next session
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/learner/cohorts/{id}:
 *   get:
 *     tags: [Learner, Cohorts]
 *     summary: Get cohort details with sessions, assignments, assessments, and announcements
 *     description: Returns comprehensive cohort view including attendance-augmented sessions, submission-status assignments, attempt-status assessments, and read-status announcements.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Full cohort details with learner-specific statuses for all sub-resources
 *       403:
 *         description: Not enrolled in this cohort
 *       404:
 *         description: Cohort not found
 */

/**
 * @swagger
 * /api/learner/assignments/{id}:
 *   get:
 *     tags: [Learner, Assignments]
 *     summary: Get assignment details with submission status
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Assignment details with submission info, status (pending/submitted/graded/overdue), and canSubmit/canResubmit flags
 *       403:
 *         description: Not enrolled in this assignment
 *       404:
 *         description: Assignment not found
 */

/**
 * @swagger
 * /api/learner/assessments/{id}:
 *   get:
 *     tags: [Learner, Assessments]
 *     summary: Get assessment details with attempts and availability
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Assessment details with availability info, attempt history, canAttempt flag, and in-progress attempt if any
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Assessment'
 *       403:
 *         description: Not enrolled in this cohort
 *       404:
 *         description: Assessment not found
 */

/**
 * @swagger
 * /api/learner/leaderboard:
 *   get:
 *     tags: [Learner]
 *     summary: Get leaderboard with rankings, top performers, and current user position
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: cohortId
 *         schema: { type: string }
 *         description: Filter by specific cohort
 *     responses:
 *       200:
 *         description: Top learners ranked by points/score/progress, current user rank and percentile, and total learner count
 */

/**
 * @swagger
 * /api/learner/insights:
 *   get:
 *     tags: [Learner]
 *     summary: Get personalized learning insights and recommendations
 *     description: Analyzes assignment performance, content progress, streaks, and rankings to generate actionable insights, recommendations, weak areas, and strengths.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Insights, recommendations, weakAreas, strengths, and stats including assignment counts, content completion, streak, and ranking
 */

// ─────────────────────────────────────────────────────────────────────────────
// SUPER ADMIN ROUTES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/superadmin/organizations:
 *   get:
 *     tags: [Super Admin, Organizations]
 *     summary: Get all organizations with counts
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
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [active, suspended, deleted] }
 *     responses:
 *       200:
 *         description: Paginated list of organizations with user, course, and cohort counts
 *   post:
 *     tags: [Super Admin, Organizations]
 *     summary: Create a new organization with an admin user
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, slug, adminEmail, adminName, adminPassword]
 *             properties:
 *               name: { type: string }
 *               slug: { type: string }
 *               adminEmail: { type: string, format: email }
 *               adminName: { type: string }
 *               adminPassword: { type: string, format: password }
 *     responses:
 *       201:
 *         description: Organization created with admin user and default feature flags
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Organization'
 *       400:
 *         description: Slug already exists or admin email already in use
 */

/**
 * @swagger
 * /api/superadmin/organizations/{id}:
 *   get:
 *     tags: [Super Admin, Organizations]
 *     summary: Get organization details with feature flags, integrations, user breakdown, and recent activity
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Full organization details including counts, usersByRole, featureFlags, integrations, and recentActivity
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Organization'
 *       404:
 *         description: Organization not found
 *   patch:
 *     tags: [Super Admin, Organizations]
 *     summary: Update organization details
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
 *               name: { type: string }
 *               logoUrl: { type: string }
 *               primaryColor: { type: string }
 *               secondaryColor: { type: string }
 *               customDomain: { type: string }
 *     responses:
 *       200:
 *         description: Organization updated
 *       404:
 *         description: Organization not found
 *   delete:
 *     tags: [Super Admin, Organizations]
 *     summary: Delete (soft) an organization
 *     description: Marks the organization status as deleted rather than permanently removing it.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Organization deleted successfully
 *       404:
 *         description: Organization not found
 */

/**
 * @swagger
 * /api/superadmin/users:
 *   get:
 *     tags: [Super Admin, Users]
 *     summary: Get all users across organizations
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
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: role
 *         schema: { type: string, enum: [learner, mentor, admin, super_admin] }
 *       - in: query
 *         name: organizationId
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Paginated list of users with organization info
 */

/**
 * @swagger
 * /api/superadmin/users/{id}:
 *   get:
 *     tags: [Super Admin, Users]
 *     summary: Get user details with enrollments, stats, and recent activity
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: User details including organization info, enrollments, submission/certificate counts, and recent audit activity
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       404:
 *         description: User not found
 *   patch:
 *     tags: [Super Admin, Users]
 *     summary: Update user details including role and organization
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
 *               name: { type: string }
 *               email: { type: string, format: email }
 *               status: { type: string, enum: [active, inactive] }
 *               role: { type: string, enum: [learner, mentor, admin, super_admin] }
 *               organizationId: { type: string, nullable: true }
 *     responses:
 *       200:
 *         description: User updated
 *       400:
 *         description: Email already in use
 *       404:
 *         description: User not found
 */

/**
 * @swagger
 * /api/superadmin/settings:
 *   get:
 *     tags: [Super Admin]
 *     summary: Get platform settings grouped by category
 *     description: Returns platform settings organized by category (general, security, notifications, limits) with defaults merged.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Grouped platform settings with key, value, and description
 *   patch:
 *     tags: [Super Admin]
 *     summary: Create or update a platform setting
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [key]
 *             properties:
 *               key: { type: string }
 *               value: { type: object }
 *               category: { type: string, default: general }
 *               description: { type: string }
 *     responses:
 *       200:
 *         description: Setting upserted successfully
 *       400:
 *         description: Setting key is required
 */

/**
 * @swagger
 * /api/superadmin/security:
 *   get:
 *     tags: [Super Admin]
 *     summary: Get platform security dashboard
 *     description: Returns security score, login activity, recent security events, privileged users, inactive admin accounts, and alerts.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Security overview with score, loginActivity, recentEvents, privilegedUsers, stats, and alerts
 */

/**
 * @swagger
 * /api/superadmin/platform-health:
 *   get:
 *     tags: [Super Admin]
 *     summary: Get platform health status
 *     description: Returns health score, service statuses (database, auth, storage, email), performance metrics, storage estimates, and alerts.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Platform health with status (healthy/degraded/unhealthy), healthScore, services, metrics, storage, and alerts
 */

// ─────────────────────────────────────────────────────────────────────────────
// SHARED / CROSS-ROLE ROUTES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/health:
 *   get:
 *     tags: [System]
 *     summary: Health check endpoint
 *     responses:
 *       200:
 *         description: Service status with uptime and build time
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: ok }
 *                 buildTime: { type: string, format: date-time }
 *                 uptime: { type: number, description: Seconds since process start }
 */

/**
 * @swagger
 * /api/search:
 *   get:
 *     tags: [Users]
 *     summary: Global search across resources (role-scoped)
 *     description: Returns role-appropriate results across courses, cohorts, users, assignments, assessments, sessions, placements, and certificates.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema: { type: string, minLength: 2 }
 *         description: Search query (min 2 characters)
 *     responses:
 *       200:
 *         description: Search results grouped by resource type, each with id, label, description, and href
 *       400:
 *         description: Query must be at least 2 characters
 */

/**
 * @swagger
 * /api/sessions/{id}/recording:
 *   post:
 *     tags: [Sessions]
 *     summary: Upload session recording file
 *     description: Upload a video file to S3 as the session recording. Allowed types are video/mp4, video/webm, video/quicktime. Max size 500MB.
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       200:
 *         description: Recording uploaded with URL and file ID
 *       400:
 *         description: Invalid file type or file too large
 *       503:
 *         description: File storage not configured
 *   patch:
 *     tags: [Sessions]
 *     summary: Attach external recording URL to session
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
 *             required: [recordingUrl]
 *             properties:
 *               recordingUrl: { type: string, format: uri }
 *     responses:
 *       200:
 *         description: Recording URL attached
 *       400:
 *         description: Invalid URL format
 *       404:
 *         description: Session not found
 *   delete:
 *     tags: [Sessions]
 *     summary: Remove session recording
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Recording deleted successfully
 *       400:
 *         description: No recording to delete
 *       404:
 *         description: Session not found
 */

/**
 * @swagger
 * /api/sessions/{id}/recordings:
 *   get:
 *     tags: [Sessions]
 *     summary: Fetch Google Meet recordings for a session
 *     description: Searches Google Drive for recordings from the session's Google Meet link. Caches results for 1 hour.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Recordings list with cached flag and fetchedAt timestamp
 *       404:
 *         description: Session not found
 *   post:
 *     tags: [Sessions]
 *     summary: Force refresh recordings from Google Drive (bypass cache)
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Refreshed recordings list
 *       403:
 *         description: Only admins and mentors can refresh recordings
 *       404:
 *         description: Session not found
 */

/**
 * @swagger
 * /api/sessions/providers:
 *   get:
 *     tags: [Sessions]
 *     summary: Get configured meeting providers
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Object with provider availability flags
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 google_meet: { type: boolean }
 *                 zoom: { type: boolean }
 *                 custom: { type: boolean }
 */

/**
 * @swagger
 * /api/notifications:
 *   get:
 *     tags: [Notifications]
 *     summary: Get user notifications with unread count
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
 *         name: unread
 *         schema: { type: boolean }
 *         description: Set to true to show only unread notifications
 *     responses:
 *       200:
 *         description: Paginated notifications with unreadCount
 *   patch:
 *     tags: [Notifications]
 *     summary: Mark notifications as read
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notificationIds:
 *                 type: array
 *                 items: { type: string }
 *                 description: IDs to mark as read
 *               markAllRead: { type: boolean, description: Mark all notifications as read }
 *     responses:
 *       200:
 *         description: Notifications marked as read
 *   delete:
 *     tags: [Notifications]
 *     summary: Delete notifications
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: id
 *         schema: { type: string }
 *         description: Specific notification ID to delete
 *       - in: query
 *         name: all
 *         schema: { type: boolean }
 *         description: Set to true to delete all notifications
 *     responses:
 *       200:
 *         description: Notification(s) deleted
 */

/**
 * @swagger
 * /api/announcements:
 *   get:
 *     tags: [Announcements]
 *     summary: Get announcements (role-scoped)
 *     description: Admins see all org announcements. Mentors see their cohort and org-wide announcements. Learners see enrolled cohort and org-wide announcements.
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
 *         name: cohortId
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Paginated list of announcements with author and cohort info
 *   post:
 *     tags: [Announcements]
 *     summary: Create an announcement (admin, mentor, or super_admin)
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, content]
 *             properties:
 *               cohortId: { type: string, description: Optional - org-wide if omitted }
 *               title: { type: string }
 *               content: { type: string }
 *               isPinned: { type: boolean, default: false }
 *               organizationId: { type: string, description: Required for super_admin }
 *     responses:
 *       201:
 *         description: Announcement created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Announcement'
 *   delete:
 *     tags: [Announcements]
 *     summary: Delete an announcement
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Announcement deleted successfully
 *       403:
 *         description: Mentors can only delete their own announcements
 *       404:
 *         description: Announcement not found
 */

/**
 * @swagger
 * /api/feedback:
 *   get:
 *     tags: [Feedback]
 *     summary: List feedback (admin or super_admin only)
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
 *         name: type
 *         schema: { type: string, enum: [course, session] }
 *       - in: query
 *         name: targetId
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Paginated feedback with user info
 *   post:
 *     tags: [Feedback]
 *     summary: Submit feedback (any authenticated user)
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, targetId]
 *             properties:
 *               type: { type: string, enum: [course, session] }
 *               targetId: { type: string }
 *               rating: { type: integer, minimum: 1, maximum: 5 }
 *               npsScore: { type: integer, minimum: 0, maximum: 10 }
 *               comment: { type: string }
 *     responses:
 *       201:
 *         description: Feedback submitted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Feedback'
 *       400:
 *         description: type and targetId required, and either rating or npsScore
 */

/**
 * @swagger
 * /api/analytics:
 *   get:
 *     tags: [Analytics]
 *     summary: Get organization analytics (admin or super_admin)
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: organizationId
 *         schema: { type: string }
 *         description: Required for super_admin to view specific org analytics
 *     responses:
 *       200:
 *         description: Overview stats, usersByRole, cohortsByStatus, recentEnrollments, averageMetrics, and placement trends
 */

/**
 * @swagger
 * /api/upload:
 *   post:
 *     tags: [Upload]
 *     summary: Upload a file to S3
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
 *               type: { type: string, enum: [assignment_submission, profile_avatar, course_thumbnail, content_file, testimonial_photo, testimonial_video, mentor_document, learner_import] }
 *               referenceId: { type: string }
 *     responses:
 *       200:
 *         description: File uploaded with URL
 *       400:
 *         description: Invalid file type or file too large
 *       503:
 *         description: File storage not configured
 *   get:
 *     tags: [Upload]
 *     summary: Get presigned upload URL
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: fileName
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: fileType
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: type
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Presigned URL for direct upload
 */

// ─────────────────────────────────────────────────────────────────────────────
// PROFILE ROUTES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/profile/admin:
 *   get:
 *     tags: [Profile, Admin]
 *     summary: Get admin-specific profile data
 *     description: Returns access scope, permissions, recent audit actions, and organization stats.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Admin profile with accessScope, recentActions, and orgStats
 *       403:
 *         description: Admin role required
 */

/**
 * @swagger
 * /api/profile/mentor:
 *   get:
 *     tags: [Profile, Mentor]
 *     summary: Get mentor-specific profile data
 *     description: Returns professional info, teaching load, performance metrics, assigned programs, and availability.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Mentor profile with professional info, teachingLoad, performance metrics, assignedPrograms, and availability
 *       403:
 *         description: Mentor role required
 *   patch:
 *     tags: [Profile, Mentor]
 *     summary: Update mentor professional info
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               bio: { type: string }
 *               expertise: { type: array, items: { type: string } }
 *               yearsExperience: { type: integer }
 *               linkedinUrl: { type: string }
 *               websiteUrl: { type: string }
 *     responses:
 *       200:
 *         description: Professional info updated
 *       400:
 *         description: Validation error (expertise must be array, yearsExperience must be positive integer)
 *       403:
 *         description: Mentor role required
 */

/**
 * @swagger
 * /api/profile/mentor/availability:
 *   get:
 *     tags: [Profile, Mentor]
 *     summary: Get mentor availability schedule
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Availability by day of week with time slots and calendar sync status
 *       403:
 *         description: Mentor role required
 *   patch:
 *     tags: [Profile, Mentor]
 *     summary: Update mentor availability schedule
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [availability]
 *             properties:
 *               availability:
 *                 type: object
 *                 description: 'Days of week with time slots, e.g. { monday: [{ start: "09:00", end: "17:00" }] }'
 *                 additionalProperties:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       start: { type: string, example: '09:00' }
 *                       end: { type: string, example: '17:00' }
 *     responses:
 *       200:
 *         description: Availability updated
 *       400:
 *         description: Invalid availability format
 *       403:
 *         description: Mentor role required
 */

/**
 * @swagger
 * /api/profile/learner:
 *   get:
 *     tags: [Profile, Learner]
 *     summary: Get learner-specific profile data
 *     description: Returns enrolled programs, progress snapshot, certificates, upcoming meetings, and assigned mentors.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Learner profile with enrolledPrograms, progressSnapshot, certificates, upcomingMeetings, and assignedMentors
 *       403:
 *         description: Learner role required
 */

/**
 * @swagger
 * /api/profile/superadmin:
 *   get:
 *     tags: [Profile, Super Admin]
 *     summary: Get super admin profile data
 *     description: Default view returns platform metrics and recent audit logs. With view=audit, returns paginated audit logs with filters.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: view
 *         schema: { type: string, enum: [overview, audit] }
 *         description: overview (default) or audit for paginated audit logs
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *         description: For audit view pagination
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *         description: For audit view pagination
 *       - in: query
 *         name: userId
 *         schema: { type: string }
 *         description: Filter audit logs by user
 *       - in: query
 *         name: organizationId
 *         schema: { type: string }
 *         description: Filter audit logs by organization
 *       - in: query
 *         name: action
 *         schema: { type: string }
 *         description: Filter audit logs by action
 *       - in: query
 *         name: entityType
 *         schema: { type: string }
 *         description: Filter audit logs by entity type
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Platform metrics and audit logs (format depends on view parameter)
 *       403:
 *         description: Super Admin role required
 */

// ─────────────────────────────────────────────────────────────────────────────
// SUBSCRIPTION & PAYMENT ROUTES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/subscriptions:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Get current organization subscription with usage
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Subscription details with plan info, recent payments, and current usage (learners, courses, mentors)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Subscription'
 *   post:
 *     tags: [Subscriptions]
 *     summary: Create or update organization subscription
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
 *       201:
 *         description: Subscription created with 14-day trial
 *       400:
 *         description: Plan not found or inactive
 */

/**
 * @swagger
 * /api/subscriptions/plans:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Get all active subscription plans
 *     responses:
 *       200:
 *         description: List of active plans ordered by sort order
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/SubscriptionPlan'
 *   post:
 *     tags: [Subscriptions, Super Admin]
 *     summary: Create a new subscription plan (super_admin only)
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, price]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               price: { type: number }
 *               currency: { type: string, default: INR }
 *               interval: { type: string, enum: [monthly, yearly], default: monthly }
 *               maxLearners: { type: integer, default: 50 }
 *               maxCourses: { type: integer, default: 5 }
 *               maxMentors: { type: integer, default: 5 }
 *               maxStorage: { type: integer, default: 10 }
 *               features: { type: array, items: { type: string } }
 *               sortOrder: { type: integer }
 *     responses:
 *       201:
 *         description: Plan created
 *   put:
 *     tags: [Subscriptions, Super Admin]
 *     summary: Update a subscription plan (super_admin only)
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [id]
 *             properties:
 *               id: { type: string }
 *               name: { type: string }
 *               description: { type: string }
 *               price: { type: number }
 *               maxLearners: { type: integer }
 *               maxCourses: { type: integer }
 *               maxMentors: { type: integer }
 *               maxStorage: { type: integer }
 *               features: { type: array, items: { type: string } }
 *               isActive: { type: boolean }
 *     responses:
 *       200:
 *         description: Plan updated
 *   delete:
 *     tags: [Subscriptions, Super Admin]
 *     summary: Deactivate a subscription plan (super_admin only)
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Plan deactivated (soft delete)
 */

// ─────────────────────────────────────────────────────────────────────────────
// INTEGRATION & FEATURE FLAG ROUTES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/integrations:
 *   get:
 *     tags: [Admin]
 *     summary: List integrations for organization
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: organizationId
 *         schema: { type: string }
 *         description: Super admin can view any org's integrations
 *     responses:
 *       200:
 *         description: List of integrations with name, type, status, and connection info
 *   patch:
 *     tags: [Admin]
 *     summary: Update integration status (admin or super_admin)
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               status: { type: string, enum: [connected, disconnected] }
 *               accountEmail: { type: string }
 *               config: { type: object }
 *               organizationId: { type: string, description: Required for super_admin }
 *     responses:
 *       200:
 *         description: Integration updated
 *   post:
 *     tags: [Super Admin]
 *     summary: Create integration for an organization (super_admin only)
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [organizationId, name, type]
 *             properties:
 *               organizationId: { type: string }
 *               name: { type: string }
 *               type: { type: string }
 *               description: { type: string }
 *               status: { type: string, enum: [connected, disconnected], default: disconnected }
 *               accountEmail: { type: string }
 *               config: { type: object }
 *     responses:
 *       201:
 *         description: Integration created
 */

/**
 * @swagger
 * /api/feature-flags:
 *   get:
 *     tags: [Admin]
 *     summary: List feature flags for organization
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: organizationId
 *         schema: { type: string }
 *         description: Super admin can view any org's flags
 *     responses:
 *       200:
 *         description: List of feature flags with name, description, enabled status, and category
 *   patch:
 *     tags: [Admin]
 *     summary: Toggle a feature flag (admin or super_admin)
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, enabled]
 *             properties:
 *               name: { type: string }
 *               enabled: { type: boolean }
 *               organizationId: { type: string, description: Required for super_admin }
 *     responses:
 *       200:
 *         description: Feature flag toggled
 *   post:
 *     tags: [Super Admin]
 *     summary: Create a feature flag for an organization (super_admin only)
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [organizationId, name]
 *             properties:
 *               organizationId: { type: string }
 *               name: { type: string }
 *               description: { type: string }
 *               enabled: { type: boolean, default: false }
 *               category: { type: string, default: modules }
 *     responses:
 *       201:
 *         description: Feature flag created
 */

// ─────────────────────────────────────────────────────────────────────────────
// AI ASSISTANT ROUTES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/ai/conversations/{id}:
 *   get:
 *     tags: [AI Assistant]
 *     summary: Get conversation with all messages
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Conversation details with ordered messages
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/AIConversation'
 *                 - type: object
 *                   properties:
 *                     messages:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/AIMessage'
 *       403:
 *         description: Access denied
 *       404:
 *         description: Conversation not found
 *   patch:
 *     tags: [AI Assistant]
 *     summary: Update conversation title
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
 *     responses:
 *       200:
 *         description: Conversation title updated
 *       404:
 *         description: Conversation not found
 *   delete:
 *     tags: [AI Assistant]
 *     summary: Delete a conversation and all messages
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Conversation deleted
 *       404:
 *         description: Conversation not found
 */

/**
 * @swagger
 * /api/ai/context:
 *   get:
 *     tags: [AI Assistant]
 *     summary: Get user's context for AI assistant
 *     description: Returns role-specific context data including course info, progress, and relevant stats to inform AI responses.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: User context with role-specific data (learner gets course/progress/assignments, mentor gets cohort/learner info, admin gets org stats)
 */

/**
 * @swagger
 * /api/ai/suggested-questions:
 *   get:
 *     tags: [AI Assistant]
 *     summary: Get role-based suggested questions
 *     description: Returns a list of suggested questions tailored to the user's role (learner, mentor, admin, super_admin).
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Array of suggested questions with id, text, and category
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id: { type: string }
 *                   text: { type: string }
 *                   category: { type: string, enum: [progress, content, schedule, assignments, general, support] }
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
 *         description: Calendar events including sessions and assignment due dates
 */

export {}
