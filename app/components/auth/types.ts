// =============================================================================
// Auth Types
// =============================================================================

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface SignupData {
  companyName: string;
  adminName: string;
  email: string;
  password: string;
  acceptTerms: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "learner" | "mentor" | "admin" | "super_admin";
  organizationId?: string;
  organizationName?: string;
  organizationSlug?: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string;
}

// =============================================================================
// Component Props
// =============================================================================

export interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  organization?: Organization | null;
}

export interface LoginFormProps {
  onSubmit: (credentials: LoginCredentials) => void;
  onForgotPassword?: () => void;
  onGoogleAuth?: () => void;
  isLoading?: boolean;
  error?: string | null;
}

export interface SignupFormProps {
  onSubmit: (data: SignupData) => void;
  onGoogleAuth?: () => void;
  isLoading?: boolean;
  error?: string | null;
}

export interface TenantSelectorProps {
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
}

export interface PasswordStrengthIndicatorProps {
  password: string;
}

export interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}
