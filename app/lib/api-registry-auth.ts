import type { EndpointDefinition } from './api-registry-types'

export const authEndpoints: EndpointDefinition[] = [
  {
    id: 'auth-signup',
    method: 'POST',
    path: '/api/auth/signup',
    summary: 'Register a new organization and admin user',
    description:
      'Creates a new organization with the given company name and a new admin user. Generates a unique slug from the company name.',
    category: 'Auth',
    auth: 'none',
    body: [
      {
        name: 'name',
        type: 'string',
        description: 'Full name of the admin user',
        required: true,
        example: 'John Doe',
      },
      {
        name: 'email',
        type: 'email',
        description: 'Email address for the admin account',
        required: true,
        example: 'john@example.com',
      },
      {
        name: 'password',
        type: 'password',
        description: 'Password (minimum 6 characters)',
        required: true,
        example: 'securepass123',
        minLength: 6,
      },
      {
        name: 'companyName',
        type: 'string',
        description: 'Name of the organization/company',
        required: true,
        example: 'Acme Academy',
      },
    ],
    responseExample: {
      success: true,
      organization: {
        id: 'cm...',
        name: 'Acme Academy',
        slug: 'acme-academy',
      },
      user: {
        id: 'cm...',
        name: 'John Doe',
        email: 'john@example.com',
      },
    },
  },
  {
    id: 'auth-providers',
    method: 'GET',
    path: '/api/auth/providers',
    summary: 'Check available auth providers',
    description:
      'Returns which authentication providers are configured (credentials and Google OAuth).',
    category: 'Auth',
    auth: 'none',
    responseExample: {
      providers: { credentials: true, google: false },
    },
  },
  {
    id: 'auth-csrf',
    method: 'GET',
    path: '/api/auth/csrf',
    summary: 'Get CSRF token',
    description: 'Returns a CSRF token required for the credentials login flow.',
    category: 'Auth',
    auth: 'none',
    responseExample: {
      csrfToken: 'abc123...',
    },
  },
  {
    id: 'auth-session',
    method: 'GET',
    path: '/api/auth/session',
    summary: 'Get current session info',
    description:
      'Returns the current authenticated user session, or an empty object if not authenticated.',
    category: 'Auth',
    auth: 'none',
    responseExample: {
      user: {
        id: 'cm...',
        email: 'john@example.com',
        name: 'John Doe',
        role: 'admin',
        organizationId: 'cm...',
        organizationSlug: 'acme-academy',
      },
    },
  },
]
