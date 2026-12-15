// =============================================================================
// Data Types
// =============================================================================

export interface Organization {
  id: string
  name: string
  slug: string
  createdAt: string
}

export interface Branding {
  logoUrl: string | null
  logoAlt: string
  primaryColor: string
  secondaryColor: string
  customDomain: string | null
  faviconUrl: string | null
}

export interface CertificateTemplate {
  enabled: boolean
  title: string
  subtitle: string
  bodyTemplate: string
  signatureName: string
  signatureTitle: string
  showCompletionDate: boolean
  showCertificateId: boolean
  backgroundColor: string
  textColor: string
  accentColor: string
  borderStyle: 'none' | 'simple' | 'classic' | 'modern'
}

export interface IntegrationConfig {
  accountEmail?: string
  workspaceId?: string
  channelId?: string
}

export interface Integration {
  id: string
  name: string
  type: 'video_conferencing' | 'storage' | 'communication' | 'email'
  description: string
  iconUrl: string
  status: 'connected' | 'disconnected' | 'error'
  connectedAt: string | null
  connectedBy: string | null
  config: IntegrationConfig | null
}

export interface FeatureFlag {
  id: string
  name: string
  description: string
  enabled: boolean
  category: 'modules' | 'feedback' | 'integrations' | 'advanced'
}

export interface Billing {
  plan: 'Starter' | 'Professional' | 'Enterprise'
  status: 'active' | 'past_due' | 'cancelled'
  learnerLimit: number
  currentLearners: number
  mentorLimit: number
  currentMentors: number
  billingCycle: 'monthly' | 'yearly'
  nextBillingDate: string
  monthlyPrice: number
  currency: string
}

// =============================================================================
// Component Props
// =============================================================================

export interface OrganizationSettingsProps {
  /** The organization details */
  organization: Organization
  /** Branding configuration */
  branding: Branding
  /** Certificate template settings */
  certificateTemplate: CertificateTemplate
  /** Available integrations */
  integrations: Integration[]
  /** Feature flags */
  featureFlags: FeatureFlag[]
  /** Billing information */
  billing: Billing

  // Branding callbacks
  /** Called when admin uploads a new logo */
  onUploadLogo?: (file: File) => void
  /** Called when admin removes the logo */
  onRemoveLogo?: () => void
  /** Called when admin updates brand colors */
  onUpdateColors?: (primaryColor: string, secondaryColor: string) => void
  /** Called when admin updates custom domain */
  onUpdateDomain?: (domain: string | null) => void

  // Certificate callbacks
  /** Called when admin updates certificate template */
  onUpdateCertificateTemplate?: (template: Partial<CertificateTemplate>) => void
  /** Called when admin previews certificate */
  onPreviewCertificate?: () => void

  // Integration callbacks
  /** Called when admin connects an integration */
  onConnectIntegration?: (integrationId: string) => void
  /** Called when admin disconnects an integration */
  onDisconnectIntegration?: (integrationId: string) => void
  /** Called when admin updates integration config */
  onUpdateIntegrationConfig?: (integrationId: string, config: IntegrationConfig) => void

  // Feature flag callbacks
  /** Called when admin toggles a feature */
  onToggleFeature?: (featureId: string, enabled: boolean) => void

  // Billing callbacks
  /** Called when admin wants to upgrade plan */
  onUpgradePlan?: () => void
  /** Called when admin wants to manage billing */
  onManageBilling?: () => void
}
