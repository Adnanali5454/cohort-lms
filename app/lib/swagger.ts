import swaggerJSDoc from 'swagger-jsdoc'

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Cohort LMS API Documentation',
    version: '1.0.0',
    description: 'Comprehensive API documentation for the Learning Management System',
    contact: {
      name: 'Cohort LMS Support',
      email: 'support@example.com',
    },
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    },
  },
  servers: [
    {
      url: process.env.NEXTAUTH_URL || 'http://localhost:3000',
      description: 'Development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'next-auth.session-token',
      },
    },
    schemas: {
      // User Schemas
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'clxyz123' },
          email: { type: 'string', format: 'email', example: 'user@example.com' },
          name: { type: 'string', example: 'John Doe' },
          role: { type: 'string', enum: ['learner', 'mentor', 'admin', 'super_admin'], example: 'learner' },
          status: { type: 'string', enum: ['active', 'inactive'], example: 'active' },
          avatarUrl: { type: 'string', nullable: true },
          phone: { type: 'string', nullable: true },
          bio: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          lastLogin: { type: 'string', format: 'date-time', nullable: true },
          onboardingCompleted: { type: 'boolean', example: false },
          organizationId: { type: 'string', nullable: true },
        },
      },

      // Organization Schemas
      Organization: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string', example: 'Acme Academy' },
          slug: { type: 'string', example: 'acme-academy' },
          logoUrl: { type: 'string', nullable: true },
          description: { type: 'string', nullable: true },
          website: { type: 'string', nullable: true },
          address: { type: 'string', nullable: true },
          phone: { type: 'string', nullable: true },
          email: { type: 'string', nullable: true },
          primaryColor: { type: 'string', example: '#6366f1' },
          secondaryColor: { type: 'string', example: '#8b5cf6' },
          status: { type: 'string', enum: ['active', 'suspended'], example: 'active' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },

      // Course Schemas
      Course: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string', example: 'Full Stack Web Development' },
          description: { type: 'string', nullable: true },
          duration: { type: 'string', example: '12 weeks' },
          type: { type: 'string', enum: ['live', 'hybrid', 'recorded'], example: 'live' },
          status: { type: 'string', enum: ['draft', 'active', 'archived'], example: 'active' },
          thumbnailUrl: { type: 'string', nullable: true },
          moduleCount: { type: 'integer', example: 8 },
          assignmentCount: { type: 'integer', example: 12 },
          activeCohorts: { type: 'integer', example: 3 },
          totalLearners: { type: 'integer', example: 45 },
          completionRate: { type: 'number', format: 'float', example: 85.5 },
          avgRating: { type: 'number', format: 'float', example: 4.5 },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },

      // Cohort Schemas
      Cohort: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string', example: 'Cohort January 2024' },
          courseId: { type: 'string' },
          mentorId: { type: 'string', nullable: true },
          startDate: { type: 'string', format: 'date-time' },
          endDate: { type: 'string', format: 'date-time' },
          status: { type: 'string', enum: ['upcoming', 'active', 'completed', 'archived'], example: 'active' },
          learnerCount: { type: 'integer', example: 25 },
          avgProgress: { type: 'number', format: 'float', example: 67.3 },
          avgScore: { type: 'number', format: 'float', example: 78.5 },
          completionRate: { type: 'number', format: 'float', example: 82.0 },
          attendanceRate: { type: 'number', format: 'float', example: 91.5 },
        },
      },

      // Module Schemas
      Module: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          courseId: { type: 'string' },
          title: { type: 'string', example: 'Introduction to React' },
          description: { type: 'string', nullable: true },
          order: { type: 'integer', example: 1 },
          duration: { type: 'string', nullable: true, example: '2 hours' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },

      // Content Schemas
      Content: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          moduleId: { type: 'string' },
          title: { type: 'string', example: 'React Components Basics' },
          type: { type: 'string', enum: ['video', 'audio', 'pdf', 'image', 'doc', 'slide', 'youtube', 'link'], example: 'video' },
          url: { type: 'string', nullable: true },
          duration: { type: 'string', nullable: true, example: '45 min' },
          order: { type: 'integer', example: 1 },
          audience: { type: 'string', enum: ['all', 'mentor', 'learner'], example: 'all' },
          isDownloadable: { type: 'boolean', example: true },
        },
      },

      // Assignment Schemas
      Assignment: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          cohortId: { type: 'string' },
          title: { type: 'string', example: 'Build a Todo App' },
          description: { type: 'string', nullable: true },
          dueDate: { type: 'string', format: 'date-time' },
          maxScore: { type: 'integer', example: 100 },
          submissionType: { type: 'string', enum: ['file', 'link', 'text'], example: 'file' },
          submissionsCount: { type: 'integer', example: 18 },
          gradedCount: { type: 'integer', example: 12 },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },

      // Submission Schemas
      Submission: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          assignmentId: { type: 'string' },
          learnerId: { type: 'string' },
          content: { type: 'string', nullable: true },
          fileUrl: { type: 'string', nullable: true },
          submittedAt: { type: 'string', format: 'date-time' },
          status: { type: 'string', enum: ['pending_review', 'graded'], example: 'pending_review' },
          score: { type: 'integer', nullable: true, example: 85 },
          feedback: { type: 'string', nullable: true },
          gradedAt: { type: 'string', format: 'date-time', nullable: true },
          gradedBy: { type: 'string', nullable: true },
        },
      },

      // Session Schemas
      LiveSession: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          cohortId: { type: 'string', nullable: true },
          title: { type: 'string', example: 'React Hooks Deep Dive' },
          description: { type: 'string', nullable: true },
          scheduledAt: { type: 'string', format: 'date-time' },
          duration: { type: 'integer', example: 60, description: 'Duration in minutes' },
          meetingLink: { type: 'string', nullable: true },
          recordingUrl: { type: 'string', nullable: true },
          status: { type: 'string', enum: ['scheduled', 'in_progress', 'completed', 'cancelled'], example: 'scheduled' },
          attendeeCount: { type: 'integer', example: 20 },
        },
      },

      // Attendance Schemas
      AttendanceRecord: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          sessionId: { type: 'string' },
          learnerId: { type: 'string' },
          joinedAt: { type: 'string', format: 'date-time' },
          leftAt: { type: 'string', format: 'date-time', nullable: true },
          duration: { type: 'integer', nullable: true, description: 'Minutes attended' },
          isOverridden: { type: 'boolean', example: false },
          overrideReason: { type: 'string', nullable: true },
        },
      },

      // Assessment Schemas
      Assessment: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          cohortId: { type: 'string' },
          title: { type: 'string', example: 'React Fundamentals Quiz' },
          description: { type: 'string', nullable: true },
          type: { type: 'string', enum: ['quiz', 'exam', 'practice'], example: 'quiz' },
          status: { type: 'string', enum: ['draft', 'published', 'archived'], example: 'published' },
          duration: { type: 'integer', example: 30, description: 'Duration in minutes' },
          passingScore: { type: 'integer', example: 60, description: 'Passing percentage' },
          maxAttempts: { type: 'integer', example: 1 },
          shuffleQuestions: { type: 'boolean', example: false },
          showResults: { type: 'boolean', example: true },
        },
      },

      // Feedback Schemas
      Feedback: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'string' },
          type: { type: 'string', enum: ['course', 'session'], example: 'course' },
          targetId: { type: 'string' },
          rating: { type: 'integer', minimum: 1, maximum: 5, example: 4 },
          npsScore: { type: 'integer', minimum: 0, maximum: 10, nullable: true, example: 8 },
          comment: { type: 'string', nullable: true },
          isTestimonial: { type: 'boolean', example: false },
          isPublished: { type: 'boolean', example: false },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },

      // Placement Schemas
      Placement: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'string' },
          courseId: { type: 'string' },
          cohortName: { type: 'string', example: 'Cohort Jan 2024' },
          company: { type: 'string', example: 'Google' },
          role: { type: 'string', example: 'Software Engineer' },
          ctc: { type: 'string', nullable: true, example: '25 LPA' },
          placementDate: { type: 'string', format: 'date-time' },
          description: { type: 'string', nullable: true },
          linkedinUrl: { type: 'string', nullable: true },
          isPublished: { type: 'boolean', example: false },
        },
      },

      // Notification Schemas
      Notification: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'string' },
          type: { type: 'string', enum: ['assignment', 'session', 'announcement', 'grade', 'system'], example: 'assignment' },
          title: { type: 'string', example: 'New Assignment Posted' },
          message: { type: 'string', example: 'A new assignment has been posted for React Module' },
          read: { type: 'boolean', example: false },
          metadata: { type: 'object', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },

      // Announcement Schemas
      Announcement: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          cohortId: { type: 'string', nullable: true },
          organizationId: { type: 'string' },
          title: { type: 'string', example: 'Important Update' },
          content: { type: 'string' },
          authorId: { type: 'string' },
          isPinned: { type: 'boolean', example: false },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },

      // Certificate Schemas
      Certificate: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          learnerId: { type: 'string' },
          cohortId: { type: 'string' },
          certificateNumber: { type: 'string', example: 'CERT-2024-001' },
          status: { type: 'string', enum: ['pending', 'issued', 'revoked'], example: 'issued' },
          issuedAt: { type: 'string', format: 'date-time', nullable: true },
          completionDate: { type: 'string', format: 'date-time', nullable: true },
          finalScore: { type: 'number', format: 'float', nullable: true, example: 87.5 },
          downloadUrl: { type: 'string', nullable: true },
        },
      },

      // AI Conversation Schemas
      AIConversation: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          userId: { type: 'string' },
          title: { type: 'string', nullable: true },
          context: { type: 'object', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },

      AIMessage: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          conversationId: { type: 'string' },
          role: { type: 'string', enum: ['user', 'assistant', 'system'], example: 'user' },
          content: { type: 'string' },
          metadata: { type: 'object', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },

      // Subscription Schemas
      SubscriptionPlan: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string', example: 'Professional' },
          description: { type: 'string', nullable: true },
          price: { type: 'number', format: 'float', example: 9999.00 },
          currency: { type: 'string', example: 'INR' },
          interval: { type: 'string', enum: ['monthly', 'yearly'], example: 'monthly' },
          maxLearners: { type: 'integer', example: 100 },
          maxCourses: { type: 'integer', example: 10 },
          maxMentors: { type: 'integer', example: 10 },
          maxStorage: { type: 'integer', example: 50, description: 'Storage in GB' },
          isActive: { type: 'boolean', example: true },
        },
      },

      Subscription: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          organizationId: { type: 'string' },
          planId: { type: 'string' },
          status: { type: 'string', enum: ['active', 'cancelled', 'past_due', 'trialing', 'expired'], example: 'active' },
          currentPeriodStart: { type: 'string', format: 'date-time', nullable: true },
          currentPeriodEnd: { type: 'string', format: 'date-time', nullable: true },
          trialEndsAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },

      // Error Schemas
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'An error occurred' },
          message: { type: 'string', example: 'Detailed error message' },
          statusCode: { type: 'integer', example: 400 },
        },
      },

      // Success Response
      SuccessResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: { type: 'object' },
          message: { type: 'string', nullable: true },
        },
      },

      // Pagination Response
      PaginationMeta: {
        type: 'object',
        properties: {
          total: { type: 'integer', example: 100 },
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 20 },
          totalPages: { type: 'integer', example: 5 },
        },
      },
    },
  },
  tags: [
    { name: 'Authentication', description: 'User authentication and authorization' },
    { name: 'Users', description: 'User management operations' },
    { name: 'Organizations', description: 'Organization management' },
    { name: 'Courses', description: 'Course management' },
    { name: 'Modules', description: 'Course module management' },
    { name: 'Contents', description: 'Content management' },
    { name: 'Cohorts', description: 'Cohort management' },
    { name: 'Assignments', description: 'Assignment management' },
    { name: 'Submissions', description: 'Assignment submission management' },
    { name: 'Sessions', description: 'Live session management' },
    { name: 'Attendance', description: 'Attendance tracking' },
    { name: 'Assessments', description: 'Quiz and exam management' },
    { name: 'Feedback', description: 'Feedback and ratings' },
    { name: 'Placements', description: 'Placement tracking' },
    { name: 'Notifications', description: 'Notification management' },
    { name: 'Announcements', description: 'Announcement management' },
    { name: 'Certificates', description: 'Certificate management' },
    { name: 'AI Assistant', description: 'AI-powered chat assistant' },
    { name: 'Calendar', description: 'Calendar and scheduling' },
    { name: 'Analytics', description: 'Analytics and reports' },
    { name: 'Profile', description: 'User profile management' },
    { name: 'Subscriptions', description: 'Subscription and payment management' },
    { name: 'Admin', description: 'Admin-specific operations' },
    { name: 'Mentor', description: 'Mentor-specific operations' },
    { name: 'Learner', description: 'Learner-specific operations' },
    { name: 'Super Admin', description: 'Super admin operations' },
  ],
}

const options = {
  swaggerDefinition,
  apis: [
    './app/api/**/*.ts',
    './app/lib/swagger-paths.ts',
    './app/lib/swagger-paths-extended.ts',
  ],
}

export const swaggerSpec = swaggerJSDoc(options)
